@echo off
echo Avvio server frontend su http://localhost:8000
echo Premi Ctrl+C per fermare il server
echo.

cd frontend
python -m http.server 8000
pause
