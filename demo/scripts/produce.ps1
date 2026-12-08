$ErrorActionPreference = "Stop"

$frontend = Invoke-WebRequest -UseBasicParsing "http://localhost:3000"
$health = Invoke-RestMethod "http://localhost:8000/api/v1/health"
$readiness = Invoke-RestMethod "http://localhost:8000/api/v1/readiness"
if ($frontend.StatusCode -ne 200 -or $health.status -ne "ok" -or $readiness.status -ne "ready") {
  throw "SkySense is not healthy enough to record"
}

$env:PLAYWRIGHT_BROWSERS_PATH = (Resolve-Path ".playwright").Path
node scripts/capture.mjs
node scripts/capture-api-docs.mjs
& .\scripts\synthesize.ps1
node scripts/render.mjs
node scripts/verify.mjs
