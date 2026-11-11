# syntax=docker/dockerfile:1
# Build for VPS (linux/amd64): docker buildx build --platform linux/amd64 -t ghcr.io/OWNER/nova:latest .
FROM node:22-bookworm-slim AS deps
RUN apt-get update -qq \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
# Schema is not copied yet — skip postinstall (prisma generate) until builder.
RUN npm ci --ignore-scripts

FROM node:22-bookworm-slim AS builder
RUN apt-get update -qq \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# next build must not connect to Postgres/Redis (layouts are force-dynamic).
ENV DATABASE_URL=
ENV REDIS_URL=
RUN npx prisma generate && npm run build

FROM node:22-bookworm-slim AS runner
RUN apt-get update -qq \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs --create-home --home-dir /app --shell /usr/sbin/nologin app \
  && mkdir -p /app/storage \
  && chown -R app:nodejs /app

COPY --from=builder --chown=app:nodejs /app/package.json ./package.json
COPY --from=builder --chown=app:nodejs /app/package-lock.json ./package-lock.json
COPY --from=builder --chown=app:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=app:nodejs /app/.next/standalone ./
COPY --from=builder --chown=app:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=app:nodejs /app/public ./public
COPY --from=builder --chown=app:nodejs /app/prisma ./prisma
COPY --from=builder --chown=app:nodejs /app/src ./src
COPY --from=builder --chown=app:nodejs /app/scripts/docker-entrypoint-web.sh ./scripts/docker-entrypoint-web.sh
RUN chmod +x ./scripts/docker-entrypoint-web.sh

USER app
EXPOSE 3000
CMD ["node", "server.js"]
