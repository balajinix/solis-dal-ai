#!/bin/bash

# Check if ports are already in use
check_port() {
  local port=$1
  if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null ; then
    return 0  # Port is in use
  else
    return 1  # Port is available
  fi
}

# Stop and remove any existing containers with the same names
echo "Stopping existing containers if they exist..."
docker stop solis-backend solis-frontend 2>/dev/null
docker rm solis-backend solis-frontend 2>/dev/null

# Build the images if needed
echo "Building Docker images..."
docker build . -f backend/Dockerfile --platform linux/amd64 -t solis-ui-backend:latest
docker build . -f react-app/Dockerfile --platform linux/amd64 -t solis-ui-frontend:latest

# Create a network if it doesn't exist
echo "Creating Docker network..."
docker network create solis-network 2>/dev/null || true

# Set default ports
BACKEND_PORT=9002
FRONTEND_PORT=3000

# Check if backend port is available
if check_port $BACKEND_PORT; then
  echo "WARNING: Port $BACKEND_PORT is already in use!"
  echo "Choose an option:"
  echo "1) Try an alternative port"
  echo "2) Force stop the process using port $BACKEND_PORT"
  echo "3) Skip starting the backend"
  read -p "Enter your choice (1-3): " choice
  
  case $choice in
    1)
      read -p "Enter an alternative port for the backend: " BACKEND_PORT
      ;;
    2)
      echo "Stopping process using port $BACKEND_PORT..."
      sudo lsof -ti:$BACKEND_PORT | xargs kill -9
      sleep 2
      ;;
    3)
      echo "Skipping backend startup"
      SKIP_BACKEND=true
      ;;
  esac
fi

# Check if frontend port is available
if check_port $FRONTEND_PORT; then
  echo "WARNING: Port $FRONTEND_PORT is already in use!"
  echo "Choose an option:"
  echo "1) Try an alternative port"
  echo "2) Force stop the process using port $FRONTEND_PORT"
  echo "3) Skip starting the frontend"
  read -p "Enter your choice (1-3): " choice
  
  case $choice in
    1)
      read -p "Enter an alternative port for the frontend: " FRONTEND_PORT
      ;;
    2)
      echo "Stopping process using port $FRONTEND_PORT..."
      sudo lsof -ti:$FRONTEND_PORT | xargs kill -9
      sleep 2
      ;;
    3)
      echo "Skipping frontend startup"
      SKIP_FRONTEND=true
      ;;
  esac
fi

# Run the backend container
if [ "$SKIP_BACKEND" != "true" ]; then
  echo "Starting backend container on port $BACKEND_PORT..."
  docker run -d \
    --name solis-backend \
    --network solis-network \
    -p $BACKEND_PORT:9002 \
    --restart unless-stopped \
    solis-ui-backend:latest
  
  if [ $? -eq 0 ]; then
    echo "Backend started successfully!"
  else
    echo "Failed to start backend container."
  fi
fi

# Run the frontend container
if [ "$SKIP_FRONTEND" != "true" ]; then
  echo "Starting frontend container on port $FRONTEND_PORT..."
  docker run -d \
    --name solis-frontend \
    --network solis-network \
    -p $FRONTEND_PORT:3000 \
    --restart unless-stopped \
    solis-ui-frontend:latest
  
  if [ $? -eq 0 ]; then
    echo "Frontend started successfully!"
  else
    echo "Failed to start frontend container."
  fi
fi

echo "Containers started!"
[ "$SKIP_BACKEND" != "true" ] && echo "Backend accessible at: http://localhost:$BACKEND_PORT"
[ "$SKIP_FRONTEND" != "true" ] && echo "Frontend accessible at: http://localhost:$FRONTEND_PORT"
