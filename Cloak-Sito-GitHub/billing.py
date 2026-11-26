"""Device activation and package delivery for existing Cloak customers."""
import io
import json
import re
import zipfile
from pathlib import Path

import config

USABLE = {"active", "trialing", "past_due"}


def init(conn):
    conn.execute("""CREATE TABLE IF NOT EXISTS plans (
        license TEXT PRIMARY KEY, session TEXT UNIQUE, subscription TEXT UNIQUE,
        seats INTEGER NOT NULL, setup INTEGER NOT NULL, status TEXT NOT NULL)""")
    conn.execute("""CREATE TABLE IF NOT EXISTS seats (
        license TEXT, device TEXT, PRIMARY KEY (license, device))""")


def activate(conn, data):
    key, device = data.get("license_id"), data.get("device_id")
    if not isinstance(key, str) or not isinstance(device, str) or not re.fullmatch(r"[a-f0-9]{32}", device):
        return {"ok": False, "reason": "Identificativi non validi."}
    conn.execute("BEGIN IMMEDIATE")
    row = conn.execute("SELECT status,seats FROM plans WHERE license=?", (key,)).fetchone()
    if not row or row[0] not in USABLE:
        return {"ok": False, "reason": "Abbonamento non attivo."}
    devices = [r[0] for r in conn.execute("SELECT device FROM seats WHERE license=? ORDER BY rowid",(key,))]
    if device not in devices and len(devices) < row[1]:
        conn.execute("INSERT INTO seats VALUES (?,?)", (key, device))
    elif device not in devices[:row[1]]:
        return {"ok": False, "reason": "Limite di postazioni raggiunto."}
    return {"ok": True, "max_devices": row[1]}


def package(license_id):
    stream = io.BytesIO(Path(config.PACKAGE_ZIP_PATH).read_bytes())
    if license_id:
        with zipfile.ZipFile(stream, "a", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("Cloak/subscription.json", json.dumps({"license_id": license_id, "url": config.SITE_ORIGIN}))
    return stream.getvalue()
