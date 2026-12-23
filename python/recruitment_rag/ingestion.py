from __future__ import annotations
import hashlib
from pathlib import Path
from bs4 import BeautifulSoup
import fitz
from docx import Document
from openpyxl import load_workbook
SUPPORTED = {".pdf", ".docx", ".html", ".htm", ".txt", ".md", ".csv", ".xlsx", ".xml", ".json"}

def extract_text(path: str | Path) -> tuple[str, str]:
    path = Path(path)
    ext = path.suffix.lower()
    if ext not in SUPPORTED:
        raise ValueError(f"Unsupported notification format: {ext}")
    if ext == ".pdf":
        with fitz.open(path) as pdf:
            text = "\\n".join(f"\\n[PAGE {i + 1}]\\n" + page.get_text("text") for i, page in enumerate(pdf))
    elif ext == ".docx":
        doc = Document(path)
        text = "\\n".join([p.text for p in doc.paragraphs] + [" | ".join(c.text for c in row.cells) for table in doc.tables for row in table.rows])
    elif ext in {".html", ".htm", ".xml"}:
        text = BeautifulSoup(path.read_text(encoding="utf-8", errors="replace"), "html.parser").get_text(" ", strip=True)
    elif ext == ".xlsx":
        wb = load_workbook(path, read_only=True, data_only=True)
        text = "\\n".join(" | ".join(str(cell) for cell in row if cell is not None) for ws in wb.worksheets for row in ws.iter_rows(values_only=True))
        wb.close()
    else:
        text = path.read_text(encoding="utf-8", errors="replace")
    if len(text.strip()) < 80:
        raise ValueError("Notification text extraction produced insufficient text; OCR/manual review required")
    return text, hashlib.sha256(text.encode("utf-8")).hexdigest()
