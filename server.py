#!/usr/bin/env python3
"""
Localcord — Zero-Dependency Offline LAN Discord Backend
Engineered for iPadOS Python CodePad & local Wi-Fi networks with zero internet access.

Features:
- SQLite3 WAL mode with thread-safe write locks & automatic schema migrations
- 3-field Registration (Display Name, unique @username, salted PBKDF2-HMAC-SHA256 password + confirm)
- Per-conversation Encrypt-then-MAC storage encryption (HMAC-SHA256 derived keys + CTR keystream)
- Role-based server access control (Admin / Mod / Member) with require_approval vs auto-join setting
- Strictly scoped private DM & server channel attachments (no public global vault) + HTTP 206 streaming
- Ultra-lightweight WebRTC P2P Audio/Video signaling & in-memory room presence (0% server media load)
"""

import base64
import datetime
import hashlib
import hmac
import html
import http.server
import ipaddress
import json
import mimetypes
import os
import queue
import random
import re
import secrets
import select
import shutil
import socket
import socketserver
import sqlite3
import ssl
import struct
import subprocess
import sys
import threading
import time
from http.cookies import SimpleCookie
from urllib.parse import parse_qs, unquote, urlparse

def get_codepad_files_dir():
    """Finds the 'On My iPad > Python CodePad' folder in the iPadOS sandbox."""
    candidates = [
        os.path.expanduser("~/Documents"),
        os.getcwd()
    ]
    for path in candidates:
        if os.path.isdir(path) and os.access(path, os.R_OK | os.W_OK):
            return os.path.abspath(path)
    return os.path.abspath(".")

PORT = 8080
_SCRIPT_DIR = get_codepad_files_dir()

# BASE_DIR is the folder in which the Main folder is placed.
# If server.py itself is placed inside Main/, treat its parent as BASE_DIR.
if os.path.basename(_SCRIPT_DIR) == "Main":
    MAIN_DIR = _SCRIPT_DIR
    BASE_DIR = os.path.dirname(_SCRIPT_DIR)
else:
    BASE_DIR = _SCRIPT_DIR
    MAIN_DIR = os.path.join(BASE_DIR, "Main")

os.makedirs(MAIN_DIR, exist_ok=True)

# All top-level files and folders inside Main/ start with '.' so iPadOS Files app hides them.
# Files placed INSIDE .dot folders do NOT start with a dot.
DB_PATH = os.path.join(MAIN_DIR, ".localcord.db")
KEY_PATH = os.path.join(MAIN_DIR, ".localcord_master.key")
ATTACH_DIR = os.path.join(MAIN_DIR, ".channel_attachments")
UPLOADS_DIR = os.path.join(MAIN_DIR, ".uploads")
CERT_PATH = os.path.join(MAIN_DIR, ".localcord_cert.pem")
TLS_KEY_PATH = os.path.join(MAIN_DIR, ".localcord_key.pem")
CA_CERT_PATH = os.path.join(MAIN_DIR, ".localcord_ca_cert.pem")
CA_KEY_PATH = os.path.join(MAIN_DIR, ".localcord_ca_key.pem")
CERT_META_PATH = os.path.join(MAIN_DIR, ".localcord_cert_meta.json")

UPLOAD_SUBDIRS = {
    "avatars": os.path.join(UPLOADS_DIR, ".avatars"),
    "banners": os.path.join(UPLOADS_DIR, ".banners"),
    "gifs": os.path.join(UPLOADS_DIR, ".gifs"),
    "emojis": os.path.join(UPLOADS_DIR, ".emojis"),
    "stickers": os.path.join(UPLOADS_DIR, ".stickers"),
    "soundboard": os.path.join(UPLOADS_DIR, ".soundboard"),
    "servers": os.path.join(UPLOADS_DIR, ".servers"),
}

VALID_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
VALID_GIF_EXTS = {".gif", ".webp", ".png", ".jpg", ".jpeg"}
VALID_AUDIO_EXTS = {".mp3", ".wav", ".ogg", ".m4a"}
VALID_DECORATIONS = {"", "neon_pulse", "glitch_ring", "sakura_sparkle", "cyber_grid", "gold_halo", "flame", "aurora", "pixel_crown"}
VALID_PROFILE_EFFECTS = {"", "sparkles", "scanlines", "rain", "embers", "aurora_glow", "petals"}
VALID_BADGES = {"admin", "dev", "early_supporter", "lan_pioneer", "booster", "bug_hunter", "verified_host"}
VALID_NAME_STYLES = {"solid", "gradient", "glow", "neon"}
DEFAULT_ROLE_STYLES = {
    "admin": {"label": "Admin", "color": "#F0B232", "icon": "crown", "name_style": "gradient"},
    "mod": {"label": "Moderator", "color": "#23A55A", "icon": "shield", "name_style": "glow"},
    "member": {"label": "Member", "color": "#DBDEE1", "icon": "", "name_style": "solid"},
}


def _migrate_to_hidden_storage():
    """Silently migrates legacy root or non-dot Localcord data files/folders into Main/ with leading dots."""
    db_candidates = [
        os.path.join(BASE_DIR, ".localcord.db"),
        os.path.join(BASE_DIR, "localcord.db"),
        os.path.join(MAIN_DIR, "localcord.db"),
    ]
    for old_db in db_candidates:
        if os.path.abspath(old_db) == os.path.abspath(DB_PATH):
            continue
        if os.path.isfile(old_db) and os.path.getsize(old_db) > 0 and not os.path.exists(DB_PATH):
            for suffix in ("", "-wal", "-shm"):
                src = old_db + suffix
                dst = DB_PATH + suffix
                if os.path.exists(src) and not os.path.exists(dst):
                    try:
                        os.replace(src, dst)
                    except OSError:
                        try:
                            shutil.move(src, dst)
                        except OSError:
                            pass
            break

    pairs = [
        (os.path.join(BASE_DIR, ".localcord_master.key"), KEY_PATH),
        (os.path.join(BASE_DIR, ".channel_attachments"), ATTACH_DIR),
        (os.path.join(BASE_DIR, "channel_attachments"), ATTACH_DIR),
        (os.path.join(MAIN_DIR, "channel_attachments"), ATTACH_DIR),
        (os.path.join(BASE_DIR, "uploads"), UPLOADS_DIR),
        (os.path.join(MAIN_DIR, "uploads"), UPLOADS_DIR),
        (os.path.join(BASE_DIR, ".localcord_cert.pem"), CERT_PATH),
        (os.path.join(BASE_DIR, "localcord_cert.pem"), CERT_PATH),
        (os.path.join(MAIN_DIR, "localcord_cert.pem"), CERT_PATH),
        (os.path.join(BASE_DIR, ".localcord_key.pem"), TLS_KEY_PATH),
        (os.path.join(BASE_DIR, "localcord_key.pem"), TLS_KEY_PATH),
        (os.path.join(MAIN_DIR, "localcord_key.pem"), TLS_KEY_PATH),
    ]
    for old_path, new_path in pairs:
        if os.path.abspath(old_path) == os.path.abspath(new_path):
            continue
        if os.path.exists(old_path) and not os.path.exists(new_path):
            try:
                os.replace(old_path, new_path)
            except OSError:
                try:
                    shutil.move(old_path, new_path)
                except OSError:
                    pass


def _ensure_upload_dirs():
    os.makedirs(ATTACH_DIR, exist_ok=True)
    os.makedirs(UPLOADS_DIR, exist_ok=True)
    for sub_path in UPLOAD_SUBDIRS.values():
        os.makedirs(sub_path, exist_ok=True)


_migrate_to_hidden_storage()
_ensure_upload_dirs()
ATTACH_REAL = os.path.realpath(ATTACH_DIR)
UPLOADS_REAL = os.path.realpath(UPLOADS_DIR)
MAIN_REAL = os.path.realpath(MAIN_DIR)
BASE_REAL = os.path.realpath(BASE_DIR)

# Unlimited file upload size — streamed in small fixed chunks to keep iPad RAM low
FILE_CRYPT_MAGIC = b"LCF1"
FILE_CRYPT_HEADER_LEN = 20  # 4-byte magic + 16-byte random nonce
FILE_CRYPT_BLOCK_SIZE = 65536  # 64 KB seekable blocks (C-speed XOR + SHAKE-256)

# Emergency reset credentials (defaults to kill/kill as configured)
RESET_PRESET_USER = os.environ.get("LOCALCORD_RESET_USER", "kill")
RESET_PRESET_PASS = os.environ.get("LOCALCORD_RESET_PASS", "kill")


def _load_or_create_master_key() -> bytes:
    if not os.path.exists(KEY_PATH):
        with open(KEY_PATH, "wb") as kf:
            kf.write(secrets.token_bytes(32))
        try:
            os.chmod(KEY_PATH, 0o600)
        except OSError:
            pass
    with open(KEY_PATH, "rb") as kf:
        key = kf.read()
    if len(key) < 32:
        key = hashlib.sha256(key).digest()
    return key


MASTER_KEY = _load_or_create_master_key()

DB_WRITE_LOCK = threading.RLock()
SSE_CLIENTS = {}  # user_id -> set[queue.Queue]
SSE_LOCK = threading.Lock()
USER_LAST_SEEN = {}  # user_id -> float timestamp of latest live heartbeat/activity
USER_LAST_SEEN_DB_SAVED = {}  # user_id -> float timestamp last persisted to SQLite
USER_OFFLINE_TIMERS = {}  # user_id -> threading.Timer
USER_BROADCAST_STATUS = {}  # user_id -> last broadcasted effective status
PRESENCE_PING_TTL = 25.0

# Ultra-lightweight in-memory WebRTC P2P room registry (zero media relayed through iPad!)
# channel_id (int) -> { user_id (int): { id, display_name, username, avatar_color, muted, video } }
RTC_ROOMS = {}
RTC_LOCK = threading.Lock()

# 10-second deferred file deletion registry (prevents premature disk unlink & supports Undo)
FILE_DELETE_UNDO_SECONDS = 10
PENDING_DELETIONS = {}
PENDING_DELETE_LOCK = threading.Lock()


# ---------------------------------------------------------------------------
# Ultra-Low-CPU Seekable File Stream Cipher (Stdlib Only: SHAKE-256 + BigInt XOR)
# Runs in compiled C inside CPython (~200+ MB/s, ~0% GPU, O(1) HTTP 206 seeking)
# ---------------------------------------------------------------------------
def _derive_file_key(context_id: str) -> bytes:
    return hmac.new(MASTER_KEY, b"file-v1:" + str(context_id).encode("utf-8"), hashlib.sha256).digest()


def _xor_bytes_fast(data: bytes, mask: bytes) -> bytes:
    n = len(data)
    if n == 0:
        return b""
    return (int.from_bytes(data, "big") ^ int.from_bytes(mask[:n], "big")).to_bytes(n, "big")


def _file_keystream_block(file_key: bytes, nonce: bytes, block_index: int, length: int = FILE_CRYPT_BLOCK_SIZE) -> bytes:
    return hashlib.shake_256(file_key + nonce + struct.pack(">Q", block_index)).digest(length)


def transform_file_stream_range(file_key: bytes, nonce: bytes, raw_chunk: bytes, plaintext_offset: int) -> bytes:
    """Encrypt or decrypt any arbitrary byte range in O(1) seek time."""
    if not raw_chunk:
        return b""
    out = bytearray()
    pos = 0
    total = len(raw_chunk)
    while pos < total:
        abs_off = plaintext_offset + pos
        blk_idx = abs_off // FILE_CRYPT_BLOCK_SIZE
        blk_off = abs_off % FILE_CRYPT_BLOCK_SIZE
        take = min(total - pos, FILE_CRYPT_BLOCK_SIZE - blk_off)
        ks_full = _file_keystream_block(file_key, nonce, blk_idx, blk_off + take)
        ks_slice = ks_full[blk_off : blk_off + take]
        out.extend(_xor_bytes_fast(raw_chunk[pos : pos + take], ks_slice))
        pos += take
    return bytes(out)


# ---------------------------------------------------------------------------
# Per-Conversation Encrypt-then-MAC Storage Cipher (Stdlib Only)
# ---------------------------------------------------------------------------
def _derive_context_keys(context_id: str):
    ctx = str(context_id).encode("utf-8")
    enc_key = hmac.new(MASTER_KEY, b"enc:" + ctx, hashlib.sha256).digest()
    mac_key = hmac.new(MASTER_KEY, b"mac:" + ctx, hashlib.sha256).digest()
    return enc_key, mac_key


def _hmac_ctr_keystream(enc_key: bytes, nonce: bytes, length: int) -> bytes:
    out = bytearray()
    counter = 0
    while len(out) < length:
        block = hmac.new(enc_key, nonce + struct.pack(">I", counter), hashlib.sha256).digest()
        out.extend(block)
        counter += 1
    return bytes(out[:length])


def encrypt_message(context_id: str, plaintext: str) -> str:
    if plaintext is None:
        plaintext = ""
    raw = plaintext.encode("utf-8")
    enc_key, mac_key = _derive_context_keys(context_id)
    nonce = secrets.token_bytes(16)
    ks = _hmac_ctr_keystream(enc_key, nonce, len(raw))
    ct = bytes(a ^ b for a, b in zip(raw, ks))
    tag = hmac.new(mac_key, nonce + ct, hashlib.sha256).digest()
    return "v1:" + base64.b64encode(nonce + tag + ct).decode("ascii")


def decrypt_message(context_id: str, stored: str) -> str:
    if not stored:
        return ""
    if not stored.startswith("v1:"):
        return stored
    try:
        blob = base64.b64decode(stored[3:])
        if len(blob) < 48:
            return "[Corrupted message]"
        nonce = blob[:16]
        tag = blob[16:48]
        ct = blob[48:]
        enc_key, mac_key = _derive_context_keys(context_id)
        expected_tag = hmac.new(mac_key, nonce + ct, hashlib.sha256).digest()
        if not hmac.compare_digest(tag, expected_tag):
            return "[Integrity check failed]"
        ks = _hmac_ctr_keystream(enc_key, nonce, len(ct))
        pt = bytes(a ^ b for a, b in zip(ct, ks))
        return pt.decode("utf-8", errors="replace")
    except Exception:
        return "[Unable to decrypt]"


# ---------------------------------------------------------------------------
# Password Hashing & Real-Time SSE Broker
# ---------------------------------------------------------------------------
def hash_password(password: str, salt: str = None):
    if not salt:
        salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000).hex()
    return digest, salt


def verify_password(password: str, stored_hash: str, salt: str) -> bool:
    computed, _ = hash_password(password, salt)
    return hmac.compare_digest(computed, stored_hash)


def broadcast_event(event_type: str, data: dict, target_user_ids=None):
    payload = f"event: {event_type}\ndata: {json.dumps(data)}\n\n"
    with SSE_LOCK:
        if target_user_ids is not None:
            for uid in set(target_user_ids):
                for q in list(SSE_CLIENTS.get(uid, ())):
                    try:
                        q.put_nowait(payload)
                    except queue.Full:
                        pass
        else:
            for queues in SSE_CLIENTS.values():
                for q in list(queues):
                    try:
                        q.put_nowait(payload)
                    except queue.Full:
                        pass


def is_user_live(user_id) -> bool:
    if user_id is None:
        return False
    try:
        uid = int(user_id)
    except (TypeError, ValueError):
        return False
    now = time.time()
    with SSE_LOCK:
        if SSE_CLIENTS.get(uid):
            return True
        last_seen = USER_LAST_SEEN.get(uid, 0.0)
        return (now - last_seen) < PRESENCE_PING_TTL


def effective_user_status(user_id, preferred_status: str = "online") -> str:
    pref = preferred_status if preferred_status in ("online", "idle", "dnd", "offline") else "online"
    if pref == "offline":
        return "offline"
    return pref if is_user_live(user_id) else "offline"


def _get_user_preferred_status_db(user_id: int) -> str:
    conn = get_db()
    try:
        c = conn.cursor()
        c.execute("SELECT status FROM users WHERE id = ?", (user_id,))
        row = c.fetchone()
        if not row:
            return "online"
        st = row["status"]
        return st if st in ("online", "idle", "dnd", "offline") else "online"
    except Exception:
        return "online"
    finally:
        conn.close()


def _persist_user_last_seen(user_id: int, ts: float, force: bool = False):
    uid = int(user_id)
    now_val = float(ts or time.time())
    if not force:
        with SSE_LOCK:
            last_saved = USER_LAST_SEEN_DB_SAVED.get(uid, 0.0)
            if (now_val - last_saved) < 30.0:
                return
            USER_LAST_SEEN_DB_SAVED[uid] = now_val
    else:
        with SSE_LOCK:
            USER_LAST_SEEN_DB_SAVED[uid] = now_val
    try:
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                conn.execute("UPDATE users SET last_seen = ? WHERE id = ?", (now_val, uid))
                conn.commit()
            finally:
                conn.close()
    except Exception:
        pass


def get_user_last_seen(user_id, db_val=0.0) -> float:
    if user_id is None:
        return float(db_val or 0.0)
    try:
        uid = int(user_id)
    except (TypeError, ValueError):
        return float(db_val or 0.0)
    with SSE_LOCK:
        live_ts = USER_LAST_SEEN.get(uid, 0.0)
    try:
        stored = float(db_val or 0.0)
    except (TypeError, ValueError):
        stored = 0.0
    return max(live_ts, stored)


def touch_user_presence(user_id: int, preferred_status: str = None, broadcast_if_changed: bool = True) -> str:
    uid = int(user_id)
    if preferred_status is None:
        preferred_status = _get_user_preferred_status_db(uid)
    pref = preferred_status if preferred_status in ("online", "idle", "dnd", "offline") else "online"
    eff = "offline" if pref == "offline" else pref
    now_ts = time.time()
    should_broadcast = False
    with SSE_LOCK:
        timer = USER_OFFLINE_TIMERS.pop(uid, None)
        if timer:
            timer.cancel()
        USER_LAST_SEEN[uid] = now_ts
        prev = USER_BROADCAST_STATUS.get(uid)
        if prev != eff:
            USER_BROADCAST_STATUS[uid] = eff
            if broadcast_if_changed:
                should_broadcast = True
    _persist_user_last_seen(uid, now_ts, force=should_broadcast)
    if should_broadcast:
        broadcast_event("presence_update", {"user_id": uid, "status": eff, "last_seen": now_ts})
    return eff


def _finalize_user_offline(user_id: int):
    uid = int(user_id)
    should_broadcast = False
    offline_ts = time.time()
    with SSE_LOCK:
        USER_OFFLINE_TIMERS.pop(uid, None)
        if SSE_CLIENTS.get(uid):
            # User reconnected during grace window; stay online
            return
        last_live = USER_LAST_SEEN.pop(uid, None)
        if last_live:
            offline_ts = max(float(last_live), offline_ts - 3.0)
        prev = USER_BROADCAST_STATUS.get(uid)
        if prev != "offline":
            USER_BROADCAST_STATUS[uid] = "offline"
            should_broadcast = True
    _persist_user_last_seen(uid, offline_ts, force=True)
    if should_broadcast:
        broadcast_event("presence_update", {"user_id": uid, "status": "offline", "last_seen": offline_ts})


def schedule_user_offline(user_id: int, delay: float = 3.0):
    uid = int(user_id)
    with SSE_LOCK:
        if SSE_CLIENTS.get(uid):
            return
        old = USER_OFFLINE_TIMERS.pop(uid, None)
        if old:
            old.cancel()
        t = threading.Timer(delay, _finalize_user_offline, args=(uid,))
        t.daemon = True
        USER_OFFLINE_TIMERS[uid] = t
        t.start()


def force_user_offline(user_id: int, close_sse: bool = False):
    uid = int(user_id)
    should_broadcast = False
    offline_ts = time.time()
    with SSE_LOCK:
        old = USER_OFFLINE_TIMERS.pop(uid, None)
        if old:
            old.cancel()
        USER_LAST_SEEN.pop(uid, None)
        if close_sse and uid in SSE_CLIENTS:
            for q in list(SSE_CLIENTS.get(uid, ())):
                try:
                    q.put_nowait(None)
                except queue.Full:
                    pass
            SSE_CLIENTS.pop(uid, None)
        if not SSE_CLIENTS.get(uid):
            prev = USER_BROADCAST_STATUS.get(uid)
            if prev != "offline":
                USER_BROADCAST_STATUS[uid] = "offline"
                should_broadcast = True
    _persist_user_last_seen(uid, offline_ts, force=True)
    if close_sse:
        cleanup_user_rtc_rooms(uid)
    if should_broadcast:
        broadcast_event("presence_update", {"user_id": uid, "status": "offline", "last_seen": offline_ts})


def _presence_reaper_loop():
    while True:
        time.sleep(8.0)
        now = time.time()
        expired = []
        with SSE_LOCK:
            for uid, last_seen in list(USER_LAST_SEEN.items()):
                if SSE_CLIENTS.get(uid):
                    continue
                if (now - last_seen) >= PRESENCE_PING_TTL:
                    USER_LAST_SEEN.pop(uid, None)
                    timer = USER_OFFLINE_TIMERS.pop(uid, None)
                    if timer:
                        timer.cancel()
                    if USER_BROADCAST_STATUS.get(uid) != "offline":
                        USER_BROADCAST_STATUS[uid] = "offline"
                        expired.append((uid, last_seen))
        for uid, seen_ts in expired:
            _persist_user_last_seen(uid, seen_ts, force=True)
            broadcast_event("presence_update", {"user_id": uid, "status": "offline", "last_seen": seen_ts})


_PRESENCE_REAPER_THREAD = threading.Thread(target=_presence_reaper_loop, daemon=True)
_PRESENCE_REAPER_THREAD.start()


def get_lan_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.settimeout(0.5)
        s.connect(("10.255.255.255", 1))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        try:
            return socket.gethostbyname(socket.gethostname())
        except Exception:
            return "127.0.0.1"


def get_all_local_ips(primary_ip: str = "") -> list:
    ips = []
    seen = set()

    def _add(ip_str: str):
        s = (ip_str or "").strip().split("%")[0]
        if not s or s in seen:
            return
        try:
            ipaddress.ip_address(s)
            seen.add(s)
            ips.append(s)
        except ValueError:
            pass

    _add(primary_ip)
    _add("127.0.0.1")
    _add("::1")
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None):
            _add(info[4][0])
    except Exception:
        pass
    for probe in ("10.255.255.255", "192.168.255.255", "172.31.255.255"):
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.settimeout(0.2)
            s.connect((probe, 1))
            _add(s.getsockname()[0])
            s.close()
        except Exception:
            pass
    return ips


def sanitize_filename(name: str) -> str:
    base = os.path.basename(name or "file.bin").strip()
    base = re.sub(r"[^a-zA-Z0-9._ -]", "_", base)
    base = base.lstrip(".")
    if not base:
        base = "file.bin"
    return base[:120]


def normalize_username(raw: str) -> str:
    return re.sub(r"[^a-z0-9._-]", "", (raw or "").strip().lower())


def detect_media_format(raw: bytes, ext_hint: str = ""):
    """Validates binary magic headers for offline image/GIF/audio uploads (blocks SVG/HTML/JS)."""
    ext = (ext_hint or "").lower().strip()
    if len(raw) < 12:
        return None, None, False
    # PNG
    if raw[:8] == b"\x89PNG\r\n\x1a\n":
        return ".png", "image/png", False
    # JPEG
    if raw[:3] == b"\xff\xd8\xff":
        return ".jpg", "image/jpeg", False
    # GIF87a / GIF89a
    if raw[:6] in (b"GIF87a", b"GIF89a"):
        return ".gif", "image/gif", True
    # WebP (RIFF....WEBP)
    if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        is_anim = b"ANIM" in raw[:4096] or b"ANMF" in raw[:4096]
        return ".webp", "image/webp", is_anim
    # WAV (RIFF....WAVE)
    if raw[:4] == b"RIFF" and raw[8:12] == b"WAVE":
        return ".wav", "audio/wav", False
    # OGG
    if raw[:4] == b"OggS":
        return ".ogg", "audio/ogg", False
    # MP3 (ID3 tag or MPEG frame sync)
    if raw[:3] == b"ID3" or (raw[0] == 0xFF and (raw[1] & 0xE0) == 0xE0):
        return ".mp3", "audio/mpeg", False
    # M4A / MP4 audio
    if raw[4:8] == b"ftyp" and ext in (".m4a", ".mp4", ".aac"):
        return ".m4a", "audio/mp4", False
    return None, None, False


def sanitize_shortcode(raw: str) -> str:
    code = re.sub(r"[^a-zA-Z0-9_]", "_", (raw or "").strip().lower())
    code = re.sub(r"_+", "_", code).strip("_")
    return code[:32]


def sanitize_css_gradient(raw: str) -> str:
    val = (raw or "").strip()[:220]
    if not val:
        return ""
    # Strict allowlist: linear-gradient(...) or radial-gradient(...) with hex/rgb/hsl/deg/% only
    if re.match(r"^(linear|radial)-gradient\([0-9a-zA-Z#%,.\s()-]+\)$", val):
        if not re.search(r"(url|expression|javascript|;|import)", val, re.I):
            return val
    return ""


def _safe_remove_upload_url(url_path: str):
    """Deletes an old file under /uploads/<category>/<filename> safely within UPLOADS_DIR."""
    if not url_path or not url_path.startswith("/uploads/"):
        return
    parts = url_path.strip("/").split("/")
    if len(parts) != 3:
        return
    _, cat, fname = parts
    sub = UPLOAD_SUBDIRS.get(cat)
    if not sub:
        return
    sub_real = os.path.realpath(sub)
    target = os.path.realpath(os.path.join(sub, fname))
    if target.startswith(sub_real + os.sep) and os.path.isfile(target):
        try:
            os.remove(target)
        except OSError:
            pass


def _safe_remove_attachment_file(stored_name: str):
    """Permanently removes an encrypted channel attachment file strictly inside ATTACH_DIR."""
    if not stored_name:
        return
    attach_root = os.path.realpath(ATTACH_DIR)
    target = os.path.realpath(os.path.join(ATTACH_DIR, os.path.basename(stored_name)))
    if target.startswith(attach_root + os.sep) and os.path.isfile(target):
        try:
            os.remove(target)
        except OSError:
            pass


def _finalize_pending_deletion(undo_token: str):
    """Executed 10 seconds after deletion request if Undo was not triggered."""
    with PENDING_DELETE_LOCK:
        entry = PENDING_DELETIONS.pop(undo_token, None)
    if not entry:
        return

    kind = entry.get("kind")
    if kind == "file":
        file_id = entry["file_id"]
        filepath = entry.get("filepath") or ""
        channel_id = entry.get("channel_id")
        targets = entry.get("targets")
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("SELECT filepath FROM files WHERE id = ? AND deleted_at IS NOT NULL", (file_id,))
                row = c.fetchone()
                if not row:
                    return
                filepath = row["filepath"] or filepath
                c.execute("DELETE FROM files WHERE id = ? AND deleted_at IS NOT NULL", (file_id,))
                conn.commit()
            finally:
                conn.close()
        _safe_remove_attachment_file(filepath)
        broadcast_event("file_purged", {"file_id": file_id, "channel_id": channel_id}, targets)
    elif kind in ("emoji", "sticker", "gif", "soundboard"):
        _safe_remove_upload_url(entry.get("upload_url") or "")


def _schedule_pending_deletion(entry: dict) -> str:
    """Stores a pending deletion and starts a 10-second daemon timer before disk removal."""
    undo_token = secrets.token_urlsafe(18)
    timer = threading.Timer(FILE_DELETE_UNDO_SECONDS, _finalize_pending_deletion, args=(undo_token,))
    timer.daemon = True
    entry["undo_token"] = undo_token
    entry["expires_at"] = time.time() + FILE_DELETE_UNDO_SECONDS
    entry["timer"] = timer
    with PENDING_DELETE_LOCK:
        PENDING_DELETIONS[undo_token] = entry
    timer.start()
    return undo_token


# ---------------------------------------------------------------------------
# SQLite Database Initialization (Safe Journal Mode + Schema Migration)
# ---------------------------------------------------------------------------
_PREFERRED_JOURNAL_MODE = None
_IN_INIT_DB = False


