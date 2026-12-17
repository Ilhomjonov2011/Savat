# Build kontekst: loyiha ildizi.  docker build -f apps/api/Dockerfile .
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm install -w apps/api --no-audit --no-fund
COPY apps/api apps/api
RUN npm run build -w apps/api

FROM node:22-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm install -w apps/api --omit=dev --no-audit --no-fund
COPY --from=build /app/apps/api/dist apps/api/dist
COPY apps/api/drizzle apps/api/drizzle
WORKDIR /app/apps/api
RUN mkdir -p uploads && chown -R node:node uploads
USER node
EXPOSE 4000
# Avval baza migratsiyalari (xavfsiz: faqat yangilarini bajaradi), keyin server
CMD ["sh", "-c", "node dist/db/migrate.js && node dist/main.js"]
