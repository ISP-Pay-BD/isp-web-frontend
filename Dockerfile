# syntax=docker/dockerfile:1
# ISP Pay BD web frontend (Next.js server).
# NEXT_PUBLIC_* values are inlined at build time, so pass them as build args:
#   docker build --build-arg NEXT_PUBLIC_API_URL=https://api.example.com \
#     --build-arg NEXT_PUBLIC_APP_URL=https://app.example.com -t isp-web .
#   docker run -p 3000:3000 isp-web
FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM deps AS builder
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_SITE_URL
# Tenant custom domains: e.g. isppaybd.com (same value as the backend TENANT_BASE_DOMAIN).
ARG NEXT_PUBLIC_TENANT_BASE_DOMAIN
ARG NEXT_PUBLIC_APP_NAME="ISP Pay BD"
ARG NEXT_PUBLIC_APP_ENV=production
ARG NEXT_PUBLIC_ERROR_REPORT_URL
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN pnpm build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
RUN corepack enable && groupadd --system app && useradd --system --gid app --home /app app
COPY --from=builder --chown=app:app /app/package.json ./package.json
COPY --from=builder --chown=app:app /app/node_modules ./node_modules
COPY --from=builder --chown=app:app /app/.next ./.next
COPY --from=builder --chown=app:app /app/public ./public
COPY --from=builder --chown=app:app /app/next.config.ts ./next.config.ts
USER app
EXPOSE 3000
CMD ["node_modules/.bin/next", "start", "-p", "3000"]
