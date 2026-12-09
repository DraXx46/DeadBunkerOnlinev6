@echo off
setlocal
title Dead Bunker - Conector da Live
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao foi encontrado.
  echo Instale o Node.js 20 ou superior em https://nodejs.org/ ^(botao LTS^) e abra este arquivo de novo.
  pause
  exit /b 1
)

if not exist "node_modules\tiktok-live-connector\package.json" (
  echo Instalando o conector da live ^(so na primeira vez^)...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo Nao foi possivel instalar. Confira sua conexao com a internet.
    pause
    exit /b 1
  )
)

start "" http://127.0.0.1:21213
node conector.js
pause
