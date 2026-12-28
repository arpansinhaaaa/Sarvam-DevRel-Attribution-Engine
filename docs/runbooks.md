# Runbooks

Operational procedures for BuildTrail. Keep these short enough to follow under
pressure and update them after every incident or drill.

## Signals

| Signal | Where | What it means |
| --- | --- | --- |
| `GET /api/health` | Uptime monitor | `503` means the database is unreachable. `status: "degraded"` means the database is up but a cron job is stale or failed, or an integration has delivery errors. |
| `/status` | Public page | System-level status: database, latest cron run per job, version and check time. |
| `/app/settings/observability` | Workspace | Active alerts, recent errors and slow queries for this server instance, cron runs, integration health. |
| Vercel logs | Vercel dashboard | Structured JSON logs with `requestId`, `route`, `error` and PII-redacted messages. |
| Supabase dashboard | Supabase | Database health, connections, slow queries, backups and point-in-time restore. |

Every API response includes `x-request-id`. Use it to correlate a browser error
report, a Vercel log line and a Sentry event.

## Incident response

1. **Confirm the impact.** Check `/api/health`, `/status` and the Vercel
   deployment status. Decide whether the issue is an outage (database down),
   degraded service (stale cron, failing integrations, high latency) or a
   single-workspace bug.
2. **Stop the bleeding.** If the last deploy caused the issue, roll back first
   (see Rollback). If a secret leaked, rotate it first (see Secret rotation).
   If a migration caused it, stop writes and restore from backup if data was
   lost.
3. **Triage.** Open Vercel logs and filter by `level: "error"` or the
   `requestId` from the failing request. Check `/app/settings/observability`
   for active alerts, recent errors and slow queries. Check Supabase for
   connection limits, slow queries and disk usage.
4. **Communicate.** For a production outage, update `/status` by fixing the
   underlying signal (the page reads live data) and tell affected users what
   is happening and when the next update will come.
5. **Recover and verify.** After the fix, confirm `/api/health` returns
   `status: "ok"`, `/status` is operational, the failing flow works and error
   logs stop growing.
6. **Postmortem.** Write down the timeline, root cause, what fixed it and one
   concrete follow-up with an owner. Add a regression test when the bug can be
   reproduced.

## Rollback

### Application rollback (fastest)

1. Open the Vercel project → Deployments.
2. Find the last known-good production deployment.
3. Use **Promote to Production**. This switches traffic immediately without a
   rebuild.
4. Verify `/api/health` and `/status`.
5. Fix forward on `master`; do not leave production on an old commit for long.

### Code rollback (git)

1. Find the bad commit: `git log --oneline -10`.
2. Revert it: `git revert <sha>` (use `git revert -m 1 <sha>` for a merge).
3. Run `npm run typecheck`, `npm run lint`, `npm run test` and `npm run build`.
4. Push to `master` and let Vercel deploy.
5. Verify `/api/health` and `/status`.

### Database rollback

Migrations are additive and forward-only. Drizzle does not generate down
migrations.

- **Schema change caused a bug:** deploy the previous application version
  first. Additive columns and tables are safe for the old code to ignore.
- **Data was lost or corrupted:** restore from a Supabase backup or
  point-in-time restore into a new database, verify it with the backup restore
  drill, then point `DATABASE_URL` at the restored database and redeploy.
- **Never edit the production schema by hand.** Write a new forward migration
  that reverses the change, test it on a branch, then apply it.

## Cron failures and staleness

Expected jobs and thresholds:

| Job | Schedule | Stale after |
| --- | --- | --- |
| `daily` | Daily at 02:00 UTC | 26 hours |
| `weekly-reports` | Mondays at 04:00 UTC | 8 days |

1. Open `/app/settings/observability` → **Cron runs** and read the latest
   status and error.
2. Check Vercel → Cron Jobs for the run history and invocation logs.
3. Confirm `CRON_SECRET` is set in Vercel and matches the value used by the
   scheduler.
4. Re-run the job manually with the secret:
   `curl -H "Authorization: Bearer $CRON_SECRET" https://<app-url>/api/cron/daily`
   (or `/api/cron/weekly-reports`).
5. Confirm the new run appears with `status: "ok"` and `/api/health` returns
   to `status: "ok"`.
6. If the job fails repeatedly, read the error in the cron run row and fix the
   underlying cause before re-running.

## Integration delivery failures

1. Open `/app/settings/observability` → **Integration health** and find the
   integration with `errors`.
2. Open the integration page and read the last error and failure count.
3. Common causes: wrong signing secret, rotated webhook secret, stale
   timestamp, malformed payload or a revoked key.
4. Fix the secret or payload on the sender side, send a test event and confirm
   the integration returns to `healthy`.
5. If the integration is compromised, revoke it, rotate its secret and create
   a new one.

## Database outage

1. Check Supabase status and the project dashboard for connection limits,
   compute add-ons, disk usage and slow queries.
2. Confirm `DATABASE_URL` points at the transaction pooler (port `6543`) for
   runtime and that `DATABASE_POOL_MAX` is appropriate for the plan.
3. If the pooler is saturated, restart the Vercel deployment to reset
   connections, then investigate long-running queries in Supabase.
4. If the database is unreachable, `/api/health` returns `503` and `/status`
   shows an outage. Follow the Supabase incident guidance and restore from
   backup if data is damaged.

## Secret rotation

Rotate immediately if a secret is exposed in logs, a commit or a screenshot.

| Secret | Where to rotate | Effect |
| --- | --- | --- |
| `AUTH_SECRET` | Generate a new 32+ character value in Vercel | Existing sessions are invalidated; users sign in again. |
| `ENCRYPTION_KEY` | Rotate only with a migration plan | Encrypted integration secrets and protected emails need re-encryption. Do not rotate casually. |
| `CRON_SECRET` | Vercel env + scheduler config | Cron requests fail until both sides match. |
| `SARVAM_API_KEY` | Sarvam dashboard + Vercel env | AI features fail until redeployed. |
| `RESEND_API_KEY` | Resend dashboard + Vercel env | Email delivery pauses; the app continues without failing requests. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Upstash dashboard + Vercel env | Rate limiting and shared cache fall back to in-process memory. |
| GitHub OAuth client secret | GitHub developer settings + Vercel env | GitHub integration and sign-in with GitHub fail until updated. |

After rotating, redeploy, check `/api/health` and exercise the affected flow.

## Backup restore drill

Follow the **Backup restore drill** section in the README. Run it quarterly
and after any change to the backup or database setup.

## Dev-mode RSC error

During local development, Next.js can log a `frame.join` error that masks the
real server error. It is a dev-server rendering issue, not a production bug.
To see the real error, read the first error in the terminal output or run the
flow against a production build (`npm run build && npm run start`). If the
error appears in production logs, treat it as a normal server error and use
the `requestId` to trace it.
