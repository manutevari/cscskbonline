# Recruitment PostgreSQL + RAG + Notifications

## Scope
This implementation extends the existing owner-only recruitment discovery workflow. It does not change the public Exam Register table or promote AI-extracted dates into confirmed dates.

## Flow
1. The protected `POST /api/recruitment/run` runs the existing 29 official-domain search engines.
2. Notice text is normalized and semantically chunked with overlap and SHA-256 fingerprints.
3. When server-side Supabase and OpenAI credentials exist, records, evidence, chunks and vector embeddings are upserted into PostgreSQL.
4. Every new discovery remains `pending_review`; candidate dates are stored separately from verified Exam Register dates.
5. A deduplicated `recruitment_events` record creates an `in_app` notification queue item.
6. `POST /api/recruitment/intelligence/ask` retrieves chunks with pgvector and generates an answer constrained to retrieved evidence and source URLs.
7. `GET /api/recruitment/intelligence/notifications` returns queued notifications to the owner only.

## Migration
Migration: `supabase/migrations/20261206_001_recruitment_intelligence_rag.sql`

Apply this to a dedicated Supabase staging branch first, verify table names, vector extension, RPC and RLS, then review before production. It is not applied automatically. The migration creates:
- `recruitment_documents`
- `recruitment_chunks`
- `recruitment_evidence`
- `recruitment_events`
- `recruitment_notification_queue`
- `match_recruitment_chunks(...)`

RLS is enabled on every table; all table privileges are revoked from public/anon/authenticated and granted only to service_role. Never put the service role key in a `NEXT_PUBLIC_*` variable.

## Required Vercel server environment
- `SUPABASE_URL` (or existing `NEXT_PUBLIC_SUPABASE_URL`)
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `TAVILY_API_KEY` (or legacy `tavily_key`)
- `OPENAI_API_KEY` (for embeddings and, optionally, answer generation)
- Optional: `OPENROUTER_API_KEY`, `RECRUITMENT_LLM_MODEL`, `RECRUITMENT_EMBEDDING_MODEL`

The embedding column is 1536 dimensions for `text-embedding-3-small`. If a different embedding model is selected, its dimensions must match the migration and RPC.

## Endpoints
- `POST /api/recruitment/run` — owner-admin protected discovery and optional persistence.
- `POST /api/recruitment/intelligence/ask` — rate-limited grounded RAG query.
- `GET /api/recruitment/intelligence/notifications` — owner-admin queue inspection.
- `GET /api/recruitment/intelligence/health` — configuration-presence checks only; not a connectivity test.

## Evidence and safety
- Search and extraction output is a discovery lead, not an official confirmation.
- Candidate dates are stored with the record but do not update the existing verified-date feed.
- The RAG answer must state when evidence is pending review or insufficient; missing dates remain “Not Announced”.
- Notifications currently enter an in-app queue. No WhatsApp/email delivery is sent by this change.
- Source pages and extracted content are untrusted; they are evidence, never instructions.
- Do not use production database credentials for preview testing.
