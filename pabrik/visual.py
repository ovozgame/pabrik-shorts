"""Gambar untuk tiap bagian video.

Urutan: ComfyUI lokal (Juggernaut XL) -> foto Pexels (kalau ada API key) -> latar gradasi cadangan.
Video tetap jadi walaupun pembuat gambar gagal.
"""
import colorsys
import logging
import random
from pathlib import Path

import requests
from PIL import Image, ImageDraw, ImageFilter

from .layanan import ComfyUI

log = logging.getLogger("pabrik")


def _pexels(kunci, kata, tujuan):
    r = requests.get("https://api.pexels.com/v1/search", headers={"Authorization": kunci},
                     params={"query": kata, "orientation": "portrait", "per_page": 8}, timeout=20)
    r.raise_for_status()
    foto = r.json().get("photos", [])
    if not foto:
        return None
    pilih = random.choice(foto[:5])
    data = requests.get(pilih["src"].get("portrait") or pilih["src"]["large2x"], timeout=60).content
    Path(tujuan).write_bytes(data)
    return Path(tujuan), f"{pilih.get('photographer', '')} (Pexels)"


def _cadangan(tujuan, seed):
    rnd = random.Random(seed)
    w, h = 768, 1344
    hue = rnd.random()
    c1 = tuple(int(v * 255) for v in colorsys.hsv_to_rgb(hue, 0.65, 0.35))
    c2 = tuple(int(v * 255) for v in colorsys.hsv_to_rgb((hue + 0.12) % 1, 0.75, 0.85))
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        k = y / h
        d.line([(0, y), (w, y)], fill=tuple(int(a + (b - a) * k) for a, b in zip(c1, c2)))
    lap = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lap)
    for _ in range(14):
        r = rnd.randint(60, 260)
        x, y = rnd.randint(-r, w), rnd.randint(-r, h)
        dl.ellipse([x, y, x + r * 2, y + r * 2], fill=(255, 255, 255, rnd.randint(18, 50)))
    img = Image.alpha_composite(img.convert("RGBA"), lap.filter(ImageFilter.GaussianBlur(30))).convert("RGB")
    img.save(tujuan, quality=92)
    return Path(tujuan)


def siapkan(deskripsi, cfg, folder, cadangan=True, gaya=None):
    """deskripsi: daftar prompt gambar (bahasa Inggris). Hasil: (daftar path, daftar kredit).
    cadangan=False: gambar yang gagal dibiarkan None (infografis memakai ikon sebagai gantinya)."""
    folder = Path(folder)
    hasil, kredit = [None] * len(deskripsi), set()
    gaya, negatif = gaya or cfg["gaya_gambar"], cfg["negatif_gambar"]

    comfy = ComfyUI(cfg)
    try:
        if comfy.pastikan():
            for i, p in enumerate(deskripsi):
                try:
                    log.info(f"  gambar {i + 1}/{len(deskripsi)} (ComfyUI)...")
                    hasil[i] = comfy.gambar(f"{p}, {gaya}", negatif, folder / f"gambar_{i:02d}.png")
                except Exception as e:
                    log.info(f"  gambar {i + 1} gagal di ComfyUI: {e}")
            if any(hasil):
                kredit.add("Gambar dibuat dengan AI (Stable Diffusion XL)")
        else:
            log.info("ComfyUI tidak tersedia.")
    finally:
        comfy.bebaskan()
        comfy.matikan()

    kunci = (cfg.get("pexels_api_key") or "").strip()
    for i, p in enumerate(deskripsi):
        if hasil[i]:
            continue
        if kunci:
            try:
                kata = " ".join(p.replace(",", " ").split()[:5])
                r = _pexels(kunci, kata, folder / f"gambar_{i:02d}.jpg")
                if r:
                    hasil[i] = r[0]
                    kredit.add("Foto: " + r[1])
                    continue
            except Exception as e:
                log.info(f"  Pexels gagal: {e}")
        if not cadangan:
            continue
        log.info(f"  gambar {i + 1}: pakai latar cadangan")
        hasil[i] = _cadangan(folder / f"gambar_{i:02d}.jpg", seed=i * 7919 + len(p))
    return hasil, sorted(kredit)
