"""Video infografis YouShouldKnowRepublic.

Setiap bagian naskah punya "visual" (sampul, foto, angka, daftar, banding, langkah, fakta, bar). Elemennya
digambar sekali sebagai lapisan RGBA, lalu dianimasikan muncul satu per satu (naik, pop, geser, tumbuh, hitung)
di atas latar blueprint yang bergerak pelan. Ditambah subtitle kecil, bilah progres, dan efek suara pop/whoosh.
"""
import logging
import math
import random
import re
import subprocess
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from .dasar import D_MUSIK, TANPA_JENDELA, ffmpeg_exe

log = logging.getLogger("pabrik")
W, H, FPS = 1080, 1920, 60
X0, LEBAR = 90, 900          # area isi (aman dari tombol Shorts di kanan)
Y0, Y1 = 330, 1360           # area isi vertikal (di bawah header, di atas subtitle)
FONT_DIR = Path("C:/Windows/Fonts")
C = {
    "bg": (12, 22, 38), "bg2": (18, 34, 58), "grid": (110, 160, 220), "kartu": (21, 37, 61), "kartu2": (28, 48, 78),
    "garis": (52, 84, 124), "teks": (240, 244, 250), "redup": (150, 172, 198), "kuning": (255, 201, 60),
    "koral": (255, 107, 91), "mint": (61, 220, 151), "biru": (91, 192, 235), "hitam": (0, 0, 0),
}
WARNA_LABEL = {"FAKTA": "mint", "MITOS": "koral", "TIPS": "kuning", "PENTING": "biru", "AWAS": "koral",
               "FACT": "mint", "MYTH": "koral", "TIP": "kuning", "IMPORTANT": "biru", "WARNING": "koral", "WATCH OUT": "koral"}
BAHASA = {"kode": "en"}  # diisi rakit() dari pengaturan; menentukan format angka
TIPE = {"sampul", "foto", "angka", "daftar", "banding", "langkah", "fakta", "bar"}

_font = {}


FONT_PROYEK = Path(__file__).resolve().parent.parent / "fonts"
# Font berlisensi terbuka yang ikut di repo, supaya hasil render di Windows dan di server cloud (Linux) sama persis.
BARLOW = {"Bold Condensed": "BarlowCondensed-Bold.ttf", "SemiBold Condensed": "BarlowCondensed-SemiBold.ttf",
          "SemiBold SemiCondensed": "BarlowSemiCondensed-SemiBold.ttf"}


def F(ukuran, gaya="Bold Condensed"):
    k = (ukuran, gaya)
    if k not in _font:
        p = FONT_PROYEK / BARLOW.get(gaya, BARLOW["Bold Condensed"])
        if p.exists():
            f = ImageFont.truetype(str(p), ukuran)
        elif (FONT_DIR / "bahnschrift.ttf").exists():
            f = ImageFont.truetype(str(FONT_DIR / "bahnschrift.ttf"), ukuran)
            f.set_variation_by_name(gaya)
        else:
            f = ImageFont.load_default(ukuran)
        _font[k] = f
    return _font[k]


def _bersih_ikon(ch):
    ch = (ch or "").replace("\ufe0f", "").replace("\u200d", "").strip()
    return ch[0] if ch else ""


def ada_ikon(ch):
    ch = _bersih_ikon(ch)
    return bool(ch) and ((FONT_PROYEK / "emoji" / f"{ord(ch):x}.png").exists() or (FONT_DIR / "seguiemj.ttf").exists())


def ikon(ch, ukuran):
    """Emoji berwarna sebagai RGBA (dari cache PNG fonts/emoji, cadangan: Segoe UI Emoji), atau None."""
    ch = _bersih_ikon(ch)
    if not ch:
        return None
    cache = FONT_PROYEK / "emoji" / f"{ord(ch):x}.png"
    if cache.exists():
        img = Image.open(cache).convert("RGBA")
        k = ukuran / 256
        return img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
    p = FONT_DIR / "seguiemj.ttf"
    if not p.exists():
        return None
    f = ImageFont.truetype(str(p), ukuran)
    img = Image.new("RGBA", (int(ukuran * 1.6), int(ukuran * 1.6)), (0, 0, 0, 0))
    ImageDraw.Draw(img).text((ukuran * 0.2, ukuran * 0.1), ch, font=f, embedded_color=True)
    kotak = img.getbbox()
    return img.crop(kotak) if kotak else None


# ---------- teks ----------
def _token(teks):
    """'kata *sorot* biasa' -> [(kata, False), (sorot, True), ...]"""
    hasil = []
    for bagian in re.split(r"(\*[^*]+\*)", str(teks)):
        sorot = bagian.startswith("*") and bagian.endswith("*") and len(bagian) > 2
        for w in bagian.strip("*").split():
            hasil.append((w, sorot))
    return hasil


def _bungkus(token, f, maks):
    baris, cur = [], []
    for tk in token:
        coba = cur + [tk]
        if cur and f.getlength(" ".join(w for w, _ in coba)) > maks:
            baris.append(cur)
            cur = [tk]
        else:
            cur = coba
    if cur:
        baris.append(cur)
    return baris


