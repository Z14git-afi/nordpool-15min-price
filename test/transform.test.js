const test = require("node:test");
const assert = require("node:assert/strict");
const {
  normalizeNordPoolPayload,
  normalizeNordPoolHtmlPayload,
  createFallbackDataset
} = require("../src/utils/transform");

test("normalizeNordPoolPayload parses known JSON shape", () => {
  const sample = {
    multiAreaEntries: [
      {
        deliveryStart: "2026-01-01T00:00:00Z",
        deliveryEnd: "2026-01-01T00:15:00Z",
        entryPerArea: {
          LT: "95.21"
        }
      }
    ]
  };

  const result = normalizeNordPoolPayload(sample, "LT");
  assert.equal(result.length, 1);
  assert.equal(result[0].price, 95.21);
});

test("normalizeNordPoolHtmlPayload parses __NEXT_DATA__ script content", () => {
  const html = `
  <html>
    <body>
      <script id="__NEXT_DATA__" type="application/json">{
        "props": {
          "pageProps": {
            "rows": [
              {
                "start": "2026-01-01T00:00:00Z",
                "end": "2026-01-01T00:15:00Z",
                "areaPrices": { "LT": "101.55" }
              }
            ]
          }
        }
      }</script>
    </body>
  </html>`;

  const result = normalizeNordPoolHtmlPayload(html, "LT");
  assert.equal(result.length, 1);
  assert.equal(result[0].price, 101.55);
});

test("createFallbackDataset returns 96 15-minute entries", () => {
  const result = createFallbackDataset();
  assert.equal(result.length, 96);
  assert.ok(Number.isFinite(result[0].price));
});
