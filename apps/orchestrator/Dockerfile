FROM node:20-alpine AS base
RUN npm install -g pnpm@9
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/db/package.json ./packages/db/
COPY apps/orchestrator/package.json ./apps/orchestrator/
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY packages/shared ./packages/shared
COPY packages/db ./packages/db
COPY apps/orchestrator ./apps/orchestrator
RUN pnpm --filter @sentinel/shared build
RUN pnpm --filter @sentinel/db build
RUN pnpm --filter @sentinel/orchestrator build

FROM node:20-alpine AS runner
RUN npm install -g pnpm@9
WORKDIR /app
COPY --from=build /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/packages/shared/package.json ./packages/shared/
COPY --from=build /app/packages/db/dist ./packages/db/dist
COPY --from=build /app/packages/db/package.json ./packages/db/
COPY --from=build /app/apps/orchestrator/dist ./apps/orchestrator/dist
COPY --from=build /app/apps/orchestrator/src/alerting/templates ./apps/orchestrator/dist/alerting/templates
COPY --from=build /app/apps/orchestrator/package.json ./apps/orchestrator/
RUN pnpm install --prod --frozen-lockfile
EXPOSE 3001
CMD ["node", "apps/orchestrator/dist/index.js"]
