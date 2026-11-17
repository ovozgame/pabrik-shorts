"""Upload ke YouTube lewat YouTube Data API v3 resmi (OAuth milik pengguna sendiri)."""
import logging
import time

from .dasar import D_RAHASIA

log = logging.getLogger("pabrik")
SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.readonly"]
F_KLIEN = D_RAHASIA / "client_secret.json"
F_TOKEN = D_RAHASIA / "token.json"
# Di server cloud: token disimpan terenkripsi di repo; kuncinya dari variabel lingkungan PABRIK_KUNCI.
F_TOKEN_ENC = D_RAHASIA / "token.json.enc"


def _token_terenkripsi():
    import json
    import os

    kunci = os.environ.get("PABRIK_KUNCI", "").strip()
    if not (kunci and F_TOKEN_ENC.exists()):
        return None
    from cryptography.fernet import Fernet

    return json.loads(Fernet(kunci.encode()).decrypt(F_TOKEN_ENC.read_bytes()))


def enkripsi_token(kunci=None):
    """Membuat rahasia/token.json.enc dari token.json. Hasil: kunci (simpan di konfigurasi routine cloud)."""
    from cryptography.fernet import Fernet

    kunci = kunci or Fernet.generate_key().decode()
    F_TOKEN_ENC.write_bytes(Fernet(kunci.encode()).encrypt(F_TOKEN.read_bytes()))
    return kunci


def sudah_login():
    import os

    return F_TOKEN.exists() or (F_TOKEN_ENC.exists() and bool(os.environ.get("PABRIK_KUNCI")))


def _kredensial():
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials

    if F_TOKEN.exists():
        cred = Credentials.from_authorized_user_file(str(F_TOKEN), SCOPES)
        simpan = True
    else:
        info = _token_terenkripsi()
        if not info:
            raise RuntimeError("Belum login YouTube. Jalankan: shorts login")
        cred = Credentials.from_authorized_user_info(info, SCOPES)
        simpan = False  # di cloud, token hasil refresh cukup di memori
    if not cred.valid:
        if cred.expired and cred.refresh_token or not cred.token:
            cred.refresh(Request())
            if simpan:
                F_TOKEN.write_text(cred.to_json(), encoding="utf-8")
        else:
            raise RuntimeError("Izin YouTube kedaluwarsa. Jalankan lagi: shorts login")
    return cred


def _layanan():
    from googleapiclient.discovery import build

    return build("youtube", "v3", credentials=_kredensial(), cache_discovery=False)


def login(buka_browser=True):
    from google_auth_oauthlib.flow import InstalledAppFlow

    if not F_KLIEN.exists():
        raise SystemExit(
            f"File {F_KLIEN} belum ada.\nIkuti PANDUAN.md bagian 'Aktifkan upload' untuk membuatnya di Google Cloud Console.")
    flow = InstalledAppFlow.from_client_secrets_file(str(F_KLIEN), SCOPES)
    print("Masuk dengan akun Google pemilik channel, pilih channelnya, lalu izinkan aksesnya.", flush=True)
    cred = flow.run_local_server(port=0, prompt="consent", access_type="offline", open_browser=buka_browser,
                                 authorization_prompt_message="BUKA URL INI: {url}",
                                 success_message="Login berhasil. Jendela ini boleh ditutup.")
    F_TOKEN.write_text(cred.to_json(), encoding="utf-8")
    return info_channel()


def info_channel():
    j = _layanan().channels().list(part="snippet,statistics", mine=True).execute()
    if not j.get("items"):
        return None
    c = j["items"][0]
    return {"id": c["id"], "nama": c["snippet"]["title"], "subscriber": c["statistics"].get("subscriberCount"),
            "video": c["statistics"].get("videoCount"), "penonton": c["statistics"].get("viewCount")}


def daftar_upload(maks=200):
    """Video yang sudah ada di channel (dari playlist uploads), terbaru dulu: [{id, judul, terbit (UTC)}].
    Ini sumber kebenaran di server cloud, karena riwayat lokal tidak ikut terbawa antar-run."""
    from datetime import datetime

    yt = _layanan()
    ch = yt.channels().list(part="contentDetails", mine=True).execute()
    if not ch.get("items"):
        return []
    pl = ch["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
    hasil, token = [], None
    while len(hasil) < maks:
        j = yt.playlistItems().list(part="snippet,contentDetails", playlistId=pl, maxResults=50, pageToken=token).execute()
        for it in j.get("items", []):
            terbit = it["contentDetails"].get("videoPublishedAt") or it["snippet"]["publishedAt"]
            hasil.append({"id": it["contentDetails"]["videoId"], "judul": it["snippet"]["title"],
                          "terbit": datetime.fromisoformat(terbit.replace("Z", "+00:00"))})
        token = j.get("nextPageToken")
        if not token:
            break
    return sorted(hasil, key=lambda x: x["terbit"], reverse=True)


def statistik_video(ids):
    if not ids:
        return {}
    yt, hasil = _layanan(), {}
    for i in range(0, len(ids), 50):
        j = yt.videos().list(part="statistics,status", id=",".join(ids[i:i + 50])).execute()
        for v in j.get("items", []):
            hasil[v["id"]] = {**v.get("statistics", {}), "privasi": v.get("status", {}).get("privacyStatus")}
    return hasil


def _potong_tag(tag, maks=480):
    hasil, total = [], 0
    for t in tag:
        t = t.replace("<", "").replace(">", "").replace(",", " ").strip()[:60]
        biaya = len(t) + (2 if " " in t else 0) + 1
        if t and t.lower() not in {h.lower() for h in hasil} and total + biaya <= maks:
            hasil.append(t)
            total += biaya
    return hasil


def unggah(path_video, meta, cfg, privasi=None):
    """Mengunggah satu video. Hasil: id video YouTube."""
    from googleapiclient.errors import HttpError
    from googleapiclient.http import MediaFileUpload

    y = cfg["youtube"]
    body = {
        "snippet": {
            "title": meta["judul"][:100],
            "description": meta["deskripsi_lengkap"][:4900],
            "tags": _potong_tag(meta.get("tag", []) + y.get("tag_dasar", [])),
            "categoryId": str(y["kategori"]),
            "defaultLanguage": y["bahasa"],
            "defaultAudioLanguage": y["bahasa"],
        },
        "status": {
            "privacyStatus": privasi or y["privasi"],
            "selfDeclaredMadeForKids": bool(y["untuk_anak"]),
            # Label "konten diubah/sintetis" (gambar & suara AI realistis wajib diungkapkan menurut kebijakan YouTube)
            "containsSyntheticMedia": bool(y["konten_sintetis"]),
        },
    }
    yt = _layanan()
    media = MediaFileUpload(str(path_video), mimetype="video/mp4", chunksize=8 * 1024 * 1024, resumable=True)
    req = yt.videos().insert(part="snippet,status", body=body, media_body=media)
    resp, gagal = None, 0
    while resp is None:
        try:
            status, resp = req.next_chunk()
            if status:
                log.info(f"  upload {int(status.progress() * 100)}%")
        except HttpError as e:
            if e.resp.status in (500, 502, 503, 504) and gagal < 6:
                gagal += 1
                time.sleep(2 ** gagal)
                continue
            if e.resp.status == 403 and b"quota" in (e.content or b"").lower():
                raise RuntimeError("Kuota upload YouTube hari ini habis. Video akan dicoba lagi pada jadwal berikutnya.")
            raise
        except (ConnectionError, TimeoutError, OSError):
            if gagal >= 6:
                raise
            gagal += 1
            time.sleep(2 ** gagal)
    return resp["id"]
