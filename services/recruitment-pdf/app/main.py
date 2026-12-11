import os

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pydantic import ValidationError

from .pdf_extractor import PdfIngestionError, extract_pdf
from .schemas import PdfExtractionResponse, PdfMetadata

MAX_PDF_BYTES = int(os.getenv("MAX_PDF_BYTES", str(20 * 1024 * 1024)))
MAX_PDF_PAGES = int(os.getenv("MAX_PDF_PAGES", "200"))

app = FastAPI(
    title="CSC SKB Recruitment PDF Ingestion",
    version="0.1.0",
    description="Validated extraction of text and metadata from official recruitment PDFs.",
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "recruitment-pdf"}


@app.post("/v1/pdf/extract", response_model=PdfExtractionResponse)
async def extract_recruitment_pdf(
    file: UploadFile = File(...),
    notice_id: str = Form(...),
    engine_key: str = Form(...),
    title: str = Form(...),
    source_url: str = Form(...),
) -> PdfExtractionResponse:
    if file.content_type not in ("application/pdf", "application/octet-stream"):
        raise HTTPException(status_code=415, detail="Only PDF uploads are accepted.")

    data = await file.read(MAX_PDF_BYTES + 1)
    if len(data) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="PDF exceeds the configured size limit.")

    try:
        metadata = PdfMetadata(
            notice_id=notice_id,
            engine_key=engine_key,
            title=title,
            source_url=source_url,
        )
        return extract_pdf(data, metadata, max_pages=MAX_PDF_PAGES)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=exc.errors(include_url=False)) from exc
    except PdfIngestionError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    finally:
        await file.close()
