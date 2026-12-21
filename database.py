import json
import os
import re
import sys
from datetime import date
from decimal import Decimal
from pathlib import Path

import pymssql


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
        db.cursor().execute(Path("schema.sql").read_text())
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


if __name__ == "__main__":
    name = os.getenv("DB_NAME", "IconSteel")
    if sys.argv[1] == "init":
        initialize(name)
    else:
        try:
            action = {"booking": booking}[sys.argv[1]]
            with connect(name) as db:
                result = action(db.cursor(), json.load(sys.stdin))
                db.commit()
            print(json.dumps(result, default=str))
        except ValueError as error:
            print(json.dumps({"error": str(error)}))
