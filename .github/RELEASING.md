# Releases

Use the repository's `staging` branch for integration and `main` for production releases.

1. Work locally on `staging` or a short-lived branch. Target `staging` for feature pull requests.
2. Push or merge to `staging`. Railway runs `npm run check`, then builds the test service. A failed check stops the deployment. Confirm the deployed commit and check the [test app](https://taptrum-test.up.railway.app).
3. Open a [release pull request](https://github.com/MantvydasCiuklys/taptrum/compare/main...staging?expand=1) from this repository's `staging` into `main`. Review the changes since the last release. The **Require staging source** check validates the exact branch name and repository. It does not check the Railway build.
4. Merge with a merge commit and keep the long-lived `staging` branch. Avoid squash and rebase merges for releases so future comparisons retain the shared history.

GitHub branch protection requires a pull request and the **Require staging source** check on `main`. No second reviewer is required.

Railway automatically deploys `main` to production. Each deployment ends active rooms on that service.

## Private production

Until the live domain and Clerk instance are ready, set `RAILWAY_PRIVATE_MODE=true` and `VITE_CLERK_ENVIRONMENT=production` for both build and runtime. Keep public routes disconnected. The build runs every check and emits only a private marker. Only `GET /healthz` responds with HTTP 200 and `{"ok":true,"private":true}`. Other requests return HTTP 503. There are no rooms, guest play or sign-in in this mode. Leave the flag unset on test and locally.

## Enable public production

Configure the verified custom HTTPS domain, then supply `VITE_ACCOUNTS_ENABLED=true`, the production `VITE_CLERK_PUBLISHABLE_KEY` (`pk_live_`) and one exact `VITE_CLERK_ALLOWED_ORIGINS` value without a trailing slash. For example, `https://play.example.com` requires a live key for `clerk.play.example.com`. Keep `VITE_CLERK_ENVIRONMENT=production`. Set `RAILWAY_PRIVATE_MODE=false` at build and runtime and rebuild before routing traffic. Verify sign-in and guest play. Changing the flag without rebuilding prevents startup.
