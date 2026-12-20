import { env } from "../config/env.js";

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const FRANKFURTER_URL = "https://api.frankfurter.app/latest?from=USD";

// Approximate fallback rates (base: USD = 1) used only when live rates are unavailable
// or during automated tests so the dashboard never breaks offline.
export const FALLBACK_RATES_USD = Object.freeze({
  USD: 1,
  INR: 85,
  EUR: 0.92,
  GBP: 0.79,
  AUD: 1.54,
  CAD: 1.4,
  SGD: 1.34,
  JPY: 153,
});

let cachedRates = null;
let cachedAt = 0;
let cachedDate = null;

/**
 * Fetch USD-based exchange rates from Frankfurter (free, no API key).
 * Caches successful results for 1 hour and falls back cleanly if offline.
 */
export const getExchangeRates = async () => {
  // Keep automated tests fast and deterministic (no external network calls).
  if (env.isTest) {
    return {
      base: "USD",
      rates: { ...FALLBACK_RATES_USD },
      source: "fallback",
      updatedAt: null,
    };
  }

  const now = Date.now();
  if (cachedRates && now - cachedAt < CACHE_TTL_MS) {
    return {
      base: "USD",
      rates: { ...cachedRates },
      source: "cache",
      updatedAt: cachedDate,
    };
  }

  try {
    const response = await fetch(FRANKFURTER_URL, {
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      throw new Error(`Exchange rate API returned HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!data || !data.rates || typeof data.rates !== "object") {
      throw new Error("Invalid exchange rate API response");
    }

    const mergedRates = {
      ...FALLBACK_RATES_USD,
      ...data.rates,
      USD: 1,
    };

    cachedRates = mergedRates;
    cachedAt = now;
    cachedDate = data.date || new Date().toISOString().slice(0, 10);

    return {
      base: "USD",
      rates: { ...mergedRates },
      source: "live",
      updatedAt: cachedDate,
    };
  } catch {
    // If we have a slightly stale cached rate, prefer it over static fallback rates.
    if (cachedRates) {
      return {
        base: "USD",
        rates: { ...cachedRates },
        source: "cache",
        updatedAt: cachedDate,
      };
    }

    return {
      base: "USD",
      rates: { ...FALLBACK_RATES_USD },
      source: "fallback",
      updatedAt: null,
    };
  }
};

/**
 * Convert an amount between two currencies using a USD-based rates map.
 * Returns null if either currency rate is unavailable.
 */
export const convertAmount = (amount, fromCurrency, toCurrency, rates) => {
  const from = String(fromCurrency || "").toUpperCase();
  const to = String(toCurrency || "").toUpperCase();
  const value = Number(amount);

  if (!Number.isFinite(value)) return null;
  if (from === to) return value;

  const fromRate = rates?.[from];
  const toRate = rates?.[to];

  if (!fromRate || !toRate) {
    return null;
  }

  return (value / fromRate) * toRate;
};
