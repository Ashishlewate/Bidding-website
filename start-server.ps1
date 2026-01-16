# Starts the Mr.Bid server detached and opens Edge to Home
$port = 5000
$serverPath = "bidding-platform/backend/server.js"

# Start Node detached if port not listening
$tcp = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
if (-not $tcp) {
    Start-Process node -ArgumentList $serverPath | Out-Null
    Start-Sleep -Seconds 2
}

# Open Microsoft Edge to Home
Start-Process msedge "http://localhost:$port/home"
