from hashlib import sha256
from io import BytesIO

from pypdf import PdfReader

from .schemas import PdfExtractionResponse, PdfMetadata, PdfPageText


class PdfIngestionError(ValueError):
    pass


def extract_pdf(
    data: bytes,
    metadata: PdfMetadata,
    *,
    max_pages: int = 200,
    max_characters: int = 3_000_000,
    minimum_text_characters_per_page: int = 30,
) -> PdfExtractionResponse:
    if not data.startswith(b"%PDF-"):
        raise PdfIngestionError("Uploaded file is not a valid PDF.")
    try:
        reader = PdfReader(BytesIO(data), strict=True)
        if reader.is_encrypted:
            raise PdfIngestionError("Encrypted PDFs are not supported.")
        page_count = len(reader.pages)
        if page_count < 1:
            raise PdfIngestionError("PDF contains no pages.")
        if page_count > max_pages:
            raise PdfIngestionError(f"PDF exceeds the {max_pages}-page limit.")

        pages: list[PdfPageText] = []
        ocr_required_pages: list[int] = []
        total_characters = 0
        for page_number, page in enumerate(reader.pages, start=1):
            text = " ".join((page.extract_text() or "").split())
            total_characters += len(text)
            if total_characters > max_characters:
                raise PdfIngestionError(
                    f"Extracted text exceeds the {max_characters}-character limit."
                )
            if len("".join(text.split())) < minimum_text_characters_per_page:
                ocr_required_pages.append(page_number)
            pages.append(
                PdfPageText(
                    page_number=page_number,
                    text=text,
                    character_count=len(text),
                )
            )
    except PdfIngestionError:
        raise
    except Exception as exc:
        raise PdfIngestionError("Unable to parse the supplied PDF.") from exc

    return PdfExtractionResponse(
        file_hash=sha256(data).hexdigest(),
        page_count=page_count,
        pages=pages,
        full_text="\n\n".join(page.text for page in pages if page.text),
        total_characters=total_characters,
        ocr_required_pages=ocr_required_pages,
        metadata=metadata,
    )
