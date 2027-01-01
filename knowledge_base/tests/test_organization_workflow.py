from app.organization.workflow import (
    OrganizationWorkflowRequest,
    build_organization_workflow,
)


def test_supervisor_routes_recruitment_research_to_existing_agent():
    def fake_research(question: str):
        assert question == "Find official SSC notices"
        return {
            "answer": "Two official-domain results need notice verification.",
            "evidence_status": "discovery_lead_not_verified",
        }

    graph = build_organization_workflow(recruitment_runner=fake_research)
    result = graph.invoke({
        "workflow_id": "workflow-0001",
        "task_type": "recruitment_research",
        "question": "Find official SSC notices",
        "execution_trace": [],
    })
    assert result["status"] == "completed"
    assert result["routed_to"] == "research_manager"
    assert result["evidence_status"] == "discovery_lead_not_verified"
    assert "master_supervisor" in result["execution_trace"]
    assert "recruitment_research_agent" in result["execution_trace"]


def test_supervisor_blocks_unimplemented_analytics_agent():
    graph = build_organization_workflow()
    result = graph.invoke({
        "workflow_id": "workflow-0002",
        "task_type": "analytics",
        "question": "Prepare year-wise selection analytics",
        "execution_trace": [],
    })
    assert result["status"] == "blocked"
    assert result["evidence_status"] == "implementation_pending"
    assert result["routed_to"] == "analytics_manager"


def test_supervisor_blocks_unimplemented_document_ingestion_agent():
    graph = build_organization_workflow()
    result = graph.invoke({
        "workflow_id": "workflow-0003",
        "task_type": "document_ingestion",
        "question": "Ingest this recruitment notice",
        "execution_trace": [],
    })
    assert result["status"] == "blocked"
    assert result["routed_to"] == "document_manager"


def test_workflow_request_rejects_unknown_fields():
    try:
        OrganizationWorkflowRequest(
            workflow_id="workflow-0004",
            task_type="analytics",
            question="Prepare analytics",
            publish=True,
        )
    except Exception:
        return
    raise AssertionError("Unknown fields must be rejected")
