from app.recruitment_agent import (
    OFFICIAL_DOMAINS,
    OfficialSearchArgs,
    SourceCheckArgs,
    check_official_source_domain,
)


def test_search_schema_rejects_unknown_fields():
    try:
        OfficialSearchArgs(query="SSC recruitment", unexpected="value")
    except Exception:
        return
    raise AssertionError("Unexpected fields must be rejected")


def test_search_schema_limits_results():
    try:
        OfficialSearchArgs(query="SSC recruitment", max_results=100)
    except Exception:
        return
    raise AssertionError("max_results must be bounded")


def test_official_domain_check_accepts_exact_domain():
    result = check_official_source_domain.invoke({"url": "https://ssc.gov.in/notice"})
    assert '"official_domain": true' in result
    assert '"notice_authenticity": "not_verified"' in result


def test_official_domain_check_accepts_subdomain():
    result = check_official_source_domain.invoke({"url": "https://www.upsc.gov.in/"})
    assert '"official_domain": true' in result


def test_official_domain_check_rejects_lookalike_domain():
    result = check_official_source_domain.invoke({"url": "https://ssc.gov.in.attacker.example/"})
    assert '"official_domain": false' in result


def test_official_domain_check_requires_https():
    result = check_official_source_domain.invoke({"url": "http://ssc.gov.in/"})
    assert '"official_domain": false' in result


def test_all_category_contains_core_sources():
    assert "ssc.gov.in" in OFFICIAL_DOMAINS["all"]
    assert "upsc.gov.in" in OFFICIAL_DOMAINS["all"]
    assert "rrbcdg.gov.in" in OFFICIAL_DOMAINS["all"]
