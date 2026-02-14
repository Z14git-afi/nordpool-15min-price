const axios = require("axios");
const { InMemoryCache } = require("../utils/cache");
const {
  normalizeNordPoolPayload,
  normalizeNordPoolHtmlPayload,
  createFallbackDataset
} = require("../utils/transform");

const cacheTtlSeconds = Number(process.env.CACHE_TTL_SECONDS || 300);
const cache = new InMemoryCache(cacheTtlSeconds);

const CONFIG = {
  area: process.env.NORDPOOL_AREA || "LT",
  currency: process.env.NORDPOOL_CURRENCY || "EUR",
  interval: "15m",
  source: "Nord Pool",
  apiUrl: process.env.NORDPOOL_API_URL
    || "https://data.nordpoolgroup.com/auction/day-ahead/prices?deliveryDate=latest&currency=EUR&aggregation=DailyAggregate&deliveryAreas=LT",
  fallbackEnabled: process.env.NORDPOOL_FAKE_FALLBACK !== "false"
};

async function fetchFromNordPool() {
  const response = await axios.get(CONFIG.apiUrl, {
    timeout: 12000,
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; nordpool-lt-15min-api/1.0)",
      Accept: "text/html,application/json"
    }
  });

  let normalized;
  if (typeof response.data === "string") {
    normalized = normalizeNordPoolHtmlPayload(response.data, CONFIG.area);
  } else {
    normalized = normalizeNordPoolPayload(response.data, CONFIG.area);
  }

  if (normalized.length === 0) {
    throw new Error("Nord Pool response parsed but no LT price rows were found");
  }

  return normalized;
}

async function getLatestPrices() {
  const cached = cache.get("latest");
  if (cached) {
    return cached;
  }

  let prices;
  let usedFallback = false;

  try {
    prices = await fetchFromNordPool();
  } catch (error) {
    console.error("Failed to fetch Nord Pool data:", error.message);
    if (!CONFIG.fallbackEnabled) {
      throw error;
    }

    usedFallback = true;
    prices = createFallbackDataset();
  }

  const payload = {
    area: CONFIG.area,
    currency: CONFIG.currency,
    unit: "EUR/MWh",
    date: new Date().toISOString().slice(0, 10),
    source: CONFIG.source,
    fetchedAt: new Date().toISOString(),
    interval: CONFIG.interval,
    fallback: usedFallback,
    prices
  };

  cache.set("latest", payload);
  return payload;
}

module.exports = {
  getLatestPrices
};
