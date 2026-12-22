# CalCAT 🚆

A personality-driven Caltrain companion: live map with a chugging 3D train, a clean timetable, Google Calendar smart planning, and handmade animated home-screen widgets.

Built with **Expo (React Native + TypeScript)** and **expo-router**. Live data comes from 511.org's Caltrain GTFS-Realtime feed through a small Cloudflare Worker (`server/`), so the API key never ships in the app.

## Milestones

| # | Milestone | Status |
|---|-----------|--------|
| 1 | Data foundation & core schedule UI | ✅ this branch |
| 2 | Interactive map & 3D train engine | ⏳ |
| 3 | Onboarding & Google Calendar sync | ⏳ |
| 4 | Animated home-screen widgets | ⏳ |
| 5 | Polish, testing & launch | ⏳ |

## Getting started

Requires Node 20+ and the Expo Go app on your phone (or Xcode / Android Studio simulators).

```bash
npm install
npx expo install --fix   # aligns native package versions with your Expo SDK
npm start                # scan the QR code with Expo Go
```

The repo ships with a **synthetic sample schedule** so the app runs right away (you'll see a yellow "Sample schedule" banner). To load the real Caltrain timetable:

1. Get a free 511.org key: <https://511.org/open-data/token>
2. `cp .env.example .env` and set `SF511_API_KEY`
3. `npm run gtfs` (rewrites `assets/gtfs/caltrain.json`)

Re-run `npm run gtfs` whenever Caltrain publishes a new schedule. Alternatives: `GTFS_ZIP=./file.zip npm run gtfs`, or `GTFS_URL=…`.

## Live delays (optional)

```bash
cd server
npm install
npx wrangler login
npx wrangler secret put SF511_API_KEY
npm run deploy
```

Put the deployed URL in `.env` as `EXPO_PUBLIC_PROXY_URL` and restart `npm start`. The timetable then shows **On time / +N min / Canceled** pills and adjusted times. Without it, the app runs in schedule-only mode.

> 511's default limit is 60 requests/hour per key. The proxy caches for 120 s to stay under it; after 511 raises your limit, lower `CACHE_SECONDS` in `server/wrangler.toml`.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Expo dev server |
| `npm test` | Unit tests for schedule, realtime merge, time, and GTFS parsing |
| `npm run typecheck` | TypeScript check |
| `npm run gtfs` | Download Caltrain GTFS → `assets/gtfs/caltrain.json` |
| `npm run gtfs:sample` | Regenerate the synthetic sample schedule |

## Project layout

```
app/                      expo-router screens
  timetable/index.tsx       train list for From → To on a day/time
  timetable/[tripId].tsx    trip detail: ride summary + every stop
  map.tsx                   placeholder (Milestone 2)
src/components/           TopNavSwitcher, StationPicker, DateTimeBar, TrainRow, ServiceBadge
src/data/gtfs/            bundle types, loader, schedule queries
src/data/realtime/        proxy client + delay merging (GTFS-RT delay propagation)
src/hooks/                useTrains, useRealtime (30 s polling), useNow
src/theme/                colors, spacing, typography
src/utils/time.ts         Pacific-time service days, >24h GTFS times, formatting
scripts/                  GTFS download/parse + sample generator
server/                   Cloudflare Worker realtime proxy
targets/                  native widget targets (Milestone 4)
__tests__/                node:test unit tests
```

## How the schedule logic works

- Times are GTFS seconds since the start of the service day, so after-midnight trains (e.g. `25:10`) appear early the next morning.
- Services respect `calendar.txt` weekdays and `calendar_dates.txt` holiday exceptions.
- Direction comes from stop order: a train counts only if it reaches the destination *after* the origin.
- Realtime delays carry forward to later stops until another update says otherwise, per the GTFS-RT spec.
- Everything runs on Pacific time, whatever the phone's time zone is.
