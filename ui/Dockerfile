FROM node:22.9-alpine

# Set working directory
WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache make gcc g++ python3 git

# Copy package.json files and yarn.lock
COPY package.json yarn.lock ./
COPY backend/package.json ./backend/
COPY react-app/package.json ./react-app/

# Install dependencies with specific handling for native modules
RUN yarn install --ignore-optional

# Install bcrypt specifically in the backend directory
WORKDIR /app/backend
RUN yarn add bcrypt --build-from-source

# Copy application code
WORKDIR /app
COPY . .

# Build the React app
WORKDIR /app/react-app
RUN yarn add --dev @babel/plugin-proposal-private-property-in-object
RUN yarn build

# Set back to root directory
WORKDIR /app

# Create start script if not exists
RUN if [ ! -f /app/start-services.sh ]; then \
    echo '#!/bin/sh\n\
# Start the backend server\n\
echo "Starting backend server..."\n\
cd /app/backend\n\
yarn start &\n\
BACKEND_PID=$!\n\
\n\
# Start the React frontend\n\
echo "Starting frontend server..."\n\
cd /app/react-app\n\
yarn start &\n\
FRONTEND_PID=$!\n\
\n\
# Trap SIGTERM and kill all child processes\n\
trap "kill $BACKEND_PID $FRONTEND_PID; exit 0" TERM INT\n\
\n\
# Wait for any process to exit\n\
wait -n\n\
\n\
# Exit with status of process that exited first\n\
exit $?\n' > /app/start-services.sh; \
    fi

RUN chmod +x /app/start-services.sh

# Expose frontend port
EXPOSE 3000

# Run both services
CMD ["/app/start-services.sh"]
