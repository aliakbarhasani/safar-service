$ErrorActionPreference = 'Continue'
$clientRoot = Split-Path -Parent $PSScriptRoot
$logPath = Join-Path $clientRoot 'dev-server.log'

while ($true) {
  $command = "npm.cmd run dev -- --hostname 0.0.0.0 --port 3001 >> `"$logPath`" 2>&1"
  $process = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', $command -WorkingDirectory $clientRoot -WindowStyle Hidden -PassThru
  Wait-Process -Id $process.Id
  Add-Content -LiteralPath $logPath -Value "[$(Get-Date -Format o)] Next.js stopped; restarting in 2 seconds."
  Start-Sleep -Seconds 2
}
