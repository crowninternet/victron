# Multi-stage build (keeps final image small)
FROM node:lts-alpine AS base
WORKDIR /app
ENV NODE_ENV=production

# Install dependencies
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev || npm install --omit=dev

# Copy app source
COPY src ./src
COPY public ./public

# Default port
ENV PORT=4444
EXPOSE 4444

# Run as non-root user for security
USER node

# Healthcheck: check /api/health
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4444/api/health || exit 1

CMD ["node", "src/server.js"]

