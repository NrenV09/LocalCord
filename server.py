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
import hashlib
import hmac
import http.server
import json
import mimetypes
import os
import queue
import random
import re
import secrets
import shutil
import socket
import socketserver
import sqlite3
import ssl
import struct
import subprocess
import threading
import time
from http.cookies import SimpleCookie
from urllib.parse import parse_qs, unquote, urlparse

PORT = 8080
BASE_DIR = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
if not BASE_DIR:
    BASE_DIR = os.getcwd()

# All server-created files and folders start with '.' so iPadOS Files app hides them by default
DB_PATH = os.path.join(BASE_DIR, ".localcord.db")
KEY_PATH = os.path.join(BASE_DIR, ".localcord_master.key")
ATTACH_DIR = os.path.join(BASE_DIR, ".channel_attachments")
CERT_PATH = os.path.join(BASE_DIR, ".localcord_cert.pem")
TLS_KEY_PATH = os.path.join(BASE_DIR, ".localcord_key.pem")


def _migrate_to_hidden_storage():
    """Silently migrates legacy non-dot Localcord data files/folders to hidden dot-prefixed paths."""
    pairs = [
        (os.path.join(BASE_DIR, "localcord.db"), DB_PATH),
        (os.path.join(BASE_DIR, "localcord.db-wal"), DB_PATH + "-wal"),
        (os.path.join(BASE_DIR, "localcord.db-shm"), DB_PATH + "-shm"),
        (os.path.join(BASE_DIR, "channel_attachments"), ATTACH_DIR),
        (os.path.join(BASE_DIR, "localcord_cert.pem"), CERT_PATH),
        (os.path.join(BASE_DIR, "localcord_key.pem"), TLS_KEY_PATH),
    ]
    for old_path, new_path in pairs:
        if os.path.exists(old_path) and not os.path.exists(new_path):
            try:
                os.replace(old_path, new_path)
            except OSError:
                try:
                    shutil.move(old_path, new_path)
                except OSError:
                    pass


_migrate_to_hidden_storage()
os.makedirs(ATTACH_DIR, exist_ok=True)
ATTACH_REAL = os.path.realpath(ATTACH_DIR)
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

DB_WRITE_LOCK = threading.Lock()
SSE_CLIENTS = {}  # user_id -> set[queue.Queue]
SSE_LOCK = threading.Lock()

# Ultra-lightweight in-memory WebRTC P2P room registry (zero media relayed through iPad!)
# channel_id (int) -> { user_id (int): { id, display_name, username, avatar_color, muted, video } }
RTC_ROOMS = {}
RTC_LOCK = threading.Lock()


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


def sanitize_filename(name: str) -> str:
    base = os.path.basename(name or "file.bin").strip()
    base = re.sub(r"[^a-zA-Z0-9._ -]", "_", base)
    base = base.lstrip(".")
    if not base:
        base = "file.bin"
    return base[:120]


def normalize_username(raw: str) -> str:
    return re.sub(r"[^a-z0-9._-]", "", (raw or "").strip().lower())


# ---------------------------------------------------------------------------
# SQLite Database Initialization (WAL Mode + Schema Migration)
# ---------------------------------------------------------------------------
def get_db():
    conn = sqlite3.connect(DB_PATH, timeout=30.0, check_same_thread=False)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    conn.row_factory = sqlite3.Row
    return conn


def _ensure_column(cursor, table: str, col: str, ddl: str):
    cursor.execute(f"PRAGMA table_info({table})")
    cols = {row["name"] for row in cursor.fetchall()}
    if col not in cols:
        cursor.execute(f"ALTER TABLE {table} ADD COLUMN {col} {ddl}")


