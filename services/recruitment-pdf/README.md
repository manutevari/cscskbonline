# Recruitment PDF ingestion service

A small FastAPI service for validating recruitment notice metadata and extracting selectable text from official PDF notices. Pydantic validates the request metadata and response models.

## Run locally

Use Python 3.11 or newer.

    python -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    uvicorn app.main:app --reload --port 8010

On Windows PowerShell, activate the environment with:

    .venv\Scripts\Activate.ps1

Health check: GET http://localhost:8010/health

API docs: http://localhost:8010/docs

## Extract a PDF

POST multipart form data to /v1/pdf/extract with fields notice_id, engine_key, title, source_url and file. The source_url must use HTTPS. Only application/pdf and application/octet-stream uploads are accepted.

Example:

    curl -X POST http://localhost:8010/v1/pdf/extract \
      -F "notice_id=ssc-cgl-2026" \
      -F "engine_key=ssc-cgl" \
      -F "title=SSC CGL notification" \
      -F "source_url=https://ssc.gov.in/notice.pdf" \
      -F "file=@notice.pdf;type=application/pdf"

## Limits

- MAX_PDF_BYTES defaults to 20 MiB.
- MAX_PDF_PAGES defaults to 200.
- Extracted text is capped at 3,000,000 characters.
- Encrypted PDFs are rejected.
- Pages with fewer than 30 extracted non-whitespace characters are listed in ocr_required_pages.

## OCR status

This service does not yet perform OCR. It explicitly reports pages that likely need OCR so a separately configured OCR worker can process them. Do not treat an empty extracted page as proof that the official notice contains no text.

## Tests

    pytest -q

The tests use a generated blank PDF and validate metadata, upload handling, health and error cases. Integration against real official PDFs, OCR, authentication, rate limiting and deployment are not yet implemented.

## Security and deployment notes

Keep this service private behind authenticated service-to-service access when deployed. Do not expose it as an unauthenticated public upload endpoint. Configure request-size limits at the reverse proxy as well as in the application. The service returns extracted content and metadata; persistence to Supabase is handled by the existing recruitment backend in a later integration step.
