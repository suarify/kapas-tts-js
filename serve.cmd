@echo off
setlocal
cd /d "%~dp0"
echo.
echo Starting the Kapas local server...
echo.

set "PY="
where python >nul 2>nul && set "PY=python"
if not defined PY where py >nul 2>nul && set "PY=py -3"

if not defined PY (
  echo Python was not found on PATH.
  echo Install it from https://www.python.org/downloads/ and tick "Add python.exe to PATH".
  echo.
  pause
  exit /b 1
)

%PY% serve.py
if errorlevel 1 (
  echo.
  echo The server stopped with an error. The message above explains why.
  pause
)
