# Format naskah YouShouldKnowRepublic (SIMULASI 3D, bahasa Inggris)

Channel: **YouShouldKnowRepublic**, "useless" education about tiny everyday things (objects, habits, symbols,
designs, codes, labels) that turn out to have a detailed reason. **Semua isi naskah dalam bahasa Inggris** (narasi,
teks visual, judul, deskripsi, tag). Gaya bicara: santai, penasaran, kalimat pendek, untuk penonton global.
Satu video ±45 detik = **110–125 kata** total (hook + segmen + penutup).

**Gaya video = simulasi visual 3D dari bendanya, BUKAN kartu teks.** Setiap naskah WAJIB punya program simulasi
`naskah/simulasi/<nama>.js` dan kunci `"simulasi": "<nama>.js"` di JSON. Narasi menjelaskan, gambar 3D memperlihatkan:
benda dimodel dari bentuk dasar, bagian-bagiannya bergerak/terurai, aliran udara/air/cahaya digambarkan dengan partikel,
gaya dengan panah, kamera berpindah sudut tiap segmen. Teks di layar hanya label penunjuk 1–3 kata (subtitle & kartu
SUBSCRIBE penutup ditambahkan otomatis). Contoh lengkap yang bagus: `naskah/simulasi/jendela-pesawat.js`.
Field `visual` per segmen tetap diisi (dipakai sebagai cadangan kalau simulasi gagal dirender).

## Program simulasi (Three.js r170)

```js
export default function (T, K, dunia, waktu) {   // T = THREE, K = toolkit, dunia = THREE.Group tempat semua benda
  const S = waktu.segmen, s = i => S[Math.min(i, S.length - 1)];   // S[0]=hook, S[1..n]=segmen, S[n+1]=penutup; {mulai, akhir} detik
  // ... bangun benda sekali di sini, tambahkan ke dunia ...
  return (t) => { /* dipanggil tiap bingkai dengan waktu t (detik): atur posisi, kamera, label */ };
}
```
Aturan: **jangan import apa pun**; semua animasi dihitung dari `t` (deterministik, tanpa Date/Math.random — pakai `K.acak(seed)`);
hindari membuat objek baru di dalam fungsi per-bingkai. Satuan bebas, tapi benda utama ±2–4 satuan.

Toolkit `K`:
- Bahan: `K.bahan(warna, {kasar, logam, pijar, opacity, duaSisi})`, kaca: `K.bahan(warna, {kaca:true, opacity})`. Warna merek: `K.warna.kuning/biru/mint/koral/merah/teks`.
- Bentuk (sudah memberi & menerima bayangan): `K.kotak(w,h,d,bahan,{r})`, `K.silinder(rAtas,rBawah,h,bahan,{seg,terbuka,sudut})`,
  `K.bola(r,bahan)`, `K.torus(r,tabung,bahan,{busur})`, `K.kapsul(r,panjang,bahan)`, `K.lathe([[x,y],...],bahan)` (benda putar: botol, tutup, gelas),
  `K.ekstrusi(shape, tebal, bahan, {lubang:[path...], bevel})` dengan `K.persegiBulat(w,h,r,cx,cy,sebagaiLubang)`, `K.lingkaran(r,cx,cy)`, `K.bentuk([[x,y],...])`,
  `K.tabung([[x,y,z],...], r, bahan)` (kabel, selang, jalur), `K.teks3D(str, ukuran, warna)` (angka/huruf timbul, pakai seperlunya).
- Penanda: `K.panah(warna,{tebal})` → `.atur(dari, ke, p)` (p 0..1 = panjang tumbuh); `K.aliran([[x,y,z],...], {jumlah, warna, ukuran, kecepatan, sebar})` → `.perbarui(t, kekuatan0..1)` (partikel udara/air/embun/sinyal);
  `K.label(teks, {pos:[x,y,z], ke:[x,y,z], warna, tinggi:0.32})` (selalu menghadap kamera, garis penunjuk ke titik `ke`); `K.ikon(emoji, ukuran)`; `K.tepi(mesh, warna)` (garis tepi untuk kaca).
- Waktu & gerak: `K.kunci(t, [[t0,nilai],[t1,nilai],...])` (angka atau array, easing halus), `K.kamera(t, [{t, pos:[x,y,z], lihat:[x,y,z]}, ...])`,
  `K.muncul(obj,t,t0,dur)`, `K.hilang(obj,t,t0,dur)`, `K.denyut(mesh,t,warna,kuat)` (menyorot bagian penting), `K.potong(mesh,[nx,ny,nz],jarak)` (penampang/cutaway),
  `K.kanvas(w,h,(ctx,w,h)=>{...})` (tekstur: langit, dial, layar, stiker), `K.lantai(y)` (tinggi lantai studio, bawaan -3.5), `K.ease`, `K.prog`, `K.clamp`, `K.acak(seed)`.

Komposisi (layar 9:16, kamera fov 35): header ada di 16% atas dan subtitle di ±73% tinggi layar, jadi benda utama harus
berada di tengah. Jarak kamera ≈ 2.5–3 × ukuran benda yang ingin terlihat utuh; untuk benda yang terurai ke samping
lihat dari sudut ≤30° supaya muat di layar sempit. Label taruh di dekat benda, jangan di tepi kanan/kiri.
Setiap segmen = satu bidikan/aksi baru (urai, potong, alirkan, tekan, putar). Penutup: kembalikan benda utuh, kamera mundur.

**Wajib periksa sebelum menyimpan:** `shorts.bat pratinjau <file naskah.json>` membuat lembar 8 bingkai
(`kerja/pratinjau-*.png`). Lihat gambarnya; perbaiki kalau ada benda terpotong, label keluar layar/bertumpuk,
kamera terlalu dekat, atau adegan kosong. Ulangi sampai rapi.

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