def init_db():
    with DB_WRITE_LOCK:
        conn = get_db()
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
        c.execute("UPDATE users SET display_name = username WHERE display_name = '' OR display_name IS NULL")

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
            PRIMARY KEY (user_id, channel_id),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(channel_id) REFERENCES channels(id) ON DELETE CASCADE
        )""")

        conn.commit()

        # Bootstrap default Localcord Community Hub (auto-join enabled so first LAN users land cleanly)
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
                    "Localcord Host", "localcord_host", "0001", phash, salt, "#5865F2", "#3B46C4",
                    "online", "Hosting Localcord on Wi-Fi",
                    "Local Wi-Fi coordinator running directly on this device.",
                    time.time(),
                ))
                sys_id = c.lastrowid

            invite = "".join(random.choices("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", k=6))
            c.execute("""
                INSERT INTO servers (name, icon, description, banner_color, owner_id, invite_code, require_approval, require_call_permission, created_at)
                VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?)
            """, (
                "Localcord Lobby", "LC",
                "Open local Wi-Fi lobby with instant auto-join, P2P voice/video calls, and encrypted private channel files.",
                "#5865F2", sys_id, invite, time.time(),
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
                    "Welcome to **Localcord**! Everything runs 100% offline on your Wi-Fi with "
                    "per-conversation encrypted storage and direct peer-to-peer WebRTC voice & video calls.\n"
                    "> Try `/poll Dinner? | Ramen | Tacos | Pizza`, attach a file right here, or join **Voice & Video Lounge**."
                )
                enc_content = encrypt_message(f"ch:{general_id}", welcome_text)
                c.execute("""
                    INSERT INTO messages (channel_id, user_id, content, pinned, created_at)
                    VALUES (?, ?, ?, 1, ?)
                """, (general_id, sys_id, enc_content, time.time()))

            conn.commit()
        conn.close()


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
    return d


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
    broadcast_event("server_wiped", {"message": "All Localcord files and databases have been wiped."})
    with RTC_LOCK:
        RTC_ROOMS.clear()
    with DB_WRITE_LOCK:
        # Delete all encrypted channel attachments
        if os.path.isdir(ATTACH_DIR):
            attach_root = os.path.realpath(ATTACH_DIR)
            for entry in os.listdir(ATTACH_DIR):
                full = os.path.realpath(os.path.join(ATTACH_DIR, entry))
                if full.startswith(attach_root + os.sep):
                    try:
                        if os.path.isdir(full):
                            shutil.rmtree(full, ignore_errors=True)
                        else:
                            os.remove(full)
                    except OSError:
                        pass
        os.makedirs(ATTACH_DIR, exist_ok=True)

        # Delete SQLite DB (+ WAL/SHM), master encryption key, TLS files, and any legacy non-dot files
        legacy_attach = os.path.join(BASE_DIR, "channel_attachments")
        if os.path.isdir(legacy_attach):
            shutil.rmtree(legacy_attach, ignore_errors=True)
        for fpath in (
            DB_PATH, DB_PATH + "-wal", DB_PATH + "-shm",
            KEY_PATH, CERT_PATH, TLS_KEY_PATH,
            os.path.join(BASE_DIR, "localcord.db"),
            os.path.join(BASE_DIR, "localcord.db-wal"),
            os.path.join(BASE_DIR, "localcord.db-shm"),
            os.path.join(BASE_DIR, "localcord_cert.pem"),
            os.path.join(BASE_DIR, "localcord_key.pem"),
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

    for row in rows:
        m = dict(row)
        m["content"] = decrypt_message(f"ch:{channel_id}", m["content"])
        if not m.get("display_name"):
            m["display_name"] = m.get("username", "User")
        msg_ids.append(m["id"])
        if m.get("reply_to_id"):
            reply_ids.add(m["reply_to_id"])
        if m.get("attachment_file_id"):
            file_ids.add(m["attachment_file_id"])
        messages.append(m)

    c = conn.cursor()
    reactions = {}
    polls = {}
    replies = {}
    attachments = {}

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
            SELECT m.id, m.content, m.user_id, u.display_name, u.username, u.avatar_color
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
                "content": decrypt_message(f"ch:{channel_id}", r["content"])[:140],
            }

    if file_ids:
        ph = ",".join("?" * len(file_ids))
        c.execute(f"SELECT id, filename, filesize, filetype, uploader_id, created_at FROM files WHERE id IN ({ph})", list(file_ids))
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

    for m in messages:
        m["reactions"] = reactions.get(m["id"], [])
        m["poll"] = polls.get(m["id"])
        m["reply_preview"] = replies.get(m["reply_to_id"]) if m.get("reply_to_id") else None
        m["attachment"] = attachments.get(m["attachment_file_id"]) if m.get("attachment_file_id") else None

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

        if path in ("/", "/index.html"):
            return self.serve_static("index.html", "text/html; charset=utf-8")
        if path == "/style.css":
            return self.serve_static("style.css", "text/css; charset=utf-8")
        if path == "/app.js":
            return self.serve_static("app.js", "application/javascript; charset=utf-8")

        if path == "/api/me":
            user = self.get_current_user()
            if user:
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
            try:
                self.wfile.write(b": connected\n\n")
                self.wfile.flush()
                while True:
                    try:
                        msg = q.get(timeout=15)
                        self.wfile.write(msg.encode("utf-8"))
                        self.wfile.flush()
                    except queue.Empty:
                        self.wfile.write(b": heartbeat\n\n")
                        self.wfile.flush()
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
            return

        user = self.get_current_user()
        if not user:
            return self.send_text_error(401, "Unauthorized")

        if path == "/api/bootstrap":
            return self._handle_bootstrap(user)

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
                c.execute("""
                    SELECT u.id, u.display_name, u.username, u.discriminator, u.avatar_color, u.banner_color,
                           u.status, u.custom_status, u.bio, u.created_at, sm.role, sm.can_call, sm.joined_at
                    FROM server_members sm
                    JOIN users u ON sm.user_id = u.id
                    WHERE sm.server_id = ?
                    ORDER BY CASE WHEN u.id = ? THEN 0 WHEN sm.role = 'admin' THEN 1 WHEN sm.role = 'mod' THEN 2 ELSE 3 END,
                             u.display_name COLLATE NOCASE ASC
                """, (server_id, owner_id))
                members = []
                for r in c.fetchall():
                    m = dict(r)
                    if not m.get("display_name"):
                        m["display_name"] = m["username"]
                    m["is_owner"] = m["id"] == owner_id
                    if m["is_owner"]:
                        m["role"] = "admin"
                        m["can_call"] = 1
                    members.append(m)
                return self.send_json({"members": members})
            finally:
                conn.close()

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
                           u.display_name, u.username, u.discriminator, u.avatar_color, u.status as user_status
                    FROM server_join_requests r
                    JOIN users u ON r.user_id = u.id
                    WHERE r.server_id = ? AND r.status = 'pending'
                    ORDER BY r.created_at ASC
                """, (server_id,))
                join_reqs = [dict(r) for r in c.fetchall()]
                c.execute("""
                    SELECT r.server_id, r.user_id, r.channel_id, r.call_type, r.status, r.created_at,
                           u.display_name, u.username, u.discriminator, u.avatar_color, u.status as user_status
                    FROM rtc_permission_requests r
                    JOIN users u ON r.user_id = u.id
                    WHERE r.server_id = ? AND r.status = 'pending'
                    ORDER BY r.created_at ASC
                """, (server_id,))
                call_reqs = [dict(r) for r in c.fetchall()]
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
                    SELECT m.*, u.display_name, u.username, u.discriminator, u.avatar_color, u.banner_color, u.bio, u.status as user_status
                    FROM messages m
                    JOIN users u ON m.user_id = u.id
                    WHERE m.channel_id = ?
                    ORDER BY m.created_at ASC
                    LIMIT 150
                """, (channel_id,))
                msgs = hydrate_messages(conn, c.fetchall(), channel_id)
                return self.send_json({"messages": msgs})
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
                    WHERE f.channel_id = ?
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
                    SELECT m.*, u.display_name, u.username, u.discriminator, u.avatar_color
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
                    SELECT m.*, u.display_name, u.username, u.discriminator, u.avatar_color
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
        conn = get_db()
        try:
            c = conn.cursor()
            c.execute("""
                SELECT s.*, sm.role as my_role, sm.can_call as my_can_call,
                       (SELECT COUNT(*) FROM server_join_requests r WHERE r.server_id = s.id AND r.status = 'pending') as pending_requests_count,
                       (SELECT COUNT(*) FROM rtc_permission_requests rc WHERE rc.server_id = s.id AND rc.status = 'pending') as pending_call_requests_count
                FROM servers s
                JOIN server_members sm ON s.id = sm.server_id
                WHERE sm.user_id = ?
                ORDER BY sm.joined_at ASC
            """, (user["id"],))
            servers = []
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
                servers.append(sd)

            server_ids = [s["id"] for s in servers]
            channels = []
            if server_ids:
                ph = ",".join("?" * len(server_ids))
                c.execute(f"SELECT * FROM channels WHERE server_id IN ({ph}) ORDER BY position ASC, id ASC", server_ids)
                channels = [dict(r) for r in c.fetchall()]

            c.execute("""
                SELECT ch.id, ch.type, ch.created_at,
                       u.id as peer_id, u.display_name as peer_display_name, u.username as peer_username,
                       u.discriminator as peer_discriminator, u.avatar_color as peer_avatar_color,
                       u.banner_color as peer_banner_color, u.status as peer_status,
                       u.custom_status as peer_custom_status, u.bio as peer_bio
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
                dms.append(d)

            c.execute("""
                SELECT u.id, u.display_name, u.username, u.discriminator, u.avatar_color, u.banner_color,
                       u.status, u.custom_status, u.bio, u.created_at, f.status as rel_status
                FROM friends f
                JOIN users u ON f.friend_id = u.id
                WHERE f.user_id = ?
                ORDER BY u.display_name COLLATE NOCASE ASC
            """, (user["id"],))
            friends = [public_user_dict(r) for r in c.fetchall()]

            c.execute("""
                SELECT id, display_name, username, discriminator, avatar_color, banner_color, status, custom_status, bio, created_at
                FROM users
                ORDER BY display_name COLLATE NOCASE ASC
            """)
            all_users = [public_user_dict(r) for r in c.fetchall()]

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
            })
        finally:
            conn.close()

    def _serve_protected_file(self, user, file_id: int, force_download: bool = False):
        conn = get_db()
        try:
            c = conn.cursor()
            c.execute("SELECT * FROM files WHERE id = ?", (file_id,))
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
            last_id = int(data.get("last_message_id") or 0)
            with DB_WRITE_LOCK:
                conn = get_db()
                try:
                    conn.execute("""
                        INSERT INTO read_state (user_id, channel_id, last_read_msg_id)
                        VALUES (?, ?, ?)
                        ON CONFLICT(user_id, channel_id) DO UPDATE SET last_read_msg_id = MAX(last_read_msg_id, excluded.last_read_msg_id)
                    """, (user["id"], ch_id, last_id))
                    conn.commit()
                finally:
                    conn.close()
            return self.send_json({"success": True})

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
                    c.execute("SELECT server_id FROM channels WHERE id = ?", (ch_id,))
                    row = c.fetchone()
                    if not row or not row["server_id"]:
                        return self.send_text_error(404, "Channel not found")
                    role = get_user_server_role(conn, row["server_id"], user["id"])
                    if role not in ("admin", "mod"):
                        return self.send_text_error(403, "Only Admins or Mods can delete channels")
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
            return self.send_text_error(400, "That username is reserved by Localcord")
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
                c.execute("SELECT * FROM users WHERE id = ?", (uid,))
                user_obj = public_user_dict(c.fetchone())
            except sqlite3.IntegrityError:
                return self.send_text_error(400, "That @username is already taken")
            finally:
                conn.close()

        cookie_hdr = f"session_token={token}; Path=/; HttpOnly; Max-Age=1209600; SameSite=Lax"
        broadcast_event("presence_update", {"user_id": uid, "display_name": display_name, "status": "online", "custom_status": ""})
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
                extra_headers=[("Set-Cookie", "session_token=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax")],
            )

        conn = get_db()
        try:
            c = conn.cursor()
            c.execute("SELECT * FROM users WHERE username = ? COLLATE NOCASE OR username = ? COLLATE NOCASE", (identifier, norm))
            row = c.fetchone()
            if not row or not verify_password(password, row["password_hash"], row["salt"]):
                return self.send_text_error(401, "Invalid username or password")
            user_obj = public_user_dict(row)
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

        cookie_hdr = f"session_token={token}; Path=/; HttpOnly; Max-Age=1209600; SameSite=Lax"
        return self.send_json({"success": True, "user": user_obj}, extra_headers=[("Set-Cookie", cookie_hdr)])

    def _handle_logout(self):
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
                            conn.execute("DELETE FROM sessions WHERE session_token = ?", (tok,))
                            conn.commit()
                        finally:
                            conn.close()
            except Exception:
                pass
        return self.send_json({"success": True}, extra_headers=[("Set-Cookie", "session_token=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax")])

    def _handle_profile_update(self, user, data):
        display_name = (data.get("display_name") if "display_name" in data else user.get("display_name", user["username"])).strip()[:32]
        if len(display_name) < 2:
            display_name = user.get("display_name") or user["username"]
        status = data.get("status", user["status"])
        if status not in ("online", "idle", "dnd", "offline"):
            status = "online"
        custom_status = (data.get("custom_status") if "custom_status" in data else user.get("custom_status", ""))[:80]
        bio = (data.get("bio") if "bio" in data else user.get("bio", ""))[:240]
        avatar_color = data.get("avatar_color", user.get("avatar_color", "#5865F2"))
        banner_color = data.get("banner_color", user.get("banner_color", avatar_color))
        if not re.match(r"^#[0-9a-fA-F]{6}$", avatar_color or ""):
            avatar_color = "#5865F2"
        if not re.match(r"^#[0-9a-fA-F]{6}$", banner_color or ""):
            banner_color = avatar_color

        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                conn.execute("""
                    UPDATE users SET display_name = ?, status = ?, custom_status = ?, bio = ?, avatar_color = ?, banner_color = ?
                    WHERE id = ?
                """, (display_name, status, custom_status, bio, avatar_color, banner_color, user["id"]))
                conn.commit()
            finally:
                conn.close()

        broadcast_event("presence_update", {
            "user_id": user["id"],
            "display_name": display_name,
            "status": status,
            "custom_status": custom_status,
            "bio": bio,
            "avatar_color": avatar_color,
            "banner_color": banner_color,
        })
        return self.send_json({"success": True, "display_name": display_name})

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
                c.execute(
                    "UPDATE servers SET name = ?, description = ?, require_approval = ?, require_call_permission = ? WHERE id = ?",
                    (name, description, require_approval, require_call_permission, srv_id),
                )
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
        }, targets)
        broadcast_event("servers_directory_update", {"server_id": srv_id})
        return self.send_json({"success": True, "require_approval": require_approval, "require_call_permission": require_call_permission})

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
                    "peer_status": peer["status"],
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
        poll_data = data.get("poll")

        if not content and not poll_data and not attachment_file_id:
            return self.send_text_error(400, "Message content, poll, or attachment required")

        with DB_WRITE_LOCK:
            conn = get_db()
            try:
                if not user_can_access_channel(conn, user["id"], channel_id):
                    return self.send_text_error(403, "Forbidden")
                c = conn.cursor()
                if attachment_file_id:
                    c.execute("SELECT channel_id FROM files WHERE id = ?", (int(attachment_file_id),))
                    frow = c.fetchone()
                    if not frow or frow["channel_id"] != channel_id:
                        return self.send_text_error(403, "Attachment does not belong to this conversation")
                enc = encrypt_message(f"ch:{channel_id}", content)
                c.execute("""
                    INSERT INTO messages (channel_id, user_id, content, reply_to_id, attachment_file_id, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                """, (channel_id, user["id"], enc, reply_to_id, attachment_file_id, time.time()))
                msg_id = c.lastrowid

                if poll_data and poll_data.get("question") and poll_data.get("options"):
                    opts = [str(o).strip()[:100] for o in poll_data["options"][:6] if str(o).strip()]
                    if len(opts) >= 2:
                        votes = {str(i): [] for i in range(len(opts))}
                        c.execute("INSERT INTO polls (message_id, question, options, votes, closed) VALUES (?, ?, ?, ?, 0)", (msg_id, str(poll_data["question"])[:180], json.dumps(opts), json.dumps(votes)))

                conn.commit()
                c.execute("""
                    SELECT m.*, u.display_name, u.username, u.discriminator, u.avatar_color, u.banner_color, u.bio, u.status as user_status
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

        stored_name = f".{int(time.time())}_{secrets.token_hex(6)}_{filename}.lcf"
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
    # Static & HTTP 206 On-the-Fly Decrypted Range Streaming Helpers
    # -----------------------------------------------------------------------
    def serve_static(self, filename: str, content_type: str):
        base_root = os.path.realpath(BASE_DIR)
        candidates = [filename] if filename.startswith(".") else [f".{filename}", filename]
        resolved = None
        for cand in candidates:
            cand_path = os.path.realpath(os.path.join(BASE_DIR, cand))
            if cand_path.startswith(base_root + os.sep) and os.path.isfile(cand_path):
                resolved = cand_path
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
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(file_size))
        self.send_header("Content-Disposition", f'{disp_type}; filename="{safe_disp}"')
        self.end_headers()
        stream_slice(0, file_size)


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def _try_enable_local_tls(httpd, lan_ip: str) -> bool:
    """Enables local HTTPS if hidden .localcord_cert.pem + .localcord_key.pem exist (or can be generated via openssl) so LAN browsers prompt for mic/camera."""
    cert_path = CERT_PATH
    key_path = TLS_KEY_PATH
    if not (os.path.isfile(cert_path) and os.path.isfile(key_path)):
        try:
            subprocess.run(
                [
                    "openssl", "req", "-x509", "-newkey", "rsa:2048",
                    "-keyout", key_path, "-out", cert_path,
                    "-days", "365", "-nodes",
                    "-subj", f"/CN={lan_ip}",
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=True,
                timeout=8,
            )
        except Exception:
            return False
    try:
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain(certfile=cert_path, keyfile=key_path)
        httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)
        return True
    except Exception:
        return False


def run():
    lan_ip = get_lan_ip()
    httpd = ThreadingHTTPServer(("0.0.0.0", PORT), LocalcordHandler)
    use_https = os.environ.get("LOCALCORD_DISABLE_TLS", "0") != "1" and _try_enable_local_tls(httpd, lan_ip)
    scheme = "https" if use_https else "http"
    print("=" * 64)
    print("  Localcord — Offline LAN Server Ready")
    print(f"  Local URL:   {scheme}://127.0.0.1:{PORT}")
    print(f"  Wi-Fi LAN:   {scheme}://{lan_ip}:{PORT}")
    print("  Files:       Unlimited Size · Low-CPU SHAKE-256 Encrypted")
    print(f"  Data Folder: {BASE_DIR}")
    print("=" * 64)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Localcord cleanly...")
        httpd.server_close()


if __name__ == "__main__":
    run()
