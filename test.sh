#!/bin/bash
echo "Running full-stack tests..."

cd backend
echo "--- Backend Tests ---"
npx vitest run
cd ..

cd frontend
echo "--- Frontend Tests ---"
npx vitest run
cd ..
