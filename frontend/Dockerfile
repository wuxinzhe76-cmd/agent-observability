# Agent-Insight Dashboard（React 静态站点，挂在 /agent/ 路径）
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm install --registry=https://registry.npmmirror.com --no-audit --no-fund

COPY . .
ARG VITE_BASE_PATH=/agent/
ENV VITE_BASE_PATH=${VITE_BASE_PATH}
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html/agent
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
