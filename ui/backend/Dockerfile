FROM --platform=$BUILDPLATFORM node:22.9-alpine AS builder

ENV PYTHONUNBUFFERED=1

RUN apk add --no-cache python3 py3-pip py3-setuptools make build-base curl

WORKDIR /app
COPY backend/package.json ./package.json
COPY backend/src ./src 
COPY backend/docker-entrypoint.sh ./docker-entrypoint.sh
COPY ./.env .env
RUN yarn install
RUN yarn upgrade

EXPOSE 9002

# ENV NODE_OPTIONS="--require ./node_modules/@instana/collector/src/immediate --max-http-header-size 16384"

HEALTHCHECK CMD curl --fail http://localhost:9002 || exit 1

RUN chmod +x docker-entrypoint.sh
ENTRYPOINT ["./docker-entrypoint.sh"]


# docker build . -f Dockerfile --platform linux/amd64 -t solis-ui-backend:latest
