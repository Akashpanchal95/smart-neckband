# Mobile App Plan – Smart Neckband

This document defines **requirements**, **tech choices**, and an **implementation plan** for a **mobile app** that uses the existing Smart Neckband backend. The app targets **pet owners** (same user flows as the web dashboard), not admins.

---

## 1. Goals

- **Reuse** the existing Node/Express API (no new backend).
- **Owner-facing** app: login, dogs, dashboard, health (activity/stress/sleep), location, AI chat, reminders.
- **Cross-platform**: iOS and Android from one codebase.
- **Align** with existing AI and health features (contextual chat, activity tracker, stress, sleep).

---

## 2. Type of application, run options & requirements

### 2.1 What we will build

- **Type:** A **native mobile application** (not a PWA or a website).
- **Stack:** **React Native + Expo** – one codebase that runs on **iOS** and **Android**.
- **Output:** A real app you can install on phones/tablets and (optionally) publish to the App Store and Google Play.
- **Backend:** Uses your **existing Smart Neckband API** (Node/Express); no new backend.

So: **native cross-platform mobile app** (iOS + Android) built with JavaScript/TypeScript via Expo.

### 2.2 Do you need a simulator to run it?

**No simulator is strictly required** if you have a physical phone:

| Option | What you need | Use case |
|--------|----------------|----------|
| **Expo Go on your phone** | Install “Expo Go” from App Store / Play Store; phone and dev machine on same Wi‑Fi | Easiest: run the app on a real device without installing Xcode or Android Studio. |
| **iOS Simulator** | Mac + Xcode (includes iOS Simulator) | Test on “virtual” iPhone without a device. |
| **Android Emulator** | Android Studio + AVD (Android Virtual Device) | Test on “virtual” Android without a device. |
| **Physical device (Expo Go)** | iPhone or Android + Expo Go app | Best for real-world testing; no simulator needed. |

**Summary:** You can develop and run the app using **only Expo Go on a physical device** (no simulator). Simulators/emulators are **optional** and useful if you want to test without a phone or on multiple OS versions.

### 2.3 Tool & library requirements

**Required (to build and run the app):**

| Requirement | Purpose |
|-------------|---------|
| **Node.js** (v18+) | Run Expo and npm/yarn. |
| **npm** or **yarn** | Install dependencies. |
| **Expo CLI** (e.g. `npx create-expo-app`, `npx expo start`) | Create and run the Expo project. |
| **Expo Go** (on device) **or** Xcode (Mac) **or** Android Studio | Run the app on a device or simulator/emulator. |

**Libraries (added to the mobile project):**

| Library | Purpose |
|---------|---------|
| **expo** | React Native + Expo runtime (bundled in template). |
| **react-native** | Core UI and native bridge. |
| **axios** or **fetch** | HTTP calls to your API. |
| **expo-secure-store** | Store JWT securely on device. |
| **expo-router** or **@react-navigation/native** | Screen navigation. |
| **react-native-maps** (optional for Phase 2) | Map for location screen. |

**Optional (for simulators/emulators only):**

| Tool | When needed |
|------|-------------|
| **Xcode** (Mac only) | To use iOS Simulator. |
| **Android Studio** | To use Android Emulator. |

**Backend (already in your repo):**

- Your existing Node/Express server must be running and reachable (same network or tunnel). No extra libraries for the mobile app on the server side.

---

## 3. Requirements (functional & non-functional)

### 3.1 Functional

| Area | Requirement | Backend / API (existing) |
|------|-------------|---------------------------|
| **Auth** | Login, Register | `POST /api/auth/login`, `POST /api/auth/register` |
| **Dogs** | List my dogs, add dog, select dog for dashboard | `GET /api/dogs` (paginated), `POST /api/dogs` |
| **Dashboard** | Summary for selected dog: device status, quick health metrics | `GET /api/dogs`, `GET /api/devices/:id/data`, `GET /api/dogs/:id/insights` |
| **Activity** | Today’s activity summary (walking, resting, etc.) | `GET /api/health/activity/:dogId/summary` |
| **Stress** | Current stress level / analysis | `GET /api/health/stress/:dogId/analyze`, `.../trend?days=7` |
| **Sleep** | Sleep sessions, quality | `GET /api/health/sleep/:dogId/history`, `.../stats`, `POST .../detect` |
| **Location** | Last known location, map | `GET /api/devices/:id/data?limit=1`, or dog’s device data (lat/lng) |
| **AI Chat** | “Ask about my dog” (contextual) | `POST /api/ai/chat` with `dogId` in body |
| **Reminders** | List reminders, mark done / snooze | `GET /api/reminders/dog/:dogId`, templates, etc. |
| **Optional** | Trends, vet consultations | `GET /api/analytics/trends/:dogId`, vet APIs |