def _is_ios_sandbox() -> bool:
    if sys.platform == "ios":
        return True
    home = os.path.expanduser("~")
    if "/Containers/Data/Application/" in home or "/var/mobile/" in home:
        return True
    try:
        if os.uname().machine.startswith(("iPad", "iPhone", "iPod")):
            return True
    except Exception:
        pass
    return False


def _remove_db_sidecars(db_path: str):
    for suffix in ("-wal", "-shm", "-journal"):
        sidecar = db_path + suffix
        if os.path.exists(sidecar):
            try:
                os.remove(sidecar)
            except OSError:
                pass


def _configure_sqlite_conn(conn: sqlite3.Connection, journal_mode: str = None):
    conn.execute("PRAGMA busy_timeout=30000;")
    if journal_mode:
        conn.execute(f"PRAGMA journal_mode={journal_mode};")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    conn.execute("PRAGMA schema_version;").fetchone()
    conn.row_factory = sqlite3.Row


def get_db():
    global _PREFERRED_JOURNAL_MODE
    os.makedirs(os.path.dirname(DB_PATH) or MAIN_DIR, exist_ok=True)

    # Clean orphaned WAL/SHM/journal sidecars if the main DB file is missing or 0 bytes
    if not os.path.exists(DB_PATH) or os.path.getsize(DB_PATH) == 0:
        _remove_db_sidecars(DB_PATH)

    conn = None
    try:
        conn = sqlite3.connect(DB_PATH, timeout=30.0, check_same_thread=False)
        _configure_sqlite_conn(conn)
        return conn
    except sqlite3.DatabaseError:
        if conn is not None:
            try:
                conn.close()
            except Exception:
                pass
            conn = None

        # First recovery: drop potentially corrupt WAL/SHM sidecars and switch to DELETE mode
        with DB_WRITE_LOCK:
            _PREFERRED_JOURNAL_MODE = "DELETE"
            _remove_db_sidecars(DB_PATH)
            try:
                conn = sqlite3.connect(DB_PATH, timeout=30.0, check_same_thread=False)
                _configure_sqlite_conn(conn, journal_mode="DELETE")
                return conn
            except sqlite3.DatabaseError:
                if conn is not None:
                    try:
                        conn.close()
                    except Exception:
                        pass
                    conn = None

                # Second recovery: DB file itself is uninitialized/malformed; replace cleanly
                if os.path.exists(DB_PATH):
                    try:
                        if os.path.getsize(DB_PATH) > 4096:
                            os.replace(DB_PATH, f"{DB_PATH}.corrupt.{int(time.time())}")
                        else:
                            os.remove(DB_PATH)
                    except OSError:
                        try:
                            os.remove(DB_PATH)
                        except OSError:
                            pass
                _remove_db_sidecars(DB_PATH)

                conn = sqlite3.connect(DB_PATH, timeout=30.0, check_same_thread=False)
                _configure_sqlite_conn(conn, journal_mode="DELETE")

        if not _IN_INIT_DB:
            try:
                conn.close()
            except Exception:
                pass
            init_db()
            conn = sqlite3.connect(DB_PATH, timeout=30.0, check_same_thread=False)
            _configure_sqlite_conn(conn)
        return conn


def _ensure_column(cursor, table: str, col: str, ddl: str):
    cursor.execute(f"PRAGMA table_info({table})")
    cols = {row["name"] for row in cursor.fetchall()}
    if col not in cols:
        cursor.execute(f"ALTER TABLE {table} ADD COLUMN {col} {ddl}")


def init_db():
    global _IN_INIT_DB
    with DB_WRITE_LOCK:
        prev_in_init = _IN_INIT_DB
        _IN_INIT_DB = True
        try:
            _init_db_locked()
        finally:
            _IN_INIT_DB = prev_in_init


