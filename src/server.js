import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import routes from "./routes.js";
import { config } from "./config.js";

const app = express();
app.use(cors({ origin: [/^http:\/\/localhost(:\d+)?$/] }));
app.use(express.json());
app.use(rateLimit({ windowMs: 60_000, max: 60 }));
app.use("/api", routes);
app.use(express.static("public"));

app.use((err, req, res, next) => {
  const status = err?.response?.status || 500;
  const detail = err?.response?.data || { message: err.message };
  res.status(status).json({ error: "Upstream VRM error", status, detail });
});

app.listen(config.port, () => {
  console.log(`Victron VRM app on http://localhost:${config.port}`);
  if (!config.token) console.warn("Missing VRM_TOKEN in .env");
});

