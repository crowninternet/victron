import { Router } from "express";
import { vrm } from "./vrmClient.js";
import { config } from "./config.js";

const r = Router();

r.get("/health", (_, res) =>
  res.json({ ok: true, time: new Date().toISOString() })
);

r.get("/sites", async (req, res, next) => {
  try {
    if (config.userId) {
      const { data } = await vrm.sites(config.userId);
      return res.json({ data, fetchedAt: new Date().toISOString() });
    }
    if (config.siteId) {
      return res.json({
        data: [
          {
            idSite: Number(config.siteId),
            name: "Property",
            identifier: "manual",
          },
        ],
        fetchedAt: new Date().toISOString(),
      });
    }
    res.status(400).json({
      error: "Set VRM_USER_ID or VRM_SITE_ID in .env",
    });
  } catch (e) {
    next(e);
  }
});

r.get("/site/:siteId/overview", async (req, res, next) => {
  try {
    const { data, cached } = await vrm.overview(req.params.siteId);
    res.json({ data, cached, fetchedAt: new Date().toISOString() });
  } catch (e) {
    next(e);
  }
});

r.get("/site/:siteId/stats", async (req, res, next) => {
  try {
    const q = { ...req.query };
    if (q.type === "live") q.type = "live_feed";
    const { data, cached } = await vrm.stats(req.params.siteId, q);
    res.json({ data, cached, fetchedAt: new Date().toISOString() });
  } catch (e) {
    next(e);
  }
});

r.get("/site/:siteId/historical", async (req, res, next) => {
  try {
    const { start, end, interval = "hourly" } = req.query;
    const q = { 
      start: start || Math.floor(Date.now() / 1000) - (30 * 24 * 60 * 60), // 30 days ago
      end: end || Math.floor(Date.now() / 1000),
      interval 
    };
    const { data, cached } = await vrm.stats(req.params.siteId, q);
    res.json({ data, cached, fetchedAt: new Date().toISOString() });
  } catch (e) {
    next(e);
  }
});

r.get("/sites/manage", async (req, res, next) => {
  try {
    // Return current site configuration
    res.json({ 
      sites: config.siteId ? [{ id: config.siteId, name: "Property" }] : [],
      fetchedAt: new Date().toISOString() 
    });
  } catch (e) {
    next(e);
  }
});

r.get("/site/:siteId/alarms", async (req, res, next) => {
  try {
    const { data, cached } = await vrm.alarms(req.params.siteId);
    res.json({ data, cached, fetchedAt: new Date().toISOString() });
  } catch (e) {
    next(e);
  }
});

export default r;
