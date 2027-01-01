"""Central LangGraph supervisor for safe, read-only organization workflows.

This first executable graph routes recruitment research to the existing read-only agent.
Unimplemented departments fail closed rather than being simulated as operational.
"""
from __future__ import annotations

from typing import Annotated, Any, Callable, Literal, TypedDict

from langchain_core.messages import AnyMessage, HumanMessage
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages
from pydantic import BaseModel, ConfigDict, Field

from .registry import get_agent


class OrganizationWorkflowRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    workflow_id: str = Field(min_length=8, max_length=128)
    task_type: Literal["recruitment_research", "knowledge_query", "document_ingestion", "analytics"]
    question: str = Field(min_length=3, max_length=2000)


class OrganizationWorkflowResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    workflow_id: str
    task_type: str
    status: Literal["completed", "blocked", "failed"]
    routed_to: str
    answer: str | None = None
    evidence_status: str
    execution_trace: list[str] = Field(default_factory=list)


class OrganizationWorkflowState(TypedDict, total=False):
    workflow_id: str
    task_type: str
    question: str
    routed_to: str
    status: str
    answer: str
    evidence_status: str
    execution_trace: list[str]
    messages: Annotated[list[AnyMessage], add_messages]


def build_organization_workflow(
    recruitment_runner: Callable[[str], dict[str, Any]] | None = None,
):
    """Build supervisor graph; injected runner makes routing independently testable."""

    def supervise(state: OrganizationWorkflowState):
        trace = [*state.get("execution_trace", []), "master_supervisor"]
        mapping = {
            "recruitment_research": ("recruitment_research_agent", "research_manager"),
            "knowledge_query": ("knowledge_assistant", "data_knowledge_manager"),
            "document_ingestion": ("document_ingestion_agent", "document_manager"),
            "analytics": ("analytics_agent", "analytics_manager"),
        }
        agent_id, manager_id = mapping[state["task_type"]]
        agent = get_agent(agent_id)
        if agent is None or agent.lifecycle.value != "implemented" or state["task_type"] != "recruitment_research":
            reason = "implementation_pending" if agent is None or agent.lifecycle.value != "implemented" else "route_not_integrated"
            return {
                "routed_to": manager_id,
                "status": "blocked",
                "answer": f"The {manager_id} route is not enabled in this workflow release.",
                "evidence_status": reason,
                "execution_trace": [*trace, manager_id, "blocked_unavailable_route"],
            }
        return {
            "routed_to": manager_id,
            "status": "running",
            "execution_trace": [*trace, manager_id, agent_id],
        }

    def route(state: OrganizationWorkflowState) -> str:
        if state.get("status") == "blocked":
            return "finish"
        return "recruitment_research" if state["task_type"] == "recruitment_research" else "finish"

    def run_research(state: OrganizationWorkflowState):
        if recruitment_runner is None:
            from ..recruitment_agent import build_recruitment_agent
            from langchain_core.messages import HumanMessage

            graph = build_recruitment_agent()
            result = graph.invoke(
                {"messages": [HumanMessage(content=state["question"])]},
                config={"recursion_limit": 10},
            )
            messages = result.get("messages", [])
            final = next((m for m in reversed(messages) if getattr(m, "type", "") == "ai"), None)
            if final is None:
                raise RuntimeError("Recruitment research returned no final answer")
            content = final.content
            answer = content if isinstance(content, str) else str(content)
            calls = sum(len(getattr(m, "tool_calls", []) or []) for m in messages)
            evidence_status = "discovery_lead_not_verified" if calls else "no_tool_call"
        else:
            result = recruitment_runner(state["question"])
            answer = str(result["answer"])
            evidence_status = str(result.get("evidence_status", "discovery_lead_not_verified"))
        return {
            "status": "completed",
            "answer": answer,
            "evidence_status": evidence_status,
            "execution_trace": [*state.get("execution_trace", []), "research_result_returned"],
        }

    graph = StateGraph(OrganizationWorkflowState)
    graph.add_node("master_supervisor", supervise)
    graph.add_node("recruitment_research", run_research)
    graph.add_edge(START, "master_supervisor")
    graph.add_conditional_edges("master_supervisor", route, {
        "recruitment_research": "recruitment_research",
        "finish": END,
    })
    graph.add_edge("recruitment_research", END)
    return graph.compile()


def execute_organization_workflow(request: OrganizationWorkflowRequest) -> OrganizationWorkflowResponse:
    graph = build_organization_workflow()
    result = graph.invoke({
        "workflow_id": request.workflow_id,
        "task_type": request.task_type,
        "question": request.question,
        "execution_trace": [],
    }, config={"recursion_limit": 12})
    return OrganizationWorkflowResponse(
        workflow_id=request.workflow_id,
        task_type=request.task_type,
        status=result.get("status", "failed"),
        routed_to=result.get("routed_to", "master_supervisor"),
        answer=result.get("answer"),
        evidence_status=result.get("evidence_status", "not_available"),
        execution_trace=result.get("execution_trace", []),
    )
