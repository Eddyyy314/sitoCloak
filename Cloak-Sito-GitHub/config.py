import os
from pathlib import Path
HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8788"))
SITE_URL = (os.getenv("SITE_URL") or os.getenv("RENDER_EXTERNAL_URL") or f"http://127.0.0.1:{PORT}").rstrip("/") + "/"
SITE_ORIGIN = SITE_URL.rstrip("/")
STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY", "")
STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "")
ADMIN_TOKEN = os.environ.get("ADMIN_TOKEN", "")
MONTHLY_PRICE_CENTS = 1690
SETUP_FEE_CENTS = 30000
MIN_SEATS = 2
PACKAGE_ZIP_PATH = Path(__file__).with_name("customer-template.zip")
# Per il download degli ordini una tantum precedenti, indica il vecchio pacchetto.
LEGACY_PACKAGE_ZIP_PATH = Path(__file__).with_name("legacy-customer.zip")
