const STORAGE_KEY = "kroegentocht-brugge-v1";
const BRUGGE = [51.2085, 3.2250];

// ---------- State ----------
function defaultState() {
  return {
    bars: DEFAULT_BARS.map((b) => ({ ...b, status: "todo" })),
    players: [],
    openId: null,
  };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.bars)) return saved;
  } catch (_) { /* corrupt opslag: begin opnieuw */ }
  return defaultState();
}

let state = loadState();
let pendingCustomId = null; // eigen kroeg die nog een locatie op de kaart nodig heeft

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render();
}

// ---------- Helpers ----------
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const random = (arr) => arr[Math.floor(Math.random() * arr.length)];

function navUrl(bar) {
  const dest = bar.lat != null ? `${bar.lat},${bar.lng}` : encodeURIComponent(`${bar.name}, ${bar.address}, Brugge`);
  return `https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=${dest}`;
}

function nextBar() {
  return state.bars.find((b) => b.status === "todo");
}

// ---------- Kaart ----------
let map = null;
let markerLayer = null;
let routeLine = null;

function initMap() {
  if (typeof L === "undefined") {
    $("#map").innerHTML = '<div class="map-fallback">Kaart kon niet laden (geen internet?). De route en navigatieknoppen werken nog wel.</div>';
    return;
  }
  map = L.map("map").setView(BRUGGE, 15);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
  }).addTo(map);
  markerLayer = L.layerGroup().addTo(map);

  map.on("click", (e) => {
    if (!pendingCustomId) return;
    const bar = state.bars.find((b) => b.id === pendingCustomId);
    if (bar) {
      bar.lat = e.latlng.lat;
      bar.lng = e.latlng.lng;
    }
    pendingCustomId = null;
    save();
  });

  // Toon eigen locatie als de gebruiker toestemming geeft
  if ("geolocation" in navigator) {
    let me = null;
    navigator.geolocation.watchPosition(
      (pos) => {
        const ll = [pos.coords.latitude, pos.coords.longitude];
        if (!me) {
          me = L.circleMarker(ll, { radius: 7, color: "#fff", weight: 2, fillColor: "#2a7de1", fillOpacity: 1 }).addTo(map).bindPopup("Jij bent hier");
        } else {
          me.setLatLng(ll);
        }
      },
      () => {},
      { enableHighAccuracy: true }
    );
  }
}

