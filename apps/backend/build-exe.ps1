# Build project
pnpm run build

# Check if build succeeded
if ($LASTEXITCODE -eq 0) {
    Write-Host "Build successful, creating distribution package..." -ForegroundColor Green
    
    # Create distribution directory
    $distFolder = "dist-bundle"
    if (Test-Path $distFolder) {
        Remove-Item -Recurse -Force $distFolder
    }
    New-Item -ItemType Directory -Path $distFolder | Out-Null
    
    # Copy compiled code
    Copy-Item -Recurse -Path "dist/*" -Destination $distFolder
    
    # Copy Prisma files
    Copy-Item -Recurse -Path "prisma" -Destination "$distFolder/prisma"
    
    # Copy Prisma Client from node_modules
    New-Item -ItemType Directory -Path "$distFolder/node_modules/.prisma" -Force | Out-Null
    New-Item -ItemType Directory -Path "$distFolder/node_modules/@prisma" -Force | Out-Null
    
    if (Test-Path "node_modules/.prisma/client") {
        Copy-Item -Recurse -Path "node_modules/.prisma/client" -Destination "$distFolder/node_modules/.prisma/"
    }
    
    if (Test-Path "node_modules/@prisma/client") {
        Copy-Item -Recurse -Path "node_modules/@prisma/client" -Destination "$distFolder/node_modules/@prisma/"
    }
    
    # Create package.json
    $minimalPackageJson = @{
        name = "property-backend"
        version = "0.1.0"
        main = "src/main.js"
        dependencies = @{}
    } | ConvertTo-Json
    
    Set-Content -Path "$distFolder/package.json" -Value $minimalPackageJson
    
    # Create startup script
    "@echo off`nnode src/main.js" | Set-Content -Path "$distFolder/start.bat"
    
    Write-Host "Distribution package created in $distFolder directory" -ForegroundColor Green
    Write-Host "Run with: cd $distFolder && .\start.bat" -ForegroundColor Green
} else {
    Write-Error "Build failed"
    exit 1
}
