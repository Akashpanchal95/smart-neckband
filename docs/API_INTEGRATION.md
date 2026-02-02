# API Integration Guide

This document explains how the **frontend (React/Vite)** talks to the **backend (Node/Express)** in the Smart Neckband project.

---

## 1. Base URL and config

- **Backend** runs on a configurable port (default `3001`).
- **Frontend** uses a single base URL for all API calls:

  **File:** `frontend/src/config.ts`

  ```ts
  export const API_BASE_URL = 'http://localhost:3001';
  export const API_URL = `${API_BASE_URL}/api`;
  ```

- All API endpoints live under `/api`, so full URLs look like:  
  `http://localhost:3001/api/...`

---

## 2. Authentication: two token types

The backend has **two separate auth flows**. Which token you use determines which routes you can call.

| Context | Token storage key | Header | Routes |
|--------|--------------------|--------|--------|
| **User (owner)** | `localStorage.getItem('token')` | `Authorization: Bearer <token>` | `/api/dogs`, `/api/devices`, `/api/health`, `/api/ai/chat`, etc. |
| **Admin** | `localStorage.getItem('adminToken')` | `Authorization: Bearer <adminToken>` | `/api/admin/*` only |

- **User token** is set after login via `POST /api/auth/login`. Used for dashboard, dogs, devices, health, AI chat, etc.
- **Admin token** is set after admin login via `POST /api/admin/login`. Used only for admin panel (users, devices, lost-pet ops, analytics, etc.).
- **Order of middleware:** Admin routes are mounted **before** the global user auth. So:
  - Requests to `/api/admin/*` are handled by admin routes (and admin auth inside those routes).
  - Requests to `/api/dogs`, `/api/health`, etc. require the **user** `Authorization` token; admin token is not used there.

---

## 3. How the frontend calls the API

- **Library:** `axios` (see `frontend/package.json`).
- **Pattern:**  
  - User APIs: `axios.get/post/...(`${API_BASE_URL}/api/...`, { headers: { Authorization: `Bearer ${token}` } })`  
  - Admin APIs: same but with `adminToken` and URLs under `/api/admin/...`.

**Example (user):**

```ts
const token = localStorage.getItem('token');
const res = await axios.get(`${API_BASE_URL}/api/dogs`, {
  headers: { Authorization: `Bearer ${token}` }
});
// res.data = array of dogs
```

**Example (admin):**

```ts
const token = localStorage.getItem('adminToken');
const res = await axios.get(`${API_BASE_URL}/api/admin/lost-pets`, {
  headers: { Authorization: `Bearer ${token}` }
});
// res.data = array of lost-pet cases
```

- **Timeouts:** Some calls set `timeout` (e.g. 10s for activity summary, 50s for AI chat) to avoid hanging.
- **Errors:** The frontend uses `toast` (e.g. `toast.error(...)`) and/or local state to show API errors to the user.

---

## 4. Main API route groups (backend)

| Prefix | Auth | Purpose |
|--------|------|--------|
| `POST /api/auth/login`, `POST /api/auth/register` | None | User login/register; returns JWT for user token. |
| `/api/admin/*` | Admin JWT (e.g. `authenticateAdmin`) | Admin panel: users, devices, lost-pets, analytics, audit logs, etc. |
| `/api/devices` | User JWT | List devices, get device data (e.g. for dashboard / location). |
| `/api/dogs` | User JWT | CRUD dogs, status (e.g. `PATCH .../status` for `is_lost`). |
| `/api/health/*` | User JWT | Activity summary, stress, sleep (per dog). |
| `/api/analytics/*` | User JWT | Benchmarks, trends (per dog/breed). |
| `/api/vets/*` | User JWT | Consultations, telemetry, history. |
| `/api/reminders/*` | User JWT | Reminders and templates. |
| `/api/voice/*` | User JWT | Voice messages and history. |
| `/api/ai/chat` | User JWT | AI chat (optional `dogId` for context). |

Backend route registration is in `src/server.ts`: `app.use('/api/auth', ...)`, `app.use('/api/admin', ...)`, then `app.use('/api', authenticateToken)` and the rest of the resource routes.

---

## 5. Example flows

**User flow (dashboard + lost mode):**

1. User logs in → `POST /api/auth/login` → frontend stores JWT in `localStorage` as `token`.
2. Dashboard loads → `GET /api/dogs` with `Authorization: Bearer <token>` → list of dogs.
3. User opens Location Tracker, selects a dog, clicks “Mark as lost” → `PATCH /api/dogs/:id/status` with body `{ is_lost: true }` and same user token.
4. Dog is now marked lost; backend stores `is_lost = true` for that dog.

**Admin flow (Lost-Pet Ops):**

1. Admin logs in → `POST /api/admin/login` → frontend stores JWT in `localStorage` as `adminToken`.
2. Admin opens Lost-Pet Ops → `GET /api/admin/lost-pets` with `Authorization: Bearer <adminToken>` → list of dogs where `is_lost = true`.
3. Admin selects a case → `GET /api/admin/lost-pets/:id/route` with same admin token → route points (latitude/longitude) for the map.
4. Frontend renders the list and map; “Refresh” calls `GET /api/admin/lost-pets` again to sync.

**Admin flow (Real-Time Analytics):**

1. Same admin token.
2. `GET /api/admin/analytics/locations` → device locations (device_id, dog_name, lat, lng, last_seen).
3. `GET /api/admin/analytics/breed-benchmarks` → breed benchmarks for charts.
4. Frontend shows map (with device IDs) and charts; can poll every 30s.

---

## 6. CORS and network

- Backend allows origins: `http://localhost:5173` and `http://127.0.0.1:5173` (Vite dev server).
- So the frontend must be served from one of those origins when calling `http://localhost:3001`.
- For production, you would set `API_BASE_URL` (e.g. via env) to the real backend URL and add that origin to CORS in `src/server.ts`.

---

## Summary

| What | How |
|------|-----|
| **Base URL** | `frontend/src/config.ts` → `API_BASE_URL` (e.g. `http://localhost:3001`). |
| **User APIs** | `Authorization: Bearer <user token>`, token from `POST /api/auth/login`. |
| **Admin APIs** | `Authorization: Bearer <admin token>`, token from `POST /api/admin/login`, paths under `/api/admin/*`. |
| **HTTP client** | Axios; all URLs are `${API_BASE_URL}/api/...` or `.../api/admin/...`. |
| **Auth middleware** | Admin routes mounted first; then global user auth for `/api/*`; admin routes use their own admin auth. |
