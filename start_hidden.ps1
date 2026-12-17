# Nile Audit Dashboard Persistent Background Launcher & Browser Opener
$script = "D:\Development\projects\nile-audit-dashboard\backend\server.py"
$python = "python"

# 1. Check if already listening on port 5196
$conn = Get-NetTCPConnection -LocalPort 5196 -State Listen -ErrorAction SilentlyContinue
if (-not $conn) {
    Start-Process -FilePath $python -ArgumentList $script -WindowStyle Hidden -WorkingDirectory "D:\Development\projects\nile-audit-dashboard\backend"
    Start-Sleep -Seconds 2
}

# 2. Open default browser to localhost:5196
Start-Process "http://localhost:5196"
