function toIsoWithOffset(date) {
  const tzOffsetMinutes = -date.getTimezoneOffset();
  const sign = tzOffsetMinutes >= 0 ? "+" : "-";
  const absOffset = Math.abs(tzOffsetMinutes);
  const offsetHours = String(Math.floor(absOffset / 60)).padStart(2, "0");
  const offsetMinutes = String(absOffset % 60).padStart(2, "0");

  return `${date.toISOString().slice(0, 19)}${sign}${offsetHours}:${offsetMinutes}`;
}

function parseNumber(raw) {
  if (raw === null || raw === undefined) {
    return Number.NaN;
  }

  if (typeof raw === "number") {
    return raw;
  }

  const normalized = String(raw)
    .replace(/\s/g, "")
    .replace(/,/g, ".")
    .replace(/[^0-9.-]/g, "");

  return Number(normalized);
}

function normalizeNordPoolRows(rows, area = "LT") {
  const prices = [];

  for (const row of rows) {
    if (!row || typeof row !== "object") {
      continue;
    }

    const start = row.deliveryStart || row.startTime || row.start || row.from || row.begin;
    const end = row.deliveryEnd || row.endTime || row.end || row.to || row.stop;

    const areaPrice =
      row.entryPerArea?.[area]
      ?? row.values?.[area]
      ?? row.areaPrices?.[area]
      ?? row.deliveryAreas?.[area]
      ?? row[area]
      ?? row.price
      ?? row.value;

    const parsedPrice = parseNumber(areaPrice);
    if (!start || !end || Number.isNaN(parsedPrice)) {
      continue;
    }

    const startDate = new Date(start);
    const endDate = new Date(end);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      continue;
    }

    prices.push({
      start: startDate.toISOString(),
      end: endDate.toISOString(),
      price: parsedPrice
    });
  }

  prices.sort((a, b) => new Date(a.start) - new Date(b.start));
  return prices;
}

function extractJsonBlobFromHtml(html) {
  const nextDataMatch = html.match(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (nextDataMatch?.[1]) {
    return nextDataMatch[1];
  }

  const stateMatch = html.match(/window\.__INITIAL_STATE__\s*=\s*([\s\S]*?);<\/script>/i);
  if (stateMatch?.[1]) {
    return stateMatch[1];
  }

  return null;
}

function safeJsonParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function findCandidateRows(node) {
  const candidates = [];

  function walk(value) {
    if (!value) {
      return;
    }

    if (Array.isArray(value)) {
      if (value.length > 0 && value.every((item) => item && typeof item === "object")) {
        const hasTimeLike = value.some((item) => item.start || item.startTime || item.deliveryStart || item.from);
        if (hasTimeLike) {
          candidates.push(value);
        }
      }

      for (const item of value) {
        walk(item);
      }
      return;
    }

    if (typeof value === "object") {
      for (const nested of Object.values(value)) {
        walk(nested);
      }
    }
  }

  walk(node);
  return candidates;
}

function parseTableRowsFromHtml(html, area = "LT") {
  const rows = [];
  const trMatches = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
  if (trMatches.length === 0) {
    return rows;
  }

  const headerCells = (trMatches[0].match(/<t[hd][^>]*>[\s\S]*?<\/t[hd]>/gi) || []).map((cell) =>
    cell.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
  );

  let priceColumnIndex = headerCells.findIndex((cell) => cell.toUpperCase() === area.toUpperCase());
  if (priceColumnIndex === -1) {
    priceColumnIndex = headerCells.findIndex((cell) => cell.toUpperCase().includes(area.toUpperCase()));
  }

  const baseDate = new Date().toISOString().slice(0, 10);

  for (let i = 1; i < trMatches.length; i += 1) {
    const cells = (trMatches[i].match(/<t[hd][^>]*>[\s\S]*?<\/t[hd]>/gi) || []).map((cell) =>
      cell.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
    );

    if (cells.length < 2 || priceColumnIndex < 0 || !cells[priceColumnIndex]) {
      continue;
    }

    const rangeText = cells[0];
    const match = rangeText.match(/(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})/);
    if (!match) {
      continue;
    }

    const start = new Date(`${baseDate}T${match[1]}:00Z`);
    const end = new Date(`${baseDate}T${match[2]}:00Z`);
    const price = parseNumber(cells[priceColumnIndex]);

    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && Number.isFinite(price)) {
      rows.push({
        start: start.toISOString(),
        end: end.toISOString(),
        price
      });
    }
  }

  return rows;
}

function normalizeNordPoolHtmlPayload(html, area = "LT") {
  const jsonBlob = extractJsonBlobFromHtml(html);
  if (jsonBlob) {
    const parsed = safeJsonParse(jsonBlob);
    if (parsed) {
      const candidates = findCandidateRows(parsed);
      for (const candidate of candidates) {
        const normalized = normalizeNordPoolRows(candidate, area);
        if (normalized.length > 0) {
          return normalized;
        }
      }
    }
  }

  return parseTableRowsFromHtml(html, area);
}

function normalizeNordPoolPayload(rawPayload, area = "LT") {
  const rows = rawPayload?.multiAreaEntries || rawPayload?.rows || [];
  return normalizeNordPoolRows(rows, area);
}

function createFallbackDataset() {
  const prices = [];
  const start = new Date();
  start.setUTCMinutes(0, 0, 0);
  start.setUTCHours(0);

  for (let i = 0; i < 96; i += 1) {
    const slotStart = new Date(start.getTime() + i * 15 * 60 * 1000);
    const slotEnd = new Date(slotStart.getTime() + 15 * 60 * 1000);
    const base = 70 + 20 * Math.sin((i / 96) * Math.PI * 2);

    prices.push({
      start: toIsoWithOffset(slotStart),
      end: toIsoWithOffset(slotEnd),
      price: Number(base.toFixed(2))
    });
  }

  return prices;
}

module.exports = {
  normalizeNordPoolPayload,
  normalizeNordPoolHtmlPayload,
  createFallbackDataset
};
