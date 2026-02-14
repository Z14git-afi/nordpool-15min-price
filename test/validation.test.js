const test = require("node:test");
const assert = require("node:assert/strict");
const { validateRangeQuery } = require("../src/utils/validation");

test("validateRangeQuery returns parsed dates", () => {
  const result = validateRangeQuery("2026-01-01T00:00:00.000Z", "2026-01-01T01:00:00.000Z");
  assert.ok(result.from instanceof Date);
  assert.ok(result.to instanceof Date);
  assert.equal(result.error, undefined);
});

test("validateRangeQuery fails on invalid range", () => {
  const result = validateRangeQuery("2026-01-02T00:00:00.000Z", "2026-01-01T01:00:00.000Z");
  assert.equal(result.error, "Query parameter 'from' must be earlier than or equal to 'to'");
});
