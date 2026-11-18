"""Perintah: shorts <perintah> ...   (ketik 'shorts bantuan' untuk daftar lengkap)"""
import argparse
import sys
from pathlib import Path

from . import jadwal, proses, unggah
from .dasar import (F_ANTRIAN_GAGAL, baca_antrian, baca_riwayat, muat_pengaturan, siapkan_log, tambah_riwayat,
                    tulis_antrian)

BANTUAN = """
PABRIK SHORTS - perintah yang tersedia

  shorts buat                      buat 1 video sekarang dari naskah berikutnya di bank, lalu upload
  shorts buat "Komodo"             buat video dari naskah bertopik itu (harus sudah ada di bank)
  shorts buat --tanpa-upload       buat saja, simpan di folder hasil (tidak diupload)
  shorts buat --privasi private    upload sebagai private / unlisted / public

  shorts naskah                    lihat bank naskah (naskah siap pakai, ditulis Claude)
  shorts isi-naskah 8              minta claude CLI menulis 8 naskah baru (perlu login claude CLI sekali)
  shorts tambah "topik 1" "topik 2"     titip topik untuk naskah berikutnya
  shorts antrian                   lihat titipan topik | shorts antrian --kosongkan
  shorts riwayat                   daftar video + link YouTube | shorts riwayat --statistik (views, likes)
  shorts unggah                    upload video yang tertunda

  shorts jadwal                    lihat jadwal otomatis
  shorts jadwal 11:00 18:00        atur jam upload otomatis setiap hari
  shorts jadwal mati               matikan jadwal otomatis

  shorts login                     hubungkan ke channel YouTube (sekali saja)
  shorts cek                       periksa semua komponen
"""


def _cetak(s=""):
    print(s, flush=True)


def cmd_buat(a):
    topik = " ".join(a.topik).strip() or None
    meta = proses.buat_video(topik, unggah_ya=not a.tanpa_upload, privasi=a.privasi)
    _cetak()
    _cetak(f"Judul : {meta['judul']}")
    _cetak(f"File  : {meta['file']}")
    _cetak(f"Status: {meta['status']}" + (f"  ->  {meta['url']}" if meta.get("url") else ""))


def cmd_tambah(a):
    ada = baca_antrian()
    baru = [t.strip() for t in a.topik if t.strip() and t.strip() not in ada]
    tulis_antrian(ada + baru)
    _cetak(f"{len(baru)} topik dititipkan ({len(ada) + len(baru)} total). Topik ini dipakai saat naskah baru ditulis.")


def cmd_naskah(a):
    from . import naskah as nk

    bank = nk.daftar()
    hari = len(bank) / max(1, len((jadwal.info() or {}).get("jam", "x").split(",")))
    _cetak(f"Bank naskah: {len(bank)} naskah siap (cukup ±{hari:.0f} hari dengan jadwal sekarang)")
    for i, p in enumerate(bank, 1):
        try:
            d = nk.muat(p)
            _cetak(f"{i:3}. [{d['topik']}] {d['judul']}  ({nk.jumlah_kata(d)} kata)")
        except Exception as e:
            _cetak(f"{i:3}. {p.name}  RUSAK: {e}")


