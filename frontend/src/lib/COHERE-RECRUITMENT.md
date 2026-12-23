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

## OCR flow and safeguards

- PDF download is capped at 18 MB.
- PDF.js examines at most 12 pages for selectable text; OCR fallback rasterizes at most 5 pages at scale 1.35.
- OCR triggers only when fewer than 80 non-whitespace selectable characters are extracted and `COHERE_API_KEY` is configured.
- PNG images are sent to Cohere Parse; resulting text continues through the existing chunker and Command date extraction fallback.
- Model output remains candidate-only; official evidence verification and human review remain required.
