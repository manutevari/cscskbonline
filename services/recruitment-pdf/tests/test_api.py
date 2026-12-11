from io import BytesIO

from fastapi.testclient import TestClient
from pypdf import PdfWriter

from app.main import app
from app.pdf_extractor import PdfIngestionError, extract_pdf
from app.schemas import PdfMetadata

client = TestClient(app)


def make_pdf() -> bytes:
    writer = PdfWriter()
    writer.add_blank_page(width=612, height=792)
    output = BytesIO()
    writer.write(output)
    return output.getvalue()


def valid_metadata() -> dict[str, str]:
    return {
        "notice_id": "notice-test-001",
        "engine_key": "ssc-cgl",
        "title": "SSC CGL test notice",
        "source_url": "https://ssc.gov.in/notice.pdf",
    }


def test_health_endpoint() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_metadata_requires_https() -> None:
    payload = valid_metadata()
    payload["source_url"] = "http://ssc.gov.in/notice.pdf"
    try:
        PdfMetadata(**payload)
        assert False, "HTTP source URL should be rejected"
    except ValueError:
        pass


def test_rejects_non_pdf_bytes() -> None:
    metadata = PdfMetadata(**valid_metadata())
    try:
        extract_pdf(b"not a pdf", metadata)
        assert False, "Invalid PDF should be rejected"
    except PdfIngestionError:
        pass


def test_extract_endpoint_accepts_pdf_and_marks_ocr_page() -> None:
    response = client.post(
        "/v1/pdf/extract",
        data=valid_metadata(),
        files={"file": ("notice.pdf", make_pdf(), "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["page_count"] == 1
    assert body["ocr_required_pages"] == [1]
    assert len(body["file_hash"]) == 64


def test_extract_endpoint_rejects_wrong_content_type() -> None:
    response = client.post(
        "/v1/pdf/extract",
        data=valid_metadata(),
        files={"file": ("notice.txt", b"hello", "text/plain")},
    )
    assert response.status_code == 415