### 3.2 Non-functional

- **Auth storage**: Store JWT securely (e.g. secure storage, not plain text).
- **API base URL**: Configurable for dev (same network or tunnel) and production.
- **Offline**: Show cached data or a clear “No connection” message; full offline sync is out of scope for v1.
- **Performance**: Lazy load screens, avoid loading all dogs at once (use pagination where applicable).
- **Push notifications**: Optional later (e.g. reminders, alerts); not required for initial plan.

---

## 4. Tech Stack (recommended)

| Layer | Option | Reason |
|-------|--------|--------|
| **Framework** | **React Native + Expo** | Reuse JS/TS and API patterns from web; one codebase for iOS + Android; Expo simplifies build and OTA. |
| **Alternative** | Flutter | Good performance and UI; different language (Dart) and no direct reuse of existing React code. |
| **Alternative** | PWA | Reuse existing Vite/React app; limited native feel and store distribution. |
| **State** | React state + Context or Zustand | Keep it simple; add Zustand if shared state grows. |
| **HTTP** | axios or fetch | Same as web; base URL from env/config. |
| **Auth storage** | expo-secure-store (Expo) | Secure token storage on device. |
| **Maps** | react-native-maps (Expo compatible) | For location screen. |
| **Navigation** | Expo Router (file-based) or React Navigation | Expo Router fits Expo and deep linking. |

**Recommendation:** **Expo (React Native)** so you can reuse TypeScript, API client logic, and auth flow from the web app, and ship to both app stores with one project.

---

## 5. API Reuse

- **Base URL**: Same backend; configurable (e.g. `API_BASE_URL` in app config).
  - **Dev:** `http://<your-machine-ip>:3001` (same Wi‑Fi) or tunnel (ngrok) if testing from device.
  - **Prod:** `https://your-api.example.com`
- **Auth**: Same JWT; header `Authorization: Bearer <token>`.
- **Endpoints**: Use existing user APIs only (no admin routes from the mobile app). See `API_INTEGRATION.md` for the full list.
- **Pagination**: `GET /api/dogs?page=1&limit=20` (and optional `search`) for dog list if you show many dogs.
- **Response shape**: Same as web (e.g. `GET /api/dogs` returns `{ dogs, total, page, limit, totalPages }`).

---

## 6. Screens / Features (MVP)

| Screen | Purpose | Main APIs |
|--------|---------|-----------|
| **Login** | Email/password → JWT | `POST /api/auth/login` |
| **Register** | Create account | `POST /api/auth/register` |
| **Dashboard** | Dog selector + summary cards (device, activity, stress, sleep, insights) | Dogs, device data, insights, health summaries |
| **Dogs** | List dogs, add dog, edit (optional) | `GET /api/dogs`, `POST /api/dogs` |
| **Health** | Activity, Stress, Sleep (tabs or accordion) | Activity summary, stress analyze/trend, sleep history/stats |
| **Location** | Map with last known position | Device data (lat/lng) |
| **Chat** | Paws AI with optional dog context | `POST /api/ai/chat` with `dogId` |
| **Reminders** | List reminders, basic actions | `GET /api/reminders/dog/:dogId`, templates |
| **Profile / Settings** | Logout, maybe change password later | Token clear, optional future API |

Optional for v2: Trends (charts), Vet consultations, push for reminders/alerts.

---

## 7. Implementation Phases

### Phase 1 – Foundation (Week 1)

