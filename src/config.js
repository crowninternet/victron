import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4444),
  token: process.env.VRM_TOKEN || "",
  userId: process.env.VRM_USER_ID,
  siteId: process.env.VRM_SITE_ID,
  cacheTtl: Number(process.env.CACHE_TTL_SECONDS || 30),
};

