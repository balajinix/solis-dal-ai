#!/bin/sh
set -x


# Start the application and redirect output to log file
echo "Starting backend service..." 

exec yarn start dev
