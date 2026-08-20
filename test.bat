@echo off
echo Running full-stack tests...

echo --- Backend Tests ---
cd backend
call npx vitest run
cd ..

echo --- Frontend Tests ---
cd frontend
call npx vitest run
cd ..