def blok(teks, ukuran, gaya="Bold Condensed", warna="teks", maks=LEBAR, rata="tengah", maks_baris=4,
         jarak=1.08, sorot="kuning", huruf_besar=False):
    teks = str(teks).upper() if huruf_besar else str(teks)
    token = _token(teks)
    while True:
        f = F(ukuran, gaya)
        baris = _bungkus(token, f, maks)
        if len(baris) <= maks_baris or ukuran <= 34:
            break
        ukuran -= 4
    lh = int(ukuran * jarak)
    spasi = f.getlength(" ")
    lebar_baris = [sum(f.getlength(w) for w, _ in b) + spasi * (len(b) - 1) for b in baris]
    w = int(max(lebar_baris)) + 8
    h = lh * len(baris) + int(ukuran * 0.28)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i, b in enumerate(baris):
        x = 4 if rata == "kiri" else (w - lebar_baris[i]) / 2
        for kata, s in b:
            d.text((x, i * lh), kata, font=f, fill=C[sorot] if s else C[warna])
            x += f.getlength(kata) + spasi
    return img


def kartu(w, h, isi="kartu", tepi="garis", r=34, tebal=3, bayang=True):
    pad = 28 if bayang else 0
    img = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    if bayang:
        sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle([pad, pad + 14, pad + w, pad + h + 14], r, fill=(0, 0, 0, 130))
        img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16)))
    ImageDraw.Draw(img).rounded_rectangle([pad, pad, pad + w - 1, pad + h - 1], r, fill=C[isi] + (255,),
                                          outline=(C[tepi] + (255,)) if tepi else None, width=tebal)
    return img, pad


def pil(teks, ukuran=40, isi="kuning", warna="bg", pad_x=26, pad_y=12):
    f = F(ukuran, "Bold Condensed")
    teks = str(teks).upper()
    tw = f.getlength(teks)
    w, h = int(tw + pad_x * 2), int(ukuran * 1.2 + pad_y * 2)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, w - 1, h - 1], h // 2, fill=C[isi] + (255,))
    d.text((w / 2, h / 2), teks, font=f, fill=C[warna], anchor="mm")
    return img


def foto_bulat(path, sisi, r=40, tepi="kuning"):
    src = Image.open(path).convert("RGB")
    s = min(src.size)
    src = src.crop(((src.width - s) // 2, (src.height - s) // 2, (src.width - s) // 2 + s, (src.height - s) // 2 + s))
    src = src.resize((sisi, sisi), Image.LANCZOS)
    pad = 26
    img = Image.new("RGBA", (sisi + pad * 2, sisi + pad * 2), (0, 0, 0, 0))
    sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([pad, pad + 16, pad + sisi, pad + sisi + 16], r, fill=(0, 0, 0, 150))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16)))
    m = Image.new("L", (sisi, sisi), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, sisi - 1, sisi - 1], r, fill=255)
    img.paste(src, (pad, pad), m)
    ImageDraw.Draw(img).rounded_rectangle([pad, pad, pad + sisi - 1, pad + sisi - 1], r, outline=C[tepi] + (255,), width=6)
    return img, pad


# ---------- elemen animasi ----------
def _ease(p):
    return 1 - (1 - p) ** 3


def _back(p):
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2


class El:
    def __init__(self, img, x, y, t0, anim="naik", dur=0.42, fn=None, cx=None):
        self.img, self.x, self.y, self.t0, self.anim, self.dur, self.fn, self.cx = img, x, y, t0, anim, dur, fn, cx

    def tempel(self, frame, t, keluar=1.0):
        if t < self.t0 or keluar <= 0:
            return
        p = min(1.0, (t - self.t0) / self.dur)
        e = _ease(p)
        img, x, y, a = self.img, self.x, self.y, e
        if self.anim == "naik":
            y += (1 - e) * 46
        elif self.anim == "kiri":
            x -= (1 - e) * 70
        elif self.anim == "pop":
            k = 0.6 + 0.4 * _back(p) if p < 1 else 1.0
            a = min(1.0, p * 2.5)
            if k != 1.0:
                cx, cy = x + img.width / 2, y + img.height / 2
                img = img.resize((max(1, int(img.width * k)), max(1, int(img.height * k))), Image.BILINEAR)
                x, y = cx - img.width / 2, cy - img.height / 2
        elif self.anim == "tumbuh":
            img = img.crop((0, 0, max(1, int(img.width * e)), img.height))
            a = 1.0
        elif self.anim == "turun":
            img = img.crop((0, 0, img.width, max(1, int(img.height * e))))
            a = 1.0
        elif self.anim == "hitung":
            img = self.fn(e)
            x = self.cx - img.width / 2
            a = min(1.0, p * 3)
        a *= keluar
        if a < 0.995:
            m = img.getchannel("A").point(lambda v, a=a: int(v * a))
            frame.paste(img, (int(x), int(y)), m)
        else:
            frame.paste(img, (int(x), int(y)), img)


