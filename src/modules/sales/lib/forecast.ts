import { linearRegression, linearRegressionLine, mean, sampleStandardDeviation } from "simple-statistics";
import { isOpenStage } from "../config/status";
import type { DealView, ForecastModelId, ForecastPoint, ForecastResult, RevenuePoint } from "../types";

/**
 * Sales forecasting with model selection (proposal: "التنبؤ — MAPE على أشهر محجوزة للاختبار").
 *
 * 1. Hold out the last `holdout` months.
 * 2. Fit every candidate model on the rest and score it by MAPE on the held-out months.
 * 3. Refit the best model on all data and forecast `horizon` months,
 *    with an ~80% interval from its one-step-ahead residuals.
 *
 * Candidates: linear trend (OLS), damped Holt (grid-searched α, β, φ), and drift.
 * On the Python backend this can be swapped for statsmodels / Prophet — keep the same output shape.
 */

type Model = {
  id: ForecastModelId;
  /** Returns forecasts for the next `steps` points and in-sample one-step residuals. */
  fit: (y: number[]) => { predict: (steps: number) => number[]; residuals: number[] };
};

const Z_80 = 1.2816;

const linear: Model = {
  id: "linear",
  fit(y) {
    const points = y.map((value, index) => [index, value]);
    const line = linearRegressionLine(linearRegression(points));
    return {
      predict: (steps) => Array.from({ length: steps }, (_, k) => line(y.length + k)),
      residuals: y.map((value, index) => value - line(index)),
    };
  },
};

const drift: Model = {
  id: "drift",
  fit(y) {
    const slope = (y[y.length - 1] - y[0]) / Math.max(1, y.length - 1);
    return {
      predict: (steps) => Array.from({ length: steps }, (_, k) => y[y.length - 1] + slope * (k + 1)),
      residuals: y.slice(1).map((value, index) => value - (y[index] + slope)),
    };
  },
};

/** Damped Holt's linear exponential smoothing. */
function holtRun(y: number[], alpha: number, beta: number, phi: number) {
  let level = y[0];
  let trend = y.length > 1 ? y[1] - y[0] : 0;
  const residuals: number[] = [];
  for (let t = 1; t < y.length; t++) {
    const forecast = level + phi * trend;
    residuals.push(y[t] - forecast);
    const prevLevel = level;
    level = alpha * y[t] + (1 - alpha) * (prevLevel + phi * trend);
    trend = beta * (level - prevLevel) + (1 - beta) * phi * trend;
  }
  return { level, trend, residuals };
}

const holt: Model = {
  id: "holt",
  fit(y) {
    const grid = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
    let best = { sse: Infinity, alpha: 0.5, beta: 0.1, phi: 0.9 };
    for (const alpha of grid)
      for (const beta of grid)
        for (const phi of [0.8, 0.85, 0.9, 0.95, 0.98]) {
          const sse = holtRun(y, alpha, beta, phi).residuals.reduce((sum, r) => sum + r * r, 0);
          if (sse < best.sse) best = { sse, alpha, beta, phi };
        }
    const { level, trend, residuals } = holtRun(y, best.alpha, best.beta, best.phi);
    return {
      predict: (steps) =>
        Array.from({ length: steps }, (_, k) => {
          let dampedSum = 0;
          for (let j = 1; j <= k + 1; j++) dampedSum += best.phi ** j;
          return level + dampedSum * trend;
        }),
      residuals,
    };
  },
};

export const FORECAST_MODELS: Model[] = [linear, holt, drift];

export function mape(actual: number[], predicted: number[]) {
  const errors = actual.map((a, i) => Math.abs((a - predicted[i]) / a)).filter(Number.isFinite);
  return errors.length ? mean(errors) * 100 : Infinity;
}

function addMonths(isoMonth: string, count: number) {
  const [year, month] = isoMonth.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + count, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function weightedPipeline(deals: DealView[]) {
  const byMonth: Record<string, number> = {};
  for (const deal of deals) {
    if (!isOpenStage(deal.stage)) continue;
    const month = deal.expectedClose.slice(0, 7);
    byMonth[month] = (byMonth[month] ?? 0) + (deal.value * deal.probability) / 100;
  }
  return byMonth;
}

export function buildForecast(history: RevenuePoint[], deals: DealView[], { holdout = 3, horizon = 3 } = {}): ForecastResult {
  const y = history.map((point) => point.revenue);
  const train = y.slice(0, y.length - holdout);
  const test = y.slice(y.length - holdout);

  const candidates = FORECAST_MODELS.map((model) => ({
    model: model.id,
    mape: mape(test, model.fit(train).predict(holdout)),
  })).sort((a, b) => a.mape - b.mape);

  const best = FORECAST_MODELS.find((model) => model.id === candidates[0].model)!;
  const fitted = best.fit(y);
  const sigma = fitted.residuals.length > 2 ? sampleStandardDeviation(fitted.residuals) : 0;
  const future = fitted.predict(horizon);
  const lastMonth = history[history.length - 1].month;

  const series: ForecastPoint[] = history.map((point) => ({ month: point.month, actual: point.revenue }));
  // Connect the forecast line to the last actual point.
  series[series.length - 1] = { ...series[series.length - 1], forecast: y[y.length - 1], low: y[y.length - 1], high: y[y.length - 1] };
  future.forEach((value, k) => {
    const spread = Z_80 * sigma * Math.sqrt(k + 1);
    series.push({
      month: addMonths(lastMonth, k + 1),
      forecast: Math.max(0, Math.round(value)),
      low: Math.max(0, Math.round(value - spread)),
      high: Math.round(value + spread),
    });
  });

  return {
    model: best.id,
    mape: candidates[0].mape,
    candidates,
    holdoutMonths: holdout,
    series,
    weightedPipeline: weightedPipeline(deals),
  };
}
