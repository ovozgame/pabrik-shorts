# Pabrik Shorts — YouShouldKnowRepublic

Mesin otomatis untuk channel YouTube **YouShouldKnowRepublic** (@YouShouldKnowRepublic): Shorts infografis
**berbahasa Inggris** tentang hal-hal kecil sehari-hari yang ternyata punya alasan detail. Target 1 video per hari.
Tidak memakai LLM lokal Anda (Ollama/Voz.AI).

```
 18:17 WIB  GitHub Actions (server GitHub, laptop boleh mati; cadangan 20:43)  -> ambil 1 naskah dari bank di repo ovozgame/pabrik-shorts:
              suara narasi (Edge TTS en-US-BrianNeural) -> video infografis FULL 3D 1080x1920 (Three.js) -> upload ke YouTube
Senin 08:23 WIB GitHub Actions                             -> laporan mingguan dikirim sebagai Issue (masuk email)
 09:00      Tugas Claude (aplikasi Claude, saat laptop menyala) -> riset & cek fakta, tulis naskah, stok bank >= 10, push ke GitHub
 21:00      Tugas Windows (cadangan)                          -> kalau hari itu belum ada video, laptop yang membuat & mengunggah
```

Jadi upload harian tetap jalan walau laptop mati, selama stok naskah di bank masih ada (±10 hari). Riset naskah baru
terjadi saat laptop dan aplikasi Claude menyala. Semua pengecekan "sudah tayang hari ini" dan nomor episode diambil
langsung dari channel YouTube, jadi server dan laptop tidak pernah upload dobel.

Menjalankan manual di server: GitHub → repo `pabrik-shorts` → Actions → "Harian - buat & upload Short" → Run workflow
(`mode: uji` = render saja, hasil video bisa diunduh di bagian Artifacts).

## Cara memberi perintah
Cukup bilang ke Claude di chat, misalnya:
- "bikin video tentang kenapa kertas A4 ukurannya 210x297" -> Claude riset, tulis naskah, buat video
- "isi naskah lagi 7" -> 7 naskah baru (fakta dicek) ke bank
- "gimana performa channel?" -> `shorts riwayat --statistik`
- "upload 2 kali sehari" -> `shorts jadwal 12:00 18:00`

## Perintah langsung (terminal di folder ini)
| Perintah | Fungsi |
|---|---|
| `shorts buat` | Buat 1 video dari naskah berikutnya di bank, lalu upload |
| `shorts buat "Jeans"` | Buat video dari naskah bertopik itu |
| `shorts buat --tanpa-upload` | Hanya buat, simpan di `hasil\` |
| `shorts naskah` | Lihat bank naskah |
| `shorts tambah-naskah file.json` | Masukkan naskah (format: FORMAT-NASKAH.md) |
| `shorts tambah "topik"` / `shorts antrian` | Titip topik untuk riset berikutnya |
| `shorts riwayat --statistik` | Daftar video + link + views/likes |
| `shorts unggah` | Upload video yang tertunda |
| `shorts jadwal 18:00` / `shorts jadwal mati` | Atur / matikan upload harian |
| `shorts login` | Hubungkan ulang ke channel (kalau izin dicabut) |
| `shorts cek` | Periksa semua komponen |

## Akun & izin (sudah diatur 2026-11-17)
- Google Cloud project **Pabrik Shorts** (`pabrik-shorts-514916`), YouTube Data API v3 aktif, layar izin *In production*
  (token tidak kedaluwarsa tiap 7 hari). Halaman beranda/kebijakan privasi: artifact pribadi di claude.ai.
- Kunci client di `rahasia\client_secret.json`, token izin di `rahasia\token.json`. Jangan dibagikan.
- Izin bisa dicabut kapan saja di myaccount.google.com/permissions.

## Pengaturan (`pengaturan.json`)
| Kunci | Arti |
|---|---|
| `suara`, `kecepatan_suara` | Suara narasi Edge TTS (bawaan `en-US-BrianNeural`, `+6%`) |
| `bahasa_video` | `en` (format angka & teks bawaan Inggris) |
| `channel.slogan`, `channel.ajakan` | Teks di kartu penutup |
| `youtube.privasi` | `public` / `unlisted` / `private` |
| `youtube.tagar`, `youtube.tag_dasar` | Tagar & tag tambahan tiap video |
| `gaya_gambar_infografis` | Gaya prompt foto produk |
| `volume_musik` | Volume musik latar (taruh mp3 bebas royalti di `musik\`) |

## Soal menghasilkan uang
- Monetisasi YouTube Partner Program: 1.000 subscriber **dan** 10 juta views Shorts dalam 90 hari
  (atau 4.000 jam tayang video panjang dalam 12 bulan).
- YouTube menolak monetisasi konten massal/bertemplate ("inauthentic content"). Yang membantu channel ini: riset fakta
  nyata dengan sumber, desain infografis sendiri yang konsisten, variasi tipe visual, dan label konten sintetis.
- Titip topik sendiri sesekali dan tonton beberapa hasil. Penghasilan tidak dijamin.

## Kalau ada masalah
- Log: `log\` (satu file per hari). Video jadi: `hasil\<tanggal-topik>\` (video.mp4, sampul.jpg, info.json).
- Naskah terpakai: `naskah\terpakai\`. Naskah tema lama (fakta unik Indonesia): `naskah\arsip-fakta-unik\`.
- File video yang sudah diunggah dihapus otomatis setelah 30 hari (info.json tetap disimpan).
