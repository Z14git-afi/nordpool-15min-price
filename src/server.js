require("dotenv").config();

const express = require("express");
const path = require("path");
const morgan = require("morgan");
const pricesRouter = require("./routes/prices");

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(express.json());
app.use(morgan("dev"));
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "nordpool-lt-15min-api",
    timestamp: new Date().toISOString()
  });
});

app.use("/api/prices", pricesRouter);

app.use((err, _req, res, _next) => {
  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
