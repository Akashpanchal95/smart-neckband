# Smart Neckband

A full-stack pet health monitoring platform with smart neckband telemetry, AI health insights, real-time analytics, and tele-vet features.

## Features

- **Dashboard** – Live health metrics (heart rate, temperature, activity) per dog
- **Dogs & Devices** – Register dogs, assign devices, manage pets
- **Trends & Analytics** – Historical charts, breed benchmarks, AI insights
- **Location Tracker** – Map view, mark-as-lost, last known position
- **Tele-Vet** – Connect with verified vets (chat, audio, video)
- **AI Health** – Stress/sleep/activity analysis, AI chat
- **Medical Reminders** – Vaccination and care reminders
- **Admin Panel** – Users, devices, vets, real-time analytics, lost-pet ops, AI governance

## Tech Stack

| Layer      | Stack                          |
|-----------|---------------------------------|
| Frontend  | React 19, TypeScript, Vite, React Router, Recharts, Leaflet, Axios |
| Backend   | Node.js, Express 5, TypeScript, PostgreSQL |
| Auth      | JWT (user + admin)             |
| AI        | Gemini / OpenAI (configurable)|

## Prerequisites

- **Node.js** 18+ (LTS recommended)
- **PostgreSQL** 14+
- **npm** or **yarn**

## Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/smart-neckband.git
cd smart-neckband
```
(Replace `YOUR_USERNAME` with your GitHub username.)

### 2. Environment setup

**Backend**

- Copy the example env file and edit with your values:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and set:

- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` – PostgreSQL connection
- `PORT` – API server port (default `3001`)
- `JWT_SECRET` – Secret for JWT signing (use a strong random string in production)
- `AI_PROVIDER` – `gemini` or `openai`
- `GEMINI_API_KEY` or `OPENAI_API_KEY` – API key for the chosen provider

**Frontend**

- API URL: set `VITE_API_URL` when building for production (e.g. `https://your-api.railway.app`). Default in dev is `http://localhost:3001` (see `frontend/src/config.ts`).

### 3. Install dependencies

From the **project root**:

```bash
npm run install:all
```

Or manually:

```bash
npm install
cd backend && npm install
cd ../frontend && npm install
```

### 4. Database setup

Create the database and seed tables/users (run from project root):

```bash
cd backend
npm run setup-db
cd ..
```

This creates the DB if missing, tables, seed users (admin + regular users), sample dogs, device data, vets, and reminders. Default credentials are in [docs/LOGIN_CREDENTIALS.md](docs/LOGIN_CREDENTIALS.md).

### 5. Run the application

**Option A – Run both backend and frontend from root**

```bash
npm run dev
```

**Option B – Run in separate terminals**

Terminal 1 – Backend:

```bash
npm run dev:backend
```

Terminal 2 – Frontend:

```bash
npm run dev:frontend
```

- **Frontend:** http://localhost:5173  
- **Backend API:** http://localhost:3001  

### 6. (Optional) Telemetry simulation

To keep generating sample device data (for dashboard/analytics):

```bash
cd backend
npm run ingest
```

Leave it running; it inserts telemetry for dogs that have a device assigned.

## Scripts Reference

| Command | Where | Description |
|--------|--------|-------------|
| `npm run install:all` | Root | Install deps for root, backend, frontend |
| `npm run dev` | Root | Run backend + frontend in parallel |
| `npm run dev:backend` | Root | Run API only |
| `npm run dev:frontend` | Root | Run frontend only |
| `npm run build` | Root | Build backend + frontend |
| `npm run setup-db` | backend | Create DB, tables, seed data |
| `npm run verify-db` | backend | Verify DB connection and tables |
| `npm run ingest` | backend | Start telemetry simulation |
| `npm run reset-admin` | backend | Reset admin password |

## Default Login (after `setup-db`)

- **Admin:** `admin@neckband.com` / `admin123`  
- **User:** `john.doe@example.com` / `user123`  

See [docs/LOGIN_CREDENTIALS.md](docs/LOGIN_CREDENTIALS.md) for more accounts.

## Project structure

```
smart-neckband/
├── backend/           # Express API
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── db.ts
│   │   └── server.ts
│   ├── .env           # Not in git – copy from .env.example
│   └── package.json
├── frontend/          # React app
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── config.ts  # API_BASE_URL
│   │   └── App.tsx
│   └── package.json
├── docs/              # Extra documentation
├── package.json       # Root scripts
├── .gitignore
└── README.md
```

## Deploy to Lovable

To deploy the app with [Lovable](https://lovable.dev) (hosting at `*.lovable.app`):

1. Push this repo to GitHub (see [Pushing to GitHub](#pushing-to-github) below).
2. Follow **[DEPLOYMENT.md](DEPLOYMENT.md)** for:
   - Connecting this codebase to a Lovable project (Lovable does not import existing repos; the doc describes the workaround).
   - Deploying the **backend** separately (e.g. Railway, Render) and setting the frontend API URL.
   - Publishing the frontend via Lovable.

The repo includes **`lovable.json`** (project name, description, dependencies) so Lovable can recognize the project once the repo is synced.

## Steps to push to GitHub

### 1. Create the repository on GitHub

1. Go to [github.com](https://github.com) and sign in.
2. Click **+** (top right) → **New repository**.
3. **Repository name:** `smart-neckband`
4. **Description (optional):** `Pet health monitoring platform with smart neckband telemetry, AI insights, real-time analytics, and tele-vet. React + Express + PostgreSQL.`
5. Choose **Public** (or Private).
6. **Do not** check "Add a README", ".gitignore", or "license" (you already have them locally).
7. Click **Create repository**.

### 2. Open terminal in the project folder

```bash
cd /path/to/smart-neckband
```
(Use the actual path where your `smart-neckband` folder is.)

### 3. Initialize Git (if not already)

```bash
git init
```
(Skip if you already ran `git init` before.)

### 4. Stage all files

```bash
git add .
```

### 5. Check what will be committed

```bash
git status
```
- You should **not** see `backend/.env` or `node_modules` or `dist/`. If you do, check [.gitignore](.gitignore).

### 6. Commit

```bash
git commit -m "Initial commit: Smart Neckband app"
```

### 7. Set branch to main

```bash
git branch -M main
```

### 8. Add GitHub as remote

Replace `YOUR_USERNAME` with your GitHub username:

```bash
git remote add origin https://github.com/YOUR_USERNAME/smart-neckband.git
```

### 9. Push to GitHub

```bash
git push -u origin main
```
Enter your GitHub username and password (or personal access token) if prompted.

---

**After pushing:** Anyone who clones the repo should copy `backend/.env.example` to `backend/.env`, run `npm run install:all`, and `npm run setup-db`.

## Environment variables (backend)

| Variable | Required | Description |
|----------|----------|-------------|
| `DB_HOST` | Yes | PostgreSQL host |
| `DB_PORT` | No | Default `5432` |
| `DB_USER` | Yes | DB user |
| `DB_PASSWORD` | Yes | DB password |
| `DB_NAME` | No | Default `neckband` |
| `PORT` | No | API port, default `3001` |
| `JWT_SECRET` | Yes | JWT signing secret |
| `AI_PROVIDER` | No | `gemini` or `openai` |
| `GEMINI_API_KEY` | If Gemini | Gemini API key |
| `OPENAI_API_KEY` | If OpenAI | OpenAI API key |

## License

ISC
