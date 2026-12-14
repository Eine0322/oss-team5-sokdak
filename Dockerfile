# 프론트엔드 빌드
FROM node:24-slim AS frontend-builder

WORKDIR /app/sokdak-fe

RUN npm install -g pnpm@10.11.0

COPY sokdak-fe/package.json sokdak-fe/pnpm-lock.yaml ./

RUN pnpm install --frozen-lockfile

COPY sokdak-fe/ ./

# 배포 환경에서도 데모 모드 활성화 (.env.local은 .dockerignore로 제외됨)
ARG VITE_DEMO_MODE=true
ENV VITE_DEMO_MODE=$VITE_DEMO_MODE

RUN pnpm run build


# 백엔드 의존성 설치
FROM node:24-slim AS backend-builder

WORKDIR /app/sokdak-be

RUN npm install -g pnpm@10.11.0

COPY sokdak-be/package.json sokdak-be/pnpm-lock.yaml ./

RUN pnpm install --prod --frozen-lockfile


# 최종 실행 환경
FROM node:24-slim

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_FILE_PATH=/app/sokdak-be/data/sokdak.json

COPY --from=frontend-builder /app/sokdak-fe/dist ./sokdak-fe/dist

COPY --from=backend-builder /app/sokdak-be/node_modules ./sokdak-be/node_modules

COPY sokdak-be/package.json ./sokdak-be/package.json
COPY sokdak-be/src ./sokdak-be/src

RUN mkdir -p /app/sokdak-be/data \
    && chown -R node:node /app/sokdak-be/data

USER node

EXPOSE 3000

CMD ["node", "sokdak-be/src/server.js"]