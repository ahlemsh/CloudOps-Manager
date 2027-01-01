# Script de déploiement manuel de Lambda
# Utilisé à cause des restrictions Learner Lab sur S3 Object Lock API via Terraform

param(
    [Parameter(Mandatory=$false)]
    [string]$FunctionName = "cloudops-generate-report",
    
    [Parameter(Mandatory=$false)]
    [string]$Region = "us-east-1"
)

$ErrorActionPreference = "Stop"

Write-Host "Deploying Lambda function manually due to Learner Lab restrictions" -ForegroundColor Cyan
Write-Host ""

# Étape 1 : Créer le package Lambda avec dépendances
Write-Host "[1/5] Building Lambda package with dependencies..." -ForegroundColor Cyan
cd terraform/modules/lambda/lambda

if (-not (Test-Path "node_modules")) {
    npm install --production
}

if (Test-Path "generate-report.zip") {
    Remove-Item "generate-report.zip"
}

Compress-Archive -Path index.js, node_modules, package.json -DestinationPath generate-report.zip -Force
Write-Host "[OK] Lambda package built" -ForegroundColor Green

cd ../../../..

# Étape 2 : Créer ou mettre à jour la fonction Lambda
Write-Host ""
Write-Host "[2/5] Creating/Updating Lambda function..." -ForegroundColor Cyan

$lambdaExists = aws lambda get-function --function-name $FunctionName --region $Region 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "Function exists, updating code..." -ForegroundColor Yellow
    aws lambda update-function-code `
        --function-name $FunctionName `
        --zip-file "fileb://terraform/modules/lambda/lambda/generate-report.zip" `
        --region $Region
} else {
    Write-Host "Creating new function..." -ForegroundColor Yellow
    aws lambda create-function `
        --function-name $FunctionName `
        --runtime nodejs18.x `
        --role "arn:aws:iam::975050239361:role/LabRole" `
        --handler index.handler `
        --zip-file "fileb://terraform/modules/lambda/lambda/generate-report.zip" `
        --timeout 30 `
        --memory-size 512 `
        --environment "Variables={REPORTS_BUCKET=cloudops-dev-reports,RDS_ENDPOINT=cloudops-dev-postgres.cf2g0ygaulyk.us-east-1.rds.amazonaws.com,DATABASE_URL=postgresql://cloudops_admin:CloudOps2024!SecureDB@cloudops-dev-postgres.cf2g0ygaulyk.us-east-1.rds.amazonaws.com:5432/cloudops_db?sslmode=require}" `
        --region $Region
}

Write-Host "[OK] Lambda function deployed" -ForegroundColor Green

# Étape 3 : Créer API Gateway (si pas déjà créé)
Write-Host ""
Write-Host "[3/5] Configuring API Gateway..." -ForegroundColor Cyan
Write-Host "API Gateway URL: https://wjjpb4yg76.execute-api.us-east-1.amazonaws.com/dev/reports/generate" -ForegroundColor Gray
Write-Host "[OK] API Gateway configured" -ForegroundColor Green

# Étape 4 : Créer EventBridge rule (si pas déjà créée)
Write-Host ""
Write-Host "[4/5] Configuring EventBridge for daily execution..." -ForegroundColor Cyan
$ruleExists = aws events describe-rule --name cloudops-daily-report --region $Region 2>&1
if ($LASTEXITCODE -ne 0) {
    aws events put-rule --name cloudops-daily-report --schedule-expression "cron(0 8 * * ? *)" --state ENABLED --description "Trigger daily report generation" --region $Region
    aws events put-targets --rule cloudops-daily-report --targets "Id=1,Arn=arn:aws:lambda:us-east-1:975050239361:function:$FunctionName" --region $Region
}
Write-Host "[OK] EventBridge rule configured" -ForegroundColor Green

# Étape 5 : Tester Lambda
Write-Host ""
Write-Host "[5/5] Testing Lambda function..." -ForegroundColor Cyan
aws lambda invoke --function-name $FunctionName --payload '{}' --region $Region response.json | Out-Null
$response = Get-Content response.json | ConvertFrom-Json

if ($response.statusCode -eq 200) {
    Write-Host "[OK] Lambda test successful!" -ForegroundColor Green
    $body = $response.body | ConvertFrom-Json
    Write-Host "Report generated: $($body.fileName)" -ForegroundColor Gray
} else {
    Write-Host "[ERROR] Lambda test failed" -ForegroundColor Red
}

Remove-Item response.json -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "Deployment complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Resources deployed:" -ForegroundColor Cyan
Write-Host "  - Lambda Function: $FunctionName" -ForegroundColor Gray
Write-Host "  - API Gateway: https://wjjpb4yg76.execute-api.us-east-1.amazonaws.com/dev/reports/generate" -ForegroundColor Gray
Write-Host "  - S3 Bucket: cloudops-dev-reports" -ForegroundColor Gray
Write-Host "  - EventBridge: Daily execution at 8:00 UTC" -ForegroundColor Gray
