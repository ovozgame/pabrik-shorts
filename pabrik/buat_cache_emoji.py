"""Pra-render emoji satu karakter (Segoe UI Emoji) ke fonts/emoji/<kode>.png, supaya video yang dirender
di server cloud (tanpa font Windows) memakai ikon yang sama persis. Dijalankan sekali di Windows."""
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

FONT = Path("C:/Windows/Fonts/seguiemj.ttf")
OUT = Path(__file__).resolve().parent.parent / "fonts" / "emoji"
UKURAN = 256


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    kode = sorted(c for c in TTFont(str(FONT)).getBestCmap() if c >= 0x2000 and c not in (0x200D, 0xFE0F, 0x20E3))
    f = ImageFont.truetype(str(FONT), UKURAN)
    n = 0
    for c in kode:
        img = Image.new("RGBA", (int(UKURAN * 1.6), int(UKURAN * 1.6)), (0, 0, 0, 0))
        ImageDraw.Draw(img).text((UKURAN * 0.2, UKURAN * 0.1), chr(c), font=f, embedded_color=True)
        kotak = img.getbbox()
        if not kotak:
            continue
        potong = img.crop(kotak)
        warna = potong.convert("RGB").getcolors(4096)
        if warna is not None and len(warna) <= 2:  # glyph hitam-putih biasa, bukan emoji berwarna
            continue
        potong.save(OUT / f"{c:x}.png", optimize=True)
        n += 1
    print(f"{n} emoji disimpan di {OUT}")


if __name__ == "__main__":
    sys.exit(main())
