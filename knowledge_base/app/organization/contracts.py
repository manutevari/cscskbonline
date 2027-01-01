from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class OrganizationModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class AgentLifecycle(StrEnum):
    IMPLEMENTED = "implemented"
    REGISTERED = "registered"
    PLANNED = "planned"
    SUSPENDED = "suspended"


class TaskStatus(StrEnum):
    CREATED = "created"
    ACCEPTED = "accepted"
    RUNNING = "running"
    BLOCKED = "blocked"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class AgentTask(OrganizationModel):
    """Typed task envelope for auditable agent delegation."""

    task_id: str = Field(min_length=8, max_length=128)
    workflow_id: str = Field(min_length=8, max_length=128)
    parent_task_id: str | None = Field(default=None, max_length=128)
    assigned_by: str = Field(min_length=2, max_length=128)
    assigned_to: str = Field(min_length=2, max_length=128)
    objective: str = Field(min_length=5, max_length=4000)
    acceptance_criteria: list[str] = Field(min_length=1, max_length=30)
    priority: str = Field(default="normal", pattern=r"^(low|normal|high|urgent)$")
    input_refs: list[str] = Field(default_factory=list, max_length=100)
    required_permissions: list[str] = Field(default_factory=list, max_length=30)
    status: TaskStatus = TaskStatus.CREATED
    created_at: datetime | None = None


class AgentResult(OrganizationModel):
    """Structured result returned by an agent; it is not an approval decision."""

    task_id: str = Field(min_length=8, max_length=128)
    agent_id: str = Field(min_length=2, max_length=128)
    status: TaskStatus
    output: dict[str, Any] = Field(default_factory=dict)
    evidence_refs: list[str] = Field(default_factory=list, max_length=200)
    confidence: float | None = Field(default=None, ge=0, le=1)
    issues: list[str] = Field(default_factory=list, max_length=100)
    recommendations: list[str] = Field(default_factory=list, max_length=100)
    completed_at: datetime | None = None


class AgentMessage(OrganizationModel):
    """Traceable message envelope for approved inter-agent communication."""

    message_id: str = Field(min_length=8, max_length=128)
    workflow_id: str = Field(min_length=8, max_length=128)
    task_id: str = Field(min_length=8, max_length=128)
    sender_agent_id: str = Field(min_length=2, max_length=128)
    receiver_agent_id: str = Field(min_length=2, max_length=128)
    message_type: str = Field(pattern=r"^(task|acknowledgement|progress|result|clarification|escalation)$")
    payload: dict[str, Any] = Field(default_factory=dict)
    evidence_refs: list[str] = Field(default_factory=list, max_length=200)
    created_at: datetime | None = None


class AgentDefinition(OrganizationModel):
    agent_id: str
    name: str
    department: str
    role: str
    reports_to: str
    responsibilities: list[str]
    capabilities: list[str]
    permissions: list[str]
    lifecycle: AgentLifecycle
    human_approval_required_for: list[str] = Field(default_factory=list)


class AgentDirectoryResponse(OrganizationModel):
    agents: list[AgentDefinition]
    total: int = Field(ge=0)
    implemented: int = Field(ge=0)
    planned: int = Field(ge=0)
    note: str
