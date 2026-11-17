"""Narasi suara (Microsoft Edge TTS, gratis) beserta waktu tiap kata untuk subtitle."""
import asyncio
import logging
import re
import time
import wave
from pathlib import Path

import numpy as np

from .dasar import ffmpeg_exe, jalankan

log = logging.getLogger("pabrik")
SR = 24000
JEDA = 0.18  # detik di antara segmen
EKOR = 0.7  # detik hening di akhir


async def _tts(teks, suara, kecepatan, mp3):
    import edge_tts

    com = edge_tts.Communicate(teks, suara, rate=kecepatan, boundary="WordBoundary")
    kata = []
    with open(mp3, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                kata.append((ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7, ch["text"]))
    return kata


def _satu(teks, cfg, mp3):
    n_token = len([w for w in teks.split() if re.search(r"\w", w)])
    for coba in range(4):
        try:
            kata = asyncio.run(_tts(teks, cfg["suara"], cfg["kecepatan_suara"], mp3))
            if not kata or Path(mp3).stat().st_size < 1000:
                raise RuntimeError("audio kosong")
            # Koneksi yang sempat putus bisa memberi data kata tidak lengkap: ulangi supaya narasi tidak terpotong.
            if len(kata) < 0.8 * n_token:
                raise RuntimeError(f"data waktu kata tidak lengkap ({len(kata)}/{n_token} kata)")
            return kata
        except Exception as e:
            log.info(f"TTS gagal ({e}), coba lagi...")
            time.sleep(3 * (coba + 1))
    raise RuntimeError("Layanan suara (Edge TTS) tidak bisa dihubungi. Periksa internet.")


def _norm(s):
    return re.sub(r"[^\w]", "", s.lower())


def _pasang_tanda_baca(kata, teks):
    """Batas kata dari TTS tidak membawa tanda baca; ambil token asli (mis. 'kamu,') supaya subtitle
    bisa dipotong di koma/titik. Hasil: [(mulai, selesai, token, putus)]."""
    token = teks.split()
    j, hasil = 0, []
    for a, b, w in kata:
        nw, cocok = _norm(w), None
        for k in range(j, min(j + 4, len(token))):
            nt = _norm(token[k])
            if nt and (nt == nw or nt.startswith(nw) or nw.startswith(nt)):
                cocok = k
                break
        if cocok is None:
            # lanjutan token sebelumnya (mis. 'ke-9' dibaca 'ke' + '9'): perpanjang, jangan tampil dua kali
            if hasil and j > 0 and nw and nw in _norm(token[j - 1]):
                hasil[-1] = (hasil[-1][0], b, hasil[-1][2], hasil[-1][3])
            else:
                hasil.append((a, b, w, False))
            continue
        j = cocok + 1
        hasil.append((a, b, token[cocok], bool(re.search(r"[.,!?;:]$", token[cocok]))))
    if hasil:
        hasil[-1] = (*hasil[-1][:3], True)  # akhir kalimat/potongan selalu memutus kelompok subtitle
    return hasil


def _ke_pcm(mp3, wav):
    jalankan([ffmpeg_exe(), "-y", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(wav)])
    with wave.open(str(wav), "rb") as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16)


def buat_narasi(potongan, cfg, folder):
    """Seperti _buat_narasi, tapi kalau suara utama gagal, seluruh narasi diulang dengan suara cadangan
    (satu video tidak pernah mencampur dua suara)."""
    try:
        return _buat_narasi(potongan, cfg, folder)
    except RuntimeError as e:
        cadangan = cfg.get("suara_cadangan")
        if not cadangan or cadangan == cfg["suara"]:
            raise
        log.info(f"Suara {cfg['suara']} gagal ({e}); ulang dengan suara cadangan {cadangan}.")
        return _buat_narasi(potongan, {**cfg, "suara": cadangan}, folder)


def _buat_narasi(potongan, cfg, folder):
    """potongan: daftar teks (hook, segmen..., penutup).

    Hasil: (path wav, durasi, rentang [(mulai, selesai)] per potongan, kata [(mulai, selesai, teks, putus)]).
    """
    folder = Path(folder)
    semua, rentang, kata_semua = [], [], []
    t = 0.0
    for i, teks in enumerate(potongan):
        mp3 = folder / f"suara_{i:02d}.mp3"
        kata = _pasang_tanda_baca(_satu(teks, cfg, mp3), teks)
        pcm = _ke_pcm(mp3, folder / f"suara_{i:02d}.wav")
        dur = len(pcm) / SR
        # Potong hanya hening di ujung (berdasarkan energi audio), tidak pernah sebelum kata terakhir selesai.
        bunyi = np.nonzero(np.abs(pcm.astype(np.int32)) > 600)[0]
        ujung_bunyi = (bunyi[-1] / SR) if len(bunyi) else dur
        akhir = min(dur, max(ujung_bunyi, kata[-1][1]) + 0.12)
        pcm = pcm[: int(akhir * SR)]
        rentang.append((t, t + akhir))
        kata_semua += [(t + a, t + b, w, putus) for a, b, w, putus in kata]
        semua.append(pcm)
        jeda = JEDA if i < len(potongan) - 1 else EKOR
        semua.append(np.zeros(int(jeda * SR), dtype=np.int16))
        t += akhir + jeda
    gabung = np.concatenate(semua)
    out = folder / "narasi.wav"
    with wave.open(str(out), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(gabung.tobytes())
    return out, len(gabung) / SR, rentang, kata_semua
