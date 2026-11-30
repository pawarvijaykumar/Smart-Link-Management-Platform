# AGENTS.md

## Layout and entrypoints

- Two independent npm projects; there is no root `package.json` or workspace. Run installs and scripts inside `backend/` or `frontend/`. Both READMEs contain no real project guidance.
- Backend entrypoint is `backend/src/server.js` -> `src/app.js` -> `src/config/db.js`. `backend/src/index.js` is stale and must not be run (it references an undefined `imageRouter`).
- Frontend is React 19 + Vite with hand-rolled routing, not react-router:
  - Public/auth routes branch on `window.location.pathname` in `frontend/src/App.jsx`, using `navigateTo`/`history.pushState`.
  - Dashboard pages branch on `activeView` with matching sidebar items. Adding a page requires the view state, a sidebar entry, and a render branch.
  - Most dashboard code lives in `frontend/src/App.jsx` (~6.5k lines); shared components are in `src/components`, marketing pages in `src/marketing`.
- Duplicate components exist: `frontend/src/Login.jsx` and `frontend/src/ClicksOverviewChart.jsx` are the imported ones; the copies under `src/components/` are unused. Check the import path before editing either.

## Commands

- Backend: `cd backend`, then `npm run dev` (`node --watch src/server.js`) or `npm start`.
- Frontend: `cd frontend`, then `npm run dev`; verify changes with `npm run build`.
- `npm run lint` currently fails with ~377 pre-existing errors. Do not use it as a gate or mass-fix unrelated files.

## Config and environment

- `backend/.env` is gitignored. `.env.example` is incomplete: the app also needs `JWT_SECRET` (auth returns 500 without it), `IMAGEKIT_PUBLIC_KEY` / `IMAGEKIT_PRIVATE_KEY` / `IMAGEKIT_URL_ENDPOINT` (uploads), `GOOGLE_CLIENT_ID` (Google login), and `ADMIN_EMAILS` (admin feedback).
- DB startup (`backend/src/config/db.js`) tries `MONGO_URI` (Atlas) for 4s; in development it falls back to `LOCAL_MONGO_URI` or `mongodb://127.0.0.1:27017/smartlink`; in production it exits on failure. `server.js` forces DNS `8.8.8.8`/`1.1.1.1` for Atlas SRV. If Atlas is unreachable, start local MongoDB instead of editing connection code.
- Frontend API base resolves `VITE_API_BASE_URL` -> `VITE_API_URL` -> `http://localhost:5000`, then `/api`. A Vite `/api` proxy exists but the app normally uses the absolute URL. Set `VITE_API_BASE_URL` to the machine's LAN IP when testing QR scans from a phone.
- Auth: access JWT is in `localStorage.token` (plus `user`); the refresh token is an httpOnly cookie refreshed via `POST /api/v1/users/refresh-token` with `withCredentials`, and a 401 response interceptor in `App.jsx` retries. Do not break cookie/CORS behavior (CORS currently allows every origin with credentials enabled).

## Backend quirks

- Backend is ESM (`"type": "module"`); use `import` and explicit `.js` extensions.
- Route order in `backend/src/routes/link.routes.js` is load-bearing: public `GET /:shortCode` stays last so it does not swallow `/my-links`, `/user/analytics/*`, or `/:shortCode/history`.
- The users router is mounted at both `/api/users` and `/api/v1/users`; the frontend uses `/api/v1`.
- Click tracking performs two writes: an atomic `$inc` on `Link.clicks` for lifetime totals and a `Click` document for analytics. Do not add another increment.
- User-facing timestamps are IST (`Asia/Kolkata`), formatted server-side in controllers and by a helper in `App.jsx`.

## Styling

- Tailwind v4 is imported in `index.css`, but nearly all UI is hand-written CSS.
- Theme comes from CSS variables in `src/tokens.css` plus `data-theme`, `data-preset`, `data-bg`, `data-accent`, and `data-density` on `<html>`. Defaults for new/logged-out users are light cream/brown, not dark navy; support both themes rather than hardcoding one palette.
- `index.html` has a pre-hydration theme script that duplicates logic in `context/AppearanceContext.jsx`; appearance changes must update both. Appearance is cached per user under `smartlink_appearance_<userId>`; public pages use `smartlink_public_mode`.
- CSS is split across `index.css`, `App.css`, `AuroraTheme.css`, `tokens.css`, and per-component files. Search existing selectors first; duplicate or conflicting rules have caused real bugs here.

## Tests and scratch

- No test runner or CI config. `backend/test_*.js` are standalone scripts: run `node test_x.js` from `backend/`. Some self-host Express via `http.createServer(app)`; others expect `http://localhost:5000`. They use `MONGO_URI` or fall back to local `smartlink_test` and create/delete fixtures - do not point them at a real database casually.
- `scratch/` holds one-off Chrome/CDP scripts with hardcoded local paths; it is not part of the build or CI.

## Shell

- The environment shell is Windows PowerShell: `&&` is invalid; use `;` or separate commands.
