# Build Lambda deployment package

Write-Host "Building Lambda deployment package..." -ForegroundColor Cyan

# Install dependencies
Write-Host "Installing dependencies..." -ForegroundColor Yellow
npm install --production

# Create ZIP
Write-Host "Creating deployment package..." -ForegroundColor Yellow
if (Test-Path "generate-report.zip") {
    Remove-Item "generate-report.zip"
}

Compress-Archive -Path index.js, package.json, node_modules -DestinationPath generate-report.zip

Write-Host "Lambda package created: generate-report.zip" -ForegroundColor Green
Write-Host "Size: $((Get-Item generate-report.zip).Length / 1MB) MB" -ForegroundColor Gray
