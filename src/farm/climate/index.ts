/**
 * Climate Resilience Predictive Engine
 *
 * NOAA ingestion, stress prediction, and insight cards.
 */

export { fetchNOAAForecast } from "./noaa-client.js";
export type { NOAAClientError, NOAAForecastResult } from "./noaa-client.js";
export type {
  FarmLocationCoords,
  NOAAForecastPeriod,
  NOAAHourlyPeriod,
  NOAAForecastResponse,
  NOAAHourlyResponse,
  NOAAPointsResponse,
} from "./noaa-types.js";

export type {
  CropStressEvent,
  StressType,
  StressSeverity,
  StressPredictorInput,
} from "./stress-types.js";
export { predictCropStress, buildStressInput } from "./stress-predictor.js";

export type { ClimateInsightCard } from "./insight-builder.js";
export {
  stressEventToInsightCard,
  buildInsightCards,
  stressEventToJidokaEvent,
} from "./insight-builder.js";
