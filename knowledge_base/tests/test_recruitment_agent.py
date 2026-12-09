from datetime import datetime, timezone

from app.recruitment_agent import (
    _confidence_node,
    _extract_node,
    _source_node,
    _verify_node,
    extract_labeled_recruitment_fields,
    validate_official_source,
)
from app.recruitment_agent_models import RecruitmentCandidate


def test_registered_official_domain_is_accepted():
    result = validate_official_source.invoke({"source_url": "https://upessc.up.gov.in/notice.pdf", "authority": "Uttar Pradesh Education Service Selection Commission"})
    assert result["valid"] is True


def test_lookalike_domain_is_rejected():
    result = validate_official_source.invoke({"source_url": "https://upessc.up.gov.in.attacker.example/notice.pdf", "authority": "Uttar Pradesh Education Service Selection Commission"})
    assert result["valid"] is False


def test_domain_from_another_authority_is_rejected():
    result = validate_official_source.invoke({"source_url": "https://ssc.gov.in/notice.pdf", "authority": "Uttar Pradesh Education Service Selection Commission"})
    assert result["valid"] is False


def test_non_https_source_is_rejected():
    result = validate_official_source.invoke({"source_url": "http://upessc.up.gov.in/notice.pdf", "authority": "Uttar Pradesh Education Service Selection Commission"})
    assert result["valid"] is False


def test_deterministic_extraction_keeps_evidence_excerpt():
    text = "Last date to apply: 15 December 2026. Date of examination: 20 January 2027. Total vacancies: 120."
    fields = extract_labeled_recruitment_fields.invoke({"document_text": text})
    assert fields["application_deadline"]["value"] == "15 December 2026"
    assert fields["examination_date"]["value"] == "20 January 2027"
    assert fields["vacancy_count"]["value"] == "120"
    assert fields["application_deadline"]["evidence_excerpt"]


def test_candidate_cannot_become_publication_approved():
    candidate = RecruitmentCandidate(
        recruitment_id="UPESSC-2026-TEST",
        authority="UPESSC",
        source_url="https://upessc.up.gov.in/notice.pdf",
        document_text="Last date to apply: 15 December 2026. Date of examination: 20 January 2027. Total vacancies: 120. Educational qualification: Graduation with required training certificate.",
        retrieved_at=datetime.now(timezone.utc),
    )
    state = {"candidate": candidate.model_dump(mode="json")}
    state.update(_source_node(state))
    state.update(_extract_node(state))
    state.update(_verify_node(state))
    state.update(_confidence_node(state))
    assert state["disposition"] in {"quarantined", "needs_research", "pending_human_approval"}
    assert "publication_allowed" not in state
    assert all(item["verified"] is False for item in state["field_verifications"])
