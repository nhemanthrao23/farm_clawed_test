/**
 * Crop Stress Event Types
 *
 * Jidoka-aligned stress events with confidence scores.
 */

export type StressType = "frost_risk" | "drought_stress" | "heat_saturation";

export type StressSeverity = "warning" | "critical" | "emergency";

export interface CropStressEvent {
  id: string;
  type: StressType;
  severity: StressSeverity;
  confidence: number;
  horizonHours?: number;
  message: string;
  recommendedActions: string[];
  sourcesUsed: string[];
  timestamp: string;
  /** Optional: current or forecast value that triggered (e.g. temp °F, moisture %) */
  triggerValue?: number;
  threshold?: number;
}

export interface StressPredictorInput {
  /** Latest soil moisture (percent) */
  moisture?: number;
  /** Latest soil temperature (°F) */
  soilTemp?: number;
  /** Latest EC (mS/cm) */
  ec?: number;
  /** 7-day forecast periods from NOAA */
  forecastPeriods: Array<{ temperature: number; temperatureUnit: string; startTime: string; endTime: string }>;
  /** Optional: hourly periods for finer frost window */
  hourlyPeriods?: Array<{ temperature: number; temperatureUnit: string; startTime: string }>;
  /** Optional: frost threshold °F (default 35, from Jidoka) */
  frostThresholdF?: number;
  /** Optional: heat threshold °F (default 105, from Jidoka) */
  heatThresholdF?: number;
  /** Optional: drought moisture threshold percent (default 20) */
  droughtMoistureThreshold?: number;
}
