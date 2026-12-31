# ImpactLink v2 — Professional Full-Stack Edition

Upgraded from demo to a persistent, authenticated full-stack web application.

## What Was Upgraded
- **Real Email & Password Auth**: Registration and login validate email format and password hash (SHA-256) on the backend.
- **One-Time Session Persistence**: Once an Admin or NGO Lead signs in, the session token is saved on both the backend (`backend/data/db.json`) and browser `localStorage`, so refreshing or reopening the app keeps them logged in without re-entering the password.
- **Permanent Add / Remove**: Every campaign, organization, volunteer, resource, emergency incident, and task added or deleted by Admin/users is permanently persisted in `backend/data/db.json`.

## Default Seeded Accounts
- **Admin:** `admin@impactlink.org` / `Admin@2026`
- **NGO Lead:** `lead@hopebridge.org.bd` / `Ngo@2026`

## How to Run in VS Code
1. Open `impactlink-fullstack-v2` in VS Code.
2. **Terminal 1 (Backend):**
   ```bash
   cd backend
   npm install
   npm start
   ```
3. **Terminal 2 (Frontend):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`.
