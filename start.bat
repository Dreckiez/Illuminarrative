@echo off
echo Starting Illuminarrative Book Illustration Studio...

start cmd /k "cd backend && npm run dev"
start cmd /k "cd frontend && npm run dev"

echo Both servers are starting in separate windows. Close those windows to stop them.
