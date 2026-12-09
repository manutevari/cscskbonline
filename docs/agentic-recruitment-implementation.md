# Agentic Recruitment Intelligence — LangChain + LangGraph

## Framework split

- LangChain provides model integrations, structured extraction, validated tool contracts and deterministic tools.
- LangGraph owns the recruitment investigation state machine and node transitions.
- The existing Next.js TypeScript LangGraph discovery workflow remains the national source-discovery entry point.
- This Python graph is the deeper investigation worker called after a discovery candidate is retrieved.

## Checkpoint 1 implemented

The Python recruitment worker accepts a candidate containing the official URL, registered official domains, document text, retrieval timestamp and optional corroborating URLs. It then:

1. Validates HTTPS and exact/subdomain membership in the supplied official-domain allowlist.
2. Extracts candidate fields using a deterministic LangChain tool.
3. Uses LangChain ChatOpenAI structured output when OPENAI_API_KEY is configured; otherwise uses deterministic extraction.
4. Attaches evidence excerpts and checks field completeness.
5. Computes an explainable confidence score.
6. Routes the candidate to quarantine, further research or pending human approval.

The score is a heuristic evidence score, not a calibrated probability. Candidate field checks are not official verification. Critical fields remain unapproved and publication is hard-disabled in the result contract.

## Run locally

From knowledge_base:

```bash
pip install -e .
```

The existing API integration and persistent LangGraph checkpointer are intentionally separate follow-up checkpoints. Do not expose this worker publicly or connect it to public publishing until authenticated service integration, durable checkpoints, audit persistence and tests are complete.

## Next checkpoints

2. Add test fixtures and automated tests for domain allowlisting, extraction, scoring and quarantine.
3. Add durable LangGraph checkpoints and authenticated service-to-service endpoint.
4. Connect the existing TypeScript discovery queue to the Python investigation worker.
5. Add reviewer identity, approval event log and publication gate.
6. Add monitoring, retries, idempotency and controlled rollout.