def _init_db_locked():
    global _PREFERRED_JOURNAL_MODE
    with DB_WRITE_LOCK:
        conn = get_db()
        if _PREFERRED_JOURNAL_MODE is None:
            if _is_ios_sandbox():
                _PREFERRED_JOURNAL_MODE = "DELETE"
            else:
                try:
                    mode_row = conn.execute("PRAGMA journal_mode=WAL;").fetchone()
                    conn.execute("PRAGMA schema_version;").fetchone()
                    if mode_row and str(mode_row[0]).lower() == "wal":
                        _PREFERRED_JOURNAL_MODE = "WAL"
                    else:
                        _PREFERRED_JOURNAL_MODE = "DELETE"
                except sqlite3.Error:
                    _PREFERRED_JOURNAL_MODE = "DELETE"
                    try:
                        conn.close()
                    except Exception:
                        pass
                    _remove_db_sidecars(DB_PATH)
                    conn = sqlite3.connect(DB_PATH, timeout=30.0, check_same_thread=False)
                    _configure_sqlite_conn(conn, journal_mode="DELETE")
        elif _PREFERRED_JOURNAL_MODE == "DELETE":
            try:
                conn.execute("PRAGMA journal_mode=DELETE;")
            except sqlite3.Error:
                pass
        c = conn.cursor()

        c.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            display_name TEXT NOT NULL DEFAULT '',
            username TEXT UNIQUE NOT NULL,
            discriminator TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            avatar_color TEXT DEFAULT '#5865F2',
            banner_color TEXT DEFAULT '#5865F2',
            status TEXT DEFAULT 'online',
            custom_status TEXT DEFAULT '',
            bio TEXT DEFAULT '',
            created_at REAL NOT NULL
        )""")
        _ensure_column(c, "users", "display_name", "TEXT NOT NULL DEFAULT ''")
        _ensure_column(c, "users", "banner_color", "TEXT DEFAULT '#5865F2'")
        _ensure_column(c, "users", "avatar_url", "TEXT DEFAULT ''")
        _ensure_column(c, "users", "banner_url", "TEXT DEFAULT ''")
        _ensure_column(c, "users", "banner_gradient", "TEXT DEFAULT ''")
        _ensure_column(c, "users", "avatar_decoration", "TEXT DEFAULT ''")
        _ensure_column(c, "users", "pronouns", "TEXT DEFAULT ''")
        _ensure_column(c, "users", "custom_status_emoji", "TEXT DEFAULT ''")
        _ensure_column(c, "users", "profile_theme_primary", "TEXT DEFAULT ''")
        _ensure_column(c, "users", "profile_theme_accent", "TEXT DEFAULT ''")
        _ensure_column(c, "users", "profile_effect", "TEXT DEFAULT ''")
        _ensure_column(c, "users", "badges", "TEXT DEFAULT '[\"early_supporter\"]'")
        _ensure_column(c, "users", "preferences", "TEXT DEFAULT '{}'")
        _ensure_column(c, "users", "last_seen", "REAL DEFAULT 0")
        c.execute("UPDATE users SET display_name = username WHERE display_name = '' OR display_name IS NULL")
        c.execute("UPDATE users SET badges = '[\"early_supporter\"]' WHERE badges IS NULL OR badges = ''")
        c.execute("UPDATE users SET preferences = '{}' WHERE preferences IS NULL OR preferences = ''")
        c.execute("UPDATE users SET last_seen = created_at WHERE last_seen IS NULL OR last_seen = 0")

        c.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            session_token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            expires_at REAL NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS friends (
            user_id INTEGER NOT NULL,
            friend_id INTEGER NOT NULL,
            status TEXT NOT NULL,
            created_at REAL NOT NULL,
            PRIMARY KEY (user_id, friend_id),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(friend_id) REFERENCES users(id) ON DELETE CASCADE
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS servers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            icon TEXT DEFAULT '',
            description TEXT DEFAULT '',
            banner_color TEXT DEFAULT '#5865F2',
            owner_id INTEGER NOT NULL,
            invite_code TEXT UNIQUE NOT NULL,
            require_approval INTEGER DEFAULT 1,
            require_call_permission INTEGER DEFAULT 1,
            created_at REAL NOT NULL,
            FOREIGN KEY(owner_id) REFERENCES users(id) ON DELETE CASCADE
        )""")
        _ensure_column(c, "servers", "description", "TEXT DEFAULT ''")
        _ensure_column(c, "servers", "banner_color", "TEXT DEFAULT '#5865F2'")
        _ensure_column(c, "servers", "require_approval", "INTEGER DEFAULT 1")
        _ensure_column(c, "servers", "require_call_permission", "INTEGER DEFAULT 1")
        _ensure_column(c, "servers", "icon_url", "TEXT DEFAULT ''")
        _ensure_column(c, "servers", "banner_url", "TEXT DEFAULT ''")
        _ensure_column(c, "servers", "banner_gradient", "TEXT DEFAULT ''")

        c.execute("""
        CREATE TABLE IF NOT EXISTS server_members (
            server_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            role TEXT NOT NULL DEFAULT 'member',
            can_call INTEGER NOT NULL DEFAULT 0,
            joined_at REAL NOT NULL,
            PRIMARY KEY (server_id, user_id),
            FOREIGN KEY(server_id) REFERENCES servers(id) ON DELETE CASCADE,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )""")
        _ensure_column(c, "server_members", "role", "TEXT NOT NULL DEFAULT 'member'")
        _ensure_column(c, "server_members", "can_call", "INTEGER NOT NULL DEFAULT 0")
        _ensure_column(c, "server_members", "nickname", "TEXT DEFAULT ''")
        _ensure_column(c, "server_members", "server_avatar_url", "TEXT DEFAULT ''")
        c.execute("""
            UPDATE server_members SET role = 'admin', can_call = 1
            WHERE EXISTS (
                SELECT 1 FROM servers s WHERE s.id = server_members.server_id AND s.owner_id = server_members.user_id
            )
        """)
        c.execute("UPDATE server_members SET can_call = 1 WHERE role IN ('admin', 'mod')")

        c.execute("""
        CREATE TABLE IF NOT EXISTS server_join_requests (
            server_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending',
            created_at REAL NOT NULL,
            PRIMARY KEY (server_id, user_id),
            FOREIGN KEY(server_id) REFERENCES servers(id) ON DELETE CASCADE,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS rtc_permission_requests (
            server_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            channel_id INTEGER,
            call_type TEXT DEFAULT 'voice',
            status TEXT NOT NULL DEFAULT 'pending',
            created_at REAL NOT NULL,
            PRIMARY KEY (server_id, user_id),
            FOREIGN KEY(server_id) REFERENCES servers(id) ON DELETE CASCADE,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS channels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            server_id INTEGER,
            name TEXT NOT NULL,
            type TEXT DEFAULT 'text',
            category TEXT DEFAULT 'TEXT CHANNELS',
            topic TEXT DEFAULT '',
            dm_key TEXT UNIQUE,
            position INTEGER DEFAULT 0,
            created_at REAL NOT NULL,
            FOREIGN KEY(server_id) REFERENCES servers(id) ON DELETE CASCADE
        )""")
        _ensure_column(c, "channels", "dm_key", "TEXT")

        c.execute("""
        CREATE TABLE IF NOT EXISTS dm_participants (
            channel_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            PRIMARY KEY (channel_id, user_id),
            FOREIGN KEY(channel_id) REFERENCES channels(id) ON DELETE CASCADE,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            uploader_id INTEGER NOT NULL,
            context_id TEXT NOT NULL,
            channel_id INTEGER NOT NULL,
            filename TEXT NOT NULL,
            filepath TEXT NOT NULL,
            filesize INTEGER NOT NULL,
            filetype TEXT NOT NULL,
            created_at REAL NOT NULL,
            FOREIGN KEY(uploader_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(channel_id) REFERENCES channels(id) ON DELETE CASCADE
        )""")
        _ensure_column(c, "files", "deleted_at", "REAL DEFAULT NULL")

        # Purge any soft-deleted files left pending before a prior server shutdown
        c.execute("SELECT id, filepath FROM files WHERE deleted_at IS NOT NULL")
        stale_deleted_files = c.fetchall()
        if stale_deleted_files:
            for sf in stale_deleted_files:
                _safe_remove_attachment_file(sf["filepath"])
            c.execute("DELETE FROM files WHERE deleted_at IS NOT NULL")

        c.execute("""
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            channel_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            content TEXT NOT NULL,
            reply_to_id INTEGER,
            attachment_file_id INTEGER,
            pinned INTEGER DEFAULT 0,
            edited INTEGER DEFAULT 0,
            created_at REAL NOT NULL,
            FOREIGN KEY(channel_id) REFERENCES channels(id) ON DELETE CASCADE,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(reply_to_id) REFERENCES messages(id) ON DELETE SET NULL,
            FOREIGN KEY(attachment_file_id) REFERENCES files(id) ON DELETE SET NULL
        )""")
        _ensure_column(c, "messages", "attachment_file_id", "INTEGER")
        _ensure_column(c, "messages", "sticker_id", "INTEGER")
        _ensure_column(c, "messages", "gif_url", "TEXT DEFAULT ''")

        c.execute("""
        CREATE TABLE IF NOT EXISTS reactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            message_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            emoji TEXT NOT NULL,
            FOREIGN KEY(message_id) REFERENCES messages(id) ON DELETE CASCADE,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE(message_id, user_id, emoji)
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS polls (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            message_id INTEGER NOT NULL,
            question TEXT NOT NULL,
            options TEXT NOT NULL,
            votes TEXT NOT NULL,
            closed INTEGER DEFAULT 0,
            FOREIGN KEY(message_id) REFERENCES messages(id) ON DELETE CASCADE
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS read_state (
            user_id INTEGER NOT NULL,
            channel_id INTEGER NOT NULL,
            last_read_msg_id INTEGER DEFAULT 0,
            read_at REAL DEFAULT 0,
            PRIMARY KEY (user_id, channel_id),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(channel_id) REFERENCES channels(id) ON DELETE CASCADE
        )""")
        _ensure_column(c, "read_state", "read_at", "REAL DEFAULT 0")

        # Phase 1 Cosmetic, Profile, Media & Branding Tables
        c.execute("""
        CREATE TABLE IF NOT EXISTS user_notes (
            author_id INTEGER NOT NULL,
            target_user_id INTEGER NOT NULL,
            note TEXT DEFAULT '',
            updated_at REAL NOT NULL,
            PRIMARY KEY (author_id, target_user_id),
            FOREIGN KEY(author_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(target_user_id) REFERENCES users(id) ON DELETE CASCADE
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS server_role_styles (
            server_id INTEGER NOT NULL,
            role_key TEXT NOT NULL,
            label TEXT NOT NULL DEFAULT '',
            color TEXT DEFAULT '',
            icon TEXT DEFAULT '',
            name_style TEXT DEFAULT 'solid',
            PRIMARY KEY (server_id, role_key),
            FOREIGN KEY(server_id) REFERENCES servers(id) ON DELETE CASCADE
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS server_emojis (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            server_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            filepath TEXT NOT NULL,
            animated INTEGER DEFAULT 0,
            uploader_id INTEGER,
            created_at REAL NOT NULL,
            UNIQUE(server_id, name),
            FOREIGN KEY(server_id) REFERENCES servers(id) ON DELETE CASCADE,
            FOREIGN KEY(uploader_id) REFERENCES users(id) ON DELETE SET NULL
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS server_stickers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            server_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            description TEXT DEFAULT '',
            filepath TEXT NOT NULL,
            animated INTEGER DEFAULT 0,
            uploader_id INTEGER,
            created_at REAL NOT NULL,
            FOREIGN KEY(server_id) REFERENCES servers(id) ON DELETE CASCADE,
            FOREIGN KEY(uploader_id) REFERENCES users(id) ON DELETE SET NULL
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS gif_vault (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            tags TEXT DEFAULT '',
            filepath TEXT NOT NULL,
            uploader_id INTEGER,
            created_at REAL NOT NULL,
            FOREIGN KEY(uploader_id) REFERENCES users(id) ON DELETE SET NULL
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS gif_favorites (
            user_id INTEGER NOT NULL,
            gif_id INTEGER NOT NULL,
            created_at REAL NOT NULL,
            PRIMARY KEY (user_id, gif_id),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(gif_id) REFERENCES gif_vault(id) ON DELETE CASCADE
        )""")

        c.execute("""
        CREATE TABLE IF NOT EXISTS server_soundboard (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            server_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            emoji TEXT DEFAULT '',
            filepath TEXT NOT NULL,
            duration_ms INTEGER DEFAULT 0,
            uploader_id INTEGER,
            created_at REAL NOT NULL,
            FOREIGN KEY(server_id) REFERENCES servers(id) ON DELETE CASCADE,
            FOREIGN KEY(uploader_id) REFERENCES users(id) ON DELETE SET NULL
        )""")

        conn.commit()

        # Bootstrap default NetPyS Community Hub (auto-join enabled so first LAN users land cleanly)
        c.execute("SELECT COUNT(*) FROM servers")
        if c.fetchone()[0] == 0:
            c.execute("SELECT id FROM users WHERE username = 'localcord_host'")
            sys_row = c.fetchone()
            if sys_row:
                sys_id = sys_row["id"]
            else:
                phash, salt = hash_password(secrets.token_hex(24))
                c.execute("""
                    INSERT INTO users (display_name, username, discriminator, password_hash, salt, avatar_color, banner_color, status, custom_status, bio, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    "NetPyS Host", "localcord_host", "0001", phash, salt, "#5B8C6E", "#3B6A50",
                    "online", "Hosting NetPyS on Wi-Fi",
                    "Local Wi-Fi coordinator running directly on this device.",
                    time.time(),
                ))
                sys_id = c.lastrowid

            invite = "".join(random.choices("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", k=6))
            c.execute("""
                INSERT INTO servers (name, icon, description, banner_color, owner_id, invite_code, require_approval, require_call_permission, created_at)
                VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?)
            """, (
                "NetPyS Lobby", "NP",
                "Open local Wi-Fi lobby with instant auto-join, P2P voice/video calls, and encrypted private channel files.",
                "#5B8C6E", sys_id, invite, time.time(),
            ))
            srv_id = c.lastrowid
            c.execute("INSERT OR IGNORE INTO server_members (server_id, user_id, role, can_call, joined_at) VALUES (?, ?, 'admin', 1, ?)", (srv_id, sys_id, time.time()))

            seed_channels = [
                ("announcements", "announcement", "INFORMATION", "Important updates for everyone on this Wi-Fi network.", 0),
                ("general", "text", "TEXT CHANNELS", "Main hangout — try /poll, /roll 2d6, **markdown**, or attach files to share with this channel.", 1),
                ("Voice & Video Lounge", "voice", "VOICE CHANNELS", "Peer-to-peer WebRTC audio & video room (zero server relay load)", 2),
            ]
            general_id = None
            for name, ctype, cat, topic, pos in seed_channels:
                c.execute("""
                    INSERT INTO channels (server_id, name, type, category, topic, position, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                """, (srv_id, name, ctype, cat, topic, pos, time.time()))
                if name == "general":
                    general_id = c.lastrowid

            if general_id:
                welcome_text = (
                    "Welcome to **NetPyS**! Everything runs 100% offline on your Wi-Fi with "
                    "per-conversation encrypted storage and direct peer-to-peer WebRTC voice & video calls.\n"
                    "> Try `/poll Dinner? | Ramen | Tacos | Pizza`, attach a file right here, or join **Voice & Video Lounge**."
                )
                enc_content = encrypt_message(f"ch:{general_id}", welcome_text)
                c.execute("""
                    INSERT INTO messages (channel_id, user_id, content, pinned, created_at)
                    VALUES (?, ?, ?, 1, ?)
                """, (general_id, sys_id, enc_content, time.time()))

            conn.commit()

        # Remove any previously bundled viral_2026_* meme/GIF pack entries and files
        _cleanup_legacy_viral_gifs(c)
        conn.commit()
        conn.close()


def _cleanup_legacy_viral_gifs(cursor):
    """Removes any legacy prepackaged viral_2026_* rows and files from gif_vault and Main/.uploads/.gifs/."""
    gifs_dir = UPLOAD_SUBDIRS["gifs"]
    gifs_real = os.path.realpath(gifs_dir)

    cursor.execute("SELECT id, filepath FROM gif_vault WHERE filepath LIKE 'viral_2026_%'")
    legacy_rows = cursor.fetchall()
    for row in legacy_rows:
        old_fp = os.path.basename(str(row["filepath"] or ""))
        if old_fp:
            old_path = os.path.realpath(os.path.join(gifs_dir, old_fp))
            if old_path.startswith(gifs_real + os.sep) and os.path.isfile(old_path):
                try:
                    os.remove(old_path)
                except OSError:
                    pass
        cursor.execute("DELETE FROM gif_favorites WHERE gif_id = ?", (row["id"],))
        cursor.execute("DELETE FROM gif_vault WHERE id = ?", (row["id"],))

    if os.path.isdir(gifs_dir):
        for fn in os.listdir(gifs_dir):
            if fn.startswith("viral_2026_") or fn.startswith(".pack_2026_") or fn.startswith(".pack_v3_"):
                target = os.path.realpath(os.path.join(gifs_dir, fn))
                if target.startswith(gifs_real + os.sep) and os.path.isfile(target):
                    try:
                        os.remove(target)
                    except OSError:
                        pass


init_db()


# ---------------------------------------------------------------------------
# Authorization, Role & Hydration Helpers
# ---------------------------------------------------------------------------
def public_user_dict(row) -> dict:
    d = dict(row)
    d.pop("password_hash", None)
    d.pop("salt", None)
    if not d.get("display_name"):
        d["display_name"] = d.get("username", "User")
    pref_status = d.get("status") if d.get("status") in ("online", "idle", "dnd", "offline") else "online"
    d["preferred_status"] = pref_status
    if d.get("id") is not None:
        d["status"] = effective_user_status(d["id"], pref_status)
        d["last_seen"] = get_user_last_seen(d["id"], d.get("last_seen", d.get("created_at", 0)))
    # Parse JSON cosmetic fields cleanly for frontend consumption
    raw_badges = d.get("badges")
    if isinstance(raw_badges, str):
        try:
            parsed_badges = json.loads(raw_badges)
            d["badges"] = parsed_badges if isinstance(parsed_badges, list) else []
        except Exception:
            d["badges"] = []
    elif raw_badges is None:
        d["badges"] = []
    raw_prefs = d.get("preferences")
    if isinstance(raw_prefs, str):
        try:
            parsed_prefs = json.loads(raw_prefs)
            d["preferences"] = parsed_prefs if isinstance(parsed_prefs, dict) else {}
        except Exception:
            d["preferences"] = {}
    elif raw_prefs is None:
        d["preferences"] = {}
    for k in (
        "avatar_url", "banner_url", "banner_gradient", "avatar_decoration",
        "pronouns", "custom_status_emoji", "profile_theme_primary",
        "profile_theme_accent", "profile_effect",
    ):
        if d.get(k) is None:
            d[k] = ""
    return d


def get_channel_reads(conn, channel_id: int) -> list:
    c = conn.cursor()
    c.execute("""
        SELECT rs.user_id, rs.last_read_msg_id, rs.read_at,
               u.display_name, u.username, u.avatar_color, u.avatar_url,
               u.avatar_decoration, u.status, u.last_seen,
               sm.nickname as server_nickname, sm.server_avatar_url
        FROM read_state rs
        JOIN users u ON u.id = rs.user_id
        LEFT JOIN channels ch ON ch.id = rs.channel_id
        LEFT JOIN server_members sm ON sm.server_id = ch.server_id AND sm.user_id = rs.user_id
        WHERE rs.channel_id = ? AND rs.last_read_msg_id > 0
        ORDER BY rs.read_at DESC
    """, (channel_id,))
    reads = []
    for r in c.fetchall():
        d = dict(r)
        reads.append({
            "user_id": d["user_id"],
            "last_read_msg_id": int(d["last_read_msg_id"] or 0),
            "read_at": float(d["read_at"] or 0),
            "display_name": d.get("display_name") or d.get("username") or "User",
            "username": d.get("username") or "",
            "avatar_color": d.get("avatar_color") or "#5865F2",
            "avatar_url": d.get("avatar_url") or "",
            "avatar_decoration": d.get("avatar_decoration") or "",
            "server_nickname": d.get("server_nickname") or "",
            "server_avatar_url": d.get("server_avatar_url") or "",
            "status": effective_user_status(d["user_id"], d.get("status")),
            "last_seen": get_user_last_seen(d["user_id"], d.get("last_seen")),
        })
    return reads


def get_server_role_styles_map(conn, server_id: int) -> dict:
    styles = {k: dict(v) for k, v in DEFAULT_ROLE_STYLES.items()}
    c = conn.cursor()
    c.execute("SELECT role_key, label, color, icon, name_style FROM server_role_styles WHERE server_id = ?", (server_id,))
    for r in c.fetchall():
        rk = r["role_key"]
        styles[rk] = {
            "label": r["label"] or styles.get(rk, {}).get("label", rk.title()),
            "color": r["color"] or styles.get(rk, {}).get("color", "#DBDEE1"),
            "icon": r["icon"] or "",
            "name_style": r["name_style"] if r["name_style"] in VALID_NAME_STYLES else "solid",
        }
    return styles


def get_channel_participants(conn, channel_id: int):
    c = conn.cursor()
    c.execute("SELECT id, server_id, type FROM channels WHERE id = ?", (channel_id,))
    ch = c.fetchone()
    if not ch:
        return None, []
    if ch["type"] == "dm":
        c.execute("SELECT user_id FROM dm_participants WHERE channel_id = ?", (channel_id,))
        return dict(ch), [r["user_id"] for r in c.fetchall()]
    c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (ch["server_id"],))
    return dict(ch), [r["user_id"] for r in c.fetchall()]


def user_can_access_channel(conn, user_id: int, channel_id: int) -> bool:
    ch, members = get_channel_participants(conn, channel_id)
    return ch is not None and user_id in members


def get_user_server_role(conn, server_id: int, user_id: int):
    c = conn.cursor()
    c.execute("SELECT owner_id FROM servers WHERE id = ?", (server_id,))
    srow = c.fetchone()
    if not srow:
        return None
    if srow["owner_id"] == user_id:
        return "admin"
    c.execute("SELECT role FROM server_members WHERE server_id = ? AND user_id = ?", (server_id, user_id))
    mrow = c.fetchone()
    return mrow["role"] if mrow else None


def get_server_staff_ids(conn, server_id: int):
    c = conn.cursor()
    c.execute("""
        SELECT user_id FROM server_members
        WHERE server_id = ? AND role IN ('admin', 'mod')
        UNION
        SELECT owner_id FROM servers WHERE id = ?
    """, (server_id, server_id))
    return [r[0] for r in c.fetchall()]


def user_can_call_in_channel(conn, user_id: int, channel_id: int):
    """Returns (allowed: bool, server_id: int|None, reason: str)."""
    c = conn.cursor()
    c.execute("SELECT id, server_id, type FROM channels WHERE id = ?", (channel_id,))
    ch = c.fetchone()
    if not ch:
        return False, None, "Channel not found"
    if ch["type"] == "dm":
        c.execute("SELECT 1 FROM dm_participants WHERE channel_id = ? AND user_id = ?", (channel_id, user_id))
        if c.fetchone():
            return True, None, "ok"
        return False, None, "Forbidden"
    srv_id = ch["server_id"]
    c.execute("SELECT owner_id, require_call_permission FROM servers WHERE id = ?", (srv_id,))
    srv = c.fetchone()
    if not srv:
        return False, srv_id, "Server not found"
    if srv["owner_id"] == user_id:
        return True, srv_id, "ok"
    c.execute("SELECT role, can_call FROM server_members WHERE server_id = ? AND user_id = ?", (srv_id, user_id))
    mrow = c.fetchone()
    if not mrow:
        return False, srv_id, "Not a server member"
    if mrow["role"] in ("admin", "mod") or not srv["require_call_permission"] or mrow["can_call"]:
        return True, srv_id, "ok"
    return False, srv_id, "Server Admin/Mod permission required for voice & video calls"


def wipe_all_server_data():
    """Factory reset preset: deletes all stored channel attachments, database files, and master key, then reinitializes cleanly."""
    global MASTER_KEY
    broadcast_event("server_wiped", {"message": "All NetPyS files and databases have been wiped."})
    with SSE_LOCK:
        for t in USER_OFFLINE_TIMERS.values():
            t.cancel()
        USER_OFFLINE_TIMERS.clear()
        USER_LAST_SEEN.clear()
        USER_BROADCAST_STATUS.clear()
    with RTC_LOCK:
        RTC_ROOMS.clear()
    with DB_WRITE_LOCK:
        # Delete all encrypted channel attachments & cosmetic uploads
        for clean_dir in (ATTACH_DIR, UPLOADS_DIR):
            if os.path.isdir(clean_dir):
                clean_root = os.path.realpath(clean_dir)
                for entry in os.listdir(clean_dir):
                    full = os.path.realpath(os.path.join(clean_dir, entry))
                    if full.startswith(clean_root + os.sep):
                        try:
                            if os.path.isdir(full):
                                shutil.rmtree(full, ignore_errors=True)
                            else:
                                os.remove(full)
                        except OSError:
                            pass
        _ensure_upload_dirs()

        # Delete SQLite DB (+ WAL/SHM), master encryption key, TLS files, and any legacy leftovers
        for legacy_dir in (
            os.path.join(BASE_DIR, "channel_attachments"),
            os.path.join(BASE_DIR, ".channel_attachments"),
            os.path.join(MAIN_DIR, "channel_attachments"),
            os.path.join(BASE_DIR, "uploads"),
            os.path.join(MAIN_DIR, "uploads"),
        ):
            if os.path.abspath(legacy_dir) != os.path.abspath(ATTACH_DIR) and os.path.abspath(legacy_dir) != os.path.abspath(UPLOADS_DIR) and os.path.isdir(legacy_dir):
                shutil.rmtree(legacy_dir, ignore_errors=True)
        for fpath in (
            DB_PATH, DB_PATH + "-wal", DB_PATH + "-shm",
            KEY_PATH, CERT_PATH, TLS_KEY_PATH, CA_CERT_PATH, CA_KEY_PATH, CERT_META_PATH,
            os.path.join(MAIN_DIR, "localcord.db"),
            os.path.join(MAIN_DIR, "localcord.db-wal"),
            os.path.join(MAIN_DIR, "localcord.db-shm"),
            os.path.join(MAIN_DIR, "localcord_cert.pem"),
            os.path.join(MAIN_DIR, "localcord_key.pem"),
            os.path.join(BASE_DIR, "localcord.db"),
            os.path.join(BASE_DIR, "localcord.db-wal"),
            os.path.join(BASE_DIR, "localcord.db-shm"),
            os.path.join(BASE_DIR, ".localcord.db"),
            os.path.join(BASE_DIR, ".localcord.db-wal"),
            os.path.join(BASE_DIR, ".localcord.db-shm"),
            os.path.join(BASE_DIR, ".localcord_master.key"),
            os.path.join(BASE_DIR, "localcord_cert.pem"),
            os.path.join(BASE_DIR, "localcord_key.pem"),
            os.path.join(BASE_DIR, ".localcord_cert.pem"),
            os.path.join(BASE_DIR, ".localcord_key.pem"),
        ):
            try:
                if os.path.exists(fpath):
                    os.remove(fpath)
            except OSError:
                pass

        # Re-bootstrap a clean empty instance with a brand new master key
        MASTER_KEY = _load_or_create_master_key()
    init_db()


def get_rtc_rooms_snapshot(accessible_channel_ids):
    snap = {}
    with RTC_LOCK:
        for cid in accessible_channel_ids:
            room = RTC_ROOMS.get(cid)
            if room:
                snap[str(cid)] = list(room.values())
    return snap


def cleanup_user_rtc_rooms(user_id: int):
    left_channels = []
    with RTC_LOCK:
        for cid in list(RTC_ROOMS.keys()):
            if user_id in RTC_ROOMS[cid]:
                del RTC_ROOMS[cid][user_id]
                left_channels.append(cid)
                if not RTC_ROOMS[cid]:
                    del RTC_ROOMS[cid]
    if left_channels:
        conn = get_db()
        try:
            for cid in left_channels:
                _, targets = get_channel_participants(conn, cid)
                broadcast_event("rtc_peer_left", {"channel_id": cid, "user_id": user_id}, targets)
        finally:
            conn.close()


def hydrate_messages(conn, rows, channel_id: int):
    messages = []
    msg_ids = []
    reply_ids = set()
    file_ids = set()
    sticker_ids = set()
    user_ids = set()

    for row in rows:
        m = dict(row)
        m["content"] = decrypt_message(f"ch:{channel_id}", m["content"])
        if not m.get("display_name"):
            m["display_name"] = m.get("username", "User")
        if "user_status" in m:
            m["user_status"] = effective_user_status(m.get("user_id"), m.get("user_status"))
        raw_badges = m.get("badges")
        if isinstance(raw_badges, str):
            try:
                m["badges"] = json.loads(raw_badges)
            except Exception:
                m["badges"] = []
        msg_ids.append(m["id"])
        user_ids.add(m["user_id"])
        if m.get("reply_to_id"):
            reply_ids.add(m["reply_to_id"])
        if m.get("attachment_file_id"):
            file_ids.add(m["attachment_file_id"])
        if m.get("sticker_id"):
            sticker_ids.add(m["sticker_id"])
        messages.append(m)

    c = conn.cursor()
    reactions = {}
    polls = {}
    replies = {}
    attachments = {}
    stickers = {}
    server_member_meta = {}
    role_styles = {}

    # Look up server_id for per-server nickname, server avatar, role & role styling
    c.execute("SELECT server_id FROM channels WHERE id = ?", (channel_id,))
    ch_row = c.fetchone()
    srv_id = ch_row["server_id"] if ch_row else None
    if srv_id and user_ids:
        role_styles = get_server_role_styles_map(conn, srv_id)
        c.execute("SELECT owner_id FROM servers WHERE id = ?", (srv_id,))
        srow = c.fetchone()
        owner_id = srow["owner_id"] if srow else None
        ph_u = ",".join("?" * len(user_ids))
        c.execute(f"""
            SELECT user_id, role, nickname, server_avatar_url
            FROM server_members
            WHERE server_id = ? AND user_id IN ({ph_u})
        """, [srv_id] + list(user_ids))
        for sm in c.fetchall():
            eff_role = "admin" if sm["user_id"] == owner_id else (sm["role"] or "member")
            server_member_meta[sm["user_id"]] = {
                "role": eff_role,
                "nickname": sm["nickname"] or "",
                "server_avatar_url": sm["server_avatar_url"] or "",
                "role_style": role_styles.get(eff_role, DEFAULT_ROLE_STYLES["member"]),
            }

    if msg_ids:
        ph = ",".join("?" * len(msg_ids))
        c.execute(f"SELECT message_id, user_id, emoji FROM reactions WHERE message_id IN ({ph})", msg_ids)
        for r in c.fetchall():
            reactions.setdefault(r["message_id"], []).append({"user_id": r["user_id"], "emoji": r["emoji"]})

        c.execute(f"SELECT * FROM polls WHERE message_id IN ({ph})", msg_ids)
        for p in c.fetchall():
            polls[p["message_id"]] = {
                "id": p["id"],
                "message_id": p["message_id"],
                "question": p["question"],
                "options": json.loads(p["options"]),
                "votes": json.loads(p["votes"]),
                "closed": p["closed"],
            }

    if reply_ids:
        ph = ",".join("?" * len(reply_ids))
        c.execute(f"""
            SELECT m.id, m.content, m.user_id, u.display_name, u.username, u.avatar_color, u.avatar_url
            FROM messages m
            JOIN users u ON m.user_id = u.id
            WHERE m.id IN ({ph})
        """, list(reply_ids))
        for r in c.fetchall():
            replies[r["id"]] = {
                "id": r["id"],
                "display_name": r["display_name"] or r["username"],
                "username": r["username"],
                "avatar_color": r["avatar_color"],
                "avatar_url": r["avatar_url"] or "",
                "content": decrypt_message(f"ch:{channel_id}", r["content"])[:140],
            }

    if file_ids:
        ph = ",".join("?" * len(file_ids))
        c.execute(f"SELECT id, filename, filesize, filetype, uploader_id, created_at FROM files WHERE id IN ({ph}) AND deleted_at IS NULL", list(file_ids))
        for f in c.fetchall():
            attachments[f["id"]] = {
                "id": f["id"],
                "filename": f["filename"],
                "filesize": f["filesize"],
                "filetype": f["filetype"],
                "uploader_id": f["uploader_id"],
                "created_at": f["created_at"],
                "url": f"/api/files/{f['id']}",
                "download_url": f"/api/files/{f['id']}?download=1",
            }

    if sticker_ids:
        ph = ",".join("?" * len(sticker_ids))
        c.execute(f"SELECT id, server_id, name, description, filepath, animated FROM server_stickers WHERE id IN ({ph})", list(sticker_ids))
        for st in c.fetchall():
            stickers[st["id"]] = {
                "id": st["id"],
                "server_id": st["server_id"],
                "name": st["name"],
                "description": st["description"],
                "url": f"/uploads/stickers/{st['filepath']}",
                "animated": bool(st["animated"]),
            }

    for m in messages:
        m["reactions"] = reactions.get(m["id"], [])
        m["poll"] = polls.get(m["id"])
        m["reply_preview"] = replies.get(m["reply_to_id"]) if m.get("reply_to_id") else None
        m["attachment"] = attachments.get(m["attachment_file_id"]) if m.get("attachment_file_id") else None
        m["sticker"] = stickers.get(m["sticker_id"]) if m.get("sticker_id") else None
        m["gif_url"] = m.get("gif_url") or ""
        sm = server_member_meta.get(m["user_id"])
        if sm:
            m["author_role"] = sm["role"]
            m["author_nickname"] = sm["nickname"]
            m["author_server_avatar_url"] = sm["server_avatar_url"]
            m["author_role_style"] = sm["role_style"]
        else:
            m["author_role"] = "member"
            m["author_nickname"] = ""
            m["author_server_avatar_url"] = ""
            m["author_role_style"] = None

    return messages


# ---------------------------------------------------------------------------
# HTTP Request Handler
# ---------------------------------------------------------------------------
class LocalcordHandler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        pass

    def _check_same_origin(self) -> bool:
        origin = self.headers.get("Origin")
        host = self.headers.get("Host")
        if origin and host:
            parsed = urlparse(origin)
            if parsed.netloc and parsed.netloc != host:
                return False
        return True

    def get_current_user(self):
        cookie_header = self.headers.get("Cookie")
        if not cookie_header:
            return None
        cookie = SimpleCookie()
        try:
            cookie.load(cookie_header)
        except Exception:
            return None
        if "session_token" not in cookie:
            return None
        token = cookie["session_token"].value
        if not token:
            return None
        conn = get_db()
        try:
            c = conn.cursor()
            c.execute("""
                SELECT u.* FROM users u
                JOIN sessions s ON u.id = s.user_id
                WHERE s.session_token = ? AND s.expires_at > ?
            """, (token, time.time()))
            row = c.fetchone()
            return public_user_dict(row) if row else None
        finally:
            conn.close()

    def send_json(self, data: dict, status: int = 200, extra_headers=None):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def send_text_error(self, status: int, msg: str):
        self.send_json({"error": msg}, status=status)

    def parse_json_body(self):
        try:
            length = int(self.headers.get("Content-Length", 0))
        except ValueError:
            return {}
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return {}

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.end_headers()

    # -----------------------------------------------------------------------
    # GET Routes
    # -----------------------------------------------------------------------
    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)

        if path in ("/", "/index.html", "/.index.html"):
            return self.serve_static("index.html", "text/html; charset=utf-8")
        if path in ("/style.css", "/.style.css"):
            return self.serve_static("style.css", "text/css; charset=utf-8")
        if path in ("/app.js", "/.app.js"):
            return self.serve_static("app.js", "application/javascript; charset=utf-8")

        if path in ("/trust", "/https-setup"):
            host_hdr = self.headers.get("Host") or f"{get_lan_ip()}:{PORT}"
            status, headers, body = _build_trust_http_response(path, host_hdr)
            self.send_response(status)
            for hk, hv in headers:
                self.send_header(hk, hv)
            self.end_headers()
            self.wfile.write(body)
            return
        if path in ("/netpys-ca.crt", "/localcord-ca.crt", "/api/tls-ca.crt", "/netpys-ca.mobileconfig", "/localcord-ca.mobileconfig", "/api/tls-ca.mobileconfig"):
            host_hdr = self.headers.get("Host") or f"{get_lan_ip()}:{PORT}"
            status, headers, body = _build_trust_http_response(path, host_hdr)
            self.send_response(status)
            for hk, hv in headers:
                self.send_header(hk, hv)
            self.end_headers()
            self.wfile.write(body)
            return

        if path == "/api/me":
            user = self.get_current_user()
            if user:
                eff = touch_user_presence(user["id"], user.get("preferred_status"), broadcast_if_changed=True)
                user["status"] = eff
                return self.send_json({"authenticated": True, "user": user})
            return self.send_json({"authenticated": False}, status=401)

        if path == "/api/events":
            user = self.get_current_user()
            if not user:
                return self.send_text_error(401, "Unauthorized")
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "keep-alive")
            self.end_headers()

            q = queue.Queue(maxsize=250)
            uid = user["id"]
            with SSE_LOCK:
                SSE_CLIENTS.setdefault(uid, set()).add(q)
                timer = USER_OFFLINE_TIMERS.pop(uid, None)
                if timer:
                    timer.cancel()
                USER_LAST_SEEN[uid] = time.time()
            touch_user_presence(uid, user.get("preferred_status"), broadcast_if_changed=True)

            def _peer_closed() -> bool:
                try:
                    sock = self.connection
                    if sock is None:
                        return True
                    r, _, _ = select.select([sock], [], [], 0)
                    if not r:
                        return False
                    if isinstance(sock, ssl.SSLSocket):
                        return False
                    peek = sock.recv(1, socket.MSG_PEEK)
                    return len(peek) == 0
                except (ConnectionError, OSError):
                    return True
                except Exception:
                    return False

            try:
                self.wfile.write(b": connected\n\n")
                self.wfile.flush()
                last_hb = time.time()
                while True:
                    if _peer_closed():
                        break
                    try:
                        msg = q.get(timeout=2.0)
                        if msg is None:
                            break
                        if _peer_closed():
                            break
                        self.wfile.write(msg.encode("utf-8"))
                        self.wfile.flush()
                        last_hb = time.time()
                        with SSE_LOCK:
                            USER_LAST_SEEN[uid] = last_hb
                    except queue.Empty:
                        if _peer_closed():
                            break
                        now_ts = time.time()
                        if now_ts - last_hb >= 8.0:
                            self.wfile.write(b": heartbeat\n\n")
                            self.wfile.flush()
                            last_hb = now_ts
                            with SSE_LOCK:
                                USER_LAST_SEEN[uid] = now_ts
            except Exception:
                pass
            finally:
                remaining_sessions = 0
                with SSE_LOCK:
                    if uid in SSE_CLIENTS:
                        SSE_CLIENTS[uid].discard(q)
                        remaining_sessions = len(SSE_CLIENTS[uid])
                        if remaining_sessions == 0:
                            del SSE_CLIENTS[uid]
                if remaining_sessions == 0:
                    cleanup_user_rtc_rooms(uid)
                    schedule_user_offline(uid, delay=2.5)
            return

        user = self.get_current_user()
        if not user:
            return self.send_text_error(401, "Unauthorized")

        if path.startswith("/uploads/"):
            return self._serve_uploaded_media(user, path, query)

        if path == "/api/bootstrap":
            return self._handle_bootstrap(user)

        if path.startswith("/api/users/") and path.endswith("/profile"):
            parts = path.split("/")
            try:
                target_uid = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid user ID")
            srv_param = query.get("server_id", [""])[0]
            srv_id = int(srv_param) if srv_param.isdigit() else None
            return self._handle_get_user_profile(user, target_uid, srv_id)

        if path == "/api/gifs":
            q_str = (query.get("q", [""])[0] or "").strip().lower()
            fav_only = query.get("favorites", ["0"])[0] == "1"
            return self._handle_list_gifs(user, q_str, fav_only)

        # List ALL created servers on Discover LAN Servers
        if path == "/api/servers/discover":
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("""
                    SELECT s.*,
                           u.display_name as owner_display_name,
                           u.username as owner_username,
                           (SELECT COUNT(*) FROM server_members sm WHERE sm.server_id = s.id) as member_count,
                           EXISTS(SELECT 1 FROM server_members sm WHERE sm.server_id = s.id AND sm.user_id = ?) as joined,
                           EXISTS(SELECT 1 FROM server_join_requests r WHERE r.server_id = s.id AND r.user_id = ? AND r.status = 'pending') as pending_request
                    FROM servers s
                    JOIN users u ON s.owner_id = u.id
                    ORDER BY member_count DESC, s.created_at DESC
                """, (user["id"], user["id"]))
                return self.send_json({"servers": [dict(r) for r in c.fetchall()]})
            finally:
                conn.close()

        if path.startswith("/api/servers/") and path.endswith("/members"):
            parts = path.split("/")
            try:
                server_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            conn = get_db()
            try:
                role = get_user_server_role(conn, server_id, user["id"])
                if not role:
                    return self.send_text_error(403, "Forbidden")
                c = conn.cursor()
                c.execute("SELECT owner_id FROM servers WHERE id = ?", (server_id,))
                srow = c.fetchone()
                owner_id = srow["owner_id"] if srow else None
                role_styles = get_server_role_styles_map(conn, server_id)
                c.execute("""
                    SELECT u.id, u.display_name, u.username, u.discriminator, u.avatar_color, u.banner_color,
                           u.avatar_url, u.banner_url, u.banner_gradient, u.avatar_decoration, u.pronouns,
                           u.custom_status_emoji, u.profile_theme_primary, u.profile_theme_accent,
                           u.profile_effect, u.badges, u.status, u.custom_status, u.bio, u.created_at, u.last_seen,
                           sm.role, sm.can_call, sm.nickname, sm.server_avatar_url, sm.joined_at
                    FROM server_members sm
                    JOIN users u ON sm.user_id = u.id
                    WHERE sm.server_id = ?
                    ORDER BY CASE WHEN u.id = ? THEN 0 WHEN sm.role = 'admin' THEN 1 WHEN sm.role = 'mod' THEN 2 ELSE 3 END,
                             u.display_name COLLATE NOCASE ASC
                """, (server_id, owner_id))
                members = []
                for r in c.fetchall():
                    m = public_user_dict(r)
                    m["is_owner"] = m["id"] == owner_id
                    if m["is_owner"]:
                        m["role"] = "admin"
                        m["can_call"] = 1
                    m["nickname"] = m.get("nickname") or ""
                    m["server_avatar_url"] = m.get("server_avatar_url") or ""
                    m["role_style"] = role_styles.get(m["role"], DEFAULT_ROLE_STYLES["member"])
                    members.append(m)
                return self.send_json({"members": members, "role_styles": role_styles})
            finally:
                conn.close()

        if path.startswith("/api/servers/") and path.endswith("/role-styles"):
            parts = path.split("/")
            try:
                server_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            conn = get_db()
            try:
                if not get_user_server_role(conn, server_id, user["id"]):
                    return self.send_text_error(403, "Forbidden")
                return self.send_json({"role_styles": get_server_role_styles_map(conn, server_id)})
            finally:
                conn.close()

        if path.startswith("/api/servers/") and path.endswith("/emojis"):
            parts = path.split("/")
            try:
                server_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_list_server_emojis(user, server_id)

        if path.startswith("/api/servers/") and path.endswith("/stickers"):
            parts = path.split("/")
            try:
                server_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_list_server_stickers(user, server_id)

        if path.startswith("/api/servers/") and path.endswith("/soundboard"):
            parts = path.split("/")
            try:
                server_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_list_soundboard(user, server_id)

        if path.startswith("/api/servers/") and path.endswith("/requests"):
            parts = path.split("/")
            try:
                server_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            conn = get_db()
            try:
                role = get_user_server_role(conn, server_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can view join requests")
                c = conn.cursor()
                c.execute("""
                    SELECT r.server_id, r.user_id, r.status, r.created_at,
                           u.display_name, u.username, u.discriminator, u.avatar_color, u.avatar_url, u.status as user_status
                    FROM server_join_requests r
                    JOIN users u ON r.user_id = u.id
                    WHERE r.server_id = ? AND r.status = 'pending'
                    ORDER BY r.created_at ASC
                """, (server_id,))
                join_reqs = []
                for r in c.fetchall():
                    jr = dict(r)
                    jr["user_status"] = effective_user_status(jr["user_id"], jr.get("user_status"))
                    join_reqs.append(jr)
                c.execute("""
                    SELECT r.server_id, r.user_id, r.channel_id, r.call_type, r.status, r.created_at,
                           u.display_name, u.username, u.discriminator, u.avatar_color, u.avatar_url, u.status as user_status
                    FROM rtc_permission_requests r
                    JOIN users u ON r.user_id = u.id
                    WHERE r.server_id = ? AND r.status = 'pending'
                    ORDER BY r.created_at ASC
                """, (server_id,))
                call_reqs = []
                for r in c.fetchall():
                    cr = dict(r)
                    cr["user_status"] = effective_user_status(cr["user_id"], cr.get("user_status"))
                    call_reqs.append(cr)
                return self.send_json({"requests": join_reqs, "call_requests": call_reqs})
            finally:
                conn.close()

        if path.startswith("/api/channels/") and path.endswith("/messages"):
            parts = path.split("/")
            try:
                channel_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid channel ID")
            conn = get_db()
            try:
                if not user_can_access_channel(conn, user["id"], channel_id):
                    return self.send_text_error(403, "Forbidden")
                c = conn.cursor()
                c.execute("""
                    SELECT m.*, u.display_name, u.username, u.discriminator, u.avatar_color, u.banner_color,
                           u.avatar_url, u.avatar_decoration, u.pronouns, u.custom_status_emoji, u.badges,
                           u.bio, u.status as user_status
                    FROM messages m
                    JOIN users u ON m.user_id = u.id
                    WHERE m.channel_id = ?
                    ORDER BY m.created_at ASC
                    LIMIT 150
                """, (channel_id,))
                msgs = hydrate_messages(conn, c.fetchall(), channel_id)
                reads = get_channel_reads(conn, channel_id)
                return self.send_json({"messages": msgs, "reads": reads})
            finally:
                conn.close()

        if path.startswith("/api/channels/") and path.endswith("/files"):
            parts = path.split("/")
            try:
                channel_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid channel ID")
            conn = get_db()
            try:
                if not user_can_access_channel(conn, user["id"], channel_id):
                    return self.send_text_error(403, "Forbidden")
                c = conn.cursor()
                c.execute("""
                    SELECT f.id, f.uploader_id, f.channel_id, f.filename, f.filesize, f.filetype, f.created_at,
                           u.display_name, u.username
                    FROM files f
                    JOIN users u ON f.uploader_id = u.id
                    WHERE f.channel_id = ? AND f.deleted_at IS NULL
                    ORDER BY f.created_at DESC
                """, (channel_id,))
                items = []
                for r in c.fetchall():
                    d = dict(r)
                    d["url"] = f"/api/files/{d['id']}"
                    d["download_url"] = f"/api/files/{d['id']}?download=1"
                    items.append(d)
                return self.send_json({"files": items})
            finally:
                conn.close()

        if path.startswith("/api/channels/") and path.endswith("/pins"):
            parts = path.split("/")
            try:
                channel_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid channel ID")
            conn = get_db()
            try:
                if not user_can_access_channel(conn, user["id"], channel_id):
                    return self.send_text_error(403, "Forbidden")
                c = conn.cursor()
                c.execute("""
                    SELECT m.*, u.display_name, u.username, u.discriminator, u.avatar_color,
                           u.avatar_url, u.avatar_decoration, u.badges
                    FROM messages m
                    JOIN users u ON m.user_id = u.id
                    WHERE m.channel_id = ? AND m.pinned = 1
                    ORDER BY m.created_at DESC
                """, (channel_id,))
                msgs = hydrate_messages(conn, c.fetchall(), channel_id)
                return self.send_json({"messages": msgs})
            finally:
                conn.close()

        if path == "/api/search":
            q_str = (query.get("q", [""])[0] or "").strip().lower()
            ch_param = query.get("channel_id", [""])[0]
            try:
                channel_id = int(ch_param)
            except ValueError:
                return self.send_text_error(400, "Valid channel_id required")
            conn = get_db()
            try:
                if not user_can_access_channel(conn, user["id"], channel_id):
                    return self.send_text_error(403, "Forbidden")
                c = conn.cursor()
                c.execute("""
                    SELECT m.*, u.display_name, u.username, u.discriminator, u.avatar_color,
                           u.avatar_url, u.avatar_decoration, u.badges
                    FROM messages m
                    JOIN users u ON m.user_id = u.id
                    WHERE m.channel_id = ?
                    ORDER BY m.created_at DESC
                    LIMIT 400
                """, (channel_id,))
                hydrated = hydrate_messages(conn, c.fetchall(), channel_id)
                if q_str:
                    hydrated = [
                        m for m in hydrated
                        if q_str in m["content"].lower()
                        or q_str in m["username"].lower()
                        or q_str in m["display_name"].lower()
                    ]
                return self.send_json({"results": hydrated[:50]})
            finally:
                conn.close()

        if path.startswith("/api/files/"):
            parts = path.split("/")
            try:
                file_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid file ID")
            force_download = query.get("download", ["0"])[0] == "1"
            return self._serve_protected_file(user, file_id, force_download)

        return self.send_text_error(404, "Endpoint not found")

    def _handle_bootstrap(self, user):
        eff = touch_user_presence(user["id"], user.get("preferred_status"), broadcast_if_changed=True)
        user = dict(user)
        user["status"] = eff
        conn = get_db()
        try:
            c = conn.cursor()
            c.execute("""
                SELECT s.*, sm.role as my_role, sm.can_call as my_can_call,
                       sm.nickname as my_nickname, sm.server_avatar_url as my_server_avatar_url,
                       (SELECT COUNT(*) FROM server_join_requests r WHERE r.server_id = s.id AND r.status = 'pending') as pending_requests_count,
                       (SELECT COUNT(*) FROM rtc_permission_requests rc WHERE rc.server_id = s.id AND rc.status = 'pending') as pending_call_requests_count
                FROM servers s
                JOIN server_members sm ON s.id = sm.server_id
                WHERE sm.user_id = ?
                ORDER BY sm.joined_at ASC
            """, (user["id"],))
            servers = []
            role_styles_by_server = {}
            for r in c.fetchall():
                sd = dict(r)
                if sd["owner_id"] == user["id"]:
                    sd["my_role"] = "admin"
                    sd["my_can_call"] = 1
                elif sd["my_role"] == "mod":
                    sd["my_can_call"] = 1
                if sd["my_role"] not in ("admin", "mod"):
                    sd["pending_requests_count"] = 0
                    sd["pending_call_requests_count"] = 0
                sd["my_nickname"] = sd.get("my_nickname") or ""
                sd["my_server_avatar_url"] = sd.get("my_server_avatar_url") or ""
                sd["icon_url"] = sd.get("icon_url") or ""
                sd["banner_url"] = sd.get("banner_url") or ""
                sd["banner_gradient"] = sd.get("banner_gradient") or ""
                rstyles = get_server_role_styles_map(conn, sd["id"])
                sd["role_styles"] = rstyles
                role_styles_by_server[str(sd["id"])] = rstyles
                servers.append(sd)

            server_ids = [s["id"] for s in servers]
            channels = []
            custom_emojis = []
            custom_stickers = []
            soundboard = []
            if server_ids:
                ph = ",".join("?" * len(server_ids))
                c.execute(f"SELECT * FROM channels WHERE server_id IN ({ph}) ORDER BY position ASC, id ASC", server_ids)
                channels = [dict(r) for r in c.fetchall()]

                c.execute(f"SELECT * FROM server_emojis WHERE server_id IN ({ph}) ORDER BY name ASC", server_ids)
                for e in c.fetchall():
                    custom_emojis.append({
                        "id": e["id"],
                        "server_id": e["server_id"],
                        "name": e["name"],
                        "url": f"/uploads/emojis/{e['filepath']}",
                        "animated": bool(e["animated"]),
                        "uploader_id": e["uploader_id"],
                    })

                c.execute(f"SELECT * FROM server_stickers WHERE server_id IN ({ph}) ORDER BY created_at DESC", server_ids)
                for st in c.fetchall():
                    custom_stickers.append({
                        "id": st["id"],
                        "server_id": st["server_id"],
                        "name": st["name"],
                        "description": st["description"] or "",
                        "url": f"/uploads/stickers/{st['filepath']}",
                        "animated": bool(st["animated"]),
                        "uploader_id": st["uploader_id"],
                    })

                c.execute(f"SELECT * FROM server_soundboard WHERE server_id IN ({ph}) ORDER BY created_at DESC", server_ids)
                for sb in c.fetchall():
                    soundboard.append({
                        "id": sb["id"],
                        "server_id": sb["server_id"],
                        "name": sb["name"],
                        "emoji": sb["emoji"] or "",
                        "url": f"/uploads/soundboard/{sb['filepath']}",
                        "duration_ms": sb["duration_ms"] or 0,
                        "uploader_id": sb["uploader_id"],
                    })

            c.execute("""
                SELECT ch.id, ch.type, ch.created_at,
                       u.id as peer_id, u.display_name as peer_display_name, u.username as peer_username,
                       u.discriminator as peer_discriminator, u.avatar_color as peer_avatar_color,
                       u.avatar_url as peer_avatar_url, u.avatar_decoration as peer_avatar_decoration,
                       u.banner_color as peer_banner_color, u.banner_url as peer_banner_url,
                       u.banner_gradient as peer_banner_gradient, u.pronouns as peer_pronouns,
                       u.custom_status_emoji as peer_custom_status_emoji,
                       u.status as peer_status, u.custom_status as peer_custom_status, u.bio as peer_bio,
                       u.last_seen as peer_last_seen, u.created_at as peer_created_at
                FROM channels ch
                JOIN dm_participants dp1 ON dp1.channel_id = ch.id AND dp1.user_id = ?
                JOIN dm_participants dp2 ON dp2.channel_id = ch.id AND dp2.user_id != ?
                JOIN users u ON u.id = dp2.user_id
                WHERE ch.type = 'dm'
                ORDER BY ch.created_at DESC
            """, (user["id"], user["id"]))
            dms = []
            for r in c.fetchall():
                d = dict(r)
                if not d.get("peer_display_name"):
                    d["peer_display_name"] = d["peer_username"]
                d["peer_status"] = effective_user_status(d["peer_id"], d.get("peer_status"))
                d["peer_last_seen"] = get_user_last_seen(d["peer_id"], d.get("peer_last_seen") or d.get("peer_created_at"))
                dms.append(d)

            c.execute("""
                SELECT u.*, f.status as rel_status
                FROM friends f
                JOIN users u ON f.friend_id = u.id
                WHERE f.user_id = ?
                ORDER BY u.display_name COLLATE NOCASE ASC
            """, (user["id"],))
            friends = [public_user_dict(r) for r in c.fetchall()]

            c.execute("SELECT * FROM users ORDER BY display_name COLLATE NOCASE ASC")
            all_users = [public_user_dict(r) for r in c.fetchall()]

            c.execute("SELECT target_user_id, note FROM user_notes WHERE author_id = ?", (user["id"],))
            user_notes = {str(r["target_user_id"]): r["note"] for r in c.fetchall() if r["note"]}

            c.execute("SELECT gif_id FROM gif_favorites WHERE user_id = ?", (user["id"],))
            favorite_gif_ids = [r["gif_id"] for r in c.fetchall()]

            c.execute("SELECT channel_id, last_read_msg_id FROM read_state WHERE user_id = ?", (user["id"],))
            read_map = {r["channel_id"]: r["last_read_msg_id"] for r in c.fetchall()}
            unread = {}
            all_ch_ids = [ch["id"] for ch in channels] + [dm["id"] for dm in dms]
            for cid in all_ch_ids:
                last_read = read_map.get(cid, 0)
                c.execute("SELECT COUNT(*) FROM messages WHERE channel_id = ? AND id > ? AND user_id != ?", (cid, last_read, user["id"]))
                cnt = c.fetchone()[0]
                if cnt > 0:
                    unread[str(cid)] = cnt

            rtc_rooms = get_rtc_rooms_snapshot(all_ch_ids)

            return self.send_json({
                "user": user,
                "servers": servers,
                "channels": channels,
                "dms": dms,
                "friends": friends,
                "all_users": all_users,
                "unread": unread,
                "rtc_rooms": rtc_rooms,
                "server_role_styles": role_styles_by_server,
                "custom_emojis": custom_emojis,
                "custom_stickers": custom_stickers,
                "soundboard": soundboard,
                "favorite_gif_ids": favorite_gif_ids,
                "user_notes": user_notes,
            })
        finally:
            conn.close()

    def _serve_protected_file(self, user, file_id: int, force_download: bool = False):
        conn = get_db()
        try:
            c = conn.cursor()
            c.execute("SELECT * FROM files WHERE id = ? AND deleted_at IS NULL", (file_id,))
            frow = c.fetchone()
            if not frow:
                return self.send_text_error(404, "File not found")
            ch_id = frow["channel_id"]
            if not ch_id or not user_can_access_channel(conn, user["id"], ch_id):
                return self.send_text_error(403, "Access denied — file belongs to a private DM or server channel")
            stored_name = frow["filepath"]
            download_name = frow["filename"]
            context_id = frow["context_id"]
        finally:
            conn.close()

        attach_root = os.path.realpath(ATTACH_DIR)
        resolved = os.path.realpath(os.path.join(ATTACH_DIR, stored_name))
        if not resolved.startswith(attach_root + os.sep) or not os.path.isfile(resolved):
            return self.send_text_error(404, "File missing on disk")
        return self.serve_media(resolved, download_name, force_download=force_download, context_id=context_id)

    # -----------------------------------------------------------------------
    # POST Routes
    # -----------------------------------------------------------------------
    def do_POST(self):
        if not self._check_same_origin():
            return self.send_text_error(403, "Origin check failed")

        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/files/upload":
            user = self.get_current_user()
            if not user:
                return self.send_text_error(401, "Unauthorized")
            return self._handle_file_upload(user)

        # Cosmetic & Media Upload Endpoints (accept raw binary or JSON base64)
        if path in ("/api/profile/avatar", "/api/profile/banner", "/api/gifs/upload") or (
            path.startswith("/api/servers/") and (
                path.endswith("/my-avatar")
                or path.endswith("/icon")
                or path.endswith("/banner")
                or path.endswith("/emojis/upload")
                or path.endswith("/stickers/upload")
                or path.endswith("/soundboard/upload")
            )
        ):
            user = self.get_current_user()
            if not user:
                return self.send_text_error(401, "Unauthorized")
            if path == "/api/profile/avatar":
                return self._handle_upload_profile_media(user, "avatar")
            if path == "/api/profile/banner":
                return self._handle_upload_profile_media(user, "banner")
            if path == "/api/gifs/upload":
                return self._handle_upload_gif(user)
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            if path.endswith("/my-avatar"):
                return self._handle_upload_server_my_avatar(user, srv_id)
            if path.endswith("/icon"):
                return self._handle_upload_server_branding(user, srv_id, "icon")
            if path.endswith("/banner"):
                return self._handle_upload_server_branding(user, srv_id, "banner")
            if path.endswith("/emojis/upload"):
                return self._handle_upload_server_emoji(user, srv_id)
            if path.endswith("/stickers/upload"):
                return self._handle_upload_server_sticker(user, srv_id)
            if path.endswith("/soundboard/upload"):
                return self._handle_upload_soundboard(user, srv_id)

        data = self.parse_json_body()

        if path == "/api/register":
            return self._handle_register(data)
        if path == "/api/login":
            return self._handle_login(data)
        if path == "/api/logout":
            return self._handle_logout()

        user = self.get_current_user()
        if not user:
            return self.send_text_error(401, "Unauthorized")

        if path == "/api/profile":
            return self._handle_profile_update(user, data)
        if path == "/api/presence/ping":
            return self._handle_presence_ping(user)
        if path == "/api/presence/offline":
            return self._handle_presence_offline(user)
        if path == "/api/gifs/favorite-by-url":
            return self._handle_favorite_gif_by_url(user, data)
        if path.startswith("/api/gifs/") and path.endswith("/favorite"):
            parts = path.split("/")
            try:
                gif_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid GIF ID")
            return self._handle_toggle_gif_favorite(user, gif_id)
        if path == "/api/soundboard/play":
            return self._handle_play_soundboard(user, data)
        if path == "/api/servers":
            return self._handle_create_server(user, data)
        if path == "/api/servers/join":
            return self._handle_join_server(user, data)
        if path == "/api/channels":
            return self._handle_create_channel(user, data)
        if path == "/api/dms/open":
            return self._handle_open_dm(user, data)
        if path == "/api/friends/request":
            return self._handle_friend_request(user, data)
        if path == "/api/friends/accept":
            return self._handle_friend_accept(user, data)
        if path == "/api/messages":
            return self._handle_create_message(user, data)
        if path == "/api/typing":
            return self._handle_typing(user, data)

        # Ultra-lightweight WebRTC P2P Call Signaling & Permission Endpoints
        if path == "/api/rtc/join":
            return self._handle_rtc_join(user, data)
        if path == "/api/rtc/leave":
            return self._handle_rtc_leave(user, data)
        if path == "/api/rtc/state":
            return self._handle_rtc_state(user, data)
        if path == "/api/rtc/signal":
            return self._handle_rtc_signal(user, data)
        if path == "/api/rtc/permission/request":
            return self._handle_rtc_permission_request(user, data)
        if path == "/api/rtc/permission/respond":
            return self._handle_rtc_permission_respond(user, data)

        # Server Admin / Mod Controls
        if path.startswith("/api/servers/") and path.endswith("/members/add"):
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_server_add_member(user, srv_id, data)

        if path.startswith("/api/servers/") and path.endswith("/requests/approve"):
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_server_request_decision(user, srv_id, data, approve=True)

        if path.startswith("/api/servers/") and path.endswith("/requests/decline"):
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_server_request_decision(user, srv_id, data, approve=False)

        if path.startswith("/api/servers/") and path.endswith("/role"):
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_server_set_role(user, srv_id, data)

        if path.startswith("/api/servers/") and path.endswith("/call-permission"):
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_server_set_call_permission(user, srv_id, data)

        if path.startswith("/api/servers/") and path.endswith("/kick"):
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_server_kick_member(user, srv_id, data)

        if path.startswith("/api/channels/") and path.endswith("/read"):
            parts = path.split("/")
            try:
                ch_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid channel ID")
            try:
                last_id = int(data.get("last_message_id") or 0)
            except (TypeError, ValueError):
                last_id = 0
            if last_id <= 0:
                return self.send_json({"success": True})
            now_ts = time.time()
            read_payload = None
            targets = []
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    ch_row, members = get_channel_participants(conn, ch_id)
                    if not ch_row or user["id"] not in members:
                        return self.send_text_error(403, "Forbidden")
                    c = conn.cursor()
                    c.execute(
                        "SELECT last_read_msg_id, read_at FROM read_state WHERE user_id = ? AND channel_id = ?",
                        (user["id"], ch_id),
                    )
                    prev = c.fetchone()
                    prev_id = int(prev["last_read_msg_id"] or 0) if prev else 0
                    prev_at = float(prev["read_at"] or 0) if prev else 0.0
                    new_id = max(prev_id, last_id)
                    new_at = now_ts if (new_id > prev_id or prev_at <= 0) else prev_at
                    c.execute("""
                        INSERT INTO read_state (user_id, channel_id, last_read_msg_id, read_at)
                        VALUES (?, ?, ?, ?)
                        ON CONFLICT(user_id, channel_id) DO UPDATE SET
                            last_read_msg_id = MAX(last_read_msg_id, excluded.last_read_msg_id),
                            read_at = CASE
                                WHEN excluded.last_read_msg_id > read_state.last_read_msg_id OR read_state.read_at IS NULL OR read_state.read_at = 0
                                THEN excluded.read_at
                                ELSE read_state.read_at
                            END
                    """, (user["id"], ch_id, new_id, new_at))
                    conn.commit()
                    if new_id > prev_id or prev_at <= 0:
                        srv_nick = ""
                        srv_avatar = ""
                        if ch_row.get("server_id"):
                            c.execute(
                                "SELECT nickname, server_avatar_url FROM server_members WHERE server_id = ? AND user_id = ?",
                                (ch_row["server_id"], user["id"]),
                            )
                            smr = c.fetchone()
                            if smr:
                                srv_nick = smr["nickname"] or ""
                                srv_avatar = smr["server_avatar_url"] or ""
                        read_payload = {
                            "channel_id": ch_id,
                            "user_id": user["id"],
                            "last_read_msg_id": new_id,
                            "read_at": new_at,
                            "display_name": user.get("display_name") or user["username"],
                            "username": user["username"],
                            "avatar_color": user.get("avatar_color") or "#5865F2",
                            "avatar_url": user.get("avatar_url") or "",
                            "avatar_decoration": user.get("avatar_decoration") or "",
                            "server_nickname": srv_nick,
                            "server_avatar_url": srv_avatar,
                        }
                        targets = members
                finally:
                    conn.close()
            if read_payload and targets:
                broadcast_event("channel_read", read_payload, targets)
            return self.send_json({"success": True, "read": read_payload})

        if path.startswith("/api/messages/") and path.endswith("/reactions"):
            parts = path.split("/")
            try:
                msg_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid message ID")
            return self._handle_toggle_reaction(user, msg_id, data)

        if path.startswith("/api/messages/") and path.endswith("/pin"):
            parts = path.split("/")
            try:
                msg_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid message ID")
            return self._handle_toggle_pin(user, msg_id)

        if path == "/api/files/undo-delete":
            return self._handle_undo_file_delete(user, data)

        if path.startswith("/api/files/") and path.endswith("/undo"):
            parts = path.split("/")
            try:
                file_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid file ID")
            return self._handle_undo_file_delete(user, data, file_id=file_id)

        if path.startswith("/api/polls/") and path.endswith("/vote"):
            parts = path.split("/")
            try:
                poll_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid poll ID")
            return self._handle_poll_vote(user, poll_id, data)

        return self.send_text_error(404, "Endpoint not found")

    # -----------------------------------------------------------------------
    # PUT Routes
    # -----------------------------------------------------------------------
    def do_PUT(self):
        if not self._check_same_origin():
            return self.send_text_error(403, "Origin check failed")
        parsed = urlparse(self.path)
        path = parsed.path
        user = self.get_current_user()
        if not user:
            return self.send_text_error(401, "Unauthorized")
        data = self.parse_json_body()

        if path.startswith("/api/users/") and path.endswith("/note"):
            parts = path.split("/")
            try:
                target_uid = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid user ID")
            return self._handle_update_user_note(user, target_uid, data)

        if path.startswith("/api/servers/") and path.endswith("/my-profile"):
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_update_server_my_profile(user, srv_id, data)

        if path.startswith("/api/servers/") and path.endswith("/role-styles"):
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_update_server_role_styles(user, srv_id, data)

        if path.startswith("/api/servers/") and path.endswith("/settings"):
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            return self._handle_update_server_settings(user, srv_id, data)

        if path.startswith("/api/messages/"):
            parts = path.split("/")
            try:
                msg_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid message ID")
            new_content = (data.get("content") or "").strip()
            if not new_content:
                return self.send_text_error(400, "Content cannot be empty")
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    c = conn.cursor()
                    c.execute("SELECT * FROM messages WHERE id = ?", (msg_id,))
                    row = c.fetchone()
                    if not row or row["user_id"] != user["id"]:
                        return self.send_text_error(403, "Cannot edit this message")
                    enc = encrypt_message(f"ch:{row['channel_id']}", new_content)
                    c.execute("UPDATE messages SET content = ?, edited = 1 WHERE id = ?", (enc, msg_id))
                    conn.commit()
                    _, targets = get_channel_participants(conn, row["channel_id"])
                finally:
                    conn.close()
            broadcast_event("message_edit", {"message_id": msg_id, "channel_id": row["channel_id"], "content": new_content, "edited": 1}, targets)
            return self.send_json({"success": True, "content": new_content})

        return self.send_text_error(404, "Endpoint not found")

    # -----------------------------------------------------------------------
    # DELETE Routes
    # -----------------------------------------------------------------------
    def do_DELETE(self):
        if not self._check_same_origin():
            return self.send_text_error(403, "Origin check failed")
        parsed = urlparse(self.path)
        path = parsed.path
        user = self.get_current_user()
        if not user:
            return self.send_text_error(401, "Unauthorized")

        if path.startswith("/api/files/"):
            parts = path.split("/")
            try:
                file_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid file ID")
            return self._handle_delete_file(user, file_id)

        if path.startswith("/api/messages/"):
            parts = path.split("/")
            try:
                msg_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid message ID")
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    c = conn.cursor()
                    c.execute("SELECT * FROM messages WHERE id = ?", (msg_id,))
                    row = c.fetchone()
                    if not row:
                        return self.send_text_error(404, "Message not found")
                    if row["user_id"] != user["id"]:
                        c.execute("SELECT server_id FROM channels WHERE id = ?", (row["channel_id"],))
                        crow = c.fetchone()
                        role = get_user_server_role(conn, crow["server_id"], user["id"]) if crow and crow["server_id"] else None
                        if role not in ("admin", "mod"):
                            return self.send_text_error(403, "Forbidden")
                    _, targets = get_channel_participants(conn, row["channel_id"])
                    c.execute("DELETE FROM messages WHERE id = ?", (msg_id,))
                    conn.commit()
                finally:
                    conn.close()
            broadcast_event("message_delete", {"message_id": msg_id, "channel_id": row["channel_id"]}, targets)
            return self.send_json({"success": True})

        if path.startswith("/api/channels/"):
            parts = path.split("/")
            try:
                ch_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid channel ID")
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    c = conn.cursor()
                    c.execute("SELECT server_id, type FROM channels WHERE id = ?", (ch_id,))
                    row = c.fetchone()
                    if not row or not row["server_id"]:
                        return self.send_text_error(404, "Channel not found")
                    role = get_user_server_role(conn, row["server_id"], user["id"])
                    if role not in ("admin", "mod"):
                        return self.send_text_error(403, "Only Admins or Mods can delete channels")
                    if (row["type"] or "text") == "text":
                        c.execute(
                            "SELECT COUNT(*) FROM channels WHERE server_id = ? AND COALESCE(type, 'text') = 'text'",
                            (row["server_id"],),
                        )
                        if c.fetchone()[0] <= 1:
                            return self.send_text_error(400, "Cannot delete the last text channel in a server")
                    c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (row["server_id"],))
                    targets = [r["user_id"] for r in c.fetchall()]
                    c.execute("DELETE FROM channels WHERE id = ?", (ch_id,))
                    conn.commit()
                finally:
                    conn.close()
            broadcast_event("channel_deleted", {"channel_id": ch_id, "server_id": row["server_id"]}, targets)
            return self.send_json({"success": True})

        if path.startswith("/api/servers/") and path.endswith("/leave"):
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid server ID")
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    c = conn.cursor()
                    c.execute("SELECT owner_id FROM servers WHERE id = ?", (srv_id,))
                    srv = c.fetchone()
                    if not srv:
                        return self.send_text_error(404, "Server not found")
                    if srv["owner_id"] == user["id"]:
                        c.execute("DELETE FROM servers WHERE id = ?", (srv_id,))
                    else:
                        c.execute("DELETE FROM server_members WHERE server_id = ? AND user_id = ?", (srv_id, user["id"]))
                    conn.commit()
                finally:
                    conn.close()
            broadcast_event("servers_directory_update", {"server_id": srv_id})
            return self.send_json({"success": True})

        if path.startswith("/api/gifs/"):
            parts = path.split("/")
            try:
                gif_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid GIF ID")
            return self._handle_delete_gif(user, gif_id)

        if path.startswith("/api/servers/") and "/emojis/" in path:
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
                emoji_id = int(parts[5])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid emoji ID")
            return self._handle_delete_server_emoji(user, srv_id, emoji_id)

        if path.startswith("/api/servers/") and "/stickers/" in path:
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
                sticker_id = int(parts[5])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid sticker ID")
            return self._handle_delete_server_sticker(user, srv_id, sticker_id)

        if path.startswith("/api/servers/") and "/soundboard/" in path:
            parts = path.split("/")
            try:
                srv_id = int(parts[3])
                clip_id = int(parts[5])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid soundboard ID")
            return self._handle_delete_soundboard(user, srv_id, clip_id)

        if path.startswith("/api/friends/"):
            parts = path.split("/")
            try:
                other_id = int(parts[3])
            except (IndexError, ValueError):
                return self.send_text_error(400, "Invalid user ID")
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    conn.execute("DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)", (user["id"], other_id, other_id, user["id"]))
                    conn.commit()
                finally:
                    conn.close()
            broadcast_event("friends_update", {"user_id": user["id"]}, [user["id"], other_id])
            return self.send_json({"success": True})

        return self.send_text_error(404, "Endpoint not found")

    # -----------------------------------------------------------------------
    # Endpoint Implementations
    # -----------------------------------------------------------------------
    def _handle_register(self, data):
        display_name = (data.get("display_name") or "").strip()
        username = normalize_username(data.get("username") or "")
        password = data.get("password") or ""
        confirm_password = data.get("confirm_password")

        if not display_name or len(display_name) < 2 or len(display_name) > 32:
            return self.send_text_error(400, "Display Name must be 2–32 characters")
        if not username or len(username) < 2 or len(username) > 24:
            return self.send_text_error(400, "Username must be 2–24 characters (letters, numbers, . _ -)")
        if username == RESET_PRESET_USER.lower():
            return self.send_text_error(400, "That username is reserved by NetPyS")
        if len(password) < 4:
            return self.send_text_error(400, "Password must be at least 4 characters")
        if confirm_password is not None and password != confirm_password:
            return self.send_text_error(400, "Passwords do not match")

        discrim = f"{random.randint(1, 9999):04d}"
        palette = ["#5865F2", "#23A55A", "#EB459E", "#F0B232", "#3B82F6", "#10B981", "#F97316"]
        avatar_color = random.choice(palette)
        phash, salt = hash_password(password)

        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("""
                    INSERT INTO users (display_name, username, discriminator, password_hash, salt, avatar_color, banner_color, status, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'online', ?)
                """, (display_name, username, discrim, phash, salt, avatar_color, avatar_color, time.time()))
                uid = c.lastrowid

                # Auto-join the open Localcord Lobby (only servers with require_approval = 0)
                c.execute("SELECT id FROM servers WHERE require_approval = 0 ORDER BY id ASC LIMIT 1")
                srv = c.fetchone()
                if srv:
                    c.execute("INSERT OR IGNORE INTO server_members (server_id, user_id, role, can_call, joined_at) VALUES (?, ?, 'member', 0, ?)", (srv["id"], uid, time.time()))

                token = secrets.token_hex(32)
                c.execute("INSERT INTO sessions (session_token, user_id, expires_at) VALUES (?, ?, ?)", (token, uid, time.time() + 86400 * 14))
                conn.commit()
                touch_user_presence(uid, "online", broadcast_if_changed=False)
                c.execute("SELECT * FROM users WHERE id = ?", (uid,))
                user_obj = public_user_dict(c.fetchone())
            except sqlite3.IntegrityError:
                return self.send_text_error(400, "That @username is already taken")
            finally:
                conn.close()

        cookie_hdr = f"session_token={token}; Path=/; HttpOnly; Max-Age=1209600; SameSite=Lax; Secure"
        broadcast_event("presence_update", {
            "user_id": uid,
            "display_name": display_name,
            "username": username,
            "discriminator": discrim,
            "avatar_color": avatar_color,
            "banner_color": avatar_color,
            "status": "online",
            "custom_status": "",
        })
        return self.send_json({"success": True, "user": user_obj}, extra_headers=[("Set-Cookie", cookie_hdr)])

    def _handle_login(self, data):
        identifier = (data.get("username") or "").strip()
        password = data.get("password") or ""
        norm = normalize_username(identifier)

        # Emergency factory reset preset (kill / kill): completely deletes all files and databases
        if (
            hmac.compare_digest(norm, RESET_PRESET_USER.lower())
            and hmac.compare_digest(password, RESET_PRESET_PASS)
        ):
            wipe_all_server_data()
            return self.send_json(
                {
                    "success": True,
                    "wiped": True,
                    "message": "Emergency reset complete: all files, messages, and databases were permanently deleted.",
                },
                extra_headers=[("Set-Cookie", "session_token=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax; Secure")],
            )

        conn = get_db()
        try:
            c = conn.cursor()
            c.execute("SELECT * FROM users WHERE username = ? COLLATE NOCASE OR username = ? COLLATE NOCASE", (identifier, norm))
            row = c.fetchone()
            if not row or not verify_password(password, row["password_hash"], row["salt"]):
                return self.send_text_error(401, "Invalid username or password")
            eff = touch_user_presence(row["id"], row["status"], broadcast_if_changed=True)
            user_obj = public_user_dict(row)
            user_obj["status"] = eff
        finally:
            conn.close()

        token = secrets.token_hex(32)
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                conn.execute("INSERT INTO sessions (session_token, user_id, expires_at) VALUES (?, ?, ?)", (token, user_obj["id"], time.time() + 86400 * 14))
                conn.commit()
            finally:
                conn.close()

        cookie_hdr = f"session_token={token}; Path=/; HttpOnly; Max-Age=1209600; SameSite=Lax; Secure"
        return self.send_json({"success": True, "user": user_obj}, extra_headers=[("Set-Cookie", cookie_hdr)])

    def _handle_logout(self):
        logged_out_uid = None
        cookie_header = self.headers.get("Cookie")
        if cookie_header:
            cookie = SimpleCookie()
            try:
                cookie.load(cookie_header)
                if "session_token" in cookie:
                    tok = cookie["session_token"].value
                    with DB_WRITE_LOCK:
                        conn = get_db()
                        try:
                            c = conn.cursor()
                            c.execute("SELECT user_id FROM sessions WHERE session_token = ?", (tok,))
                            srow = c.fetchone()
                            if srow:
                                logged_out_uid = srow["user_id"]
                            conn.execute("DELETE FROM sessions WHERE session_token = ?", (tok,))
                            conn.commit()
                        finally:
                            conn.close()
            except Exception:
                pass
        if logged_out_uid is not None:
            force_user_offline(logged_out_uid, close_sse=True)
        return self.send_json({"success": True}, extra_headers=[("Set-Cookie", "session_token=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax; Secure")])

    def _handle_presence_ping(self, user):
        eff = touch_user_presence(user["id"], user.get("preferred_status"), broadcast_if_changed=True)
        conn = get_db()
        try:
            c = conn.cursor()
            c.execute("SELECT id, status, last_seen, created_at FROM users")
            rows = c.fetchall()
            statuses = {
                str(r["id"]): effective_user_status(r["id"], r["status"])
                for r in rows
            }
            last_seen_map = {
                str(r["id"]): get_user_last_seen(r["id"], r["last_seen"] or r["created_at"])
                for r in rows
            }
        finally:
            conn.close()
        return self.send_json({"ok": True, "self_status": eff, "statuses": statuses, "last_seen": last_seen_map})

    def _handle_presence_offline(self, user):
        uid = user["id"]
        def _probe():
            with SSE_LOCK:
                for q in list(SSE_CLIENTS.get(uid, ())):
                    try:
                        q.put_nowait(": ping\n\n")
                    except queue.Full:
                        pass
        with SSE_LOCK:
            has_sse = bool(SSE_CLIENTS.get(uid))
            if not has_sse:
                USER_LAST_SEEN.pop(uid, None)
        if has_sse:
            _probe()
            t = threading.Timer(0.35, _probe)
            t.daemon = True
            t.start()
        else:
            schedule_user_offline(uid, delay=1.5)
        return self.send_json({"ok": True})

    def _handle_profile_update(self, user, data):
        display_name = (data.get("display_name") if "display_name" in data else user.get("display_name", user["username"])).strip()[:32]
        if len(display_name) < 2:
            display_name = user.get("display_name") or user["username"]
        status = data.get("status", user["status"])
        if status not in ("online", "idle", "dnd", "offline"):
            status = "online"
        custom_status = (data.get("custom_status") if "custom_status" in data else user.get("custom_status", "")).strip()[:80]
        custom_status_emoji = (data.get("custom_status_emoji") if "custom_status_emoji" in data else user.get("custom_status_emoji", "")).strip()[:16]
        pronouns = (data.get("pronouns") if "pronouns" in data else user.get("pronouns", "")).strip()[:32]
        bio = (data.get("bio") if "bio" in data else user.get("bio", ""))[:300]
        avatar_color = data.get("avatar_color", user.get("avatar_color", "#5865F2"))
        banner_color = data.get("banner_color", user.get("banner_color", avatar_color))
        if not re.match(r"^#[0-9a-fA-F]{6}$", avatar_color or ""):
            avatar_color = "#5865F2"
        if not re.match(r"^#[0-9a-fA-F]{6}$", banner_color or ""):
            banner_color = avatar_color

        banner_gradient = sanitize_css_gradient(data["banner_gradient"]) if "banner_gradient" in data else (user.get("banner_gradient") or "")
        avatar_decoration = data.get("avatar_decoration", user.get("avatar_decoration", "")) or ""
        if avatar_decoration not in VALID_DECORATIONS:
            avatar_decoration = user.get("avatar_decoration", "") or ""
        profile_theme_primary = data.get("profile_theme_primary", user.get("profile_theme_primary", "")) or ""
        profile_theme_accent = data.get("profile_theme_accent", user.get("profile_theme_accent", "")) or ""
        if profile_theme_primary and not re.match(r"^#[0-9a-fA-F]{6}$", profile_theme_primary):
            profile_theme_primary = ""
        if profile_theme_accent and not re.match(r"^#[0-9a-fA-F]{6}$", profile_theme_accent):
            profile_theme_accent = ""
        profile_effect = data.get("profile_effect", user.get("profile_effect", "")) or ""
        if profile_effect not in VALID_PROFILE_EFFECTS:
            profile_effect = user.get("profile_effect", "") or ""

        badges = user.get("badges") if isinstance(user.get("badges"), list) else ["early_supporter"]
        if "badges" in data and isinstance(data["badges"], list):
            badges = [b for b in data["badges"] if isinstance(b, str) and b in VALID_BADGES][:6]

        prefs = dict(user.get("preferences") or {})
        if "preferences" in data and isinstance(data["preferences"], dict):
            incoming = data["preferences"]
            if isinstance(incoming.get("theme"), str) and len(incoming["theme"]) <= 32:
                prefs["theme"] = incoming["theme"]
            if isinstance(incoming.get("seed_color"), str) and re.match(r"^#[0-9a-fA-F]{6}$", incoming["seed_color"]):
                prefs["seed_color"] = incoming["seed_color"].upper()
            if incoming.get("tint_level") in ("subtle", "balanced", "expressive"):
                prefs["tint_level"] = incoming["tint_level"]
            if incoming.get("color_style") in ("tonal", "vibrant", "expressive", "monochrome"):
                prefs["color_style"] = incoming["color_style"]
            if incoming.get("density") in ("cozy", "compact"):
                prefs["density"] = incoming["density"]
            if "font_size" in incoming:
                try:
                    fs = int(incoming["font_size"])
                    prefs["font_size"] = max(12, min(20, fs))
                except (TypeError, ValueError):
                    pass
            if "animate_gifs" in incoming:
                prefs["animate_gifs"] = bool(incoming["animate_gifs"])
            if "sounds_enabled" in incoming:
                prefs["sounds_enabled"] = bool(incoming["sounds_enabled"])
            if "sound_enabled" in incoming:
                prefs["sound_enabled"] = bool(incoming["sound_enabled"])

        avatar_url = user.get("avatar_url") or ""
        banner_url = user.get("banner_url") or ""
        if data.get("clear_avatar") and avatar_url:
            _safe_remove_upload_url(avatar_url)
            avatar_url = ""
        if data.get("clear_banner") and banner_url:
            _safe_remove_upload_url(banner_url)
            banner_url = ""

        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                conn.execute("""
                    UPDATE users
                    SET display_name = ?, status = ?, custom_status = ?, custom_status_emoji = ?,
                        pronouns = ?, bio = ?, avatar_color = ?, banner_color = ?, banner_gradient = ?,
                        avatar_url = ?, banner_url = ?, avatar_decoration = ?,
                        profile_theme_primary = ?, profile_theme_accent = ?, profile_effect = ?,
                        badges = ?, preferences = ?
                    WHERE id = ?
                """, (
                    display_name, status, custom_status, custom_status_emoji,
                    pronouns, bio, avatar_color, banner_color, banner_gradient,
                    avatar_url, banner_url, avatar_decoration,
                    profile_theme_primary, profile_theme_accent, profile_effect,
                    json.dumps(badges), json.dumps(prefs), user["id"],
                ))
                conn.commit()
                c = conn.cursor()
                c.execute("SELECT * FROM users WHERE id = ?", (user["id"],))
                updated_user = public_user_dict(c.fetchone())
            finally:
                conn.close()

        eff_status = touch_user_presence(user["id"], status, broadcast_if_changed=False)
        updated_user["status"] = eff_status
        broadcast_event("presence_update", {
            "user_id": user["id"],
            "display_name": display_name,
            "status": eff_status,
            "custom_status": custom_status,
            "custom_status_emoji": custom_status_emoji,
            "pronouns": pronouns,
            "bio": bio,
            "avatar_color": avatar_color,
            "banner_color": banner_color,
            "banner_gradient": banner_gradient,
            "avatar_url": avatar_url,
            "banner_url": banner_url,
            "avatar_decoration": avatar_decoration,
            "profile_theme_primary": profile_theme_primary,
            "profile_theme_accent": profile_theme_accent,
            "profile_effect": profile_effect,
            "badges": badges,
        })
        return self.send_json({"success": True, "display_name": display_name, "user": updated_user})

    def _handle_create_server(self, user, data):
        name = (data.get("name") or "").strip()[:48]
        description = (data.get("description") or "").strip()[:160]
        banner_color = data.get("banner_color") or "#5865F2"
        require_approval = 1 if data.get("require_approval", True) else 0
        require_call_permission = 1 if data.get("require_call_permission", True) else 0
        if not re.match(r"^#[0-9a-fA-F]{6}$", banner_color):
            banner_color = "#5865F2"
        if not name:
            return self.send_text_error(400, "Server name is required")

        initials = "".join(w[0].upper() for w in name.split()[:2]) or name[:2].upper()
        invite = "".join(random.choices("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", k=6))

        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("""
                    INSERT INTO servers (name, icon, description, banner_color, owner_id, invite_code, require_approval, require_call_permission, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (name, initials, description, banner_color, user["id"], invite, require_approval, require_call_permission, time.time()))
                srv_id = c.lastrowid
                c.execute("INSERT INTO server_members (server_id, user_id, role, can_call, joined_at) VALUES (?, ?, 'admin', 1, ?)", (srv_id, user["id"], time.time()))
                c.execute("INSERT INTO channels (server_id, name, type, category, topic, position, created_at) VALUES (?, 'announcements', 'announcement', 'INFORMATION', ?, 0, ?)", (srv_id, f"Updates for {name}", time.time()))
                c.execute("INSERT INTO channels (server_id, name, type, category, topic, position, created_at) VALUES (?, 'general', 'text', 'TEXT CHANNELS', ?, 1, ?)", (srv_id, f"Welcome to {name}", time.time()))
                c.execute("INSERT INTO channels (server_id, name, type, category, topic, position, created_at) VALUES (?, 'Voice & Video', 'voice', 'VOICE CHANNELS', 'Peer-to-peer WebRTC room', 2, ?)", (srv_id, time.time()))
                conn.commit()
                c.execute("SELECT * FROM servers WHERE id = ?", (srv_id,))
                srv = dict(c.fetchone())
                srv["my_role"] = "admin"
                srv["my_can_call"] = 1
                srv["pending_requests_count"] = 0
                srv["pending_call_requests_count"] = 0
                c.execute("SELECT * FROM channels WHERE server_id = ? ORDER BY position ASC", (srv_id,))
                chs = [dict(r) for r in c.fetchall()]
            finally:
                conn.close()

        broadcast_event("servers_directory_update", {"server_id": srv_id})
        return self.send_json({"success": True, "server": srv, "channels": chs})

    def _handle_update_server_settings(self, user, srv_id: int, data):
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can change server settings")
                c = conn.cursor()
                c.execute("SELECT * FROM servers WHERE id = ?", (srv_id,))
                srv = c.fetchone()
                if not srv:
                    return self.send_text_error(404, "Server not found")
                name = (data.get("name") or srv["name"]).strip()[:48] or srv["name"]
                description = (data.get("description") if "description" in data else srv["description"]).strip()[:160]
                require_approval = 1 if data.get("require_approval", bool(srv["require_approval"])) else 0
                require_call_permission = 1 if data.get("require_call_permission", bool(srv["require_call_permission"])) else 0
                banner_color = data.get("banner_color", srv["banner_color"] or "#5865F2")
                if not re.match(r"^#[0-9a-fA-F]{6}$", banner_color or ""):
                    banner_color = srv["banner_color"] or "#5865F2"
                banner_gradient = sanitize_css_gradient(data["banner_gradient"]) if "banner_gradient" in data else (srv["banner_gradient"] or "")
                icon_url = srv["icon_url"] or ""
                banner_url = srv["banner_url"] or ""
                if data.get("clear_icon") and icon_url:
                    _safe_remove_upload_url(icon_url)
                    icon_url = ""
                if data.get("clear_banner") and banner_url:
                    _safe_remove_upload_url(banner_url)
                    banner_url = ""
                c.execute("""
                    UPDATE servers
                    SET name = ?, description = ?, require_approval = ?, require_call_permission = ?,
                        banner_color = ?, banner_gradient = ?, icon_url = ?, banner_url = ?
                    WHERE id = ?
                """, (name, description, require_approval, require_call_permission, banner_color, banner_gradient, icon_url, banner_url, srv_id))
                conn.commit()
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()

        broadcast_event("server_updated", {
            "server_id": srv_id,
            "name": name,
            "description": description,
            "require_approval": require_approval,
            "require_call_permission": require_call_permission,
            "banner_color": banner_color,
            "banner_gradient": banner_gradient,
            "icon_url": icon_url,
            "banner_url": banner_url,
        }, targets)
        broadcast_event("servers_directory_update", {"server_id": srv_id})
        return self.send_json({
            "success": True,
            "require_approval": require_approval,
            "require_call_permission": require_call_permission,
            "icon_url": icon_url,
            "banner_url": banner_url,
            "banner_color": banner_color,
            "banner_gradient": banner_gradient,
        })

    def _handle_join_server(self, user, data):
        invite = (data.get("invite_code") or "").strip().upper()
        server_id_direct = data.get("server_id")
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                if server_id_direct:
                    c.execute("SELECT * FROM servers WHERE id = ?", (int(server_id_direct),))
                else:
                    c.execute("SELECT * FROM servers WHERE invite_code = ?", (invite,))
                srv = c.fetchone()
                if not srv:
                    return self.send_text_error(404, "Server or invite code not found")

                c.execute("SELECT 1 FROM server_members WHERE server_id = ? AND user_id = ?", (srv["id"], user["id"]))
                already_member = c.fetchone() is not None

                # If approval is required (setting ON) and user isn't already a member, submit a join request
                if srv["require_approval"] and not already_member:
                    c.execute("""
                        INSERT OR REPLACE INTO server_join_requests (server_id, user_id, status, created_at)
                        VALUES (?, ?, 'pending', ?)
                    """, (srv["id"], user["id"], time.time()))
                    conn.commit()
                    staff_ids = get_server_staff_ids(conn, srv["id"])
                    srv_name = srv["name"]
                    srv_id_val = srv["id"]
                    pending = True
                else:
                    pending = False
                    c.execute("INSERT OR IGNORE INTO server_members (server_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)", (srv["id"], user["id"], time.time()))
                    c.execute("DELETE FROM server_join_requests WHERE server_id = ? AND user_id = ?", (srv["id"], user["id"]))
                    conn.commit()
                    c.execute("SELECT * FROM channels WHERE server_id = ? ORDER BY position ASC", (srv["id"],))
                    chs = [dict(r) for r in c.fetchall()]
                    c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv["id"],))
                    targets = [r["user_id"] for r in c.fetchall()]
                    srv_dict = dict(srv)
                    srv_dict["my_role"] = get_user_server_role(conn, srv["id"], user["id"]) or "member"
                    srv_dict["pending_requests_count"] = 0
            finally:
                conn.close()

        if pending:
            broadcast_event("join_request_created", {
                "server_id": srv_id_val,
                "server_name": srv_name,
                "user": user,
            }, staff_ids)
            return self.send_json({"success": True, "status": "pending", "message": f"Join request sent to {srv_name} admins & mods"})

        broadcast_event("member_joined", {"server_id": srv_dict["id"], "user": user}, targets)
        return self.send_json({"success": True, "status": "joined", "server": srv_dict, "channels": chs})

    def _handle_server_add_member(self, user, srv_id: int, data):
        try:
            target_uid = int(data.get("user_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "Valid user_id required")
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can add users to this server")
                c = conn.cursor()
                c.execute("SELECT * FROM users WHERE id = ?", (target_uid,))
                target_u = c.fetchone()
                if not target_u:
                    return self.send_text_error(404, "User not found")
                c.execute("SELECT * FROM servers WHERE id = ?", (srv_id,))
                srv = c.fetchone()
                if not srv:
                    return self.send_text_error(404, "Server not found")
                c.execute("INSERT OR IGNORE INTO server_members (server_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)", (srv_id, target_uid, time.time()))
                c.execute("DELETE FROM server_join_requests WHERE server_id = ? AND user_id = ?", (srv_id, target_uid))
                conn.commit()
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
                target_dict = public_user_dict(target_u)
                srv_name = srv["name"]
            finally:
                conn.close()

        broadcast_event("member_joined", {"server_id": srv_id, "user": target_dict}, targets)
        broadcast_event("server_membership_granted", {"server_id": srv_id, "server_name": srv_name}, [target_uid])
        return self.send_json({"success": True})

    def _handle_server_request_decision(self, user, srv_id: int, data, approve: bool):
        try:
            target_uid = int(data.get("user_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "Valid user_id required")
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can manage join requests")
                c = conn.cursor()
                c.execute("SELECT name FROM servers WHERE id = ?", (srv_id,))
                srv = c.fetchone()
                if not srv:
                    return self.send_text_error(404, "Server not found")
                c.execute("DELETE FROM server_join_requests WHERE server_id = ? AND user_id = ?", (srv_id, target_uid))
                if approve:
                    c.execute("INSERT OR IGNORE INTO server_members (server_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)", (srv_id, target_uid, time.time()))
                conn.commit()
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
                staff_ids = get_server_staff_ids(conn, srv_id)
                srv_name = srv["name"]
            finally:
                conn.close()

        broadcast_event("join_request_resolved", {"server_id": srv_id, "user_id": target_uid, "approved": approve}, staff_ids + [target_uid])
        if approve:
            broadcast_event("server_membership_granted", {"server_id": srv_id, "server_name": srv_name}, [target_uid])
            broadcast_event("member_joined", {"server_id": srv_id}, targets)
        return self.send_json({"success": True})

    def _handle_server_set_role(self, user, srv_id: int, data):
        try:
            target_uid = int(data.get("user_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "Valid user_id required")
        new_role = data.get("role", "member")
        if new_role not in ("mod", "member"):
            return self.send_text_error(400, "Role must be 'mod' or 'member'")
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role != "admin":
                    return self.send_text_error(403, "Only the Server Admin can assign Mod roles")
                c = conn.cursor()
                c.execute("SELECT owner_id FROM servers WHERE id = ?", (srv_id,))
                srv = c.fetchone()
                if not srv or srv["owner_id"] == target_uid:
                    return self.send_text_error(400, "Cannot change the Server Owner's role")
                c.execute("UPDATE server_members SET role = ?, can_call = CASE WHEN ? = 'mod' THEN 1 ELSE can_call END WHERE server_id = ? AND user_id = ?", (new_role, new_role, srv_id, target_uid))
                conn.commit()
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()

        broadcast_event("member_role_updated", {"server_id": srv_id, "user_id": target_uid, "role": new_role}, targets)
        return self.send_json({"success": True, "role": new_role})

    def _handle_server_set_call_permission(self, user, srv_id: int, data):
        try:
            target_uid = int(data.get("user_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "Valid user_id required")
        can_call = 1 if data.get("can_call", True) else 0
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can manage call permissions")
                c = conn.cursor()
                c.execute("UPDATE server_members SET can_call = ? WHERE server_id = ? AND user_id = ?", (can_call, srv_id, target_uid))
                c.execute("DELETE FROM rtc_permission_requests WHERE server_id = ? AND user_id = ?", (srv_id, target_uid))
                conn.commit()
                c.execute("SELECT name FROM servers WHERE id = ?", (srv_id,))
                srow = c.fetchone()
                srv_name = srow["name"] if srow else "Server"
                staff_ids = get_server_staff_ids(conn, srv_id)
            finally:
                conn.close()

        broadcast_event("rtc_permission_updated", {
            "server_id": srv_id,
            "server_name": srv_name,
            "user_id": target_uid,
            "can_call": can_call,
        }, staff_ids + [target_uid])
        return self.send_json({"success": True, "can_call": can_call})

    def _handle_server_kick_member(self, user, srv_id: int, data):
        try:
            target_uid = int(data.get("user_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "Valid user_id required")
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                my_role = get_user_server_role(conn, srv_id, user["id"])
                target_role = get_user_server_role(conn, srv_id, target_uid)
                if my_role not in ("admin", "mod"):
                    return self.send_text_error(403, "Forbidden")
                if target_role == "admin" or (my_role == "mod" and target_role == "mod"):
                    return self.send_text_error(403, "Cannot remove a user with equal or higher role")
                c = conn.cursor()
                c.execute("DELETE FROM server_members WHERE server_id = ? AND user_id = ?", (srv_id, target_uid))
                conn.commit()
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()

        broadcast_event("member_removed", {"server_id": srv_id, "user_id": target_uid}, targets + [target_uid])
        return self.send_json({"success": True})

    def _handle_create_channel(self, user, data):
        server_id = data.get("server_id")
        raw_name = (data.get("name") or "").strip()
        ctype = data.get("type", "text")
        if ctype not in ("text", "announcement", "voice"):
            ctype = "text"
        name = raw_name if ctype == "voice" else re.sub(r"[^a-z0-9-]", "-", raw_name.lower()).strip("-")
        name = name[:32]
        category = (data.get("category") or ("VOICE CHANNELS" if ctype == "voice" else "TEXT CHANNELS")).strip().upper()[:32]
        topic = (data.get("topic") or "").strip()[:140]
        if not server_id or not name:
            return self.send_text_error(400, "Server ID and valid channel name required")

        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, int(server_id), user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can create channels")
                c = conn.cursor()
                c.execute("""
                    INSERT INTO channels (server_id, name, type, category, topic, position, created_at)
                    VALUES (?, ?, ?, ?, ?, (SELECT IFNULL(MAX(position),0)+1 FROM channels WHERE server_id = ?), ?)
                """, (server_id, name, ctype, category, topic, server_id, time.time()))
                ch_id = c.lastrowid
                conn.commit()
                c.execute("SELECT * FROM channels WHERE id = ?", (ch_id,))
                ch = dict(c.fetchone())
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (server_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()

        broadcast_event("channel_created", {"channel": ch}, targets)
        return self.send_json({"success": True, "channel": ch})

    def _handle_open_dm(self, user, data):
        try:
            peer_id = int(data.get("peer_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "Valid peer_id required")
        if peer_id == user["id"]:
            return self.send_text_error(400, "Cannot open a DM with yourself")

        lo, hi = sorted([user["id"], peer_id])
        dm_key = f"dm:{lo}:{hi}"

        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("SELECT * FROM users WHERE id = ?", (peer_id,))
                peer = c.fetchone()
                if not peer:
                    return self.send_text_error(404, "User not found")
                c.execute("SELECT id FROM channels WHERE dm_key = ?", (dm_key,))
                existing = c.fetchone()
                if existing:
                    ch_id = existing["id"]
                else:
                    c.execute("INSERT INTO channels (server_id, name, type, category, topic, dm_key, position, created_at) VALUES (NULL, ?, 'dm', 'DIRECT MESSAGES', '', ?, 0, ?)", (f"dm-{lo}-{hi}", dm_key, time.time()))
                    ch_id = c.lastrowid
                    c.execute("INSERT OR IGNORE INTO dm_participants (channel_id, user_id) VALUES (?, ?)", (ch_id, lo))
                    c.execute("INSERT OR IGNORE INTO dm_participants (channel_id, user_id) VALUES (?, ?)", (ch_id, hi))
                    conn.commit()
                dm_obj = {
                    "id": ch_id,
                    "type": "dm",
                    "peer_id": peer["id"],
                    "peer_display_name": peer["display_name"] or peer["username"],
                    "peer_username": peer["username"],
                    "peer_discriminator": peer["discriminator"],
                    "peer_avatar_color": peer["avatar_color"],
                    "peer_banner_color": peer["banner_color"],
                    "peer_status": effective_user_status(peer["id"], peer["status"]),
                    "peer_last_seen": get_user_last_seen(peer["id"], peer["last_seen"] or peer["created_at"]),
                    "peer_custom_status": peer["custom_status"],
                    "peer_bio": peer["bio"],
                }
            finally:
                conn.close()

        return self.send_json({"success": True, "dm": dm_obj})

    def _handle_friend_request(self, user, data):
        target_id = data.get("user_id")
        target_name = (data.get("username") or "").strip().lstrip("@")
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                if target_id:
                    c.execute("SELECT * FROM users WHERE id = ?", (int(target_id),))
                else:
                    c.execute("SELECT * FROM users WHERE username = ? COLLATE NOCASE OR display_name = ? COLLATE NOCASE", (target_name, target_name))
                other = c.fetchone()
                if not other:
                    return self.send_text_error(404, "User not found on this LAN")
                if other["id"] == user["id"]:
                    return self.send_text_error(400, "You cannot add yourself")
                c.execute("SELECT status FROM friends WHERE user_id = ? AND friend_id = ?", (user["id"], other["id"]))
                ex = c.fetchone()
                if ex and ex["status"] == "accepted":
                    return self.send_text_error(400, "Already friends")
                now = time.time()
                c.execute("INSERT OR REPLACE INTO friends (user_id, friend_id, status, created_at) VALUES (?, ?, 'pending_out', ?)", (user["id"], other["id"], now))
                c.execute("INSERT OR REPLACE INTO friends (user_id, friend_id, status, created_at) VALUES (?, ?, 'pending_in', ?)", (other["id"], user["id"], now))
                conn.commit()
                other_id = other["id"]
            finally:
                conn.close()

        broadcast_event("friends_update", {"from_user_id": user["id"]}, [user["id"], other_id])
        return self.send_json({"success": True})

    def _handle_friend_accept(self, user, data):
        try:
            other_id = int(data.get("user_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "Invalid user_id")
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                now = time.time()
                conn.execute("INSERT OR REPLACE INTO friends (user_id, friend_id, status, created_at) VALUES (?, ?, 'accepted', ?)", (user["id"], other_id, now))
                conn.execute("INSERT OR REPLACE INTO friends (user_id, friend_id, status, created_at) VALUES (?, ?, 'accepted', ?)", (other_id, user["id"], now))
                conn.commit()
            finally:
                conn.close()
        broadcast_event("friends_update", {"user_id": user["id"]}, [user["id"], other_id])
        return self.send_json({"success": True})

    def _handle_create_message(self, user, data):
        try:
            channel_id = int(data.get("channel_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "Valid channel_id required")

        content = (data.get("content") or "").strip()[:4000]
        reply_to_id = data.get("reply_to_id")
        attachment_file_id = data.get("attachment_file_id")
        sticker_id = data.get("sticker_id")
        gif_url = (data.get("gif_url") or "").strip()[:260]
        if gif_url and not gif_url.startswith("/uploads/gifs/"):
            gif_url = ""
        poll_data = data.get("poll")

        if not content and not poll_data and not attachment_file_id and not sticker_id and not gif_url:
            return self.send_text_error(400, "Message content, poll, sticker, GIF, or attachment required")

        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                if not user_can_access_channel(conn, user["id"], channel_id):
                    return self.send_text_error(403, "Forbidden")
                c = conn.cursor()
                if attachment_file_id:
                    c.execute("SELECT channel_id FROM files WHERE id = ? AND deleted_at IS NULL", (int(attachment_file_id),))
                    frow = c.fetchone()
                    if not frow or frow["channel_id"] != channel_id:
                        return self.send_text_error(403, "Attachment does not belong to this conversation")
                if sticker_id:
                    try:
                        sticker_id = int(sticker_id)
                        c.execute("SELECT server_id FROM server_stickers WHERE id = ?", (sticker_id,))
                        strow = c.fetchone()
                        if not strow or not get_user_server_role(conn, strow["server_id"], user["id"]):
                            return self.send_text_error(403, "Sticker not accessible")
                    except (TypeError, ValueError):
                        sticker_id = None
                enc = encrypt_message(f"ch:{channel_id}", content)
                c.execute("""
                    INSERT INTO messages (channel_id, user_id, content, reply_to_id, attachment_file_id, sticker_id, gif_url, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, (channel_id, user["id"], enc, reply_to_id, attachment_file_id, sticker_id, gif_url, time.time()))
                msg_id = c.lastrowid

                if poll_data and poll_data.get("question") and poll_data.get("options"):
                    opts = [str(o).strip()[:100] for o in poll_data["options"][:6] if str(o).strip()]
                    if len(opts) >= 2:
                        votes = {str(i): [] for i in range(len(opts))}
                        c.execute("INSERT INTO polls (message_id, question, options, votes, closed) VALUES (?, ?, ?, ?, 0)", (msg_id, str(poll_data["question"])[:180], json.dumps(opts), json.dumps(votes)))

                conn.commit()
                c.execute("""
                    SELECT m.*, u.display_name, u.username, u.discriminator, u.avatar_color, u.banner_color,
                           u.avatar_url, u.avatar_decoration, u.pronouns, u.custom_status_emoji, u.badges,
                           u.bio, u.status as user_status
                    FROM messages m
                    JOIN users u ON m.user_id = u.id
                    WHERE m.id = ?
                """, (msg_id,))
                msg = hydrate_messages(conn, [c.fetchone()], channel_id)[0]
                _, targets = get_channel_participants(conn, channel_id)
            finally:
                conn.close()

        broadcast_event("message_create", {"message": msg}, targets)
        return self.send_json({"success": True, "message": msg})

    def _handle_typing(self, user, data):
        try:
            channel_id = int(data.get("channel_id"))
        except (TypeError, ValueError):
            return self.send_json({"ok": True})
        conn = get_db()
        try:
            if not user_can_access_channel(conn, user["id"], channel_id):
                return self.send_text_error(403, "Forbidden")
            _, targets = get_channel_participants(conn, channel_id)
        finally:
            conn.close()
        targets = [uid for uid in targets if uid != user["id"]]
        broadcast_event("typing_start", {"channel_id": channel_id, "user_id": user["id"], "display_name": user["display_name"]}, targets)
        return self.send_json({"ok": True})

    # -----------------------------------------------------------------------
    # Ultra-Low-Power WebRTC P2P Call Signaling & Server Permission Gating
    # -----------------------------------------------------------------------
    def _handle_rtc_join(self, user, data):
        try:
            channel_id = int(data.get("channel_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "Valid channel_id required")
        video_on = bool(data.get("video", False))
        muted = bool(data.get("muted", False))

        conn = get_db()
        try:
            ch, targets = get_channel_participants(conn, channel_id)
            if not ch or user["id"] not in targets:
                return self.send_text_error(403, "Forbidden")
            allowed, srv_id, reason = user_can_call_in_channel(conn, user["id"], channel_id)
            if not allowed:
                return self.send_json({"error": reason, "code": "CALL_PERMISSION_REQUIRED", "server_id": srv_id}, status=403)
        finally:
            conn.close()

        peer_info = {
            "id": user["id"],
            "display_name": user["display_name"],
            "username": user["username"],
            "avatar_color": user["avatar_color"],
            "muted": muted,
            "video": video_on,
        }
        with RTC_LOCK:
            room = RTC_ROOMS.setdefault(channel_id, {})
            existing_peers = [p for uid, p in room.items() if uid != user["id"]]
            room[user["id"]] = peer_info

        broadcast_event("rtc_peer_joined", {"channel_id": channel_id, "peer": peer_info}, targets)
        return self.send_json({"success": True, "peers": existing_peers})

    def _handle_rtc_permission_request(self, user, data):
        try:
            channel_id = int(data.get("channel_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "Valid channel_id required")
        call_type = "video" if data.get("video") else "voice"
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                ch, targets = get_channel_participants(conn, channel_id)
                if not ch or user["id"] not in targets or not ch["server_id"]:
                    return self.send_text_error(403, "Forbidden")
                srv_id = ch["server_id"]
                c = conn.cursor()
                c.execute("SELECT name FROM servers WHERE id = ?", (srv_id,))
                srow = c.fetchone()
                srv_name = srow["name"] if srow else "Server"
                c.execute("""
                    INSERT OR REPLACE INTO rtc_permission_requests (server_id, user_id, channel_id, call_type, status, created_at)
                    VALUES (?, ?, ?, ?, 'pending', ?)
                """, (srv_id, user["id"], channel_id, call_type, time.time()))
                conn.commit()
                staff_ids = get_server_staff_ids(conn, srv_id)
            finally:
                conn.close()

        broadcast_event("rtc_permission_requested", {
            "server_id": srv_id,
            "server_name": srv_name,
            "channel_id": channel_id,
            "call_type": call_type,
            "user": user,
        }, staff_ids)
        return self.send_json({"success": True, "message": f"Voice/video permission request sent to {srv_name} Admins & Mods"})

    def _handle_rtc_permission_respond(self, user, data):
        try:
            srv_id = int(data.get("server_id"))
            target_uid = int(data.get("user_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "server_id and user_id required")
        approve = bool(data.get("approve", False))
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can approve voice/video call permissions")
                c = conn.cursor()
                c.execute("SELECT name FROM servers WHERE id = ?", (srv_id,))
                srow = c.fetchone()
                srv_name = srow["name"] if srow else "Server"
                c.execute("DELETE FROM rtc_permission_requests WHERE server_id = ? AND user_id = ?", (srv_id, target_uid))
                if approve:
                    c.execute("UPDATE server_members SET can_call = 1 WHERE server_id = ? AND user_id = ?", (srv_id, target_uid))
                conn.commit()
                staff_ids = get_server_staff_ids(conn, srv_id)
            finally:
                conn.close()

        broadcast_event("rtc_permission_updated", {
            "server_id": srv_id,
            "server_name": srv_name,
            "user_id": target_uid,
            "can_call": 1 if approve else 0,
            "denied": not approve,
        }, staff_ids + [target_uid])
        return self.send_json({"success": True, "approved": approve})

    def _handle_rtc_leave(self, user, data):
        try:
            channel_id = int(data.get("channel_id"))
        except (TypeError, ValueError):
            return self.send_json({"success": True})

        with RTC_LOCK:
            room = RTC_ROOMS.get(channel_id)
            if room and user["id"] in room:
                del room[user["id"]]
                if not room:
                    del RTC_ROOMS[channel_id]

        conn = get_db()
        try:
            _, targets = get_channel_participants(conn, channel_id)
        finally:
            conn.close()
        if targets:
            broadcast_event("rtc_peer_left", {"channel_id": channel_id, "user_id": user["id"]}, targets)
        return self.send_json({"success": True})

    def _handle_rtc_state(self, user, data):
        try:
            channel_id = int(data.get("channel_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "Valid channel_id required")
        muted = bool(data.get("muted", False))
        video_on = bool(data.get("video", False))

        with RTC_LOCK:
            room = RTC_ROOMS.get(channel_id)
            if room and user["id"] in room:
                room[user["id"]]["muted"] = muted
                room[user["id"]]["video"] = video_on

        conn = get_db()
        try:
            _, targets = get_channel_participants(conn, channel_id)
        finally:
            conn.close()
        if targets:
            broadcast_event("rtc_peer_state", {"channel_id": channel_id, "user_id": user["id"], "muted": muted, "video": video_on}, targets)
        return self.send_json({"success": True})

    def _handle_rtc_signal(self, user, data):
        try:
            channel_id = int(data.get("channel_id"))
            target_uid = int(data.get("target_user_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "channel_id and target_user_id required")
        sig_type = data.get("signal_type")
        if sig_type not in ("offer", "answer", "ice", "ring", "decline"):
            return self.send_text_error(400, "Invalid signal_type")

        conn = get_db()
        try:
            ch, targets = get_channel_participants(conn, channel_id)
            if not ch or user["id"] not in targets or target_uid not in targets:
                return self.send_text_error(403, "Forbidden signaling target")
        finally:
            conn.close()

        broadcast_event("rtc_signal", {
            "channel_id": channel_id,
            "from_user_id": user["id"],
            "from_display_name": user["display_name"],
            "from_avatar_color": user["avatar_color"],
            "signal_type": sig_type,
            "payload": data.get("payload"),
        }, [target_uid])
        return self.send_json({"success": True})

    def _handle_toggle_reaction(self, user, msg_id: int, data):
        emoji = (data.get("emoji") or "").strip()[:16]
        if not emoji:
            return self.send_text_error(400, "Emoji required")
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("SELECT channel_id FROM messages WHERE id = ?", (msg_id,))
                mrow = c.fetchone()
                if not mrow or not user_can_access_channel(conn, user["id"], mrow["channel_id"]):
                    return self.send_text_error(403, "Forbidden")
                c.execute("SELECT id FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?", (msg_id, user["id"], emoji))
                if c.fetchone():
                    c.execute("DELETE FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?", (msg_id, user["id"], emoji))
                else:
                    c.execute("INSERT INTO reactions (message_id, user_id, emoji) VALUES (?, ?, ?)", (msg_id, user["id"], emoji))
                conn.commit()
                c.execute("SELECT user_id, emoji FROM reactions WHERE message_id = ?", (msg_id,))
                reactions = [{"user_id": r["user_id"], "emoji": r["emoji"]} for r in c.fetchall()]
                _, targets = get_channel_participants(conn, mrow["channel_id"])
            finally:
                conn.close()

        broadcast_event("message_reaction", {"message_id": msg_id, "channel_id": mrow["channel_id"], "reactions": reactions}, targets)
        return self.send_json({"success": True, "reactions": reactions})

    def _handle_toggle_pin(self, user, msg_id: int):
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("SELECT channel_id, pinned FROM messages WHERE id = ?", (msg_id,))
                mrow = c.fetchone()
                if not mrow or not user_can_access_channel(conn, user["id"], mrow["channel_id"]):
                    return self.send_text_error(403, "Forbidden")
                new_pin = 0 if mrow["pinned"] else 1
                c.execute("UPDATE messages SET pinned = ? WHERE id = ?", (new_pin, msg_id))
                conn.commit()
                _, targets = get_channel_participants(conn, mrow["channel_id"])
            finally:
                conn.close()

        broadcast_event("message_pin", {"message_id": msg_id, "channel_id": mrow["channel_id"], "pinned": new_pin}, targets)
        return self.send_json({"success": True, "pinned": new_pin})

    def _handle_poll_vote(self, user, poll_id: int, data):
        opt_idx = str(data.get("option_index"))
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("SELECT p.*, m.channel_id FROM polls p JOIN messages m ON p.message_id = m.id WHERE p.id = ?", (poll_id,))
                prow = c.fetchone()
                if not prow or prow["closed"]:
                    return self.send_text_error(400, "Poll unavailable")
                if not user_can_access_channel(conn, user["id"], prow["channel_id"]):
                    return self.send_text_error(403, "Forbidden")
                votes = json.loads(prow["votes"])
                uid = user["id"]
                already_selected = opt_idx in votes and uid in votes[opt_idx]
                for k in votes:
                    if uid in votes[k]:
                        votes[k].remove(uid)
                if not already_selected and opt_idx in votes:
                    votes[opt_idx].append(uid)
                c.execute("UPDATE polls SET votes = ? WHERE id = ?", (json.dumps(votes), poll_id))
                conn.commit()
                poll_obj = {
                    "id": prow["id"],
                    "message_id": prow["message_id"],
                    "channel_id": prow["channel_id"],
                    "question": prow["question"],
                    "options": json.loads(prow["options"]),
                    "votes": votes,
                    "closed": prow["closed"],
                }
                _, targets = get_channel_participants(conn, prow["channel_id"])
            finally:
                conn.close()

        broadcast_event("poll_update", {"poll": poll_obj}, targets)
        return self.send_json({"success": True, "poll": poll_obj})

    def _handle_file_upload(self, user):
        """Unlimited-size streaming upload with ultra-low-CPU SHAKE-256 seekable encryption."""
        content_type = self.headers.get("Content-Type", "")
        is_json = "application/json" in content_type

        if is_json:
            data = self.parse_json_body()
            filename = sanitize_filename(data.get("filename", "upload.bin"))
            b64 = data.get("filedata", "")
            channel_id = data.get("channel_id")
            try:
                channel_id = int(channel_id)
                raw_bytes = base64.b64decode(b64)
            except Exception:
                return self.send_text_error(400, "Valid channel_id and file payload required")
            total_size = len(raw_bytes)
        else:
            try:
                total_size = int(self.headers.get("Content-Length", 0))
            except ValueError:
                return self.send_text_error(400, "Invalid Content-Length")
            if total_size <= 0:
                return self.send_text_error(400, "File cannot be empty")
            filename = sanitize_filename(unquote(self.headers.get("X-File-Name", "upload.bin")))
            ch_hdr = self.headers.get("X-Channel-Id", "")
            if not ch_hdr.isdigit():
                return self.send_text_error(400, "Files must be attached to a specific DM or server channel")
            channel_id = int(ch_hdr)
            raw_bytes = None

        conn = get_db()
        try:
            if not user_can_access_channel(conn, user["id"], channel_id):
                return self.send_text_error(403, "Forbidden channel attachment")
        finally:
            conn.close()

        # Files inside .channel_attachments/ do NOT start with a dot
        stored_name = f"{int(time.time())}_{secrets.token_hex(6)}_{filename}.lcf"
        attach_root = os.path.realpath(ATTACH_DIR)
        resolved = os.path.realpath(os.path.join(ATTACH_DIR, stored_name))
        if not resolved.startswith(attach_root + os.sep):
            return self.send_text_error(400, "Invalid storage path")

        context_id = f"ch:{channel_id}"
        file_key = _derive_file_key(context_id)
        nonce = secrets.token_bytes(16)
        bytes_written = 0

        try:
            with open(resolved, "wb") as out_f:
                out_f.write(FILE_CRYPT_MAGIC)
                out_f.write(nonce)
                if is_json:
                    offset = 0
                    while offset < len(raw_bytes):
                        chunk = raw_bytes[offset : offset + FILE_CRYPT_BLOCK_SIZE]
                        out_f.write(transform_file_stream_range(file_key, nonce, chunk, offset))
                        offset += len(chunk)
                    bytes_written = len(raw_bytes)
                else:
                    remaining = total_size
                    offset = 0
                    while remaining > 0:
                        to_read = min(FILE_CRYPT_BLOCK_SIZE * 4, remaining)
                        chunk = self.rfile.read(to_read)
                        if not chunk:
                            break
                        out_f.write(transform_file_stream_range(file_key, nonce, chunk, offset))
                        offset += len(chunk)
                        remaining -= len(chunk)
                    bytes_written = offset
        except Exception:
            try:
                if os.path.exists(resolved):
                    os.remove(resolved)
            except OSError:
                pass
            return self.send_text_error(500, "Interrupted while streaming encrypted file")

        mtype, _ = mimetypes.guess_type(filename)
        filetype = mtype or "application/octet-stream"

        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("""
                    INSERT INTO files (uploader_id, context_id, channel_id, filename, filepath, filesize, filetype, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, (user["id"], context_id, channel_id, filename, stored_name, bytes_written, filetype, time.time()))
                fid = c.lastrowid
                conn.commit()
                file_rec = {
                    "id": fid,
                    "uploader_id": user["id"],
                    "display_name": user["display_name"],
                    "username": user["username"],
                    "channel_id": channel_id,
                    "filename": filename,
                    "filesize": bytes_written,
                    "filetype": filetype,
                    "encrypted": True,
                    "created_at": time.time(),
                    "url": f"/api/files/{fid}",
                    "download_url": f"/api/files/{fid}?download=1",
                }
            finally:
                conn.close()

        return self.send_json({"success": True, "file": file_rec})

    # -----------------------------------------------------------------------
    # Phase 1 Cosmetic, Profile, Server Branding, Emoji, Sticker, GIF & Soundboard Handlers
    # -----------------------------------------------------------------------
    def _read_media_upload(self, allowed_exts: set, max_bytes: int):
        """Reads a raw binary or JSON base64 media upload, validates size and binary magic header."""
        ctype = self.headers.get("Content-Type", "")
        meta = {}
        if "application/json" in ctype:
            data = self.parse_json_body()
            meta = data
            orig_name = sanitize_filename(data.get("filename") or "upload.bin")
            b64 = data.get("filedata") or ""
            if "," in b64 and b64.startswith("data:"):
                b64 = b64.split(",", 1)[1]
            try:
                raw = base64.b64decode(b64)
            except Exception:
                return None, None, None, False, meta, "Invalid base64 upload data"
        else:
            try:
                total = int(self.headers.get("Content-Length", 0))
            except ValueError:
                return None, None, None, False, meta, "Invalid Content-Length"
            if total <= 0:
                return None, None, None, False, meta, "Upload file cannot be empty"
            if total > max_bytes:
                return None, None, None, False, meta, f"File exceeds {max_bytes // (1024 * 1024)} MB limit"
            orig_name = sanitize_filename(unquote(self.headers.get("X-File-Name", "upload.bin")))
            meta = {
                "filename": orig_name,
                "name": unquote(self.headers.get("X-Name", "")),
                "title": unquote(self.headers.get("X-Title", "")),
                "tags": unquote(self.headers.get("X-Tags", "")),
                "description": unquote(self.headers.get("X-Description", "")),
                "emoji": unquote(self.headers.get("X-Emoji", "")),
            }
            raw = self.rfile.read(total)

        if not raw:
            return None, None, None, False, meta, "Upload file cannot be empty"
        if len(raw) > max_bytes:
            return None, None, None, False, meta, f"File exceeds {max_bytes // (1024 * 1024)} MB limit"

        ext_hint = os.path.splitext(orig_name)[1].lower()
        det_ext, det_mime, animated = detect_media_format(raw, ext_hint)
        if not det_ext or det_ext not in allowed_exts:
            return None, None, None, False, meta, f"Unsupported or unsafe file format (allowed: {', '.join(sorted(allowed_exts))})"
        return raw, det_ext, det_mime, animated, meta, None

    def _save_to_upload_subdir(self, category: str, raw: bytes, ext: str):
        """Saves file into Main/.uploads/.<category>/ with NO leading dot on the file inside the dot folder."""
        _ensure_upload_dirs()
        sub = UPLOAD_SUBDIRS[category]
        sub_real = os.path.realpath(sub)
        fname = f"{int(time.time())}_{secrets.token_hex(8)}{ext}"
        dest = os.path.realpath(os.path.join(sub, fname))
        if not dest.startswith(sub_real + os.sep):
            raise ValueError("Invalid upload destination")
        with open(dest, "wb") as f:
            f.write(raw)
        return fname, f"/uploads/{category}/{fname}"

    def _serve_uploaded_media(self, user, path: str, query):
        parts = path.strip("/").split("/")
        if len(parts) != 3 or parts[0] != "uploads":
            return self.send_text_error(404, "Media not found")
        category, fname = parts[1], parts[2]
        sub = UPLOAD_SUBDIRS.get(category)
        if not sub or not fname or "/" in fname or "\\" in fname or fname in (".", ".."):
            return self.send_text_error(404, "Media not found")
        sub_real = os.path.realpath(sub)
        resolved = os.path.realpath(os.path.join(sub, fname))
        if not resolved.startswith(sub_real + os.sep) or not os.path.isfile(resolved):
            return self.send_text_error(404, "Media not found")
        force_dl = query.get("download", ["0"])[0] == "1"
        return self.serve_media(resolved, fname, force_download=force_dl, context_id="")

    def _handle_upload_profile_media(self, user, kind: str):
        raw, ext, _, _, _, err = self._read_media_upload(VALID_IMAGE_EXTS, 15 * 1024 * 1024)
        if err:
            return self.send_text_error(400, err)
        category = "avatars" if kind == "avatar" else "banners"
        col = "avatar_url" if kind == "avatar" else "banner_url"
        _, url = self._save_to_upload_subdir(category, raw, ext)
        old_url = user.get(col) or ""
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                conn.execute(f"UPDATE users SET {col} = ? WHERE id = ?", (url, user["id"]))
                conn.commit()
                c = conn.cursor()
                c.execute("SELECT * FROM users WHERE id = ?", (user["id"],))
                updated_user = public_user_dict(c.fetchone())
            finally:
                conn.close()
        if old_url:
            _safe_remove_upload_url(old_url)
        broadcast_event("presence_update", {
            "user_id": user["id"],
            col: url,
            "display_name": updated_user["display_name"],
            "status": updated_user["status"],
        })
        return self.send_json({"success": True, col: url, "url": url, "user": updated_user})

    def _handle_get_user_profile(self, user, target_uid: int, srv_id):
        conn = get_db()
        try:
            c = conn.cursor()
            c.execute("SELECT * FROM users WHERE id = ?", (target_uid,))
            urow = c.fetchone()
            if not urow:
                return self.send_text_error(404, "User not found")
            prof = public_user_dict(urow)

            c.execute("SELECT note FROM user_notes WHERE author_id = ? AND target_user_id = ?", (user["id"], target_uid))
            nrow = c.fetchone()
            prof["note"] = nrow["note"] if nrow else ""

            c.execute("""
                SELECT s.id, s.name, s.icon, s.icon_url, s.banner_color
                FROM servers s
                JOIN server_members m1 ON m1.server_id = s.id AND m1.user_id = ?
                JOIN server_members m2 ON m2.server_id = s.id AND m2.user_id = ?
                ORDER BY s.name COLLATE NOCASE ASC
            """, (user["id"], target_uid))
            prof["mutual_servers"] = [dict(r) for r in c.fetchall()]

            prof["server_profile"] = None
            if srv_id and get_user_server_role(conn, srv_id, user["id"]):
                c.execute("SELECT owner_id FROM servers WHERE id = ?", (srv_id,))
                srow = c.fetchone()
                owner_id = srow["owner_id"] if srow else None
                c.execute("SELECT role, nickname, server_avatar_url, joined_at FROM server_members WHERE server_id = ? AND user_id = ?", (srv_id, target_uid))
                sm = c.fetchone()
                if sm:
                    eff_role = "admin" if target_uid == owner_id else (sm["role"] or "member")
                    rstyles = get_server_role_styles_map(conn, srv_id)
                    prof["server_profile"] = {
                        "server_id": srv_id,
                        "role": eff_role,
                        "is_owner": target_uid == owner_id,
                        "nickname": sm["nickname"] or "",
                        "server_avatar_url": sm["server_avatar_url"] or "",
                        "joined_at": sm["joined_at"],
                        "role_style": rstyles.get(eff_role, DEFAULT_ROLE_STYLES["member"]),
                    }
            return self.send_json({"profile": prof})
        finally:
            conn.close()

    def _handle_update_user_note(self, user, target_uid: int, data):
        note = (data.get("note") or "").strip()[:300]
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("SELECT 1 FROM users WHERE id = ?", (target_uid,))
                if not c.fetchone():
                    return self.send_text_error(404, "User not found")
                if note:
                    c.execute("""
                        INSERT INTO user_notes (author_id, target_user_id, note, updated_at)
                        VALUES (?, ?, ?, ?)
                        ON CONFLICT(author_id, target_user_id) DO UPDATE SET note = excluded.note, updated_at = excluded.updated_at
                    """, (user["id"], target_uid, note, time.time()))
                else:
                    c.execute("DELETE FROM user_notes WHERE author_id = ? AND target_user_id = ?", (user["id"], target_uid))
                conn.commit()
            finally:
                conn.close()
        return self.send_json({"success": True, "target_user_id": target_uid, "note": note})

    def _handle_update_server_my_profile(self, user, srv_id: int, data):
        nickname = (data.get("nickname") or "").strip()[:32]
        clear_avatar = bool(data.get("clear_avatar", False))
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                if not get_user_server_role(conn, srv_id, user["id"]):
                    return self.send_text_error(403, "You are not a member of this server")
                c = conn.cursor()
                c.execute("SELECT server_avatar_url FROM server_members WHERE server_id = ? AND user_id = ?", (srv_id, user["id"]))
                row = c.fetchone()
                old_url = (row["server_avatar_url"] or "") if row else ""
                new_url = "" if clear_avatar else old_url
                if clear_avatar and old_url:
                    _safe_remove_upload_url(old_url)
                c.execute("UPDATE server_members SET nickname = ?, server_avatar_url = ? WHERE server_id = ? AND user_id = ?", (nickname, new_url, srv_id, user["id"]))
                conn.commit()
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()
        broadcast_event("member_profile_updated", {
            "server_id": srv_id,
            "user_id": user["id"],
            "nickname": nickname,
            "server_avatar_url": new_url,
        }, targets)
        return self.send_json({"success": True, "nickname": nickname, "server_avatar_url": new_url})

    def _handle_upload_server_my_avatar(self, user, srv_id: int):
        raw, ext, _, _, _, err = self._read_media_upload(VALID_IMAGE_EXTS, 15 * 1024 * 1024)
        if err:
            return self.send_text_error(400, err)
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                if not get_user_server_role(conn, srv_id, user["id"]):
                    return self.send_text_error(403, "You are not a member of this server")
                c = conn.cursor()
                c.execute("SELECT nickname, server_avatar_url FROM server_members WHERE server_id = ? AND user_id = ?", (srv_id, user["id"]))
                row = c.fetchone()
                old_url = (row["server_avatar_url"] or "") if row else ""
                nickname = (row["nickname"] or "") if row else ""
                _, url = self._save_to_upload_subdir("avatars", raw, ext)
                c.execute("UPDATE server_members SET server_avatar_url = ? WHERE server_id = ? AND user_id = ?", (url, srv_id, user["id"]))
                conn.commit()
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()
        if old_url:
            _safe_remove_upload_url(old_url)
        broadcast_event("member_profile_updated", {
            "server_id": srv_id,
            "user_id": user["id"],
            "nickname": nickname,
            "server_avatar_url": url,
        }, targets)
        return self.send_json({"success": True, "server_avatar_url": url, "url": url})

    def _handle_upload_server_branding(self, user, srv_id: int, kind: str):
        raw, ext, _, _, _, err = self._read_media_upload(VALID_IMAGE_EXTS, 15 * 1024 * 1024)
        if err:
            return self.send_text_error(400, err)
        col = "icon_url" if kind == "icon" else "banner_url"
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can update server branding")
                c = conn.cursor()
                c.execute("SELECT icon_url, banner_url FROM servers WHERE id = ?", (srv_id,))
                srow = c.fetchone()
                if not srow:
                    return self.send_text_error(404, "Server not found")
                old_url = srow[col] or ""
                _, url = self._save_to_upload_subdir("servers", raw, ext)
                c.execute(f"UPDATE servers SET {col} = ? WHERE id = ?", (url, srv_id))
                conn.commit()
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()
        if old_url:
            _safe_remove_upload_url(old_url)
        broadcast_event("server_updated", {"server_id": srv_id, col: url}, targets)
        broadcast_event("servers_directory_update", {"server_id": srv_id})
        return self.send_json({"success": True, col: url, "url": url})

    def _handle_update_server_role_styles(self, user, srv_id: int, data):
        styles_in = data.get("role_styles") if isinstance(data.get("role_styles"), dict) else data
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can customize role aesthetics")
                c = conn.cursor()
                for rk in ("admin", "mod", "member"):
                    if rk not in styles_in or not isinstance(styles_in[rk], dict):
                        continue
                    cfg = styles_in[rk]
                    label = (cfg.get("label") or DEFAULT_ROLE_STYLES[rk]["label"]).strip()[:24]
                    color = (cfg.get("color") or DEFAULT_ROLE_STYLES[rk]["color"]).strip()
                    if not re.match(r"^#[0-9a-fA-F]{6}$", color):
                        color = DEFAULT_ROLE_STYLES[rk]["color"]
                    icon = (cfg.get("icon") or "").strip()[:16]
                    name_style = cfg.get("name_style") if cfg.get("name_style") in VALID_NAME_STYLES else "solid"
                    c.execute("""
                        INSERT INTO server_role_styles (server_id, role_key, label, color, icon, name_style)
                        VALUES (?, ?, ?, ?, ?, ?)
                        ON CONFLICT(server_id, role_key) DO UPDATE SET
                            label = excluded.label, color = excluded.color,
                            icon = excluded.icon, name_style = excluded.name_style
                    """, (srv_id, rk, label, color, icon, name_style))
                conn.commit()
                updated = get_server_role_styles_map(conn, srv_id)
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()
        broadcast_event("server_roles_updated", {"server_id": srv_id, "role_styles": updated}, targets)
        return self.send_json({"success": True, "role_styles": updated})

    # --- Custom Server Emojis ---
    def _handle_list_server_emojis(self, user, srv_id: int):
        conn = get_db()
        try:
            if not get_user_server_role(conn, srv_id, user["id"]):
                return self.send_text_error(403, "Forbidden")
            c = conn.cursor()
            c.execute("SELECT * FROM server_emojis WHERE server_id = ? ORDER BY name ASC", (srv_id,))
            emojis = [{
                "id": r["id"], "server_id": r["server_id"], "name": r["name"],
                "url": f"/uploads/emojis/{r['filepath']}", "animated": bool(r["animated"]),
                "uploader_id": r["uploader_id"], "created_at": r["created_at"],
            } for r in c.fetchall()]
            return self.send_json({"emojis": emojis})
        finally:
            conn.close()

    def _handle_upload_server_emoji(self, user, srv_id: int):
        raw, ext, _, animated, meta, err = self._read_media_upload(VALID_IMAGE_EXTS, 4 * 1024 * 1024)
        if err:
            return self.send_text_error(400, err)
        raw_name = meta.get("name") or os.path.splitext(meta.get("filename") or "")[0]
        shortcode = sanitize_shortcode(raw_name)
        if len(shortcode) < 2:
            return self.send_text_error(400, "Emoji shortcode must be at least 2 letters/numbers")
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can upload custom server emojis")
                fname, url = self._save_to_upload_subdir("emojis", raw, ext)
                c = conn.cursor()
                try:
                    c.execute("""
                        INSERT INTO server_emojis (server_id, name, filepath, animated, uploader_id, created_at)
                        VALUES (?, ?, ?, ?, ?, ?)
                    """, (srv_id, shortcode, fname, 1 if animated else 0, user["id"], time.time()))
                    eid = c.lastrowid
                    conn.commit()
                except sqlite3.IntegrityError:
                    _safe_remove_upload_url(url)
                    return self.send_text_error(400, f"Emoji :{shortcode}: already exists in this server")
                emoji_obj = {
                    "id": eid, "server_id": srv_id, "name": shortcode,
                    "url": url, "animated": bool(animated), "uploader_id": user["id"],
                }
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()
        broadcast_event("server_emojis_updated", {"server_id": srv_id, "action": "add", "emoji": emoji_obj}, targets)
        return self.send_json({"success": True, "emoji": emoji_obj})

    def _handle_delete_file(self, user, file_id: int):
        """Soft-deletes a channel/DM file and schedules permanent disk removal after 10 seconds."""
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("SELECT * FROM files WHERE id = ? AND deleted_at IS NULL", (file_id,))
                frow = c.fetchone()
                if not frow:
                    return self.send_text_error(404, "File not found")
                ch_id = frow["channel_id"]
                if not ch_id or not user_can_access_channel(conn, user["id"], ch_id):
                    return self.send_text_error(403, "Forbidden")
                c.execute("SELECT server_id FROM channels WHERE id = ?", (ch_id,))
                crow = c.fetchone()
                srv_id = crow["server_id"] if crow else None
                if frow["uploader_id"] != user["id"]:
                    role = get_user_server_role(conn, srv_id, user["id"]) if srv_id else None
                    if role not in ("admin", "mod"):
                        return self.send_text_error(403, "Only the uploader or a server admin/mod can delete this file")
                _, targets = get_channel_participants(conn, ch_id)
                c.execute("UPDATE files SET deleted_at = ? WHERE id = ?", (time.time() + FILE_DELETE_UNDO_SECONDS, file_id))
                conn.commit()
                file_snapshot = {
                    "kind": "file",
                    "file_id": file_id,
                    "channel_id": ch_id,
                    "server_id": srv_id,
                    "uploader_id": frow["uploader_id"],
                    "filepath": frow["filepath"],
                    "filename": frow["filename"],
                    "deleted_by": user["id"],
                    "targets": targets,
                }
            finally:
                conn.close()

        undo_token = _schedule_pending_deletion(file_snapshot)
        broadcast_event("file_deleted", {
            "file_id": file_id,
            "channel_id": file_snapshot["channel_id"],
            "pending": True,
            "undo_seconds": FILE_DELETE_UNDO_SECONDS,
        }, file_snapshot["targets"])
        return self.send_json({
            "success": True,
            "file_id": file_id,
            "filename": file_snapshot["filename"],
            "undo_token": undo_token,
            "undo_seconds": FILE_DELETE_UNDO_SECONDS,
        })

    def _handle_undo_file_delete(self, user, data, file_id=None):
        """Cancels a pending 10-second deletion before disk removal and restores DB visibility."""
        raw_token = (data.get("undo_token") or "").strip()
        entry = None
        matched_key = None

        with PENDING_DELETE_LOCK:
            if raw_token and raw_token in PENDING_DELETIONS:
                candidate = PENDING_DELETIONS[raw_token]
                if file_id is None or (candidate.get("kind") == "file" and candidate.get("file_id") == file_id):
                    matched_key = raw_token
                    entry = candidate
            elif file_id is not None:
                for tok, candidate in PENDING_DELETIONS.items():
                    if candidate.get("kind") == "file" and candidate.get("file_id") == file_id:
                        matched_key = tok
                        entry = candidate
                        break

            if not entry:
                return self.send_text_error(410, "Undo window expired — file has already been permanently deleted")

            # Authorize before removing from PENDING_DELETIONS
            authorized = entry.get("deleted_by") == user["id"]
            if not authorized:
                conn_auth = get_db()
                try:
                    if entry.get("kind") == "file":
                        ch_id = entry.get("channel_id")
                        if ch_id and user_can_access_channel(conn_auth, user["id"], ch_id):
                            if entry.get("uploader_id") == user["id"]:
                                authorized = True
                            elif entry.get("server_id") and get_user_server_role(conn_auth, entry["server_id"], user["id"]) in ("admin", "mod"):
                                authorized = True
                    else:
                        srv_id = entry.get("server_id")
                        if entry.get("uploader_id") == user["id"] and (not srv_id or get_user_server_role(conn_auth, srv_id, user["id"])):
                            authorized = True
                        elif srv_id and get_user_server_role(conn_auth, srv_id, user["id"]) in ("admin", "mod"):
                            authorized = True
                        elif entry.get("kind") == "gif":
                            c_auth = conn_auth.cursor()
                            c_auth.execute("SELECT 1 FROM servers WHERE owner_id = ? LIMIT 1", (user["id"],))
                            if c_auth.fetchone():
                                authorized = True
                finally:
                    conn_auth.close()
            if not authorized:
                return self.send_text_error(403, "Forbidden")

            # Atomically claim & cancel the timer so finalizer cannot unlink the file
            PENDING_DELETIONS.pop(matched_key, None)
            timer = entry.get("timer")
            if timer:
                timer.cancel()

        kind = entry.get("kind")
        if kind == "file":
            fid = entry["file_id"]
            ch_id = entry["channel_id"]
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    c = conn.cursor()
                    c.execute("UPDATE files SET deleted_at = NULL WHERE id = ?", (fid,))
                    if c.rowcount == 0:
                        return self.send_text_error(410, "File was already permanently deleted")
                    c.execute("""
                        SELECT f.id, f.uploader_id, f.channel_id, f.filename, f.filesize, f.filetype, f.created_at,
                               u.display_name, u.username
                        FROM files f
                        JOIN users u ON f.uploader_id = u.id
                        WHERE f.id = ?
                    """, (fid,))
                    frow = c.fetchone()
                    c.execute("SELECT id FROM messages WHERE attachment_file_id = ?", (fid,))
                    msg_ids = [r["id"] for r in c.fetchall()]
                    conn.commit()
                    file_obj = dict(frow)
                    file_obj["url"] = f"/api/files/{fid}"
                    file_obj["download_url"] = f"/api/files/{fid}?download=1"
                finally:
                    conn.close()
            broadcast_event("file_restored", {
                "file_id": fid,
                "channel_id": ch_id,
                "file": file_obj,
                "message_ids": msg_ids,
            }, entry.get("targets"))
            return self.send_json({"success": True, "kind": "file", "file": file_obj, "message_ids": msg_ids})

        if kind == "emoji":
            row = entry["row"]
            srv_id = entry["server_id"]
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    conn.execute("""
                        INSERT OR REPLACE INTO server_emojis (id, server_id, name, filepath, animated, uploader_id, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                    """, (row["id"], row["server_id"], row["name"], row["filepath"], row["animated"], row["uploader_id"], row["created_at"]))
                    conn.commit()
                finally:
                    conn.close()
            emoji_obj = {
                "id": row["id"], "server_id": row["server_id"], "name": row["name"],
                "url": f"/uploads/emojis/{row['filepath']}", "animated": bool(row["animated"]),
                "uploader_id": row["uploader_id"],
            }
            broadcast_event("server_emojis_updated", {"server_id": srv_id, "action": "add", "emoji": emoji_obj}, entry.get("targets"))
            return self.send_json({"success": True, "kind": "emoji", "emoji": emoji_obj})

        if kind == "sticker":
            row = entry["row"]
            srv_id = entry["server_id"]
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    conn.execute("""
                        INSERT OR REPLACE INTO server_stickers (id, server_id, name, description, filepath, animated, uploader_id, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """, (row["id"], row["server_id"], row["name"], row["description"], row["filepath"], row["animated"], row["uploader_id"], row["created_at"]))
                    conn.commit()
                finally:
                    conn.close()
            st_obj = {
                "id": row["id"], "server_id": row["server_id"], "name": row["name"],
                "description": row["description"] or "",
                "url": f"/uploads/stickers/{row['filepath']}", "animated": bool(row["animated"]),
                "uploader_id": row["uploader_id"],
            }
            broadcast_event("server_stickers_updated", {"server_id": srv_id, "action": "add", "sticker": st_obj}, entry.get("targets"))
            return self.send_json({"success": True, "kind": "sticker", "sticker": st_obj})

        if kind == "soundboard":
            row = entry["row"]
            srv_id = entry["server_id"]
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    conn.execute("""
                        INSERT OR REPLACE INTO server_soundboard (id, server_id, name, emoji, filepath, duration_ms, uploader_id, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """, (row["id"], row["server_id"], row["name"], row["emoji"], row["filepath"], row["duration_ms"], row["uploader_id"], row["created_at"]))
                    conn.commit()
                finally:
                    conn.close()
            clip_obj = {
                "id": row["id"], "server_id": row["server_id"], "name": row["name"],
                "emoji": row["emoji"] or "", "url": f"/uploads/soundboard/{row['filepath']}",
                "duration_ms": row["duration_ms"] or 0, "uploader_id": row["uploader_id"],
            }
            broadcast_event("server_soundboard_updated", {"server_id": srv_id, "action": "add", "clip": clip_obj}, entry.get("targets"))
            return self.send_json({"success": True, "kind": "soundboard", "clip": clip_obj})

        if kind == "gif":
            row = entry["row"]
            favs = entry.get("favorites") or []
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    conn.execute("""
                        INSERT OR REPLACE INTO gif_vault (id, title, tags, filepath, uploader_id, created_at)
                        VALUES (?, ?, ?, ?, ?, ?)
                    """, (row["id"], row["title"], row["tags"], row["filepath"], row["uploader_id"], row["created_at"]))
                    for fav in favs:
                        conn.execute(
                            "INSERT OR IGNORE INTO gif_favorites (user_id, gif_id, created_at) VALUES (?, ?, ?)",
                            (fav["user_id"], row["id"], fav["created_at"]),
                        )
                    conn.commit()
                finally:
                    conn.close()
            tags_raw = row["tags"] or ""
            gif_obj = {
                "id": row["id"], "title": row["title"] or "",
                "tags": [t.strip() for t in tags_raw.split(",") if t.strip()],
                "tags_raw": tags_raw, "url": f"/uploads/gifs/{row['filepath']}",
                "uploader_id": row["uploader_id"], "uploader_name": entry.get("uploader_name") or "LAN User",
                "favorited": any(f["user_id"] == user["id"] for f in favs),
                "created_at": row["created_at"],
            }
            broadcast_event("gif_vault_updated", {"action": "add", "gif": gif_obj})
            return self.send_json({"success": True, "kind": "gif", "gif": gif_obj})

        return self.send_text_error(400, "Unsupported undo entry")

    def _handle_delete_server_emoji(self, user, srv_id: int, emoji_id: int):
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can delete custom server emojis")
                c = conn.cursor()
                c.execute("SELECT * FROM server_emojis WHERE id = ? AND server_id = ?", (emoji_id, srv_id))
                row = c.fetchone()
                if not row:
                    return self.send_text_error(404, "Emoji not found")
                row_dict = dict(row)
                c.execute("DELETE FROM server_emojis WHERE id = ?", (emoji_id,))
                conn.commit()
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()
        undo_token = _schedule_pending_deletion({
            "kind": "emoji",
            "server_id": srv_id,
            "uploader_id": row_dict.get("uploader_id"),
            "deleted_by": user["id"],
            "row": row_dict,
            "upload_url": f"/uploads/emojis/{row_dict['filepath']}",
            "targets": targets,
        })
        broadcast_event("server_emojis_updated", {"server_id": srv_id, "action": "delete", "emoji_id": emoji_id}, targets)
        return self.send_json({"success": True, "undo_token": undo_token, "undo_seconds": FILE_DELETE_UNDO_SECONDS})

    # --- Custom Server Stickers ---
    def _handle_list_server_stickers(self, user, srv_id: int):
        conn = get_db()
        try:
            if not get_user_server_role(conn, srv_id, user["id"]):
                return self.send_text_error(403, "Forbidden")
            c = conn.cursor()
            c.execute("SELECT * FROM server_stickers WHERE server_id = ? ORDER BY created_at DESC", (srv_id,))
            stickers = [{
                "id": r["id"], "server_id": r["server_id"], "name": r["name"],
                "description": r["description"] or "",
                "url": f"/uploads/stickers/{r['filepath']}", "animated": bool(r["animated"]),
                "uploader_id": r["uploader_id"], "created_at": r["created_at"],
            } for r in c.fetchall()]
            return self.send_json({"stickers": stickers})
        finally:
            conn.close()

    def _handle_upload_server_sticker(self, user, srv_id: int):
        raw, ext, _, animated, meta, err = self._read_media_upload(VALID_IMAGE_EXTS, 6 * 1024 * 1024)
        if err:
            return self.send_text_error(400, err)
        name = (meta.get("name") or os.path.splitext(meta.get("filename") or "")[0] or "Sticker").strip()[:36]
        desc = (meta.get("description") or "").strip()[:100]
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can upload stickers")
                fname, url = self._save_to_upload_subdir("stickers", raw, ext)
                c = conn.cursor()
                c.execute("""
                    INSERT INTO server_stickers (server_id, name, description, filepath, animated, uploader_id, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                """, (srv_id, name, desc, fname, 1 if animated else 0, user["id"], time.time()))
                sid = c.lastrowid
                conn.commit()
                st_obj = {
                    "id": sid, "server_id": srv_id, "name": name, "description": desc,
                    "url": url, "animated": bool(animated), "uploader_id": user["id"],
                }
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()
        broadcast_event("server_stickers_updated", {"server_id": srv_id, "action": "add", "sticker": st_obj}, targets)
        return self.send_json({"success": True, "sticker": st_obj})

    def _handle_delete_server_sticker(self, user, srv_id: int, sticker_id: int):
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                if role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins or Mods can delete stickers")
                c = conn.cursor()
                c.execute("SELECT * FROM server_stickers WHERE id = ? AND server_id = ?", (sticker_id, srv_id))
                row = c.fetchone()
                if not row:
                    return self.send_text_error(404, "Sticker not found")
                row_dict = dict(row)
                c.execute("DELETE FROM server_stickers WHERE id = ?", (sticker_id,))
                conn.commit()
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()
        undo_token = _schedule_pending_deletion({
            "kind": "sticker",
            "server_id": srv_id,
            "uploader_id": row_dict.get("uploader_id"),
            "deleted_by": user["id"],
            "row": row_dict,
            "upload_url": f"/uploads/stickers/{row_dict['filepath']}",
            "targets": targets,
        })
        broadcast_event("server_stickers_updated", {"server_id": srv_id, "action": "delete", "sticker_id": sticker_id}, targets)
        return self.send_json({"success": True, "undo_token": undo_token, "undo_seconds": FILE_DELETE_UNDO_SECONDS})

    # --- Offline LAN GIF Vault & Favorites ---
    def _handle_list_gifs(self, user, q_str: str, fav_only: bool):
        conn = get_db()
        try:
            c = conn.cursor()
            if fav_only:
                c.execute("""
                    SELECT g.*, u.display_name as uploader_name, 1 as favorited
                    FROM gif_vault g
                    JOIN gif_favorites f ON f.gif_id = g.id AND f.user_id = ?
                    LEFT JOIN users u ON g.uploader_id = u.id
                    ORDER BY f.created_at DESC
                """, (user["id"],))
            else:
                c.execute("""
                    SELECT g.*, u.display_name as uploader_name,
                           EXISTS(SELECT 1 FROM gif_favorites f WHERE f.gif_id = g.id AND f.user_id = ?) as favorited
                    FROM gif_vault g
                    LEFT JOIN users u ON g.uploader_id = u.id
                    ORDER BY g.created_at DESC
                """, (user["id"],))
            gifs = []
            for r in c.fetchall():
                title = r["title"] or ""
                tags = r["tags"] or ""
                if q_str and (q_str not in title.lower() and q_str not in tags.lower()):
                    continue
                gifs.append({
                    "id": r["id"],
                    "title": title,
                    "tags": [t.strip() for t in tags.split(",") if t.strip()],
                    "tags_raw": tags,
                    "url": f"/uploads/gifs/{r['filepath']}",
                    "uploader_id": r["uploader_id"],
                    "uploader_name": r["uploader_name"] or "LAN User",
                    "favorited": bool(r["favorited"]),
                    "created_at": r["created_at"],
                })
            return self.send_json({"gifs": gifs})
        finally:
            conn.close()

    def _handle_upload_gif(self, user):
        raw, ext, _, _, meta, err = self._read_media_upload(VALID_GIF_EXTS, 15 * 1024 * 1024)
        if err:
            return self.send_text_error(400, err)
        title = (meta.get("title") or os.path.splitext(meta.get("filename") or "")[0] or "LAN GIF").strip()[:64]
        tags_raw = (meta.get("tags") or "").strip()[:200]
        fname, url = self._save_to_upload_subdir("gifs", raw, ext)
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("""
                    INSERT INTO gif_vault (title, tags, filepath, uploader_id, created_at)
                    VALUES (?, ?, ?, ?, ?)
                """, (title, tags_raw, fname, user["id"], time.time()))
                gid = c.lastrowid
                conn.commit()
            finally:
                conn.close()
        gif_obj = {
            "id": gid, "title": title,
            "tags": [t.strip() for t in tags_raw.split(",") if t.strip()],
            "tags_raw": tags_raw, "url": url,
            "uploader_id": user["id"], "uploader_name": user["display_name"],
            "favorited": False, "created_at": time.time(),
        }
        broadcast_event("gif_vault_updated", {"action": "add", "gif": gif_obj})
        return self.send_json({"success": True, "gif": gif_obj})

    def _handle_toggle_gif_favorite(self, user, gif_id: int):
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("SELECT id FROM gif_vault WHERE id = ?", (gif_id,))
                if not c.fetchone():
                    return self.send_text_error(404, "GIF not found")
                c.execute("SELECT 1 FROM gif_favorites WHERE user_id = ? AND gif_id = ?", (user["id"], gif_id))
                if c.fetchone():
                    c.execute("DELETE FROM gif_favorites WHERE user_id = ? AND gif_id = ?", (user["id"], gif_id))
                    favorited = False
                else:
                    c.execute("INSERT INTO gif_favorites (user_id, gif_id, created_at) VALUES (?, ?, ?)", (user["id"], gif_id, time.time()))
                    favorited = True
                conn.commit()
            finally:
                conn.close()
        return self.send_json({"success": True, "gif_id": gif_id, "favorited": favorited})

    def _handle_favorite_gif_by_url(self, user, data):
        url = (data.get("url") or "").strip()
        if not url.startswith("/uploads/gifs/"):
            return self.send_text_error(400, "Only Localcord GIF Vault URLs can be favorited")
        fname = url.split("/")[-1]
        conn = get_db()
        try:
            c = conn.cursor()
            c.execute("SELECT id FROM gif_vault WHERE filepath = ?", (fname,))
            row = c.fetchone()
        finally:
            conn.close()
        if not row:
            return self.send_text_error(404, "GIF not found in vault")
        return self._handle_toggle_gif_favorite(user, row["id"])

    def _handle_delete_gif(self, user, gif_id: int):
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                c = conn.cursor()
                c.execute("""
                    SELECT g.*, u.display_name as uploader_name
                    FROM gif_vault g
                    LEFT JOIN users u ON g.uploader_id = u.id
                    WHERE g.id = ?
                """, (gif_id,))
                row = c.fetchone()
                if not row:
                    return self.send_text_error(404, "GIF not found")
                if row["uploader_id"] != user["id"]:
                    c.execute("SELECT 1 FROM servers WHERE owner_id = ? LIMIT 1", (user["id"],))
                    if not c.fetchone():
                        return self.send_text_error(403, "Only the uploader or a server admin can delete this GIF")
                row_dict = dict(row)
                c.execute("SELECT user_id, created_at FROM gif_favorites WHERE gif_id = ?", (gif_id,))
                favs = [dict(r) for r in c.fetchall()]
                c.execute("DELETE FROM gif_vault WHERE id = ?", (gif_id,))
                conn.commit()
            finally:
                conn.close()
        undo_token = _schedule_pending_deletion({
            "kind": "gif",
            "uploader_id": row_dict.get("uploader_id"),
            "uploader_name": row_dict.get("uploader_name") or "LAN User",
            "deleted_by": user["id"],
            "row": row_dict,
            "favorites": favs,
            "upload_url": f"/uploads/gifs/{row_dict['filepath']}",
        })
        broadcast_event("gif_vault_updated", {"action": "delete", "gif_id": gif_id})
        return self.send_json({"success": True, "undo_token": undo_token, "undo_seconds": FILE_DELETE_UNDO_SECONDS})

    # --- Local Soundboard ---
    def _handle_list_soundboard(self, user, srv_id: int):
        conn = get_db()
        try:
            if not get_user_server_role(conn, srv_id, user["id"]):
                return self.send_text_error(403, "Forbidden")
            c = conn.cursor()
            c.execute("SELECT * FROM server_soundboard WHERE server_id = ? ORDER BY created_at DESC", (srv_id,))
            clips = [{
                "id": r["id"], "server_id": r["server_id"], "name": r["name"],
                "emoji": r["emoji"] or "", "url": f"/uploads/soundboard/{r['filepath']}",
                "duration_ms": r["duration_ms"] or 0, "uploader_id": r["uploader_id"],
                "created_at": r["created_at"],
            } for r in c.fetchall()]
            return self.send_json({"clips": clips})
        finally:
            conn.close()

    def _handle_upload_soundboard(self, user, srv_id: int):
        raw, ext, _, _, meta, err = self._read_media_upload(VALID_AUDIO_EXTS, 5 * 1024 * 1024)
        if err:
            return self.send_text_error(400, err)
        name = (meta.get("name") or os.path.splitext(meta.get("filename") or "")[0] or "Sound Clip").strip()[:36]
        emoji = (meta.get("emoji") or "").strip()[:16]
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                if not get_user_server_role(conn, srv_id, user["id"]):
                    return self.send_text_error(403, "Join the server to add soundboard clips")
                fname, url = self._save_to_upload_subdir("soundboard", raw, ext)
                c = conn.cursor()
                c.execute("""
                    INSERT INTO server_soundboard (server_id, name, emoji, filepath, duration_ms, uploader_id, created_at)
                    VALUES (?, ?, ?, ?, 0, ?, ?)
                """, (srv_id, name, emoji, fname, user["id"], time.time()))
                cid = c.lastrowid
                conn.commit()
                clip = {
                    "id": cid, "server_id": srv_id, "name": name, "emoji": emoji,
                    "url": url, "duration_ms": 0, "uploader_id": user["id"],
                }
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()
        broadcast_event("server_soundboard_updated", {"server_id": srv_id, "action": "add", "clip": clip}, targets)
        return self.send_json({"success": True, "clip": clip})

    def _handle_delete_soundboard(self, user, srv_id: int, clip_id: int):
        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                role = get_user_server_role(conn, srv_id, user["id"])
                c = conn.cursor()
                c.execute("SELECT * FROM server_soundboard WHERE id = ? AND server_id = ?", (clip_id, srv_id))
                row = c.fetchone()
                if not row:
                    return self.send_text_error(404, "Sound clip not found")
                if row["uploader_id"] != user["id"] and role not in ("admin", "mod"):
                    return self.send_text_error(403, "Only Admins, Mods, or the uploader can delete this clip")
                row_dict = dict(row)
                c.execute("DELETE FROM server_soundboard WHERE id = ?", (clip_id,))
                conn.commit()
                c.execute("SELECT user_id FROM server_members WHERE server_id = ?", (srv_id,))
                targets = [r["user_id"] for r in c.fetchall()]
            finally:
                conn.close()
        undo_token = _schedule_pending_deletion({
            "kind": "soundboard",
            "server_id": srv_id,
            "uploader_id": row_dict.get("uploader_id"),
            "deleted_by": user["id"],
            "row": row_dict,
            "upload_url": f"/uploads/soundboard/{row_dict['filepath']}",
            "targets": targets,
        })
        broadcast_event("server_soundboard_updated", {"server_id": srv_id, "action": "delete", "clip_id": clip_id}, targets)
        return self.send_json({"success": True, "undo_token": undo_token, "undo_seconds": FILE_DELETE_UNDO_SECONDS})

    def _handle_play_soundboard(self, user, data):
        try:
            clip_id = int(data.get("clip_id"))
            channel_id = int(data.get("channel_id"))
        except (TypeError, ValueError):
            return self.send_text_error(400, "clip_id and channel_id required")
        conn = get_db()
        try:
            if not user_can_access_channel(conn, user["id"], channel_id):
                return self.send_text_error(403, "Forbidden")
            c = conn.cursor()
            c.execute("SELECT * FROM server_soundboard WHERE id = ?", (clip_id,))
            clip = c.fetchone()
            if not clip:
                return self.send_text_error(404, "Sound clip not found")
            if not get_user_server_role(conn, clip["server_id"], user["id"]):
                return self.send_text_error(403, "Forbidden soundboard clip")
            _, targets = get_channel_participants(conn, channel_id)
        finally:
            conn.close()
        payload = {
            "channel_id": channel_id,
            "clip_id": clip["id"],
            "name": clip["name"],
            "emoji": clip["emoji"] or "",
            "url": f"/uploads/soundboard/{clip['filepath']}",
            "triggered_by": user["display_name"],
            "user_id": user["id"],
        }
        broadcast_event("soundboard_play", payload, targets)
        return self.send_json({"success": True, "event": payload})

    # -----------------------------------------------------------------------
    # Static & HTTP 206 On-the-Fly Decrypted Range Streaming Helpers
    # -----------------------------------------------------------------------
    def serve_static(self, filename: str, content_type: str):
        base_name = filename.lstrip(".")
        search_roots = [
            (MAIN_DIR, os.path.realpath(MAIN_DIR)),
            (BASE_DIR, os.path.realpath(BASE_DIR)),
        ]
        resolved = None
        for root_dir, root_real in search_roots:
            for cand in (f".{base_name}", base_name):
                cand_path = os.path.realpath(os.path.join(root_dir, cand))
                if cand_path.startswith(root_real + os.sep) and os.path.isfile(cand_path):
                    resolved = cand_path
                    break
            if resolved:
                break
        if not resolved:
            return self.send_text_error(404, "Asset not found")
        with open(resolved, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(data)

    def serve_media(self, filepath: str, download_name: str, force_download: bool = False, context_id: str = ""):
        """HTTP 206 Partial Content streamer with transparent O(1) seekable LCF1 stream decryption."""
        disk_size = os.path.getsize(filepath)
        encrypted = False
        nonce = b""
        file_key = b""
        header_offset = 0

        with open(filepath, "rb") as f:
            hdr = f.read(FILE_CRYPT_HEADER_LEN)
            if len(hdr) == FILE_CRYPT_HEADER_LEN and hdr[:4] == FILE_CRYPT_MAGIC and context_id:
                encrypted = True
                nonce = hdr[4:20]
                file_key = _derive_file_key(context_id)
                header_offset = FILE_CRYPT_HEADER_LEN

        file_size = max(0, disk_size - header_offset)
        mtype, _ = mimetypes.guess_type(download_name)
        content_type = mtype or "application/octet-stream"
        safe_disp = re.sub(r'["\\\r\n]', "_", download_name)
        disp_type = "attachment" if force_download else "inline"

        def stream_slice(start_pos: int, length: int):
            with open(filepath, "rb") as f:
                f.seek(header_offset + start_pos)
                remaining = length
                cur_off = start_pos
                while remaining > 0:
                    buf = f.read(min(FILE_CRYPT_BLOCK_SIZE * 2, remaining))
                    if not buf:
                        break
                    if encrypted:
                        buf = transform_file_stream_range(file_key, nonce, buf, cur_off)
                    self.wfile.write(buf)
                    cur_off += len(buf)
                    remaining -= len(buf)

        range_header = self.headers.get("Range")
        if range_header and range_header.startswith("bytes=") and not force_download:
            try:
                spec = range_header[6:].split(",")[0].strip()
                start_s, end_s = spec.split("-", 1)
                if start_s == "":
                    suffix = int(end_s)
                    start = max(0, file_size - suffix)
                    end = file_size - 1
                else:
                    start = int(start_s)
                    end = int(end_s) if end_s else file_size - 1
                if start >= file_size or start > end:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                end = min(end, file_size - 1)
                chunk_len = end - start + 1

                self.send_response(206)
                self.send_header("Content-Type", content_type)
                self.send_header("X-Content-Type-Options", "nosniff")
                if content_type == "image/svg+xml":
                    self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox")
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
                self.send_header("Content-Length", str(chunk_len))
                self.send_header("Content-Disposition", f'{disp_type}; filename="{safe_disp}"')
                self.end_headers()
                stream_slice(start, chunk_len)
                return
            except Exception:
                pass

        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("X-Content-Type-Options", "nosniff")
        if content_type == "image/svg+xml":
            self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(file_size))
        self.send_header("Content-Disposition", f'{disp_type}; filename="{safe_disp}"')
        self.end_headers()
        stream_slice(0, file_size)


# ---------------------------------------------------------------------------
# Pure-Python Zero-Dependency ECDSA P-256 X.509 v3 TLS Certificate Generator
# Works inside iPadOS Python CodePad (Free) with ZERO external packages or CLI
# ---------------------------------------------------------------------------
_P256_P = 0xFFFFFFFF00000001000000000000000000000000FFFFFFFFFFFFFFFFFFFFFFFF
_P256_A = _P256_P - 3
_P256_N = 0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551
_P256_GX = 0x6B17D1F2E12C4247F8BCE6E563A440F277037D812DEB33A0F4A13945D898C296
_P256_GY = 0x4FE342E2FE1A7F9B8EE7EB4A7C0F9E162BCE33576B315ECECBB6406837BF51F5


def _p256_add(p1, p2):
    if p1 is None:
        return p2
    if p2 is None:
        return p1
    x1, y1 = p1
    x2, y2 = p2
    if x1 == x2:
        if (y1 + y2) % _P256_P == 0:
            return None
        lam = ((3 * x1 * x1 + _P256_A) * pow((2 * y1) % _P256_P, -1, _P256_P)) % _P256_P
    else:
        lam = ((y2 - y1) * pow((x2 - x1) % _P256_P, -1, _P256_P)) % _P256_P
    x3 = (lam * lam - x1 - x2) % _P256_P
    y3 = (lam * (x1 - x3) - y1) % _P256_P
    return (x3, y3)


def _p256_mul(k: int, point):
    res = None
    addend = point
    while k > 0:
        if k & 1:
            res = _p256_add(res, addend)
        addend = _p256_add(addend, addend)
        k >>= 1
    return res


def _der_len(n: int) -> bytes:
    if n < 0x80:
        return bytes([n])
    b = n.to_bytes((n.bit_length() + 7) // 8, "big")
    return bytes([0x80 | len(b)]) + b


def _der_tlv(tag: int, val: bytes) -> bytes:
    return bytes([tag]) + _der_len(len(val)) + val


def _der_int(n: int) -> bytes:
    if n == 0:
        return b"\x02\x01\x00"
    b = n.to_bytes((n.bit_length() + 7) // 8, "big")
    if b[0] & 0x80:
        b = b"\x00" + b
    return _der_tlv(0x02, b)


def _der_oid(oid_str: str) -> bytes:
    parts = [int(p) for p in oid_str.split(".")]
    out = bytearray([40 * parts[0] + parts[1]])
    for val in parts[2:]:
        if val == 0:
            out.append(0)
            continue
        chunks = []
        while val > 0:
            chunks.append(val & 0x7F)
            val >>= 7
        chunks.reverse()
        for i, ch in enumerate(chunks):
            out.append(ch | (0x80 if i < len(chunks) - 1 else 0))
    return _der_tlv(0x06, bytes(out))


def _der_seq(*items: bytes) -> bytes:
    return _der_tlv(0x30, b"".join(items))


def _der_set(*items: bytes) -> bytes:
    return _der_tlv(0x31, b"".join(items))


def _der_bit_string(data: bytes, unused_bits: int = 0) -> bytes:
    return _der_tlv(0x03, bytes([unused_bits]) + data)


def _der_octet_string(data: bytes) -> bytes:
    return _der_tlv(0x04, data)


def _der_utf8(text: str) -> bytes:
    return _der_tlv(0x0C, text.encode("utf-8"))


def _der_bool(val: bool) -> bytes:
    return _der_tlv(0x01, b"\xff" if val else b"\x00")


def _der_utc_time(dt: datetime.datetime) -> bytes:
    return _der_tlv(0x17, dt.strftime("%y%m%d%H%M%SZ").encode("ascii"))


def _der_explicit(tag_num: int, inner: bytes) -> bytes:
    return _der_tlv(0xA0 | tag_num, inner)


def _der_implicit_prim(tag_num: int, data: bytes) -> bytes:
    return _der_tlv(0x80 | tag_num, data)


def _pem_encode(label: str, der_bytes: bytes) -> bytes:
    b64 = base64.b64encode(der_bytes).decode("ascii")
    lines = [b64[i : i + 64] for i in range(0, len(b64), 64)]
    pem = f"-----BEGIN {label}-----\n" + "\n".join(lines) + f"\n-----END {label}-----\n"
    return pem.encode("ascii")


def _pem_to_der(pem_bytes: bytes) -> bytes:
    lines = []
    in_body = False
    for raw_line in pem_bytes.decode("ascii", errors="ignore").splitlines():
        line = raw_line.strip()
        if line.startswith("-----BEGIN "):
            in_body = True
            continue
        if line.startswith("-----END "):
            break
        if in_body and line:
            lines.append(line)
    return base64.b64decode("".join(lines))


def _ecdsa_sign_der(priv_d: int, tbs_der: bytes) -> bytes:
    z = int.from_bytes(hashlib.sha256(tbs_der).digest(), "big")
    while True:
        k = secrets.randbelow(_P256_N - 1) + 1
        rx, _ = _p256_mul(k, (_P256_GX, _P256_GY))
        r = rx % _P256_N
        if r == 0:
            continue
        s = (pow(k, -1, _P256_N) * (z + r * priv_d)) % _P256_N
        if s == 0:
            continue
        if s > _P256_N // 2:
            s = _P256_N - s
        break
    return _der_seq(_der_int(r), _der_int(s))


def _ecdsa_pkcs8_and_pub(priv_d: int):
    pub_x, pub_y = _p256_mul(priv_d, (_P256_GX, _P256_GY))
    pub_bytes = b"\x04" + pub_x.to_bytes(32, "big") + pub_y.to_bytes(32, "big")
    oid_ec_pubkey = _der_oid("1.2.840.10045.2.1")
    oid_prime256v1 = _der_oid("1.2.840.10045.3.1.7")
    ec_priv_der = _der_seq(
        _der_int(1),
        _der_octet_string(priv_d.to_bytes(32, "big")),
        _der_explicit(1, _der_bit_string(pub_bytes)),
    )
    pkcs8_der = _der_seq(
        _der_int(0),
        _der_seq(oid_ec_pubkey, oid_prime256v1),
        _der_octet_string(ec_priv_der),
    )
    spki_der = _der_seq(
        _der_seq(oid_ec_pubkey, oid_prime256v1),
        _der_bit_string(pub_bytes),
    )
    ski_20 = hashlib.sha1(pub_bytes).digest()
    return pub_bytes, pkcs8_der, spki_der, ski_20


def _generate_root_ca_ecdsa_pem(valid_days: int = 3650):
    """Generates a persistent ECDSA P-256 X.509 v3 Root CA certificate + PKCS#8 key."""
    ca_d = secrets.randbelow(_P256_N - 1) + 1
    _, ca_pkcs8_der, ca_spki_der, ca_ski = _ecdsa_pkcs8_and_pub(ca_d)

    oid_ecdsa_sha256 = _der_oid("1.2.840.10045.4.3.2")
    sig_alg = _der_seq(oid_ecdsa_sha256)
    serial = secrets.randbits(127) | (1 << 126)

    ca_name_der = _der_seq(
        _der_set(_der_seq(_der_oid("2.5.4.10"), _der_utf8("NetPyS Local LAN"))),
        _der_set(_der_seq(_der_oid("2.5.4.3"), _der_utf8("NetPyS Local Root CA"))),
    )

    now_utc = datetime.datetime.now(datetime.timezone.utc)
    not_before = now_utc - datetime.timedelta(days=1)
    not_after = now_utc + datetime.timedelta(days=max(365, min(valid_days, 3650)))
    validity_der = _der_seq(_der_utc_time(not_before), _der_utc_time(not_after))

    ext_basic_constraints = _der_seq(
        _der_oid("2.5.29.19"),
        _der_bool(True),
        _der_octet_string(_der_seq(_der_bool(True))),  # cA = TRUE
    )
    ext_key_usage = _der_seq(
        _der_oid("2.5.29.15"),
        _der_bool(True),
        _der_octet_string(_der_bit_string(b"\x86", unused_bits=1)),  # digitalSignature + keyCertSign + cRLSign
    )
    ext_ski = _der_seq(
        _der_oid("2.5.29.14"),
        _der_octet_string(_der_octet_string(ca_ski)),
    )
    extensions_der = _der_explicit(3, _der_seq(ext_basic_constraints, ext_key_usage, ext_ski))

    tbs_der = _der_seq(
        _der_explicit(0, _der_int(2)),
        _der_int(serial),
        sig_alg,
        ca_name_der,
        validity_der,
        ca_name_der,
        ca_spki_der,
        extensions_der,
    )
    sig_der = _ecdsa_sign_der(ca_d, tbs_der)
    ca_cert_der = _der_seq(tbs_der, sig_alg, _der_bit_string(sig_der))
    return (
        _pem_encode("CERTIFICATE", ca_cert_der),
        _pem_encode("PRIVATE KEY", ca_pkcs8_der),
        ca_d,
        ca_name_der,
        ca_ski,
    )


def _generate_ca_signed_leaf_ecdsa_pem(local_ips: list, ca_d: int, ca_name_der: bytes, ca_ski: bytes, valid_days: int = 390):
    """Issues a browser-compliant X.509 v3 leaf TLS cert signed by the persistent NetPyS Local Root CA."""
    leaf_d = secrets.randbelow(_P256_N - 1) + 1
    _, leaf_pkcs8_der, leaf_spki_der, leaf_ski = _ecdsa_pkcs8_and_pub(leaf_d)

    oid_ecdsa_sha256 = _der_oid("1.2.840.10045.4.3.2")
    sig_alg = _der_seq(oid_ecdsa_sha256)
    serial = secrets.randbits(127) | (1 << 126)

    cn_val = str((local_ips[0] if local_ips else "") or "127.0.0.1").strip() or "127.0.0.1"
    leaf_subject_der = _der_seq(
        _der_set(_der_seq(_der_oid("2.5.4.10"), _der_utf8("NetPyS Local LAN"))),
        _der_set(_der_seq(_der_oid("2.5.4.3"), _der_utf8(cn_val))),
    )

    now_utc = datetime.datetime.now(datetime.timezone.utc)
    not_before = now_utc - datetime.timedelta(days=1)
    not_after = now_utc + datetime.timedelta(days=min(max(30, valid_days), 390))
    validity_der = _der_seq(_der_utc_time(not_before), _der_utc_time(not_after))

    san_entries = []
    seen_ips = set()
    for ip_text in list(local_ips or []) + ["127.0.0.1", "::1"]:
        try:
            ip_obj = ipaddress.ip_address(ip_text)
            if ip_obj.packed not in seen_ips:
                seen_ips.add(ip_obj.packed)
                san_entries.append(_der_implicit_prim(7, ip_obj.packed))
        except ValueError:
            pass

    seen_dns = set()
    dns_candidates = ["localhost"]
    try:
        hn = (socket.gethostname() or "").strip()
        if hn and all(c.isalnum() or c in ".-" for c in hn):
            dns_candidates.append(hn)
            if not hn.endswith(".local"):
                dns_candidates.append(f"{hn}.local")
    except Exception:
        pass
    for dns_name in dns_candidates:
        low = dns_name.lower()
        if low not in seen_dns:
            seen_dns.add(low)
            san_entries.append(_der_implicit_prim(2, low.encode("ascii")))

    ext_basic_constraints = _der_seq(
        _der_oid("2.5.29.19"),
        _der_bool(True),
        _der_octet_string(_der_seq()),  # cA = FALSE
    )
    ext_key_usage = _der_seq(
        _der_oid("2.5.29.15"),
        _der_bool(True),
        _der_octet_string(_der_bit_string(b"\x80", unused_bits=7)),  # digitalSignature
    )
    ext_eku = _der_seq(
        _der_oid("2.5.29.37"),
        _der_octet_string(_der_seq(_der_oid("1.3.6.1.5.5.7.3.1"))),  # id-kp-serverAuth
    )
    ext_ski = _der_seq(
        _der_oid("2.5.29.14"),
        _der_octet_string(_der_octet_string(leaf_ski)),
    )
    ext_aki = _der_seq(
        _der_oid("2.5.29.35"),
        _der_octet_string(_der_seq(_der_implicit_prim(0, ca_ski))),
    )
    ext_san = _der_seq(
        _der_oid("2.5.29.17"),
        _der_octet_string(_der_seq(*san_entries)),
    )
    extensions_der = _der_explicit(3, _der_seq(ext_basic_constraints, ext_key_usage, ext_eku, ext_ski, ext_aki, ext_san))

    tbs_der = _der_seq(
        _der_explicit(0, _der_int(2)),
        _der_int(serial),
        sig_alg,
        ca_name_der,
        validity_der,
        leaf_subject_der,
        leaf_spki_der,
        extensions_der,
    )
    sig_der = _ecdsa_sign_der(ca_d, tbs_der)
    leaf_cert_der = _der_seq(tbs_der, sig_alg, _der_bit_string(sig_der))
    return _pem_encode("CERTIFICATE", leaf_cert_der), _pem_encode("PRIVATE KEY", leaf_pkcs8_der)


def _generate_self_signed_ecdsa_pem(lan_ip: str, valid_days: int = 365):
    """Generates a CA-signed leaf cert + key using an ephemeral Root CA (convenience wrapper)."""
    ca_cert_pem, _, ca_d, ca_name_der, ca_ski = _generate_root_ca_ecdsa_pem(valid_days=3650)
    leaf_pem, key_pem = _generate_ca_signed_leaf_ecdsa_pem(get_all_local_ips(lan_ip), ca_d, ca_name_der, ca_ski, valid_days=valid_days)
    return leaf_pem + ca_cert_pem, key_pem


def _load_or_create_root_ca():
    """Loads the persistent NetPyS Local Root CA from Main/ or creates a new one if missing/corrupt."""
    if os.path.isfile(CA_CERT_PATH) and os.path.isfile(CA_KEY_PATH):
        try:
            with open(CA_CERT_PATH, "rb") as cf:
                ca_cert_pem = cf.read()
            with open(CA_KEY_PATH, "rb") as kf:
                ca_key_pem = kf.read()
            ca_meta = {}
            if os.path.isfile(CERT_META_PATH):
                with open(CERT_META_PATH, "r", encoding="utf-8") as mf:
                    ca_meta = json.load(mf)
            ca_d_hex = ca_meta.get("ca_d_hex")
            ca_ski_hex = ca_meta.get("ca_ski_hex")
            if ca_d_hex and ca_ski_hex and b"BEGIN CERTIFICATE" in ca_cert_pem and b"BEGIN PRIVATE KEY" in ca_key_pem:
                ca_d = int(ca_d_hex, 16)
                ca_ski = bytes.fromhex(ca_ski_hex)
                ca_name_der = _der_seq(
                    _der_set(_der_seq(_der_oid("2.5.4.10"), _der_utf8("NetPyS Local LAN"))),
                    _der_set(_der_seq(_der_oid("2.5.4.3"), _der_utf8("NetPyS Local Root CA"))),
                )
                ca_fp = hashlib.sha256(ca_cert_pem).hexdigest()[:16]
                return ca_cert_pem, ca_key_pem, ca_d, ca_name_der, ca_ski, ca_fp, False
        except Exception:
            pass

    ca_cert_pem, ca_key_pem, ca_d, ca_name_der, ca_ski = _generate_root_ca_ecdsa_pem(valid_days=3650)
    with open(CA_KEY_PATH, "wb") as kf:
        kf.write(ca_key_pem)
    try:
        os.chmod(CA_KEY_PATH, 0o600)
    except OSError:
        pass
    with open(CA_CERT_PATH, "wb") as cf:
        cf.write(ca_cert_pem)
    ca_fp = hashlib.sha256(ca_cert_pem).hexdigest()[:16]
    return ca_cert_pem, ca_key_pem, ca_d, ca_name_der, ca_ski, ca_fp, True


def _build_ios_mobileconfig(ca_cert_pem: bytes) -> bytes:
    """Builds an iPadOS/iOS .mobileconfig profile containing the NetPyS Local Root CA."""
    der_bytes = _pem_to_der(ca_cert_pem)
    b64_der = base64.b64encode(der_bytes).decode("ascii")
    fp = hashlib.sha256(der_bytes).hexdigest()
    root_uuid = f"{fp[0:8]}-{fp[8:12]}-4{fp[13:16]}-a{fp[17:20]}-{fp[20:32]}".upper()
    cert_uuid = f"{fp[32:40]}-{fp[40:44]}-4{fp[45:48]}-b{fp[49:52]}-{fp[52:64]}".upper()
    xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>PayloadCertificateFileName</key>
      <string>netpys-ca.cer</string>
      <key>PayloadContent</key>
      <data>{b64_der}</data>
      <key>PayloadDescription</key>
      <string>Trusts local Wi-Fi HTTPS certificates issued by NetPyS on this device.</string>
      <key>PayloadDisplayName</key>
      <string>NetPyS Local Root CA</string>
      <key>PayloadIdentifier</key>
      <string>local.netpys.ca.cert.{fp[:12]}</string>
      <key>PayloadType</key>
      <string>com.apple.security.root</string>
      <key>PayloadUUID</key>
      <string>{cert_uuid}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Installs the local NetPyS Root CA so Safari and Chrome open HTTPS without warnings.</string>
  <key>PayloadDisplayName</key>
  <string>NetPyS Local HTTPS Trust</string>
  <key>PayloadIdentifier</key>
  <string>local.netpys.ca.profile.{fp[:12]}</string>
  <key>PayloadOrganization</key>
  <string>NetPyS Local LAN</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>{root_uuid}</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
"""
    return xml.encode("utf-8")


def _build_trust_http_response(req_path: str, host_header: str):
    """Builds HTTP (status, headers, body) for /trust and CA download endpoints (safe over both HTTP and HTTPS)."""
    clean_path = (req_path or "/").split("?", 1)[0]
    try:
        ca_cert_pem, _, _, _, _, ca_fp, _ = _load_or_create_root_ca()
    except Exception:
        ca_cert_pem = b""
        ca_fp = ""

    if clean_path in ("/netpys-ca.crt", "/localcord-ca.crt", "/api/tls-ca.crt"):
        if not ca_cert_pem:
            return 404, [("Content-Type", "text/plain")], b"Root CA not initialized"
        return 200, [
            ("Content-Type", "application/x-x509-ca-cert"),
            ("Content-Disposition", 'attachment; filename="netpys-ca.crt"'),
            ("Cache-Control", "no-store"),
        ], ca_cert_pem

    if clean_path in ("/netpys-ca.mobileconfig", "/localcord-ca.mobileconfig", "/api/tls-ca.mobileconfig"):
        if not ca_cert_pem:
            return 404, [("Content-Type", "text/plain")], b"Root CA not initialized"
        mc = _build_ios_mobileconfig(ca_cert_pem)
        return 200, [
            ("Content-Type", "application/x-apple-aspen-config"),
            ("Content-Disposition", 'attachment; filename="netpys-ca.mobileconfig"'),
            ("Cache-Control", "no-store"),
        ], mc

    safe_host = html.escape(host_header or f"{get_lan_ip()}:{PORT}") if "html" in globals() else (host_header or f"{get_lan_ip()}:{PORT}")
    https_url = f"https://{safe_host}/"
    page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>NetPyS HTTPS Trust Setup</title>
  <style>
    body{{margin:0;background:#111318;color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:24px 16px;line-height:1.5;}}
    .card{{max-width:620px;margin:0 auto;background:#1a1d24;border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:24px;box-shadow:0 18px 40px rgba(0,0,0,.45);}}
    h1{{margin:0 0 8px;font-size:21px;}}
    p{{margin:0 0 16px;color:#b5bac1;font-size:14px;}}
    .btns{{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:20px;}}
    a.btn{{display:inline-flex;align-items:center;gap:8px;padding:10px 15px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;background:#5865f2;color:#fff;}}
    a.btn.sec{{background:#2b2f3a;color:#e5e7eb;border:1px solid rgba(255,255,255,.12);}}
    a.btn.ok{{background:#23a55a;color:#fff;}}
    .os{{background:#14171d;border:1px solid rgba(255,255,255,.07);border-radius:10px;padding:13px 15px;margin-bottom:10px;font-size:13.5px;}}
    .os strong{{display:block;color:#fff;margin-bottom:4px;}}
    code{{background:#232732;padding:2px 6px;border-radius:5px;font-size:12.5px;}}
    .fp{{font-size:12px;color:#8e9297;margin-top:12px;}}
  </style>
</head>
<body>
  <div class="card">
    <h1>Remove Chrome &amp; Safari HTTPS Warning</h1>
    <p>Install this local Root CA once on your device so <code>{https_url}</code> opens with a clean HTTPS padlock and voice/video calls enabled.</p>
    <div class="btns">
      <a class="btn" href="/netpys-ca.crt" download="netpys-ca.crt">Download CA Cert (.crt)</a>
      <a class="btn sec" href="/netpys-ca.mobileconfig">iPad / iPhone Profile (.mobileconfig)</a>
      <a class="btn ok" href="{https_url}">Open NetPyS HTTPS</a>
    </div>
    <div class="os"><strong>iPad / iPhone (Chrome &amp; Safari)</strong>Tap <b>iPad / iPhone Profile</b> → Allow → Settings → <b>Profile Downloaded</b> → Install → then Settings → General → About → <b>Certificate Trust Settings</b> → turn ON <b>NetPyS Local Root CA</b>.</div>
    <div class="os"><strong>Windows (Chrome / Edge)</strong>Open <code>netpys-ca.crt</code> → <b>Install Certificate</b> → <b>Trusted Root Certification Authorities</b> → restart Chrome.</div>
    <div class="os"><strong>macOS (Chrome / Safari)</strong>Open <code>netpys-ca.crt</code> in Keychain Access → double-click <b>NetPyS Local Root CA</b> → Trust → <b>Always Trust</b>.</div>
    <div class="os"><strong>Android (Chrome)</strong>Download <code>netpys-ca.crt</code> → Settings → Security → Encryption &amp; credentials → <b>Install a certificate → CA certificate</b>.</div>
    <div class="fp">Local CA ID: <code>{ca_fp or "pending"}</code></div>
  </div>
</body>
</html>"""
    return 200, [("Content-Type", "text/html; charset=utf-8"), ("Cache-Control", "no-store")], page.encode("utf-8")


def _ensure_local_tls_context(lan_ip: str):
    """Returns a ready ssl.SSLContext backed by the persistent NetPyS Root CA + full-chain leaf cert."""
    local_ips = get_all_local_ips(lan_ip)
    try:
        ca_cert_pem, _, ca_d, ca_name_der, ca_ski, ca_fp, ca_created = _load_or_create_root_ca()
    except Exception:
        return None

    need_leaf_regen = ca_created or not (os.path.isfile(CERT_PATH) and os.path.isfile(TLS_KEY_PATH))
    if not need_leaf_regen:
        try:
            with open(CERT_META_PATH, "r", encoding="utf-8") as mf:
                meta = json.load(mf)
            cached_ips = set(meta.get("local_ips") or [])
            if (
                meta.get("ca_fp") != ca_fp
                or not set(local_ips).issubset(cached_ips)
                or (time.time() - float(meta.get("created_at", 0))) > (300 * 86400)
            ):
                need_leaf_regen = True
        except Exception:
            need_leaf_regen = True

    def _build_ctx():
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        if hasattr(ssl, "TLSVersion"):
            try:
                ctx.minimum_version = ssl.TLSVersion.TLSv1_2
            except Exception:
                pass
        ctx.load_cert_chain(certfile=CERT_PATH, keyfile=TLS_KEY_PATH)
        return ctx

    if not need_leaf_regen:
        try:
            return _build_ctx()
        except Exception:
            need_leaf_regen = True

    try:
        leaf_pem, leaf_key_pem = _generate_ca_signed_leaf_ecdsa_pem(local_ips, ca_d, ca_name_der, ca_ski, valid_days=390)
        with open(TLS_KEY_PATH, "wb") as kf:
            kf.write(leaf_key_pem)
        try:
            os.chmod(TLS_KEY_PATH, 0o600)
        except OSError:
            pass
        # Full chain (leaf + Root CA) so browsers always receive the issuer cert during TLS handshake
        with open(CERT_PATH, "wb") as cf:
            cf.write(leaf_pem + ca_cert_pem)
        try:
            with open(CERT_META_PATH, "w", encoding="utf-8") as mf:
                json.dump({
                    "lan_ip": lan_ip,
                    "local_ips": local_ips,
                    "ca_fp": ca_fp,
                    "ca_d_hex": format(ca_d, "x"),
                    "ca_ski_hex": ca_ski.hex(),
                    "created_at": time.time(),
                    "alg": "ecdsa-p256-ca",
                }, mf)
        except OSError:
            pass
        return _build_ctx()
    except Exception:
        return None


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True
    ssl_context = None
    lan_ip = "127.0.0.1"

    def _redirect_plain_http_to_https(self, raw_sock):
        """Redirects any accidental http:// request on port 8080 straight to https:// without serving HTTP content."""
        try:
            raw_sock.settimeout(3.0)
            req_bytes = raw_sock.recv(4096)
            if not req_bytes:
                return
            header_text = req_bytes.decode("iso-8859-1", errors="replace")
            lines = header_text.split("\r\n")
            req_line = lines[0] if lines else ""
            parts = req_line.split(" ")
            raw_path = parts[1] if len(parts) >= 2 and parts[1].startswith("/") else "/"
            host = f"{self.lan_ip}:{PORT}"
            for line in lines[1:]:
                if line.lower().startswith("host:"):
                    cand = line.split(":", 1)[1].strip()
                    if cand:
                        host = cand
                    break
            target = f"https://{host}{raw_path}"
            body = f"HTTPS Required: {target}\n".encode("utf-8")
            resp = (
                "HTTP/1.1 307 Temporary Redirect\r\n"
                f"Location: {target}\r\n"
                "Content-Type: text/plain; charset=utf-8\r\n"
                f"Content-Length: {len(body)}\r\n"
                "Connection: close\r\n\r\n"
            ).encode("ascii") + body
            raw_sock.sendall(resp)
        except Exception:
            pass

    def process_request_thread(self, request, client_address):
        if self.ssl_context is None:
            self.shutdown_request(request)
            return

        tls_sock = None
        try:
            request.settimeout(5.0)
            first_byte = b""
            try:
                first_byte = request.recv(1, socket.MSG_PEEK)
            except (AttributeError, OSError):
                first_byte = b"\x16"

            if not first_byte:
                self.shutdown_request(request)
                return

            # Enforce HTTPS-only: never serve app/API routes over plain HTTP.
            # Any non-TLS connection (first byte != 0x16) gets redirected to https://.
            if first_byte != b"\x16":
                self._redirect_plain_http_to_https(request)
                self.shutdown_request(request)
                return

            tls_sock = self.ssl_context.wrap_socket(request, server_side=True)
            tls_sock.settimeout(None)
        except (ssl.SSLError, OSError, EOFError):
            self.shutdown_request(tls_sock or request)
            return

        return super().process_request_thread(tls_sock, client_address)


def _try_enable_local_tls(httpd, lan_ip: str) -> bool:
    """Enables local HTTPS using the persistent NetPyS Root CA + CA-signed leaf certificate."""
    ctx = _ensure_local_tls_context(lan_ip)
    if ctx is None:
        return False
    httpd.ssl_context = ctx
    httpd.lan_ip = lan_ip
    return True


def run():
    lan_ip = get_lan_ip()
    httpd = ThreadingHTTPServer(("0.0.0.0", PORT), LocalcordHandler)
    if not _try_enable_local_tls(httpd, lan_ip):
        raise RuntimeError("Could not initialize TLS certificate for HTTPS-only mode.")
    print("=" * 64)
    print("  Localcord — Offline LAN Server Ready (HTTPS Only)")
    print(f"  Local URL:   https://127.0.0.1:{PORT}")
    print(f"  Wi-Fi LAN:   https://{lan_ip}:{PORT}")
    print("  Files:       Unlimited Size · Low-CPU SHAKE-256 Encrypted")
    print(f"  Base Dir:    {BASE_DIR}")
    print(f"  Main Folder: {MAIN_DIR}")
    print("=" * 64)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Localcord cleanly...")
        httpd.server_close()


if __name__ == "__main__":
    run()
