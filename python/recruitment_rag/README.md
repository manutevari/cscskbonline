# Official Recruitment Notification RAG Date Pipeline

## Flow
1. Ingest official notification artifacts (PDF, DOCX, HTML/HTM, TXT, Markdown, CSV, XLSX, XML, JSON). PDF page markers preserve page context. Scanned-only PDFs fail closed and require OCR.
2. Normalize extracted text and compute SHA-256 content hash.
3. Segment sentence/paragraph spans; embed with Sentence Transformers; use NumPy cosine similarity between adjacent segment vectors to form semantic boundaries. Apply deterministic max-character splitting with overlap (defaults: 1,200 chars / 200 overlap).
4. Retrieve chunks relevant to recruitment/date-field query by cosine similarity. Retrieval is evidence discovery, not verification.
5. Validate extraction using strict Pydantic schemas. Extra fields, invalid date values, invalid confidence, and invalid schema fail closed.
6. Verify allowlisted official host, exact evidence quote, notification URL identity, evidence chunk match, and cosine threshold.
7. Keep records pending review. Only a human/authorized review can set verified; public feed requires verified status and all evidence gates.
8. Store append-only evidence revisions in Supabase. Preserve conflicting claims/source hashes; only verified, non-conflicting dates are exposed.

## Notes
- Semantic chunking and NumPy cosine similarity live in semantic_chunker.py.
- This package is an isolated Python pipeline scaffold. It must be connected to the authenticated scan route, extraction provider, Supabase evidence ledger, and review/promotion workflow before production dates appear.
- Government suffixes are a baseline, not proof. Configure explicit issuer/domain allowlists; avoid lookalike domains.
- OCR for image-only documents and review UI are separate integrations; extraction success alone never publishes dates.
