"""Subscription checkout and fulfillment for the Cloak store."""
import hashlib
import hmac
import io
import json
import re
import secrets
import time
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

import config

USABLE = {"active", "trialing", "past_due"}
EVENTS = {"checkout.session.completed", "customer.subscription.created",
          "customer.subscription.updated", "customer.subscription.deleted"}


def init(conn):
    conn.execute("""CREATE TABLE IF NOT EXISTS plans (
        license TEXT PRIMARY KEY, session TEXT UNIQUE, subscription TEXT UNIQUE,
        seats INTEGER NOT NULL, setup INTEGER NOT NULL, status TEXT NOT NULL)""")
    conn.execute("""CREATE TABLE IF NOT EXISTS seats (
        license TEXT, device TEXT, PRIMARY KEY (license, device))""")


def stripe(path, fields=None):
    body = urllib.parse.urlencode(fields).encode() if fields is not None else None
    request = urllib.request.Request("https://api.stripe.com/v1/" + path, data=body,
        headers={"Authorization": "Bearer " + config.STRIPE_SECRET_KEY})
    with urllib.request.urlopen(request, timeout=8) as response:
        return json.load(response)


def checkout(conn, email, seats, setup):
    if not isinstance(email, str) or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise ValueError("Enter a valid email address.")
    if type(seats) is not int or not config.MIN_SEATS <= seats <= 999999 or type(setup) is not bool:
        raise ValueError("Check the number of seats and the installation option.")
    if not config.STRIPE_SECRET_KEY or not config.STRIPE_WEBHOOK_SECRET or not Path(config.PACKAGE_ZIP_PATH).is_file():
        raise RuntimeError("Checkout is not configured.")
    license_id = secrets.token_urlsafe(32)
    url = config.SITE_URL.rstrip("/") + "/acquista.html"
    fields = {"mode": "subscription", "customer_email": email,
        "success_url": url + "?paid=1&session_id={CHECKOUT_SESSION_ID}", "cancel_url": url,
        "subscription_data[metadata][license_id]": license_id,
        "line_items[0][price_data][currency]": "eur",
        "line_items[0][price_data][product_data][name]": "Cloak · monthly seat",
        "line_items[0][price_data][recurring][interval]": "month",
        "line_items[0][price_data][unit_amount]": config.MONTHLY_PRICE_CENTS,
        "line_items[0][quantity]": seats}
    if setup:
        fields.update({"line_items[1][price_data][currency]": "eur",
            "line_items[1][price_data][product_data][name]": "Cloak · assisted installation",
            "line_items[1][price_data][unit_amount]": config.SETUP_FEE_CENTS,
            "line_items[1][quantity]": 1})
    session = stripe("checkout/sessions", fields)
    conn.execute("INSERT INTO plans VALUES (?,?,NULL,?,?,'pending')", (license_id, session["id"], seats, setup))
    conn.execute("INSERT INTO orders(session_id,email,status,created_at) VALUES (?,?,'pending',?)",
                 (session["id"], email, time.time()))
    return session["url"]


def signed(body, header):
    if not config.STRIPE_WEBHOOK_SECRET:
        return False
    parts = [s.partition("=") for s in header.split(",")]
    timestamp = next((v for k, _, v in parts if k == "t"), "")
    if not re.fullmatch(r"[0-9]{1,12}", timestamp) or abs(time.time()-int(timestamp)) > 300:
        return False
    digest = hmac.new(config.STRIPE_WEBHOOK_SECRET.encode(), timestamp.encode()+b"."+body,
                      hashlib.sha256).hexdigest()
    return any(k == "v1" and hmac.compare_digest(digest.encode(), v.encode()) for k, _, v in parts)


def sync(conn, event):
    kind = event["type"]
    if kind not in EVENTS:
        return
    obj = event["data"]["object"]
    conn.execute("BEGIN IMMEDIATE")
    if kind == "checkout.session.completed":
        session = obj["id"]
        if obj["mode"] == "payment":
            if obj.get("payment_status") == "paid":
                conn.execute("""UPDATE orders SET status='paid', access_token=coalesce(access_token, ?)
                    WHERE session_id=? AND NOT EXISTS (SELECT 1 FROM plans WHERE session=?)""",
                    (secrets.token_urlsafe(32), session, session))
            return
        if obj["mode"] != "subscription":
            return
        plan = conn.execute("SELECT license FROM plans WHERE session=?", (session,)).fetchone()
        if not plan:
            return
        sub_id = obj["subscription"]
    else:
        key = obj.get("metadata", {}).get("license_id")
        plan = conn.execute("SELECT license FROM plans WHERE license=?", (key,)).fetchone()
        if not plan:
            return
        sub_id = obj["id"]
    sub = stripe("subscriptions/" + urllib.parse.quote(sub_id, safe=""))
    if sub["metadata"].get("license_id") != plan[0]:
        raise ValueError("Subscription mismatch")
    items = sub["items"]["data"]
    quantity = items[0]["quantity"] if len(items) == 1 else 0
    status = sub["status"]
    conn.execute("UPDATE plans SET subscription=?,status=?,seats=? WHERE license=?",
                 (sub_id, status, quantity, plan[0]))
    allowed = status in USABLE and quantity > 0
    conn.execute("""UPDATE orders SET status=?,access_token=COALESCE(access_token,?)
        WHERE session_id=(SELECT session FROM plans WHERE license=?)""",
        ("paid" if allowed else "inactive", secrets.token_urlsafe(32) if allowed else None, plan[0]))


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