def cmd_laporan(a):
    """Ringkasan N hari terakhir (markdown) + disimpan ke laporan/. Dipakai tugas laporan mingguan."""
    import json
    from datetime import datetime, timedelta

    from . import naskah as nk
    from .dasar import AKAR, D_LOG

    from datetime import timezone

    wib = timezone(timedelta(hours=7))
    akhir = datetime.now(wib)
    mulai = akhir - timedelta(days=a.hari)
    # Data dari channel langsung, supaya laporan sama benar di laptop maupun di server cloud.
    tayang = [{"youtube_id": v["id"], "judul": v["judul"], "url": f"https://youtube.com/shorts/{v['id']}"}
              for v in unggah.daftar_upload() if v["terbit"] >= mulai]
    stat = unggah.statistik_video([x["youtube_id"] for x in tayang]) if tayang else {}
    ch = unggah.info_channel() or {}
    snap_f = AKAR / "laporan" / "snapshot.json"
    lalu = json.loads(snap_f.read_text(encoding="utf-8")) if snap_f.exists() else {}
    n = lambda v: int(v or 0)  # noqa: E731
    baris = [f"# Laporan YouShouldKnowRepublic {mulai:%d %b} – {akhir:%d %b %Y}", "",
             f"- Subscriber: **{n(ch.get('subscriber'))}**"
             + (f" ({n(ch.get('subscriber')) - n(lalu.get('subscriber')):+d} sejak laporan lalu)" if lalu else ""),
             f"- Total views channel: **{n(ch.get('penonton'))}**"
             + (f" ({n(ch.get('penonton')) - n(lalu.get('penonton')):+d})" if lalu else ""),
             f"- Video tayang periode ini: **{len(tayang)}** (total {n(ch.get('video'))})",
             f"- Stok naskah di bank: **{len(nk.daftar())}**", "", "| Video | Views | Likes | Komentar |", "|---|---:|---:|---:|"]
    for x in sorted(tayang, key=lambda x: -n(stat.get(x["youtube_id"], {}).get("viewCount"))):
        s = stat.get(x["youtube_id"], {})
        baris.append(f"| [{x['judul']}]({x['url']}) | {n(s.get('viewCount'))} | {n(s.get('likeCount'))} | {n(s.get('commentCount'))} |")
    gagal = []
    for f in sorted(D_LOG.glob("*.log")):
        try:
            if datetime.strptime(f.stem, "%Y-%m-%d").date() >= mulai.date():
                gagal += [b.strip() for b in f.read_text(encoding="utf-8", errors="replace").splitlines()
                          if "GAGAL" in b or "gagal, akan dicoba" in b]
        except ValueError:
            pass
    baris += ["", f"Masalah tercatat di log: {len(gagal)}"] + [f"- {g[:160]}" for g in gagal[-5:]]
    teks = "\n".join(baris)
    (AKAR / "laporan").mkdir(exist_ok=True)
    (AKAR / "laporan" / f"{akhir:%Y-%m-%d}.md").write_text(teks, encoding="utf-8")
    snap_f.write_text(json.dumps({"waktu": akhir.isoformat(timespec="seconds"), **ch}, ensure_ascii=False), encoding="utf-8")
    _cetak(teks)


def cmd_pratinjau(a):
    """Render beberapa bingkai (dengan narasi asli) jadi satu lembar PNG untuk diperiksa."""
    import json

    from . import naskah as nk
    from . import render3d
    from .dasar import D_KERJA

    p = Path(a.naskah)
    if not p.exists():
        p = nk.cari(a.naskah) or p
    d = nk.muat(p) if p.exists() else None
    if d is None:
        raise SystemExit(f"Naskah tidak ditemukan: {a.naskah}")
    tujuan = Path(a.keluar) if a.keluar else D_KERJA / f"pratinjau-{p.stem}.png"
    info = render3d.pratinjau(d, muat_pengaturan(), tujuan)
    _cetak(f"Pratinjau ({info['mode']}, {info['durasi']:.1f} dtk): {tujuan}")
    _cetak("Bingkai pada detik: " + ", ".join(f"{t:.1f}" for t in info["waktu"]))
    if info["peringatan"]:
        _cetak("Peringatan halaman: " + json.dumps(info["peringatan"])[:500])


def cmd_judul_channel(a):
    from datetime import timedelta, timezone

    v = unggah.daftar_upload()
    _cetak(f"{len(v)} video di channel (terbaru dulu, waktu WIB):")
    for x in v:
        _cetak(f"{x['terbit'].astimezone(timezone(timedelta(hours=7))):%Y-%m-%d %H:%M}  {x['judul']}")


def cmd_tambah_naskah(a):
    import json

    from . import naskah as nk

    isi = json.loads(Path(a.file).read_text(encoding="utf-8"))
    daftar = isi if isinstance(isi, list) else [isi]
    ok = 0
    for i, d in enumerate(daftar):
        masalah = nk.periksa_format(d) if isinstance(d, dict) else ["bukan objek JSON"]
        if masalah:
            _cetak(f"#{i + 1} DITOLAK: {'; '.join(masalah)}")
            continue
        p = nk.simpan(d, i)
        ok += 1
        _cetak(f"#{i + 1} masuk bank: {d['judul']}  ({nk.jumlah_kata(d)} kata) -> {p.name}")
    _cetak(f"{ok}/{len(daftar)} naskah diterima. Bank sekarang {len(nk.daftar())} naskah.")
    return 0 if ok == len(daftar) else 1


