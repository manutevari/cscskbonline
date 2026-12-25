from __future__ import annotations

import logging
import os
from typing import Literal

import weave
from evidently import Report
from evidently.presets import DataDriftPreset
import pandas as pd

logger = logging.getLogger(__name__)

MonitoringEvent = Literal[
    "api_query", "api_agent", "api_ingest", "api_review", "api_other"
]
MonitoringOutcome = Literal["success", "error", "rejected"]

_WEAVE_ENABLED = os.getenv("WEAVE_ENABLED", "false").strip().lower() == "true"
_WEAVE_PROJECT = os.getenv("WEAVE_PROJECT", "").strip()
_WANDB_API_KEY_PRESENT = bool(os.getenv("WANDB_API_KEY", "").strip())


def initialize_monitoring() -> bool:
    """Initialize opt-in Weave tracing; fail open so telemetry cannot break service."""
    if not _WEAVE_ENABLED:
        logger.info("AI telemetry disabled (WEAVE_ENABLED=false).")
        return False
    if not _WEAVE_PROJECT or not _WANDB_API_KEY_PRESENT:
        logger.warning("Weave enabled but WEAVE_PROJECT or WANDB_API_KEY is missing.")
        return False
    try:
        weave.init(_WEAVE_PROJECT, settings={"capture_code": False, "print_call_link": False})
        logger.info("Weave operational-metrics tracing initialized.")
        return True
    except Exception:
        logger.exception("Weave initialization failed; API service will continue without telemetry.")
        return False


@weave.op
def _trace_operational_event(
    event: MonitoringEvent,
    outcome: MonitoringOutcome,
    duration_ms: float,
) -> None:
    """Trace only fixed route labels, coarse outcomes, and timing; never request content."""
    # Intentionally empty: the Weave operation records the allow-listed inputs as its trace.
    return None


def record_monitoring_event(
    event: MonitoringEvent,
    outcome: MonitoringOutcome,
    duration_ms: float,
) -> None:
    """Record sanitized operational telemetry only when explicitly enabled."""
    if not _WEAVE_ENABLED or not _WEAVE_PROJECT or not _WANDB_API_KEY_PRESENT:
        return
    if event not in {"api_query", "api_agent", "api_ingest", "api_review", "api_other"}:
        return
    if outcome not in {"success", "error", "rejected"}:
        return
    safe_duration = max(0.0, min(float(duration_ms), 600_000.0))
    try:
        _trace_operational_event(event, outcome, safe_duration)
    except Exception:
        # Telemetry failure must not change API behavior.
        logger.warning("Unable to record Weave operational event.", exc_info=True)


def build_data_drift_report(
    current_data: pd.DataFrame,
    reference_data: pd.DataFrame,
) -> str:
    """Return a local Evidently JSON drift report for sanitized operational metric frames.

    Callers must pass only aggregate, non-identifying metric columns. Never pass
    customer records, Aadhaar/mobile values, document text, prompts, or model answers.
    """
    if current_data.empty or reference_data.empty:
        raise ValueError("Current and reference monitoring batches must both contain rows.")
    if list(current_data.columns) != list(reference_data.columns):
        raise ValueError("Current and reference monitoring columns must match.")
    if not set(current_data.columns).issubset(
        {"event_type", "outcome", "duration_ms", "confidence_bucket", "error_category"}
    ):
        raise ValueError("Monitoring frame contains a non-allow-listed column.")
    report = Report([DataDriftPreset()])
    snapshot = report.run(current_data, reference_data)
    return snapshot.json()
