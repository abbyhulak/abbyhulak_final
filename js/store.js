// Tiny data layer. Uses Firebase Firestore when js/config.js has a real config
// (shared by everyone, live updates), otherwise falls back to localStorage
// (this browser only) so the site still works while you're setting it up.
//
// Collections used:
//   profiles  {id: roommateId, icon}
//   classes   {roommate, name, days:[1-5], start:"HH:MM", end:"HH:MM", building}
//   events    {kind:"personal"|"shared", title, category|type, start, end, time, location, notes, roommates:[ids], createdBy}
//   messages  {date, author, to, text, createdAt}
//   abroad    {id: roommateId, abroad, place, timeZone}
//   buildings {id: slug, name, lat, lng}

import { firebaseConfig } from "./config.js";

const FIREBASE_VERSION = "10.12.2";
const isConfigured = !!(firebaseConfig && firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("PASTE"));

function makeLocalBackend() {
  const key = (name) => `gg:${name}`;
  const listeners = {};
  const read = (name) => {
    try { return JSON.parse(localStorage.getItem(key(name))) || {}; } catch { return {}; }
  };
  const emit = (name) => {
    const rows = Object.entries(read(name)).map(([id, v]) => ({ ...v, id }));
    (listeners[name] || []).forEach((cb) => cb(rows));
  };
  const write = (name, map) => { localStorage.setItem(key(name), JSON.stringify(map)); emit(name); };
  window.addEventListener("storage", (e) => {
    if (e.key && e.key.startsWith("gg:")) emit(e.key.slice(3));
  });
  return {
    mode: "local",
    watch(name, cb) {
      (listeners[name] ||= []).push(cb);
      emit(name);
      return () => { listeners[name] = listeners[name].filter((x) => x !== cb); };
    },
    async add(name, data) {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      const map = read(name); map[id] = data; write(name, map); return id;
    },
    async put(name, id, data) {
      const map = read(name); map[id] = { ...(map[id] || {}), ...data }; write(name, map);
    },
    async remove(name, id) {
      const map = read(name); delete map[id]; write(name, map);
    },
  };
}

async function makeFirebaseBackend() {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
  const { initializeApp } = await import(`${base}/firebase-app.js`);
  const fs = await import(`${base}/firebase-firestore.js`);
  const db = fs.getFirestore(initializeApp(firebaseConfig));
  return {
    mode: "shared",
    watch(name, cb) {
      return fs.onSnapshot(fs.collection(db, name), (snap) => {
        cb(snap.docs.map((d) => ({ ...d.data(), id: d.id })));
      }, (err) => {
        console.error(`Could not read "${name}" from Firebase`, err);
        showStoreError(err);
      });
    },
    async add(name, data) { return (await fs.addDoc(fs.collection(db, name), data)).id; },
    async put(name, id, data) { await fs.setDoc(fs.doc(db, name, id), data, { merge: true }); },
    async remove(name, id) { await fs.deleteDoc(fs.doc(db, name, id)); },
  };
}

function showStoreError(err) {
  const el = document.getElementById("store-banner");
  if (el) {
    el.hidden = false;
    el.textContent = `Couldn't reach the shared calendar (${err.code || err.message}). Check js/config.js and your Firestore rules.`;
  }
}

let backendPromise;
export function getStore() {
  if (!backendPromise) {
    backendPromise = isConfigured
      ? makeFirebaseBackend().catch((err) => {
          console.error("Firebase failed to load, falling back to this device only", err);
          showStoreError(err);
          return makeLocalBackend();
        })
      : Promise.resolve(makeLocalBackend());
  }
  return backendPromise;
}
