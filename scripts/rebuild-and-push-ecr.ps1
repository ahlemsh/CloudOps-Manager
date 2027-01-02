# Script pour rebuilder les images avec la bonne architecture et les pousser vers ECR
# Ce script résout le problème Prisma/OpenSSL dans ECR

$Registry = "975050239361.dkr.ecr.us-east-1.amazonaws.com"
$Region = "us-east-1"
$GitCommit = git rev-parse HEAD

Write-Host "=== Rebuild et Push vers ECR ===" -ForegroundColor Cyan
Write-Host "Registry: $Registry" -ForegroundColor Yellow
Write-Host "Commit: $GitCommit" -ForegroundColor Yellow

# Étape 1 : Login ECR avec cmd.exe (évite problème encoding PowerShell)
Write-Host "`n[1/6] Login ECR..." -ForegroundColor Green
cmd.exe /d /c "aws ecr get-login-password --region $Region | docker login --username AWS --password-stdin $Registry"
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors du login ECR" -ForegroundColor Red
    exit 1
}

# Étape 2 : Rebuild Backend avec architecture linux/amd64
Write-Host "`n[2/6] Build Backend (linux/amd64)..." -ForegroundColor Green
Set-Location apps/backend
docker build --platform linux/amd64 -t "${Registry}/cloudops-dev-backend:${GitCommit}" -t "${Registry}/cloudops-dev-backend:latest" .
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors du build backend" -ForegroundColor Red
    Set-Location ../..
    exit 1
}
Set-Location ../..

# Étape 3 : Rebuild Frontend avec architecture linux/amd64
Write-Host "`n[3/6] Build Frontend (linux/amd64)..." -ForegroundColor Green
Set-Location apps/frontend
docker build --platform linux/amd64 -t "${Registry}/cloudops-dev-frontend:${GitCommit}" -t "${Registry}/cloudops-dev-frontend:latest" .
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors du build frontend" -ForegroundColor Red
    Set-Location ../..
    exit 1
}
Set-Location ../..

# Étape 4 : Push Backend
Write-Host "`n[4/6] Push Backend vers ECR..." -ForegroundColor Green
docker push "${Registry}/cloudops-dev-backend:${GitCommit}"
docker push "${Registry}/cloudops-dev-backend:latest"

# Étape 5 : Push Frontend
Write-Host "`n[5/6] Push Frontend vers ECR..." -ForegroundColor Green
docker push "${Registry}/cloudops-dev-frontend:${GitCommit}"
docker push "${Registry}/cloudops-dev-frontend:latest"

# Étape 6 : Mettre à jour les task definitions ECS
Write-Host "`n[6/6] Mise à jour des ECS Task Definitions..." -ForegroundColor Green
Write-Host "Utilisez ces images dans vos task definitions:" -ForegroundColor Yellow
Write-Host "  Backend:  ${Registry}/cloudops-dev-backend:${GitCommit}" -ForegroundColor Cyan
Write-Host "  Frontend: ${Registry}/cloudops-dev-frontend:${GitCommit}" -ForegroundColor Cyan

Write-Host "`n✅ Images reconstruites et poussées vers ECR avec succès !" -ForegroundColor Green
Write-Host "`nProchaine étape: Mettre à jour les services ECS avec ces nouvelles images." -ForegroundColor Yellow
