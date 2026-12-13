FROM node:22-slim AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter @roadly/demo-host...
ARG NEXT_PUBLIC_ROADLY_WIDGET_URL
ARG NEXT_PUBLIC_ROADLY_WIDGET_KEY
RUN pnpm --filter @roadly/demo-host build

FROM node:22-slim
COPY --from=public.ecr.aws/awsguru/aws-lambda-adapter:0.9.1 /lambda-adapter /opt/extensions/lambda-adapter
WORKDIR /app
COPY --from=build /repo/apps/demo-host/.next/standalone ./
COPY --from=build /repo/apps/demo-host/.next/static ./apps/demo-host/.next/static
ENV NODE_ENV=production PORT=8080 HOSTNAME=0.0.0.0
CMD ["node", "apps/demo-host/server.js"]
