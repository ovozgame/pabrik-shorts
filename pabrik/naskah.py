"""Bank naskah. Naskah ditulis oleh Claude (lewat chat, atau otomatis lewat claude CLI kalau sudah login)
dan disimpan sebagai JSON di naskah/antri/. Tidak ada LLM lokal yang dipakai.

Format satu naskah:
{
  "topik": "Komodo",
  "judul": "...", "hook": "...", "gambar_hook": "prompt gambar (Inggris)",
  "segmen": [{"teks": "...", "gambar": "prompt gambar (Inggris)"}, ...],
  "penutup": "...", "deskripsi": "...", "tag": ["..."],
  "sumber": [{"judul": "...", "url": "https://..."}]
}
"""
import json
import logging
import os
import re
import shutil
import subprocess
from datetime import datetime
from pathlib import Path

from .dasar import AKAR, D_KERJA, TANPA_JENDELA, slug

log = logging.getLogger("pabrik")
D_NASKAH = AKAR / "naskah"
D_ANTRI = D_NASKAH / "antri"
D_TERPAKAI = D_NASKAH / "terpakai"


def _bersih(teks):
    teks = re.sub(r"[*#_`~>|\[\]]", "", str(teks))
    teks = re.sub(r"[\U00010000-\U0010FFFF☀-➿]", "", teks)  # emoji
    return re.sub(r"\s+", " ", teks).strip()


def jumlah_kata(d):
    return sum(len(t.split()) for t in [d["hook"], *[s["teks"] for s in d["segmen"]], d["penutup"]])


def periksa_format(d):
    """Daftar masalah (kosong = naskah layak dipakai)."""
    masalah = []
    info = d.get("gaya") == "infografis"
    wajib = ("topik", "judul", "hook", "penutup", "deskripsi") + (() if info else ("gambar_hook",))
    for k in wajib:
        if not _bersih(d.get(k, "")):
            masalah.append(f"'{k}' kosong")
    seg = d.get("segmen") or []
    if not 3 <= len(seg) <= 8:
        masalah.append(f"jumlah segmen {len(seg)} (harus 3-8)")
    if info:
        from .infografis import periksa_visual

        masalah += [f"hook: {m}" for m in periksa_visual(d.get("visual_hook"))]
        for i, s in enumerate(seg):
            if not _bersih(s.get("teks", "")):
                masalah.append(f"segmen {i + 1} tanpa teks")
            masalah += [f"segmen {i + 1}: {m}" for m in periksa_visual(s.get("visual"))]
    if d.get("simulasi"):
        p = AKAR / "naskah" / "simulasi" / Path(str(d["simulasi"])).name
        if not p.exists():
            masalah.append(f"file simulasi {p.name} tidak ada di naskah/simulasi")
        elif "export default" not in p.read_text(encoding="utf-8"):
            masalah.append(f"file simulasi {p.name} tidak punya 'export default function'")
    for i, s in enumerate(seg if not info else []):
        if not _bersih(s.get("teks", "")) or not _bersih(s.get("gambar", "")):
            masalah.append(f"segmen {i + 1} tidak lengkap")
    if len(d.get("judul", "")) > 100:
        masalah.append("judul lebih dari 100 karakter")
    if not masalah:
        n = jumlah_kata(d)
        if not 60 <= n <= 400:
            masalah.append(f"{n} kata (wajar 60-400)")
    return masalah


def rapikan(d):
    info = d.get("gaya") == "infografis"
    if info:
        segmen = [{"teks": _bersih(s["teks"]), "visual": s["visual"]} for s in d["segmen"]]
    else:
        segmen = [{"teks": _bersih(s["teks"]), "gambar": _bersih(s["gambar"])} for s in d["segmen"]]
    return {
        **({"gaya": "infografis", "visual_hook": d["visual_hook"]} if info else {}),
        **({"simulasi": Path(str(d["simulasi"])).name} if d.get("simulasi") else {}),
        "topik": _bersih(d["topik"]),
        "judul": _bersih(d["judul"]).replace("<", "").replace(">", "")[:100],
        "hook": _bersih(d["hook"]),
        "gambar_hook": _bersih(d.get("gambar_hook", "")),
        "segmen": segmen,
        "penutup": _bersih(d["penutup"]),
        "deskripsi": str(d["deskripsi"]).replace("<", "").replace(">", "").strip(),
        "tag": [_bersih(t).lstrip("#") for t in d.get("tag", []) if _bersih(t)][:15],
        "sumber": [s for s in d.get("sumber", []) if isinstance(s, dict) and s.get("url")],
    }


