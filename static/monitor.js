const isAdmin = document.body.dataset.isAdmin === "true";
const initialDevices = JSON.parse(
  document.getElementById("map-devices-data").textContent,
);

let devices = initialDevices;
let filterStatus = null;
let markerInstances = {};
let lineInstances = [];

const map = L.map("map", { attributionControl: false }).setView(
  [-7.624301786861105, 111.19373772969006],
  15,
);
L.tileLayer("https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}", {
  maxZoom: 20,
  subdomains: ["mt0", "mt1", "mt2", "mt3"],
}).addTo(map);

function toggleFullMap() {
  document.body.classList.toggle("full-map-mode");
  setTimeout(() => map.invalidateSize(), 320);
}

function openModal(id) {
  document.getElementById(id).style.display = "flex";
  if (id === "addModal") populateParentSelect();
}
function closeModal(id) {
  document.getElementById(id).style.display = "none";
}
function closeModals() {
  closeModal("loginModal");
  closeModal("addModal");
}

function statusColor(s) {
  return s === "Online" ? "#4ade80" : s === "Offline" ? "#f87171" : "#94a3b8";
}

function visibleDevices() {
  return filterStatus
    ? devices.filter((d) => d.status === filterStatus)
    : devices;
}

function popupContent(d) {
  const c = statusColor(d.status);
  return `
    <div style="color:#333; font-size:14px;">
      <b>${d.name}</b><br>
      IP: <a href="http://${d.ip}" target="_blank" rel="noopener" style="color:#2563eb;">${d.ip}</a><br>
      Status: <span style="color:${c}">${d.status}</span><br>
      ${isAdmin ? `<hr style="border:0; border-top:1px solid #eee"><a href="#" class="popup-delete" data-id="${d.id}" style="color:red; font-weight:bold; text-decoration:none;">Hapus</a>` : ""}
    </div>`;
}

function renderMapElements() {
  lineInstances.forEach((l) => map.removeLayer(l));
  lineInstances = [];
  Object.values(markerInstances).forEach((m) => map.removeLayer(m));
  markerInstances = {};

  const coordsLookup = {};
  devices.forEach((d) => (coordsLookup[d.id] = [d.lat, d.lng]));

  visibleDevices().forEach((d) => {
    if (d.parent_id && coordsLookup[d.parent_id]) {
      const online = d.status === "Online";
      const line = L.polyline(
        [coordsLookup[d.parent_id], [d.lat, d.lng]],
        {
          color: statusColor(d.status),
          weight: 3,
          opacity: 0.8,
          className: online ? "jalur-online" : "",
          dashArray: online ? null : "5, 10",
        },
      ).addTo(map);
      lineInstances.push(line);
    }

    const marker = L.circleMarker([d.lat, d.lng], {
      radius: 10,
      fillColor: statusColor(d.status),
      color: "#fff",
      weight: 2,
      fillOpacity: 1,
    }).bindPopup(popupContent(d));
    marker.addTo(map);
    markerInstances[d.id] = marker;
  });
}

function renderStats() {
  const counts = { Total: devices.length };
  ["Online", "Offline", "Pending"].forEach((s) => {
    counts[s] = devices.filter((d) => d.status === s).length;
  });

  const el = document.getElementById("stats");
  el.innerHTML = Object.entries(counts)
    .map(
      ([label, n]) =>
        `<button class="stat-card ${filterStatus === label ? "active" : ""}" data-stat="${label}">
          <span class="stat-num">${n}</span>
          <span class="stat-label">${label}</span>
        </button>`,
    )
    .join("");
}

function renderSidebar() {
  const list = document.getElementById("device-list");
  const count = document.getElementById("device-count");
  count.textContent = `(${visibleDevices().length})`;
  list.innerHTML = "";

  visibleDevices().forEach((d) => {
    const li = document.createElement("li");
    li.className = "device-item";
    li.innerHTML = `
      <span class="dot" style="background:${statusColor(d.status)}"></span>
      <div class="device-info">
        <span class="device-name">${d.name}</span>
        <a href="http://${d.ip}" target="_blank" rel="noopener" class="device-ip">${d.ip}</a>
      </div>
      <span class="device-status ${d.status}">${d.status}</span>
      ${isAdmin ? `<button class="device-del" data-del="${d.id}" title="Hapus">Hapus</button>` : ""}
    `;
    li.addEventListener("click", (e) => {
      if (e.target.closest("a") || e.target.closest(".device-del")) return;
      map.setView([d.lat, d.lng], 20);
      const marker = markerInstances[d.id];
      if (marker) marker.openPopup();
    });
    list.appendChild(li);
  });
}

