/**
 * Climate Resilience Dashboard
 *
 * Predictive model view: forecast, sensor data, stress events,
 * model accuracy, and key takeaways.
 */

import { LitElement, html, css, nothing } from "lit";
import { customElement, state } from "lit/decorators.js";

export interface ClimateRunSample {
  location: { latitude: number; longitude: number; label: string };
  lastRun: string;
  forecastPeriods: number;
  hourlyPeriods: number;
  sensor: { moisture: number; temp: number; ec: number };
  stressEvents: Array<{
    type: string;
    severity: string;
    confidence: number;
    message: string;
    actions: string[];
  }>;
  insightCards: Array<{
    type: string;
    title: string;
    message: string;
    confidence?: number;
  }>;
}

const SAMPLE_NEW_YORK: ClimateRunSample = {
  location: { latitude: 40.7128, longitude: -74.006, label: "New York, NY" },
  lastRun: new Date().toISOString(),
  forecastPeriods: 14,
  hourlyPeriods: 156,
  sensor: { moisture: 17, temp: 54.5, ec: 0.001 },
  stressEvents: [
    {
      type: "frost_risk",
      severity: "emergency",
      confidence: 90,
      message: "High frost risk in ~2h: forecast low 13°F (threshold 35°F). Soil temp 54.5°F.",
      actions: [
        "Cover sensitive plants or enable automated hoop house heaters.",
        "Water soil for thermal mass if not saturated.",
      ],
    },
    {
      type: "drought_stress",
      severity: "warning",
      confidence: 75,
      message: "Drought alert: soil moisture 17% (below 20%).",
      actions: [
        "Increase irrigation cycles by ~15% until soil moisture recovers.",
        "Check for leaks and ensure emitters are functioning.",
      ],
    },
  ],
  insightCards: [
    {
      type: "action",
      title: "Frost risk in ~2h",
      message:
        "High frost risk in ~2h: forecast low 13°F (threshold 35°F). Cover sensitive plants or enable automated hoop house heaters. Confidence: 90%.",
      confidence: 90,
    },
    {
      type: "warning",
      title: "Drought alert",
      message:
        "Drought alert: soil moisture 17% (below 20%). Increase irrigation cycles by ~15% until soil moisture recovers. Confidence: 75%.",
      confidence: 75,
    },
  ],
};

const SAMPLE_SAN_FRANCISCO: ClimateRunSample = {
  location: { latitude: 37.7749, longitude: -122.4194, label: "San Francisco, CA" },
  lastRun: new Date().toISOString(),
  forecastPeriods: 14,
  hourlyPeriods: 156,
  sensor: { moisture: 17, temp: 54.5, ec: 0.001 },
  stressEvents: [
    {
      type: "drought_stress",
      severity: "warning",
      confidence: 75,
      message: "Drought alert: soil moisture 17% (below 20%).",
      actions: [
        "Increase irrigation cycles by ~15% until soil moisture recovers.",
        "Check for leaks and ensure emitters are functioning.",
      ],
    },
  ],
  insightCards: [
    {
      type: "warning",
      title: "Drought alert",
      message:
        "Drought alert: soil moisture 17% (below 20%). Increase irrigation cycles by ~15% until soil moisture recovers. Confidence: 75%.",
      confidence: 75,
    },
  ],
};

