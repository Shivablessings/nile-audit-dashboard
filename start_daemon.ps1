# Silent Startup Daemon - Only starts server in background if not already listening
$script = "D:\Development\projects\nile-audit-dashboard\backend\server.py"
$python = "python"

$conn = Get-NetTCPConnection -LocalPort 5196 -State Listen -ErrorAction SilentlyContinue
if (-not $conn) {
    Start-Process -FilePath $python -ArgumentList $script -WindowStyle Hidden -WorkingDirectory "D:\Development\projects\nile-audit-dashboard\backend"
}
