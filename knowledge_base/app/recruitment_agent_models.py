from __future__ import annotations

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class RecruitmentField(StrictModel):
    value: str | None = None
    evidence_excerpt: str | None = Field(default=None, max_length=600)
    confidence: float = Field(default=0.0, ge=0, le=1)


class RecruitmentExtraction(StrictModel):
    title: str = Field(default="", max_length=300)
    notice_number: str | None = Field(default=None, max_length=100)
    notification_date: RecruitmentField = Field(default_factory=RecruitmentField)
    application_start: RecruitmentField = Field(default_factory=RecruitmentField)
    application_deadline: RecruitmentField = Field(default_factory=RecruitmentField)
    examination_date: RecruitmentField = Field(default_factory=RecruitmentField)
    vacancy_count: RecruitmentField = Field(default_factory=RecruitmentField)
    eligibility: RecruitmentField = Field(default_factory=RecruitmentField)
    extraction_method: Literal["deterministic", "llm_structured"] = "deterministic"


class RecruitmentCandidate(StrictModel):
    recruitment_id: str = Field(min_length=3, max_length=128)
    authority: str = Field(min_length=2, max_length=160)
    source_url: HttpUrl
    official_domains: list[str] = Field(min_length=1, max_length=30)
    document_text: str = Field(min_length=20, max_length=250_000)
    retrieved_at: datetime
    corroborating_urls: list[HttpUrl] = Field(default_factory=list, max_length=20)


class FieldVerification(StrictModel):
    field_name: str
    verified: bool
    reason: str
    evidence_excerpt: str | None = None


class ConfidenceBreakdown(StrictModel):
    official_source_authenticity: float = Field(ge=0, le=100)
    freshness: float = Field(ge=0, le=100)
    independent_corroboration: float = Field(ge=0, le=100)
    extraction_accuracy: float = Field(ge=0, le=100)
    completeness_consistency: float = Field(ge=0, le=100)
    overall: float = Field(ge=0, le=100)


class RecruitmentAgentResult(StrictModel):
    recruitment_id: str
    source_valid: bool
    source_domain: str
    extraction: RecruitmentExtraction
    field_verifications: list[FieldVerification]
    confidence: ConfidenceBreakdown
    disposition: Literal["quarantined", "needs_research", "pending_human_approval"]
    publication_allowed: Literal[False] = False
    reasons: list[str] = Field(default_factory=list)
