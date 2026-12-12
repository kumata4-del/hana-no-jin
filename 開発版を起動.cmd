@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 24 to start the development server.
  pause
  exit /b 1
)
node -e "fetch('http://127.0.0.1:5173/').then(r=>r.text()).then(t=>process.exit(t.includes('HANA NO JIN')?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" http://127.0.0.1:5173/
  exit /b 0
)
if not exist node_modules\.bin\vite.cmd (
  call npm ci
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
call npm run dev -- --open --port 5173 --strictPort
if errorlevel 1 pause
