# Tara Bolo — one production image: website (/), web app (/app), legal pages and the API (/api).
# Build from the repository root:
#   docker build -f apps/api/Dockerfile -t tarabolo .
# Site-only links (optional): --build-arg SITE_URL=https://yourdomain --build-arg IOS_URL=https://testflight.apple.com/join/XXXX

FROM node:22 AS site
ARG SITE_URL=https://tarabolo.com
ARG IOS_URL=
ARG ANDROID_URL=
WORKDIR /src
COPY . .
RUN npm ci --ignore-scripts && SITE_URL=$SITE_URL IOS_URL=$IOS_URL ANDROID_URL=$ANDROID_URL npm run build:all -w @tarabolo/site

FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/engine/package.json packages/engine/
COPY packages/core/package.json packages/core/
COPY packages/geo-data/package.json packages/geo-data/
RUN npm ci --omit=dev --workspace @tarabolo/api --include-workspace-root=false --ignore-scripts \
 && npm i --no-save tsx@4.23.15

FROM node:22-slim
ENV NODE_ENV=production PORT=8787 DATA_FILE=/data/db.json I18N_DIR=/data/i18n SITE_DIR=/app/site
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY packages ./packages
COPY apps/api ./apps/api
COPY --from=site /src/apps/site/dist ./site
RUN useradd --uid 10001 --create-home tarabolo && mkdir -p /data && chown -R tarabolo /data
USER tarabolo
# /data is only used without DATABASE_URL (single-instance file mode); production uses Postgres.
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
WORKDIR /app/apps/api
CMD ["node", "--import", "tsx", "src/index.ts"]