def _jadwal(n, d, mulai=0.15, porsi=0.62):
    """Waktu muncul n elemen, tersebar di awal bagian supaya penonton sempat membaca."""
    if n <= 1:
        return [mulai]
    langkah = max(0.35, (d * porsi) / n)
    return [mulai + i * langkah for i in range(n)]


def _tengah_x(img):
    return (W - img.width) // 2


# ---------- adegan ----------
def adegan_sampul(v, d, gambar):
    els = []
    lab = pil(v.get("label", "You should know"), 40)
    els.append(El(lab, _tengah_x(lab), Y0 + 10, 0.05, "pop"))
    jdl = blok(v["judul"], 124, maks_baris=4, huruf_besar=True)
    yj = Y0 + 10 + lab.height + 28
    els.append(El(jdl, _tengah_x(jdl), yj, 0.15, "naik"))
    sisa = Y1 - (yj + jdl.height + 40)
    if gambar:
        sisi = max(300, min(700, sisa - 60))
        img, pad = foto_bulat(gambar, sisi)
        els.append(El(img, _tengah_x(img), yj + jdl.height + 30, 0.45, "pop", dur=0.5))
    else:
        ik = ikon(v.get("ikon", "❓"), max(200, min(380, sisa - 40)))
        if ik:
            els.append(El(ik, _tengah_x(ik), yj + jdl.height + 40, 0.45, "pop", dur=0.5))
    return els


def adegan_foto(v, d, gambar):
    els = []
    jdl = blok(v["judul"], 88, maks_baris=3)
    els.append(El(jdl, _tengah_x(jdl), Y0 + 10, 0.05, "naik"))
    label = (v.get("label") or [])[:3]
    sisa = Y1 - (Y0 + 10 + jdl.height + 40) - (90 if label else 0)
    sisi = max(320, min(820, sisa - 50))
    yf = Y0 + 10 + jdl.height + 30
    if gambar:
        img, pad = foto_bulat(gambar, sisi, tepi="biru")
        els.append(El(img, _tengah_x(img), yf, 0.3, "pop", dur=0.5))
        yb = yf + pad + sisi - 30
    else:
        ik = ikon(v.get("ikon", "🔍"), min(360, sisi))
        if ik:
            els.append(El(ik, _tengah_x(ik), yf + 20, 0.3, "pop"))
        yb = yf + min(360, sisi) + 40
    if label:
        pils = [pil(t, 40, isi=["kuning", "mint", "biru"][i % 3]) for i, t in enumerate(label)]
        total = sum(p.width for p in pils) + 18 * (len(pils) - 1)
        if total > LEBAR:  # terlalu lebar: susun ke bawah
            y = yb
            for i, (p, t0) in enumerate(zip(pils, _jadwal(len(pils), d, 0.8, 0.5))):
                els.append(El(p, _tengah_x(p), y, t0, "pop"))
                y += p.height + 12
        else:
            x = (W - total) // 2
            for p, t0 in zip(pils, _jadwal(len(pils), d, 0.8, 0.5)):
                els.append(El(p, x, yb, t0, "pop"))
                x += p.width + 18
    return els


def _angka_parse(s):
    m = re.search(r"\d[\d.,]*", str(s))
    if not m:
        return None
    teks = m.group(0).rstrip(".,")
    ribuan, koma = (",", ".") if BAHASA["kode"] == "en" else (".", ",")
    desimal = 0
    try:
        if koma in teks:
            bulat, pec = teks.rsplit(koma, 1)
            desimal = len(pec)
            nilai = float(bulat.replace(ribuan, "") + "." + pec)
        else:
            nilai = float(teks.replace(ribuan, ""))
    except ValueError:
        return None
    return nilai, desimal, str(s)[:m.start()], str(s)[m.start() + len(teks):], teks


