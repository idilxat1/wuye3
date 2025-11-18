# Package portable version with embedded Node.js
param(
    [string]$NodeVersion = "18.20.8"
)

Write-Host "Creating portable package..." -ForegroundColor Green

$releaseDir = "C:\Users\Administrator\Desktop\wuy2\property-managment\apps\frontend\src-tauri\target\release"
$portableDir = "C:\Users\Administrator\Desktop\PropertyManager-Portable"

# Clean and create portable directory
if (Test-Path $portableDir) {
    Remove-Item -Recurse -Force $portableDir
}
New-Item -ItemType Directory -Path $portableDir | Out-Null

# Copy frontend EXE
Write-Host "Copying frontend executable..." -ForegroundColor Cyan
Copy-Item -Path "$releaseDir\PropertyManager.exe" -Destination $portableDir -Force

# Copy backend bundle
Write-Host "Copying backend bundle..." -ForegroundColor Cyan
Copy-Item -Path "$releaseDir\backend" -Destination "$portableDir\backend" -Recurse -Force

# Download and extract portable Node.js
$nodeDir = "$portableDir\node"
$nodeZip = "$env:TEMP\node-v$NodeVersion-win-x64.zip"
$nodeUrl = "https://nodejs.org/dist/v$NodeVersion/node-v$NodeVersion-win-x64.zip"

Write-Host "Checking for Node.js portable..." -ForegroundColor Cyan
if (-not (Test-Path $nodeDir)) {
    if (-not (Test-Path $nodeZip)) {
        Write-Host "Downloading Node.js v$NodeVersion..." -ForegroundColor Yellow
        try {
            $ProgressPreference = 'SilentlyContinue'
            Invoke-WebRequest -Uri $nodeUrl -OutFile $nodeZip
        } catch {
            Write-Error "Failed to download Node.js. Please download manually from: $nodeUrl"
            exit 1
        }
    }
    
    Write-Host "Extracting Node.js..." -ForegroundColor Cyan
    Expand-Archive -Path $nodeZip -DestinationPath $portableDir -Force
    Rename-Item -Path "$portableDir\node-v$NodeVersion-win-x64" -NewName "node" -Force
}

Write-Host "`nPortable package created successfully!" -ForegroundColor Green
Write-Host "Location: $portableDir" -ForegroundColor Cyan
Write-Host "`nContents:" -ForegroundColor Yellow
Write-Host "  - PropertyManager.exe (Frontend)" -ForegroundColor White
Write-Host "  - backend\ (Backend service)" -ForegroundColor White
Write-Host "  - node\ (Embedded Node.js runtime)" -ForegroundColor White
Write-Host "`nPackage size:" -ForegroundColor Yellow
$totalSize = (Get-ChildItem -Path $portableDir -Recurse | Measure-Object -Property Length -Sum).Sum
Write-Host "  Total: $([math]::Round($totalSize/1MB, 2)) MB" -ForegroundColor White
