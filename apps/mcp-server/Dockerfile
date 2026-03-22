FROM node:20-alpine AS base
RUN npm install -g pnpm@9
WORKDIR /app

# Install dependencies
FROM base AS deps
COPY package.json pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/db/package.json ./packages/db/
COPY apps/mcp-server/package.json ./apps/mcp-server/
RUN pnpm install --frozen-lockfile

# Build
FROM deps AS build
COPY packages/shared ./packages/shared
COPY packages/db ./packages/db
COPY apps/mcp-server ./apps/mcp-server
RUN pnpm --filter @sentinel/shared build
RUN pnpm --filter @sentinel/db build
RUN pnpm --filter @sentinel/mcp-server build

# Production image
FROM node:20-alpine AS runner
RUN npm install -g pnpm@9
WORKDIR /app
COPY --from=build /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/packages/shared/package.json ./packages/shared/
COPY --from=build /app/packages/db/dist ./packages/db/dist
COPY --from=build /app/packages/db/package.json ./packages/db/
COPY --from=build /app/apps/mcp-server/dist ./apps/mcp-server/dist
COPY --from=build /app/apps/mcp-server/package.json ./apps/mcp-server/
RUN pnpm install --prod --frozen-lockfile
EXPOSE 3002
CMD ["node", "apps/mcp-server/dist/index.js"]
