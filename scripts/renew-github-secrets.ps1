# Script pour renouveler les secrets GitHub (credentials AWS temporaires)
# À exécuter toutes les 3h pendant les 3 jours de déploiement

param(
    [Parameter(Mandatory=$true)]
    [string]$AwsAccessKeyId,
    
    [Parameter(Mandatory=$true)]
    [string]$AwsSecretAccessKey,
    
    [Parameter(Mandatory=$true)]
    [string]$AwsSessionToken,
    
    [Parameter(Mandatory=$false)]
    [string]$AwsRegion = "us-east-1"
)

$ErrorActionPreference = "Stop"

Write-Host "🔐 Renewing GitHub Secrets with AWS credentials" -ForegroundColor Cyan

# Vérifier que GitHub CLI est installé
Write-Host "`n1️⃣ Checking GitHub CLI..." -ForegroundColor Cyan
try {
    $ghVersion = gh --version 2>&1 | Select-Object -First 1
    Write-Host "✅ GitHub CLI installed: $ghVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ GitHub CLI not found" -ForegroundColor Red
    Write-Host "   Install from: https://cli.github.com/" -ForegroundColor Yellow
    exit 1
}

# Vérifier l'authentification GitHub
Write-Host "`n2️⃣ Checking GitHub authentication..." -ForegroundColor Cyan
try {
    $ghUser = gh api user --jq .login
    Write-Host "✅ Authenticated as: $ghUser" -ForegroundColor Green
} catch {
    Write-Host "❌ Not authenticated to GitHub" -ForegroundColor Red
    Write-Host "   Run: gh auth login" -ForegroundColor Yellow
    exit 1
}

# Mettre à jour les secrets
Write-Host "`n3️⃣ Updating GitHub Secrets..." -ForegroundColor Cyan

Write-Host "   - AWS_ACCESS_KEY_ID" -ForegroundColor Gray
$AwsAccessKeyId | gh secret set AWS_ACCESS_KEY_ID

Write-Host "   - AWS_SECRET_ACCESS_KEY" -ForegroundColor Gray
$AwsSecretAccessKey | gh secret set AWS_SECRET_ACCESS_KEY

Write-Host "   - AWS_SESSION_TOKEN" -ForegroundColor Gray
$AwsSessionToken | gh secret set AWS_SESSION_TOKEN

Write-Host "   - AWS_REGION" -ForegroundColor Gray
$AwsRegion | gh secret set AWS_REGION

Write-Host "`n✅ GitHub secrets renewed at $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor Green

Write-Host "`n⏰ Reminder: AWS Learner Lab credentials expire in ~4 hours" -ForegroundColor Yellow
Write-Host "   Set a reminder to renew secrets again before expiration" -ForegroundColor Yellow

Write-Host "`n💡 To test the updated secrets:" -ForegroundColor Cyan
Write-Host "   git push origin feature/aws-deployment" -ForegroundColor Gray
Write-Host "   (This will trigger the GitHub Actions pipeline)" -ForegroundColor Gray
