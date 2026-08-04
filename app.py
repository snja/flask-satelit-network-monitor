import os
import json
import platform
import subprocess
from datetime import datetime
from flask import Flask, render_template, request, session
from apscheduler.schedulers.background import BackgroundScheduler

# CONFIGURATION
JSON_FILE = "devices.json"
ADMIN_PASSWORD = "admin123"
SECRET_KEY = "kunci_rahasia_monitor_jaringan"

app = Flask(__name__)
app.secret_key = SECRET_KEY


def load_data():
    if not os.path.exists(JSON_FILE):
        return []
    try:
        with open(JSON_FILE, "r") as f:
            return json.load(f)
    except Exception as _:
        return []


def save_data(data):
    with open(JSON_FILE, "w") as f:
        json.dump(data, f, indent=4)


def ping_device(ip):
    try:
        os_name = platform.system().lower()
        if os_name == "windows":
            cmd = ["ping", "-n", "2", "-w", "2000", ip]
        else:
            cmd = ["ping", "-c", "2", "-W", "2", ip]
        res = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        return "Online" if res.returncode == 0 else "Offline"
    except Exception as e:
        print(e)
        return "Offline"


def monitor_job():
    devices = load_data()
    if not devices:
        return
    for d in devices:
        d["status"] = ping_device(d["ip"])
        d["last_check"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    save_data(devices)


scheduler = BackgroundScheduler(daemon=True)
scheduler.add_job(monitor_job, "interval", minutes=1, next_run_time=datetime.now())
scheduler.start()


# --- ROUTES ---


def is_admin():
    return session.get("is_admin", False)


@app.route("/")
def index():
    devices = load_data()
    # Secara default, jika belum login admin, is_admin = False (Read-Only)
    return render_template("index.html", devices=devices, is_admin=is_admin())


@app.route("/api/devices", methods=["GET"])
def api_devices():
    # Mengembalikan data devices terbaru dalam bentuk JSON murni
    return {"devices": load_data()}


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    if data.get("password") == ADMIN_PASSWORD:
        session["is_admin"] = True
        return {"ok": True}
    return {"error": "Kata sandi yang Anda masukkan salah."}, 401


@app.route("/api/logout", methods=["POST"])
def logout():
    session["is_admin"] = False
    return {"ok": True}


def validate_device(data):
    name = (data.get("name") or "").strip()
    ip = (data.get("ip") or "").strip()
    if not name or not ip:
        return None, "Nama perangkat dan alamat IP wajib diisi."
    try:
        lat, lng = float(data["lat"]), float(data["lng"])
    except (KeyError, TypeError, ValueError):
        return None, "Format koordinat tidak valid. Gunakan format 'lat, lng' berupa angka."
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return None, "Koordinat berada di luar rentang yang valid."
    try:
        parent_id = int(data.get("parent_id", 0))
    except (TypeError, ValueError):
        return None, "parent_id harus berupa angka."
    if parent_id < 0:
        return None, "parent_id tidak valid."
    return {
        "name": name,
        "ip": ip,
        "lat": lat,
        "lng": lng,
        "parent_id": parent_id,
    }, None


@app.route("/api/devices", methods=["POST"])
def add_device():
    if not is_admin():
        return {"error": "Anda berada dalam mode read-only. Silakan login sebagai administrator."}, 403

    device, err = validate_device(request.get_json(silent=True) or {})
    if err:
        return {"error": err}, 400

    devices = load_data()
    if device["parent_id"] and device["parent_id"] not in {d["id"] for d in devices}:
        return {"error": "Perangkat induk (parent) tidak ditemukan."}, 400

    new_device = {
        "id": max([d["id"] for d in devices]) + 1 if devices else 1,
        **device,
        "status": "Pending",
        "last_check": "-",
    }
    devices.append(new_device)
    save_data(devices)
    return {"device": new_device}, 201


@app.route("/api/devices/<int:device_id>", methods=["DELETE"])
def delete_device(device_id):
    if not is_admin():
        return {"error": "Anda berada dalam mode read-only. Silakan login sebagai administrator."}, 403

    devices = load_data()
    remaining = [d for d in devices if d["id"] != device_id]
    if len(remaining) == len(devices):
        return {"error": "Perangkat yang dimaksud tidak ditemukan."}, 404
    save_data(remaining)
    return {"ok": True}


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
