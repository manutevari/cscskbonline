# PR #141 governance integration tests

This suite is intended for a disposable local Supabase database only. It uses synthetic records and wraps all fixtures in a transaction that is rolled back.

Run after applying the reviewable governance migration to the local database:
```bash
npx supabase start
npx supabase db reset
psql "$LOCAL_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/20270101_recruitment_governance.sql
```

Set LOCAL_DATABASE_URL from `npx supabase status` and verify it is loopback. Never use hosted credentials.

The SQL tests exercise idempotent candidate creation, reviewer authorization, approval-vs-publication separation, service-role mutation denial, and append-only revision protection. Corrigendum revision creation should be exercised by inserting a second synthetic candidate for the same source and approving it through the reviewer RPC; extend this test once local runtime behavior is confirmed.

These tests are not claimed as executed until run against local Supabase. The migration is reviewable only and must not be applied to production without separate approval.
