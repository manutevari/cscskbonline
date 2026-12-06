# Recruitment Intelligence UI Contract — Table Only

## Non-negotiable scope

All recruitment intelligence capabilities must populate, validate, refresh, and maintain the existing Jobs & Exams recruitment table. The existing table is the only user-facing surface for this feature.

Do not create or introduce:
- Agent Control Tower or agent dashboard
- KPI/statistic cards or summary tiles
- Separate agent activity, monitoring, or execution panels
- Charts, graphs, analytics sections, or map views
- New tabs, sidebars, drawers, detail panels, or secondary recruitment lists
- A separate approval dashboard or notification center

## What belongs in the existing table

The existing table remains the single source of presentation for recruitment rows. Its existing columns should be populated from verified backend records. Where needed, add information as table columns/cells only, including:
- Recruitment / examination name and category
- Eligibility, age and fees only when supported by an applicable official notice
- Application start and deadline
- Correction window
- Examination date
- Admit-card and result status/date
- Verification state (for example: Not Announced, Under Review, Verified, Conflicting)
- Confidence score (0–100) with an evidence explanation available inline in the relevant cell, not a separate panel
- Official notice/source link

Do not display candidate dates as confirmed. A critical field is displayed as Verified only after its field-level evidence checks and required human approval pass. Unverified or conflicting fields must remain clearly labelled in their table cell and must not overwrite previously verified values.

## Backend responsibilities

LangChain tools, LangGraph orchestration, discovery, extraction, RAG, confidence calculation, retries, checkpointing, human approval, audit events and notifications all run behind the table. These are backend services and must not create additional user-facing areas.

Admin approval actions, if exposed, must be inline in the relevant table row/cell or remain in the existing protected administrative workflow. No separate approval dashboard.

## Preservation and acceptance criteria

- Preserve the existing Jobs & Exams route and current table experience.
- All new recruitment information appears as table rows/cells only.
- No new dashboard, cards, chart, panel, tab, sidebar, drawer, or separate list is introduced.
- Existing search/category filtering may remain part of the table controls; do not add new standalone content sections.
- Confidence is an evidence-quality score, not a probability of correctness.
- Critical fields require human approval; high confidence never bypasses approval.
- Source links and verification state are visible at row/field level.
- Mobile layout must retain a usable table experience.
- Backend failures must not blank or corrupt previously verified table data.
