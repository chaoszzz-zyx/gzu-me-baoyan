@echo off
chcp 65001 >nul
setlocal DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
where node >nul 2>nul
if errorlevel 1 (
  echo 请先安装 Node.js 24 或更高版本，再重新双击。
  pause
  exit /b 1
)
node -e "require.resolve('read-excel-file/node'); require.resolve('csv-parse/sync')" 2>nul
if errorlevel 1 (
  echo 请在项目目录运行 npm ci 安装依赖。
  pause
  exit /b 1
)
set "WPS_BATCH_PREVIEW=1"
node scripts/import-wps.mjs --dry-run
if errorlevel 1 (
  pause
  exit /b
)
set "WPS_BATCH_PREVIEW="
set "answer="
set /p "answer=输入 Y 并回车确认导入并推送上线（其他键取消）："
setlocal EnableDelayedExpansion
if /i not "!answer!"=="Y" (
  echo 已取消，未写入或推送。
  pause
  exit /b
)
endlocal
node scripts/import-wps.mjs --push
pause
