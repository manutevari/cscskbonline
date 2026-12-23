from __future__ import annotations
from datetime import date
from enum import Enum
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, model_validator

class DateField(str, Enum):
    APPLICATION_START = "application_start"
    APPLICATION_LAST_DATE = "application_last_date"
    CORRECTION_WINDOW = "correction_window"
    EXAM_DATE = "exam_date"
    ADMIT_CARD = "admit_card"
    RESULT_DATE = "result_date"

class EvidenceStatus(str, Enum):
    PENDING_REVIEW = "pending_review"
    VERIFIED = "verified"
    REJECTED = "rejected"

class OfficialNotification(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    source_url: HttpUrl
    source_title: str = Field(min_length=3, max_length=500)
    issuing_authority: str = Field(min_length=2, max_length=250)
    publication_date: date | None = None
    content: str = Field(min_length=80)
    content_sha256: str = Field(pattern=r"^[a-f0-9]{64}$")
    file_format: str = Field(min_length=2, max_length=20)

class DateClaim(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    recruitment_name: str = Field(min_length=3, max_length=500)
    recruitment_cycle: str | None = Field(default=None, max_length=100)
    date_field: DateField
    date_value: date
    evidence_quote: str = Field(min_length=12, max_length=1200)
    source_url: HttpUrl
    issuing_authority: str = Field(min_length=2, max_length=250)
    confidence: float = Field(ge=0.0, le=1.0)
    status: EvidenceStatus = EvidenceStatus.PENDING_REVIEW

    @model_validator(mode="after")
    def quote_must_be_exact_evidence(self):
        if not self.evidence_quote.strip():
            raise ValueError("Evidence quote must not be blank")
        return self

class ExtractionBatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    claims: list[DateClaim] = Field(default_factory=list, max_length=250)

class VerificationDecision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    claim: DateClaim
    exact_quote_found: bool
    official_domain_allowed: bool
    date_context_match: bool
    publishable: bool = False
    reasons: list[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def publish_requires_all_gates(self):
        if self.publishable and not (self.exact_quote_found and self.official_domain_allowed and self.date_context_match):
            raise ValueError("publishable requires evidence, official domain, and context gates")
        return self
