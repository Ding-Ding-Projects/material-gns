@echo off
cd /d "%~dp0gns3\gns3-material-ui"
call npm ci --no-audit --no-fund || exit /b 1
call npm run build
