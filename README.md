# Where in the world are the Goller Girls?

A shared roommate calendar for Spring 2027 at Gonzaga. Plain HTML, CSS and JavaScript, no build step.

## Pages

- **Calendar** (`index.html`): month view with a pink grid. Darker squares are Gonzaga breaks. Each roommate has a color, and a little dot shows who has class that day. Group events and personal plans show as chips.
  - **🎒 My classes**: enter each class once (days, times, building). It repeats every week from Jan 11 to May 7 and skips breaks.
  - **✈️ My plans**: vacations, work, going home.
  - **🎉 Group events**: basketball games, AKPSI, Mock Trial and anything else involving more than one roommate.
- **Day view** (`day.html?date=2027-02-03`): who's where that day, group plans, and a little blog for notes to each other.
- **Campus map** (`map.html?date=...`): pins on each building where someone has class that day. If a pin is off, click "Move pin" and click the right spot. The fix saves for everyone.
- **Goller Girls Gone :(** (`gone.html`): roommates studying abroad mark themselves away, add their time zone, and everyone sees their local time.

When someone opens the site for the first time, she picks which roommate she is and her icon. Click your name in the header to switch.

## Things to edit

| What | File |
| --- | --- |
| Roommate names and colors, icon choices, event kinds | `js/config.js` |
| Gonzaga break dates and semester start and end | `js/semester.js` |
| Campus buildings and pin locations | `js/buildings.js` |
| Colors and fonts | top of `css/style.css` |

Break dates come from Gonzaga's official Spring 2027 Action Guide: classes Jan 11 to May 7, MLK Day Jan 18, Presidents' Day Feb 15, spring vacation Mar 8 to 12, Easter break Mar 26 to 29.

## Turn on shared data (Firebase, free)

Until this is done, the site saves to the browser on that one device only. A yellow banner at the top says so.

1. Go to <https://console.firebase.google.com>, click **Add project**, and give it a name (Google Analytics can be off).
2. In the project, open **Build → Firestore Database → Create database**. Pick a location near you and start in **production mode**.
3. Open the **Rules** tab, paste in the contents of `firestore.rules` from this repo, and click **Publish**.
4. Go to **Project settings** (gear icon) → **Your apps** → the **</>** (Web) button. Register the app, and copy the `firebaseConfig` values into `js/config.js`.
5. Commit and push. Everyone now shares one calendar, and changes show up live.

The rules in `firestore.rules` let anyone with the link read and write, which is fine for a roommate site but means you shouldn't put anything private in it.

## Put it online (GitHub Pages)

Repo **Settings → Pages → Build and deployment**: Source "Deploy from a branch", branch `main`, folder `/ (root)`. The site appears at `https://abbyhulak.github.io/abbyhulak_final/` after a minute.

## Run it on your computer

The pages use JavaScript modules, so open them through a tiny local server rather than double-clicking:

```
python3 -m http.server 8000
```

then visit <http://localhost:8000>.
