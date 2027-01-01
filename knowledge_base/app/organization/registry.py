from __future__ import annotations

from .contracts import AgentDefinition, AgentLifecycle


# Registry metadata describes authorization boundaries and implementation state.
# "planned" entries are not executable agents and must never be presented as online.
AGENT_REGISTRY: tuple[AgentDefinition, ...] = (
    AgentDefinition(
        agent_id="master_supervisor", name="Master Supervisor",
        department="Executive Office", role="Central workflow supervisor",
        reports_to="human_governance",
        responsibilities=["Classify workflow intent", "Delegate authorized tasks", "Route results and exceptions"],
        capabilities=["workflow_planning", "conditional_routing", "task_aggregation"],
        permissions=["delegate_registered_tasks", "read_workflow_state"],
        lifecycle=AgentLifecycle.IMPLEMENTED,
        human_approval_required_for=["policy_change", "record_publication", "analytics_publication"],
    ),
    AgentDefinition(
        agent_id="knowledge_assistant", name="Knowledge Assistant",
        department="Data & Knowledge", role="Approved knowledge retrieval assistant",
        reports_to="data_knowledge_manager",
        responsibilities=["Answer from approved knowledge", "Return source citations"],
        capabilities=["intent_classification", "read_only_knowledge_retrieval"],
        permissions=["read_published_knowledge"],
        lifecycle=AgentLifecycle.IMPLEMENTED,
    ),
    AgentDefinition(
        agent_id="recruitment_research_agent", name="Recruitment Research Agent",
        department="Research & Intelligence", role="Read-only official-source research",
        reports_to="research_manager",
        responsibilities=["Discover official recruitment sources", "Check source domains", "Report evidence gaps"],
        capabilities=["official_source_search", "source_domain_check"],
        permissions=["read_public_web_sources"],
        lifecycle=AgentLifecycle.IMPLEMENTED,
        human_approval_required_for=["recruitment_record_approval", "publication"],
    ),
    AgentDefinition(
        agent_id="document_ingestion_agent", name="Document Ingestion Agent",
        department="Document Operations", role="Document intake and provenance",
        reports_to="document_manager",
        responsibilities=["Validate document metadata", "Preserve source fingerprints", "Prepare ingestion jobs"],
        capabilities=["document_ingestion", "sha256_fingerprinting"],
        permissions=["create_pending_document"], lifecycle=AgentLifecycle.PLANNED,
    ),
    AgentDefinition(
        agent_id="analytics_agent", name="Recruitment Analytics Agent",
        department="Analytics & Insights", role="Verified recruitment outcome analytics",
        reports_to="analytics_manager",
        responsibilities=["Aggregate official selection outcomes", "Calculate year-wise trends", "Prepare sourced visualizations"],
        capabilities=["result_reconciliation", "yearly_aggregation", "chart_generation"],
        permissions=["read_verified_selection_data", "create_draft_analytics"],
        lifecycle=AgentLifecycle.PLANNED,
        human_approval_required_for=["analytics_publication"],
    ),
    AgentDefinition(
        agent_id="quality_validation_agent", name="Quality Validation Agent",
        department="Quality & Compliance", role="Independent evidence and schema validation",
        reports_to="quality_manager",
        responsibilities=["Validate schemas", "Check evidence completeness", "Flag conflicting claims"],
        capabilities=["schema_validation", "evidence_validation"],
        permissions=["read_workflow_artifacts", "write_validation_result"],
        lifecycle=AgentLifecycle.PLANNED,
    ),
)


def list_agents() -> list[AgentDefinition]:
    """Return copies so callers cannot mutate the process-wide registry."""
    return [agent.model_copy(deep=True) for agent in AGENT_REGISTRY]


def get_agent(agent_id: str) -> AgentDefinition | None:
    for agent in AGENT_REGISTRY:
        if agent.agent_id == agent_id:
            return agent.model_copy(deep=True)
    return None
