# Nord Pool LT 15 min API (Node.js)

Node.js + Express projektas, kuris pateikia JSON API su Lietuvos (LT) 15 min. elektros kainomis ir paprastą frontend atvaizdavimą.

## Funkcionalumas
- `GET /api/health` – serviso būsena.
- `GET /api/prices/latest` – naujausios LT 15 min kainos.
- `GET /api/prices/range?from=...&to=...` – kainų filtravimas pagal intervalą.
- `GET /` – frontend puslapis su lentele, mini grafiku ir atnaujinimo mygtuku.

## Paleidimas
```bash
npm install
cp .env.example .env
npm run dev
```

Serveris: `http://localhost:3000`

## Konfigūracija (`.env`)
- `PORT` – serverio portas.
- `CACHE_TTL_SECONDS` – cache TTL sekundėmis.
- `NORDPOOL_API_URL` – Nord Pool scraping URL (pagal nutylėjimą: `https://data.nordpoolgroup.com/auction/day-ahead/prices?deliveryDate=latest&currency=EUR&aggregation=DailyAggregate&deliveryAreas=LT`).
- `NORDPOOL_AREA` – regionas (`LT`).
- `NORDPOOL_CURRENCY` – valiuta (`EUR`).
- `NORDPOOL_FAKE_FALLBACK` – `true/false`; jei `true`, scrape klaidų atveju sugeneruojamas fallback rinkinys.

## API pavyzdžiai
### `GET /api/health`
```json
{
  "status": "ok",
  "service": "nordpool-lt-15min-api",
  "timestamp": "2026-01-01T10:00:00.000Z"
}
```

### `GET /api/prices/latest`
```json
{
  "area": "LT",
  "currency": "EUR",
  "unit": "EUR/MWh",
  "date": "2026-01-01",
  "source": "Nord Pool",
  "fetchedAt": "2026-01-01T10:00:00.000Z",
  "interval": "15m",
  "fallback": false,
  "prices": [
    {
      "start": "2026-01-01T00:00:00.000Z",
      "end": "2026-01-01T00:15:00.000Z",
      "price": 95.21
    }
  ]
}
```

## Pastaba dėl Nord Pool pokyčių
Jei Nord Pool keičia puslapio struktūrą/įterptą JSON, koreguok:
- `src/services/nordpoolService.js` (`NORDPOOL_API_URL` ir `fetchFromNordPool`)
- `src/utils/transform.js` (`normalizeNordPoolHtmlPayload` ir `normalizeNordPoolRows`)

## Testai ir lint
```bash
npm test
npm run lint
```
