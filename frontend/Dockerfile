# Fase 1: de React-app bouwen met Node (npm run build maakt de map dist)
FROM node:22-alpine AS build
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Fase 2: Nginx biedt de gebouwde bestanden aan en stuurt /api door naar de API
FROM nginxinc/nginx-unprivileged:stable-alpine AS final
COPY --from=build /app/dist /usr/share/nginx/html
COPY frontend/nginx/default.conf.template /etc/nginx/templates/default.conf.template
# Waar de API te vinden is (in Compose: de service api)
ENV API_ORIGIN=http://api:8080
EXPOSE 8080
