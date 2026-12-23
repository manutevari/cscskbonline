from __future__ import annotations
from urllib.parse import urlparse
from .schemas import OfficialNotification, DateClaim, VerificationDecision, ExtractionBatch, EvidenceStatus
from .semantic_chunker import SemanticChunker, SemanticChunk
DEFAULT_OFFICIAL_SUFFIXES = (".gov.in", ".nic.in", ".gov")

class RecruitmentDatePipeline:
    """Parse → semantic chunk → retrieve evidence → Pydantic validate → gated review."""
    def __init__(self, chunker: SemanticChunker | None = None, official_domains: set[str] | None = None, official_suffixes: tuple[str, ...] = DEFAULT_OFFICIAL_SUFFIXES, similarity_threshold: float = 0.78):
        self.chunker = chunker or SemanticChunker()
        self.official_domains = {d.lower().strip(".") for d in (official_domains or set())}
        self.official_suffixes = official_suffixes
        self.similarity_threshold = similarity_threshold

    def chunk_notification(self, notification: OfficialNotification) -> list[SemanticChunk]:
        return self.chunker.chunk(notification.content)

    def verify_claim(self, claim: DateClaim, notification: OfficialNotification, retrieved_chunks: list[SemanticChunk], retrieval_similarity: float) -> VerificationDecision:
        reasons: list[str] = []
        quote = claim.evidence_quote.strip()
        exact = quote in notification.content
        host = (urlparse(str(claim.source_url)).hostname or "").lower().rstrip(".")
        allowed = host in self.official_domains or any(host == suffix.lstrip(".") or host.endswith(suffix) for suffix in self.official_suffixes)
        url_match = str(claim.source_url).rstrip("/") == str(notification.source_url).rstrip("/")
        chunk_match = any(quote in c.text for c in retrieved_chunks)
        context_match = exact and chunk_match and url_match and retrieval_similarity >= self.similarity_threshold
        if not exact: reasons.append("evidence_quote_not_exact_in_notification")
        if not allowed: reasons.append("source_host_not_allowlisted_or_official_suffix")
        if not url_match: reasons.append("claim_source_url_differs_from_notification_url")
        if not chunk_match: reasons.append("evidence_quote_not_found_in_retrieved_chunk")
        if retrieval_similarity < self.similarity_threshold: reasons.append("retrieval_cosine_below_threshold")
        publishable = allowed and exact and url_match and chunk_match and context_match and claim.status == EvidenceStatus.VERIFIED
        if not publishable: reasons.append("not_publishable_until_verified_status_and_all_gates_pass")
        return VerificationDecision(claim=claim, exact_quote_found=exact, official_domain_allowed=allowed, date_context_match=context_match, publishable=publishable, reasons=reasons)

    @staticmethod
    def validate_extraction(payload: dict) -> ExtractionBatch:
        return ExtractionBatch.model_validate(payload)
