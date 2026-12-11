from datetime import datetime, timezone
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator


class PdfMetadata(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    notice_id: str = Field(min_length=1, max_length=160)
    engine_key: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=500)
    source_url: HttpUrl
    retrieved_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    @field_validator("source_url")
    @classmethod
    def require_https(cls, value: HttpUrl) -> HttpUrl:
        if value.scheme != "https":
            raise ValueError("source_url must use HTTPS")
        return value


class PdfPageText(BaseModel):
    page_number: int = Field(ge=1)
    text: str
    character_count: int = Field(ge=0)


class PdfExtractionResponse(BaseModel):
    file_hash: str = Field(pattern=r"^[a-f0-9]{64}$")
    page_count: int = Field(ge=1)
    pages: list[PdfPageText]
    full_text: str
    total_characters: int = Field(ge=0)
    ocr_required_pages: list[int]
    metadata: PdfMetadata
