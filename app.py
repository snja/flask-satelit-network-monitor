import os
import json
import platform
import subprocess
from datetime import datetime
from flask import Flask, render_template, request, redirect, session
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


@app.route("/")
def index():
    devices = load_data()
    # Secara default, jika belum login admin, is_admin = False (Read-Only)
    is_admin = session.get("is_admin", False)
    return render_template("index.html", devices=devices, is_admin=is_admin)

@app.route("/api/devices")
def api_devices():
    # Mengembalikan data devices terbaru dalam bentuk JSON murni
    return {"devices": load_data()}

@app.route("/login", methods=["POST"])
def login():
    password = request.form.get("password")
    if password == ADMIN_PASSWORD:
        session["is_admin"] = True
    return redirect("/")


@app.route("/logout")
def logout():
    session["is_admin"] = False
    return redirect("/")


@app.route("/add", methods=["POST"])
def add_device():
    if not session.get("is_admin", False):
        return "Akses Ditolak: Anda berada dalam mode Read-Only", 403

    name = request.form.get("name")
    ip = request.form.get("ip")
    coords = request.form.get("coords")
    parent_id = int(request.form.get("parent_id", 0))

    try:
        lat, lng = map(float, coords.split(","))
    except:
        return "Format koordinat salah. Harus 'lat, lng'", 400

    devices = load_data()
    new_id = max([d["id"] for d in devices]) + 1 if devices else 1

    new_device = {
        "id": new_id,
        "name": name,
        "ip": ip,
        "lat": lat,
        "lng": lng,
        "parent_id": parent_id,
        "status": "Pending",
        "last_check": "-",
    }

    devices.append(new_device)
    save_data(devices)
    return redirect("/")


@app.route("/delete/<int:device_id>")
def delete_device(device_id):
    if not session.get("is_admin", False):
        return "Akses Ditolak: Anda berada dalam mode Read-Only", 403

    devices = load_data()
    devices = [d for d in devices if d["id"] != device_id]
    save_data(devices)
    return redirect("/")


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
