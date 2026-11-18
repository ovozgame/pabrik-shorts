"""Video infografis full 3D: adegan Three.js dirender di Chromium tanpa layar (Playwright).

Bingkai 3D dikirim ke Python sebagai JPEG, lalu header, bilah progres, dan subtitle 2D ditempel
di atasnya (supaya tetap tajam dan mudah dibaca) sebelum di-encode ffmpeg bersama narasi.
"""
import base64
import functools
import http.server
import io
import logging
import math
import os
import random
import subprocess
import threading
from pathlib import Path

from PIL import Image, ImageDraw

from . import infografis as ig
from .dasar import AKAR, D_MUSIK, TANPA_JENDELA, ffmpeg_exe

log = logging.getLogger("pabrik")
W, H, FPS = 1080, 1920, 60
BATCH = 12
IKON_TETAP = ["💡", "🔔", "👆", "❓", "🔍"]


class _Diam(http.server.SimpleHTTPRequestHandler):
    extensions_map = {"": "application/octet-stream", ".html": "text/html", ".js": "text/javascript",
                      ".mjs": "text/javascript", ".ttf": "font/ttf", ".png": "image/png", ".jpg": "image/jpeg",
                      ".jpeg": "image/jpeg", ".json": "application/json"}

    def log_message(self, *a):
        pass


class _Server:
    def __enter__(self):
        h = functools.partial(_Diam, directory=str(AKAR))
        self.srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.url = f"http://127.0.0.1:{self.srv.server_address[1]}"
        return self

    def __exit__(self, *a):
        self.srv.shutdown()
        return False


def _ikon_dipakai(data):
    semua = list(IKON_TETAP)
    vis = [data["visual_hook"]] + [s["visual"] for s in data["segmen"]]
    for v in vis:
        semua.append(v.get("ikon"))
        semua += [i.get("ikon") for i in v.get("item", []) if isinstance(i, dict)]
        semua += [s.get("ikon") for s in (v.get("kiri"), v.get("kanan")) if isinstance(s, dict)]
    peta = {}
    for ch in semua:
        ch = ig._bersih_ikon(ch)
        if ch:
            p = AKAR / "fonts" / "emoji" / f"{ord(ch):x}.png"
            if p.exists():
                peta[ch] = "/" + p.relative_to(AKAR).as_posix()
    return peta


D_SIMULASI = AKAR / "naskah" / "simulasi"


def kode_simulasi(data):
    """Isi program simulasi 3D milik naskah (naskah/simulasi/<file>.js), atau None."""
    nama = data.get("simulasi")
    if not nama:
        return None
    p = D_SIMULASI / Path(nama).name
    return p.read_text(encoding="utf-8") if p.exists() else None


def _spec(data, rentang, durasi, cfg, gambar=None):
    visual = [data["visual_hook"]] + [s["visual"] for s in data["segmen"]]
    n = len(visual) + 1
    mulai = [max(0.0, rentang[i][0] - 0.12) for i in range(n)]
    batas = mulai[1:] + [durasi]
    ch = cfg.get("channel", {})
    skala = float(os.environ.get("PABRIK_SKALA_3D") or cfg.get("skala_render_3d", 1.0))
    spec = {"penutup": {"slogan": ch.get("slogan"), "ajakan": ch.get("ajakan")}, "ikon": _ikon_dipakai(data), "skala": skala}
    kode = kode_simulasi(data)
    if kode:
        spec.update(mode="simulasi", kode=kode,
                    waktu={"durasi": durasi, "segmen": [{"mulai": mulai[i], "akhir": batas[i]} for i in range(n)]})
    else:
        url_gambar = {}
        for i, p in (gambar or {}).items():
            try:
                url_gambar[str(i)] = "/" + Path(p).resolve().relative_to(AKAR).as_posix()
            except ValueError:
                pass
        spec.update(mode="infografis", gambar=url_gambar,
                    adegan=[{"tipe": v["tipe"], "v": v, "mulai": mulai[i], "akhir": batas[i]} for i, v in enumerate(visual)]
                    + [{"tipe": "penutup", "mulai": mulai[-1], "akhir": durasi}])
    return spec, mulai


