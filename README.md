# to done.

A sleek to-do app for people who juggle several jobs.

**Live:** https://enirehtacs.github.io/to-done/

- **Today** view: daily adventure quote, overdue / today / next 7 days, quick add with typed dates ("Call contractor fri")
- **Spaces** (e.g. Architecture, Tuition Centre, Personal) with **projects** inside
- Tick tasks off: they stay, greyed and crossed out, with the date you finished
- Due-date calendar, click-to-rename, drag to reorder or move between projects
- Post-it notes on any task
- Time bars per task (1 = a few hours, 2 = about a day, 3 = 2–3 days)
- **Weekly workload** per space ("Busy · 84% of 5 work days") with a copy-ready report in Pro or Casual tone
- Saves in your browser automatically; optional Google sign-in to sync across devices (free Firebase)
- Backup / restore as a file

## Run it on your computer

```bash
npm install
npm run dev
```
Open the link it prints (usually http://localhost:5173).

## Turn on sync across devices (free, optional)

Without this, the app still works and saves in your browser. With it, you sign in with Google and your tasks follow you to any device. Firebase's free "Spark" plan needs no credit card.

1. Go to https://console.firebase.google.com → **Add project** → give it a name → you can turn Google Analytics off.
2. In the project: **Build → Authentication → Get started → Google → Enable → Save.**
3. **Build → Firestore Database → Create database** → pick a location (e.g. `asia-southeast1` for Singapore) → start in **production mode**.
4. In Firestore → **Rules**, paste the contents of `firestore.rules` from this folder → **Publish**. (This makes sure each person can only see their own tasks.)
5. **Project settings (gear icon) → General → Your apps → Web (`</>`)** → register an app (no hosting needed). Copy the values from the `firebaseConfig` it shows.
6. Copy `.env.example` to a new file called `.env` and paste the values in.
7. When you put the site online, add its domain under **Authentication → Settings → Authorized domains** (e.g. `yourname.github.io`).

Restart `npm run dev`. A **Sign in with Google to sync** button appears at the bottom of the sidebar.

## Put it online with GitHub Pages (free)

1. Create a new GitHub repo (e.g. `to-done`) and push this folder to it.
2. In the repo: **Settings → Pages → Source: GitHub Actions.**
3. If you set up Firebase: **Settings → Secrets and variables → Actions → New repository secret**, add each `VITE_FIREBASE_…` value from your `.env` with the same name.
4. Push to `main`. The workflow in `.github/workflows/deploy.yml` builds and publishes it to `https://<your-username>.github.io/to-done/`.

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
    cloud.js              Firebase sign-in and sync (only if .env is filled in)
  styles.css              all styling
```

### How the workload rating works
Each open task due this week (plus anything overdue) adds its time: a few hours = 0.4 day, about a day = 1, 2–3 days = 2.5. The total is compared with a 5-day work week:
under 60% Free · 60–80% Steady · 80–100% Busy · over 100% Swamped. The 80% line comes from queueing theory: past roughly 80% utilisation, waiting times for new work climb steeply.
