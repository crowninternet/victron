# Victron VRM App

Node.js + Express app that reads data from Victron Energy's VRM API, with a simple browser UI. Defaults to http://localhost:4444.

## Quick Start (Local)
1) Copy `.env.example` → `.env` and set:
   - `VRM_TOKEN` = your VRM Personal Access Token (VRM Portal → Preferences → Integrations → Access tokens)
   - optional: `VRM_USER_ID` for listing sites
   - optional: `VRM_SITE_ID` to query a known site directly
2) Install deps: `npm install`
3) Run: `npm run dev`
4) Open: http://localhost:4444

## Docker
### Build
```bash
docker build -t victron-vrm-app .
```

### Run
```bash
docker run -p 4444:4444 \
  -e VRM_TOKEN="your_token" \
  -e VRM_USER_ID="123456" \
  -e VRM_SITE_ID="12345" \
  victron-vrm-app
```

### Docker Compose
```bash
# Copy .env.example to .env and set your values
docker-compose up -d
```

## API Endpoints
- `GET /api/health` - Health check
- `GET /api/sites` - List sites (requires VRM_USER_ID)
- `GET /api/site/:siteId/overview` - System overview
- `GET /api/site/:siteId/stats?type=live` - Live statistics
- `GET /api/site/:siteId/alarms` - Active alarms

## Features
- Caching (30s TTL by default)
- Rate limiting (60 requests/minute)
- CORS enabled for localhost
- Error handling with upstream error details
- Docker support with health checks
- Non-root user in container for security

## Configuration
All settings via environment variables:
- `PORT` - Server port (default: 4444)
- `VRM_TOKEN` - VRM Personal Access Token (required)
- `VRM_USER_ID` - Your VRM user ID (optional)
- `VRM_SITE_ID` - Specific site ID to query (optional)
- `CACHE_TTL_SECONDS` - Cache TTL in seconds (default: 30)

