# One image recipe for every Node service; SERVICE picks which one runs.
FROM node:26-alpine AS install
WORKDIR /app
RUN npm install --global pnpm@12.5.1
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/contracts/package.json packages/contracts/
COPY packages/service-kit/package.json packages/service-kit/
COPY services/ /tmp/services/
ARG SERVICE
RUN mkdir -p services/$SERVICE && cp /tmp/services/$SERVICE/package.json services/$SERVICE/ \
  && pnpm install --frozen-lockfile --prod --filter "@twiggy/$SERVICE..."

FROM node:26-alpine
ARG SERVICE
ENV NODE_ENV=production
WORKDIR /app
COPY --from=install /app ./
COPY packages/contracts/src packages/contracts/src
COPY packages/service-kit/src packages/service-kit/src
COPY services/$SERVICE services/$SERVICE
WORKDIR /app/services/$SERVICE
USER node
CMD ["node", "src/main.ts"]
