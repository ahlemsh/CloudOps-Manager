# Script de création du bucket S3 pour le Terraform state
# À exécuter UNE SEULE FOIS avant terraform init

param(
    [Parameter(Mandatory=$false)]
    [string]$BucketName = "cloudops-terraform-state",
    
    [Parameter(Mandatory=$false)]
    [string]$Region = "us-east-1"
)

Write-Host "🪣 Creating S3 bucket for Terraform state..." -ForegroundColor Cyan

# Vérifier que les credentials AWS sont configurés
Write-Host "`n1️⃣ Verifying AWS credentials..."
$callerIdentity = aws sts get-caller-identity 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ AWS credentials invalid or expired" -ForegroundColor Red
    Write-Host "Please configure AWS credentials from Learner Lab" -ForegroundColor Yellow
    exit 1
}

$accountId = (aws sts get-caller-identity --query Account --output text)
Write-Host "✅ Authenticated as Account: $accountId" -ForegroundColor Green

# Créer le bucket S3
Write-Host "`n2️⃣ Creating S3 bucket: $BucketName"
aws s3 mb "s3://$BucketName" --region $Region 2>&1 | Out-Null

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Bucket created successfully" -ForegroundColor Green
} else {
    Write-Host "⚠️  Bucket may already exist or error occurred" -ForegroundColor Yellow
}

# Activer le versioning
Write-Host "`n3️⃣ Enabling versioning..."
aws s3api put-bucket-versioning `
    --bucket $BucketName `
    --versioning-configuration Status=Enabled `
    --region $Region

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Versioning enabled" -ForegroundColor Green
}

# Activer le chiffrement
Write-Host "`n4️⃣ Enabling encryption (SSE-S3)..."
aws s3api put-bucket-encryption `
    --bucket $BucketName `
    --server-side-encryption-configuration '{
        "Rules": [{
            "ApplyServerSideEncryptionByDefault": {
                "SSEAlgorithm": "AES256"
            }
        }]
    }' `
    --region $Region

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Encryption enabled" -ForegroundColor Green
}

# Bloquer l'accès public
Write-Host "`n5️⃣ Blocking public access..."
aws s3api put-public-access-block `
    --bucket $BucketName `
    --public-access-block-configuration '{
        "BlockPublicAcls": true,
        "IgnorePublicAcls": true,
        "BlockPublicPolicy": true,
        "RestrictPublicBuckets": true
    }' `
    --region $Region

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Public access blocked" -ForegroundColor Green
}

Write-Host "`n✅ S3 backend setup complete!" -ForegroundColor Green
Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "  1. cd terraform"
Write-Host "  2. terraform init"
Write-Host "  3. terraform plan -var-file=`"environments/dev-ahlem.tfvars`""
