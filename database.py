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


if __name__ == "__main__":
    name = os.getenv("DB_NAME", "IconSteel")
    if sys.argv[1] == "init":
        initialize(name)
