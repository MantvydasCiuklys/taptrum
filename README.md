# Taptrum

[Play Taptrum](https://taptrum-test.up.railway.app) on a shared screen. Pick a game, then have everyone scan the QR code or enter the four-letter room code on their phones. Hosting and joining work without an account.

[Flip It](https://taptrum-test.up.railway.app/?game=flip-it) also works with one phone. Choose **Host game** and **One phone**, then pass it around. Hold the screen facing your friends at forehead height. Tilt down for a correct guess or up to pass, then return upright. Motion controls need HTTPS and a supported device. Friends can tap instead. Pair a TV for a live scoreboard that keeps the active word off the big screen.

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

The library and QR flow work with `VITE_ACCOUNTS_ENABLED=false`. To enable account controls, set it to `true` and use the following build variables.

| `VITE_CLERK_ENVIRONMENT` | `VITE_CLERK_PUBLISHABLE_KEY` | `VITE_CLERK_ALLOWED_ORIGINS` |
| --- | --- | --- |
| `development` | Taptrum `pk_test_` | `http://localhost:5173` |
| `test` | Taptrum `pk_test_` | The test service's exact HTTPS origin |
| `production` | Taptrum `pk_live_` | A verified custom HTTPS origin with matching Clerk host, e.g. `https://play.example.com` and `clerk.play.example.com` |

Locally copy `.env.example` to `.env.development.local`, enter the development values and run `npm run dev`. The example sets `PORT=5173`. Open the configured origin and select **Sign in** in the library. Joining on LAN addresses stays guest-only.

On Railway leave `PORT` to Railway and rebuild after any change. Specify exactly one origin without a path, trailing slash or wildcard. When `VITE_CLERK_ENVIRONMENT` is omitted, the original behavior remains. Dev servers accept development keys and builds accept live keys. Never put a secret key in a `VITE_` variable. Authentication alone grants no premium privileges. Verify sessions and entitlements on the server before adding paid features.
