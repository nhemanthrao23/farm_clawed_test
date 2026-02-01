/**
 * Insight Builder
 *
 * Maps CropStressEvent to AI Insight Card format (and optional JidokaEvent).
 */

import type { CropStressEvent } from "./stress-types.js";
import { createJidokaEvent, type JidokaEvent } from "../safety/jidoka.js";

/** Dashboard insight card (matches farm-map-dashboard AIInsight) */
export interface ClimateInsightCard {
  id: string;
  type: "info" | "warning" | "action" | "success";
  title: string;
  message: string;
  timestamp: string;
  confidence?: number;
  assetId?: string;
}

function severityToCardType(severity: CropStressEvent["severity"]): ClimateInsightCard["type"] {
  switch (severity) {
    case "emergency":
    case "critical":
      return "action";
    case "warning":
      return "warning";
    default:
      return "info";
  }
}

function stressTypeToTitle(type: CropStressEvent["type"]): string {
  switch (type) {
    case "frost_risk":
      return "Frost risk";
    case "drought_stress":
      return "Drought alert";
    case "heat_saturation":
      return "Heat stress risk";
    default:
      return "Climate alert";
  }
}

/**
 * Build a single insight card from a crop stress event.
 */
export function stressEventToInsightCard(event: CropStressEvent): ClimateInsightCard {
  const confidencePct = Math.round(event.confidence * 100);
  const actionPreview =
    event.recommendedActions.length > 0 ? ` ${event.recommendedActions[0]}` : "";
  const messageWithConfidence = `${event.message}${actionPreview} Confidence: ${confidencePct}%.`;

  return {
    id: event.id,
    type: severityToCardType(event.severity),
    title: event.horizonHours
      ? `${stressTypeToTitle(event.type)} in ~${event.horizonHours}h`
      : stressTypeToTitle(event.type),
    message: messageWithConfidence,
    timestamp: event.timestamp,
    confidence: confidencePct,
  };
}

/**
 * Build insight cards from a list of crop stress events.
 */
export function buildInsightCards(events: CropStressEvent[]): ClimateInsightCard[] {
  return events.map(stressEventToInsightCard);
}

/** Jidoka trigger type for stress (align with jidoka.ts StopTriggerType) */
const STRESS_TO_JIDOKA_TRIGGER = {
  frost_risk: "frost_risk" as const,
  drought_stress: "underwatering" as const,
  heat_saturation: "heat_risk" as const,
};

/**
 * Optionally create a Jidoka event for critical/emergency stress (for audit trail).
 */
export function stressEventToJidokaEvent(event: CropStressEvent): JidokaEvent | null {
  if (event.severity !== "critical" && event.severity !== "emergency") return null;

  const triggerType = STRESS_TO_JIDOKA_TRIGGER[event.type];
  const actionsTaken = event.recommendedActions.slice(0, 2);

  return createJidokaEvent({
    triggerType,
    severity: event.severity,
    message: event.message,
    currentValue: event.triggerValue,
    threshold: event.threshold,
    actionsTaken,
  });
}
