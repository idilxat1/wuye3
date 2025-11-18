# Build for Tauri - Creates a standalone bundle with embedded Node.js
Write-Host "Building backend for Tauri integration..." -ForegroundColor Green

# Step 1: Build TypeScript code
pnpm run build

if ($LASTEXITCODE -ne 0) {
    Write-Error "Build failed"
    exit 1
}

# Step 2: Bundle into single file using esbuild
Write-Host "Bundling with esbuild..." -ForegroundColor Cyan

$bundleDir = "dist/tauri-bundle"
if (Test-Path $bundleDir) {
    Remove-Item -Recurse -Force $bundleDir
}
New-Item -ItemType Directory -Path $bundleDir | Out-Null

# Use esbuild to bundle everything into a single file
pnpm exec esbuild dist/src/main.js --bundle --platform=node --target=node18 --outfile="$bundleDir/main.bundle.js" `
  --external:@prisma/client `
  --external:@prisma/engines `
  --external:.prisma `
  --external:class-transformer/storage `
  --external:@nestjs/websockets `
  --external:@nestjs/microservices `
  --minify

if ($LASTEXITCODE -ne 0) {
    Write-Error "esbuild bundling failed"
    exit 1
}

# Copy Prisma (still needed as external dependency)
Copy-Item -Recurse "prisma" -Destination "$bundleDir/prisma"

# Copy only Prisma Client (the only runtime dependency)
New-Item -ItemType Directory -Path "$bundleDir/node_modules/.prisma" -Force | Out-Null
New-Item -ItemType Directory -Path "$bundleDir/node_modules/@prisma" -Force | Out-Null

if (Test-Path "node_modules/.prisma/client") {
    Copy-Item -Recurse "node_modules/.prisma/client" -Destination "$bundleDir/node_modules/.prisma/"
}

if (Test-Path "node_modules/@prisma/client") {
    Copy-Item -Recurse "node_modules/@prisma/client" -Destination "$bundleDir/node_modules/@prisma/"
}

# Create entry point
$wrapperContent = @'
require('./main.bundle.js');
'@
Set-Content -Path "$bundleDir/index.cjs" -Value $wrapperContent

# Create startup batch file
$batchWrapper = @'
@echo off
set SCRIPT_DIR=%~dp0
if exist "%SCRIPT_DIR%..\node\node.exe" (
    "%SCRIPT_DIR%..\node\node.exe" "%SCRIPT_DIR%index.cjs" %*
) else (
    node "%SCRIPT_DIR%index.cjs" %*
)
'@
Set-Content -Path "$bundleDir/property-backend.bat" -Value $batchWrapper -Encoding ASCII

Write-Host "Standalone bundle created at $bundleDir" -ForegroundColor Green
Write-Host "Bundle size: $(Get-ChildItem "$bundleDir/main.bundle.js" | Select-Object -ExpandProperty Length | ForEach-Object {[math]::Round($_ / 1MB, 2)}) MB" -ForegroundColor Cyan