def _fmt(n, desimal):
    s = f"{n:,.{desimal}f}"  # format Inggris: 1,234.5
    if BAHASA["kode"] == "en":
        return s
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def adegan_angka(v, d, gambar):
    els = []
    y = Y0 + 20
    ik = ikon(v.get("ikon"), 170) if v.get("ikon") else None
    if ik:
        els.append(El(ik, _tengah_x(ik), y, 0.05, "pop"))
        y += ik.height + 30
    angka = str(v["angka"])
    ukuran = 300 if len(angka) <= 5 else (230 if len(angka) <= 8 else 170)
    f = F(ukuran)
    tinggi_angka = int(ukuran * 1.05)
    cx = W // 2
    tahun = re.fullmatch(r"(1[0-9]|20)\d\d", angka.strip()) is not None
    pr = None if (tahun or v.get("hitung") is False) else _angka_parse(angka)

    def gambar_angka(p, pr=pr):
        if pr and p < 1:
            nilai, des, depan, belakang, asli = pr
            s = depan + _fmt(nilai * p, des) + belakang
        else:
            s = angka
        w = int(f.getlength(s)) + 10
        img = Image.new("RGBA", (max(w, 10), tinggi_angka), (0, 0, 0, 0))
        ImageDraw.Draw(img).text((5, 0), s, font=f, fill=C["kuning"])
        return img

    els.append(El(gambar_angka(1), 0, y, 0.2, "hitung" if pr else "pop", dur=1.0 if pr else 0.45,
                  fn=gambar_angka, cx=cx))
    if not pr:
        els[-1].x = cx - els[-1].img.width / 2
    y += tinggi_angka
    if v.get("satuan"):
        st = blok(v["satuan"], 84, gaya="SemiBold Condensed", huruf_besar=True, maks_baris=2)
        els.append(El(st, _tengah_x(st), y, 0.6, "naik"))
        y += st.height + 30
    garis = Image.new("RGBA", (220, 8), C["kuning"] + (255,))
    els.append(El(garis, (W - 220) // 2, y, 0.75, "tumbuh"))
    y += 40
    kt = blok(v["keterangan"], 66, gaya="SemiBold SemiCondensed", maks_baris=4)
    els.append(El(kt, _tengah_x(kt), y, 0.9, "naik"))
    # pusatkan vertikal
    total = y + kt.height - (Y0 + 20)
    geser = max(0, ((Y1 - Y0) - total) // 2 - 20)
    for e in els:
        e.y += geser
    return els


def adegan_daftar(v, d, gambar):
    els = []
    jdl = blok(v["judul"], 84, maks_baris=2)
    els.append(El(jdl, _tengah_x(jdl), Y0 + 10, 0.05, "naik"))
    item = v["item"][:4]
    y = Y0 + 10 + jdl.height + 34
    ruang = Y1 - y
    ukuran = 56
    while True:
        baris = []
        for i, it in enumerate(item):
            it = it if isinstance(it, dict) else {"teks": it}
            tb = blok(it.get("teks", ""), ukuran, gaya="SemiBold SemiCondensed", rata="kiri", maks=LEBAR - 210, maks_baris=3)
            baris.append((it, tb))
        tinggi = sum(max(150, tb.height + 56) for _, tb in baris) + 22 * (len(baris) - 1)
        if tinggi <= ruang or ukuran <= 40:
            break
        ukuran -= 4
    y += max(0, (ruang - tinggi) // 3)
    for i, ((it, tb), t0) in enumerate(zip(baris, _jadwal(len(baris), d, 0.45))):
        h = max(150, tb.height + 56)
        kt, pad = kartu(LEBAR, h)
        dk = ImageDraw.Draw(kt)
        bx, by = pad + 30, pad + (h - 100) // 2
        ik = ikon(it.get("ikon"), 84) if it.get("ikon") else None
        if ik:
            kt.alpha_composite(ik, (bx + (100 - ik.width) // 2, by + (100 - ik.height) // 2))
        else:
            dk.ellipse([bx, by, bx + 100, by + 100], fill=C["kuning"] + (255,))
            dk.text((bx + 50, by + 52), str(i + 1), font=F(64), fill=C["bg"], anchor="mm")
        kt.alpha_composite(tb, (pad + 165, pad + (h - tb.height) // 2 + 6))
        els.append(El(kt, X0 - pad, y - pad, t0, "kiri"))
        y += h + 22
    return els


def adegan_banding(v, d, gambar):
    els = []
    y = Y0 + 10
    if v.get("judul"):
        jdl = blok(v["judul"], 84, maks_baris=2)
        els.append(El(jdl, _tengah_x(jdl), y, 0.05, "naik"))
        y += jdl.height + 40
    kol_w, celah = 420, 60
    sisi = [(v["kiri"], v.get("warna_kiri", "koral")), (v["kanan"], v.get("warna_kanan", "mint"))]
    isi = []
    for s, warna in sisi:
        s = s if isinstance(s, dict) else {"teks": s}
        lab = pil(s.get("judul", ""), 44, isi=warna)
        ik = ikon(s.get("ikon"), 150) if s.get("ikon") else None
        tb = blok(s.get("teks", ""), 54, gaya="SemiBold SemiCondensed", maks=kol_w - 60, maks_baris=7)
        isi.append((lab, ik, tb, warna))
    h = max(60 + l.height + 30 + (i.height + 30 if i else 0) + t.height + 50 for l, i, t, _ in isi)
    h = min(h, Y1 - y)
    t0s = [0.35, 0.35 + max(0.6, d * 0.35)]
    for k, ((lab, ik, tb, warna), t0) in enumerate(zip(isi, t0s)):
        kt, pad = kartu(kol_w, h, tepi=warna)
        yy = pad + 50
        kt.alpha_composite(lab, (pad + (kol_w - lab.width) // 2, yy))
        yy += lab.height + 30
        if ik:
            kt.alpha_composite(ik, (pad + (kol_w - ik.width) // 2, yy))
            yy += ik.height + 30
        kt.alpha_composite(tb, (pad + (kol_w - tb.width) // 2, yy))
        x = (W - (kol_w * 2 + celah)) // 2 + k * (kol_w + celah)
        els.append(El(kt, x - pad, y - pad, t0, "naik"))
    vs = Image.new("RGBA", (110, 110), (0, 0, 0, 0))
    dv = ImageDraw.Draw(vs)
    dv.ellipse([0, 0, 109, 109], fill=C["kuning"] + (255,))
    dv.text((55, 58), "VS", font=F(52), fill=C["bg"], anchor="mm")
    els.append(El(vs, (W - 110) // 2, y + h // 2 - 55, t0s[1] - 0.15, "pop"))
    return els


def adegan_langkah(v, d, gambar):
    els = []
    jdl = blok(v["judul"], 84, maks_baris=2)
    els.append(El(jdl, _tengah_x(jdl), Y0 + 10, 0.05, "naik"))
    item = [it if isinstance(it, str) else it.get("teks", "") for it in v["item"][:4]]
    y = Y0 + 10 + jdl.height + 40
    ukuran = 54
    while True:
        tbs = [blok(t, ukuran, gaya="SemiBold SemiCondensed", rata="kiri", maks=LEBAR - 190, maks_baris=3) for t in item]
        tinggi = sum(max(120, tb.height + 40) for tb in tbs) + 40 * (len(tbs) - 1)
        if tinggi <= Y1 - y or ukuran <= 40:
            break
        ukuran -= 4
    xl = X0 + 50
    t0s = _jadwal(len(tbs), d, 0.4)
    garis = Image.new("RGBA", (8, max(1, tinggi - 120)), C["garis"] + (255,))
    els.append(El(garis, xl - 4, y + 60, 0.3, "turun", dur=max(0.6, t0s[-1])))
    for i, (tb, t0) in enumerate(zip(tbs, t0s)):
        h = max(120, tb.height + 40)
        bul = Image.new("RGBA", (100, 100), (0, 0, 0, 0))
        db = ImageDraw.Draw(bul)
        db.ellipse([0, 0, 99, 99], fill=C["kuning"] + (255,), outline=C["bg"] + (255,), width=6)
        db.text((50, 53), str(i + 1), font=F(60), fill=C["bg"], anchor="mm")
        els.append(El(bul, xl - 50, y + (h - 100) // 2, t0, "pop"))
        els.append(El(tb, xl + 90, y + (h - tb.height) // 2 + 4, t0 + 0.1, "kiri"))
        y += h + 40
    return els


def adegan_fakta(v, d, gambar):
    els = []
    label = str(v.get("label", "FAKTA")).upper()
    warna = WARNA_LABEL.get(label, "kuning")
    lab = pil(label, 56, isi=warna)
    ik = ikon(v.get("ikon"), 190) if v.get("ikon") else None
    tb = blok(v["teks"], 96, maks=LEBAR - 100, maks_baris=6, sorot=warna if warna != "kuning" else "kuning")
    h = 90 + (ik.height + 40 if ik else 0) + tb.height + 70
    kt, pad = kartu(LEBAR, h, tepi=warna, tebal=4)
    y = Y0 + max(60, (Y1 - Y0 - h) // 2)
    els.append(El(kt, X0 - pad, y - pad, 0.05, "naik"))
    els.append(El(lab, _tengah_x(lab), y - lab.height // 2, 0.25, "pop"))
    yy = y + 80
    if ik:
        els.append(El(ik, _tengah_x(ik), yy, 0.35, "pop"))
        yy += ik.height + 40
    els.append(El(tb, _tengah_x(tb), yy, 0.45, "naik"))
    if label in ("MITOS", "MYTH"):
        cor = Image.new("RGBA", (tb.width, 14), C["koral"] + (255,))
        els.append(El(cor, _tengah_x(tb), yy + tb.height // 2 - 7, max(1.2, d * 0.55), "tumbuh", dur=0.4))
    return els


def adegan_bar(v, d, gambar):
    els = []
    jdl = blok(v["judul"], 84, maks_baris=2)
    els.append(El(jdl, _tengah_x(jdl), Y0 + 10, 0.05, "naik"))
    item = v["item"][:5]
    maks_nilai = max(float(it.get("nilai", 0) or 0) for it in item) or 1
    y = Y0 + 10 + jdl.height + 50
    langkah = min(190, (Y1 - y) // max(1, len(item)))
    warna = ["kuning", "biru", "mint", "koral", "teks"]
    for i, (it, t0) in enumerate(zip(item, _jadwal(len(item), d, 0.4))):
        lab = blok(it.get("label", ""), 50, gaya="SemiBold SemiCondensed", rata="kiri", maks=LEBAR, maks_baris=1)
        els.append(El(lab, X0, y, t0, "naik"))
        lebar_bar = max(24, int((LEBAR - 170) * float(it.get("nilai", 0) or 0) / maks_nilai))
        jalur = Image.new("RGBA", (LEBAR - 170, 46), (0, 0, 0, 0))
        ImageDraw.Draw(jalur).rounded_rectangle([0, 0, LEBAR - 171, 45], 23, fill=C["kartu2"] + (255,))
        els.append(El(jalur, X0, y + lab.height + 6, t0, "naik"))
        bar = Image.new("RGBA", (lebar_bar, 46), (0, 0, 0, 0))
        ImageDraw.Draw(bar).rounded_rectangle([0, 0, lebar_bar - 1, 45], 23, fill=C[warna[i % 5]] + (255,))
        els.append(El(bar, X0, y + lab.height + 6, t0 + 0.15, "tumbuh", dur=0.7))
        nil = blok(it.get("tampil", str(it.get("nilai", ""))), 52, rata="kiri", maks=300, maks_baris=1)
        els.append(El(nil, X0 + lebar_bar + 20, y + lab.height + 2, t0 + 0.75, "pop"))
        y += langkah
    return els


def _tombol(teks, isi, warna_teks=(255, 255, 255), ukuran=72):
    f = F(ukuran)
    w, h = int(f.getlength(teks) + 150), int(ukuran * 1.2 + 46)
    pad = 24
    img = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([pad, pad + 12, pad + w, pad + h + 12], h // 2, fill=(0, 0, 0, 140))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([pad, pad, pad + w, pad + h], h // 2, fill=isi + (255,))
    d.text((pad + w / 2, pad + h / 2 + 2), teks, font=f, fill=warna_teks, anchor="mm")
    return img


def adegan_penutup(cfg, d):
    """Kartu penutup: logo channel + tombol SUBSCRIBE yang 'diklik' (berubah jadi SUBSCRIBED)."""
    ch = cfg.get("channel", {})
    els = []
    y = Y0 + 70
    ik = ikon(ch.get("ikon_penutup", "💡"), 170)
    if ik:
        els.append(El(ik, _tengah_x(ik), y, 0.05, "pop"))
        y += ik.height + 40
    logo = blok("YOU SHOULD KNOW", 116, maks_baris=1)
    els.append(El(logo, _tengah_x(logo), y, 0.15, "naik"))
    y += logo.height
    rep = pil("REPUBLIC", 58, isi="kuning")
    els.append(El(rep, _tengah_x(rep), y, 0.3, "pop"))
    y += rep.height + 40
    sl = blok(ch.get("slogan", "Tiny things. Real reasons."), 60, gaya="SemiBold SemiCondensed", maks_baris=2,
              warna="redup")
    els.append(El(sl, _tengah_x(sl), y, 0.4, "naik"))
    y += sl.height + 70
    t_klik = max(1.4, d - 1.1)  # tombol merah tampil selama mungkin, "diklik" menjelang akhir
    sub = _tombol("SUBSCRIBE", (229, 33, 30))
    x_sub = _tengah_x(sub) - 40
    els.append(El(sub, x_sub, y, 0.6, "pop", dur=0.5))
    sudah = _tombol("SUBSCRIBED", (62, 70, 84), warna_teks=(225, 230, 238))
    els.append(El(sudah, x_sub + (sub.width - sudah.width) // 2, y, t_klik, "pop", dur=0.35))
    bel = ikon("🔔", 110)
    if bel:
        els.append(El(bel, x_sub + sub.width + 6, y + (sub.height - bel.height) // 2, 0.9, "pop"))
    tangan = ikon("👆", 120)
    if tangan:
        els.append(El(tangan, x_sub + sub.width // 2 + 40, y + sub.height - 50, t_klik - 0.35, "naik", dur=0.3))
    y += sub.height + 50
    aj = blok(ch.get("ajakan", "for the next tiny thing"), 58, gaya="SemiBold Condensed", maks_baris=2)
    els.append(El(aj, _tengah_x(aj), y, 0.8, "naik"))
    return els


PEMBUAT = {"sampul": adegan_sampul, "foto": adegan_foto, "angka": adegan_angka, "daftar": adegan_daftar,
           "banding": adegan_banding, "langkah": adegan_langkah, "fakta": adegan_fakta, "bar": adegan_bar}


# ---------- latar, header, subtitle ----------
def _latar():
    tinggi = H + 216
    img = Image.new("RGB", (W, tinggi))
    arr = np.zeros((tinggi, W, 3), dtype=np.float32)
    k = np.linspace(0, 1, tinggi)[:, None]
    for i in range(3):
        arr[:, :, i] = C["bg"][i] + (C["bg2"][i] - C["bg"][i]) * np.sin(k * math.pi * (tinggi / H))[:, :] ** 2
    img = Image.fromarray(arr.clip(0, 255).astype(np.uint8))
    lap = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lap)
    for x in range(0, W + 1, 54):
        mayor = x % 216 == 0
        d.line([(x, 0), (x, tinggi)], fill=C["grid"] + ((26 if mayor else 11),), width=2 if mayor else 1)
    for y in range(0, tinggi + 1, 54):
        mayor = y % 216 == 0
        d.line([(0, y), (W, y)], fill=C["grid"] + ((26 if mayor else 11),), width=2 if mayor else 1)
    img = Image.alpha_composite(img.convert("RGBA"), lap).convert("RGB")
    # vignette
    vg = Image.new("L", (W, tinggi), 0)
    ImageDraw.Draw(vg).ellipse([-W * 0.4, -tinggi * 0.15, W * 1.4, tinggi * 1.15], fill=255)
    vg = vg.filter(ImageFilter.GaussianBlur(160))
    gelap = Image.new("RGB", img.size, (4, 8, 14))
    return Image.composite(img, gelap, vg)


def _header(episode):
    img = Image.new("RGBA", (W, 150), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([70, 22, 92, 44], fill=C["kuning"])
    d.text((106, 6), "YOU SHOULD KNOW", font=F(48), fill=C["teks"])
    d.text((108, 60), "R E P U B L I C", font=F(30, "SemiBold Condensed"), fill=C["kuning"])
    ep = pil(f"#{episode:03d}", 42, isi="kartu2", warna="teks")
    img.alpha_composite(ep, (W - 70 - ep.width, 14))
    return img


class Subtitle:
    def __init__(self, kata):
        self.grup = []
        cur = []
        for k in kata:
            cur.append(k)
            if len(cur) >= 4 or len(" ".join(x[2] for x in cur)) >= 22 or k[3]:
                self.grup.append(cur)
                cur = []
        if cur:
            self.grup.append(cur)
        self.cache = {}

    def _img(self, gi, aktif):
        if (gi, aktif) in self.cache:
            return self.cache[(gi, aktif)]
        kata = [re.sub(r"[.,;:\"“”()*]+$", "", re.sub(r"[\"“”()*]", "", x[2])).upper() for x in self.grup[gi]]
        f = F(62)
        sp = f.getlength(" ")
        lebar = [f.getlength(w) for w in kata]
        tw = sum(lebar) + sp * (len(kata) - 1)
        img = Image.new("RGBA", (int(tw) + 40, 100), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        x = 20
        for i, w in enumerate(kata):
            d.text((x, 14), w, font=f, fill=C["kuning"] if i == aktif else C["teks"], stroke_width=7, stroke_fill=(0, 0, 0))
            x += lebar[i] + sp
        self.cache[(gi, aktif)] = img
        return img

    def tempel(self, frame, t):
        for gi, g in enumerate(self.grup):
            akhir = self.grup[gi + 1][0][0] if gi + 1 < len(self.grup) else g[-1][1] + 0.4
            if g[0][0] <= t < min(akhir, g[-1][1] + 0.6):
                aktif = max(i for i, x in enumerate(g) if t >= x[0]) if t >= g[0][0] else 0
                img = self._img(gi, aktif)
                frame.paste(img, ((W - img.width) // 2, 1400), img)
                return


# ---------- efek suara ----------
def _sfx(durasi, peristiwa, sr):
    out = np.zeros(int(durasi * sr) + sr, dtype=np.float32)
    rnd = np.random.default_rng(7)
    for t, jenis in peristiwa:
        i = int(t * sr)
        if jenis == "pop":
            n = int(0.07 * sr)
            tt = np.arange(n) / sr
            f = np.linspace(700, 1100, n)
            s = np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-tt * 55) * 0.10
        else:  # whoosh
            n = int(0.28 * sr)
            s = rnd.standard_normal(n).astype(np.float32)
            s = np.convolve(s, np.ones(24) / 24, mode="same")
            env = np.sin(np.linspace(0, np.pi, n)) ** 2
            s = s * env * 0.16
        out[i:i + len(s)] += s[: max(0, len(out) - i)]
    return out


def _campur_sfx(wav_in, wav_out, peristiwa):
    with wave.open(str(wav_in), "rb") as w:
        sr, n = w.getframerate(), w.getnframes()
        suara = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    sfx = _sfx(n / sr, peristiwa, sr)[:n]
    gabung = np.clip(suara + sfx, -1, 1)
    with wave.open(str(wav_out), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((gabung * 32767).astype(np.int16).tobytes())


# ---------- rakit ----------
def periksa_visual(v):
    """Masalah pada satu spesifikasi visual (kosong = layak)."""
    if not isinstance(v, dict) or v.get("tipe") not in TIPE:
        return [f"tipe visual tidak dikenal: {v.get('tipe') if isinstance(v, dict) else v}"]
    t, m = v["tipe"], []
    perlu = {"sampul": ["judul"], "foto": ["judul"], "angka": ["angka", "keterangan"], "daftar": ["judul", "item"],
             "banding": ["kiri", "kanan"], "langkah": ["judul", "item"], "fakta": ["teks"], "bar": ["judul", "item"]}[t]
    for k in perlu:
        if not v.get(k):
            m.append(f"visual {t} tanpa '{k}'")
    if t in ("daftar", "langkah") and v.get("item") and not 2 <= len(v["item"]) <= 4:
        m.append(f"visual {t} harus 2-4 item")
    if t == "bar" and v.get("item") and not all(isinstance(i, dict) and "nilai" in i for i in v["item"]):
        m.append("visual bar: tiap item perlu 'nilai'")
    semua_ikon = [v.get("ikon")] + [i.get("ikon") for i in v.get("item", []) if isinstance(i, dict)]
    semua_ikon += [s.get("ikon") for s in (v.get("kiri"), v.get("kanan")) if isinstance(s, dict)]
    for ik in semua_ikon:
        if ik and not ada_ikon(ik):
            m.append(f"ikon {ik!r} tidak tersedia (pilih emoji satu karakter lain)")
    return m


def rakit(data, gambar, rentang, kata, narasi_wav, durasi, tujuan, cfg, episode=1):
    """data: naskah gaya infografis. gambar: {indeks_adegan: path}. rentang: per potongan (hook, segmen..., penutup)."""
    BAHASA["kode"] = cfg.get("bahasa_video", "en")
    visual =[data["visual_hook"]] + [s["visual"] for s in data["segmen"]]
    n = len(visual) + 1  # + penutup
    mulai = [max(0.0, rentang[i][0] - 0.12) for i in range(n)]
    batas = mulai[1:] + [durasi]
    adegan, sfx = [], []
    for i in range(n):
        d = batas[i] - mulai[i]
        if i < len(visual):
            v = visual[i]
            els = PEMBUAT[v["tipe"]](v, d, gambar.get(i))
        else:
            els = adegan_penutup(cfg, d)
        for e in els:
            e.t0 += mulai[i]
            if e.anim in ("pop", "naik", "kiri"):
                sfx.append((e.t0, "pop"))
        adegan.append((mulai[i], batas[i], els))
        if i > 0:
            sfx.append((max(0, mulai[i] - 0.1), "whoosh"))
    # pop terlalu rapat terdengar berisik: sisakan satu per 0.25 detik
    sfx.sort()
    rapi, akhir = [], -1
    for t, j in sfx:
        if j == "whoosh" or t - akhir >= 0.25:
            rapi.append((t, j))
            if j == "pop":
                akhir = t
    wav_sfx = Path(narasi_wav).with_name("narasi_sfx.wav")
    _campur_sfx(narasi_wav, wav_sfx, rapi)

    latar = _latar()
    header = _header(episode)
    sub = Subtitle(kata)
    musik = sorted(p for p in D_MUSIK.glob("*") if p.suffix.lower() in (".mp3", ".wav", ".m4a", ".ogg", ".flac"))
    cmd = [ffmpeg_exe(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-i", str(wav_sfx)]
    suara = "[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000"
    if musik:
        lagu = random.choice(musik)
        log.info(f"  musik latar: {lagu.name}")
        cmd += ["-stream_loop", "-1", "-i", str(lagu)]
        fc = (f"{suara}[v];[2:a]aresample=48000,volume={cfg['volume_musik']},"
              f"afade=t=out:st={max(0, durasi - 2):.2f}:d=2[m];[v][m]amix=inputs=2:duration=first:normalize=0[a]")
    else:
        fc = f"{suara}[a]"
    cmd += ["-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-t", f"{durasi:.3f}", "-c:v", "libx264",
            "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-profile:v", "high", "-g", str(FPS * 2),
            "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-movflags", "+faststart", str(tujuan)]
    errlog = Path(tujuan).with_suffix(".ffmpeg.log")
    KELUAR = 0.22
    with open(errlog, "wb") as ef:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=ef, creationflags=TANPA_JENDELA)
        try:
            for fi in range(math.ceil(durasi * FPS)):
                t = fi / FPS
                geser = int(t * 14) % 216
                frame = latar.crop((0, geser, W, geser + H))
                frame.paste(header, (0, 130), header)
                # bilah progres
                d = ImageDraw.Draw(frame)
                d.rounded_rectangle([70, 300, W - 70, 306], 3, fill=C["garis"])
                d.rounded_rectangle([70, 300, 70 + int((W - 140) * min(1, t / durasi)), 306], 3, fill=C["kuning"])
                for (m0, m1, els) in adegan:
                    if t < m0 - 0.01 or t > m1 + KELUAR:
                        continue
                    keluar = 1.0 if t <= m1 - 0.02 or m1 >= durasi - 0.01 else max(0.0, 1 - (t - (m1 - 0.02)) / KELUAR)
                    for e in els:
                        e.tempel(frame, t, keluar)
                sub.tempel(frame, t)
                proc.stdin.write(frame.tobytes())
                if fi % (FPS * 10) == 0:
                    log.info(f"  render {t:4.0f}/{durasi:.0f} dtk")
            proc.stdin.close()
        except BrokenPipeError:
            pass
        kode = proc.wait()
    if kode != 0:
        raise RuntimeError("ffmpeg gagal merakit video:\n" + errlog.read_text(encoding="utf-8", errors="replace")[-1500:])
    errlog.unlink(missing_ok=True)
    return Path(tujuan)
