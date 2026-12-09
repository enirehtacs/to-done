# to done.

A sleek to-do app for people who juggle several jobs.

**Live:** https://enirehtacs.github.io/to-done/

- **Today** view: daily adventure quote, overdue / today / next 7 days, quick add with typed dates ("Call contractor fri")
- **Spaces** (e.g. Architecture, Tuition Centre, Personal) with **projects** inside
- Tick tasks off: they stay, greyed and crossed out, with the date you finished
- Due-date calendar, click-to-rename, drag to reorder or move between projects
- Post-it notes on any task
- Time bars per task (1 = under an hour, 2 = a few hours, 3 = about a day, 4 = 2–3 days)
- Delete tasks you no longer need (with an "are you sure?")
- **Weekly workload** per space ("Busy · 84% of 5 work days") with a copy-ready report in Pro or Casual tone
- Email login (free Firebase): everyone gets their own private, blank space on any device
- A personal daily quote: different for each person, every day
- Backup / restore as a file

## Run it on your computer

```bash
npm install
npm run dev
```
Open the link it prints (usually http://localhost:5173).

## Turn on email login (free)

With login on, the site opens on a sign-in screen. Each person signs up with their email and password (or Google) and gets their own private, blank space that follows them to any device. Without it, the app still works but saves in each browser only. Firebase's free "Spark" plan needs no credit card.

1. Go to https://console.firebase.google.com → **Create a project** → name it (e.g. `to-done`) → you can turn Google Analytics off.
2. **Build → Authentication → Get started.** Turn on **Email/Password** (first switch only) → Save. Optionally also turn on **Google**.
3. **Authentication → Settings → Authorized domains → Add domain:** `enirehtacs.github.io`
4. **Build → Firestore Database → Create database** → location `asia-southeast1 (Singapore)` → **Start in production mode**.
5. In Firestore → **Rules**, replace everything with the contents of `firestore.rules` from this repo → **Publish**. This makes sure each person can only ever read their own tasks.
6. **Project settings (gear icon) → General → Your apps → Web (`</>`)** → give it a nickname → **Register app**. It shows a `firebaseConfig` block.
7. Copy `apiKey`, `authDomain`, `projectId` and `appId` into `src/firebaseConfig.js` and push. These values are meant to be public; the rules from step 5 are what protect the data.

## Put it online with GitHub Pages (free)

1. Create a new GitHub repo (e.g. `to-done`) and push this folder to it.
2. In the repo: **Settings → Pages → Source: GitHub Actions.**
3. Push to `main`. The workflow in `.github/workflows/deploy.yml` builds and publishes it to `https://<your-username>.github.io/to-done/`.

## Other commands

- `npm run build` → website files in `dist/`
- `npm run build:single` → the whole app as one `index.html` in `dist-single/` (handy to share or open offline)

## Where things live

```
src/
  App.jsx                 all data changes (add, tick, move, delete…), saving and sync
  components/
    Sidebar.jsx           spaces, collapse arrow, backup & settings, sign-in
    TodayView.jsx         quote, pills, quick add, grouped list
    SpaceView.jsx         workload bar, project cards, add task, drag and drop
    TaskRow.jsx           one task: tick, rename, time bars, note, date chip
    Modals.jsx            post-it note, calendar, workload report
  lib/
    dates.js              date labels and the "fri / tmr / 25 dec" parser
    data.js               quotes, sample tasks, task sizes
    workload.js           weekly workload maths and report text
    storage.js            browser saving, backup file
    cloud.js              Firebase email login and sync (only if firebaseConfig.js is filled in)
  components/LoginScreen.jsx   sign in / create account / reset password
  firebaseConfig.js       paste your Firebase web config here
  styles.css              all styling
```

### How the workload rating works
Each open task due this week (plus anything overdue) adds its time: under an hour = 0.1 day, a few hours = 0.4, about a day = 1, 2–3 days = 2.5. The total is compared with a 5-day work week:
under 60% Free · 60–80% Steady · 80–100% Busy · 100–130% Swamped · over 130% Send help (called "Overloaded" in the Pro report). The 80% line comes from queueing theory: past roughly 80% utilisation, waiting times for new work climb steeply.
