#!/bin/bash
echo "Starting Illuminarrative Book Illustration Studio..."

# Start the backend in the background
cd backend
npm run dev &
BACKEND_PID=$!
cd ..

# Start the frontend in the foreground
cd frontend
npm run dev

# Cleanup when stopped
trap "kill $BACKEND_PID" EXIT
