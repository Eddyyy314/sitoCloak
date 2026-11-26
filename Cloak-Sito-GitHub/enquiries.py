from contextlib import closing
from datetime import datetime
from server import db

with closing(db()) as conn:
    rows = conn.execute("SELECT created_at, name, email, company, message FROM enquiries ORDER BY id DESC")
    count = 0
    for timestamp, name, email, company, message in rows:
        count += 1
        print(datetime.fromtimestamp(timestamp).strftime("%Y-%m-%d %H:%M"), company, name, email, sep=" | ")
        print(message, end="\n\n")
    print(f"Richieste ricevute: {count}")
