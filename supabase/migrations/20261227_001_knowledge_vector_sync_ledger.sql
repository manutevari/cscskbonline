-- Pinecone vector synchronization ledger for the CSCSKB knowledge base.
-- Apply to staging first; this migration does not invoke Pinecone or alter production data.
begin;

create table if not exists public.knowledge_vector_sync (
  id bigint generated always as identity primary key,
  document_id uuid not null references public.knowledge_documents(id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  vector_id text not null,
  namespace text not null default 'cscskb-knowledge',
  sync_status text not null default 'pending'
    check (sync_status in ('pending', 'synced', 'failed', 'deleted')),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  synced_at timestamptz,
  metadata_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (document_id, chunk_index),
  unique (namespace, vector_id)
);

create index if not exists knowledge_vector_sync_status_updated_idx
  on public.knowledge_vector_sync(sync_status, updated_at);
create index if not exists knowledge_vector_sync_document_idx
  on public.knowledge_vector_sync(document_id);

alter table public.knowledge_vector_sync enable row level security;
revoke all on public.knowledge_vector_sync from public, anon, authenticated;
grant select, insert, update, delete on public.knowledge_vector_sync to service_role;
grant usage, select on sequence public.knowledge_vector_sync_id_seq to service_role;

commit;
