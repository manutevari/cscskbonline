from __future__ import annotations

import hashlib
import hmac
from datetime import datetime, timezone
from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field

from .core import get_settings
from .models import ApprovalRequest, DocumentMetadata, IngestResponse, KnowledgeStatus, QueryRequest, QueryResponse
from .service import ingest, retrieve, clients, pinecone_index, retry_vector_sync, retry_request
from .agent import agent
from .agent_models import AgentRequest, AgentResponse
from .recruitment_agent import build_recruitment_agent
from .organization.contracts import AgentDirectoryResponse
from .organization.workflow import (OrganizationWorkflowRequest, OrganizationWorkflowResponse, execute_organization_workflow)
from langchain_core.messages import HumanMessage

app = FastAPI(title="CSCSKB Knowledge Base API", version="0.1.0")
settings = get_settings()
app.add_middleware(CORSMiddleware, allow_origins=list(settings.allowed_origins),
                   allow_credentials=False, allow_methods=["GET", "POST"],
                   allow_headers=["Authorization", "Content-Type"])


def require_token(authorization: str | None = Header(default=None)) -> None:
    expected = "Bearer " + settings.kb_api_token.get_secret_value()
    if not authorization or not hmac.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")


class RecruitmentResearchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question: str = Field(min_length=3, max_length=2000)


class RecruitmentResearchResponse(BaseModel):
    answer: str
    tool_calls: int = Field(ge=0, le=12)
    evidence_status: str


@app.get("/health")
def health():
    return {"status": "ok", "service": "cscskb-knowledge-base"}


