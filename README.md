# 🛰️ Satelit Network Monitor

![Dashboard Preview](img/image.png)

Satelit Network Monitor adalah aplikasi berbasis web lightweight yang dibangun menggunakan **Python Flask** dan **Leaflet.js**. Aplikasi ini berfungsi untuk memonitor status koneksi jaringan (`Ping`) antar perangkat secara real-time setiap menit, lengkap dengan visualisasi topologi jaringan (Parent-Child) interaktif di atas peta Google Satellite.

Aplikasi ini dirancang responsif agar nyaman digunakan baik di perangkat desktop maupun _mobile_.

---

## ✨ Fitur Utama

- **📍 Peta Topologi Interaktif:** Menggunakan Leaflet.js dengan basemap Google Satellite. Mendukung visualisasi hubungan perangkat utama (Parent) ke cabang (Child).
- **🟢 Animasi Aliran Data Smooth:** Jalur koneksi antar perangkat yang berstatus **Online** akan menampilkan animasi aliran data yang mulus (60 FPS memanfaatkan akselerasi GPU CSS). Jika perangkat **Offline**, jalur otomatis berubah menjadi merah dan putus-putus.
- **🔒 Mode Read-Only & Admin (Lock/Unlock):** Secara default aplikasi berada dalam mode _Read-Only_ untuk keamanan. Mode Admin dapat di-unlock menggunakan password untuk memanipulasi data perangkat.
- **⚡ Manajemen Koordinat Instan:** Admin dapat menambahkan perangkat baru dengan cara **klik kanan** langsung pada area peta (atau _long-press_ di HP) untuk menyalin koordinat secara otomatis ke form modal.
- **🔄 Background Auto-Refresh:** Data status pada peta dan tabel HTML diperbarui secara otomatis di latar belakang setiap 45 detik via Fetch API (AJAX) tanpa perlu memuat ulang halaman.
- **💾 Tanpa Database Berat:** Menggunakan penyimpanan berbasis file **JSON** yang ringan, mempermudah proses backup dan portabilitas aplikasi.

---

## 🛠️ Teknologi yang Digunakan

- **Backend:** Python (Flask)
- **Frontend:** HTML5, CSS3, JavaScript (ES6)
- **Maps API:** Leaflet.js (Google Maps Satellite Layers)
- **Data Storage:** JSON Format

---

## 📁 Struktur Proyek

```text
├──app.py                 # Logika utama Flask backend (Ping scheduler & API)
├── devices.json           # File penyimpanan data perangkat (Auto-generated)
├── static/
│   ├── style.css          # Desain layout gelap (Dark Mode) & animasi smooth SVG
│   └── monitor.js         # Logika inisialisasi peta, marker, & fetch data real-time
└── templates/
    └── index.html         # Halaman utama aplikasi (Jinja2 Template)
```
