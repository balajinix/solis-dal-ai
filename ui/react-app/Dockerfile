FROM --platform=$BUILDPLATFORM node:22.9-alpine AS builder

WORKDIR /app
ENV NODE_OPTIONS=--openssl-legacy-provider
ENV PYTHONUNBUFFERED=1

RUN apk add --no-cache python3 py3-pip py3-setuptools make build-base

COPY react-app/package.json ./package.json
COPY react-app/public ./public
COPY react-app/src ./src
COPY ./.env ./.env
COPY react-app/docker-entrypoint.sh .
RUN chmod +x /app/docker-entrypoint.sh
RUN yarn cache clean
RUN yarn config set cache-folder /root/.yarn-cache
RUN yarn install --network-concurrency 1 --network-timeout 100000 --frozen-lockfile
RUN yarn run build
RUN yarn global add serve

# ENV NODE_OPTIONS="--require ./node_modules/@instana/collector/src/immediate --max-http-header-size 16384"

EXPOSE 3000
HEALTHCHECK CMD curl --fail http://localhost:3000 || exit 1

# For prodcution use this ...
# ENTRYPOINT ["serve", "-s", "build"]

# For debugging...
# ENTRYPOINT ["tail", "-f", "/dev/null"]

ENTRYPOINT ["./docker-entrypoint.sh"]

# docker build . -f Dockerfile --platform linux/amd64  -t solis-ui-frontend:latest
