# CSCSKB Organizational Agent Control Plane

## Status

This document describes the first additive implementation slice. It does not claim that the full organizational architecture or AGI has been implemented.

## Confirmed operating decisions

- One central Master Supervisor; delegated departmental execution.
- Mixed sequential and parallel execution.
- Shared workflow state with explicit, typed task/result/message contracts.
- Conditional routing.
- Human approval for every new or amended recruitment record and every selection-analytics publication.
- Agents may communicate through traceable messages; cross-department delegation remains manager-controlled and policy-bound.

## Initial implementation

The organization/contracts module defines Pydantic contracts for agent definitions, tasks, results, and inter-agent messages. All contracts reject unknown fields. An agent result is deliberately not an approval decision.

The organization registry is a static, code-reviewed registry. It distinguishes implemented agents from planned roles. A planned role is not executable and must never be displayed as online. The first implemented entries correspond to the existing knowledge assistant and read-only recruitment research agent.

The authenticated GET /v1/organization/agents endpoint exposes registry metadata and implementation counts. It does not claim live health. Live health requires a later runtime heartbeat/health-check service.

## Authority boundaries

- The knowledge assistant can retrieve published knowledge only.
- The recruitment research agent can search public official sources and check configured domains; it cannot write, approve, or publish recruitment records.
- Planned agents have no runtime permissions until implemented and explicitly registered.
- Agent results are proposals/evidence, never human approvals.
- Publishing remains blocked until a verified human approval lifecycle is integrated.

## Next stages

1. Add a durable task store and authenticated actor identity.
2. Implement the central LangGraph supervisor and manager subgraphs.
3. Add checkpoint persistence and interrupt/resume for human review.
4. Add event/audit persistence, RBAC enforcement, and conflict resolution.
5. Implement document OCR, source versioning, and hybrid BM25/vector retrieval.
6. Implement verified recruitment-result analytics with sourced year-wise charts.
7. Add runtime agent health, tracing, evaluations, and end-to-end governance tests.

No production migration or deployment is implied by this code change.
