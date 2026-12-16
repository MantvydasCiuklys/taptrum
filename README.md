# Taptrum

[Play Taptrum](https://taptrum.up.railway.app) on a shared screen. Pick a game, then have everyone scan the QR code or enter the four-letter room code on their phones. Hosting and joining work without an account.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) on the host. For local games, phones need to be on the same Wi-Fi. The QR code uses a local network address. Set `JOIN_ORIGIN` to override that address if needed.

For a production build, run `npm run build` followed by `npm start`. The Node server serves the Vite bundle, handles Socket.IO connections on the same port and responds to `GET /healthz`.

## Railway

Connect the repository's `main` branch to one Railway service. The included `railway.json` specifies the build, start command, replica count and health check. Set `RAILPACK_NO_SPA=1` to run the Node server. Railway supplies `PORT`. Leave `VITE_TRANSPORT` unset for Socket.IO. The separate `build:site` command targets the Worker and D1 version.

Rooms live in the Node process. A restart or deployment ends active rooms. Keep a single replica until room state and Socket.IO events are shared across processes.

## Optional accounts

The public deployment uses `VITE_ACCOUNTS_ENABLED=false`. The game library and QR join flow run without Clerk. To preview account controls locally, copy `.env.example` to `.env.development.local`, set `VITE_ACCOUNTS_ENABLED=true` and set `VITE_CLERK_PUBLISHABLE_KEY` to the Taptrum development publishable key from the Clerk dashboard. Restart the dev server and select **Sign in** in the library.

Production builds only accept a live publishable key. Before turning on accounts, configure a production instance in Clerk with a domain you control, set the two build variables on Railway and redeploy. Never put a secret key in a `VITE_` variable. Authentication alone grants no premium privileges. Verify sessions and entitlements on the server before adding paid features.
