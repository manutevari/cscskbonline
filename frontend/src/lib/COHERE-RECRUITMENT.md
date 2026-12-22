# Cohere recruitment extraction integration

This feature branch adds Cohere as a candidate extraction fallback while retaining the existing notice chunker in `recruitment-rag.ts`.

## Environment

- `COHERE_API_KEY` (or `CO_API_KEY` / `cohere_api_key`): server-only Cohere API key
- `COHERE_PARSE_MODEL` (optional): Parse model override; default `parse-v5.1`
- `COHERE_EXTRACT_MODEL` (optional): Command model override; default `command-a-plus-05-2026`

Never expose these variables in client-side code or NEXT_PUBLIC variables.

## Behavior

- Recruitment graph still uses PDF.js selectable-text extraction first.
- For date fields missing from regex extraction, graph calls Cohere Command structured JSON extraction.
- Existing regex date candidates take precedence; Command candidates fill only null fields.
- Existing chunking, overlap, content hashes, metadata and pending-review flow remain unchanged.
- `cohere-recruitment.ts` exports the Parse OCR helper. The graph now rasterizes up to five pages from PDFs with very little selectable text using `@napi-rs/canvas`, converts each page to PNG data URI, and sends it to Cohere Parse. The PDF scan and image payload are bounded.
- Cohere output is an unverified candidate only. Public verified-date feed must continue to require official evidence and review/adjudication.

## Follow-up needed for full scanned-PDF OCR

Render scanned PDF pages to PNG/JPEG data URIs (bounded page count and image size), call `parseRecruitmentNoticeImage` when PDF.js text is absent/low quality, then pass the returned text into the existing `chunkNotice` and date-extraction path. Keep an explicit human-review gate for conflicting or uncertain candidates.
