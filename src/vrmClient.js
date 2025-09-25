import axios from "axios";
import NodeCache from "node-cache";
import { config } from "./config.js";

const BASE = "https://vrmapi.victronenergy.com/v2";
const cache = new NodeCache({ stdTTL: config.cacheTtl });

async function doReq(path, params = {}, useAltAuth = false) {
  const url = new URL(BASE + path);
  Object.entries(params).forEach(([k, v]) =>
    url.searchParams.set(k, String(v))
  );
  const cacheKey = url.toString() + (useAltAuth ? "#alt" : "");
  const cached = cache.get(cacheKey);
  if (cached) return { data: cached, cached: true };

  const headers = {
    "X-Authorization": `${useAltAuth ? "Token" : "Bearer"} ${config.token}`,
  };

  try {
    const res = await axios.get(url.toString(), { headers, timeout: 10000 });
    cache.set(cacheKey, res.data);
    return { data: res.data, cached: false };
  } catch (err) {
    if (!useAltAuth && err?.response?.status === 401) {
      return doReq(path, params, true); // retry with Token
    }
    throw err;
  }
}

export const vrm = {
  sites: (userId) =>
    doReq(`/users/${userId}/installations`, { extended: 1 }),
  overview: (siteId) =>
    doReq(`/installations/${siteId}/system-overview`),
  stats: (siteId, q) =>
    doReq(`/installations/${siteId}/stats`, q),
  alarms: (siteId) =>
    doReq(`/installations/${siteId}/alarms`),
};

