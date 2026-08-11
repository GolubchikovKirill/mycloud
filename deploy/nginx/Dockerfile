# Многостадийная сборка: собираем фронтенд Node-образом, кладём результат в nginx —
# `docker compose up -d --build` разворачивает всё целиком, без ручной сборки на хосте.
FROM node:20-alpine AS frontend-build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM nginx:alpine
COPY --from=frontend-build /app/dist /var/www/frontend
