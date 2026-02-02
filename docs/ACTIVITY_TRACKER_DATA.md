# Activity Tracker – Where the data comes from

The **Activity Tracker** on the Dashboard shows today’s activity summary (walking, running, resting, etc.) for the selected dog.

## API

- **Frontend:** `GET /api/health/activity/:dogId/summary`  
  - Called by `frontend/src/components/ActivityTracker.tsx` with the selected `dogId`.
- **Backend:** `src/routes/healthRoutes.ts` → `GET /activity/:dogId/summary`  
  - Uses `ActivityClassificationService.getDailyActivitySummary(dogId, date)` in `src/services/activityClassificationService.ts`.

## Data source

- **Table:** `activity_classifications`
- **Logic:** Rows for the given `dog_id` where `window_start` / `window_end` fall within **today** (or the optional `?date=...`).  
  Durations are aggregated by `activity_label` and returned as the daily summary.

If there are **no rows** for that dog for today, the API still returns **200** with an empty summary (e.g. `activities: []`, `total_duration_minutes: 0`). The UI then shows “No activity data yet…”.

## How data gets into `activity_classifications`

1. **Seed for today (dev/demo)**  
   - Run: **`npm run seed-activity`**  
   - Script: `src/seed_activity_today.ts`  
   - Inserts today’s activity rows for all dogs that have a `device_id`.  
   - If no dogs have a device, it logs: assign a device to a dog first, then run again.

2. **Full DB setup**  
   - Run: **`npm run setup-db`**  
   - Script: `src/setup_db.ts`  
   - Creates tables and seeds sample data (including some `activity_classifications`).  
   - May not include today’s date; for today’s data use `npm run seed-activity` after setup.

3. **Real-time classification**  
   - When the app receives motion data, it can call **`POST /api/health/activity/classify`** to classify a window and insert a row into `activity_classifications`.  
   - So in production, data can come from the collar/device pipeline as well.

## If Activity Tracker “doesn’t load”

- **Stuck on “Loading activity data…”**  
  - Request may be failing (auth, timeout, or server error).  
  - Check: backend running, correct `API_BASE_URL`, valid user token.  
  - The UI will also show an error message if the request fails (see component).

- **Shows “No activity data yet”**  
  - There are no rows in `activity_classifications` for this dog for today.  
  - **Quick fix for dev:** run **`npm run seed-activity`** (after assigning a device to at least one dog).  
  - In production, ensure the collar/device is syncing and that classification is writing to `activity_classifications`.
