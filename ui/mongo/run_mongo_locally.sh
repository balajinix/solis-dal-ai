#!/bin/bash

source ../.mongo

# Check if the required environment variables exist
if [ -z "$MONGO_INITDB_ROOT_USERNAME" ] || [ -z "$MONGO_INITDB_ROOT_PASSWORD" ] || [ -z "$MONGO_DATA_PATH" ]; then
      echo "Error: Not all env variables are set, check .mongo file for these: MONGO_INITDB_ROOT_USERNAME, MONGO_INITDB_ROOT_PASSWORD, MONGO_DATA_PATH"
      exit 1
fi

sed -e "s|MONGO_INITDB_ROOT_USERNAME|${MONGO_INITDB_ROOT_USERNAME}|g" \
    -e "s|MONGO_INITDB_ROOT_PASSWORD|${MONGO_INITDB_ROOT_PASSWORD}|g" \
    init.template.js > init.js

docker run -d \
  -e MONGO_INITDB_ROOT_USERNAME=${MONGO_INITDB_ROOT_USERNAME} \
  -e MONGO_INITDB_ROOT_PASSWORD=${MONGO_INITDB_ROOT_PASSWORD} \
  -v ${MONGO_DATA_PATH}:/data/db \
  -v $(pwd)/init.js:/docker-entrypoint-initdb.d/init.js:ro \
  -p 27017:27017 \
  --name mongodb \
  mongo:latest
