import { breakFor, classesMeet } from "./semester.js";
import { CAMPUS_CENTER, allBuildings, findBuilding, slug } from "./buildings.js";
import {
  $, esc, todayStr, addDays, fmtTime, fmtLongDate, renderHeader, watchAll, agendaFor, avatar, mapsLink,
} from "./common.js";

const params = new URLSearchParams(location.search);
const date = params.get("date") || todayStr();
const focus = params.get("building");
renderHeader("map");

$("#map-title").textContent = fmtLongDate(date);
$("#prev-day").href = `map.html?date=${addDays(date, -1)}`;
$("#next-day").href = `map.html?date=${addDays(date, 1)}`;
$("#back-day").href = `day.html?date=${date}`;
const brk = breakFor(date);
$("#map-notes").innerHTML = brk ? `<span class="tag break">🌙 ${esc(brk.label)}: no classes</span>`
  : classesMeet(date) ? "" : `<span class="tag">No classes this day</span>`;

// ---------- Leaflet map (falls back to a plain list if it can't load) ----------
const hasLeaflet = typeof window.L !== "undefined";
let map, layer;
if (hasLeaflet) {
  map = L.map("map", { scrollWheelZoom: false }).setView(CAMPUS_CENTER, 17);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);
  layer = L.layerGroup().addTo(map);
} else {
  $("#map").innerHTML = `<p class="map-fallback">The map couldn't load right now. Use the 📍 links on the right to open each building in Google Maps.</p>`;
}

let data;
let store;
let moving = null; // building being re-pinned

// Group today's classes by building: [{building, entries:[{roommate, cls}]}]
function buildingsInUse() {
  const list = allBuildings(data.buildings);
  const groups = new Map();
  agendaFor(date, data).people.forEach(({ roommate: r, classes }) => {
    classes.forEach((c) => {
      if (!c.building) return;
      const b = findBuilding(c.building, list) || { id: slug(c.building), name: c.building };
      if (!groups.has(b.id)) groups.set(b.id, { building: b, entries: [] });
      groups.get(b.id).entries.push({ r, c });
    });
  });
  return [...groups.values()].sort((a, b) => a.building.name.localeCompare(b.building.name));
}

function draw() {
  const groups = buildingsInUse();
  if (hasLeaflet) {
    layer.clearLayers();
    const bounds = [];
    groups.forEach(({ building: b, entries }) => {
      if (b.lat == null) return;
      const people = [...new Set(entries.map((e) => e.r.id))];
      const icon = L.divIcon({
        className: "pin-icon",
        html: `<div class="pin-bubble ${focus && slug(focus) === b.id ? "focus" : ""}">${people.map((id) => avatar(id, data.profiles, "small")).join("")}</div>`,
        iconSize: null,
      });
      const popup = `<b>${esc(b.name)}</b><br>${entries.map(({ r, c }) =>
        `<span style="color:${r.color}">●</span> ${esc(r.name)}: ${esc(c.name)} ${fmtTime(c.start)}–${fmtTime(c.end)}`).join("<br>")}`;
      const m = L.marker([b.lat, b.lng], { icon }).bindPopup(popup).addTo(layer);
      bounds.push([b.lat, b.lng]);
      if (focus && slug(focus) === b.id) { map.setView([b.lat, b.lng], 18); m.openPopup(); }
    });
    if (!focus && bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 18 });
  }

  $("#building-list").innerHTML = groups.length ? groups.map(({ building: b, entries }) => `
    <li class="${focus && slug(focus) === b.id ? "focus" : ""}">
      <div class="row between"><b>${esc(b.name)}</b>
        <span>
          <a class="btn small ghost" href="${mapsLink(b.name)}" target="_blank" rel="noopener">📍 Google Maps</a>
          ${hasLeaflet ? `<button class="btn small ghost" data-move="${esc(b.name)}" type="button">Move pin</button>` : ""}
        </span></div>
      ${b.lat == null ? `<div class="muted small">No pin yet. Click "Move pin" to place it.</div>` : ""}
      <ul>${entries.map(({ r, c }) => `<li>${avatar(r.id, data.profiles, "small")} ${esc(r.name)} · ${esc(c.name)} <span class="muted">${fmtTime(c.start)}–${fmtTime(c.end)}</span></li>`).join("")}</ul>
    </li>`).join("")
    : `<li class="empty">Nobody has a class with a building on this day.</li>`;
}

$("#building-list").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-move]");
  if (!btn) return;
  moving = btn.dataset.move;
  $("#move-name").textContent = moving;
  $("#move-hint").hidden = false;
  $("#map").classList.add("moving");
  $("#map").scrollIntoView({ behavior: "smooth", block: "center" });
});
$("#move-cancel").onclick = () => stopMoving();
function stopMoving() { moving = null; $("#move-hint").hidden = true; $("#map").classList.remove("moving"); }

if (hasLeaflet) {
  map.on("click", async (e) => {
    if (!moving) return;
    const name = moving;
    stopMoving();
    await store.put("buildings", slug(name), { name, lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) });
  });
}

store = await watchAll(["classes", "events", "profiles", "buildings"], (d) => { data = d; draw(); });