def _halaman(pw, srv, spec, salah):
    browser = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader",
                                       "--ignore-gpu-blocklist", "--disable-gpu-sandbox"])
    page = browser.new_page(viewport={"width": W, "height": H})
    page.set_default_timeout(180000)
    page.on("pageerror", lambda e: salah.append(str(e)))
    page.on("console", lambda m: m.type == "error" and salah.append(m.text))
    page.goto(srv.url + "/render3d/index.html")
    page.wait_for_function("typeof window.siapkan === 'function'")
    fungsi = "window.siapkanSimulasi" if spec["mode"] == "simulasi" else "window.siapkan"
    info = page.evaluate(f"s => {fungsi}(s)", spec)
    if salah:
        raise RuntimeError("Adegan 3D gagal disiapkan: " + "; ".join(salah[:3]))
    return browser, page, info


_SCRIM = None


def _bingkai(url_data):
    img = Image.open(io.BytesIO(base64.b64decode(url_data.split(",", 1)[1]))).convert("RGB")
    return img if img.size == (W, H) else img.resize((W, H), Image.BICUBIC)


def _scrim():
    """Bayangan gelap di atas layar supaya header tetap terbaca di atas adegan terang."""
    global _SCRIM
    if _SCRIM is None:
        m = Image.new("L", (1, 380))
        for y in range(380):
            m.putpixel((0, y), int(175 * (1 - y / 380) ** 1.6))
        _SCRIM = m.resize((W, 380))
    return _SCRIM


