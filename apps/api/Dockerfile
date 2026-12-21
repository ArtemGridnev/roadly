FROM node:22-slim AS build
RUN corepack enable
WORKDIR /repo
ENV PRISMA_CLI_BINARY_TARGETS=linux-arm64-openssl-3.0.x
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter=@roadly/api exec prisma generate
RUN pnpm turbo build --filter=@roadly/api...
RUN pnpm deploy --filter=api --prod --legacy /out
WORKDIR /out
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate

FROM public.ecr.aws/lambda/nodejs:22
COPY --from=build /out/ ${LAMBDA_TASK_ROOT}/
ADD https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem ${LAMBDA_TASK_ROOT}/rds-ca.pem
RUN chmod 644 ${LAMBDA_TASK_ROOT}/rds-ca.pem
CMD ["dist/lambda.handler"]