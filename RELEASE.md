# TaskFlow 1.0 — Release candidate

React/Vite frontend, Express API, MongoDB and Socket.IO.

## Local verification
Use Node 22.12+ (or a supported newer Node version) and local MongoDB. Keep existing backend/.env unchanged. Run `npm ci` in each directory for a fresh checkout. Start backend with `npm run dev` and frontend with `npm run dev -- --port 5173 --strictPort` in separate terminals. Open http://localhost:5173. Run `bash scripts/release-check.sh` from the repository root. Tests use the dedicated local test database configured in backend/tests/test-env.js; never point tests at production.

## Hosting (separate frontend and API)
Choose a Node host supporting persistent WebSockets, a persistent filesystem for uploads, and a managed MongoDB instance. Use a single API instance initially: recurring jobs and socket state are not coordinated across replicas. Backend root: backend; install: npm ci; start: npm start. Set NODE_ENV=production, MONGO_URI, JWT_SECRET (generate with openssl rand -hex 32), CORS_ORIGIN and FRONTEND_URL to the exact HTTPS frontend origin (no trailing slash). PORT is supplied by the host. Use HTTPS and configure proxy trust narrowly for your actual proxy before public release; do not blindly trust forwarded headers. Verify the host preserves Origin and WebSocket upgrades. Persist and back up the upload directory and database.
Frontend root: frontend; build: npm ci && npm run build; publish: dist. Set VITE_API_URL to the HTTPS API origin without /api or trailing slash. Rebuild after changing it. Configure SPA fallback to index.html (Netlify-style redirect included). Never put secrets in VITE variables.

## Release gate
Verify /api/health, signup/login, project isolation across two accounts, viewer write rejection, team member removal, attachments authorization and persistence, notifications, reconnect, recurring jobs, Gantt dependencies and mobile layout. Run dependency audits and resolve material findings. Confirm backup/restore, rate limiting behind proxy and HTTPS. Existing 30 passing tests do not establish full security or production readiness. Hosting has not been provisioned.
