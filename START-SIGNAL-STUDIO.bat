@echo off
setlocal
cd /d "%~dp0"
echo.
echo ============================================================
echo   SIGNAL STUDIO 6.2 - Billing Edition
echo ============================================================
echo.
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js tapilmadi. Node.js 22.13 ve ya daha yeni versiyani qurasdir - tovsiye: 24 LTS: https://nodejs.org/
  pause
  exit /b 1
)
node -e "const [a,b]=process.versions.node.split('.').map(Number); if(a<22||(a===22&&b<13)) process.exit(1)" >nul 2>&1
if errorlevel 1 (
  echo Node.js 22.13 ve ya daha yeni versiya teleb olunur - node:sqlite ucun. Tovsiye: Node.js 24 LTS.
  node --version
  pause
  exit /b 1
)
node scripts/setup-env.mjs
if errorlevel 1 exit /b 1
set "OLD_PID="
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":3000 .*LISTENING"') do if not defined OLD_PID set "OLD_PID=%%P"
if defined OLD_PID (
  echo XETA: 3000 portu artiq istifadededir (PID %OLD_PID%).
  echo Bu, kohne Signal Studio serverinin hele aciq qalmasi ola biler.
  echo Kohne CMD penceresine kecib Ctrl+C basin, sonra bu fayli yeniden acin.
  echo Bashqa proqramin prosesini avtomatik baglamadim.
  pause
  exit /b 2
)
if not exist "node_modules\ffmpeg-static\package.json" (
  echo FFmpeg paketi qurasdirilir...
  call npm ci
  if errorlevel 1 (
    echo Paketler qurasdirilmadi. Interneti yoxla ve npm install emrini yeniden ise sal.
    pause
    exit /b 1
  )
)
if not exist "node_modules\nodemailer\package.json" (
  echo Kohne hesablarin berpa funksiyasi ucun Nodemailer paketi qurasdirilir...
  call npm ci
  if errorlevel 1 (
    echo Email paketi qurasdirilmadi. Interneti yoxla ve npm install emrini yeniden ise sal.
    pause
    exit /b 1
  )
)
echo Server bu qovluqdaki .env faylini oxuyacaq.
echo Video ucun FFmpeg ve e-poct gonderisi ucun Nodemailer paketleri yoxlanildi.
echo Server penceresini baglamayin.
echo.
start "" /b cmd /c "timeout /t 2 /nobreak >nul ^& start http://localhost:3000"
npm start
pause
