# 🛰️ Satelit Network Monitor

![Dashboard Preview](img/image.png)

Satelit Network Monitor adalah aplikasi berbasis web ringan yang dibangun menggunakan **Python Flask** dan **Leaflet.js**. Aplikasi ini memonitor status koneksi jaringan (`ping`) antar perangkat secara real-time, lengkap dengan visualisasi topologi jaringan (Parent-Child) interaktif di atas peta satelit Google.

Aplikasi ini responsif dan nyaman digunakan baik di perangkat desktop maupun _mobile_.

---

## ✨ Fitur Utama

- **📍 Peta Topologi Interaktif:** Menggunakan Leaflet.js dengan peta satelit Google. Mendukung visualisasi hubungan perangkat utama (Parent) ke cabang (Child).
- **🟢 Animasi Aliran Data:** Jalur koneksi yang berstatus **Online** menampilkan animasi aliran data mulus (akselerasi GPU CSS). Saat **Offline**, jalur berubah merah dan putus-putus.
- **📊 Ringkasan Statistik:** Kartu statistik (Total, Online, Offline, Pending) yang dapat diklik untuk memfilter perangkat berdasarkan status.
- **🗂️ Panel Daftar Perangkat:** Daftar interaktif di sisi peta; klik item untuk memusatkan peta ke lokasi, klik alamat IP untuk membuka panel web perangkat.
- **🔒 Mode Read-Only & Admin (Lock/Unlock):** Secara default aplikasi berada dalam mode _Read-Only_. Mode admin dibuka dengan password untuk mengelola data perangkat.
- **⚡ Manajemen Koordinat Instan:** Admin menambahkan perangkat baru dengan **klik kanan** pada area peta (atau _long-press_ di HP) untuk menyalin koordinat secara otomatis ke formulir.
- **🔄 Pembaruan Real-time:** Data status diperbarui otomatis setiap 45 detik via Fetch API (AJAX) tanpa memuat ulang halaman.
- **💾 Penyimpanan Ringan:** Berbasis file **JSON**, memudahkan backup dan portabilitas.

---

## 🛠️ Teknologi yang Digunakan

- **Backend:** Python (Flask)
- **Frontend:** HTML5, CSS3, JavaScript (ES Module)
- **Maps API:** Leaflet.js (Tiles Google Global)
- **Data Storage:** JSON Format

---

## 📁 Struktur Proyek

```text
├── app.py                  # Logika utama Flask backend (Ping scheduler & REST API)
├── devices.json            # File penyimpanan data perangkat (auto-generated)
├── test_app.py             # Tes otomatis alur API (Flask test client)
├── static/
│   ├── style.css           # Desain layout gelap (Dark Mode) & animasi jalur SVG
│   └── monitor.js          # Logika peta, marker, panel perangkat, & fetch real-time
└── templates/
    └── index.html          # Halaman utama aplikasi (Jinja2 Template)
```

---

## 🚀 Menjalankan Aplikasi

```bash
uv run python app.py
```

Aplikasi berjalan di `http://127.0.0.1:5000` (default, port 5000). Password default admin: `admin123`.

---

## 🔌 API Endpoint

| Method | Endpoint                | Deskripsi                                   | Akses  |
|--------|-------------------------|---------------------------------------------|--------|
| GET    | `/`                     | Halaman utama                               | Publik |
| GET    | `/api/devices`          | Mengembalikan seluruh data perangkat (JSON) | Publik |
| POST   | `/api/login`            | Otentikasi admin                            | Publik |
| POST   | `/api/logout`           | Keluar dari mode admin                      | Admin  |
| POST   | `/api/devices`          | Menambah perangkat baru                     | Admin  |
| DELETE | `/api/devices/<id>`     | Menghapus perangkat berdasarkan ID          | Admin  |