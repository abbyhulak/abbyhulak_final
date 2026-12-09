import { $, $$, esc, ROOMMATES, getMe, openPicker, renderHeader, watchAll, avatar } from "./common.js";

renderHeader("gone");

const HOME_TZ = "America/Los_Angeles"; // Spokane
const ZONES = (Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : [HOME_TZ, "Europe/London", "Europe/Rome", "Europe/Madrid", "Europe/Paris", "Asia/Tokyo"]);
$("#tz-list").innerHTML = ZONES.map((z) => `<option value="${z}">`).join("");
const validZone = (z) => { try { new Intl.DateTimeFormat("en-US", { timeZone: z }); return !!z; } catch { return false; } };

let data;
let store;

function timeIn(tz) {
  const now = new Date();
  return {
    time: now.toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }),
    day: now.toLocaleDateString("en-US", { timeZone: tz, weekday: "long", month: "short", day: "numeric" }),
    hour: Number(now.toLocaleString("en-US", { timeZone: tz, hour: "numeric", hour12: false })) % 24,
  };
}

// Hours ahead of Spokane, e.g. "+9 hrs from Spokane".
function offsetFromHome(tz) {
  const now = new Date();
  const mins = (zone) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23",
      year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
      .formatToParts(now).map((x) => [x.type, x.value]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 60000;
  };
  const diff = (mins(tz) - mins(HOME_TZ)) / 60;
  if (diff === 0) return "same time as Spokane";
  return `${diff > 0 ? "+" : ""}${diff} hr${Math.abs(diff) === 1 ? "" : "s"} from Spokane`;
}

const mood = (h) => (h < 6 ? "😴 probably asleep" : h < 9 ? "☕ morning" : h < 17 ? "📚 daytime" : h < 22 ? "🌆 evening" : "🌙 late night");

function draw() {
  const me = getMe();
  const home = timeIn(HOME_TZ);
  $("#home-clock").innerHTML = `🏠 Back at Goller (Spokane) it's <b>${home.time}</b> on ${home.day}`;
  const byId = Object.fromEntries((data?.abroad || []).map((a) => [a.id, a]));
  $("#gone-grid").innerHTML = ROOMMATES.map((r) => {
    const a = byId[r.id];
    const away = a?.abroad && validZone(a.timeZone);
    const t = away ? timeIn(a.timeZone) : null;
    return `<article class="gone-card ${away ? "away" : ""}" style="--c:${r.color};--soft:${r.soft}">
      <header>${avatar(r.id, data?.profiles, "big")}<h3>${esc(r.name)}</h3></header>
      ${away ? `
        <div class="clock">${t.time}</div>
        <div class="muted">${t.day} · ${mood(t.hour)}</div>
        <div class="place">📍 ${esc(a.place || a.timeZone)}</div>
        <div class="muted small">${esc(a.timeZone)} · ${offsetFromHome(a.timeZone)}</div>`
      : `<p class="muted">Still at Gonzaga 💗</p>`}
      ${r.id === me ? `<button class="btn small" data-edit type="button">${away ? "Update my info" : "I'm abroad!"}</button>` : ""}
    </article>`;
  }).join("");
}

// ---------- editing your own card ----------
const dlg = $("#gone-editor");
const form = $("#gone-form");
$("#gone-grid").addEventListener("click", (e) => {
  if (!e.target.closest("[data-edit]")) return;
  if (!getMe()) return openPicker(false);
  const mine = (data?.abroad || []).find((a) => a.id === getMe()) || {};
  form.abroad.checked = mine.abroad ?? true;
  form.place.value = mine.place || "";
  form.timeZone.value = mine.timeZone || "";
  preview();
  dlg.showModal();
});
$$("[data-close]", dlg).forEach((b) => (b.onclick = () => dlg.close()));

function preview() {
  const z = form.timeZone.value.trim();
  $("#tz-preview").textContent = !z ? "" : validZone(z)
    ? `It's ${timeIn(z).time} there right now (${offsetFromHome(z)}).`
    : "Hmm, that's not a time zone we know. Pick one from the list.";
}
form.timeZone.addEventListener("input", preview);

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const tz = form.timeZone.value.trim();
  if (form.abroad.checked && !validZone(tz)) return preview();
  await store.put("abroad", getMe(), { abroad: form.abroad.checked, place: form.place.value.trim(), timeZone: tz });
  dlg.close();
});

window.addEventListener("me-changed", draw);
setInterval(draw, 30 * 1000);
draw();
store = await watchAll(["abroad", "profiles"], (d) => { data = d; draw(); });