@app.post("/v1/documents", response_model=IngestResponse, dependencies=[Depends(require_token)])
async def upload_document(file: UploadFile = File(...), metadata_json: str = Header(..., alias="X-Document-Metadata")):
    import json
    try:
        metadata = DocumentMetadata.model_validate(json.loads(metadata_json))
        payload = await file.read(settings.max_upload_bytes + 1)
        if len(payload) > settings.max_upload_bytes:
            raise HTTPException(status_code=413, detail="File exceeds upload limit")
        if not file.filename:
            raise HTTPException(status_code=400, detail="Filename required")
        doc_id, count = ingest(file.filename, payload, metadata)
        return IngestResponse(document_id=doc_id, status=KnowledgeStatus.PENDING_REVIEW,
                              chunk_count=count, message="Document ingested and awaiting human approval.")
    except (ValueError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/v1/admin/vector-sync/retry", dependencies=[Depends(require_token)])
def retry_pending_vector_sync(limit: int = 50):
    if limit < 1 or limit > 100:
        raise HTTPException(status_code=422, detail="limit must be between 1 and 100")
    try:
        return retry_vector_sync(limit=limit)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Vector synchronization retry is temporarily unavailable") from exc


@app.post("/v1/query", response_model=QueryResponse, dependencies=[Depends(require_token)])
def query_knowledge(request: QueryRequest):
    try:
        return retrieve(request)
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Knowledge retrieval is temporarily unavailable") from exc


@app.post("/v1/agent", response_model=AgentResponse, dependencies=[Depends(require_token)])
def run_agent(request: AgentRequest):
    try:
        result = agent.invoke({"messages": [HumanMessage(content=request.question)]},
                              config={"recursion_limit": 8})
        messages = result.get("messages", [])
        final = next((m for m in reversed(messages) if getattr(m, "type", "") == "ai"), None)
        if final is None:
            raise ValueError("Agent returned no final answer")
        content = final.content
        answer = content if isinstance(content, str) else str(content)
        tool_calls = sum(len(getattr(m, "tool_calls", []) or []) for m in messages)
        return AgentResponse(answer=answer, intent=result.get("intent", "out_of_scope"),
                             intent_confidence=result.get("intent_confidence", 0.0),
                             tool_calls=tool_calls,
                             evidence_status=result.get("evidence_status") or
                                 ("retrieval_tool_used" if tool_calls else "no_tool_call"))
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Knowledge agent is temporarily unavailable") from exc


@app.post("/v1/recruitment/research", response_model=RecruitmentResearchResponse,
          dependencies=[Depends(require_token)])
def research_recruitment(request: RecruitmentResearchRequest):
    """Run read-only official-source recruitment research; never writes or publishes records."""
    try:
        research_agent = build_recruitment_agent()
        result = research_agent.invoke(
            {"messages": [HumanMessage(content=request.question)]},
            config={"recursion_limit": 10},
        )
        messages = result.get("messages", [])
        final = next((m for m in reversed(messages) if getattr(m, "type", "") == "ai"), None)
        if final is None:
            raise ValueError("Recruitment research agent returned no final answer")
        content = final.content
        answer = content if isinstance(content, str) else str(content)
        calls = sum(len(getattr(m, "tool_calls", []) or []) for m in messages)
        return RecruitmentResearchResponse(
            answer=answer,
            tool_calls=calls,
            evidence_status="discovery_lead_not_verified" if calls else "no_tool_call",
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Recruitment research is temporarily unavailable") from exc


@app.post("/v1/documents/{document_id}/review", dependencies=[Depends(require_token)])
def review_document(document_id: str, request: ApprovalRequest):
    db, _ = clients()
    row = db.table("knowledge_documents").select("id,status,uploaded_by").eq("id", document_id).maybe_single().execute().data
    if not row:
        raise HTTPException(status_code=404, detail="Document not found")
    if row["status"] != KnowledgeStatus.PENDING_REVIEW.value:
        raise HTTPException(status_code=409, detail="Document is not awaiting review")
    if request.reviewer_id == row["uploaded_by"]:
        raise HTTPException(status_code=403, detail="Uploader cannot approve their own document")
    status = KnowledgeStatus.PUBLISHED.value if request.decision == "approve" else KnowledgeStatus.REJECTED.value
    db.table("knowledge_documents").update({
        "status": status, "reviewed_by": request.reviewer_id,
        "review_reason": request.reason, "reviewed_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", document_id).execute()
    index = pinecone_index()
    if index is not None:
        chunks = db.table("knowledge_chunks").select("chunk_index").eq("document_id", document_id).execute().data or []
        namespace = settings.pinecone_namespace
        for chunk in chunks:
            vector_id = f"{document_id}:{chunk['chunk_index']}"
            try:
                retry_request(lambda: index.update(id=vector_id, set_metadata={"status": status}, namespace=namespace))
                db.table("knowledge_vector_sync").update({
                    "sync_status": "synced", "last_error": None,
                    "metadata_updated_at": datetime.now(timezone.utc).isoformat(),
                    "updated_at": datetime.now(timezone.utc).isoformat(),
                }).eq("document_id", document_id).eq("chunk_index", chunk["chunk_index"]).execute()
            except Exception as exc:
                db.table("knowledge_vector_sync").update({
                    "sync_status": "failed", "last_error": str(exc)[:1000],
                    "updated_at": datetime.now(timezone.utc).isoformat(),
                }).eq("document_id", document_id).eq("chunk_index", chunk["chunk_index"]).execute()
    return {"document_id": document_id, "status": status}



@app.get(
    "/v1/organization/agents",
    response_model=AgentDirectoryResponse,
    dependencies=[Depends(require_token)],
)
def organization_agent_directory() -> AgentDirectoryResponse:
    """Return registered agent roles and implementation state; not live health."""
    from .organization.registry import list_agents

    agents = list_agents()
    implemented = sum(agent.lifecycle.value == "implemented" for agent in agents)
    planned = sum(agent.lifecycle.value == "planned" for agent in agents)
    return AgentDirectoryResponse(
        agents=agents,
        total=len(agents),
        implemented=implemented,
        planned=planned,
        note="Registry lifecycle is not a runtime health signal. Planned agents are not executable.",
    )


@app.post(
    "/v1/organization/workflows/run",
    response_model=OrganizationWorkflowResponse,
    dependencies=[Depends(require_token)],
)
def run_organization_workflow(request: OrganizationWorkflowRequest) -> OrganizationWorkflowResponse:
    """Run the supervised, fail-closed organizational workflow."""
    try:
        return execute_organization_workflow(request)
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Organizational workflow is temporarily unavailable") from exc
