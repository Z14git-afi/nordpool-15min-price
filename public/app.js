const refreshBtn = document.getElementById("refreshBtn");
const pricesBody = document.getElementById("pricesBody");
const metaEl = document.getElementById("meta");
const errorEl = document.getElementById("error");
const canvas = document.getElementById("chart");
const ctx = canvas.getContext("2d");

function drawChart(prices) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!prices.length) {
    return;
  }

  const values = prices.map((p) => p.price);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  ctx.strokeStyle = "#0b7285";
  ctx.lineWidth = 2;
  ctx.beginPath();

  prices.forEach((item, index) => {
    const x = (index / (prices.length - 1 || 1)) * (canvas.width - 20) + 10;
    const normalizedY = (item.price - min) / range;
    const y = canvas.height - normalizedY * (canvas.height - 20) - 10;

    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });

  ctx.stroke();
}

function renderTable(prices) {
  pricesBody.innerHTML = prices.map((item) => `
    <tr>
      <td>${new Date(item.start).toLocaleString("lt-LT")}</td>
      <td>${new Date(item.end).toLocaleString("lt-LT")}</td>
      <td>${item.price.toFixed(2)}</td>
    </tr>
  `).join("");
}

async function loadPrices() {
  errorEl.textContent = "";
  try {
    const res = await fetch("/api/prices/latest");
    if (!res.ok) {
      throw new Error(`API klaida: ${res.status}`);
    }

    const data = await res.json();
    metaEl.textContent = `Data: ${data.date} | atnaujinta: ${new Date(data.fetchedAt).toLocaleString("lt-LT")} | fallback: ${data.fallback ? "taip" : "ne"}`;
    renderTable(data.prices);
    drawChart(data.prices);
  } catch (error) {
    errorEl.textContent = `Nepavyko užkrauti kainų: ${error.message}`;
  }
}

refreshBtn.addEventListener("click", loadPrices);
loadPrices();