- **Setup**: Create Expo app (e.g. `npx create-expo-app@latest smart-neckband-mobile --template tabs`), TypeScript, add axios.
- **Config**: `API_BASE_URL` (env or config file) for dev and prod.
- **Auth**: Login + Register screens; call existing auth APIs; store JWT in secure storage; simple “is logged in” check and redirect.
- **Dogs**: List dogs (`GET /api/dogs?page=1&limit=50`), dog selector on dashboard, add dog screen (`POST /api/dogs`).
- **Dashboard**: Single screen with selected dog, placeholder cards for “Activity”, “Stress”, “Sleep”, “Insights” (data in Phase 2).

**Deliverable:** User can log in, see/add dogs, and see a dashboard with selected dog and placeholders.

### Phase 2 – Health & Location (Week 2)

- **Activity**: Call `GET /api/health/activity/:dogId/summary`, show today’s summary (bars or list).
- **Stress**: Call stress analyze + trend; show current level and short trend.
- **Sleep**: Call sleep history/stats; show last night or recent sessions.
- **Location**: Call device data for selected dog’s device, get latest lat/lng; show map (e.g. react-native-maps) with one marker.
- **Insights**: Call `GET /api/dogs/:id/insights` and show on dashboard.

**Deliverable:** Dashboard and health/location screens show real data from existing APIs.

### Phase 3 – AI Chat & Reminders (Week 3)

- **Chat**: Screen with message list and input; `POST /api/ai/chat` with `message`, `history`, `dogId` (selected dog); show response; optional “Ask about my dog” hint when dog is selected.
- **Reminders**: List reminders for selected dog; call reminders API; basic mark done/snooze if API supports it.
- **Polish**: Error handling, loading states, empty states, logout from profile/settings.

**Deliverable:** Owner can use Paws AI (with dog context) and see reminders; app feels complete for MVP.

### Phase 4 (Optional) – Later

- Push notifications for reminders/alerts.
- Trends screen (reuse analytics APIs).
- Vet consultations (if time).
- App store submission (Expo EAS Build + submit).

---

## 8. Environment & Dev Setup

- **Backend**: Must be reachable from the device/emulator.
  - **Same machine:** Use `http://localhost:3001` for emulator; for physical device use `http://<LAN-IP>:3001`.
  - **Tunnel:** e.g. ngrok to `https://xxx.ngrok.io` and set `API_BASE_URL` to that.
- **CORS**: Backend already allows origins; add your Expo dev URL if needed (e.g. `exp://...`).
- **Build**: Expo EAS Build for iOS/Android; optionally EAS Update for OTA JS updates.

---

## 9. Requirements Summary (checklist)

- [ ] Expo (React Native) project created with TypeScript.
- [ ] API base URL configurable (dev + prod).
- [ ] Login / Register using existing auth APIs; JWT in secure storage.
- [ ] Dogs list and add dog; dog selection for dashboard.
- [ ] Dashboard with summary cards and health placeholders.
- [ ] Activity, Stress, Sleep screens using existing health APIs.
- [ ] Location screen with map and last known position.
- [ ] AI Chat screen with optional dog context (`POST /api/ai/chat` + `dogId`).
- [ ] Reminders list and basic actions.
- [ ] Profile/Settings with logout.
- [ ] Error and loading handling; clear empty states.

---

## 10. Where Things Live (existing backend)

| Need | Location |
|------|----------|
| API base URL | Backend runs on port 3001; mobile app config (e.g. `config.ts` or `.env`) |
| Auth | `POST /api/auth/login`, `POST /api/auth/register` |
| Dogs | `src/routes/dogRoutes.ts` – GET/POST /api/dogs |
| Health | `src/routes/healthRoutes.ts` – activity, stress, sleep |
| Devices / location | `src/routes/deviceRoutes.ts` – GET /api/devices/:id/data |
| AI Chat | `src/routes/aiChatRoutes.ts` – POST /api/ai/chat |
| Reminders | `src/routes/reminderRoutes.ts` |
| Full API list | `API_INTEGRATION.md` |

---

**Next step:** Create the Expo app (Phase 1) and implement auth + dogs + dashboard shell, then plug in health and location (Phase 2), then chat and reminders (Phase 3).
