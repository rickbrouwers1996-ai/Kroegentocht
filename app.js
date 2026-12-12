const STORAGE_KEY = "kroegentocht-brugge-v2";
const BRUGGE = [51.2085, 3.2250];
const ROUTE_VERSION = 2; // 2 = start om 14:00 (middagronde vóór De Halve Maan)

// ---------- State ----------
// players: [{ id, name, full, emoji, color, water, points }]
// beers:   [{ id, playerId, beer, rating, barId, time }]   (aantal 🍺 = aantal regels)
// rounds:  [{ playerId, barId, time }]                       (💸 = aantal rondjes gegeven)
// missions:{ [playerId]: { text, seen, done } }
// deck:    [cardId]  resterende kaarten (geschud), bv. "H-7" = harten 7, "JOKER-1"
// draws:   [{ id, cardId, playerId, barId, time }]  (een joker geeft recht op een extra trekking)
function defaultState() {
  return {
    bars: DEFAULT_BARS.map((b) => ({ ...b, status: "todo" })),
    players: DEFAULT_PLAYERS.map((p) => ({ ...p, water: 0, points: 0 })),
    beers: [],
    missions: {},
    deck: newDeck(),
    draws: [],
    openId: null,
    routeVersion: ROUTE_VERSION,
  };
}

// Velden die tijdens de tocht veranderen; de rest (naam, tip, ...) komt altijd uit data.js.
const BAR_DYNAMIC = ["status", "checkinTime", "challengeWinners", "time", "reserved", "choice", "autoSkipped"];

function hydrateBars(saved) {
  // Standaardstops die uit de route zijn gehaald (bv. Vlissinghe) weglaten, tenzij al bezocht.
  const kept = saved.filter((b) => b.custom || b.status === "done" || DEFAULT_BARS.some((d) => d.id === b.id));
  const bars = kept.map((b) => {
    const def = DEFAULT_BARS.find((d) => d.id === b.id);
    if (!def || b.custom) return b;
    const bar = { ...def, status: "todo" };
    BAR_DYNAMIC.forEach((k) => { if (b[k] !== undefined) bar[k] = b[k]; });
    if (bar.choice) applyFoodChoice(bar, bar.choice);
    return bar;
  });
  // Nieuwe standaardstops (bv. de etenstop) invoegen na hun voorganger
  DEFAULT_BARS.forEach((def, i) => {
    if (bars.some((b) => b.id === def.id)) return;
    const prevId = DEFAULT_BARS[i - 1]?.id;
    const at = bars.findIndex((b) => b.id === prevId);
    bars.splice(at + 1, 0, { ...def, status: "todo" });
  });
  return bars;
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.bars) && Array.isArray(saved.players)) {
      let bars = hydrateBars(saved.bars);
      // Nieuwe dagplanning: volgorde vernieuwen, maar alleen als de tocht nog niet begonnen is.
      if ((saved.routeVersion || 1) < ROUTE_VERSION && !bars.some((b) => b.status === "done")) {
        const rank = (b) => { const i = DEFAULT_BARS.findIndex((d) => d.id === b.id); return i < 0 ? 999 : i; };
        bars = bars.map((b, i) => ({ b, i })).sort((x, y) => rank(x.b) - rank(y.b) || x.i - y.i).map((x) => x.b);
      }
      return { ...defaultState(), ...saved, bars, routeVersion: ROUTE_VERSION };
    }
  } catch (_) { /* corrupte opslag: begin opnieuw */ }
  return defaultState();
}

// ---------- Etenstop ----------
function applyFoodChoice(bar, optionId) {
  const opt = FOOD_OPTIONS.find((o) => o.id === optionId);
  if (!opt) return;
  Object.assign(bar, {
    choice: opt.id,
    name: `🍽️ ${opt.name}`,
    address: opt.address,
    lat: opt.lat, lng: opt.lng,
    tip: opt.tip,
    highlight: opt.highlight,
  });
}

function chooseFood(bar, optionId) {
  applyFoodChoice(bar, optionId);
  const opt = FOOD_OPTIONS.find((o) => o.id === optionId);
  // Eten in een kroeg die ook als aparte stop op de route staat? Die stop dan overslaan.
  state.bars.forEach((b) => {
    if (b.autoSkipped && b.id !== opt.barId) { b.status = "todo"; delete b.autoSkipped; }
  });
  const dup = opt.barId && state.bars.find((b) => b.id === opt.barId);
  if (dup && dup.status === "todo") {
    dup.status = "skipped";
    dup.autoSkipped = true;
    toast(`🍽️ ${opt.name} gekozen; de aparte stop is overgeslagen`);
  } else {
    toast(`🍽️ ${opt.name} gekozen. Vergeet niet te reserveren!`);
  }
}

// ---------- Tijden ----------
function timeInfo(bar) {
  if (!bar.time) return "";
  const [h, m] = bar.time.split(":").map(Number);
  const target = new Date();
  target.setHours(h, m, 0, 0);
  const diff = Math.round((target - Date.now()) / 60000);
  let rel = "";
  if (bar.status === "todo") {
    if (diff > 0 && diff <= 180) rel = ` · nog ${fmtMin(diff)}`;
    else if (diff === 0) rel = " · nu!";
    else if (diff < 0 && diff > -90) rel = bar.reserved ? ` · ${fmtMin(-diff)} te laat!` : ` · ${fmtMin(-diff)} achter op schema`;
  }
  return `⏰ ${bar.time}${bar.reserved ? " · 📌 gereserveerd" : " · planning"}${rel}`;
}

const fmtMin = (min) => (min >= 60 ? `${Math.floor(min / 60)}u${String(min % 60).padStart(2, "0")}` : `${min} min`);
const walkMin = (a, b) => Math.max(1, Math.round((distanceKm(a, b) * 1.3) / 5 * 60));

