# Climate Resilience Predictive Engine

This module ingests NOAA weather data and farm sensor data to predict **Crop Stress Events** (frost risk, drought stress, heat saturation) and surfaces actionable **AI Insight Cards** on the dashboard with Jidoka-aligned confidence scores.

## Purpose

Improve farm resilience to extreme weather by combining federal weather data ([api.weather.gov](https://api.weather.gov)) with on-farm sensor data (`sensor_readings.csv`) and surfacing actionable, confidence-scored recommendations.

## How It Advances US National Food Security

- **Climate-Smart Agriculture**: Reduces crop loss from predictable stress events (frost, drought, heat) by giving growers early, location-specific warnings and concrete actions.
- **Federal + Local Data**: Uses open government NOAA data (no API key) and farm-level sensors so recommendations are both broad (forecast) and site-specific (soil moisture, soil temp).
- **Alignment with USDA Priorities**: Supports resilience, risk management, and precision decisions at the farm level, which scale to national food security when adopted widely.

## Data Flow

1. **Farm location** (from `farm_profile.yaml` or default) → NOAA 7-day and hourly forecast.
2. **Sensor readings** (`sensor_readings.csv`: moisture, temperature, EC) + **forecast** → **Stress Predictor** (rule-based frost/drought/heat).
3. **Stress events** (with confidence) → **Insight Builder** → **AI Insight Cards** (and optional Jidoka events for critical/emergency).

## Safety (Jidoka)

Every prediction includes a **confidence score** (0–100%). Critical and emergency stress events can trigger the same approval/audit path as existing Jidoka triggers (e.g. frost_risk, heat_risk). Thresholds align with [src/farm/safety/jidoka.ts](../safety/jidoka.ts) (e.g. 35°F frost, 105°F heat).

## Run and test

From the repo root (with Node/pnpm available):

1. **Build**: `pnpm build`
2. **Run app**: `pnpm dev` (or `pnpm gateway:dev` for gateway only, `pnpm ui:dev` for UI only).
3. **Test climate predictions** (CLI):  
   `node openclaw.mjs farm schedule run --type climate`  
   This calls the real climate engine (NOAA + stress predictor), prints analysis, recommendations, and any climate insight cards with confidence.  
   For JSON: `node openclaw.mjs farm schedule run --type climate --json`

## Usage

- **Schedule run (climate)**: Call `farm.schedule.run` with `type: "climate"`. The gateway fetches NOAA for the farm location, runs the stress predictor on readings + forecast, and returns `climateInsights` and recommendations. Pass `climateInsights` to the map dashboard as the `insights` prop to show cards with confidence.
- **Location**: Provide `profile.location` with `latitude` and `longitude` when calling the schedule run; otherwise a default (e.g. San Francisco) is used.
- **Sensor format**: Same as [sensor_readings.csv](https://github.com/rahulraonatarajan/farm_clawed/blob/main/docs/FARM_CONTEXT_PACK.md#sensor_readingscsv): `timestamp`, `sensor_id`, `reading_type` (moisture, temperature, ec), `value`, `unit`, `battery_pct`.

## Optional: Historical Climate Normals

For historical normals (e.g. 30-year averages), use [NCEI Climate Data Online](https://www.ncei.noaa.gov/cdo-web/) (token required). This module currently uses only the 7-day and hourly forecast; normals can be added in a later phase.

## Files

- `noaa-types.ts` / `noaa-client.ts` — NOAA api.weather.gov client (points + forecast, optional hourly).
- `stress-types.ts` / `stress-predictor.ts` — Rule-based frost, drought, heat prediction; outputs `CropStressEvent[]` with confidence.
- `insight-builder.ts` — Maps stress events to dashboard insight cards and optional Jidoka events.