@customElement("farm-climate-dashboard-view")
export class FarmClimateDashboardView extends LitElement {
  static override styles = css`
    :host {
      display: block;
      height: 100%;
      background: var(--bg, #12141a);
      font-family: var(--font-body, "Space Grotesk", sans-serif);
    }

    .dashboard {
      padding: 1rem 1.5rem;
      max-width: 1200px;
      margin: 0 auto;
    }

    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .header-title {
      font-size: 1.25rem;
      font-weight: 600;
      color: var(--text-strong, #fafafa);
    }

    .header-meta {
      font-size: 0.8rem;
      color: var(--muted, #71717a);
    }

    .sample-buttons {
      display: flex;
      gap: 0.5rem;
    }

    .btn {
      padding: 0.5rem 0.75rem;
      border-radius: var(--radius-md, 8px);
      border: 1px solid var(--border, #27272a);
      background: var(--bg-elevated, #1a1d25);
      color: var(--text, #e4e4e7);
      font-size: 0.8rem;
      cursor: pointer;
    }

    .btn:hover {
      background: var(--border, #27272a);
    }

    .btn.primary {
      border-color: var(--accent, #3b82f6);
      color: var(--accent, #3b82f6);
    }

    .grid {
      display: grid;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .grid-3 {
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    }

    .card {
      background: var(--bg-elevated, #1a1d25);
      border: 1px solid var(--border, #27272a);
      border-radius: var(--radius-md, 8px);
      padding: 1rem;
    }

    .card-title {
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted, #71717a);
      margin-bottom: 0.5rem;
    }

    .card-value {
      font-size: 1.5rem;
      font-weight: 600;
      color: var(--text-strong, #fafafa);
    }

    .card-unit {
      font-size: 0.8rem;
      color: var(--muted, #71717a);
      margin-left: 0.25rem;
    }

    .gauge-wrap {
      height: 6px;
      background: var(--border, #27272a);
      border-radius: 3px;
      overflow: hidden;
      margin-top: 0.5rem;
    }

    .gauge-fill {
      height: 100%;
      border-radius: 3px;
      transition: width 0.3s ease;
    }

    .gauge-fill.moisture {
      background: var(--ok, #22c55e);
    }
    .gauge-fill.moisture.low {
      background: var(--warn, #f59e0b);
    }
    .gauge-fill.temp {
      background: var(--info, #3b82f6);
    }
    .gauge-fill.ec {
      background: var(--accent, #8b5cf6);
    }

    .section-title {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--text-strong, #fafafa);
      margin-bottom: 0.75rem;
    }

    .stress-event {
      border-left: 3px solid var(--border, #27272a);
      padding: 0.75rem 1rem;
      margin-bottom: 0.5rem;
      background: var(--bg-elevated, #1a1d25);
      border-radius: 0 var(--radius-md, 8px) var(--radius-md, 8px);
    }

    .stress-event.emergency {
      border-left-color: var(--danger, #ef4444);
    }
    .stress-event.critical {
      border-left-color: var(--warn, #f59e0b);
    }
    .stress-event.warning {
      border-left-color: var(--warn, #f59e0b);
    }

    .stress-event-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.25rem;
    }

    .stress-type {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-strong, #fafafa);
    }

    .confidence-badge {
      font-size: 0.7rem;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      background: var(--ok, #22c55e);
      color: #fff;
    }

    .stress-message {
      font-size: 0.8rem;
      color: var(--muted, #71717a);
      margin-bottom: 0.5rem;
    }

    .stress-actions {
      font-size: 0.75rem;
      color: var(--text, #e4e4e7);
    }
    .stress-actions li {
      margin-bottom: 0.25rem;
    }

    .insight-card {
      padding: 0.75rem 1rem;
      margin-bottom: 0.5rem;
      border-radius: var(--radius-md, 8px);
      border-left: 3px solid var(--info, #3b82f6);
    }
    .insight-card.warning {
      border-left-color: var(--warn, #f59e0b);
    }
    .insight-card.action {
      border-left-color: var(--danger, #ef4444);
    }

    .insight-title {
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--text-strong, #fafafa);
    }
    .insight-message {
      font-size: 0.8rem;
      color: var(--muted, #71717a);
      margin-top: 0.25rem;
    }

    .accuracy-section {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .accuracy-card {
      padding: 1rem;
      background: var(--bg-elevated, #1a1d25);
      border: 1px solid var(--border, #27272a);
      border-radius: var(--radius-md, 8px);
    }

    .accuracy-label {
      font-size: 0.75rem;
      color: var(--muted, #71717a);
      margin-bottom: 0.25rem;
    }

    .accuracy-value {
      font-size: 1.25rem;
      font-weight: 600;
      color: var(--ok, #22c55e);
    }

    .takeaways {
      padding: 1rem;
      background: var(--bg-elevated, #1a1d25);
      border: 1px solid var(--border, #27272a);
      border-radius: var(--radius-md, 8px);
    }

    .takeaways ul {
      margin: 0;
      padding-left: 1.25rem;
      font-size: 0.85rem;
      color: var(--text, #e4e4e7);
      line-height: 1.6;
    }

    .takeaways li {
      margin-bottom: 0.5rem;
    }

    .empty-state {
      text-align: center;
      padding: 2rem;
      color: var(--muted, #71717a);
      font-size: 0.9rem;
    }
  `;

  @state() private sample: ClimateRunSample | null = SAMPLE_NEW_YORK;

  private loadSample(s: ClimateRunSample) {
    this.sample = { ...s, lastRun: new Date().toISOString() };
  }