function minutesUntil(time) {
  const [h, m] = time.split(":").map(Number);
  const t = new Date();
  t.setHours(h, m, 0, 0);
  return Math.round((t - Date.now()) / 60000);
}

// Waarschuwing als een reservering eraan komt terwijl we nog ergens anders zitten.
function reservationWarning() {
  const res = state.bars.find((b) => b.status === "todo" && b.reserved && b.time);
  if (!res || res === nextBar()) return "";
  const left = minutesUntil(res.time);
  const here = currentBar();
  const walk = here && here.lat != null && res.lat != null ? walkMin(here, res) : 10;
  const leaveIn = left - walk;
  if (left < -60 || leaveIn > 30) return "";
  const msg = leaveIn > 0
    ? `Over ${fmtMin(leaveIn)} vertrekken naar ${esc(res.name)} (reservering ${res.time}, ± ${walk} min lopen). Laatste rondje!`
    : `Nu vertrekken naar ${esc(res.name)}! Reservering om ${res.time}, ± ${walk} min lopen.`;
  return `<div class="card warning">⚠️ ${msg}
    <div class="actions"><a class="btn" href="${navUrl(res)}" target="_blank" rel="noopener">🚶 Navigeer naar ${esc(res.name)}</a></div></div>`;
}

let state = loadState();
let pendingCustomId = null; // eigen kroeg die nog een locatie op de kaart nodig heeft
let beerRating = 0;

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function save() {
  persist();
  render();
}

// ---------- Helpers ----------
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const random = (arr) => arr[Math.floor(Math.random() * arr.length)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const player = (id) => state.players.find((p) => p.id === id);
const tag = (p) => (p ? `${p.emoji} ${esc(p.name)}` : "?");
const timeStr = (t) => new Date(t).toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" });

function navUrl(bar) {
  const dest = bar.lat != null ? `${bar.lat},${bar.lng}` : encodeURIComponent(`${bar.name}, ${bar.address}, Brugge`);
  return `https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=${dest}`;
}

const nextBar = () => state.bars.find((b) => b.status === "todo");
// De kroeg waar we nu (waarschijnlijk) zitten: de laatst afgevinkte, anders de volgende.
function currentBar() {
  const done = state.bars.filter((b) => b.status === "done");
  return done.length ? done[done.length - 1] : nextBar();
}

const beersOf = (pid) => state.beers.filter((b) => b.playerId === pid).length;

function distanceKm(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

let toastTimer;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

function openModal(html) {
  $("#modal-content").innerHTML = html;
  $("#modal").hidden = false;
}
function closeModal() {
  $("#modal").hidden = true;
  $("#modal-content").innerHTML = "";
}

// ---------- Kaart ----------
let map = null, markerLayer = null, routeLine = null;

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
    if (bar) { bar.lat = e.latlng.lat; bar.lng = e.latlng.lng; }
    pendingCustomId = null;
    map.closePopup();
    toast("📍 Locatie opgeslagen");
    save();
  });

  if ("geolocation" in navigator) {
    let me = null;
    navigator.geolocation.watchPosition((pos) => {
      const ll = [pos.coords.latitude, pos.coords.longitude];
      if (!me) {
        me = L.circleMarker(ll, { radius: 7, color: "#fff", weight: 2, fillColor: "#2a7de1", fillOpacity: 1 }).addTo(map).bindPopup("Jij bent hier");
      } else {
        me.setLatLng(ll);
      }
    }, () => {}, { enableHighAccuracy: true });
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
      html: `<div class="pin" style="background:${color}">${bar.status === "done" ? "✓" : num}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
    L.marker([bar.lat, bar.lng], { icon })
      .bindPopup(`<b>${esc(bar.name)}</b><br>${esc(bar.address)}<br><a href="${navUrl(bar)}" target="_blank" rel="noopener">Navigeer 🚶</a>`)
      .on("click", () => { state.openId = bar.id; persist(); renderStops(); })
      .addTo(markerLayer);
  });

  if (active.length > 1) {
    routeLine = L.polyline(active.map((b) => [b.lat, b.lng]), { color: "#7a1f2b", weight: 3, dashArray: "6 8", opacity: 0.7 }).addTo(map);
  }
}

// ---------- Header ----------
function renderHeader() {
  $("#crew-line").innerHTML = state.players.map((p) => `<span title="${esc(p.full || p.name)}">${p.emoji}</span>`).join("");
  const counted = state.bars.filter((b) => b.status !== "skipped");
  const done = counted.filter((b) => b.status === "done").length;
  const pct = counted.length ? Math.round((done / counted.length) * 100) : 0;
  $("#progress-bar").style.width = pct + "%";
  $("#progress-text").textContent = done === counted.length && counted.length
    ? `Alle ${done} stops gedaan! Proficiat 🎉 Kijk bij Eindstand.`
    : `${done} van ${counted.length} stops · ${state.beers.length} 🍺 · ${state.draws.length} 🃏`;
}

// ---------- Route ----------
function renderNextStop() {
  const bar = nextBar();
  if (!bar) { $("#next-stop").innerHTML = reservationWarning(); return; }
  const from = currentBar() !== bar ? currentBar() : null;
  const walk = from && from.lat != null && bar.lat != null
    ? ` · ± ${walkMin(from, bar)} min lopen` : "";
  $("#next-stop").innerHTML = reservationWarning() + `
    <div class="card next">
      <div class="label">Volgende stop${walk}</div>
      <h2>${esc(bar.name)}</h2>
      ${bar.time ? `<div class="time-chip ${bar.reserved ? "reserved" : ""}">${timeInfo(bar)}</div>` : ""}
      ${bar.tip ? `<p class="hint">${esc(bar.tip)}</p>` : ""}
      ${bar.type === "food" && !bar.choice ? `<p><button class="secondary" data-action="toggle" data-id="${bar.id}">👇 Kies waar jullie eten</button></p>` : ""}
      <div class="actions">
        <a class="btn" href="${navUrl(bar)}" target="_blank" rel="noopener">🚶 Navigeer</a>
        <button class="success" data-action="checkin" data-id="${bar.id}">✅ We zijn er!</button>
      </div>
    </div>`;
}

function renderStops() {
  let lastPhase = null;
  $("#stop-list").innerHTML = state.bars.map((bar, i) => {
    const phaseHead = bar.phase && bar.phase !== lastPhase ? `<li class="phase-head">${PHASES[bar.phase] || ""}</li>` : "";
    if (bar.phase) lastPhase = bar.phase;
    const open = state.openId === bar.id;
    const won = bar.challengeWinners || [];
    const playerBtns = state.players.map((p) =>
      `<button class="small ${won.includes(p.id) ? "success" : "secondary"}" data-action="award" data-id="${bar.id}" data-player="${p.id}">${won.includes(p.id) ? "⭐" : "☆"} ${esc(p.name)}</button>`
    ).join("");
    const beersHere = state.beers.filter((b) => b.barId === bar.id).length;
    return `${phaseHead}
      <li class="stop ${bar.status} ${open ? "open" : ""}">
        <div class="stop-head" data-action="toggle" data-id="${bar.id}">
          <div class="stop-num">${bar.status === "done" ? "✓" : i + 1}</div>
          <div class="stop-title">${esc(bar.name)}${bar.time ? `<span class="time-chip small ${bar.reserved ? "reserved" : ""}">⏰ ${bar.time}${bar.reserved ? " 📌" : ""}</span>` : ""}<small>${esc(bar.address)}${bar.lat == null ? " · geen locatie" : ""}${beersHere ? ` · ${beersHere} 🍺` : ""}</small></div>
          <div>${open ? "▲" : "▼"}</div>
        </div>
        <div class="stop-body">
          ${bar.type === "food" ? renderFoodOptions(bar) : ""}
          ${bar.tip ? `<p>💡 ${esc(bar.tip)}</p>` : ""}
          <div class="time-edit">
            <label>⏰ <input type="time" value="${bar.time || ""}" data-time="${bar.id}"></label>
            <button class="small ${bar.reserved ? "success" : "secondary"}" data-action="reserve" data-id="${bar.id}">📌 ${bar.reserved ? "Gereserveerd" : "Niet gereserveerd"}</button>
          </div>
          ${bar.challenge ? `<p class="challenge">🎯 <b>Opdracht:</b> ${esc(bar.challenge)}</p>
            <p class="hint">Wie won de opdracht? (+1 ⭐, tik nogmaals om terug te draaien)</p>
            <div class="actions">${playerBtns}</div>` : ""}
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

function renderFoodOptions(bar) {
  return `<p><b>Waar eten we?</b> <span class="hint">Met z'n vijven op een weekendavond: bel vooraf om te reserveren!</span></p>
    <div class="food-options">${FOOD_OPTIONS.map((o) => `
      <button class="food-option ${bar.choice === o.id ? "chosen" : ""}" data-action="food" data-id="${bar.id}" data-option="${o.id}">
        <b>${bar.choice === o.id ? "✅ " : ""}${esc(o.name)}</b>
        <small>${esc(o.kind)} · ${esc(o.address)}</small>
      </button>`).join("")}
    </div>`;
}

function handleStopAction(e) {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  const idx = state.bars.findIndex((b) => b.id === el.dataset.id);
  const bar = state.bars[idx];
  if (!bar) return;

  switch (action) {
    case "toggle":
      state.openId = state.openId === bar.id ? null : bar.id;
      break;
    case "checkin":
      bar.status = "done";
      bar.checkinTime = Date.now();
      state.openId = bar.id;
      toast(bar.type === "food"
        ? "🍽️ Eet smakelijk! Geen kaarten tijdens het eten."
        : `🍻 Welkom in ${bar.name}! 🃏 Iedereen een kaart trekken.`);
      break;
    case "skip":
      bar.status = "skipped";
      break;
    case "food":
      chooseFood(bar, el.dataset.option);
      break;
    case "reserve":
      bar.reserved = !bar.reserved;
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
      const p = player(el.dataset.player);
      if (!p) return;
      bar.challengeWinners = bar.challengeWinners || [];
      const at = bar.challengeWinners.indexOf(p.id);
      if (at >= 0) { bar.challengeWinners.splice(at, 1); p.points = Math.max(0, p.points - 1); }
      else { bar.challengeWinners.push(p.id); p.points++; toast(`⭐ Punt voor ${p.name}`); }
      break;
    }
    default:
      return;
  }
  save();
}

