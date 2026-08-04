import json
import sys
import os

os.environ.setdefault("TEST_MODE", "1")

import app as app_module

TEST_JSON = "_test_devices.json"
app_module.JSON_FILE = TEST_JSON
if os.path.exists(TEST_JSON):
    os.remove(TEST_JSON)

client = app_module.app.test_client()
failures = []


def check(label, cond):
    if cond:
        print(f"PASS: {label}")
    else:
        failures.append(label)
        print(f"FAIL: {label}")


def seed():
    app_module.save_data(
        [
            {
                "id": 1,
                "name": "Router",
                "ip": "192.168.1.1",
                "lat": -7.0,
                "lng": 111.0,
                "parent_id": 0,
                "status": "Online",
                "last_check": "-",
            }
        ]
    )


r = client.get("/api/devices")
check("GET devices kosong -> []", r.json == {"devices": []})

r = client.post("/api/devices", json={"name": "x", "ip": "1.2.3.4", "lat": 0, "lng": 0})
check("POST tanpa admin -> 403", r.status_code == 403)

r = client.post("/api/login", json={"password": "salah"})
check("login salah -> 401", r.status_code == 401)

r = client.post("/api/login", json={"password": "admin123"})
check("login benar -> 200", r.status_code == 200 and r.json["ok"] is True)

seed()
r = client.post(
    "/api/devices",
    json={"name": "AP-1", "ip": "10.0.0.1", "lat": -7.5, "lng": 111.5, "parent_id": 1},
)
check("POST device valid -> 201", r.status_code == 201 and r.json["device"]["id"] == 2)

r = client.post(
    "/api/devices",
    json={"name": "", "ip": "x", "lat": 0, "lng": 0},
)
check("POST nama kosong -> 400", r.status_code == 400)

r = client.post(
    "/api/devices",
    json={"name": "bad", "ip": "x", "lat": 999, "lng": 0},
)
check("POST lat di luar rentang -> 400", r.status_code == 400)

r = client.post(
    "/api/devices",
    json={"name": "orphan", "ip": "x", "lat": 0, "lng": 0, "parent_id": 99},
)
check("POST parent tidak ada -> 400", r.status_code == 400)

r = client.post(
    "/api/devices",
    json={"name": "badcoords", "ip": "x", "lat": "abc", "lng": 0},
)
check("POST koordinat bukan angka -> 400", r.status_code == 400)

r = client.delete("/api/devices/2")
check("DELETE device ada -> 200", r.status_code == 200 and r.json["ok"] is True)

r = client.delete("/api/devices/2")
check("DELETE device hilang -> 404", r.status_code == 404)

r = client.post("/api/logout")
r = client.delete("/api/devices/1")
check("DELETE tanpa admin -> 403", r.status_code == 403)

os.remove(TEST_JSON)

if failures:
    print(f"\n{len(failures)} GAGAL: {failures}")
    sys.exit(1)
print("\nSemua tes lulus.")
