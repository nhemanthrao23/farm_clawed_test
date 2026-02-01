/**
 * NOAA API Client (api.weather.gov)
 *
 * Fetches 7-day forecast and optional hourly forecast for farm coordinates.
 * No API key required. User-Agent header is required by NOAA.
 */

import type {
  FarmLocationCoords,
  NOAAPointsResponse,
  NOAAForecastResponse,
  NOAAHourlyResponse,
  NOAAForecastPeriod,
  NOAAHourlyPeriod,
} from "./noaa-types.js";

const BASE = "https://api.weather.gov";
const USER_AGENT = "farm_clawed/1.0 (Climate Resilience; mailto:support@example.com)";

export type NOAAClientError = { ok: false; error: string };
export type NOAAForecastResult =
  | { ok: true; periods: NOAAForecastPeriod[]; hourly?: NOAAHourlyPeriod[] }
  | NOAAClientError;

/**
 * Fetch 7-day forecast for a location. Optionally fetches hourly forecast.
 */
export async function fetchNOAAForecast(
  location: FarmLocationCoords,
  options?: { includeHourly?: boolean },
): Promise<NOAAForecastResult> {
  const { latitude, longitude } = location;
  const lat = Math.round(latitude * 10000) / 10000;
  const lon = Math.round(longitude * 10000) / 10000;

  try {
    const pointsRes = await fetch(`${BASE}/points/${lat},${lon}`, {
      headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    });

    if (!pointsRes.ok) {
      return {
        ok: false,
        error: `NOAA points failed: ${pointsRes.status} ${pointsRes.statusText}`,
      };
    }

    const pointsData = (await pointsRes.json()) as NOAAPointsResponse;
    const forecastUrl = pointsData.properties?.forecast;
    const hourlyUrl = pointsData.properties?.forecastHourly;

    if (!forecastUrl) {
      return { ok: false, error: "NOAA points response missing forecast URL" };
    }

    const forecastRes = await fetch(forecastUrl, {
      headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    });

    if (!forecastRes.ok) {
      return {
        ok: false,
        error: `NOAA forecast failed: ${forecastRes.status} ${forecastRes.statusText}`,
      };
    }

    const forecastData = (await forecastRes.json()) as NOAAForecastResponse;
    const periods = forecastData.properties?.periods ?? [];

    let hourly: NOAAHourlyPeriod[] | undefined;
    if (options?.includeHourly && hourlyUrl) {
      const hourlyRes = await fetch(hourlyUrl, {
        headers: { Accept: "application/json", "User-Agent": USER_AGENT },
      });
      if (hourlyRes.ok) {
        const hourlyData = (await hourlyRes.json()) as NOAAHourlyResponse;
        hourly = hourlyData.properties?.periods ?? [];
      }
    }

    return { ok: true, periods, hourly };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, error: `NOAA request failed: ${message}` };
  }
}
