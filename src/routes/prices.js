const express = require("express");
const { getLatestPrices } = require("../services/nordpoolService");
const { validateRangeQuery } = require("../utils/validation");

const router = express.Router();

router.get("/latest", async (_req, res) => {
  try {
    const data = await getLatestPrices();
    return res.json(data);
  } catch (error) {
    return res.status(502).json({
      error: "Failed to fetch Nord Pool prices",
      details: error.message
    });
  }
});

router.get("/range", async (req, res) => {
  const { from, to } = req.query;
  const validated = validateRangeQuery(from, to);

  if (validated.error) {
    return res.status(400).json({ error: validated.error });
  }

  try {
    const latest = await getLatestPrices();
    const filtered = latest.prices.filter((item) => {
      const start = new Date(item.start);
      return start >= validated.from && start <= validated.to;
    });

    return res.json({
      ...latest,
      from: validated.from.toISOString(),
      to: validated.to.toISOString(),
      prices: filtered
    });
  } catch (error) {
    return res.status(502).json({
      error: "Failed to fetch Nord Pool prices",
      details: error.message
    });
  }
});

module.exports = router;