def cmd_isi_naskah(a):
    from . import naskah as nk

    baru = proses.isi_ulang(muat_pengaturan(), siapkan_log(), a.jumlah)
    if not baru and not nk.claude_siap():
        _cetak("claude CLI belum login. Minta Claude di chat untuk menulis naskah, atau lihat PANDUAN.md.")
    _cetak(f"{len(baru)} naskah baru. Bank sekarang {len(nk.daftar())} naskah.")


def cmd_antrian(a):
    if a.kosongkan:
        tulis_antrian([])
        _cetak("Antrian dikosongkan.")
        return
    if a.hapus:
        d = baca_antrian()
        if 1 <= a.hapus <= len(d):
            _cetak(f"Dihapus: {d.pop(a.hapus - 1)}")
            tulis_antrian(d)
    d = baca_antrian()
    if not d:
        _cetak("Tidak ada titipan topik -> naskah baru akan memakai topik pilihan Claude sesuai tema channel.")
    for i, t in enumerate(d, 1):
        _cetak(f"{i:3}. {t}")
    if F_ANTRIAN_GAGAL.exists() and F_ANTRIAN_GAGAL.read_text(encoding="utf-8").strip():
        _cetak(f"\n(Topik yang gagal 2x ada di {F_ANTRIAN_GAGAL.name})")


def cmd_riwayat(a):
    r = baca_riwayat()
    if not r:
        _cetak("Belum ada video.")
        return
    stat = {}
    if a.statistik:
        stat = unggah.statistik_video([x["youtube_id"] for x in r if x.get("youtube_id")])
    for x in r[-a.jumlah:]:
        baris = f"{x['waktu'][:16].replace('T', ' ')}  [{x['status']:<14}] {x['judul']}"
        if x.get("url"):
            baris += f"\n{'':20}{x['url']}"
        s = stat.get(x.get("youtube_id"))
        if s:
            baris += f"   views {s.get('viewCount', 0)} | likes {s.get('likeCount', 0)} | komentar {s.get('commentCount', 0)} | {s.get('privasi')}"
        _cetak(baris)


def cmd_unggah(a):
    cfg, log = muat_pengaturan(), siapkan_log()
    if a.id:  # video tertentu, termasuk yang dibuat dengan --tanpa-upload
        antre = [r for r in baca_riwayat() if a.id in r["id"] and r.get("status") != "diunggah"
                 and Path(r.get("file", "")).exists()]
    else:
        antre = proses.tertunda()
    if not antre:
        _cetak("Tidak ada video yang menunggu upload." + ("" if a.id else " (Pakai: shorts unggah <id dari riwayat>)"))
        return
    for m in antre:
        m = proses.unggah_entri(m, cfg, log, a.privasi)
        _cetak(f"{m['status']}: {m['judul']} {m.get('url') or ''}")


def cmd_jadwal(a):
    if a.jam == ["mati"]:
        jadwal.hapus()
        _cetak("Jadwal otomatis dimatikan.")
        return
    if a.jam:
        jadwal.pasang(a.jam)
        _cetak(f"Jadwal dipasang: setiap hari jam {', '.join(a.jam)}.")
    i = jadwal.info()
    if not i:
        _cetak("Jadwal otomatis belum dipasang. Contoh: shorts jadwal 11:00 18:00")
        return
    _cetak(f"Jadwal   : setiap hari jam {i.get('jam')}  ({i.get('status')})")
    _cetak(f"Berikutnya: {i.get('berikut')}")
    _cetak(f"Terakhir  : {i.get('terakhir')}  (kode hasil {i.get('hasil')})")
    if not unggah.sudah_login():
        _cetak("Catatan: belum login YouTube, jadi putaran otomatis akan dilewati. Jalankan: shorts login")


def cmd_login(a):
    info = unggah.login(buka_browser=not a.tanpa_browser)
    if info:
        _cetak(f"Terhubung ke channel: {info['nama']}  (subscriber {info['subscriber']}, video {info['video']})")
    else:
        _cetak("Login berhasil, tapi akun ini belum punya channel YouTube. Buat channel dulu di youtube.com.")


