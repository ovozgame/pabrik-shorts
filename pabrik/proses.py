"""Alur lengkap: naskah (dari bank) -> suara -> gambar -> video -> upload."""
import shutil
import time
import traceback
from datetime import datetime, timedelta
from pathlib import Path

from . import naskah as nk
from . import render, suara, unggah, visual
from .dasar import (D_HASIL, D_KERJA, Kunci, baca_antrian, baca_riwayat, muat_pengaturan, siapkan_log, simpan_json,
                    slug, tambah_riwayat, tulis_antrian)


def _deskripsi_lengkap(data, kredit, cfg):
    en = cfg.get("bahasa_video") == "en"
    bagian = [data["deskripsi"], ""]
    for s in data.get("sumber", [])[:3]:
        bagian.append(f"{'Source' if en else 'Sumber'}: {s.get('judul') or s['url']} ({s['url']})")
    if en:
        kredit = [k.replace("Gambar dibuat dengan AI", "Images generated with AI").replace("Foto: ", "Photo: ")
                  for k in kredit]
    bagian += kredit
    bagian.append("Script written with AI assistance (Claude), AI voice narration." if en
                  else "Naskah ditulis dengan bantuan AI (Claude), narasi suara AI.")
    tagar = list(cfg["youtube"]["tagar"])
    for t in data.get("tag", [])[:2]:
        t = "".join(ch for ch in t.title() if ch.isalnum())
        if t and t.lower() not in [x.lower() for x in tagar]:
            tagar.append(t)
    bagian += ["", " ".join("#" + t for t in tagar[:5])]
    return "\n".join(bagian)


def isi_ulang(cfg, log, jumlah=None, topik_khusus=None):
    """Tulis naskah baru lewat claude CLI (kalau sudah login). Topik dari antrian dipakai lebih dulu."""
    if not nk.claude_siap():
        log.info("Penulis otomatis (claude CLI) belum siap/login; bank naskah tidak bisa diisi otomatis.")
        return []
    antrian = baca_antrian()
    jumlah = jumlah or cfg["isi_ulang_naskah"]["jumlah"]
    minta = [topik_khusus] if topik_khusus else antrian[:jumlah]
    baru = nk.tulis_lewat_claude(jumlah, cfg, minta, nk.topik_terpakai())
    ditulis = {nk.muat(p)["topik"].lower() for p in baru}
    tulis_antrian([t for t in antrian if t.lower() not in ditulis])
    return baru


def _ambil_naskah(cfg, log, topik):
    if topik:
        p = nk.cari(topik)
        if not p:
            baru = isi_ulang(cfg, log, 1, topik)
            p = baru[0] if baru else None
        if not p:
            raise RuntimeError(f"Belum ada naskah untuk '{topik}' di bank. Minta Claude di chat: tulis naskah tentang {topik}")
        return p
    # Lewati naskah yang judulnya sudah ada di channel (mis. sudah diunggah dari mesin lain).
    try:
        ada = {v["judul"].strip().lower() for v in unggah.daftar_upload()} if unggah.sudah_login() else set()
    except Exception:
        ada = set()
    # Naskah yang sudah punya simulasi 3D didahulukan (gaya utama channel); sisanya menunggu simulasinya ditulis.
    def _punya_simulasi(p):
        try:
            return bool(nk.muat(p).get("simulasi"))
        except Exception:
            return False

    urutan = sorted(nk.daftar(), key=lambda p: (not _punya_simulasi(p), p.name))
    for p in urutan:
        try:
            judul = nk.muat(p)["judul"].strip().lower()
        except Exception as e:
            log.info(f"Naskah {p.name} dilewati: {e}")
            continue
        if judul in ada:
            log.info(f"Naskah '{judul}' sudah tayang di channel, dipindah ke terpakai.")
            nk.tandai_terpakai(p)
            continue
        return p
    isi_ulang(cfg, log)
    bank = nk.daftar()
    if not bank:
        raise RuntimeError("Bank naskah kosong. Minta Claude di chat: isi naskah lagi")
    return bank[0]


def buat_video(topik=None, unggah_ya=True, privasi=None):
    cfg = muat_pengaturan()
    log = siapkan_log()
    with Kunci():
        try:
            return _buat(cfg, log, topik, unggah_ya, privasi)
        except Exception:
            log.info("GAGAL:\n" + traceback.format_exc())
            raise


