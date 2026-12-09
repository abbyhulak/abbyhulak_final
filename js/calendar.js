import { EVENT_CATEGORIES, PERSONAL_TYPES } from "./config.js";
import { SEMESTER, breakFor, milestonesFor } from "./semester.js";
import { allBuildings } from "./buildings.js";
import {
  $, $$, esc, pad, todayStr, fmtTime, MONTH_NAMES, ROOMMATES, roommate,
  getMe, renderHeader, watchAll, agendaFor, avatar, eventEmoji, category, personalType, openPicker,
} from "./common.js";

renderHeader("calendar");

// ---------- month state ----------
const params = new URLSearchParams(location.search);
let [year, month] = (() => {
  const m = params.get("month");
  if (m) return m.split("-").map(Number);
  const t = todayStr().slice(0, 7);
  return (t < SEMESTER.firstMonth || t > SEMESTER.lastMonth ? SEMESTER.firstMonth : t).split("-").map(Number);
})();

let data = { classes: [], events: [], profiles: [], buildings: [] };
let store;

function shiftMonth(n) {
  month += n;
  if (month < 1) { month = 12; year--; }
  if (month > 12) { month = 1; year++; }
  history.replaceState(null, "", `?month=${year}-${pad(month)}`);
  drawCalendar();
}
$("#prev").onclick = () => shiftMonth(-1);
$("#next").onclick = () => shiftMonth(1);
$("#today").onclick = () => { [year, month] = todayStr().split("-").map(Number); shiftMonth(0); };

// ---------- drawing ----------
function drawLegend() {
  $("#legend").innerHTML = ROOMMATES.map((r) =>
    `<span class="legend-item">${avatar(r.id, data.profiles, "small")} ${esc(r.name)}</span>`).join("") +
    `<span class="legend-item"><span class="swatch break"></span> Gonzaga break</span>`;
}

