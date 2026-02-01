/**
 * Run the Climate Resilience model (NOAA + stress predictor + insight cards).
 * Usage: node --import tsx scripts/run-climate-model.ts
 * Or: npm run climate:run
 * Override location: LAT=40.7128 LON=-74.0060 npm run climate:run
 */

import {
  fetchNOAAForecast,
  buildStressInput,
  predictCropStress,
  buildInsightCards,
} from "../src/farm/climate/index.js";

const lat = process.env.LAT != null ? parseFloat(process.env.LAT) : 37.7749;
const lon = process.env.LON != null ? parseFloat(process.env.LON) : -122.4194;
const location = { latitude: lat, longitude: lon };
const readings = [
  { reading_type: "moisture", value: 17, unit: "percent" },
  { reading_type: "temperature", value: 54.5, unit: "fahrenheit" },
  { reading_type: "ec", value: 0.001, unit: "mS/cm" },
];

console.log("Climate Resilience Model — Executing\n");
console.log("Location:", location.latitude + ", " + location.longitude);
console.log("Sample readings: moisture 17%, temp 54.5°F, EC 0.001 mS/cm\n");

const result = await fetchNOAAForecast(location, { includeHourly: true });
if (!result.ok) {
  console.error("NOAA error:", result.error);
  process.exit(1);
}

console.log("NOAA forecast: " + result.periods.length + " periods" + (result.hourly ? ", " + result.hourly.length + " hourly" : "") + "\n");

const stressInput = buildStressInput(readings, result.periods, result.hourly);
const events = predictCropStress(stressInput);
const cards = buildInsightCards(events);

console.log("--- Stress events:", events.length, "---");
events.forEach((e) => {
  console.log(`  [${e.type}] ${e.severity} (confidence ${(e.confidence * 100).toFixed(0)}%)`);
  console.log(`    ${e.message}`);
  e.recommendedActions.slice(0, 2).forEach((a) => console.log(`    → ${a}`));
});
console.log("\n--- Insight cards:", cards.length, "---");
cards.forEach((c) => {
  console.log(`  [${c.type}] ${c.title} (${c.confidence ?? "—"}%)`);
  console.log(`    ${c.message}`);
});
console.log("\nDone.");
