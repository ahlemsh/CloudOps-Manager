# Script pour pusher les images Docker vers ECR
# Usage: .\scripts\push-to-ecr.ps1 [-AccountId 123456789012] [-Environment dev] [-ImageTag latest]

param(
    [Parameter(Mandatory=$false)]
    [string]$AccountId,

    [Parameter(Mandatory=$false)]
    [string]$Region = "us-east-1",

    [Parameter(Mandatory=$false)]
    [string]$Environment = "dev",

    [Parameter(Mandatory=$false)]
    [string]$ImageTag = "latest"
)

$ErrorActionPreference = "Stop"

Write-Host "🐳 Pushing Docker images to ECR" -ForegroundColor Cyan

# Obtenir Account ID depuis AWS CLI si non fourni
if (-not $AccountId) {
    Write-Host "`n1️⃣ Getting AWS Account ID..." -ForegroundColor Cyan
    try {
        $AccountId = (aws sts get-caller-identity --query Account --output text)
        Write-Host "✅ Account ID: $AccountId" -ForegroundColor Green
    } catch {
        Write-Host "❌ Failed to get Account ID. Please provide it manually:" -ForegroundColor Red
        Write-Host "   .\scripts\push-to-ecr.ps1 -AccountId YOUR_ACCOUNT_ID" -ForegroundColor Yellow
        exit 1
    }
}

$ECR_REGISTRY   = "$AccountId.dkr.ecr.$Region.amazonaws.com"
$BACKEND_REPO   = "cloudops-$Environment-backend"
$FRONTEND_REPO  = "cloudops-$Environment-frontend"

# Login ECR
Write-Host "`n2️⃣ Logging into ECR..." -ForegroundColor Cyan
aws ecr get-login-password --region $Region | docker login --username AWS --password-stdin $ECR_REGISTRY

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ ECR login failed" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Logged into ECR" -ForegroundColor Green

# Build & Push Backend
Write-Host "`n3️⃣ Building and pushing Backend..." -ForegroundColor Cyan
Write-Host "   Image: $ECR_REGISTRY/${BACKEND_REPO}:$ImageTag" -ForegroundColor Gray

docker build --platform linux/amd64 `
    -t "$ECR_REGISTRY/${BACKEND_REPO}:$ImageTag" `
    -f apps/backend/Dockerfile `
    apps/backend

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Backend build failed" -ForegroundColor Red
    exit 1
}

docker push "$ECR_REGISTRY/${BACKEND_REPO}:$ImageTag"

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Backend push failed" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Backend image pushed" -ForegroundColor Green

# Build & Push Frontend
Write-Host "`n4️⃣ Building and pushing Frontend..." -ForegroundColor Cyan
Write-Host "   Image: $ECR_REGISTRY/${FRONTEND_REPO}:$ImageTag" -ForegroundColor Gray

docker build --platform linux/amd64 `
    -t "$ECR_REGISTRY/${FRONTEND_REPO}:$ImageTag" `
    --build-arg NEXT_PUBLIC_API_URL="/api/v1" `
    --build-arg NEXTAUTH_URL="http://localhost:3000" `
    -f apps/frontend/Dockerfile `
    apps/frontend

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Frontend build failed" -ForegroundColor Red
    exit 1
}

docker push "$ECR_REGISTRY/${FRONTEND_REPO}:$ImageTag"

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Frontend push failed" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Frontend image pushed" -ForegroundColor Green

# Résumé
Write-Host "`n✅ All images pushed successfully!" -ForegroundColor Green
Write-Host "`n📦 Images in ECR:" -ForegroundColor Cyan
Write-Host "   Backend:  $ECR_REGISTRY/${BACKEND_REPO}:$ImageTag" -ForegroundColor Gray
Write-Host "   Frontend: $ECR_REGISTRY/${FRONTEND_REPO}:$ImageTag" -ForegroundColor Gray

Write-Host "`n💡 Next steps:" -ForegroundColor Cyan
Write-Host "   1. Run force-new-deployment for both ECS services"
Write-Host "   2. Wait ~5 minutes for tasks to stabilize"
Write-Host "   3. Check ECS console for task status"
Write-Host "   4. Access the application via the CloudFront domain"
