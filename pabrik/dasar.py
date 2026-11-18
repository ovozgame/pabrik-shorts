"""Hal-hal dasar yang dipakai semua modul: lokasi folder, pengaturan, log, kunci, dan pemanggil proses."""
import copy
import ctypes
import json
import logging
import os
import re
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
F_PENGATURAN = AKAR / "pengaturan.json"
F_ANTRIAN = AKAR / "antrian.txt"
F_ANTRIAN_GAGAL = AKAR / "antrian-gagal.txt"
F_RIWAYAT = AKAR / "riwayat.json"
D_RAHASIA = AKAR / "rahasia"
D_HASIL = AKAR / "hasil"
D_KERJA = AKAR / "kerja"
D_LOG = AKAR / "log"
D_MUSIK = AKAR / "musik"
F_KUNCI = D_KERJA / ".kunci"
F_GAGAL = D_KERJA / "gagal.json"

# Jendela konsol proses anak (ffmpeg, ComfyUI, claude) tidak muncul saat dijalankan penjadwal.
TANPA_JENDELA = getattr(subprocess, "CREATE_NO_WINDOW", 0)

BAWAAN = {
    "tema_channel": "\"useless\" education about tiny everyday things (objects, habits, symbols, designs, codes, labels) that turn out to have a detailed reason, explained as infographics",
    "gaya_video": "infografis",
    "bahasa_video": "en",
    "gaya_render": "3d",  # "3d" = Three.js full 3D (cadangan otomatis ke 2D kalau gagal), "2d" = infografis datar
    "channel": {"nama": "YouShouldKnowRepublic", "slogan": "Tiny things. Real reasons.", "ajakan": "for the next tiny thing", "ikon_penutup": "💡"},
    "durasi_target_detik": 45,
    "suara": "en-US-BrianNeural",
    "suara_cadangan": "en-US-ChristopherNeural",
    "kecepatan_suara": "+6%",
    "gaya_gambar": "cinematic photo, dramatic lighting, rich colors, highly detailed, sharp focus, vertical composition",
    "gaya_gambar_infografis": "clean studio product photo, single object centered, plain light grey seamless background, soft shadow, sharp focus, high detail",
    "negatif_gambar": "lowres, blurry, deformed, bad anatomy, extra fingers, extra limbs, watermark, text, letters, logo, caption, jpeg artifacts",
    "volume_musik": 0.10,
    "isi_ulang_naskah": {"jika_sisa_kurang_dari": 3, "jumlah": 8},
    "comfyui": {
        "url_utama": "http://127.0.0.1:8188",
        "folder": "E:\\AI\\ComfyUI",
        "nyalakan_otomatis": True,
        "port_sendiri": 8189,
        "model": "Juggernaut_RunDiffusionPhoto2_Lightning_4Steps.safetensors",
        "steps": 6,
        "cfg": 1.8,
        "sampler": "euler",
        "scheduler": "sgm_uniform",
        "lebar": 768,
        "tinggi": 1344,
    },
    "pexels_api_key": "",
    "youtube": {
        "privasi": "public",
        "kategori": "27",
        "bahasa": "en",
        "untuk_anak": False,
        "konten_sintetis": True,
        "tagar": ["shorts", "YouShouldKnow", "DidYouKnow"],
        "tag_dasar": ["you should know republic", "everyday facts", "did you know", "fun facts", "infographic"],
    },
    "jadwal": ["18:00"],
}


def _gabung(dasar, timpa):
    hasil = copy.deepcopy(dasar)
    for k, v in (timpa or {}).items():
        if isinstance(v, dict) and isinstance(hasil.get(k), dict):
            hasil[k] = _gabung(hasil[k], v)
        else:
            hasil[k] = v
    return hasil


def muat_pengaturan():
    if not F_PENGATURAN.exists():
        simpan_json(F_PENGATURAN, BAWAAN)
        return copy.deepcopy(BAWAAN)
    return _gabung(BAWAAN, baca_json(F_PENGATURAN, {}))


