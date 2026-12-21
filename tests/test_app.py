import json
import os
import subprocess
import time
import unittest
import uuid
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from database import connect, initialize


def request(path, **data):
    body = json.dumps(data).encode() if data else None
    req = Request("http://127.0.0.1:3131/api/" + path, body,
                  {"Content-Type": "application/json"})
    try:
        with urlopen(req, timeout=20) as response:
            return json.load(response)
    except HTTPError as exc:
        if exc.code != 400:
            raise
        return json.load(exc)


class BookingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        name = "Test_" + uuid.uuid4().hex
        initialize(name)
        cls.addClassCleanup(cls.drop_database, name)
        process = subprocess.Popen(["node", "server.js"],
                                   env=dict(os.environ, PORT="3131", DB_NAME=name))
        cls.addClassCleanup(process.wait)
        cls.addClassCleanup(process.terminate)
        for _ in range(50):
            if process.poll() is not None:
                raise RuntimeError("Test server failed to start")
            try:
                with urlopen("http://127.0.0.1:3131/") as response:
                    break
            except OSError:
                time.sleep(.1)
        else:
            raise RuntimeError("Test server unavailable")
        cls.name = name

    @staticmethod
    def drop_database(name):
        with connect(autocommit=True) as db:
            db.cursor().execute(f"DROP DATABASE `{name}`")

    def test_schema(self):
        initialize(self.name)
        with connect(self.name) as db:
            cur = db.cursor(dictionary=True)
            cur.execute("SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema=DATABASE() AND LOWER(table_name) IN ('bookings','orders')")
            self.assertEqual(cur.fetchone()["n"], 2)

    def test_quantity(self):
        for value in ["0", "-1", "1.0001", ""]:
            self.assertIn("error", request("bookings", qty=value, party="ABC", item="Bar"))

    def test_booking(self):
        data = dict(party="A & B's", item="Steel", qty="10.125", date="2026-05-12")
        for key in ["party", "item", "date"]:
            self.assertIn("error", request("bookings", **{**data, key: " "}))
        first = request("bookings", **data)["id"]
        second = request("bookings", **data)["id"]
        self.assertGreater(second, first)
        with connect(self.name) as db:
            cur = db.cursor(dictionary=True)
            cur.execute("SELECT * FROM Bookings WHERE id=%s", (first,))
            row = cur.fetchone()
            self.assertEqual((row["party"], row["item"], str(row["qty"]), str(row["booked_on"])),
                             tuple(data.values()))

    def test_orders(self):
        key = str(request("bookings", party="Steel Co", item="Bar", qty="100")["id"])
        def place(qty):
            return request("orders", booking=key, qty=qty, remarks="MH 01")
        self.assertIn("error", request("orders", booking="999999", qty="1"))
        self.assertIn("error", place("0"))
        self.assertIn("id", place("40"))
        self.assertIn("60", place("61")["error"])
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(2) as pool:
            results = list(pool.map(place, ["60", "60"]))
        self.assertEqual(sum("id" in r for r in results), 1)
        self.assertIn("error", place("1"))
        dashboard = request("dashboard")
        booking = next(b for b in dashboard["bookings"] if str(b["id"]) == key)
        self.assertEqual(booking["pending"], "0.000")
        with connect(self.name) as db:
            cur = db.cursor(dictionary=True)
            cur.execute("SELECT remarks FROM Orders WHERE booking_id=%s", (int(key),))
            self.assertEqual(cur.fetchall(), [{"remarks": "MH 01"}]*2)

    def test_dashboard(self):
        from decimal import Decimal
        before = request("dashboard")["totals"]
        key = request("bookings", party="ABC", item="Coil", qty="40.125")["id"]
        for qty in ["1.125", "20"]:
            self.assertIn("id", request("orders", booking=str(key), qty=qty, date="2026-02-18"))
        data = request("dashboard")
        for field, delta in zip(("booked", "ordered", "pending"), ("40.125", "21.125", "19")):
            self.assertEqual(Decimal(data["totals"][field]) - Decimal(before[field]), Decimal(delta))
        self.assertEqual(data["bookings"][0]["pending"], "19.000")
        self.assertEqual(data["orders"][0]["date"], "2026-02-18")
        self.assertEqual(data["orders"][0]["booking"], key)
