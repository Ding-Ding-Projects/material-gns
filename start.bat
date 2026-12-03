@echo off
call "%~dp0build.bat" || exit /b 1
cd /d "%~dp0gns3\gns3-material-ui"
call npm start
