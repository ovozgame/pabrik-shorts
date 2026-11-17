# Format naskah YouShouldKnowRepublic (gaya infografis, bahasa Inggris)

Channel: **YouShouldKnowRepublic**, "useless" education about tiny everyday things (objects, habits, symbols,
designs, codes, labels) that turn out to have a detailed reason. **Semua isi naskah dalam bahasa Inggris** (narasi,
teks visual, judul, deskripsi, tag). Gaya bicara: santai, penasaran, kalimat pendek, untuk penonton global.
Satu video ±45 detik = **110–125 kata** total (hook + segmen + penutup).

## Contoh topik yang cocok
Hole in a pen cap, numbers inside the plastic recycling triangle, the tiny pocket in jeans, bumps on the F and J keys,
the tiny hole in airplane windows, PLU codes on fruit stickers, DOT date code on tires, the cylinder on laptop charger
cables, black dots on car windshields, the arrow next to the fuel gauge, why A4 paper is 210×297 mm.
Hindari: politik, medis/kesehatan yang berisiko, keuangan, tokoh nyata, topik yang sudah ada di `naskah/terpakai`.

## Aturan akurasi (wajib)
- Setiap angka, tahun, nama standar, dan klaim harus dicek dari minimal 1 sumber yang bisa dibuka (utamakan Wikipedia,
  situs produsen/lembaga standar, atau media sains). Kalau ragu, buang klaimnya.
- Kalau "fakta populer" ternyata mitos, jadikan video pelurusan mitos (visual `fakta` dengan label `MYTH`).
- Cantumkan sumber yang benar-benar dibuka di `sumber`.
- Angka ditulis format Inggris: `1,200`, `0.5`, `75%`.

## Struktur JSON

```json
{
  "gaya": "infografis",
  "topik": "Hole in a pen cap",
  "judul": "Why Do Pen Caps Have a Hole?",
  "hook": "1-2 kalimat pembuka yang bikin penasaran (dibacakan)",
  "visual_hook": {"tipe": "sampul", "judul": "Why do pen caps have a *hole*?", "ikon": "🖊",
                   "gambar": "prompt SDXL (opsional)"},
  "segmen": [ {"teks": "narasi 14-28 kata", "visual": { ... }} ],
  "penutup": "Kalimat penutup singkat. Subscribe to You Should Know Republic for the next tiny thing.",
  "deskripsi": "2-4 kalimat ringkasan untuk deskripsi YouTube (Inggris)",
  "tag": ["6-10 kata kunci Inggris"],
  "sumber": [{"judul": "...", "url": "https://..."}]
}
```

- `judul` = judul YouTube, maks 60 karakter, menarik tapi jujur.
- 4–6 segmen. Setiap segmen membawa satu poin dan satu visual. Variasikan tipe visual (jangan semua `fakta`).
- `*kata*` di teks visual = disorot kuning. Teks visual singkat (maks ±12 kata), jangan menyalin narasi.
- `ikon` = SATU emoji satu karakter (🖊 💨 📏 🧴 🔑 ⚠ 💧). Emoji gabungan (keluarga, bendera, warna kulit) tidak tampil.
- `gambar` (opsional, hanya `sampul` dan `foto`): foto produk satu benda, tanpa teks, tanpa wajah orang nyata.
  Gambar dibuat ±1 menit per buah, jadi pakai seperlunya (0–2 per video).
- Penutup WAJIB mengajak subscribe dan menyebut "You Should Know Republic" (dipisah spasi) supaya dibaca benar oleh suara narasi.

## Tipe visual

| tipe | isi wajib | opsional | kegunaan |
|---|---|---|---|
| `sampul` | `judul` | `ikon`, `gambar`, `label` | hook, pertanyaan besar |
| `foto` | `judul` | `gambar`, `ikon`, `label` (≤3 kata kunci) | memperlihatkan bendanya |
| `angka` | `angka` (teks, mis. "8", "0.5", "1,200", "75%"), `keterangan` | `satuan`, `ikon` | satu angka penting, dianimasikan menghitung |
| `daftar` | `judul`, `item` (2–4: `{"ikon","teks"}` atau teks) | | beberapa alasan/fungsi |
| `banding` | `kiri`, `kanan` (`{"judul","teks","ikon"}`) | `judul`, `warna_kiri`, `warna_kanan` (koral/mint/biru/kuning) | A vs B, myth vs fact |
| `langkah` | `judul`, `item` (2–4 teks) | | urutan proses/sebab-akibat |
| `fakta` | `teks` | `label` (FACT/MYTH/TIP/IMPORTANT/WARNING), `ikon` | satu pernyataan kunci |
| `bar` | `judul`, `item` (2–5: `{"label","nilai": angka,"tampil": "teks nilai"}`) | | perbandingan besaran |

## Menyimpan ke bank
Simpan JSON (satu objek atau array) ke file, lalu jalankan:
`D:\clawd\pabrik-shorts\shorts.bat tambah-naskah path\ke\naskah.json` (memvalidasi lalu memasukkan ke `naskah/antri/`).
