$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
  New-Item -ItemType Directory -Force reports | Out-Null
  $env:K6_WEB_DASHBOARD = 'true'
  $env:K6_WEB_DASHBOARD_PORT = '-1'
  $env:K6_WEB_DASHBOARD_PERIOD = '2s'
  $env:K6_WEB_DASHBOARD_EXPORT = 'reports/dashboard.html'
  k6 run test/k6/main.js @args 2>&1 | Tee-Object -FilePath reports/execution.log
  $result = $LASTEXITCODE
} finally {
  Pop-Location
}
exit $result
