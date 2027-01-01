from datetime import datetime, timezone

import pytest
from pydantic import ValidationError

from app.organization.contracts import AgentMessage, AgentResult, AgentTask, TaskStatus
from app.organization.registry import get_agent, list_agents


def test_registry_distinguishes_implemented_from_planned_agents():
    agents = {agent.agent_id: agent for agent in list_agents()}
    assert agents["knowledge_assistant"].lifecycle == "implemented"
    assert agents["recruitment_research_agent"].lifecycle == "implemented"
    assert agents["master_supervisor"].lifecycle == "implemented"
    assert agents["analytics_agent"].lifecycle == "planned"


def test_registry_returns_independent_copies():
    first = get_agent("knowledge_assistant")
    first.name = "Mutated name"
    assert get_agent("knowledge_assistant").name == "Knowledge Assistant"


def test_task_contract_rejects_extra_fields_and_empty_acceptance_criteria():
    with pytest.raises(ValidationError):
        AgentTask(
            task_id="task-00000001", workflow_id="workflow-0001",
            assigned_by="master_supervisor", assigned_to="analytics_agent",
            objective="Prepare annual selection trend", acceptance_criteria=[],
            unexpected="not allowed",
        )


def test_task_contract_accepts_valid_delegation():
    task = AgentTask(
        task_id="task-00000001", workflow_id="workflow-0001",
        assigned_by="master_supervisor", assigned_to="analytics_agent",
        objective="Prepare annual selection trend", acceptance_criteria=["Use official sources"],
        required_permissions=["read_verified_selection_data"],
        created_at=datetime.now(timezone.utc),
    )
    assert task.status == TaskStatus.CREATED


def test_agent_result_is_not_an_approval_contract():
    result = AgentResult(
        task_id="task-00000001", agent_id="analytics_agent", status=TaskStatus.COMPLETED,
        output={"chart_type": "line"}, confidence=0.91,
    )
    assert "approval" not in result.model_dump()


def test_agent_message_types_are_bounded():
    with pytest.raises(ValidationError):
        AgentMessage(
            message_id="message-0001", workflow_id="workflow-0001", task_id="task-00000001",
            sender_agent_id="research_manager", receiver_agent_id="analytics_agent",
            message_type="publish_now", payload={},
        )
