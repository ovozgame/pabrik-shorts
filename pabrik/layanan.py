"""ComfyUI (pembuat gambar).

Kalau ComfyUI pengguna sedang menyala, pabrik hanya meminjamnya (gambar disimpan di folder temp, bukan output).
Kalau mati, pabrik menyalakan salinannya sendiri di port terpisah dengan folder kerja sendiri, lalu
mematikannya lagi setelah selesai supaya VRAM 4 GB tidak tertahan.
"""
import json
import logging
import random
import subprocess
import time
import uuid
from pathlib import Path

import requests

from .dasar import D_KERJA, TANPA_JENDELA

log = logging.getLogger("pabrik")


def _hidup(url, jalur, batas=2.5):
    try:
        return requests.get(url + jalur, timeout=batas).ok
    except requests.RequestException:
        return False


def _hentikan(proc, nama):
    if proc and proc.poll() is None:
        log.info(f"Mematikan {nama} yang tadi dinyalakan pabrik...")
        # taskkill /T ikut mematikan proses anak (mis. pekerja ComfyUI)
        subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], capture_output=True, creationflags=TANPA_JENDELA)


class ComfyUI:
    def __init__(self, cfg):
        self.c = cfg["comfyui"]
        self.url = None
        self.proc = None
        self.klien = uuid.uuid4().hex

    def pastikan(self):
        """True kalau ComfyUI siap dipakai (milik pengguna atau dinyalakan sendiri)."""
        utama = self.c["url_utama"].rstrip("/")
        if _hidup(utama, "/system_stats"):
            self.url = utama
            log.info("Memakai ComfyUI yang sudah menyala.")
            return self._cek_model()
        if not self.c.get("nyalakan_otomatis"):
            return False
        folder = Path(self.c["folder"])
        py = folder / "python_embeded" / "python.exe"
        main = folder / "ComfyUI" / "main.py"
        if not (py.exists() and main.exists()):
            log.info(f"ComfyUI tidak ditemukan di {folder}.")
            return False
        port = int(self.c["port_sendiri"])
        sendiri = f"http://127.0.0.1:{port}"
        if not _hidup(sendiri, "/system_stats"):
            # Folder output/temp/input milik pabrik, supaya folder hasil ComfyUI pengguna tidak tersentuh.
            d = D_KERJA / "comfyui"
            for sub in ("output", "input", "temp"):
                (d / sub).mkdir(parents=True, exist_ok=True)
            log.info(f"Menyalakan ComfyUI sendiri di port {port} (pertama kali bisa 1-3 menit)...")
            logf = open(d / "comfyui.log", "w", encoding="utf-8", errors="replace")
            self.proc = subprocess.Popen(
                [str(py), "-s", str(main), "--windows-standalone-build", "--disable-auto-launch",
                 "--port", str(port), "--output-directory", str(d / "output"),
                 "--input-directory", str(d / "input"), "--temp-directory", str(d / "temp")],
                cwd=str(folder), stdout=logf, stderr=subprocess.STDOUT, creationflags=TANPA_JENDELA,
            )
            for _ in range(300):
                time.sleep(1)
                if self.proc.poll() is not None:
                    log.info("ComfyUI berhenti sendiri saat dinyalakan (lihat kerja/comfyui/comfyui.log).")
                    self.proc = None
                    return False
                if _hidup(sendiri, "/system_stats"):
                    break
            else:
                log.info("ComfyUI tidak siap setelah 5 menit.")
                return False
        self.url = sendiri
        return self._cek_model()

    def _cek_model(self):
        try:
            ada = requests.get(self.url + "/models/checkpoints", timeout=10).json()
        except (requests.RequestException, ValueError):
            return True  # versi lama tanpa endpoint ini: anggap ada
        if self.c["model"] not in ada:
            log.info(f"Model gambar {self.c['model']} tidak ada di ComfyUI. Tersedia: {ada}")
            return False
        return True

    def gambar(self, prompt, negatif, tujuan, seed=None):
        c = self.c
        seed = seed if seed is not None else random.randint(1, 2**31 - 1)
        alur = {
            "4": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": c["model"]}},
            "5": {"class_type": "EmptyLatentImage", "inputs": {"width": c["lebar"], "height": c["tinggi"], "batch_size": 1}},
            "6": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["4", 1]}},
            "7": {"class_type": "CLIPTextEncode", "inputs": {"text": negatif, "clip": ["4", 1]}},
            "3": {"class_type": "KSampler", "inputs": {
                "seed": seed, "steps": c["steps"], "cfg": c["cfg"], "sampler_name": c["sampler"],
                "scheduler": c["scheduler"], "denoise": 1, "model": ["4", 0], "positive": ["6", 0],
                "negative": ["7", 0], "latent_image": ["5", 0]}},
            "8": {"class_type": "VAEDecode", "inputs": {"samples": ["3", 0], "vae": ["4", 2]}},
            # PreviewImage menyimpan ke folder temp, bukan ke folder output pengguna.
            "9": {"class_type": "PreviewImage", "inputs": {"images": ["8", 0]}},
        }
        r = requests.post(self.url + "/prompt", json={"prompt": alur, "client_id": self.klien}, timeout=30)
        if not r.ok:
            raise RuntimeError(f"ComfyUI menolak alur kerja: {r.text[:400]}")
        pid = r.json()["prompt_id"]
        mulai = time.time()
        while time.time() - mulai < 600:
            time.sleep(1.5)
            h = requests.get(f"{self.url}/history/{pid}", timeout=15).json().get(pid)
            if not h:
                continue
            st = h.get("status", {})
            if st.get("status_str") == "error":
                raise RuntimeError(f"ComfyUI gagal membuat gambar: {json.dumps(st.get('messages', []))[:400]}")
            for keluaran in h.get("outputs", {}).values():
                for img in keluaran.get("images", []):
                    data = requests.get(self.url + "/view", params={
                        "filename": img["filename"], "subfolder": img.get("subfolder", ""), "type": img.get("type", "temp")},
                        timeout=60).content
                    Path(tujuan).write_bytes(data)
                    return Path(tujuan)
            if st.get("completed"):
                raise RuntimeError("ComfyUI selesai tanpa menghasilkan gambar.")
        raise RuntimeError("ComfyUI terlalu lama (lebih dari 10 menit untuk satu gambar).")

    def bebaskan(self):
        # ComfyUI milik pengguna dibiarkan apa adanya; hanya salinan milik pabrik yang dikosongkan
        if self.url and self.proc:
            try:
                requests.post(self.url + "/free", json={"unload_models": True, "free_memory": True}, timeout=15)
            except requests.RequestException:
                pass

    def matikan(self):
        _hentikan(self.proc, "ComfyUI")
        self.proc = None