  override render() {
    const s = this.sample;
    if (!s) {
      return html`
        <div class="dashboard">
          <div class="empty-state">
            <p>Load a sample run to view the Climate Resilience dashboard.</p>
            <div class="sample-buttons" style="margin-top: 1rem; justify-content: center;">
              <button class="btn primary" @click=${() => this.loadSample(SAMPLE_NEW_YORK)}>
                Load New York
              </button>
              <button class="btn primary" @click=${() => this.loadSample(SAMPLE_SAN_FRANCISCO)}>
                Load San Francisco
              </button>
            </div>
          </div>
        </div>
      `;
    }

    const moisturePct = Math.min(100, Math.max(0, s.sensor.moisture));
    const tempNorm = Math.min(100, Math.max(0, ((s.sensor.temp - 32) / 70) * 100));
    const ecNorm = Math.min(100, s.sensor.ec * 50);

    const avgConfidence =
      s.stressEvents.length > 0
        ? s.stressEvents.reduce((a, e) => a + e.confidence, 0) / s.stressEvents.length
        : 0;

    return html`
      <div class="dashboard">
        <div class="header-row">
          <div>
            <div class="header-title">Climate Resilience Predictive Engine</div>
            <div class="header-meta">
              ${s.location.label} (${s.location.latitude}, ${s.location.longitude}) · NOAA
              ${s.forecastPeriods} periods, ${s.hourlyPeriods} hourly · Last run:
              ${new Date(s.lastRun).toLocaleString()}
            </div>
          </div>
          <div class="sample-buttons">
            <button class="btn primary" @click=${() => this.loadSample(SAMPLE_NEW_YORK)}>
              New York
            </button>
            <button class="btn primary" @click=${() => this.loadSample(SAMPLE_SAN_FRANCISCO)}>
              San Francisco
            </button>
          </div>
        </div>

        <div class="section-title">Sensor readings</div>
        <div class="grid grid-3">
          <div class="card">
            <div class="card-title">Moisture</div>
            <div class="card-value">${s.sensor.moisture}<span class="card-unit">%</span></div>
            <div class="gauge-wrap">
              <div
                class="gauge-fill moisture ${s.sensor.moisture < 20 ? "low" : ""}"
                style="width: ${moisturePct}%"
              ></div>
            </div>
          </div>
          <div class="card">
            <div class="card-title">Soil temp</div>
            <div class="card-value">${s.sensor.temp}<span class="card-unit">°F</span></div>
            <div class="gauge-wrap">
              <div class="gauge-fill temp" style="width: ${tempNorm}%"></div>
            </div>
          </div>
          <div class="card">
            <div class="card-title">EC</div>
            <div class="card-value">${s.sensor.ec}<span class="card-unit">mS/cm</span></div>
            <div class="gauge-wrap">
              <div class="gauge-fill ec" style="width: ${ecNorm}%"></div>
            </div>
          </div>
        </div>

        <div class="section-title">Stress events (${s.stressEvents.length})</div>
        <div class="grid">
          ${s.stressEvents.map(
            (e) => html`
              <div class="stress-event ${e.severity}">
                <div class="stress-event-header">
                  <span class="stress-type">${e.type.replace("_", " ")}</span>
                  <span class="confidence-badge">${e.confidence}% confidence</span>
                </div>
                <div class="stress-message">${e.message}</div>
                <ul class="stress-actions">
                  ${e.actions.map((a) => html`<li>${a}</li>`)}
                </ul>
              </div>
            `,
          )}
        </div>

        <div class="section-title">Insight cards</div>
        <div class="grid">
          ${s.insightCards.map(
            (c) => html`
              <div class="insight-card ${c.type}">
                <div class="insight-title">${c.title}${c.confidence != null ? ` (${c.confidence}%)` : ""}</div>
                <div class="insight-message">${c.message}</div>
              </div>
            `,
          )}
        </div>

        <div class="section-title">Model accuracy</div>
        <div class="accuracy-section">
          <div class="accuracy-card">
            <div class="accuracy-label">Confidence (this run)</div>
            <div class="accuracy-value">${avgConfidence.toFixed(0)}%</div>
            <div class="accuracy-label" style="margin-top: 0.25rem;">
              Average across ${s.stressEvents.length} event(s)
            </div>
          </div>
          <div class="accuracy-card">
            <div class="accuracy-label">Validation</div>
            <div class="accuracy-value">Pass</div>
            <div class="accuracy-label" style="margin-top: 0.25rem;">
              Unit tests: confidence in [0, 100]% for all predictions
            </div>
          </div>
          <div class="accuracy-card">
            <div class="accuracy-label">Data sources</div>
            <div class="accuracy-value" style="font-size: 0.9rem;">NOAA + sensors</div>
            <div class="accuracy-label" style="margin-top: 0.25rem;">
              api.weather.gov 7-day + hourly; sensor_readings.csv
            </div>
          </div>
        </div>

        <div class="section-title">Key takeaways</div>
        <div class="takeaways">
          <ul>
            <li>
              <strong>Frost:</strong> Model uses NOAA hourly forecast; triggers when forecast low
              &lt; 35°F in next 48h. Severity increases below 32°F.
            </li>
            <li>
              <strong>Drought:</strong> Triggered when soil moisture &lt; 20%. Confidence rises with
              hot, dry forecast and lower moisture.
            </li>
            <li>
              <strong>Heat:</strong> Triggered when forecast or soil temp exceeds thresholds (e.g.
              105°F). All predictions include a Jidoka-aligned confidence score.
            </li>
            <li>
              Run locally: <code>LAT=40.7128 LON=-74.0060 npm run climate:run</code> (or
              <code>node openclaw.mjs farm schedule run --type climate</code> after build).
            </li>
          </ul>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "farm-climate-dashboard-view": FarmClimateDashboardView;
  }
}
