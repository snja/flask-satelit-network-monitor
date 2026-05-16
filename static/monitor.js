// Membaca data yang dikirimkan dengan aman dari DOM HTML
var isAdmin = document.body.dataset.isAdmin === "true";
var mapDevicesData = JSON.parse(
  document.getElementById("map-devices-data").textContent,
);

// Tempat penyimpanan instance marker dan line Leaflet agar bisa di-update dinamis
var markerInstances = {};
var lineInstances = [];

function toggleFullMap() {
  var body = document.body;
  body.classList.toggle("full-map-mode");

  setTimeout(function () {
    map.invalidateSize();
  }, 320);
}

function openModal(modalId) {
  var m = document.getElementById(modalId);
  if (m) m.style.display = "flex";
}
function closeModal(modalId) {
  var m = document.getElementById(modalId);
  if (m) m.style.display = "none";
}

window.onclick = function (event) {
  if (event.target.classList.contains("modal-overlay")) {
    event.target.style.display = "none";
  }
};

// Inisialisasi Peta
var map = L.map("map").setView([-7.624301786861105, 111.19373772969006], 15);
L.tileLayer("https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", {
  maxZoom: 20,
  subdomains: ["mt0", "mt1", "mt2", "mt3"],
  attribution: "Google Maps",
}).addTo(map);

map.on("contextmenu", function (e) {
  if (!isAdmin) {
    L.popup()
      .setLatLng(e.latlng)
      .setContent("🔒 Mode Read-Only Aktif")
      .openOn(map);
    return;
  }
  var coords = e.latlng.lat.toFixed(6) + ", " + e.latlng.lng.toFixed(6);
  document.getElementById("coords-input").value = coords;
  openModal("addModal");
  L.popup().setLatLng(e.latlng).setContent("📍 Koordinat disalin").openOn(map);
});

// --- FUNGSI UTAMA UNTUK MENGGAMBAR ELEMEN PETA ---
function renderMapElements(devices) {
  // Bersihkan garis-garis lama
  lineInstances.forEach((line) => map.removeLayer(line));
  lineInstances = [];

  var coordsLookup = {};
  devices.forEach((d) => (coordsLookup[d.id] = [d.lat, d.lng]));

  devices.forEach(function (d) {
    var statusColor =
      d.status === "Online"
        ? "#4ade80"
        : d.status === "Offline"
          ? "#f87171"
          : "#94a3b8";

    // 1. Gambar/Update Garis Hubungan Topologi dengan Animasi Smooth
    if (d.parent_id && coordsLookup[d.parent_id]) {
      var isOnline = d.status === "Online";
      var polyline = L.polyline([coordsLookup[d.parent_id], [d.lat, d.lng]], {
        color: statusColor,
        weight: 3,
        opacity: 0.8,
        className: isOnline ? "jalur-online" : "",
        dashArray: isOnline ? null : "5, 10",
      }).addTo(map);
      lineInstances.push(polyline);
    }

    // 2. Buat atau Update Titik Objek (CircleMarker)
    if (markerInstances[d.id]) {
      markerInstances[d.id].setStyle({ fillColor: statusColor });
      markerInstances[d.id].getPopup().setContent(`
                <div style="color:#333; font-size: 14px;">
                    <b>${d.name}</b><br>IP: ${d.ip}<br>
                    Status: <span style="color:${statusColor}">${d.status}</span><br>
                    ${isAdmin ? `<hr style="border:0; border-top:1px solid #eee"><a href="/delete/${d.id}" style="color:red; font-weight:bold; text-decoration:none;">Hapus</a>` : ""}
                </div>
            `);
    } else {
      var marker = L.circleMarker([d.lat, d.lng], {
        radius: 10,
        fillColor: statusColor,
        color: "#fff",
        weight: 2,
        fillOpacity: 1,
      }).bindPopup(`
                <div style="color:#333; font-size: 14px;">
                    <b>${d.name}</b><br>IP: ${d.ip}<br>
                    Status: <span style="color:${statusColor}">${d.status}</span><br>
                    ${isAdmin ? `<hr style="border:0; border-top:1px solid #eee"><a href="/delete/${d.id}" style="color:red; font-weight:bold; text-decoration:none;">Hapus</a>` : ""}
                </div>
            `);
      marker.addTo(map);
      markerInstances[d.id] = marker;
    }
  });
}

// --- REALTIME REFRESH MENGGUNAKAN BACKGROUND AJAX ---
function updateDataSecaraOtomatis() {
  fetch("/api/devices")
    .then((response) => response.json())
    .then((data) => {
      var devices = data.devices;

      renderMapElements(devices);

      devices.forEach((d) => {
        var row = document.getElementById(`device-row-${d.id}`);
        if (row) {
          var statusSpan = row.querySelector(".status-text");
          var timeTd = row.querySelector(".time-text");

          if (statusSpan) {
            statusSpan.innerText = d.status;
            statusSpan.className = `${d.status} status-text`;
          }
          if (timeTd) {
            timeTd.innerText = d.last_check;
          }
        }
      });
      console.log("Data jaringan berhasil diperbarui.");
    })
    .catch((err) => console.error("Gagal memperbarui data:", err));
}

// Gambar peta awal
renderMapElements(mapDevicesData);

// Sesuaikan view agar semua marker terlihat di awal
if (mapDevicesData.length > 0) {
  var group = L.featureGroup(Object.values(markerInstances));
  map.fitBounds(group.getBounds(), { padding: [30, 30], maxZoom: 18 });
}

// Jalankan refresh setiap 45 detik
setInterval(updateDataSecaraOtomatis, 45000);
