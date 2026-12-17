@echo off
cd /d "%~dp0"
if not exist dist\index.html (
  call npm install
  if errorlevel 1 exit /b 1
  call npm run build
  if errorlevel 1 exit /b 1
)
echo Abra http://localhost:4173 no navegador.
echo Deixe esta janela aberta enquanto usa o aplicativo.
node server.mjs
pause
