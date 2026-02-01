/**
 * NOAA API Types (api.weather.gov)
 *
 * Typed responses for points and forecast endpoints.
 */

/** Points response: properties.forecast and properties.forecastHourly */
export interface NOAAPointsProperties {
  forecast: string;
  forecastHourly: string;
  forecastGridData?: string;
  relativeLocation?: {
    properties: { city?: string; state?: string };
  };
}

export interface NOAAPointsResponse {
  properties?: NOAAPointsProperties;
}

/** Single period in 7-day forecast */
export interface NOAAForecastPeriod {
  number: number;
  name: string;
  startTime: string;
  endTime: string;
  temperature: number;
  temperatureUnit: string;
  temperatureTrend?: string | null;
  windSpeed?: string;
  windDirection?: string;
  shortForecast?: string;
  detailedForecast?: string;
  probabilityOfPrecipitation?: { value: number | null };
}

export interface NOAAForecastProperties {
  periods: NOAAForecastPeriod[];
  updateTime?: string;
}

export interface NOAAForecastResponse {
  properties?: NOAAForecastProperties;
}

/** Hourly period (optional, for finer frost/drought windows) */
export interface NOAAHourlyPeriod {
  number: number;
  startTime: string;
  endTime: string;
  temperature: number;
  temperatureUnit: string;
  windSpeed?: string;
  shortForecast?: string;
  probabilityOfPrecipitation?: { value: number | null };
}

export interface NOAAHourlyProperties {
  periods: NOAAHourlyPeriod[];
  updateTime?: string;
}

export interface NOAAHourlyResponse {
  properties?: NOAAHourlyProperties;
}

/** Farm location (matches FarmLocationSchema) */
export interface FarmLocationCoords {
  latitude: number;
  longitude: number;
}