def baca_json(path, bawaan=None):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except FileNotFoundError:
        return bawaan
    except json.JSONDecodeError as e:
        raise SystemExit(f"File {path} rusak (bukan JSON yang sah): {e}")


def simpan_json(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, path)


def siapkan_log(nama="pabrik"):
    D_LOG.mkdir(exist_ok=True)
    log = logging.getLogger("pabrik")
    if log.handlers:
        return log
    log.setLevel(logging.INFO)
    fmt = logging.Formatter("%(asctime)s  %(message)s", "%H:%M:%S")
    fh = logging.FileHandler(D_LOG / f"{datetime.now():%Y-%m-%d}.log", encoding="utf-8")
    fh.setFormatter(logging.Formatter("%(asctime)s  %(message)s", "%Y-%m-%d %H:%M:%S"))
    log.addHandler(fh)
    if sys.stdout is not None:  # pythonw (penjadwal) tidak punya konsol
        sh = logging.StreamHandler(sys.stdout)
        sh.setFormatter(fmt)
        log.addHandler(sh)
    return log


def ffmpeg_exe():
    import imageio_ffmpeg

    return imageio_ffmpeg.get_ffmpeg_exe()


def jalankan(cmd, **kw):
    """subprocess.run tanpa jendela konsol; gagal = exception berisi potongan stderr."""
    r = subprocess.run(cmd, capture_output=True, creationflags=TANPA_JENDELA, **kw)
    if r.returncode != 0:
        err = (r.stderr or b"").decode("utf-8", "replace")[-1500:]
        raise RuntimeError(f"Perintah gagal ({r.returncode}): {cmd[0]}\n{err}")
    return r


def slug(teks, maks=40):
    s = re.sub(r"[^a-z0-9]+", "-", teks.lower()).strip("-")
    return s[:maks].strip("-") or "video"


def _pid_hidup(pid):
    # Jangan pakai os.kill(pid, 0): di Windows itu MEMBUNUH proses.
    if os.name != "nt":
        try:
            os.kill(pid, 0)
            return True
        except OSError:
            return False
    h = ctypes.windll.kernel32.OpenProcess(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
    if not h:
        return False
    try:
        kode = ctypes.c_ulong()
        ctypes.windll.kernel32.GetExitCodeProcess(h, ctypes.byref(kode))
        return kode.value == 259  # STILL_ACTIVE
    finally:
        ctypes.windll.kernel32.CloseHandle(h)


class Kunci:
    """Mencegah dua pembuatan video berjalan bersamaan (mis. jadwal + perintah manual)."""

    def __enter__(self):
        D_KERJA.mkdir(exist_ok=True)
        if F_KUNCI.exists():
            info = baca_json(F_KUNCI, {}) or {}
            pid, sejak = info.get("pid", 0), info.get("sejak", 0)
            if pid and _pid_hidup(pid) and time.time() - sejak < 3 * 3600:
                raise SystemExit(f"Pabrik sedang membuat video lain (PID {pid}). Coba lagi nanti.")
        simpan_json(F_KUNCI, {"pid": os.getpid(), "sejak": time.time()})
        return self

    def __exit__(self, *a):
        try:
            F_KUNCI.unlink()
        except FileNotFoundError:
            pass
        return False


# ---------- antrian & riwayat ----------
def baca_antrian():
    if not F_ANTRIAN.exists():
        return []
    return [b.strip() for b in F_ANTRIAN.read_text(encoding="utf-8").splitlines() if b.strip() and not b.startswith("#")]


def tulis_antrian(daftar):
    F_ANTRIAN.write_text("".join(t + "\n" for t in daftar), encoding="utf-8")


def baca_riwayat():
    return baca_json(F_RIWAYAT, []) or []


def tambah_riwayat(entri):
    r = baca_riwayat()
    r = [x for x in r if x.get("id") != entri.get("id")]
    r.append(entri)
    simpan_json(F_RIWAYAT, r)
