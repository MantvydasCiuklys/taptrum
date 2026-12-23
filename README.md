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

## Checks

`npm run check` runs the linter, type-checks the client and server, and runs the tests. The tests play every game from the lobby to the final screen with 12 players, and send malformed moves to each one. The check runs in two places, without GitHub Actions:

- Before each `git push`. `npm ci` copies `scripts/pre-push` into your local Git hooks unless you already have one. Skip it once with `git push --no-verify`.
- In the Railway build. A failed check stops the deployment and leaves the running version up.

`npm run test:e2e` builds the app and plays three games in Chrome, with a host and two phones. Set `CHROMIUM` to use another browser.

## Add a game

The type check or the tests fail until each of these has an entry for the new game.

1. `shared/games.mjs` has the title, player count, timing and rules.
2. `server/registry.mjs` says how the server deals, checks and scores it. Put the logic in its own `server/` module.
3. `src/gameInfo.ts` has the library pitch, section, filters and search words.
4. `src/play/screens.ts` picks the component for a round and, optionally, the final result.
5. `test/bots.mjs` has a player that makes valid moves.

Then add a practice round in `src/practice`, a cover, and any custom button labels in `src/play/round.ts`. Save the cover as WebP at three widths: 1024 pixels in `public/games`, 720 in `public/games/720` and 256 in `public/games/256`.

## Add cards

Questions, words and prompts are in `server/decks`. Add new cards at the end of a list, and correct old ones where they are. Browsers remember the cards a host has already played by their position, so moving or removing one makes them repeat or skip others. Holiday cards are in the `winter-` files and stay out of ordinary games.

## Railway

Connect the repository's `main` branch to one Railway service. The included `railway.json` specifies the build, start command, replica count and health check. Set `RAILPACK_NO_SPA=1` to run the Node server. Railway supplies `PORT`. Leave `VITE_TRANSPORT` unset for Socket.IO. The separate `build:site` command targets the Worker and D1 version.

On the host screen, Space, → and presentation clickers start the round and move on from results. P pauses and resumes the clock.

Rooms live in the Node process. With a volume attached, a deployment pauses each game, saves the open rooms to `open-rooms.json` and reopens them in the new version, where the host taps **Resume game**. The new process deletes that file as soon as it has read it. Photo Finish goes back to the lobby, because pictures are never saved. Without a volume, or after a crash, active rooms end. Keep a single replica until room state and Socket.IO events are shared across processes.

An unexpected error affects only the room it happened in. The server logs the game and stage without names, answers or room codes, then returns that room to the lobby if the round can’t continue. The limits per network address are in `server/clients.mjs`, sized for a venue with 20 full rooms. Beyond 40 wrong room codes in a minute, new joins from that address wait. People who already have a seat can always reconnect. A screen that a browser can’t draw is logged as `Broken screen` with the game, the step and the place in the code. That tab reloads once by itself and keeps its seat. A device that stops reading its messages is dropped and can rejoin. The Worker version has no limits per network, so put a rate limit in front of it before making it public.

## Saved groups

A signed-in host can save a room as a group, so wins carry over between nights. Players don't need an account. The server keeps groups in one SQLite file, `taptrum.db`, in `DATA_DIR`. On Railway, attach a volume and leave `DATA_DIR` unset, because Railway supplies the volume's path. Turn on daily backups for the volume. Without a folder or without accounts, everything else works and groups are off.

The database holds group names, the host's Clerk user ID, player names and icons, and who played and won each game. It never holds answers, drawings, photos or custom cards. Phones are recognized by an HTTP-only cookie, stored as a hash. Groups unused for 18 months are deleted. All queries are in `server/store.mjs`, and `server/groups.mjs` has the HTTP routes. The host can rename or delete a group, merge duplicate people and remove someone from the library. The Worker version has no saved groups.

## Optional accounts

The library and QR flow work with `VITE_ACCOUNTS_ENABLED=false`. To enable account controls, set it to `true` and use the following build variables.

| `VITE_CLERK_ENVIRONMENT` | `VITE_CLERK_PUBLISHABLE_KEY` | `VITE_CLERK_ALLOWED_ORIGINS` |
| --- | --- | --- |
| `development` | Taptrum `pk_test_` | `http://localhost:5173` |
| `test` | Taptrum `pk_test_` | The test service's exact HTTPS origin |
| `production` | Taptrum `pk_live_` | A verified custom HTTPS origin with matching Clerk host, e.g. `https://play.example.com` and `clerk.play.example.com` |

Locally copy `.env.example` to `.env.development.local`, enter the development values and run `npm run dev`. The example sets `PORT=5173`. Open the configured origin and select **Sign in** in the library. Joining on LAN addresses stays guest-only.

On Railway leave `PORT` to Railway and rebuild after any change. Specify exactly one origin without a path, trailing slash or wildcard. When `VITE_CLERK_ENVIRONMENT` is omitted, the original behavior remains. Dev servers accept development keys and builds accept live keys. Never put a secret key in a `VITE_` variable. Authentication alone grants no premium privileges. Verify sessions and entitlements on the server before adding paid features.
