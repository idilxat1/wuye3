@echo off
set SCRIPT_DIR=%~dp0
if exist "%SCRIPT_DIR%..\node\node.exe" (
    "%SCRIPT_DIR%..\node\node.exe" "%SCRIPT_DIR%index.cjs" %*
) else (
    node "%SCRIPT_DIR%index.cjs" %*
)
