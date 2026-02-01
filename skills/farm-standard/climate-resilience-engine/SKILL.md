---
name: climate-resilience-engine
description: NOAA + sensor-based stress predictions (frost, drought, heat) with confidence-scored insight cards.
homepage: https://github.com/rahulraonatarajan/farm_clawed
metadata:
  farm_clawed:
    emoji: "🌦️"
    category: "climate"
    requires:
      depth: 0
    provides:
      - "stress_predictions"
      - "frost_risk"
      - "drought_stress"
      - "heat_saturation"
      - "climate_insight_cards"
---

# Climate Resilience Engine Skill

Predicts crop stress events (frost, drought, heat) by combining NOAA weather forecast with on-farm sensor data. Outputs actionable insight cards with Jidoka-aligned confidence scores.

## When to Use

Use this skill when:
- Running climate resilience analysis
- Checking frost, drought, or heat risk
- Needing actionable insight cards with confidence
- Planning frost protection or irrigation from forecast + sensors

## Data Sources

- `sensor_readings.csv` — Moisture, temperature, EC
- `farm_profile.yaml` — Location (lat/lon)
- NOAA api.weather.gov — 7-day and hourly forecast (no API key)

## How It Works

Farm location → NOAA forecast → stress predictor (rule-based frost/drought/heat) → insight cards with confidence (Jidoka-aligned).

## Outputs

- **Stress events:** type, severity, confidence, message, recommended actions
- **Insight cards:** for the dashboard (title, message, confidence %)

## How to Run

1. **Schedule run:** `farm.schedule.run` with `type: "climate"` (or CLI: `node openclaw.mjs farm schedule run --type climate` after build).
2. **Standalone:** `LAT=40.7128 LON=-74.0060 npm run climate:run`.
3. **Dashboard:** Farm → Climate Resilience (`/farm/climate`) to view sample or loaded runs.

## Implementation

Code: `src/farm/climate/`. See [src/farm/climate/README.md](../../../../src/farm/climate/README.md) for data flow and US National Food Security narrative.