# ---------- bank ----------
def daftar():
    D_ANTRI.mkdir(parents=True, exist_ok=True)
    return sorted(D_ANTRI.glob("*.json"))


def muat(path):
    d = json.loads(Path(path).read_text(encoding="utf-8"))
    masalah = periksa_format(d)
    if masalah:
        raise RuntimeError(f"Naskah {Path(path).name} tidak layak: {'; '.join(masalah)}")
    return rapikan(d)


def simpan(d, urutan=0):
    D_ANTRI.mkdir(parents=True, exist_ok=True)
    d = rapikan(d)
    p = D_ANTRI / f"{datetime.now():%Y%m%d-%H%M%S}-{urutan:02d}-{slug(d['topik'], 30)}.json"
    p.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
    return p


def cari(topik):
    t = topik.lower().strip()
    for p in daftar():
        try:
            d = json.loads(p.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        if t == d.get("topik", "").lower() or t in d.get("topik", "").lower() or t in d.get("judul", "").lower():
            return p
    return None


def tandai_terpakai(path):
    D_TERPAKAI.mkdir(parents=True, exist_ok=True)
    shutil.move(str(path), str(D_TERPAKAI / Path(path).name))


def topik_terpakai():
    hasil = []
    for p in list(D_TERPAKAI.glob("*.json")) + daftar():
        try:
            hasil.append(json.loads(p.read_text(encoding="utf-8")).get("topik", ""))
        except (OSError, ValueError):
            pass
    return [h for h in hasil if h]


# ---------- penulis otomatis: claude CLI ----------
def claude_exe():
    """claude CLI: dari PATH, atau mesin Claude Code bawaan aplikasi desktop (versi terbaru)."""
    p = shutil.which("claude")
    if p:
        return p
    pola = Path(os.environ.get("LOCALAPPDATA", "")) / "Claude-Data"
    kandidat = sorted(pola.glob("*/claude-code/*/*/claude.exe"), key=lambda x: x.stat().st_mtime, reverse=True)
    return str(kandidat[0]) if kandidat else None


def _env_bersih():
    # jangan sampai CLI mengira dirinya berjalan di dalam sesi Claude Code lain
    return {k: v for k, v in os.environ.items() if not k.startswith(("CLAUDECODE", "CLAUDE_CODE"))}


def claude_siap():
    if os.environ.get("PABRIK_CLOUD"):  # di routine cloud, Claude sendiri yang menulis naskah
        return False
    exe = claude_exe()
    if not exe:
        return False
    try:
        r = subprocess.run([exe, "auth", "status"], capture_output=True, text=True, timeout=60,
                           creationflags=TANPA_JENDELA, env=_env_bersih(), cwd=str(D_KERJA))
        return '"loggedIn": true' in r.stdout
    except (OSError, subprocess.TimeoutExpired):
        return False


def _prompt_penulis(n, cfg, topik_diminta, sudah):
    if cfg.get("gaya_video") == "infografis":
        minta = ("Topik WAJIB (pakai dulu, urut): " + "; ".join(topik_diminta)) if topik_diminta else ""
        return f"""Baca {AKAR / 'FORMAT-NASKAH.md'} lalu tulis {n} naskah baru untuk channel {cfg['channel']['nama']}
tepat sesuai format dan aturan akurasinya. {minta}
JANGAN pakai topik yang sudah pernah dibuat: {'; '.join(sudah[-120:]) or '(belum ada)'}
Cek setiap angka/klaim dengan WebSearch/WebFetch sebelum menulis.
Jawaban akhir HANYA sebuah array JSON berisi {n} objek naskah (tanpa teks lain)."""
    contoh = json.dumps({
        "topik": "Komodo", "judul": "...", "hook": "...", "gambar_hook": "...",
        "segmen": [{"teks": "...", "gambar": "..."}], "penutup": "...", "deskripsi": "...",
        "tag": ["..."], "sumber": [{"judul": "Komodo - Wikipedia", "url": "https://id.wikipedia.org/wiki/Komodo"}],
    }, ensure_ascii=False)
    kata = round(cfg["durasi_target_detik"] * 2.35)
    minta = ("Topik WAJIB (pakai semuanya dulu, urut): " + "; ".join(topik_diminta)) if topik_diminta else ""
    return f"""Tulis {n} naskah YouTube Shorts berbahasa Indonesia untuk channel bertema: {cfg['tema_channel']}.
{minta}
Kalau topik wajib kurang dari {n}, pilih sendiri topik spesifik yang punya fakta mengejutkan, beragam bidang.
JANGAN pakai topik yang sudah pernah dibuat: {'; '.join(sudah[-80:]) or '(belum ada)'}

Aturan tiap naskah:
- Total sekitar {kata} kata (±{cfg['durasi_target_detik']} detik dibacakan). Gaya santai, kalimat pendek, enak didengar.
- hook: 1 kalimat pembuka maks 16 kata yang bikin penasaran; variasikan polanya antar naskah.
- segmen: 4-6 bagian, tiap bagian 1-2 kalimat (12-25 kata) berisi satu fakta, urut seperti bercerita.
- gambar_hook dan segmen[].gambar: prompt gambar BAHASA INGGRIS untuk Stable Diffusion XL (subjek konkret, tempat,
  suasana, sudut kamera, 12-30 kata). Tanpa teks/tulisan di gambar, tanpa wajah tokoh nyata.
- penutup: 1 kalimat penutup + ajakan follow untuk fakta unik lainnya.
- judul maks 60 karakter, menarik tapi jujur. deskripsi 2-3 kalimat. tag 6-10 kata kunci.
- AKURASI WAJIB: setiap angka, tahun, nama, dan rekor harus benar. Periksa dengan WebSearch/WebFetch (utamakan
  Wikipedia) sebelum menulis. Kalau ragu, buang klaimnya. Cantumkan 1-3 sumber yang benar-benar kamu cek di "sumber".
- Tanpa emoji, tanpa tagar, tanpa tanda bintang di dalam naskah.

Jawaban akhir HANYA sebuah array JSON berisi {n} objek dengan format persis seperti ini (tanpa teks lain):
[{contoh}]"""


def tulis_lewat_claude(n, cfg, topik_diminta, sudah):
    """Minta claude CLI menulis n naskah baru. Hasil: daftar path naskah yang tersimpan."""
    exe = claude_exe()
    if not exe:
        raise RuntimeError("claude CLI tidak ditemukan.")
    D_KERJA.mkdir(exist_ok=True)
    log.info(f"Meminta Claude menulis {n} naskah baru...")
    r = subprocess.run(
        [exe, "-p", _prompt_penulis(n, cfg, topik_diminta, sudah), "--output-format", "json",
         "--allowedTools", "WebSearch,WebFetch,Read", "--max-turns", "60"],
        capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=1800,
        creationflags=TANPA_JENDELA, env=_env_bersih(), cwd=str(D_KERJA))
    try:
        hasil = json.loads(r.stdout).get("result", "")
    except ValueError:
        hasil = r.stdout
    if "Not logged in" in hasil or "/login" in hasil:
        raise RuntimeError("claude CLI belum login (lihat PANDUAN.md bagian 'Penulis otomatis').")
    m = re.search(r"\[[\s\S]*\]", hasil)
    if not m:
        raise RuntimeError(f"Claude tidak mengembalikan naskah: {hasil[:300]}")
    tersimpan = []
    for i, d in enumerate(json.loads(m.group(0))):
        masalah = periksa_format(d) if isinstance(d, dict) else ["bukan objek"]
        if masalah:
            log.info(f"  naskah #{i + 1} dibuang: {'; '.join(masalah)}")
            continue
        tersimpan.append(simpan(d, i))
        log.info(f"  + {d['judul']}")
    return tersimpan
