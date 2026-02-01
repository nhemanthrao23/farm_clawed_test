/**
 * Stress Predictor Accuracy Tests
 *
 * Validates the predictive model against known inputs: correct stress types,
 * severity, confidence bounds, and no false positives/negatives for threshold cases.
 */

import { describe, it, expect } from "vitest";
import { predictCropStress, buildStressInput } from "./stress-predictor.js";
import type { StressPredictorInput } from "./stress-types.js";

function hoursFromNow(h: number): string {
  return new Date(Date.now() + h * 3600 * 1000).toISOString();
}

function forecastPeriod(tempF: number, hoursAhead: number) {
  const start = hoursFromNow(hoursAhead);
  const end = hoursFromNow(hoursAhead + 12);
  return { temperature: tempF, temperatureUnit: "F", startTime: start, endTime: end };
}

function hourlyPeriod(tempF: number, hoursAhead: number) {
  return { temperature: tempF, temperatureUnit: "F", startTime: hoursFromNow(hoursAhead) };
}

describe("Stress Predictor accuracy", () => {
  describe("frost_risk", () => {
    it("predicts frost when forecast low is below 35°F in next 48h", () => {
      const input: StressPredictorInput = {
        forecastPeriods: [
          forecastPeriod(45, 0),
          forecastPeriod(30, 12),
          forecastPeriod(50, 24),
        ],
        hourlyPeriods: [hourlyPeriod(30, 18)],
      };
      const events = predictCropStress(input);
      const frost = events.find((e) => e.type === "frost_risk");
      expect(frost).toBeDefined();
      expect(frost!.triggerValue).toBe(30);
      expect(frost!.confidence).toBeGreaterThanOrEqual(0);
      expect(frost!.confidence).toBeLessThanOrEqual(1);
      expect(frost!.severity).toBe("critical");
    });

    it("predicts emergency severity when forecast below 32°F", () => {
      const input: StressPredictorInput = {
        forecastPeriods: [forecastPeriod(28, 24)],
        hourlyPeriods: [hourlyPeriod(28, 20)],
      };
      const events = predictCropStress(input);
      const frost = events.find((e) => e.type === "frost_risk");
      expect(frost).toBeDefined();
      expect(frost!.severity).toBe("emergency");
      expect(frost!.confidence).toBeGreaterThanOrEqual(0.85);
    });

    it("does not predict frost when all temps above 35°F", () => {
      const input: StressPredictorInput = {
        forecastPeriods: [
          forecastPeriod(45, 0),
          forecastPeriod(50, 12),
          forecastPeriod(48, 24),
        ],
      };
      const events = predictCropStress(input);
      expect(events.some((e) => e.type === "frost_risk")).toBe(false);
    });

    it("confidence is in [0, 1] for frost events", () => {
      const input: StressPredictorInput = {
        soilTemp: 40,
        forecastPeriods: [forecastPeriod(33, 12)],
        hourlyPeriods: [hourlyPeriod(33, 12)],
      };
      const events = predictCropStress(input);
      const frost = events.find((e) => e.type === "frost_risk");
      expect(frost).toBeDefined();
      expect(frost!.confidence).toBeGreaterThanOrEqual(0);
      expect(frost!.confidence).toBeLessThanOrEqual(1);
    });
  });

  describe("drought_stress", () => {
    it("predicts drought when moisture below 20%", () => {
      const input: StressPredictorInput = {
        moisture: 15,
        forecastPeriods: [forecastPeriod(70, 0), forecastPeriod(88, 24)],
      };
      const events = predictCropStress(input);
      const drought = events.find((e) => e.type === "drought_stress");
      expect(drought).toBeDefined();
      expect(drought!.triggerValue).toBe(15);
      expect(drought!.confidence).toBeGreaterThanOrEqual(0.75);
      expect(drought!.confidence).toBeLessThanOrEqual(1);
    });

    it("does not predict drought when moisture at or above 20%", () => {
      const input: StressPredictorInput = {
        moisture: 25,
        forecastPeriods: [forecastPeriod(90, 0)],
      };
      const events = predictCropStress(input);
      expect(events.some((e) => e.type === "drought_stress")).toBe(false);
    });

    it("critical severity when moisture below 10%", () => {
      const input: StressPredictorInput = {
        moisture: 8,
        forecastPeriods: [forecastPeriod(80, 0), forecastPeriod(85, 24)],
      };
      const events = predictCropStress(input);
      const drought = events.find((e) => e.type === "drought_stress");
      expect(drought).toBeDefined();
      expect(drought!.severity).toBe("critical");
    });
  });

  describe("heat_saturation", () => {
    it("predicts heat when forecast max >= 100°F in next 72h", () => {
      const input: StressPredictorInput = {
        forecastPeriods: [
          forecastPeriod(95, 0),
          forecastPeriod(106, 24),
          forecastPeriod(98, 48),
        ],
      };
      const events = predictCropStress(input);
      const heat = events.find((e) => e.type === "heat_saturation");
      expect(heat).toBeDefined();
      expect(heat!.triggerValue).toBe(106);
      expect(heat!.severity).toBe("critical");
      expect(heat!.confidence).toBeGreaterThanOrEqual(0.8);
    });

    it("predicts heat from soil temp > 95°F when forecast moderate", () => {
      const input: StressPredictorInput = {
        soilTemp: 98,
        forecastPeriods: [forecastPeriod(85, 0), forecastPeriod(88, 24)],
      };
      const events = predictCropStress(input);
      const heat = events.find((e) => e.type === "heat_saturation");
      expect(heat).toBeDefined();
      expect(heat!.message).toContain("98");
    });

    it("does not predict heat when forecast and soil below thresholds", () => {
      const input: StressPredictorInput = {
        soilTemp: 80,
        forecastPeriods: [forecastPeriod(85, 0), forecastPeriod(90, 24)],
      };
      const events = predictCropStress(input);
      expect(events.some((e) => e.type === "heat_saturation")).toBe(false);
    });
  });

  describe("buildStressInput", () => {
    it("maps sensor readings to moisture, soilTemp, ec", () => {
      const readings = [
        { reading_type: "moisture", value: 22, unit: "percent" },
        { reading_type: "temperature", value: 55, unit: "fahrenheit" },
        { reading_type: "ec", value: 0.5, unit: "mS/cm" },
      ];
      const periods = [forecastPeriod(60, 0)];
      const input = buildStressInput(readings, periods);
      expect(input.moisture).toBe(22);
      expect(input.soilTemp).toBe(55);
      expect(input.ec).toBe(0.5);
      expect(input.forecastPeriods).toHaveLength(1);
    });
  });

  describe("combined and Jidoka alignment", () => {
    it("all events have confidence in [0, 1]", () => {
      const input: StressPredictorInput = {
        moisture: 12,
        soilTemp: 38,
        forecastPeriods: [
          forecastPeriod(29, 12),
          forecastPeriod(102, 24),
        ],
        hourlyPeriods: [hourlyPeriod(29, 12)],
      };
      const events = predictCropStress(input);
      for (const e of events) {
        expect(e.confidence).toBeGreaterThanOrEqual(0);
        expect(e.confidence).toBeLessThanOrEqual(1);
      }
    });

    it("all events have recommendedActions and sourcesUsed", () => {
      const input: StressPredictorInput = {
        moisture: 10,
        forecastPeriods: [forecastPeriod(30, 12), forecastPeriod(108, 36)],
        hourlyPeriods: [hourlyPeriod(30, 12)],
      };
      const events = predictCropStress(input);
      for (const e of events) {
        expect(e.recommendedActions.length).toBeGreaterThan(0);
        expect(e.sourcesUsed).toContain("sensor_readings.csv");
        expect(e.sourcesUsed).toContain("noaa_forecast");
      }
    });
  });
});
