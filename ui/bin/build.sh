#!/bin/bash

if [[ $(uname -m) != "x86_64" ]] && [[ $(uname -m) != "amd64" ]]; then
 echo "Error: This script must be run on an x86_64 or amd64 platform; use Fyre."
 exit 1
fi

set -x

cp ./.env-prod .env
cp .env ./react-app/.env
cp .env ./backend/.env

docker build . --no-cache -f react-app/Dockerfile -t solis-ui-frontend:latest
docker build . --no-cache -f backend/Dockerfile -t solis-ui-backend:latest

# These commands assume Mac M1/M2 developement (arm64 platform) via BuildKit and build for multiple platforms
# export BUILDPLATFORM=linux/amd64
# docker buildx build . --no-cache -f react-app/Dockerfile --platform $BUILDPLATFORM -t us.icr.io/solis-ui/solis-ui-frontend --push
# docker buildx build . --no-cache -f backend/Dockerfile --platform $BUILDPLATFORM -t us.icr.io/solis-ui/solis-ui-backend --push

docker images

