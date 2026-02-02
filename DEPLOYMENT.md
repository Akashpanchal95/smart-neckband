# Deploying Smart Neckband

This guide covers deploying the Smart Neckband app, including **Lovable** ([lovable.dev](https://lovable.dev)) for the frontend and optional full-stack hosting.

---

## Important: Monorepo layout

This repo has two parts:

- **`frontend/`** – React (Vite) app → deploy as the **web app** (Lovable, Vercel, Netlify).
- **`backend/`** – Express API + PostgreSQL → deploy separately (Railway, Render, etc.).

The frontend calls the API using `API_BASE_URL` in `frontend/src/config.ts`. In production, set this to your deployed backend URL.

---

## Option 1: Deploy with Lovable (frontend + publish)

[Lovable](https://lovable.dev) hosts your app at `*.lovable.app` and syncs with GitHub. **Lovable does not import existing repos**; you connect a Lovable project to a GitHub repo (Lovable can create it), then sync your code.

### A. Use Lovable with this repo (workaround)

If you want this codebase in Lovable and then published:

1. **Push this repo to GitHub** (see main [README](README.md#pushing-to-github)).
2. **In Lovable:** Create a new project (e.g. “Smart Neckband”) and connect it to GitHub (Settings → Integrations → GitHub). Lovable will create a **new** repo.
3. **Clone the Lovable-created repo** locally.
4. **Replace its contents** with this repo (keep the clone’s `.git` so the link to Lovable stays):
   - Delete everything in the clone **except** `.git`.
   - Copy all files from this repo (including `frontend/`, `backend/`, `lovable.json`, `README.md`, etc.) into the clone.
5. **Commit and push** to the Lovable-connected repo:
   ```bash
   git add .
   git commit -m "Import Smart Neckband codebase"
   git push origin main
   ```
6. In Lovable, your code will sync. Use **Publish** to get a live URL (e.g. `smart-neckband.lovable.app`).

Because this is a **monorepo** (frontend + backend), Lovable will only **build and publish the frontend**. You must run the backend elsewhere (e.g. Railway) and set the frontend’s API URL to that backend.

### B. Backend when using Lovable

- Deploy **backend** to [Railway](https://railway.app) or [Render](https://render.com) (see Option 2).
- Add **PostgreSQL** on the same platform (or use a hosted DB).
- In the **frontend**, set the API base URL to your deployed backend (e.g. in Lovable’s env or in `frontend/src/config.ts` / build-time env like `VITE_API_URL`).

References: [Lovable – Publish your app](https://docs.lovable.dev/features/deploy), [Lovable – GitHub](https://docs.lovable.dev/integrations/github), [Import existing code into Lovable (Medium)](https://medium.com/@XAndroid/how-to-import-your-existing-code-into-lovable-using-github-119d0d79d483).

---

## Option 2: Deploy full-stack (Railway / Render / Vercel)

### Backend (Express + PostgreSQL)

**Railway**

1. [railway.app](https://railway.app) → New Project → **Deploy from GitHub repo** (this repo).
2. Add **PostgreSQL** (e.g. from Railway templates).
3. Set **Root Directory** to `backend`.
4. Set **Build Command**: `npm install && npm run build`.
5. Set **Start Command**: `npm start`.
6. In **Variables**, add all keys from `backend/.env.example` (DB, PORT, JWT_SECRET, AI keys, etc.). Use the PostgreSQL URL Railway provides for `DB_*`.
7. In **Networking**, generate a domain (e.g. `your-api.railway.app`).

**Render**

1. [render.com](https://render.com) → New → **Web Service** → connect this GitHub repo.
2. Root Directory: `backend`, Build: `npm install && npm run build`, Start: `npm start`.
3. Add **PostgreSQL** (Render dashboard) and use its URL in environment variables.
4. Add the rest of the env vars from `backend/.env.example`.

### Frontend (Vite/React)

**Vercel**

1. [vercel.com](https://vercel.com) → Import this GitHub repo.
2. **Root Directory**: `frontend`.
3. Build Command: `npm run build`, Output: `dist`.
4. Add **Environment Variable**: `VITE_API_URL` = your backend URL (e.g. `https://your-api.railway.app`).
5. Redeploy. Use `VITE_API_URL` in `frontend/src/config.ts` if you switch from hardcoded URL.

**Netlify**

1. [netlify.com](https://netlify.com) → Add new site from Git → this repo.
2. Base directory: `frontend`, Build command: `npm run build`, Publish directory: `frontend/dist`.
3. Add env var `VITE_API_URL` = backend URL.

### After deploy

- **Frontend:** Open the Vercel/Netlify (or Lovable) URL. Log in with seeded users (see [docs/LOGIN_CREDENTIALS.md](docs/LOGIN_CREDENTIALS.md)).
- **Backend:** Ensure CORS allows your frontend origin. In `backend/src/server.ts`, `cors({ origin: true })` allows all; for production you may set `origin: ['https://your-frontend.vercel.app']`.

---

## Environment variables summary

| Where       | Variable        | Description                          |
|------------|-----------------|--------------------------------------|
| Backend    | All in `.env`   | See `backend/.env.example`           |
| Frontend   | `VITE_API_URL`  | Optional; API base URL for production |

---

## Files added for Lovable

- **`lovable.json`** – Project name, description, and dependency list so Lovable can recognize the project. Kept at repo root; when you sync this repo into a Lovable-connected repo, Lovable can use this metadata.
- **`DEPLOYMENT.md`** – This file.

Push these with the rest of the repo before or with your Git push to GitHub.
