import json, os, re, secrets, sqlite3, sys, time, hmac, hashlib, urllib.request, urllib.parse, urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
try:
    import config
except ImportError:
    sys.exit("Manca config.py. Copia config.example.py in config.py e compilalo prima di avviare il server.")

from pathlib import Path
from contextlib import closing
import billing

DB_PATH = os.environ.get("DB_PATH", os.path.join(HERE, "shop.db"))
FAQ_PATH = os.path.join(HERE, "faq.json")
HOST, PORT = getattr(config, "HOST", "127.0.0.1"), getattr(config, "PORT", 8788)


def db():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""CREATE TABLE IF NOT EXISTS orders (
        session_id TEXT PRIMARY KEY, email TEXT, status TEXT DEFAULT 'pending',
        access_token TEXT, created_at REAL)""")
    conn.execute("""CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT, access_token TEXT, sender TEXT,
        text TEXT, created_at REAL, escalated INTEGER DEFAULT 0, resolved INTEGER DEFAULT 0)""")
    conn.execute("""CREATE TABLE IF NOT EXISTS enquiries (
        id INTEGER PRIMARY KEY, name TEXT, email TEXT, company TEXT,
        message TEXT, created_at REAL)""")
    billing.init(conn)
    return conn


def load_faq():
    try:
        return json.loads(open(FAQ_PATH, encoding="utf-8").read())
    except Exception:
        return []


# -------------------------------------------------------------------- FAQ
def faq_answer(message: str) -> tuple[str | None, bool]:
    """Ritorna (risposta, scalato_a_umano). Se nessuna regola corrisponde, o il
    cliente chiede esplicitamente un umano, scala la richiesta invece di
    inventare una risposta."""
    low = message.lower()
    if re.search(r"\b(umano|persona|operatore|parlare con qualcuno|non ha funzionato|non funziona ancora)\b", low):
        return None, True
    best, best_score = None, 0
    for entry in load_faq():
        score = sum(1 for kw in entry["keywords"] if kw in low)
        if score > best_score:
            best, best_score = entry, score
    if best:
        return best["answer"], False
    return None, True


# --------------------------------------------------------------- handler
class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def _json(self, code: int, payload: dict):
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", config.SITE_ORIGIN)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _body_json(self) -> dict:
        length = int(self.headers.get("Content-Length", 0))
        if not length:
            return {}
        try:
            data = json.loads(self.rfile.read(length).decode())
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}

    def _body_raw(self) -> bytes:
        length = int(self.headers.get("Content-Length", 0))
        return self.rfile.read(length) if length else b""

    def _is_admin(self) -> bool:
        return bool(config.ADMIN_TOKEN) and secrets.compare_digest(self.headers.get("X-Admin-Token", ""), config.ADMIN_TOKEN)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", config.SITE_ORIGIN)
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Admin-Token")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def do_GET(self):
        path = urllib.parse.urlsplit(self.path).path
        if path == "/acquista.html":
            query = urllib.parse.urlsplit(self.path).query
            paid = urllib.parse.parse_qs(query)
            target = "/receipt.html?" + query if paid.get("paid") == ["1"] and paid.get("session_id") else "/#contact"
            self.send_response(303)
            self.send_header("Location", target)
            self.end_headers()
            return
        if path == "/admin/enquiries":
            if not self._is_admin():
                return self._json(403, {"ok": False})
            with closing(db()) as conn:
                conn.row_factory = sqlite3.Row
                rows = conn.execute("SELECT * FROM enquiries ORDER BY id DESC")
                return self._json(200, {"enquiries": [dict(row) for row in rows]})
        if path.startswith("/updates/"):
            name = path.split("/updates/", 1)[1]
            f = Path(HERE, "updates", name)
            if not re.fullmatch(r"[A-Za-z0-9._-]+\.(?:json|zip)", name) or not f.is_file():
                return self._json(404, {"ok": False})
            body = f.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "application/json" if name.endswith(".json") else "application/zip")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path in ("/", "/index.html", "/technology.html", "/receipt.html", "/supporto.html", "/site.js", "/assistant.js"):
            body = Path(HERE, path.strip("/") or "index.html").read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript; charset=utf-8" if path.endswith(".js") else "text/html; charset=utf-8")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path == "/admin/subscriptions":
            if not self._is_admin():
                return self._json(403, {"ok": False})
            with closing(db()) as conn:
                conn.row_factory = sqlite3.Row
                rows = conn.execute("""SELECT o.email,p.status,p.seats,p.setup AS installation,
                    (SELECT count(*) FROM seats s WHERE s.license=p.license) AS registered_devices
                    FROM plans p JOIN orders o ON p.session=o.session_id ORDER BY o.created_at DESC""")
                return self._json(200, {"subscriptions": [dict(r) for r in rows]})
        if self.path.startswith("/order/"):
            return self._order(self.path.split("/order/", 1)[1])
        if self.path.startswith("/download/"):
            return self._download(self.path.split("/download/", 1)[1])
        if self.path.startswith("/chat/"):
            return self._chat_history(self.path.split("/chat/", 1)[1])
        if self.path == "/admin/support":
            return self._admin_support()
        if self.path == "/health":
            return self._json(200, {"ok": True})
        self._json(404, {"ok": False})

    def do_POST(self):
        if self.path == "/activate":
            with closing(db()) as conn, conn:
                result = billing.activate(conn, self._body_json())
            return self._json(200, result)
        if self.path == "/enquiries":
            return self._enquiry()
        if self.path == "/checkout":
            if not self._is_admin():
                return self._json(403, {"ok": False})
            return self._checkout()
        if self.path == "/webhook":
            return self._webhook()
        if self.path == "/chat":
            return self._chat_send()
        if self.path == "/admin/reply":
            return self._admin_reply()
        self._json(404, {"ok": False})

    # ---- cliente ----
    def _enquiry(self):
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            size = 0
        if not 0 < size <= 16384:
            return self._json(400, {"ok": False})
        if self.headers.get_content_type() != "application/json":
            return self._json(415, {"ok": False})
        data = self._body_json()
        fields = []
        for key, limit in (("name", 120), ("email", 254), ("company", 200), ("message", 2000)):
            value = data.get(key, "")
            if not isinstance(value, str) or len(value) > limit:
                return self._json(400, {"ok": False})
            fields.append(value.strip())
        if not fields[0] or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", fields[1]) or data.get("consent") is not True:
            return self._json(400, {"ok": False})
        try:
            with closing(db()) as conn, conn:
                conn.execute("INSERT INTO enquiries(name,email,company,message,created_at) VALUES(?,?,?,?,?)",
                             (*fields, time.time()))
        except sqlite3.Error:
            return self._json(503, {"ok": False})
        return self._json(201, {"ok": True})

    def _checkout(self):
        data = self._body_json()
        try:
            with closing(db()) as conn, conn:
                url = billing.checkout(conn, data.get("email"), data.get("seats"), data.get("remote_install"))
            return self._json(200, {"ok": True, "url": url})
        except ValueError as error:
            return self._json(400, {"ok": False, "reason": str(error)})
        except (OSError, RuntimeError, sqlite3.Error):
            return self._json(503, {"ok": False, "reason": "Checkout is temporarily unavailable."})

    def _webhook(self):
        payload = self._body_raw()
        if not billing.signed(payload, self.headers.get("Stripe-Signature", "")):
            return self._json(400, {"ok": False})
        try:
            with closing(db()) as conn, conn:
                billing.sync(conn, json.loads(payload))
        except (OSError, sqlite3.Error):
            return self._json(503, {"ok": False})
        except (ValueError, KeyError, TypeError):
            return self._json(400, {"ok": False})
        return self._json(200, {"ok": True})

    def _order(self, session_id: str):
        conn = db()
        row = conn.execute("SELECT status, access_token FROM orders WHERE session_id=?",
                            (session_id,)).fetchone()
        conn.close()
        if row is None:
            return self._json(404, {"ok": False, "reason": "ordine non trovato"})
        status, token = row
        if status != "paid":
            return self._json(200, {"ok": True, "paid": False})  # il sito puo' ritentare tra poco
        return self._json(200, {"ok": True, "paid": True, "access_token": token})

    def _download(self, token: str):
        conn = db()
        row = conn.execute("SELECT p.license FROM orders o LEFT JOIN plans p ON p.session=o.session_id WHERE o.access_token=? AND o.status='paid'", (token,)).fetchone()
        conn.close()
        if not row:
            return self._json(403, {"ok": False})
        try:
            body = billing.package(row[0]) if row[0] else Path(config.LEGACY_PACKAGE_ZIP_PATH).read_bytes()
        except (OSError, AttributeError):
            return self._json(503, {"ok": False, "reason": "Package unavailable."})
        self.send_response(200)
        self.send_header("Content-Type", "application/zip")
        self.send_header("Content-Disposition", 'attachment; filename="Cloak-Windows.zip"')
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _chat_history(self, token: str):
        conn = db()
        if not conn.execute("SELECT 1 FROM orders WHERE access_token=?", (token,)).fetchone():
            conn.close(); return self._json(403, {"ok": False})
        rows = conn.execute(
            "SELECT sender, text, created_at FROM messages WHERE access_token=? ORDER BY id", (token,)).fetchall()
        conn.close()
        self._json(200, {"ok": True, "messages": [{"sender": r[0], "text": r[1], "at": r[2]} for r in rows]})

    def _chat_send(self):
        data = self._body_json()
        token, text = data.get("access_token", ""), (data.get("message") or "").strip()
        conn = db()
        if not conn.execute("SELECT 1 FROM orders WHERE access_token=?", (token,)).fetchone():
            conn.close(); return self._json(403, {"ok": False, "reason": "accesso non valido"})
        now = time.time()
        conn.execute("INSERT INTO messages (access_token, sender, text, created_at) VALUES (?,?,?,?)",
                     (token, "cliente", text, now))
        answer, escalate = faq_answer(text)
        if escalate:
            reply = ("Non ho una risposta pronta per questo. Ho segnato la tua domanda: "
                     "un operatore ti rispondera' qui appena possibile.")
            conn.execute("INSERT INTO messages (access_token, sender, text, created_at, escalated) "
                         "VALUES (?,?,?,?,1)", (token, "bot", reply, now))
        else:
            reply = answer
            conn.execute("INSERT INTO messages (access_token, sender, text, created_at) VALUES (?,?,?,?)",
                         (token, "bot", reply, now))
        conn.commit(); conn.close()
        self._json(200, {"ok": True, "reply": reply, "escalated": escalate})

    # ---- amministrazione ----
    def _admin_support(self):
        if not self._is_admin():
            return self._json(403, {"ok": False})
        conn = db()
        tokens = conn.execute(
            "SELECT DISTINCT m.access_token, o.email FROM messages m JOIN orders o "
            "ON o.access_token=m.access_token WHERE m.escalated=1 AND m.resolved=0").fetchall()
        out = []
        for token, email in tokens:
            msgs = conn.execute(
                "SELECT sender, text, created_at FROM messages WHERE access_token=? ORDER BY id", (token,)).fetchall()
            out.append({"access_token": token, "email": email,
                        "messages": [{"sender": r[0], "text": r[1], "at": r[2]} for r in msgs]})
        conn.close()
        self._json(200, {"ok": True, "threads": out})

    def _admin_reply(self):
        if not self._is_admin():
            return self._json(403, {"ok": False})
        data = self._body_json()
        token, text = data.get("access_token"), data.get("message", "")
        conn = db()
        conn.execute("INSERT INTO messages (access_token, sender, text, created_at) VALUES (?,?,?,?)",
                     (token, "umano", text, time.time()))
        conn.execute("UPDATE messages SET resolved=1 WHERE access_token=? AND escalated=1", (token,))
        conn.commit(); conn.close()
        self._json(200, {"ok": True})


def main():
    httpd = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Backend negozio Cloak in ascolto su http://{HOST}:{PORT}")
    httpd.serve_forever()


if __name__ == "__main__":
    main()
