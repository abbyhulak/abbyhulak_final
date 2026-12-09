import { breakFor, milestonesFor, classesMeet } from "./semester.js";
import {
  $, esc, todayStr, addDays, fmtTime, fmtLongDate, ROOMMATES, roommate, getMe, openPicker,
  renderHeader, watchAll, agendaFor, avatar, eventEmoji,
} from "./common.js";

const date = new URLSearchParams(location.search).get("date") || todayStr();
renderHeader(date === todayStr() ? "day" : "calendar");

$("#day-title").textContent = fmtLongDate(date);
$("#prev-day").href = `day.html?date=${addDays(date, -1)}`;
$("#next-day").href = `day.html?date=${addDays(date, 1)}`;
$("#back-month").href = `index.html?month=${date.slice(0, 7)}`;
$("#map-link").href = `map.html?date=${date}`;
document.title = `${fmtLongDate(date)} · Goller Girls`;

const brk = breakFor(date);
$("#day-notes").innerHTML = [
  brk ? `<span class="tag break">🌙 ${esc(brk.label)}</span>` : "",
  ...milestonesFor(date).map((m) => `<span class="tag">⭐ ${esc(m.label)}</span>`),
].join("");

$("#msg-to").innerHTML = `<option value="all">Everyone 💗</option>` +
  ROOMMATES.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join("");

let data;
let store;

function eventLine(e) {
  const multi = e.end && e.end !== e.start;
  return `<li class="ev">${eventEmoji(e)} <b>${esc(e.title)}</b>
    ${e.time ? `<span class="muted">${fmtTime(e.time)}</span>` : multi ? `<span class="muted">all day</span>` : ""}
    ${e.location ? `<span class="muted">· 📍 ${esc(e.location)}</span>` : ""}
    ${e.notes ? `<div class="muted small">${esc(e.notes)}</div>` : ""}</li>`;
}

function drawPeople() {
  const ag = agendaFor(date, data);
  const abroad = Object.fromEntries((data.abroad || []).filter((a) => a.abroad).map((a) => [a.id, a]));

  $("#shared-today").innerHTML = ag.shared.length ? `
    <div class="shared-box">
      <h3>Group plans today</h3>
      <ul>${ag.shared.map((e) => `${eventLine(e).replace("</li>", "")}
        <span class="mini-avatars">${(e.roommates || []).map((id) => avatar(id, data.profiles, "small")).join("")}</span></li>`).join("")}</ul>
    </div>` : "";

  $("#people").innerHTML = ag.people.map(({ roommate: r, classes, events }) => {
    const away = abroad[r.id];
    let body = "";
    if (classes.length) {
      body += `<ul class="classes">${classes.map((c) => `
        <li><span class="time">${fmtTime(c.start)}–${fmtTime(c.end)}</span> <b>${esc(c.name)}</b>
          ${c.building ? `<a class="pin" href="map.html?date=${date}&building=${encodeURIComponent(c.building)}" title="See on campus map">📍 ${esc(c.building)}</a>` : ""}</li>`).join("")}</ul>`;
    }
    if (events.length) body += `<ul class="events">${events.map(eventLine).join("")}</ul>`;
    if (!body) {
      body = away ? `<p class="muted">Abroad in ${esc(away.place || away.timeZone)} ✈️</p>`
        : `<p class="muted">${classesMeet(date) ? "No classes logged. Probably chilling at Goller 🏠" : "Nothing planned 💤"}</p>`;
    }
    return `<article class="person" style="--c:${r.color};--soft:${r.soft}">
      <header>${avatar(r.id, data.profiles)} <h3>${esc(r.name)}</h3>${away ? `<span class="tag">✈️ abroad</span>` : ""}</header>
      ${body}
    </article>`;
  }).join("");
}

function drawMessages() {
  const me = getMe();
  const msgs = data.messages.filter((m) => m.date === date).sort((a, b) => b.createdAt - a.createdAt);
  $("#messages").innerHTML = msgs.length ? msgs.map((m) => {
    const from = roommate(m.author);
    const to = m.to === "all" ? "everyone" : roommate(m.to)?.name;
    const when = new Date(m.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    return `<li class="msg ${m.to === me ? "for-me" : ""}" style="--c:${from?.color};--soft:${from?.soft}">
      <div class="msg-head">${avatar(m.author, data.profiles, "small")} <b>${esc(from?.name)}</b> <span class="muted">to ${esc(to)} · ${when}</span>
        ${m.author === me ? `<button class="link-btn" data-del="${m.id}" title="Delete">✕</button>` : ""}</div>
      <p>${esc(m.text)}</p>
    </li>`;
  }).join("") : `<li class="empty">No notes for this day yet. Be the first to post! ✨</li>`;
}

$("#msg-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!getMe()) return openPicker(false);
  const fd = new FormData(e.target);
  const text = fd.get("text").trim();
  if (!text) return;
  await store.add("messages", { date, author: getMe(), to: fd.get("to"), text, createdAt: Date.now() });
  e.target.reset();
});

$("#messages").addEventListener("click", async (e) => {
  const del = e.target.closest("[data-del]");
  if (del && confirm("Delete your note?")) await store.remove("messages", del.dataset.del);
});

window.addEventListener("me-changed", () => data && drawMessages());

store = await watchAll(["classes", "events", "messages", "profiles", "abroad"], (d) => {
  data = d;
  drawPeople();
  drawMessages();
});