function drawCalendar() {
  $("#month-title").textContent = `${MONTH_NAMES[month - 1]} ${year}`;
  const first = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const today = todayStr();
  let html = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    .map((d) => `<div class="cal-head">${d}</div>`).join("");
  for (let i = 0; i < first.getDay(); i++) html += `<div class="cal-cell empty"></div>`;

  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${year}-${pad(month)}-${pad(d)}`;
    const brk = breakFor(ds);
    const ag = agendaFor(ds, data);
    const inClass = ag.people.filter((p) => p.classes.length);
    const chips = [
      ...ag.shared.map((e) => {
        const who = (e.roommates || []).map((id) => roommate(id)).filter(Boolean);
        const stripe = who.length ? `linear-gradient(90deg, ${who.map((r, i) =>
          `${r.color} ${(i / who.length) * 100}% ${((i + 1) / who.length) * 100}%`).join(", ")})` : "var(--ink)";
        return `<div class="chip shared" style="--stripe:${stripe}">${eventEmoji(e)} ${esc(e.title)}</div>`;
      }),
      ...ag.personal.map((e) => {
        const r = roommate(e.roommates?.[0]);
        return `<div class="chip" style="--c:${r?.color};--soft:${r?.soft}">${eventEmoji(e)} ${esc(r?.name || "")}: ${esc(e.title)}</div>`;
      }),
    ];
    const extra = chips.length > 3 ? `<div class="chip more">+${chips.length - 3} more</div>` : "";
    const notes = [brk && (brk.start === ds || d === 1) ? brk.label : "", ...milestonesFor(ds).map((m) => m.label)]
      .filter(Boolean);
    html += `
      <a class="cal-cell ${brk ? "break" : ""} ${ds === today ? "today" : ""}" href="day.html?date=${ds}" title="${esc(brk?.label || "")}">
        <span class="cal-date">${d}</span>
        ${notes.map((n) => `<span class="cal-note">${esc(n)}</span>`).join("")}
        <div class="chips">${chips.slice(0, 3).join("")}${extra}</div>
        <div class="dots">${inClass.map((p) => `<i style="background:${p.roommate.color}" title="${esc(p.roommate.name)} has class"></i>`).join("")}</div>
      </a>`;
  }
  const trailing = (7 - ((first.getDay() + daysInMonth) % 7)) % 7;
  for (let i = 0; i < trailing; i++) html += `<div class="cal-cell empty"></div>`;
  $("#cal-grid").innerHTML = html;
}

// ---------- editor dialog ----------
const editor = $("#editor");
function showTab(tab) {
  $$("[data-tab]", editor).forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  $$("[data-panel]", editor).forEach((p) => (p.hidden = p.dataset.panel !== tab));
}
$$("[data-open-tab]").forEach((b) => b.addEventListener("click", () => {
  if (!getMe()) return openPicker(false);
  showTab(b.dataset.openTab);
  drawLists();
  editor.showModal();
}));
$$("[data-tab]", editor).forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
$("[data-close]", editor).onclick = () => editor.close();

$("#personal-type").innerHTML = PERSONAL_TYPES.map((t) => `<option value="${t.id}">${t.emoji} ${t.label}</option>`).join("");
$("#shared-category").innerHTML = EVENT_CATEGORIES.map((c) => `<option value="${c.id}">${c.emoji} ${c.label}</option>`).join("");
$("#shared-who").innerHTML = ROOMMATES.map((r) =>
  `<label class="who-pill" style="--c:${r.color};--soft:${r.soft}"><input type="checkbox" name="roommates" value="${r.id}"> ${esc(r.name)}</label>`).join("");

const formValues = (form) => {
  const fd = new FormData(form);
  const out = Object.fromEntries(fd.entries());
  out.days = fd.getAll("days").map(Number);
  out.roommates = fd.getAll("roommates");
  return out;
};

function fillForm(form, obj) {
  form.reset();
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === "checkbox") {
      const arr = obj[el.name] || [];
      el.checked = arr.map(String).includes(el.value);
    } else if (obj[el.name] !== undefined) el.value = obj[el.name];
  }
  form.querySelector("input:not([type=hidden])").focus();
}

$("#class-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = formValues(e.target);
  if (!v.days.length) return alertInline(e.target, "Pick at least one day.");
  if (v.end <= v.start) return alertInline(e.target, "End time should be after the start time.");
  const rec = { roommate: getMe(), name: v.name.trim(), building: v.building.trim(), start: v.start, end: v.end, days: v.days };
  v.id ? await store.put("classes", v.id, rec) : await store.add("classes", rec);
  e.target.reset();
});

$("#personal-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = formValues(e.target);
  if (v.end && v.end < v.start) return alertInline(e.target, "The end date is before the start date.");
  const rec = { kind: "personal", title: v.title.trim(), type: v.type, start: v.start, end: v.end || v.start,
    time: v.time, location: v.location.trim(), notes: v.notes.trim(), roommates: [getMe()], createdBy: getMe() };
  v.id ? await store.put("events", v.id, rec) : await store.add("events", rec);
  e.target.reset();
});

$("#shared-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = formValues(e.target);
  if (!v.roommates.length) return alertInline(e.target, "Pick who's going.");
  if (v.end && v.end < v.start) return alertInline(e.target, "The end date is before the start date.");
  const rec = { kind: "shared", title: v.title.trim(), category: v.category, start: v.start, end: v.end || v.start,
    time: v.time, location: v.location.trim(), notes: v.notes.trim(), roommates: v.roommates };
  if (!v.id) rec.createdBy = getMe();
  v.id ? await store.put("events", v.id, rec) : await store.add("events", rec);
  e.target.reset();
});

function alertInline(form, msg) {
  let p = form.querySelector(".form-error");
  if (!p) { p = document.createElement("p"); p.className = "form-error full"; form.append(p); }
  p.textContent = msg;
  setTimeout(() => p.remove(), 4000);
}

const DAY_LETTERS = ["Su", "M", "T", "W", "Th", "F", "Sa"];
const fmtRange = (e) => {
  const f = (s) => { const [, m, d] = s.split("-").map(Number); return `${m}/${d}`; };
  return e.end && e.end !== e.start ? `${f(e.start)} – ${f(e.end)}` : f(e.start);
};

function drawLists() {
  const me = getMe();
  const mine = data.classes.filter((c) => c.roommate === me).sort((a, b) => a.start.localeCompare(b.start));
  $("#class-list").innerHTML = mine.length ? mine.map((c) => `
    <li><span><b>${esc(c.name)}</b> · ${c.days.map((d) => DAY_LETTERS[d]).join("")} ${fmtTime(c.start)}–${fmtTime(c.end)}${c.building ? ` · 📍 ${esc(c.building)}` : ""}</span>
      <span><button class="btn small ghost" data-edit="classes" data-id="${c.id}">Edit</button><button class="btn small danger" data-del="classes" data-id="${c.id}">Delete</button></span></li>`).join("")
    : `<li class="empty">No classes yet. Add your first one above!</li>`;

  const personal = data.events.filter((e) => e.kind === "personal" && e.roommates?.includes(me)).sort((a, b) => a.start.localeCompare(b.start));
  $("#personal-list").innerHTML = personal.length ? personal.map((e) => `
    <li><span>${personalType(e.type).emoji} <b>${esc(e.title)}</b> · ${fmtRange(e)}${e.time ? ` · ${fmtTime(e.time)}` : ""}</span>
      <span><button class="btn small ghost" data-edit="personal" data-id="${e.id}">Edit</button><button class="btn small danger" data-del="events" data-id="${e.id}">Delete</button></span></li>`).join("")
    : `<li class="empty">No plans yet.</li>`;

  const shared = data.events.filter((e) => e.kind === "shared").sort((a, b) => a.start.localeCompare(b.start));
  $("#shared-list").innerHTML = shared.length ? shared.map((e) => `
    <li><span>${category(e.category).emoji} <b>${esc(e.title)}</b> · ${fmtRange(e)}${e.time ? ` · ${fmtTime(e.time)}` : ""}
      <span class="mini-avatars">${(e.roommates || []).map((id) => avatar(id, data.profiles, "small")).join("")}</span></span>
      <span><button class="btn small ghost" data-edit="shared" data-id="${e.id}">Edit</button><button class="btn small danger" data-del="events" data-id="${e.id}">Delete</button></span></li>`).join("")
    : `<li class="empty">No group events yet.</li>`;

  $("#building-list").innerHTML = allBuildings(data.buildings).map((b) => `<option value="${esc(b.name)}">`).join("");
}

editor.addEventListener("click", async (e) => {
  const del = e.target.closest("[data-del]");
  const edit = e.target.closest("[data-edit]");
  if (del && confirm("Delete this?")) await store.remove(del.dataset.del, del.dataset.id);
  if (edit) {
    const kind = edit.dataset.edit;
    const rec = (kind === "classes" ? data.classes : data.events).find((x) => x.id === edit.dataset.id);
    if (rec) fillForm($(`#${kind === "classes" ? "class" : kind}-form`), rec);
  }
});

window.addEventListener("me-changed", () => { drawLegend(); drawLists(); });

store = await watchAll(["classes", "events", "profiles", "buildings"], (d) => {
  data = d;
  drawLegend();
  drawCalendar();
  if (editor.open) drawLists();
});
drawLegend();
drawCalendar();
