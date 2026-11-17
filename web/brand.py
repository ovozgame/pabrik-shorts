"""Membuat foto profil (800x800) dan banner (2560x1440) channel YouShouldKnowRepublic dengan gaya video."""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from pabrik.infografis import C, F, pil  # noqa: E402

OUT = Path(__file__).resolve().parent


def latar(w, h, langkah=40):
    img = Image.new("RGB", (w, h), C["bg"])
    gr = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(gr)
    for x in range(0, w + 1, langkah):
        mayor = (x // langkah) % 4 == 0
        d.line([(x, 0), (x, h)], fill=C["grid"] + ((40 if mayor else 16),), width=2 if mayor else 1)
    for y in range(0, h + 1, langkah):
        mayor = (y // langkah) % 4 == 0
        d.line([(0, y), (w, y)], fill=C["grid"] + ((40 if mayor else 16),), width=2 if mayor else 1)
    img = Image.alpha_composite(img.convert("RGBA"), gr)
    cahaya = Image.new("L", (w, h), 0)
    ImageDraw.Draw(cahaya).ellipse([w * 0.15, h * 0.1, w * 0.85, h * 0.9], fill=110)
    cahaya = cahaya.filter(ImageFilter.GaussianBlur(min(w, h) // 5))
    terang = Image.new("RGBA", (w, h), C["bg2"] + (255,))
    return Image.composite(terang, img, cahaya)


def avatar():
    s = 800
    img = latar(s, s, 50)
    d = ImageDraw.Draw(img)
    f = F(360)
    teks = "YSK"
    tw = f.getlength(teks)
    x, y = (s - tw) / 2, 175
    d.text((x + 6, y + 10), teks, font=f, fill=(0, 0, 0, 120))
    d.text((x, y), teks, font=f, fill=C["teks"])
    # kotak kuning khas header, menempel di sudut kiri atas huruf
    d.rectangle([x - 46, y + 52, x - 10, y + 88], fill=C["kuning"])
    d.rounded_rectangle([x + 4, y + 392, x + tw - 4, y + 410], 9, fill=C["kuning"])
    rep = pil("R E P U B L I C", 54, isi="kuning")
    img.alpha_composite(rep, ((s - rep.width) // 2, y + 440))
    img.convert("RGB").save(OUT / "avatar.png")


def banner():
    w, h = 2560, 1440
    img = latar(w, h, 60)
    d = ImageDraw.Draw(img)
    # area aman YouTube: 1546x423 di tengah
    f = F(190)
    judul = "YOU SHOULD KNOW"
    tw = f.getlength(judul)
    x, y = (w - tw) / 2 - 60, h / 2 - 190
    d.rectangle([x - 70, y + 40, x - 30, y + 80], fill=C["kuning"])
    d.text((x, y), judul, font=f, fill=C["teks"])
    rep = pil("R E P U B L I C", 66, isi="kuning")
    img.alpha_composite(rep, (int(x + tw + 30), int(y + 60)))
    sl = F(84, "SemiBold Condensed")
    slogan = "Tiny things. Real reasons."
    d.text(((w - sl.getlength(slogan)) / 2, y + 220), slogan, font=sl, fill=C["redup"])
    chip = pil("New Short every day", 52, isi="mint")
    img.alpha_composite(chip, ((w - chip.width) // 2, int(y + 340)))
    img.convert("RGB").save(OUT / "banner.png", quality=92)


if __name__ == "__main__":
    avatar()
    banner()
    print("ok", OUT / "avatar.png", OUT / "banner.png")