def _buat(cfg, log, topik, unggah_ya, privasi):
    t0 = time.time()
    path_naskah = _ambil_naskah(cfg, log, topik)
    data = nk.muat(path_naskah)
    log.info(f"Naskah: {data['judul']}  ({nk.jumlah_kata(data)} kata, {len(data['segmen'])} segmen)")

    vid_id = f"{datetime.now():%Y%m%d-%H%M}-{slug(data['topik'])}"
    kerja, folder = D_KERJA / vid_id, D_HASIL / vid_id
    kerja.mkdir(parents=True, exist_ok=True)
    folder.mkdir(parents=True, exist_ok=True)

    log.info("Membuat suara narasi...")
    potongan = [data["hook"], *[s["teks"] for s in data["segmen"]], data["penutup"]]
    wav, durasi, rentang, kata = suara.buat_narasi(potongan, cfg, kerja)
    log.info(f"  durasi {durasi:.1f} detik")

    gaya = data.get("gaya", "foto")
    if gaya == "infografis":
        from . import infografis

        vis = [data["visual_hook"]] + [s["visual"] for s in data["segmen"]]
        butuh = {i: v["gambar"] for i, v in enumerate(vis) if v.get("gambar") and v["tipe"] in ("sampul", "foto")}
        peta, kredit = {}, []
        if butuh:
            log.info(f"Membuat {len(butuh)} gambar...")
            hasil, kredit = visual.siapkan(list(butuh.values()), cfg, kerja, cadangan=False,
                                           gaya=cfg["gaya_gambar_infografis"])
            peta = {i: p for i, p in zip(butuh, hasil) if p}
        try:  # nomor episode dari jumlah video di channel (sama benar di laptop maupun di server)
            episode = 1 + len(episode_di_channel())
        except Exception:
            episode = 1 + sum(1 for r in baca_riwayat() if str(r.get("gaya", "")).startswith("infografis") and r.get("status") == "diunggah")
        log.info(f"Merakit video infografis (episode #{episode:03d})...")
        mp4 = None
        if cfg.get("gaya_render", "3d") == "3d":
            try:
                from . import render3d

                log.info("  gaya: full 3D")
                mp4 = render3d.rakit(data, peta, rentang, kata, wav, durasi, folder / "video.mp4", cfg, episode)
                gaya = "infografis-3d"
            except Exception as e:  # 3D gagal: video tetap dibuat dengan gaya 2D supaya jadwal tidak terlewat
                log.info(f"  render 3D gagal, pakai gaya 2D: {str(e)[:300]}")
        if mp4 is None:
            mp4 = infografis.rakit(data, peta, rentang, kata, wav, durasi, folder / "video.mp4", cfg, episode)
        _cuplik(mp4, folder / "sampul.jpg", min(2.0, durasi / 2))
    else:
        log.info("Membuat gambar...")
        prompt_gambar = [data["gambar_hook"], *[s["gambar"] for s in data["segmen"]]]
        gambar, kredit = visual.siapkan(prompt_gambar, cfg, kerja)
        # gambar i tampil sejak potongan i dimulai; gambar terakhir sampai penutup selesai
        log.info("Merakit video...")
        batas = [0.0] + [rentang[i][0] - suara.JEDA / 2 for i in range(1, len(gambar))] + [durasi]
        mp4 = render.rakit(gambar, batas, kata, wav, durasi, data["judul"], folder / "video.mp4", cfg)
        shutil.copy(gambar[0], folder / ("sampul" + gambar[0].suffix))

    meta = {
        "id": vid_id, "waktu": datetime.now().isoformat(timespec="seconds"), "topik": data["topik"], "gaya": gaya,
        "judul": data["judul"], "deskripsi_lengkap": _deskripsi_lengkap(data, kredit, cfg), "tag": data["tag"],
        "naskah": data, "durasi": round(durasi, 1), "file": str(mp4),
        "status": "render_saja", "youtube_id": None, "url": None,
    }
    nk.tandai_terpakai(path_naskah)
    shutil.rmtree(kerja, ignore_errors=True)
    log.info(f"Video jadi: {mp4}  ({time.time() - t0:.0f} detik)")

    if unggah_ya:
        meta["status"] = "belum_diunggah"
        tambah_riwayat(meta)
        if unggah.sudah_login():
            meta = unggah_entri(meta, cfg, log, privasi)
        else:
            log.info("Belum login YouTube: video disimpan, akan diunggah setelah 'shorts login'.")
    tambah_riwayat(meta)
    simpan_json(folder / "info.json", meta)
    return meta


def _cuplik(mp4, tujuan, detik):
    from .dasar import ffmpeg_exe, jalankan

    try:
        jalankan([ffmpeg_exe(), "-y", "-v", "error", "-ss", f"{detik:.2f}", "-i", str(mp4), "-frames:v", "1", "-q:v", "3",
                  str(tujuan)])
    except RuntimeError:
        pass


