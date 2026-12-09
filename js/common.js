// Shared helpers used by every page: header, "who are you?" picker, dates, agenda.
import { ROOMMATES, ICON_CHOICES, EVENT_CATEGORIES, PERSONAL_TYPES } from "./config.js";
import { getStore } from "./store.js";
import { classesMeet } from "./semester.js";

export { ROOMMATES };
export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

// ---------- small utils ----------
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export const pad = (n) => String(n).padStart(2, "0");
export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function parseDate(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
export function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return toDateStr(d); }
export const todayStr = () => toDateStr(new Date());

export function fmtTime(hhmm) {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? "am" : "pm"}`;
}

export function fmtLongDate(s) {
  const d = parseDate(s);
  return `${DAY_NAMES[d.getDay()]}, ${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export const roommate = (id) => ROOMMATES.find((r) => r.id === id);
export const category = (id) => EVENT_CATEGORIES.find((c) => c.id === id) || EVENT_CATEGORIES.at(-1);
export const personalType = (id) => PERSONAL_TYPES.find((c) => c.id === id) || PERSONAL_TYPES.at(-1);
export const eventEmoji = (e) => (e.kind === "shared" ? category(e.category).emoji : personalType(e.type).emoji);

export function mapsLink(building) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${building}, Gonzaga University, Spokane WA`)}`;
}

// ---------- current user ----------
const ME_KEY = "gg:me";
export const getMe = () => localStorage.getItem(ME_KEY);
export const setMe = (id) => localStorage.setItem(ME_KEY, id);

// ---------- live data ----------
// Calls cb(data) once every collection has loaded, then again on every change.
export async function watchAll(names, cb) {
  const store = await getStore();
  const data = {};
  names.forEach((n) => store.watch(n, (rows) => {
    data[n] = rows;
    if (names.every((x) => data[x])) cb({ ...data });
  }));
  return store;
}

export function iconFor(id, profiles) {
  return (profiles || []).find((p) => p.id === id)?.icon || "";
}

export function avatar(id, profiles, size = "") {
  const r = roommate(id);
  if (!r) return "";
  const icon = iconFor(id, profiles);
  return `<span class="avatar ${size}" style="--c:${r.color};--soft:${r.soft}" title="${esc(r.name)}">${icon || esc(r.name[0])}</span>`;
}

// ---------- agenda: what is each roommate doing on a day ----------
export function eventCovers(e, dateStr) {
  return dateStr >= e.start && dateStr <= (e.end || e.start);
}

export function agendaFor(dateStr, { classes = [], events = [] }) {
  const dow = parseDate(dateStr).getDay();
  const meet = classesMeet(dateStr);
  const dayEvents = events.filter((e) => eventCovers(e, dateStr))
    .sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
  const people = ROOMMATES.map((r) => ({
    roommate: r,
    classes: meet
      ? classes.filter((c) => c.roommate === r.id && (c.days || []).includes(dow))
          .sort((a, b) => a.start.localeCompare(b.start))
      : [],
    events: dayEvents.filter((e) => (e.roommates || []).includes(r.id)),
  }));
  return {
    people,
    shared: dayEvents.filter((e) => e.kind === "shared"),
    personal: dayEvents.filter((e) => e.kind !== "shared"),
  };
}

// ---------- header + picker ----------
export function renderHeader(active) {
  const header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML = `
    <div class="window-bar"><span></span><span></span><span></span><b>goller-girls.exe</b></div>
    <div class="header-inner">
      <h1><a href="index.html">Where in the world are the Goller Girls?</a></h1>
      <nav>
        <a href="index.html" class="${active === "calendar" ? "active" : ""}">📅 Calendar</a>
        <a href="day.html" class="${active === "day" ? "active" : ""}">☀️ Today</a>
        <a href="map.html" class="${active === "map" ? "active" : ""}">🗺️ Campus map</a>
        <a href="gone.html" class="${active === "gone" ? "active" : ""}">✈️ Goller Girls Gone :(</a>
      </nav>
      <button class="me-chip" id="me-chip" type="button" title="Switch roommate or icon"></button>
    </div>
    <div id="store-banner" class="store-banner" hidden></div>`;
  document.body.prepend(header);
  $("#me-chip").addEventListener("click", () => openPicker(true));
  getStore().then((s) => {
    if (s.mode === "local") {
      const b = $("#store-banner");
      b.hidden = false;
      b.innerHTML = `Saving on <b>this device only</b> for now. Add your Firebase settings in <code>js/config.js</code> so all six roommates share one calendar (see README).`;
    }
  });
  watchAll(["profiles"], ({ profiles }) => {
    lastProfiles = profiles;
    updateMeChip();
  });
  if (!getMe()) openPicker(false);
}

let lastProfiles = [];
function updateMeChip() {
  const me = getMe();
  const chip = $("#me-chip");
  if (!chip) return;
  chip.innerHTML = me ? `${avatar(me, lastProfiles)} <span>${esc(roommate(me)?.name)}</span>` : "Pick your icon";
}

export function openPicker(closable) {
  let dlg = $("#picker");
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.id = "picker";
    dlg.className = "window";
    document.body.append(dlg);
  }
  let chosen = getMe();
  const draw = () => {
    const taken = Object.fromEntries(lastProfiles.map((p) => [p.id, p.icon]));
    dlg.innerHTML = `
      <div class="window-bar"><span></span><span></span><span></span><b>hi bestie!</b></div>
      <div class="window-body">
        <h2>Which Goller Girl are you?</h2>
        <div class="picker-people">
          ${ROOMMATES.map((r) => `
            <button type="button" class="picker-person ${chosen === r.id ? "selected" : ""}" data-id="${r.id}" style="--c:${r.color};--soft:${r.soft}">
              <span class="avatar big" style="--c:${r.color};--soft:${r.soft}">${taken[r.id] || esc(r.name[0])}</span>
              <span>${esc(r.name)}</span>
            </button>`).join("")}
        </div>
        ${chosen ? `
          <h3>Pick your icon</h3>
          <div class="picker-icons">
            ${ICON_CHOICES.map((i) => `<button type="button" class="picker-icon ${taken[chosen] === i ? "selected" : ""}" data-icon="${i}">${i}</button>`).join("")}
          </div>` : ""}
        <div class="row end">
          ${closable ? `<button type="button" class="btn ghost" data-close>Cancel</button>` : ""}
          <button type="button" class="btn" data-done ${chosen ? "" : "disabled"}>Let's go!</button>
        </div>
      </div>`;
  };
  dlg.onclick = async (e) => {
    const person = e.target.closest(".picker-person");
    const icon = e.target.closest(".picker-icon");
    if (person) { chosen = person.dataset.id; draw(); }
    else if (icon && chosen) {
      const store = await getStore();
      await store.put("profiles", chosen, { icon: icon.dataset.icon });
      lastProfiles = [...lastProfiles.filter((p) => p.id !== chosen), { id: chosen, icon: icon.dataset.icon }];
      draw();
    } else if (e.target.closest("[data-done]") && chosen) {
      setMe(chosen); updateMeChip(); dlg.close();
      window.dispatchEvent(new CustomEvent("me-changed"));
    } else if (e.target.closest("[data-close]")) dlg.close();
  };
  dlg.oncancel = (e) => { if (!closable) e.preventDefault(); };
  draw();
  if (!dlg.open) dlg.showModal();
}
