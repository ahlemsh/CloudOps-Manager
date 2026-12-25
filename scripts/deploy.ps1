# Script de déploiement Terraform
# Usage: .\scripts\deploy.ps1

param(
    [Parameter(Mandatory=$false)]
    [switch]$AutoApprove,
    
    [Parameter(Mandatory=$false)]
    [switch]$Destroy
)

$ErrorActionPreference = "Stop"

Write-Host "🚀 CloudOps Manager Deployment" -ForegroundColor Cyan

# Vérifier credentials AWS
Write-Host "`n1️⃣ Verifying AWS credentials..." -ForegroundColor Cyan
try {
    $callerIdentity = aws sts get-caller-identity --output json | ConvertFrom-Json
    Write-Host "✅ Authenticated as: $($callerIdentity.Arn)" -ForegroundColor Green
    Write-Host "   Account ID: $($callerIdentity.Account)" -ForegroundColor Gray
} catch {
    Write-Host "❌ AWS credentials invalid or expired" -ForegroundColor Red
    Write-Host "   Please renew credentials from AWS Learner Lab" -ForegroundColor Yellow
    exit 1
}

# Naviguer vers le dossier terraform
Set-Location terraform

# Terraform init
Write-Host "`n2️⃣ Initializing Terraform..." -ForegroundColor Cyan
terraform init
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Terraform init failed" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Terraform initialized" -ForegroundColor Green

if ($Destroy) {
    # Mode destruction
    Write-Host "`n⚠️  DESTROY MODE" -ForegroundColor Red
    Write-Host "   This will delete ALL infrastructure" -ForegroundColor Yellow
    
    if (-not $AutoApprove) {
        $confirm = Read-Host "`nType 'yes' to confirm destruction"
        if ($confirm -ne "yes") {
            Write-Host "❌ Destruction cancelled" -ForegroundColor Yellow
            exit 0
        }
    }
    
    Write-Host "`n3️⃣ Destroying infrastructure..." -ForegroundColor Red
    if ($AutoApprove) {
        terraform destroy -auto-approve
    } else {
        terraform destroy
    }
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "`n✅ Infrastructure destroyed successfully" -ForegroundColor Green
    } else {
        Write-Host "`n❌ Destruction failed" -ForegroundColor Red
        exit 1
    }
} else {
    # Mode déploiement normal
    Write-Host "`n3️⃣ Planning infrastructure..." -ForegroundColor Cyan
    terraform plan -out=tfplan
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Terraform plan failed" -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ Plan generated" -ForegroundColor Green
    
    # Apply
    Write-Host "`n4️⃣ Applying infrastructure..." -ForegroundColor Cyan
    if ($AutoApprove) {
        terraform apply tfplan
    } else {
        $confirm = Read-Host "`nApply this plan? (yes/no)"
        if ($confirm -eq "yes") {
            terraform apply tfplan
        } else {
            Write-Host "❌ Deployment cancelled" -ForegroundColor Yellow
            Set-Location ..
            exit 0
        }
    }
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "`n✅ Deployment successful!" -ForegroundColor Green
        
        # Afficher les outputs
        Write-Host "`n📊 Infrastructure Outputs:" -ForegroundColor Cyan
        terraform output
        
        Write-Host "`n🎉 Deployment complete!" -ForegroundColor Green
        Write-Host "`nNext steps:" -ForegroundColor Cyan
        Write-Host "  1. Push Docker images to ECR: .\scripts\push-to-ecr.ps1"
        Write-Host "  2. Wait for ECS tasks to start (~5 minutes)"
        Write-Host "  3. Access application via ALB DNS"
    } else {
        Write-Host "`n❌ Deployment failed" -ForegroundColor Red
        exit 1
    }
}

Set-Location ..