function renderMap() {
  if (!map) return;
  markerLayer.clearLayers();
  if (routeLine) routeLine.remove();

  const active = state.bars.filter((b) => b.status !== "skipped" && b.lat != null);
  const next = nextBar();

  active.forEach((bar) => {
    const num = state.bars.indexOf(bar) + 1;
    const color = bar.status === "done" ? "#2e7d4f" : bar === next ? "#e8b23a" : "#7a1f2b";
    const icon = L.divIcon({
      className: "",
      html: `<div style="background:${color};color:#fff;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-weight:700;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)">${num}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
    L.marker([bar.lat, bar.lng], { icon })
      .bindPopup(`<b>${esc(bar.name)}</b><br>${esc(bar.address)}<br><a href="${navUrl(bar)}" target="_blank" rel="noopener">Navigeer 🚶</a>`)
      .on("click", () => { state.openId = bar.id; save(); })
      .addTo(markerLayer);
  });

  if (active.length > 1) {
    routeLine = L.polyline(active.map((b) => [b.lat, b.lng]), { color: "#7a1f2b", weight: 3, dashArray: "6 8", opacity: 0.7 }).addTo(map);
  }
}

// ---------- Route ----------
function renderProgress() {
  const counted = state.bars.filter((b) => b.status !== "skipped");
  const done = counted.filter((b) => b.status === "done").length;
  const pct = counted.length ? Math.round((done / counted.length) * 100) : 0;
  $("#progress-bar").style.width = pct + "%";
  $("#progress-text").textContent = done === counted.length && counted.length
    ? `Alle ${done} kroegen gedaan! Proficiat 🎉`
    : `${done} van ${counted.length} kroegen gedaan`;
}

function renderNextStop() {
  const bar = nextBar();
  $("#next-stop").innerHTML = bar
    ? `<div class="card">
        <div class="label">Volgende stop</div>
        <h2>${esc(bar.name)}</h2>
        <div class="actions">
          <a class="btn" href="${navUrl(bar)}" target="_blank" rel="noopener">🚶 Navigeer</a>
          <button class="success" data-action="checkin" data-id="${bar.id}">✅ We zijn er!</button>
        </div>
      </div>`
    : "";
}

function renderStops() {
  const list = $("#stop-list");
  list.innerHTML = state.bars.map((bar, i) => {
    const open = state.openId === bar.id;
    const playerBtns = state.players.map((p, pi) =>
      `<button class="secondary small" data-action="award" data-player="${pi}">⭐ ${esc(p.name)}</button>`
    ).join("");
    return `
      <li class="stop ${bar.status} ${open ? "open" : ""}">
        <div class="stop-head" data-action="toggle" data-id="${bar.id}">
          <div class="stop-num">${bar.status === "done" ? "✓" : i + 1}</div>
          <div class="stop-title">${esc(bar.name)}<small>${esc(bar.address)}${bar.lat == null ? " · geen locatie" : ""}</small></div>
          <div>${open ? "▲" : "▼"}</div>
        </div>
        <div class="stop-body">
          ${bar.tip ? `<p>💡 ${esc(bar.tip)}</p>` : ""}
          ${bar.challenge ? `<p class="challenge">🎯 <b>Opdracht:</b> ${esc(bar.challenge)}</p>` : ""}
          ${bar.challenge && state.players.length ? `<p class="hint">Opdracht gewonnen? Geef een punt:</p><div class="actions">${playerBtns}</div>` : ""}
          <div class="actions">
            <a class="btn" href="${navUrl(bar)}" target="_blank" rel="noopener">🚶 Navigeer</a>
            ${bar.status === "done"
              ? `<button class="secondary" data-action="undo" data-id="${bar.id}">↩️ Niet gedaan</button>`
              : `<button class="success" data-action="checkin" data-id="${bar.id}">✅ Gedaan</button>`}
            ${bar.status === "skipped"
              ? `<button class="secondary" data-action="undo" data-id="${bar.id}">↩️ Toch doen</button>`
              : bar.status === "todo" ? `<button class="secondary" data-action="skip" data-id="${bar.id}">⏭️ Overslaan</button>` : ""}
            <button class="secondary" data-action="up" data-id="${bar.id}" ${i === 0 ? "disabled" : ""}>⬆️</button>
            <button class="secondary" data-action="down" data-id="${bar.id}" ${i === state.bars.length - 1 ? "disabled" : ""}>⬇️</button>
            ${bar.custom ? `<button class="danger" data-action="delete" data-id="${bar.id}">🗑️</button>` : ""}
          </div>
        </div>
      </li>`;
  }).join("");
}

function handleStopAction(e) {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  const idx = state.bars.findIndex((b) => b.id === el.dataset.id);
  const bar = state.bars[idx];

  switch (action) {
    case "toggle":
      state.openId = state.openId === bar.id ? null : bar.id;
      break;
    case "checkin":
      bar.status = "done";
      state.openId = bar.id;
      break;
    case "skip":
      bar.status = "skipped";
      break;
    case "undo":
      bar.status = "todo";
      break;
    case "up":
    case "down": {
      const to = action === "up" ? idx - 1 : idx + 1;
      if (to < 0 || to >= state.bars.length) return;
      [state.bars[idx], state.bars[to]] = [state.bars[to], state.bars[idx]];
      break;
    }
    case "delete":
      if (!confirm(`"${bar.name}" verwijderen?`)) return;
      state.bars.splice(idx, 1);
      break;
    case "award": {
      const p = state.players[+el.dataset.player];
      if (p) p.points++;
      el.textContent = "✔️ " + p.name;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      renderScores();
      return; // geen volledige rerender, zodat de feedback zichtbaar blijft
    }
    default:
      return;
  }
  save();
}

// ---------- Scores ----------
function renderScores() {
  const tbody = $("#score-table tbody");
  if (!state.players.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="hint">Nog geen deelnemers. Voeg je vrienden toe!</td></tr>`;
    return;
  }
  const maxPoints = Math.max(...state.players.map((p) => p.points));
  const counter = (i, key) => `
    <span class="counter">
      <button class="secondary small" data-action="dec" data-i="${i}" data-key="${key}">−</button>
      ${state.players[i][key]}
      <button class="secondary small" data-action="inc" data-i="${i}" data-key="${key}">+</button>
    </span>`;
  tbody.innerHTML = state.players.map((p, i) => `
    <tr class="${maxPoints > 0 && p.points === maxPoints ? "leader" : ""}">
      <td>${esc(p.name)}</td>
      <td>${counter(i, "beer")}</td>
      <td>${counter(i, "water")}</td>
      <td>${counter(i, "points")}</td>
      <td><button class="secondary small" data-action="remove" data-i="${i}">✕</button></td>
    </tr>`).join("");
}

function handleScoreAction(e) {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const p = state.players[+el.dataset.i];
  if (!p) return;
  switch (el.dataset.action) {
    case "inc": p[el.dataset.key]++; break;
    case "dec": p[el.dataset.key] = Math.max(0, p[el.dataset.key] - 1); break;
    case "remove":
      if (!confirm(`${p.name} verwijderen?`)) return;
      state.players.splice(+el.dataset.i, 1);
      break;
  }
  save();
}

// ---------- Spelletjes ----------
function spinRoulette() {
  const out = $("#roulette-result");
  if (!state.players.length) {
    out.textContent = "Voeg eerst deelnemers toe";
    return;
  }
  const btn = $("#roulette-btn");
  btn.disabled = true;
  let ticks = 0;
  const total = 18 + Math.floor(Math.random() * 8);
  const spin = () => {
    out.textContent = random(state.players).name;
    if (++ticks < total) {
      setTimeout(spin, 30 + ticks * 6);
    } else {
      out.textContent = "💸 " + out.textContent + "!";
      btn.disabled = false;
    }
  };
  spin();
}

function newChallenge() {
  const pool = [...GENERIC_CHALLENGES];
  if (state.players.length) {
    pool.push(`${random(state.players).name} kiest het volgende bier voor de hele groep.`);
    pool.push(`${random(state.players).name} moet de volgende kroeg binnenkomen met een speech.`);
  }
  $("#challenge-result").textContent = random(pool);
}

// ---------- Render & events ----------
function render() {
  renderProgress();
  renderNextStop();
  renderStops();
  renderScores();
  renderMap();
}

function setupEvents() {
  document.querySelectorAll("nav button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.id === "tab-" + btn.dataset.tab));
      if (btn.dataset.tab === "route" && map) setTimeout(() => map.invalidateSize(), 50);
      window.scrollTo(0, 0);
    });
  });

  $("#stop-list").addEventListener("click", handleStopAction);
  $("#next-stop").addEventListener("click", handleStopAction);
  $("#score-table").addEventListener("click", handleScoreAction);

  $("#add-player-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = e.target.name.value.trim();
    if (!name) return;
    state.players.push({ name, beer: 0, water: 0, points: 0 });
    e.target.reset();
    save();
  });

  $("#add-bar-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = "custom-" + Date.now();
    state.bars.push({
      id,
      name: e.target.name.value.trim(),
      address: e.target.address.value.trim(),
      lat: null, lng: null,
      custom: true,
      status: "todo",
    });
    pendingCustomId = id;
    e.target.reset();
    save();
    if (map) {
      $("#map").scrollIntoView({ behavior: "smooth" });
      L.popup().setLatLng(map.getCenter()).setContent("Tik op de kaart om de locatie van de nieuwe kroeg te kiezen").openOn(map);
    }
  });

  $("#roulette-btn").addEventListener("click", spinRoulette);
  $("#challenge-btn").addEventListener("click", newChallenge);
  $("#reset-btn").addEventListener("click", () => {
    if (!confirm("Route, deelnemers en scores wissen?")) return;
    state = defaultState();
    save();
  });
}

initMap();
setupEvents();
newChallenge();
render();
