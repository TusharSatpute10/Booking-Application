import json
import os
import re
import sys
from datetime import date
from decimal import Decimal
from pathlib import Path

import pymssql
from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name(".env"), interpolate=False)


def connect(database, autocommit=False):
    return pymssql.connect(
        server=os.getenv("DB_HOST", "localhost"), port=os.getenv("DB_PORT", "1433"),
        user=os.environ["DB_USER"], password=os.environ["DB_PASSWORD"],
        database=database, autocommit=autocommit, login_timeout=5, timeout=10,
        as_dict=True,
    )


def initialize(name):
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]{0,127}", name):
        raise ValueError("Invalid database name")
    with connect("master", True) as db:
        cur = db.cursor()
        cur.execute("SELECT DB_ID(%s) AS id", (name,))
        if cur.fetchone()["id"] is None:
            cur.execute(f"CREATE DATABASE [{name}]")
    with connect(name) as db:
        db.cursor().execute(Path(__file__).with_name("schema.sql").read_text(encoding="utf-8"))
        db.commit()


def field(data, key, limit=200, required=True):
    value = data.get(key, "")
    if not isinstance(value, str) or (required and not value.strip()):
        raise ValueError(f"Enter a valid {key}.")
    value = value.strip()
    if len(value.encode("utf-16-le")) > limit:
        raise ValueError(f"Use at most {limit} characters for {key}.")
    return value


def entry_date(data):
    try:
        return date.fromisoformat(data.get("date", date.today().isoformat())).isoformat()
    except (TypeError, ValueError):
        raise ValueError("Choose a valid date.") from None


def booking(cur, data):
    cur.execute("""
        INSERT dbo.Bookings (party, item, qty, booked_on)
        OUTPUT inserted.id
        VALUES (%s, %s, %s, %s)
    """, (field(data, "party"), field(data, "item"), Decimal(data["qty"]), entry_date(data)))
    return {"id": cur.fetchone()["id"]}


def order(cur, data):
    key = data.get("booking")
    if not isinstance(key, str) or not re.fullmatch(r"[1-9][0-9]{0,9}", key):
        raise ValueError("Select a booking.")

    # Lock the booking until commit so competing orders see the latest balance.
    cur.execute("SELECT qty FROM dbo.Bookings WITH (UPDLOCK, HOLDLOCK) WHERE id=%s", (int(key),))
    row = cur.fetchone()
    if not row:
        raise ValueError("Booking not found.")
    cur.execute("SELECT SUM(qty) AS total FROM dbo.Orders WHERE booking_id=%s", (int(key),))
    pending = row["qty"] - (cur.fetchone()["total"] or 0)
    qty = Decimal(data["qty"])
    if qty > pending:
        raise ValueError(f"Order exceeds pending quantity. Only {pending:f} remaining.")
    cur.execute("""
        INSERT dbo.Orders (booking_id, qty, ordered_on, remarks)
        OUTPUT inserted.id VALUES (%s, %s, %s, %s)
    """, (int(key), qty, entry_date(data), field(data, "remarks", 500, False) or None))
    return {"id": cur.fetchone()["id"]}


def dashboard(cur, data):
    cur.execute("""
        SELECT b.id, b.party, b.item, b.qty, o.id AS order_id,
               o.qty AS order_qty, o.ordered_on
        FROM dbo.Bookings b LEFT JOIN dbo.Orders o ON o.booking_id=b.id
        ORDER BY b.id DESC, o.id DESC
    """)
    bookings, orders = {}, []
    for row in cur.fetchall():
        booking = bookings.setdefault(row["id"], {
            "id": row["id"], "party": row["party"], "item": row["item"],
            "booked": row["qty"], "ordered": Decimal(0), "pending": row["qty"]
        })
        if row["order_id"]:
            booking["ordered"] += row["order_qty"]
            booking["pending"] -= row["order_qty"]
            orders.append({"id": row["order_id"], "booking": row["id"], "party": row["party"],
                           "item": row["item"], "qty": row["order_qty"], "date": row["ordered_on"]})
    totals = {key: sum((b[key] for b in bookings.values()), Decimal(0))
              for key in ("booked", "ordered", "pending")}
    return {"bookings": list(bookings.values()), "orders": sorted(orders, key=lambda o: -o["id"]),
            "totals": totals}


if __name__ == "__main__":
    name = os.getenv("DB_NAME", "IconSteel")
    if sys.argv[1] == "init":
        initialize(name)
    else:
        try:
            action = {"booking": booking, "order": order, "dashboard": dashboard}[sys.argv[1]]
            with connect(name) as db:
                result = action(db.cursor(), json.load(sys.stdin))
                db.commit()
            print(json.dumps(result, default=str))
        except ValueError as error:
            print(json.dumps({"error": str(error)}))
