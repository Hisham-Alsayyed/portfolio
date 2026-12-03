@echo off
chcp 65001 >nul
cd /d "%~dp0"
git add -A
git commit -m "Update content" || echo (nothing new to commit)
git push
echo.
echo Done. The live site updates in about a minute.
pause