def unggah_entri(meta, cfg, log, privasi=None):
    log.info(f"Mengunggah ke YouTube: {meta['judul']}")
    try:
        yid = unggah.unggah(meta["file"], meta, cfg, privasi)
    except Exception as e:
        log.info(f"Upload gagal, akan dicoba lagi nanti: {e}")
        meta["status"] = "belum_diunggah"
        meta["galat_upload"] = str(e)[:300]
        tambah_riwayat(meta)
        return meta
    meta.update(status="diunggah", youtube_id=yid, url=f"https://youtube.com/shorts/{yid}",
                waktu_unggah=datetime.now().isoformat(timespec="seconds"), privasi=privasi or cfg["youtube"]["privasi"])
    meta.pop("galat_upload", None)
    tambah_riwayat(meta)
    simpan_json(D_HASIL / meta["id"] / "info.json", meta)
    log.info(f"BERHASIL diunggah: {meta['url']}")
    return meta


def _tarik_git(log):
    """Ambil naskah terbaru dari GitHub (kalau folder ini repo git). Gagal = lanjut dengan bank lokal."""
    import subprocess

    from .dasar import AKAR, TANPA_JENDELA

    if not (AKAR / ".git").exists() or __import__("os").environ.get("PABRIK_CLOUD"):
        return
    try:
        r = subprocess.run(["git", "-C", str(AKAR), "pull", "--rebase", "--autostash", "-q", "origin", "main"],
                           capture_output=True, text=True, timeout=120, creationflags=TANPA_JENDELA)
        if r.returncode != 0:
            log.info(f"git pull gagal (lanjut dengan bank lokal): {r.stderr.strip()[:200]}")
    except (OSError, subprocess.TimeoutExpired) as e:
        log.info(f"git pull dilewati: {e}")


def _wib():
    from datetime import timezone

    return timezone(timedelta(hours=7))


def judul_episode():
    """Judul semua episode buatan pabrik (dari bank naskah). Video lain di channel (mis. klip game) tidak dihitung."""
    import json as _json

    hasil = set()
    for d in ("antri", "terpakai"):
        for p in (nk.D_NASKAH / d).glob("*.json"):
            try:
                hasil.add(_json.loads(p.read_text(encoding="utf-8"))["judul"].strip().lower())
            except Exception:
                pass
    return hasil


def episode_di_channel(daftar=None):
    ep = judul_episode()
    return [v for v in (daftar if daftar is not None else unggah.daftar_upload()) if v["judul"].strip().lower() in ep]


def tayang_hari_ini(cfg):
    """Judul EPISODE yang terbit hari ini (WIB): dari channel YouTube, ditambah riwayat lokal."""
    hari = datetime.now(_wib()).date()
    judul = []
    try:
        judul = [v["judul"] for v in episode_di_channel(unggah.daftar_upload(50)) if v["terbit"].astimezone(_wib()).date() == hari]
    except Exception:  # API tidak terjangkau: pakai riwayat lokal saja
        pass
    for r in baca_riwayat():
        w = r.get("waktu_unggah")
        if r.get("status") == "diunggah" and w and datetime.fromisoformat(w).date() == datetime.now().date():
            if r["judul"] not in judul:
                judul.append(r["judul"])
    return judul


def tertunda():
    return [r for r in baca_riwayat() if r.get("status") == "belum_diunggah" and Path(r.get("file", "")).exists()]


def _bersihkan_lama(log, hari=30):
    batas = datetime.now() - timedelta(days=hari)
    for r in baca_riwayat():
        if r.get("status") == "diunggah" and datetime.fromisoformat(r["waktu"]) < batas:
            mp4 = D_HASIL / r["id"] / "video.mp4"
            if mp4.exists():
                mp4.unlink()
                log.info(f"Hapus file video lama yang sudah diunggah: {r['id']}")


def otomatis():
    """Satu putaran jadwal: unggah yang tertunda dulu; kalau tidak ada, buat 1 video baru dari bank naskah."""
    cfg = muat_pengaturan()
    log = siapkan_log()
    log.info("=== Putaran otomatis ===")
    if not unggah.sudah_login():
        log.info("Belum login YouTube (shorts login). Putaran dilewati supaya GPU tidak dipakai percuma.")
        return None
    _bersihkan_lama(log)
    _tarik_git(log)
    # Target 1 video per hari (tanggal WIB), dicek langsung ke channel supaya laptop & cloud tidak dobel upload.
    sudah = tayang_hari_ini(cfg)
    if len(sudah) >= cfg.get("maks_upload_per_hari", 1):
        log.info(f"Hari ini sudah ada {len(sudah)} video tayang ({sudah[0]}). Putaran dilewati.")
        return None
    antre = tertunda()
    if antre:
        with Kunci():
            return unggah_entri(antre[0], cfg, log)
    if len(nk.daftar()) < cfg["isi_ulang_naskah"]["jika_sisa_kurang_dari"]:
        try:
            with Kunci():
                isi_ulang(cfg, log)
        except Exception as e:
            log.info(f"Isi ulang naskah gagal: {e}")
    if not nk.daftar():
        log.info("Bank naskah habis. Minta Claude di chat: isi naskah lagi. Putaran dilewati.")
        return None
    return buat_video()
