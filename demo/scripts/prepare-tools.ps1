$ErrorActionPreference = "Stop"

pnpm install --ignore-scripts
node node_modules/ffmpeg-static/install.js

$core = Get-ChildItem -LiteralPath "node_modules\.pnpm" -Directory -Filter "playwright-core@*" | Select-Object -First 1
if (-not $core) { throw "playwright-core was not installed" }
$browserManifest = Join-Path $core.FullName "node_modules\playwright-core\browsers.json"
$manifest = Get-Content -Raw -LiteralPath $browserManifest | ConvertFrom-Json
$revision = ($manifest.browsers | Where-Object { $_.name -eq "ffmpeg" } | Select-Object -First 1).revision
if (-not $revision) { throw "Playwright FFmpeg revision was not found" }

$targetDirectory = Join-Path ".playwright" "ffmpeg-$revision"
New-Item -ItemType Directory -Force -Path $targetDirectory | Out-Null
$ffmpegPackage = Get-ChildItem -LiteralPath "node_modules\.pnpm" -Directory -Filter "ffmpeg-static@*" | Select-Object -First 1
$source = Join-Path $ffmpegPackage.FullName "node_modules\ffmpeg-static\ffmpeg.exe"
Copy-Item -LiteralPath $source -Destination (Join-Path $targetDirectory "ffmpeg-win64.exe") -Force
New-Item -ItemType File -Force -Path (Join-Path $targetDirectory "INSTALLATION_COMPLETE") | Out-Null

Write-Host "Playwright recording tools prepared in $targetDirectory"
