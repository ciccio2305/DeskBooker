# Script PowerShell per avviare il server frontend
Write-Host "Avvio server frontend su http://localhost:8000" -ForegroundColor Green
Write-Host "Premi Ctrl+C per fermare il server" -ForegroundColor Yellow
Write-Host ""

cd frontend
python -m http.server 8000