def _tempel_hud(frame, t, durasi, header, sub, judul=None):
    frame.paste((6, 12, 22), (0, 0, W, 380), _scrim())
    frame.paste(header, (0, 130), header)
    d = ImageDraw.Draw(frame)
    d.rounded_rectangle([70, 300, W - 70, 306], 3, fill=ig.C["garis"])
    d.rounded_rectangle([70, 300, 70 + int((W - 140) * min(1, t / durasi)), 306], 3, fill=ig.C["kuning"])
    if judul is not None and t < 3.0:  # judul singkat di awal simulasi
        a = 1.0 if t < 2.6 else (3.0 - t) / 0.4
        frame.paste(judul, ((W - judul.width) // 2, 340), judul.getchannel("A").point(lambda v, a=a: int(v * a)))
    sub.tempel(frame, t)
    return frame


def _judul_atas(teks):
    img = ig.blok(teks, 70, maks=900, maks_baris=2)
    kotak = Image.new("RGBA", (img.width + 60, img.height + 34), (0, 0, 0, 0))
    ImageDraw.Draw(kotak).rounded_rectangle([0, 0, kotak.width - 1, kotak.height - 1], 30, fill=(8, 16, 30, 190))
    kotak.alpha_composite(img, (30, 18))
    return kotak


def pratinjau(data, cfg, tujuan_png, n=8):
    """QA cepat: narasi asli untuk waktu yang benar, lalu render beberapa bingkai jadi satu lembar PNG."""
    from playwright.sync_api import sync_playwright

    from . import suara

    kerja = Path(tujuan_png).with_suffix("")
    kerja.mkdir(parents=True, exist_ok=True)
    pot = [data["hook"], *[s["teks"] for s in data["segmen"]], data["penutup"]]
    wav, durasi, rentang, kata = suara.buat_narasi(pot, cfg, kerja)
    spec, mulai = _spec(data, rentang, durasi, cfg)
    salah = []
    with _Server() as srv, sync_playwright() as pw:
        browser, page, _ = _halaman(pw, srv, spec, salah)
        ts = [min(durasi - 0.05, (mulai[i] + (mulai[i + 1] if i + 1 < len(mulai) else durasi)) / 2 + 0.6) for i in range(len(mulai))]
        ts = sorted(set(round(x, 2) for x in ts + [1.0, durasi - 0.3]))[:n + 2]
        urls = page.evaluate("ts => window.renderFrames(ts)", ts)
        browser.close()
    header, sub = ig._header(0), ig.Subtitle(kata)
    judul = _judul_atas(data["judul"]) if spec["mode"] == "simulasi" else None
    ims = [_tempel_hud(_bingkai(u), t, durasi, header, sub, judul)
           .resize((270, 480)) for t, u in zip(ts, urls)]
    lembar = Image.new("RGB", (len(ims) * 280, 500), "white")
    d = ImageDraw.Draw(lembar)
    for i, (im, t) in enumerate(zip(ims, ts)):
        lembar.paste(im, (i * 280, 0))
        d.text((i * 280 + 5, 482), f"{t:.1f}s", fill=(0, 0, 0))
    lembar.save(tujuan_png)
    return {"durasi": durasi, "waktu": ts, "peringatan": salah[:5], "mode": spec["mode"]}


def rakit(data, gambar, rentang, kata, narasi_wav, durasi, tujuan, cfg, episode=1):
    from playwright.sync_api import sync_playwright

    ig.BAHASA["kode"] = cfg.get("bahasa_video", "en")
    spec, mulai = _spec(data, rentang, durasi, cfg, gambar)
    judul = _judul_atas(data["judul"]) if spec["mode"] == "simulasi" else None
    header, sub = ig._header(episode), ig.Subtitle(kata)
    musik = sorted(p for p in D_MUSIK.glob("*") if p.suffix.lower() in (".mp3", ".wav", ".m4a", ".ogg", ".flac"))
    errlog = Path(tujuan).with_suffix(".ffmpeg.log")
    salah = []
    with _Server() as srv, sync_playwright() as pw:
        browser, page, info = _halaman(pw, srv, spec, salah)
        log.info(f"  3D siap (mode {spec['mode']}, {info['ikonDimuat']} ikon)")

        # efek suara: pop saat elemen muncul, whoosh saat ganti adegan
        sfx = sorted([(t, "pop") for t in info["pop"]] + [(max(0, m - 0.1), "whoosh") for m in mulai[1:]])
        rapi, akhir_pop = [], -1
        for t, j in sfx:
            if j == "whoosh" or t - akhir_pop >= 0.25:
                rapi.append((t, j))
                akhir_pop = t if j == "pop" else akhir_pop
        wav_sfx = Path(narasi_wav).with_name("narasi_sfx.wav")
        ig._campur_sfx(narasi_wav, wav_sfx, rapi)

        cmd = [ffmpeg_exe(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
               "-i", "-", "-i", str(wav_sfx)]
        suara = "[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000"
        if musik:
            lagu = random.choice(musik)
            cmd += ["-stream_loop", "-1", "-i", str(lagu)]
            fc = (f"{suara}[v];[2:a]aresample=48000,volume={cfg['volume_musik']},"
                  f"afade=t=out:st={max(0, durasi - 2):.2f}:d=2[m];[v][m]amix=inputs=2:duration=first:normalize=0[a]")
        else:
            fc = f"{suara}[a]"
        cmd += ["-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-t", f"{durasi:.3f}", "-c:v", "libx264",
                "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-profile:v", "high", "-g", str(FPS * 2),
                "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-movflags", "+faststart", str(tujuan)]
        total = math.ceil(durasi * FPS)
        with open(errlog, "wb") as ef:
            proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=ef, creationflags=TANPA_JENDELA)
            try:
                for awal in range(0, total, BATCH):
                    ts = [k / FPS for k in range(awal, min(total, awal + BATCH))]
                    for t, u in zip(ts, page.evaluate("ts => window.renderFrames(ts)", ts)):
                        frame = _bingkai(u)
                        proc.stdin.write(_tempel_hud(frame, t, durasi, header, sub, judul).tobytes())
                    if awal % (FPS * 10) < BATCH:
                        log.info(f"  render 3D {awal / FPS:4.0f}/{durasi:.0f} dtk")
                proc.stdin.close()
            except BrokenPipeError:
                pass
            kode = proc.wait()
        browser.close()
    if salah:
        log.info("  peringatan dari halaman 3D: " + "; ".join(salah[:3]))
    if kode != 0:
        raise RuntimeError("ffmpeg gagal merakit video 3D:\n" + errlog.read_text(encoding="utf-8", errors="replace")[-1500:])
    errlog.unlink(missing_ok=True)
    return Path(tujuan)
