/**
 * Crop Stress Predictor
 *
 * Combines sensor readings and NOAA forecast to predict frost, drought, and heat stress.
 * Jidoka-aligned: every prediction includes a confidence score.
 */

import type { CropStressEvent, StressPredictorInput } from "./stress-types.js";
import type { NOAAForecastPeriod, NOAAHourlyPeriod } from "./noaa-types.js";

const FROST_THRESHOLD_DEFAULT = 35;
const HEAT_THRESHOLD_DEFAULT = 105;
const DROUGHT_MOISTURE_THRESHOLD_DEFAULT = 20;

function toFahrenheit(temp: number, unit: string): number {
  if (unit.toLowerCase() === "f" || unit === "F") return temp;
  if (unit.toLowerCase() === "c" || unit === "C") return (temp * 9) / 5 + 32;
  return temp;
}

function nextId(): string {
  return `stress_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

function clampConfidence(c: number): number {
  return Math.max(0, Math.min(1, c));
}

/**
 * Predict frost risk from forecast (and optional soil temp).
 */
function predictFrost(
  input: StressPredictorInput,
  frostThreshold: number,
): CropStressEvent | null {
  const periods = input.forecastPeriods;
  const hourly = input.hourlyPeriods ?? [];
  const soilTemp = input.soilTemp;

  // Check hourly first for overnight lows
  let minTempF: number | null = null;
  let minTime: string | null = null;
  const now = Date.now();
  const hoursAhead = 48;

  for (const p of hourly) {
    const t = new Date(p.startTime).getTime();
    if (t >= now && t - now <= hoursAhead * 3600 * 1000) {
      const f = toFahrenheit(p.temperature, p.temperatureUnit ?? "F");
      if (minTempF === null || f < minTempF) {
        minTempF = f;
        minTime = p.startTime;
      }
    }
  }

  // Fallback to 7-day periods
  if (minTempF === null) {
    for (const p of periods) {
      const t = new Date(p.startTime).getTime();
      if (t >= now && t - now <= hoursAhead * 3600 * 1000) {
        const f = toFahrenheit(p.temperature, p.temperatureUnit ?? "F");
        if (minTempF === null || f < minTempF) {
          minTempF = f;
          minTime = p.startTime;
        }
      }
    }
  }

  if (minTempF === null || minTempF >= frostThreshold) return null;

  const belowFreeze = minTempF < 32;
  const severity: CropStressEvent["severity"] = belowFreeze
    ? "emergency"
    : minTempF < frostThreshold - 3
      ? "critical"
      : "warning";

  const horizonHours = minTime
    ? Math.round((new Date(minTime).getTime() - now) / (3600 * 1000))
    : 48;

  let confidence = 0.7;
  if (belowFreeze) confidence += 0.2;
  else if (minTempF < frostThreshold - 3) confidence += 0.1;
  if (soilTemp !== undefined && soilTemp < 45) confidence += 0.1;
  confidence = clampConfidence(confidence);

  const actions: string[] = [
    "Cover sensitive plants or enable automated hoop house heaters.",
    "Water soil for thermal mass if not saturated.",
    "Move containers near shelter if possible.",
  ];

  return {
    id: nextId(),
    type: "frost_risk",
    severity,
    confidence,
    horizonHours,
    message: `High frost risk in ~${horizonHours}h: forecast low ${minTempF.toFixed(0)}°F (threshold ${frostThreshold}°F).${soilTemp !== undefined ? ` Soil temp ${soilTemp}°F.` : ""}`,
    recommendedActions: actions,
    sourcesUsed: ["sensor_readings.csv", "noaa_forecast"],
    timestamp: new Date().toISOString(),
    triggerValue: minTempF,
    threshold: frostThreshold,
  };
}

/**
 * Predict drought stress from moisture and forecast (hot + dry).
 */
function predictDrought(
  input: StressPredictorInput,
  droughtThreshold: number,
): CropStressEvent | null {
  const moisture = input.moisture ?? 100;
  if (moisture >= droughtThreshold) return null;

  const periods = input.forecastPeriods;
  const now = Date.now();
  const next72h = periods.filter((p) => {
    const t = new Date(p.startTime).getTime();
    return t >= now && t - now <= 72 * 3600 * 1000;
  });

  let maxTempF = 0;
  let dryDays = 0;
  for (const p of next72h) {
    const f = toFahrenheit(p.temperature, p.temperatureUnit ?? "F");
    if (f > maxTempF) maxTempF = f;
    dryDays += 1;
  }

  const hotAndDry = maxTempF > 85 && dryDays >= 2;
  const severity: CropStressEvent["severity"] =
    moisture < 10 ? "critical" : moisture < droughtThreshold - 5 ? "warning" : "warning";

  let confidence = 0.65;
  if (moisture < 15) confidence += 0.2;
  else if (moisture < droughtThreshold) confidence += 0.1;
  if (hotAndDry) confidence += 0.1;
  confidence = clampConfidence(confidence);

  const pctIncrease = moisture < 15 ? 20 : 15;
  const actions: string[] = [
    `Increase irrigation cycles by ~${pctIncrease}% until soil moisture recovers.`,
    "Check for leaks and ensure emitters are functioning.",
    "Consider mulch to reduce evaporation.",
  ];

  return {
    id: nextId(),
    type: "drought_stress",
    severity,
    confidence,
    message: `Drought alert: soil moisture ${moisture}% (below ${droughtThreshold}%).${hotAndDry ? " Forecast is hot and dry next 72h." : ""}`,
    recommendedActions: actions,
    sourcesUsed: ["sensor_readings.csv", "noaa_forecast"],
    timestamp: new Date().toISOString(),
    triggerValue: moisture,
    threshold: droughtThreshold,
  };
}

/**
 * Predict heat saturation from forecast and optional soil temp.
 */
function predictHeat(
  input: StressPredictorInput,
  heatThreshold: number,
): CropStressEvent | null {
  const periods = input.forecastPeriods;
  const soilTemp = input.soilTemp;
  const now = Date.now();
  const next72h = periods.filter((p) => {
    const t = new Date(p.startTime).getTime();
    return t >= now && t - now <= 72 * 3600 * 1000;
  });

  let maxTempF = 0;
  let maxTime: string | null = null;
  for (const p of next72h) {
    const f = toFahrenheit(p.temperature, p.temperatureUnit ?? "F");
    if (f > maxTempF) {
      maxTempF = f;
      maxTime = p.startTime;
    }
  }

  const soilHot = soilTemp !== undefined && soilTemp > 95;
  const airHot = maxTempF >= heatThreshold - 5;
  if (!airHot && !soilHot) return null;

  const severity: CropStressEvent["severity"] =
    maxTempF >= heatThreshold || (soilTemp !== undefined && soilTemp >= 105)
      ? "critical"
      : "warning";

  let confidence = 0.7;
  if (maxTempF >= heatThreshold) confidence += 0.15;
  if (soilHot) confidence += 0.1;
  confidence = clampConfidence(confidence);

  const actions: string[] = [
    "Provide shade (shade cloth) and ensure adequate water.",
    "Water roots in early morning; avoid overhead watering in peak heat.",
    "Monitor for wilting and increase irrigation if needed.",
  ];

  return {
    id: nextId(),
    type: "heat_saturation",
    severity,
    confidence,
    message: `Heat stress risk: forecast high ${maxTempF.toFixed(0)}°F (threshold ${heatThreshold}°F).${soilTemp !== undefined && soilTemp > 95 ? ` Soil temp ${soilTemp}°F.` : ""}`,
    recommendedActions: actions,
    sourcesUsed: ["sensor_readings.csv", "noaa_forecast"],
    timestamp: new Date().toISOString(),
    triggerValue: maxTempF,
    threshold: heatThreshold,
  };
}

/**
 * Run stress prediction: combine sensor + forecast and return all applicable events.
 */
export function predictCropStress(input: StressPredictorInput): CropStressEvent[] {
  const frostThreshold = input.frostThresholdF ?? FROST_THRESHOLD_DEFAULT;
  const heatThreshold = input.heatThresholdF ?? HEAT_THRESHOLD_DEFAULT;
  const droughtThreshold = input.droughtMoistureThreshold ?? DROUGHT_MOISTURE_THRESHOLD_DEFAULT;

  const events: CropStressEvent[] = [];

  const frost = predictFrost(input, frostThreshold);
  if (frost) events.push(frost);

  const drought = predictDrought(input, droughtThreshold);
  if (drought) events.push(drought);

  const heat = predictHeat(input, heatThreshold);
  if (heat) events.push(heat);

  return events;
}

/**
 * Build StressPredictorInput from sensor readings and NOAA forecast periods.
 */
export function buildStressInput(
  readings: Array<{ reading_type: string; value: number; unit: string }>,
  forecastPeriods: NOAAForecastPeriod[],
  hourlyPeriods?: NOAAHourlyPeriod[],
  options?: Partial<StressPredictorInput>,
): StressPredictorInput {
  let moisture: number | undefined;
  let soilTemp: number | undefined;
  let ec: number | undefined;

  for (const r of readings) {
    if (r.reading_type === "moisture") moisture = r.value;
    if (r.reading_type === "temperature") soilTemp = r.value;
    if (r.reading_type === "ec") ec = r.value;
  }

  return {
    moisture,
    soilTemp,
    ec,
    forecastPeriods: forecastPeriods.map((p) => ({
      temperature: p.temperature,
      temperatureUnit: p.temperatureUnit ?? "F",
      startTime: p.startTime,
      endTime: p.endTime,
    })),
    hourlyPeriods: hourlyPeriods?.map((p) => ({
      temperature: p.temperature,
      temperatureUnit: p.temperatureUnit ?? "F",
      startTime: p.startTime,
    })),
    ...options,
  };
}
