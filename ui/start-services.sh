#!/bin/sh

# Start the backend server
echo "Starting backend server..."
cd /app/backend
yarn start &
BACKEND_PID=$!

# Start the React frontend
echo "Starting frontend server..."
cd /app/react-app
yarn start &
FRONTEND_PID=$!

# Trap SIGTERM and kill all child processes
trap 'kill $BACKEND_PID $FRONTEND_PID; exit 0' TERM INT

# Wait for any process to exit
wait -n

# Exit with status of process that exited first
exit $?