# ── Stage 1: install deps & run tests ────────────────────────────────────────
FROM node:20-alpine AS builder

# build tools needed for better-sqlite3 native bindings
RUN apk add --no-cache python3 make g++

WORKDIR /app

# install pnpm
RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml ./

# allow better-sqlite3 to build its native module
RUN pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY src/ ./src/
COPY tests/ ./tests/

# Unit tests run at build time — image will NOT be created if tests fail
RUN pnpm test

# Compile TypeScript
RUN pnpm build

# Prune dev deps
RUN pnpm prune --prod

# ── Stage 2: minimal runtime image ────────────────────────────────────────────
FROM node:20-alpine AS runtime

# better-sqlite3 links against libstdc++ at runtime
RUN apk add --no-cache libstdc++

WORKDIR /app

# Create data dir for SQLite volume mount
RUN mkdir -p /data && chown node:node /data

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

USER node

EXPOSE 3000

# /data is the mount point for persistent SQLite storage
VOLUME ["/data"]

# DB mode:
#   SQLite (default): DB_PATH=/data/library.db (default)
#   PostgreSQL:       set DATABASE_URL=postgres://user:pass@host:5432/dbname
ENV DB_PATH=/data/library.db \
    PORT=3000 \
    NODE_ENV=production

CMD ["node", "dist/index.js"]
