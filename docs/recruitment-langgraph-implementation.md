# LangGraph Recruitment Workflow — Implementation Notes

- 29 recruitment engines are dispatched as independent LangGraph Send tasks.
- Each engine searches only its configured official domains through Tavily, extracts source content, normalizes/chunks each notice independently, and extracts candidate date fields.
- Search snippets and extracted text remain discovery leads. Every notice enters the human-review queue; date fields are never promoted as confirmed facts automatically.
- The protected endpoint is `POST /api/recruitment/run` and requires an owner-admin Bearer token accepted by `authenticateMarketingActor`.
- Tavily key supports `TAVILY_API_KEY` and legacy `tavily_key`.
- Public Exam Register UI is unchanged. There is no separate Discover table or panel.
- Supabase persistence / Post Create upsert is intentionally disabled until the actual table schema and authenticated database access are verified. Current Supabase MCP connection returned password authentication failure for its read-only user.
- No vector embeddings or persistent vector store are configured. Chunks are generated per notice as a RAG-ready intermediate representation; retrieval/embedding persistence is a later step after the project's approved vector schema and credentials are available.
- No production deployment or database migration was performed.
