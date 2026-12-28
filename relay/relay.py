"""HexCord opt-in usage relay. Run behind the dedicated loopback tunnel."""
import hashlib
import json
import os
import re
import sqlite3
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

DB = Path(os.environ.get("STATE_DIRECTORY", ".")) / "activity.sqlite"
ONLINE = 180
RETENTION = 30 * 86400
WAKE = threading.Event()
LIMITS = {}


def initialize():
    with sqlite3.connect(DB) as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS installs (id TEXT PRIMARY KEY, seen INTEGER NOT NULL);
            CREATE INDEX IF NOT EXISTS by_seen ON installs(seen);
            CREATE TABLE IF NOT EXISTS dashboard (id INTEGER PRIMARY KEY, message TEXT);
        """)


def record(identity, now):
    key = hashlib.sha256(identity).hexdigest()
    with sqlite3.connect(DB) as db:
        db.execute("INSERT INTO installs VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET seen=excluded.seen",
                   (key, now))
    WAKE.set()


def counts(now):
    with sqlite3.connect(DB) as db:
        db.execute("DELETE FROM installs WHERE seen <= ?", (now - RETENTION,))
        return db.execute("SELECT COUNT(*), COUNT(*) FILTER (WHERE seen > ?) FROM installs",
                          (now - ONLINE,)).fetchone()


def publish(url, totals, now):
    with sqlite3.connect(DB) as db:
        row = db.execute("SELECT message FROM dashboard WHERE id=1").fetchone()
    installed, online = totals
    embed = {
        "title": "HexCord  •  Activity",
        "color": 0x5865F2,
        "fields": [
            {"name": "Online now", "value": f"**{online:,}**", "inline": True},
            {"name": "Active installs · 30 days", "value": f"**{installed:,}**", "inline": True},
        ],
        "description": f"Updated <t:{now}:R>",
        "footer": {"text": "Opt-in installations · Online within 3 minutes · Shared clients count once"},
    }
    endpoint = url + ("/messages/" + row[0] if row else "?wait=true")
    body = json.dumps({"embeds": [embed], "allowed_mentions": {"parse": []}}).encode()
    req = urllib.request.Request(endpoint, data=body, method="PATCH" if row else "POST",
                                 headers={"Content-Type": "application/json", "User-Agent": "HexCordRelay/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            message = json.load(response)["id"]
    except urllib.error.HTTPError as exc:
        if row and exc.code == 404:
            with sqlite3.connect(DB) as db:
                db.execute("DELETE FROM dashboard")
        print("Dashboard HTTP status", exc.code, flush=True)
        return False
    if not row:
        with sqlite3.connect(DB) as db:
            db.execute("INSERT INTO dashboard VALUES (1, ?)", (message,))
    return True


def update_loop(url):
    previous = None
    sent = 0
    while True:
        try:
            now = int(time.time())
            current = counts(now)
            if current != previous or now - sent >= 300:
                if publish(url, current, now):
                    previous, sent = current, now
                    print("Dashboard updated", current, flush=True)
        except Exception as exc:
            print("Dashboard retry", type(exc).__name__, flush=True)
        time.sleep(10)
        WAKE.wait(20)
        WAKE.clear()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def setup(self):
        super().setup()
        self.connection.settimeout(3)

    def reply(self, status):
        self.send_response(status)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        self.reply(204 if self.path == "/health" else 404)

    def do_POST(self):
        if self.path != "/v1/pulse":
            return self.reply(404)
        if self.headers.get("Content-Length") != "64" or self.headers.get("Content-Type") != "text/plain":
            return self.reply(400)
        now = int(time.time())
        if now // 60 != LIMITS.get("minute"):
            LIMITS.clear()
            LIMITS["minute"] = now // 60
        # Bucket only in memory for this minute. Never store IPs in the database.
        bucket = hash(self.headers.get("CF-Connecting-IP", self.client_address[0]))
        if LIMITS.get(bucket, 0) >= 90 or len(LIMITS) > 20000:
            return self.reply(429)
        LIMITS[bucket] = LIMITS.get(bucket, 0) + 1
        identity = self.rfile.read(64)
        if not re.fullmatch(rb"[a-f0-9]{64}", identity):
            return self.reply(400)
        record(identity, now)
        self.reply(204)


if __name__ == "__main__":
    hook = (Path(os.environ["CREDENTIALS_DIRECTORY"]) / "webhook").read_text().strip()
    if not re.fullmatch(r"https://discord\.com/api/webhooks/[0-9]+/[\w-]+", hook):
        raise SystemExit("Invalid webhook configuration")
    initialize()
    server = HTTPServer(("127.0.0.1", 43192), Handler)
    threading.Thread(target=update_loop, args=(hook,), daemon=True).start()
    server.serve_forever()