def cmd_cek(a):
    import requests

    from . import naskah as nk
    from .dasar import ffmpeg_exe

    cfg = muat_pengaturan()
    ok = lambda b: "OK " if b else "-- "  # noqa: E731
    try:
        ff = ffmpeg_exe()
        _cetak(f"{ok(True)} ffmpeg: {Path(ff).name}")
    except Exception as e:
        _cetak(f"{ok(False)} ffmpeg: {e}")
    n = len(nk.daftar())
    _cetak(f"{ok(n > 0)} Bank naskah: {n} naskah siap")
    siap = nk.claude_siap()
    _cetak(f"{ok(True)} Penulis naskah: tugas terjadwal Claude 'ysk-riset-naskah-harian' (09:00)"
           + (" + claude CLI siap" if siap else ""))
    c = cfg["comfyui"]
    try:
        requests.get(c["url_utama"] + "/system_stats", timeout=2)
        _cetak(f"{ok(True)} ComfyUI menyala di {c['url_utama']}")
    except Exception:
        ckpt = Path(c["folder"]) / "ComfyUI" / "models" / "checkpoints" / c["model"]
        _cetak(f"{ok(ckpt.exists())} ComfyUI mati (akan dinyalakan otomatis di port {c['port_sendiri']}); model {'ada' if ckpt.exists() else 'TIDAK ADA'}")
    if unggah.sudah_login():
        try:
            i = unggah.info_channel()
            _cetak(f"{ok(bool(i))} YouTube: channel '{i['nama'] if i else '?'}'")
        except Exception as e:
            _cetak(f"{ok(False)} YouTube: {e}")
    else:
        _cetak(f"{ok(False)} YouTube: belum login (shorts login)")
    i = jadwal.info()
    _cetak(f"{ok(bool(i))} Jadwal: " + (f"jam {i['jam']}, berikutnya {i['berikut']}" if i else "belum dipasang"))
    _cetak(f"    Titipan topik: {len(baca_antrian())} | Menunggu upload: {len(proses.tertunda())} video")


def main(argv=None):
    p = argparse.ArgumentParser(prog="shorts", add_help=False)
    sub = p.add_subparsers(dest="cmd")
    b = sub.add_parser("buat")
    b.add_argument("topik", nargs="*")
    b.add_argument("--tanpa-upload", action="store_true")
    b.add_argument("--privasi", choices=["public", "unlisted", "private"])
    t = sub.add_parser("tambah")
    t.add_argument("topik", nargs="+")
    an = sub.add_parser("antrian")
    an.add_argument("--kosongkan", action="store_true")
    an.add_argument("--hapus", type=int)
    r = sub.add_parser("riwayat")
    r.add_argument("--statistik", action="store_true")
    r.add_argument("--jumlah", type=int, default=30)
    u = sub.add_parser("unggah")
    u.add_argument("id", nargs="?")
    u.add_argument("--privasi", choices=["public", "unlisted", "private"])
    j = sub.add_parser("jadwal")
    j.add_argument("jam", nargs="*")
    sub.add_parser("naskah")
    sub.add_parser("judul-channel")
    pr = sub.add_parser("pratinjau")
    pr.add_argument("naskah")
    pr.add_argument("--keluar")
    lp = sub.add_parser("laporan")
    lp.add_argument("--hari", type=int, default=7)
    tn = sub.add_parser("tambah-naskah")
    tn.add_argument("file")
    isi = sub.add_parser("isi-naskah")
    isi.add_argument("jumlah", nargs="?", type=int, default=8)
    lg = sub.add_parser("login")
    lg.add_argument("--tanpa-browser", action="store_true")
    sub.add_parser("cek")
    sub.add_parser("otomatis")
    sub.add_parser("bantuan")

    a = p.parse_args(argv)
    peta = {"buat": cmd_buat, "tambah": cmd_tambah, "antrian": cmd_antrian, "riwayat": cmd_riwayat,
            "unggah": cmd_unggah, "jadwal": cmd_jadwal, "naskah": cmd_naskah, "isi-naskah": cmd_isi_naskah,
            "tambah-naskah": cmd_tambah_naskah, "laporan": cmd_laporan, "judul-channel": cmd_judul_channel, "pratinjau": cmd_pratinjau, "login": cmd_login, "cek": cmd_cek,
            "otomatis": lambda a: proses.otomatis()}
    if a.cmd not in peta:
        _cetak(BANTUAN)
        return 0
    try:
        peta[a.cmd](a)
    except SystemExit as e:
        if e.code not in (0, None):
            _cetak(str(e.code))
            return 1
    except KeyboardInterrupt:
        _cetak("Dibatalkan.")
        return 130
    except Exception as e:
        _cetak(f"GAGAL: {e}")
        return 1
    return 0