function refreshUI() {
  renderMapElements();
  renderStats();
  renderSidebar();
}

function updateHint() {
  document.getElementById("hint").textContent = isAdmin
    ? "Klik kanan (atau tekan lama pada perangkat seluler) pada peta untuk mengambil koordinat secara otomatis."
    : "Silakan buka kunci untuk mengelola topologi jaringan.";
}

function populateParentSelect() {
  const sel = document.getElementById("f-parent");
  sel.innerHTML = '<option value="0">Pilih Sumber</option>' +
    devices
      .map((d) => `<option value="${d.id}">${d.name}</option>`)
      .join("");
}

// --- ACTIONS (via fetch API) ---

async function login() {
  const password = document.getElementById("password-input").value;
  const res = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (res.ok) location.reload();
  else {
    const data = await res.json();
    alert(data.error || "Gagal masuk ke akun administrator.");
  }
}

async function logout() {
  await fetch("/api/logout", { method: "POST" });
  location.reload();
}

async function addDevice() {
  const err = document.getElementById("add-error");
  err.textContent = "";
  const name = document.getElementById("f-name").value.trim();
  const ip = document.getElementById("f-ip").value.trim();
  const coords = document.getElementById("f-coords").value.replace(/\s+/g, " ");
  const parts = coords.split(",").map((p) => p.trim());
  if (!name || !ip || parts.length !== 2 || parts.some((p) => !p)) {
    err.textContent = "Lengkapi nama, alamat IP, dan koordinat (lat, lng).";
    return;
  }
  const body = {
    name,
    ip,
    lat: parts[0],
    lng: parts[1],
    parent_id: document.getElementById("f-parent").value,
  };
  const res = await fetch("/api/devices", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (res.ok) {
    devices.push(data.device);
    refreshUI();
    closeModal("addModal");
    map.setView([data.device.lat, data.device.lng], 16);
  } else {
    err.textContent = data.error || "Gagal menambahkan perangkat.";
  }
}

async function deleteDevice(id) {
  if (!confirm("Hapus perangkat ini?")) return;
  const res = await fetch(`/api/devices/${id}`, { method: "DELETE" });
  if (res.ok) {
    devices = devices.filter((d) => d.id !== id);
    refreshUI();
  } else {
    const data = await res.json();
    alert(data.error || "Gagal menghapus perangkat.");
  }
}

// --- EVENT WIRING ---

document.querySelectorAll("[data-action]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const a = btn.dataset.action;
    if (a === "fullMap" || a === "exitFullMap") toggleFullMap();
    else if (a === "openLogin") openModal("loginModal");
    else if (a === "openAdd") openModal("addModal");
    else if (a === "closeLogin") closeModal("loginModal");
    else if (a === "closeAdd") closeModal("addModal");
    else if (a === "login") login();
    else if (a === "logout") logout();
    else if (a === "add") addDevice();
  });
});

document.getElementById("stats").addEventListener("click", (e) => {
  const card = e.target.closest(".stat-card");
  if (!card) return;
  filterStatus = card.dataset.stat === "Total" ? null : card.dataset.stat;
  refreshUI();
});

document.addEventListener("click", (e) => {
  const del = e.target.closest(".device-del");
  if (del) deleteDevice(Number(del.dataset.del));
  const popupDel = e.target.closest(".popup-delete");
  if (popupDel) {
    e.preventDefault();
    deleteDevice(Number(popupDel.dataset.id));
  }
});

window.addEventListener("click", (e) => {
  if (e.target.classList.contains("modal-overlay")) closeModals();
});

document.getElementById("loginModal").addEventListener("keydown", (e) => {
  if (e.key === "Enter") login();
});

map.on("contextmenu", (e) => {
  if (!isAdmin) {
    L.popup()
      .setLatLng(e.latlng)
      .setContent("Mode Baca-Saja Aktif")
      .openOn(map);
    return;
  }
  const coords = `${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)}`;
  document.getElementById("f-coords").value = coords;
  openModal("addModal");
  L.popup().setLatLng(e.latlng).setContent("Koordinat telah disalin").openOn(map);
});

async function refreshData() {
  try {
    const res = await fetch("/api/devices");
    const data = await res.json();
    devices = data.devices;
    refreshUI();
  } catch {
    console.error("Gagal memperbarui data jaringan.");
  }
}

// --- INIT ---
updateHint();
refreshUI();
if (devices.length > 0) {
  map.fitBounds(
    L.featureGroup(Object.values(markerInstances)).getBounds(),
    { padding: [30, 30], maxZoom: 18 },
  );
}
setInterval(refreshData, 45000);
