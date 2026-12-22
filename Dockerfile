# The dailyDSA server image: API + judge worker + the built web app (served by the same process).
# go-judge is its own image (judge/Dockerfile). Built and pushed to GHCR by .github/workflows/deploy.yml.
#
# Runs TypeScript through tsx, as `pnpm server` does in development, so the image has the dev
# dependencies too. Migrations run on boot (apps/server/src/main.ts).
FROM node:24-slim
RUN npm install -g pnpm@12.6.0
WORKDIR /app

# Dependencies first, so a code-only change reuses this layer.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/cli/package.json packages/cli/
COPY packages/db/package.json packages/db/
COPY packages/judge/package.json packages/judge/
COPY packages/llm/package.json packages/llm/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm web:build

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DATA_DIR=/data
# DATA_DIR holds the imported test files: a volume, not part of the image.
VOLUME /data
EXPOSE 3000
CMD ["node_modules/.bin/tsx", "apps/server/src/main.ts"]