// ---------- De Brugse Kaart ----------
function newDeck() {
  const deck = ["JOKER-1", "JOKER-2"];
  for (const suit of ["S", "H", "D", "C"]) {
    for (const v of ["2", "3", "4", "5", "6", "7", "8", "9", "10", "B", "V", "H", "A"]) deck.push(`${suit}-${v}`);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const SUIT_SYM = { S: "♠", H: "♥", D: "♦", C: "♣" };
function parseCard(cardId) {
  if (cardId.startsWith("JOKER")) return { value: "JOKER", suit: null, red: cardId.endsWith("1") };
  const [suit, value] = cardId.split("-");
  return { value, suit, red: suit === "H" || suit === "D" };
}
const ruleOf = (d) => CARD_RULES[parseCard(d.cardId).value];
const drawsAt = (barId) => state.draws.filter((d) => d.barId === barId);
const playerDrawsAt = (barId, pid) => drawsAt(barId).filter((d) => d.playerId === pid);
const isJoker = (d) => parseCard(d.cardId).value === "JOKER";

// Mag deze speler (nog) een kaart trekken? 1 kaart per kroeg, plus 1 extra per joker.
function canDraw(barId, pid) {
  const own = playerDrawsAt(barId, pid);
  return own.length < 1 + own.filter(isJoker).length;
}

// De kroeg waar nu kaarten getrokken worden (niet tijdens het eten).
function drawBar() {
  const bar = currentBar();
  return bar && bar.status === "done" && bar.type !== "food" ? bar : null;
}

function cardFace(cardId, size = "") {
  const c = parseCard(cardId);
  const label = c.value === "JOKER" ? "🃏" : c.value;
  const sym = c.value === "JOKER" ? "★" : SUIT_SYM[c.suit];
  return `<span class="pcard ${size} ${c.red ? "red" : "black"}"><span class="pc-val">${label}</span><span class="pc-sym">${sym}</span></span>`;
}

function drawCard(pid) {
  const bar = drawBar();
  const p = player(pid);
  if (!bar || !p || !canDraw(bar.id, pid)) return;
  if (!state.deck || !state.deck.length) {
    state.deck = newDeck();
    toast("🔀 De stok is op: nieuwe stok geschud!");
  }
  const nr = playerDrawsAt(bar.id, pid).length + 1; // 2 = kaart voor het 2e biertje (na een joker)
  const draw = { id: uid(), cardId: state.deck.pop(), playerId: pid, barId: bar.id, time: Date.now(), nr };
  state.draws.push(draw);
  save();
  showCard(draw);
}

function showCard(draw) {
  const p = player(draw.playerId);
  const r = ruleOf(draw);
  const again = isJoker(draw) && canDraw(draw.barId, draw.playerId);
  openModal(`
    <div class="card-reveal">
      <div class="hint">${tag(p)} trekt${draw.nr > 1 ? ` voor biertje ${draw.nr}` : ""}…</div>
      ${cardFace(draw.cardId, "big")}
      <h2>${r.icon} ${esc(r.name)}</h2>
      <p class="big-text">${esc(r.rule)}</p>
      <div class="actions center">
        ${again ? `<button data-modal="draw" data-id="${p.id}">🃏 Trek opnieuw</button>` : ""}
        <button class="${again ? "secondary" : ""}" data-modal="close">Proost! 🍻</button>
      </div>
    </div>`);
}

function undoDraw(drawId) {
  const d = state.draws.find((x) => x.id === drawId);
  if (!d || !confirm(`Kaart van ${player(d.playerId)?.name} terug in de stok leggen?`)) return;
  state.draws = state.draws.filter((x) => x !== d);
  state.deck.splice(Math.floor(Math.random() * (state.deck.length + 1)), 0, d.cardId);
  save();
}

function drawButton(barId, p) {
  if (!canDraw(barId, p.id)) return "";
  const nr = playerDrawsAt(barId, p.id).length + 1;
  return `<button data-action="draw" data-id="${p.id}">🃏 ${nr > 1 ? `Trek opnieuw (biertje ${nr})` : "Trek kaart"}</button>`;
}

function renderCardDraw() {
  const el = $("#card-draw");
  const bar = drawBar();
  if (!bar) {
    const cur = currentBar();
    el.innerHTML = cur && cur.status === "done" && cur.type === "food"
      ? `<p>🍽️ Tijdens het eten geen kaarten. Bij de volgende kroeg weer!</p>`
      : `<p>Check eerst in bij een kroeg (Route → ✅ <b>We zijn er!</b>), dan kan iedereen een kaart trekken.</p>`;
    return;
  }
  el.innerHTML = `
    <p class="draw-head">📍 <b>${esc(bar.name)}</b><br>
      <span class="hint">🂠 nog ${state.deck.length} ${state.deck.length === 1 ? "kaart" : "kaarten"} in de stok</span></p>
    ${state.players.map((p) => {
      const own = playerDrawsAt(bar.id, p.id);
      if (!own.length) return `
        <div class="draw-row">
          <span class="draw-name">${tag(p)}</span>
          ${drawButton(bar.id, p)}
        </div>`;
      return own.map((d) => {
        const r = ruleOf(d);
        return `
        <div class="draw-row drawn" data-action="show" data-id="${d.id}">
          ${cardFace(d.cardId)}
          <div class="draw-text"><b>${tag(p)}${d.nr > 1 ? ` (biertje ${d.nr})` : ""}: ${r.icon} ${esc(r.name)}</b>
            <small>${esc(r.rule)}</small>
          </div>
          <button class="link" data-action="undo-draw" data-id="${d.id}" title="Terugleggen">↩️</button>
        </div>`;
      }).join("") + (canDraw(bar.id, p.id) ? `<div class="draw-row again"><span class="draw-name"></span>${drawButton(bar.id, p)}</div>` : "");
    }).join("")}`;
}

function renderCardRules() {
  const order = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "B", "V", "H", "A", "JOKER"];
  const label = { B: "Boer", V: "Vrouw", H: "Koning", A: "Aas", JOKER: "Joker" };
  $("#card-rules").innerHTML = `<div class="rule-list">${order.map((v) => {
    const r = CARD_RULES[v];
    return `<div class="rule-item"><span class="rule-val">${label[v] || v}</span><div><b>${r.icon} ${esc(r.name)}</b><small>${esc(r.rule)}</small></div></div>`;
  }).join("")}</div>
  <p class="extra-rule">${esc(CARD_TIP)}</p>`;
}

function renderCardHistory() {
  const bars = state.bars.filter((b) => drawsAt(b.id).length);
  $("#card-history").innerHTML = bars.length
    ? bars.slice().reverse().map((b) => `
        <div class="history-bar"><b>${esc(b.name)}</b>
          <div class="history-cards">${drawsAt(b.id).map((d) => `<span data-action="show" data-id="${d.id}">${cardFace(d.cardId, "mini")} ${player(d.playerId)?.emoji ?? ""} ${esc(ruleOf(d).name)}</span>`).join("")}</div>
        </div>`).join("")
    : `<p class="hint">Nog geen kaarten getrokken.</p>`;
}

function handleCardAction(e) {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const { action, id } = el.dataset;
  if (action === "draw") drawCard(id);
  else if (action === "undo-draw") { e.stopPropagation(); undoDraw(id); }
  else if (action === "show") { const d = state.draws.find((x) => x.id === id); if (d) showCard(d); }
  else if (action === "goto") goTab(id);
}

// "Kaarten in ..."-kaart bovenaan de route: wie welke kaart heeft in deze kroeg.
function renderNowRules() {
  const bar = drawBar();
  if (!bar) { $("#now-rules").innerHTML = ""; return; }
  const ds = drawsAt(bar.id);
  const todo = state.players.filter((p) => canDraw(bar.id, p.id));
  $("#now-rules").innerHTML = `
    <div class="card now-rules">
      <div class="label">🃏 Kaarten in ${esc(bar.name)}</div>
      ${ds.map((d) => `<div class="now-row" data-action="show" data-id="${d.id}">${cardFace(d.cardId, "mini")} ${tag(player(d.playerId))}: <b>${esc(ruleOf(d).name)}</b></div>`).join("")}
      ${todo.length ? `<p class="hint">Nog trekken: ${todo.map((p) => tag(p)).join(", ")}</p>` : ""}
      <button data-action="goto" data-id="kaarten">${todo.length ? "🃏 Kaarten trekken" : "🃏 Naar kaarten"}</button>
    </div>`;
}

// ---------- Ploeg ----------
function renderPloeg() {
  const maxPoints = Math.max(0, ...state.players.map((p) => p.points));
  const counter = (p, key, value, icon) => `
    <div class="counter">
      <span class="count-label">${icon}</span>
      <button class="secondary small" data-action="dec" data-id="${p.id}" data-key="${key}">−</button>
      <b>${value}</b>
      <button class="secondary small" data-action="inc" data-id="${p.id}" data-key="${key}">+</button>
    </div>`;

  $("#player-cards").innerHTML = state.players.map((p) => {
    const beers = beersOf(p.id);
    const needsWater = beers - p.water >= 3;
    const mission = state.missions[p.id];
    return `
      <div class="card player" style="border-left-color:${p.color}">
        <div class="player-head">
          <span class="avatar" style="background:${p.color}">${p.emoji}</span>
          <div class="player-name">${esc(p.name)}${maxPoints > 0 && p.points === maxPoints ? " 👑" : ""}
            <small>${esc(p.full && p.full !== p.name ? p.full : "")}</small></div>
          <div class="badges">
            ${needsWater ? `<span class="badge water">💧 tijd voor water!</span>` : ""}
            ${mission?.done ? `<span class="badge">🕵️ missie ✓</span>` : ""}
          </div>
        </div>
        <div class="counters">
          ${counter(p, "beer", beers, "🍺")}
          ${counter(p, "water", p.water, "💧")}
          ${counter(p, "points", p.points, "⭐")}
        </div>
        ${p.custom ? `<button class="link" data-action="remove" data-id="${p.id}">verwijderen</button>` : ""}
      </div>`;
  }).join("");
}

function addBeer(playerId, beer = "", rating = 0, abv = null) {
  state.beers.push({ id: uid(), playerId, beer, rating, abv, barId: currentBar()?.id ?? null, time: Date.now() });
}

function handlePlayerAction(e) {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const p = player(el.dataset.id);
  if (!p) return;
  const key = el.dataset.key;
  switch (el.dataset.action) {
    case "inc":
      if (key === "beer") addBeer(p.id);
      else p[key] = (p[key] || 0) + 1;
      break;
    case "dec":
      if (key === "beer") {
        // Verwijder het laatste bier van deze speler
        for (let i = state.beers.length - 1; i >= 0; i--) {
          if (state.beers[i].playerId === p.id) { state.beers.splice(i, 1); break; }
        }
      } else {
        p[key] = Math.max(0, (p[key] || 0) - 1);
      }
      break;
    case "remove":
      if (!confirm(`${p.name} verwijderen?`)) return;
      state.players = state.players.filter((x) => x !== p);
      break;
  }
  save();
}

// ---------- Bier ----------
function renderBierForm() {
  const sel = $("#beer-player");
  const prev = sel.value;
  sel.innerHTML = state.players.map((p) => `<option value="${p.id}">${p.emoji} ${esc(p.name)}</option>`).join("");
  if (prev && player(prev)) sel.value = prev;

  const named = state.beers.map((b) => b.beer).filter(Boolean);
  const all = [...new Set([...named, ...BEER_SUGGESTIONS])];
  $("#beer-list").innerHTML = all.map((b) => `<option value="${esc(b)}">`).join("");
  renderStars();
}

function renderStars() {
  $("#beer-stars").innerHTML = [1, 2, 3, 4, 5].map((n) =>
    `<button type="button" data-star="${n}" class="${n <= beerRating ? "on" : ""}">★</button>`
  ).join("") + `<span class="hint">${beerRating ? beerRating + "/5" : "geef een score"}</span>`;
}

function renderBier() {
  // Ongebruikte "snelle" bieren (zonder naam) tellen mee voor 🍺 maar niet in het logboek.
  const named = state.beers.filter((b) => b.beer);
  const groups = {};
  named.forEach((b) => {
    const key = b.beer.trim().toLowerCase();
    groups[key] = groups[key] || { name: b.beer.trim(), ratings: [], count: 0 };
    groups[key].count++;
    if (b.rating) groups[key].ratings.push(b.rating);
  });
  const top = Object.values(groups)
    .filter((g) => g.ratings.length)
    .map((g) => ({ ...g, avg: g.ratings.reduce((a, c) => a + c, 0) / g.ratings.length }))
    .sort((a, b) => b.avg - a.avg || b.count - a.count)
    .slice(0, 10);
  $("#top-beers").innerHTML = top.length
    ? top.map((g, i) => `<li><span class="rank">${i + 1}</span> <b>${esc(g.name)}</b> <span class="hint">${"★".repeat(Math.round(g.avg))} ${g.avg.toFixed(1)} · ${g.count}×</span></li>`).join("")
    : `<li class="hint">Nog niets beoordeeld. Log je eerste bier hierboven!</li>`;

  const barName = (id) => state.bars.find((b) => b.id === id)?.name ?? "";
  $("#beer-log").innerHTML = named.length
    ? named.slice().reverse().map((b) => `
        <li>
          <div><b>${esc(b.beer)}</b>${b.abv ? ` <span class="hint">${b.abv}%</span>` : ""} ${b.rating ? `<span class="stars-inline">${"★".repeat(b.rating)}</span>` : ""}
            <small class="hint">${tag(player(b.playerId))} · ${esc(barName(b.barId))} · ${timeStr(b.time)}</small></div>
          <button class="link" data-action="del-beer" data-id="${b.id}">✕</button>
        </li>`).join("")
    : `<li class="hint">Leeg. Bieren die je via + telt, staan hier niet (die hebben geen naam).</li>`;
}

function submitBeer(e) {
  e.preventDefault();
  const f = e.target;
  const name = f.beer.value.trim();
  if (!name) return;
  const pid = f.player.value;
  const abv = parseFloat(f.abv.value) || null;
  // Was er een anoniem bier (via +) van deze speler in deze kroeg? Vul dat in i.p.v. dubbel tellen.
  const barId = currentBar()?.id ?? null;
  const anon = [...state.beers].reverse().find((b) => b.playerId === pid && !b.beer && b.barId === barId);
  if (anon) { anon.beer = name; anon.rating = beerRating; anon.abv = abv; }
  else addBeer(pid, name, beerRating, abv);
  f.beer.value = "";
  f.abv.value = "";
  beerRating = 0;
  toast(`📝 ${name} gelogd voor ${player(pid).name}`);
  save();
}

// ---------- Spel ----------
function renderMissions() {
  const anyAssigned = state.players.some((p) => state.missions[p.id]);
  if (!anyAssigned) {
    $("#missions").innerHTML = `<button id="deal-missions">🎴 Deel missies uit</button>`;
    return;
  }
  $("#missions").innerHTML = state.players.map((p) => {
    const m = state.missions[p.id];
    if (!m) return `<div class="mission-row">${tag(p)} <span class="hint">geen missie</span></div>`;
    return `
      <div class="mission-row">
        <span>${tag(p)}</span>
        ${m.done
          ? `<span class="badge">✅ voltooid</span>`
          : `<span class="actions">
               <button class="secondary small" data-action="show-mission" data-id="${p.id}">👀 Bekijk</button>
               <button class="success small" data-action="done-mission" data-id="${p.id}">Voltooid</button>
             </span>`}
      </div>`;
  }).join("") + `<button class="link" data-action="redeal">🔄 Nieuwe missies uitdelen</button>`;
}

function dealMissions() {
  const pool = [...SECRET_MISSIONS].sort(() => Math.random() - 0.5);
  state.missions = {};
  state.players.forEach((p, i) => { state.missions[p.id] = { text: pool[i % pool.length], done: false }; });
  save();
  toast("🎴 Missies uitgedeeld. Niet spieken!");
}

function handleMissionAction(e) {
  const el = e.target.closest("button");
  if (!el) return;
  if (el.id === "deal-missions") return dealMissions();
  const action = el.dataset.action;
  if (action === "redeal") {
    if (confirm("Nieuwe missies uitdelen? De huidige vervallen (punten blijven).")) dealMissions();
    return;
  }
  const p = player(el.dataset.id);
  const m = p && state.missions[p.id];
  if (!m) return;
  if (action === "show-mission") {
    openModal(`
      <h2>${tag(p)}</h2>
      <p>Alleen <b>${esc(p.name)}</b> mag dit zien. Ben jij ${esc(p.name)}?</p>
      <div class="actions"><button data-modal="reveal" data-id="${p.id}">Ja, toon mijn missie</button>
      <button class="secondary" data-modal="close">Nee</button></div>`);
  } else if (action === "done-mission") {
    if (!confirm(`Heeft ${p.name} de missie echt voltooid? De groep beslist!`)) return;
    m.done = true;
    p.points += 3;
    save();
    openModal(`<h2>🕵️ Missie onthuld</h2><p>${tag(p)} had als missie:</p><p class="challenge">${esc(m.text)}</p><p>+3 ⭐</p>
      <button data-modal="close">Sluiten</button>`);
  }
}

function handleModal(e) {
  if (e.target.id === "modal") return closeModal();
  const el = e.target.closest("[data-modal]");
  if (!el) return;
  if (el.dataset.modal === "close") return closeModal();
  if (el.dataset.modal === "draw") { closeModal(); return drawCard(el.dataset.id); }
  if (el.dataset.modal === "reveal") {
    const p = player(el.dataset.id);
    openModal(`<h2>🤫 Missie van ${esc(p.name)}</h2><p class="challenge big-text">${esc(state.missions[p.id].text)}</p>
      <button data-modal="close">Onthouden, sluiten</button>`);
  }
}

function spinRoulette() {
  const out = $("#roulette-result");
  if (!state.players.length) { out.textContent = "Voeg eerst deelnemers toe"; return; }
  const btn = $("#roulette-btn");
  btn.disabled = true;
  let ticks = 0;
  const total = 18 + Math.floor(Math.random() * 8);
  let pick;
  const spin = () => {
    pick = random(state.players);
    out.textContent = `${pick.emoji} ${pick.name}`;
    if (++ticks < total) setTimeout(spin, 30 + ticks * 6);
    else { out.textContent = `👉 ${pick.emoji} ${pick.name}!`; btn.disabled = false; }
  };
  spin();
}

function newChallenge() {
  const pool = [...GENERIC_CHALLENGES];
  if (state.players.length >= 2) {
    const [a, b] = [...state.players].sort(() => Math.random() - 0.5);
    pool.push(`${a.name} kiest het volgende bier voor ${b.name}.`);
    pool.push(`${a.name} en ${b.name}: wie het eerst zijn glas leeg heeft (water mag ook 😉) krijgt een punt.`);
    pool.push(`${a.name} houdt een speech van 30 seconden over ${b.name}.`);
    pool.push(`${a.name} moet de volgende kroeg als eerste binnenkomen en de groep aankondigen.`);
  }
  if (state.players.some((p) => p.id === "nick-l") && state.players.some((p) => p.id === "nick-m")) {
    pool.push("Nick-duel! Nick L. en Nick M. doen steen-papier-schaar. De verliezer haalt een rondje water.");
  }
  $("#challenge-result").textContent = random(pool);
}

// ---------- Overzicht kopiëren (voor de groepsapp) ----------
function overviewText() {
  const lines = ["🍺 *Kroegentocht Brugge*", state.players.map((p) => `${p.emoji} ${p.name}`).join(" · "), ""];
  let phase = null, nr = 0;
  state.bars.forEach((b) => {
    if (b.status === "skipped") return;
    if (b.phase && b.phase !== phase) {
      phase = b.phase;
      lines.push("", `*${PHASES[phase]}*`);
    }
    nr++;
    const time = b.time ? `${b.time}${b.reserved ? " 📌" : ""} ` : "";
    if (b.type === "food" && !b.choice) {
      lines.push(`${nr}. ${time}🍽️ *Avondeten* (nog te kiezen):`);
      FOOD_OPTIONS.forEach((o) => {
        lines.push(`   • *${o.name}*, ${o.address}`);
        lines.push(`     ✨ ${o.kind}: ${o.highlight.charAt(0).toLowerCase()}${o.highlight.slice(1)}`);
      });
    } else {
      lines.push(`${nr}. ${time}*${b.name.replace(/^🍽️ /, "🍽️ ")}*${b.reserved ? " (gereserveerd)" : ""}`);
      lines.push(`   📍 ${b.address}`);
      if (b.highlight) lines.push(`   ✨ ${b.highlight}`);
    }
  });
  lines.push("", "📌 = gereserveerd · andere tijden zijn een richtlijn");
  return lines.join("\n").replace(/\n{3,}/g, "\n\n");
}

async function copyOverview() {
  const text = overviewText();
  try {
    await navigator.clipboard.writeText(text);
    toast("📋 Overzicht gekopieerd, plak het in de groepsapp");
  } catch (_) {
    // Geen klembord-toegang: toon de tekst om zelf te selecteren
    openModal(`<h2>📋 Overzicht</h2><textarea class="copy-area" readonly>${esc(text)}</textarea>
      <p class="hint">Houd de tekst ingedrukt om te kopiëren.</p><button data-modal="close">Sluiten</button>`);
    const ta = document.querySelector(".copy-area");
    ta.focus();
    ta.select();
  }
}

// ---------- Delen ----------
// Vaste kroeg- en spelergegevens staan al in data.js; stuur alleen wat veranderd is mee.
function compactState() {
  const slimBar = (b) => {
    if (b.custom) return b;
    const slim = { id: b.id };
    BAR_DYNAMIC.forEach((k) => { if (b[k] !== undefined) slim[k] = b[k]; });
    return slim;
  };
  const slimPlayer = (p) => (p.custom ? p : { id: p.id, water: p.water, points: p.points });
  return { ...state, openId: null, bars: state.bars.map(slimBar), players: state.players.map(slimPlayer) };
}

function expandState(s) {
  const fullPlayer = (p) => {
    const def = DEFAULT_PLAYERS.find((d) => d.id === p.id);
    return def ? { ...def, ...p } : p;
  };
  return { ...defaultState(), ...s, bars: hydrateBars(s.bars), players: s.players.map(fullPlayer) };
}

function encodeState() {
  const json = JSON.stringify(compactState());
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeState(str) {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function shareState() {
  const url = `${location.origin}${location.pathname}#stand=${encodeState()}`;
  const text = "🍺 Stand van de kroegentocht in Brugge";
  try {
    if (navigator.share) { await navigator.share({ title: "Kroegentocht Brugge", text, url }); return; }
    await navigator.clipboard.writeText(url);
    toast("🔗 Link gekopieerd, plak hem in de groepsapp");
  } catch (err) {
    if (err?.name !== "AbortError") prompt("Kopieer deze link:", url);
  }
}

function importFromHash() {
  const m = location.hash.match(/stand=([^&]+)/);
  if (!m) return;
  history.replaceState(null, "", location.pathname + location.search);
  try {
    const incoming = decodeState(m[1]);
    if (!Array.isArray(incoming.bars) || !Array.isArray(incoming.players)) throw new Error("ongeldig");
    if (confirm("Gedeelde stand gevonden. Deze stand overnemen? (je huidige stand op dit toestel wordt vervangen)")) {
      state = expandState(incoming);
      persist();
      setTimeout(() => toast("✅ Stand overgenomen"), 300);
    }
  } catch (_) {
    alert("Deze link bevat geen geldige stand.");
  }
}

// ---------- Eindstand ----------
function renderEind() {
  const done = state.bars.filter((b) => b.status === "done");
  let km = 0;
  for (let i = 1; i < done.length; i++) {
    if (done[i - 1].lat != null && done[i].lat != null) km += distanceKm(done[i - 1], done[i]) * 1.3;
  }
  const totalWater = state.players.reduce((a, p) => a + p.water, 0);
  const distinct = new Set(state.beers.filter((b) => b.beer).map((b) => b.beer.trim().toLowerCase())).size;
  const stat = (n, label) => `<div class="stat"><b>${n}</b><span>${label}</span></div>`;
  $("#stats").innerHTML =
    stat(done.length, "kroegen") +
    stat(state.beers.length, "bieren") +
    stat(distinct, "verschillende") +
    stat(state.draws.length, "kaarten getrokken") +
    stat(totalWater, "glazen water") +
    stat(km.toFixed(1), "km gelopen (±)");

  const avgRating = (pid) => {
    const r = state.beers.filter((b) => b.playerId === pid && b.rating).map((b) => b.rating);
    return r.length ? r.reduce((a, c) => a + c, 0) / r.length : 0;
  };
  const distinctOf = (pid) => new Set(state.beers.filter((b) => b.playerId === pid && b.beer).map((b) => b.beer.toLowerCase())).size;

  // Kaartstatistieken per speler
  const cardCount = (pid, pred) => state.draws.filter((d) => d.playerId === pid && pred(d)).length;
  const awards = [
    { icon: "👑", title: "Koning van Brugge", desc: "meeste punten", score: (p) => p.points },
    { icon: "🍺", title: "Dorstige Duivel", desc: "meeste bieren", score: (p) => beersOf(p.id) },
    { icon: "🍀", title: "Geluksvogel", desc: "meeste jokers en azen", score: (p) => cardCount(p.id, (d) => ["JOKER", "A"].includes(parseCard(d.cardId).value)) },
    { icon: "🤴", title: "Koningsbloed", desc: "vaakst koning", score: (p) => cardCount(p.id, (d) => parseCard(d.cardId).value === "H") },
    { icon: "🤢", title: "Kutbierkampioen", desc: "meeste kutbieren", score: (p) => cardCount(p.id, (d) => parseCard(d.cardId).value === "6") },
    { icon: "💧", title: "Waterkampioen", desc: "meeste glazen water", score: (p) => p.water },
    { icon: "🧐", title: "Bierkenner", desc: "meeste verschillende bieren gelogd", score: (p) => distinctOf(p.id) },
    { icon: "😍", title: "Optimist", desc: "hoogste gemiddelde beoordeling", score: avgRating, fmt: (v) => v.toFixed(1) + " ★" },
    { icon: "🕵️", title: "Meesterspion", desc: "geheime missie voltooid", score: (p) => (state.missions[p.id]?.done ? 1 : 0), fmt: () => "✓" },
  ];

  $("#awards").innerHTML = awards.map((a) => {
    const scores = state.players.map((p) => ({ p, v: a.score(p) }));
    const max = Math.max(0, ...scores.map((s) => s.v));
    const winners = max > 0 ? scores.filter((s) => s.v === max).map((s) => tag(s.p)) : [];
    return `
      <div class="award">
        <div class="award-icon">${a.icon}</div>
        <div><b>${a.title}</b> <span class="hint">${a.desc}</span>
          <div>${winners.length ? `${winners.join(", ")} <span class="hint">(${a.fmt ? a.fmt(max) : max})</span>` : `<span class="hint">nog niemand</span>`}</div>
        </div>
      </div>`;
  }).join("");
}

// ---------- Render & events ----------
function render() {
  renderHeader();
  renderNextStop();
  renderStops();
  renderMap();
  renderPloeg();
  renderBierForm();
  renderBier();
  renderMissions();
  renderNowRules();
  renderCardDraw();
  renderCardHistory();
  renderEind();
}

function goTab(name) {
  document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.id === "tab-" + name));
  if (name === "route" && map) setTimeout(() => map.invalidateSize(), 50);
  window.scrollTo(0, 0);
}

function setupEvents() {
  document.querySelectorAll("nav button").forEach((btn) => {
    btn.addEventListener("click", () => goTab(btn.dataset.tab));
  });
  ["#card-draw", "#card-history", "#now-rules"].forEach((sel) => $(sel).addEventListener("click", handleCardAction));

  $("#stop-list").addEventListener("click", handleStopAction);
  $("#next-stop").addEventListener("click", handleStopAction);
  $("#stop-list").addEventListener("change", (e) => {
    const id = e.target.dataset.time;
    const bar = id && state.bars.find((b) => b.id === id);
    if (!bar) return;
    bar.time = e.target.value || undefined;
    save();
  });
  $("#player-cards").addEventListener("click", handlePlayerAction);
  $("#beer-form").addEventListener("submit", submitBeer);
  $("#beer-stars").addEventListener("click", (e) => {
    const s = e.target.closest("[data-star]");
    if (!s) return;
    beerRating = +s.dataset.star === beerRating ? 0 : +s.dataset.star;
    renderStars();
  });
  $("#beer-log").addEventListener("click", (e) => {
    const el = e.target.closest("[data-action=del-beer]");
    if (!el || !confirm("Dit bier uit het logboek verwijderen?")) return;
    state.beers = state.beers.filter((b) => b.id !== el.dataset.id);
    save();
  });
  $("#missions").addEventListener("click", handleMissionAction);
  const beerForm = $("#beer-form");
  beerForm.beer.addEventListener("input", () => {
    const abv = BEER_ABV[beerForm.beer.value.trim().toLowerCase()];
    if (abv) beerForm.abv.value = abv;
  });
  $("#modal").addEventListener("click", handleModal);

  $("#add-player-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = e.target.name.value.trim();
    if (!name) return;
    const emojis = ["🐯", "🐸", "🐼", "🦉", "🐙", "🦄"];
    state.players.push({ id: "p-" + uid(), name, full: name, emoji: random(emojis), color: "#6b4c9a", water: 0, points: 0, custom: true });
    e.target.reset();
    save();
  });

  $("#add-bar-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = "custom-" + uid();
    state.bars.push({
      id, name: e.target.name.value.trim(), address: e.target.address.value.trim(),
      lat: null, lng: null, custom: true, status: "todo",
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
  $("#share-btn").addEventListener("click", shareState);
  $("#copy-overview").addEventListener("click", copyOverview);
  $("#reset-btn").addEventListener("click", () => {
    if (!confirm("Route, scores, logboek, kaarten en missies wissen?")) return;
    state = defaultState();
    save();
  });
}

setInterval(() => { renderNextStop(); renderNowRules(); }, 60000);

importFromHash();
initMap();
setupEvents();
newChallenge();
renderCardRules();
render();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
