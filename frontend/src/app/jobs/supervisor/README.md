# Recruitment Supervisor local dashboard

Route: `/jobs/supervisor`

The page is a responsive health/recovery console for the existing read-only LangGraph diagnosis endpoints:
- GET `/api/recruitment/supervisor/health`
- POST `/api/recruitment/supervisor/diagnose`

It polls every five minutes and can be manually refreshed. Current counts and activity are deliberately labeled unavailable/session-local until durable supervisor telemetry, source monitor, evidence review, and revision history services are connected. No sample recruitment rows or mock metrics are inserted.

Run locally from `frontend`:
```bash
npx next dev --webpack -p 3000
```
Then open `http://localhost:3000/jobs/supervisor`.

No deployment or database migration is performed by this page.
