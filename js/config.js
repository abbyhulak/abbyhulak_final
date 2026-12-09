// ---------------------------------------------------------------------------
// Site configuration. This is the one file you need to edit to set things up.
// ---------------------------------------------------------------------------

// 1) SHARED DATA (so every roommate sees the same calendar on her own phone)
//
// Paste your Firebase web app config here (see README.md, "Turn on shared data").
// While apiKey still says PASTE..., the site runs in "this device only" mode and
// saves everything in the browser's localStorage instead.
export const firebaseConfig = {
  apiKey: "AIzaSyA3di26sDLcip0rJtdFMxZfhTUhM3rMVnE",
  authDomain: "gollergirls-896cb.firebaseapp.com",
  projectId: "gollergirls-896cb",
  storageBucket: "gollergirls-896cb.firebasestorage.app",
  messagingSenderId: "996248775797",
  appId: "1:996248775797:web:a862817e9dbabdab679c3c",
  measurementId: "G-6HRMZ6LY60",
};

// 2) THE GOLLER GIRLS
// id must stay the same once people start adding data; name and color can change.
export const ROOMMATES = [
  { id: "abby",       name: "Abby",       color: "#ff8fc0", soft: "#ffe0ee" }, // pink
  { id: "hanan",      name: "Hanan",      color: "#7cc4f2", soft: "#dcf0fd" }, // blue
  { id: "muriel",     name: "Muriel",     color: "#ffac5f", soft: "#ffe9d4" }, // orange
  { id: "kierabella", name: "Kierabella", color: "#b497f0", soft: "#ece3ff" }, // purple
  { id: "princess",   name: "Princess",   color: "#ffd84d", soft: "#fff5cc" }, // yellow
  { id: "naomi",      name: "Naomi",      color: "#86d695", soft: "#dff5e3" }, // green
];

// Icons a roommate can choose from when she opens the site.
export const ICON_CHOICES = [
  "🐰", "🐱", "🐻", "🐼", "🐸", "🐥", "🦄", "🦋",
  "🍓", "🍑", "🌸", "🌷", "⭐", "🌈", "☁️", "🎀",
];

// Kinds of shared events, shown with a little emoji on the calendar.
export const EVENT_CATEGORIES = [
  { id: "basketball", label: "Basketball game", emoji: "🏀" },
  { id: "akpsi",      label: "AKPSI",           emoji: "💼" },
  { id: "mocktrial",  label: "Mock Trial",      emoji: "⚖️" },
  { id: "party",      label: "Hangout / party", emoji: "🎉" },
  { id: "other",      label: "Other",           emoji: "📌" },
];

// Kinds of personal plans.
export const PERSONAL_TYPES = [
  { id: "vacation", label: "Vacation / trip", emoji: "✈️" },
  { id: "work",     label: "Work",            emoji: "💸" },
  { id: "home",     label: "Going home",      emoji: "🏡" },
  { id: "other",    label: "Other",           emoji: "📝" },
];
