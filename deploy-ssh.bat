@echo off
cd /d "%~dp0gns3\gns3-material-ui"
node deploy-ssh.mjs %*
if errorlevel 1 pause
