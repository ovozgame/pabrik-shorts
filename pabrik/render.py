"""Merakit video vertikal 1080x1920: gambar bergerak (Ken Burns), transisi, subtitle per kata, narasi + musik."""
import logging
import math
import random
import re
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from .dasar import D_MUSIK, TANPA_JENDELA, ffmpeg_exe

log = logging.getLogger("pabrik")
W, H, FPS = 1080, 1920, 60
XF = 0.35  # durasi transisi silang (detik)
ZOOM = 1.14
KUNING = (255, 214, 0)
FONT_DIR = Path("C:/Windows/Fonts")


def _font(nama_nama, ukuran):
    for n in nama_nama:
        p = FONT_DIR / n
        if p.exists():
            return ImageFont.truetype(str(p), ukuran)
    return ImageFont.load_default(ukuran)


FONT_CAPTION = ["ariblk.ttf", "impact.ttf", "arialbd.ttf"]
FONT_JUDUL = ["segoeuib.ttf", "arialbd.ttf"]


# ---------- gambar bergerak ----------
class Klip:
    GERAK = ["zoom_masuk", "zoom_keluar", "geser_atas", "geser_bawah", "geser_kiri", "geser_kanan"]

    def __init__(self, path, mulai, selesai, gerak):
        img = Image.open(path).convert("RGB")
        a = W / H
        # potong ke rasio 9:16 lalu perbesar sekali (LANCZOS) supaya tiap bingkai cukup diperkecil sedikit
        if img.width / img.height > a:
            cw = int(img.height * a)
            img = img.crop(((img.width - cw) // 2, 0, (img.width - cw) // 2 + cw, img.height))
        else:
            ch = int(img.width / a)
            img = img.crop((0, (img.height - ch) // 2, img.width, (img.height - ch) // 2 + ch))
        skala = W * ZOOM / img.width
        self.img = img.resize((round(img.width * skala), round(img.height * skala)), Image.LANCZOS)
        self.mulai, self.selesai, self.gerak = mulai - XF / 2, selesai + XF / 2, gerak

    def bingkai(self, t):
        p = min(1.0, max(0.0, (t - self.mulai) / max(0.1, self.selesai - self.mulai)))
        g = self.gerak
        if g == "zoom_masuk":
            z, fx, fy = 1 + (ZOOM - 1) * p, 0.5, 0.45
        elif g == "zoom_keluar":
            z, fx, fy = ZOOM - (ZOOM - 1) * p, 0.5, 0.45
        elif g == "geser_atas":
            z, fx, fy = ZOOM, 0.5, 1 - p
        elif g == "geser_bawah":
            z, fx, fy = ZOOM, 0.5, p
        elif g == "geser_kiri":
            z, fx, fy = ZOOM, 1 - p, 0.5
        else:
            z, fx, fy = ZOOM, p, 0.5
        iw, ih = self.img.size
        cw, ch = iw / z, ih / z  # ukuran potongan pada zoom z (z=ZOOM -> 1:1 dengan layar)
        x0, y0 = (iw - cw) * fx, (ih - ch) * fy
        return self.img.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))


# ---------- subtitle ----------
def kelompokkan(kata):
    """kata: [(mulai, selesai, teks, putus)] -> kelompok 1-3 kata yang tampil bersama."""
    grup, cur = [], []
    for k in kata:
        cur.append(k)
        teks = " ".join(x[2] for x in cur)
        if len(cur) >= 3 or len(teks) >= 13 or k[3]:
            grup.append(cur)
            cur = []
    if cur:
        grup.append(cur)
    hasil = []
    for i, g in enumerate(grup):
        akhir = g[-1][1] + 0.35
        if i + 1 < len(grup):
            akhir = min(grup[i + 1][0][0], akhir if grup[i + 1][0][0] - g[-1][1] > 0.6 else grup[i + 1][0][0])
        hasil.append({"mulai": g[0][0], "akhir": akhir, "kata": g})
    return hasil


class Caption:
    def __init__(self, grup):
        self.grup = grup
        self.cache = {}

    def _gambar(self, gi, aktif):
        kunci = (gi, aktif)
        if kunci in self.cache:
            return self.cache[kunci]
        # tanda baca penutup (titik/koma) tidak ditampilkan; tanya & seru tetap
        kata = [re.sub(r"[.,;:]+$", "", re.sub(r"[\"“”()]", "", x[2])).upper() for x in self.grup[gi]["kata"]]
        ukuran = 92
        while True:
            f = _font(FONT_CAPTION, ukuran)
            spasi = f.getlength(" ")
            lebar = [f.getlength(w) for w in kata]
            total = sum(lebar) + spasi * (len(kata) - 1)
            if total <= 960 or ukuran <= 56:
                break
            ukuran -= 6
        s = 9
        img = Image.new("RGBA", (int(total) + s * 4, int(ukuran * 1.45) + s * 4), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        x = s * 2
        for i, w in enumerate(kata):
            d.text((x, s * 2 + 6), w, font=f, fill=(0, 0, 0, 150), stroke_width=s, stroke_fill=(0, 0, 0, 150))  # bayangan
            d.text((x, s * 2), w, font=f, fill=KUNING if i == aktif else (255, 255, 255), stroke_width=s, stroke_fill=(0, 0, 0))
            x += lebar[i] + spasi
        self.cache[kunci] = img
        return img

    def tempel(self, frame, t):
        for gi, g in enumerate(self.grup):
            if g["mulai"] <= t < g["akhir"]:
                aktif = 0
                for i, x in enumerate(g["kata"]):
                    if t >= x[0]:
                        aktif = i
                img = self._gambar(gi, aktif)
                umur = t - g["mulai"]
                if umur < 0.12:  # efek "pop"
                    k = 0.82 + 0.18 * math.sin(umur / 0.12 * math.pi / 2)
                    img = img.resize((max(1, int(img.width * k)), max(1, int(img.height * k))), Image.BILINEAR)
                frame.paste(img, ((W - img.width) // 2, int(H * 0.64) - img.height // 2), img)
                return


def _judul(teks):
    f = _font(FONT_JUDUL, 62)
    baris, cur = [], ""
    for w in teks.split():
        coba = (cur + " " + w).strip()
        if f.getlength(coba) > 880 and cur:
            baris.append(cur)
            cur = w
        else:
            cur = coba
    baris.append(cur)
    baris = baris[:3]
    tinggi = 80 * len(baris) + 50
    img = Image.new("RGBA", (W - 100, tinggi), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, img.width - 1, tinggi - 1], radius=36, fill=(0, 0, 0, 165))
    for i, b in enumerate(baris):
        d.text((img.width / 2, 25 + i * 80 + 40), b, font=f, fill=(255, 255, 255), anchor="mm")
    return img


def _masker_gelap():
    """Gradasi gelap tetap di layar supaya subtitle selalu terbaca."""
    m = Image.new("L", (1, H))
    for y in range(H):
        k = y / H
        if k < 0.12:
            a = 90 * (1 - k / 0.12)
        elif k < 0.45:
            a = 0
        elif k < 0.75:
            a = 120 * (k - 0.45) / 0.30
        else:
            a = 120 + 40 * (k - 0.75) / 0.25
        m.putpixel((0, y), int(a))
    return m.resize((W, H))


# ---------- rakit ----------
def rakit(gambar, batas, kata, narasi_wav, durasi, judul, tujuan, cfg):
    """gambar: n path; batas: n+1 waktu batas tiap gambar (detik); kata: [(mulai, selesai, teks)]."""
    gerak = random.sample(Klip.GERAK, k=len(Klip.GERAK))
    klip = [Klip(p, batas[i], batas[i + 1], gerak[i % len(gerak)]) for i, p in enumerate(gambar)]
    cap = Caption(kelompokkan(kata))
    jdl = _judul(judul)
    gelap = _masker_gelap()
    ya, yb = int(H * 0.12), int(H * 0.45)
    gelap_atas, gelap_bawah = gelap.crop((0, 0, W, ya)), gelap.crop((0, yb, W, H))

    musik = sorted([p for p in D_MUSIK.glob("*") if p.suffix.lower() in (".mp3", ".wav", ".m4a", ".ogg", ".flac")])
    ff = ffmpeg_exe()
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", str(narasi_wav)]
    suara = "[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000"
    if musik:
        lagu = random.choice(musik)
        log.info(f"  musik latar: {lagu.name}")
        cmd += ["-stream_loop", "-1", "-i", str(lagu)]
        fc = (f"{suara}[v];[2:a]aresample=48000,volume={cfg['volume_musik']},"
              f"afade=t=out:st={max(0, durasi - 2):.2f}:d=2[m];[v][m]amix=inputs=2:duration=first:normalize=0[a]")
    else:
        fc = f"{suara}[a]"
    cmd += ["-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-t", f"{durasi:.3f}",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-profile:v", "high",
            "-g", str(FPS * 2), "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-movflags", "+faststart", str(tujuan)]

    errlog = Path(tujuan).with_suffix(".ffmpeg.log")
    with open(errlog, "wb") as ef:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=ef, creationflags=TANPA_JENDELA)
        n = math.ceil(durasi * FPS)
        try:
            for f in range(n):
                t = f / FPS
                i = max(0, min(len(klip) - 1, next((j for j in range(len(klip)) if t < batas[j + 1]), len(klip) - 1)))
                frame = klip[i].bingkai(t)
                if i + 1 < len(klip) and t > batas[i + 1] - XF / 2:
                    a = (t - (batas[i + 1] - XF / 2)) / XF
                    frame = Image.blend(frame, klip[i + 1].bingkai(t), min(1, a))
                elif i > 0 and t < batas[i] + XF / 2:
                    a = (t - (batas[i] - XF / 2)) / XF
                    frame = Image.blend(klip[i - 1].bingkai(t), frame, min(1, a))
                frame.paste((0, 0, 0), (0, 0, W, ya), gelap_atas)  # hanya area yang memang digelapkan
                frame.paste((0, 0, 0), (0, yb, W, H), gelap_bawah)
                if t < 3.0:
                    alfa = 1.0 if t < 2.6 else (3.0 - t) / 0.4
                    m = jdl.getchannel("A").point(lambda v, a=alfa: int(v * a))
                    frame.paste(jdl, (50, 230), m)
                cap.tempel(frame, t)
                proc.stdin.write(frame.tobytes())
                if f % (FPS * 10) == 0:
                    log.info(f"  render {t:4.0f}/{durasi:.0f} dtk")
            proc.stdin.close()
        except BrokenPipeError:
            pass
        kode = proc.wait()
    if kode != 0:
        raise RuntimeError("ffmpeg gagal merakit video:\n" + errlog.read_text(encoding="utf-8", errors="replace")[-1500:])
    errlog.unlink(missing_ok=True)
    return Path(tujuan)
