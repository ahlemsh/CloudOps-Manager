# Deploy Lambda Function with Backend API Integration + API Key Security
# Lambda calls CloudOps Manager Backend API with secure API Key

$ErrorActionPreference = "Stop"

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Lambda Deployment (Secured)" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Configuration
$FUNCTION_NAME = "cloudops-generate-report"
$LAMBDA_DIR = ".\terraform\modules\lambda\lambda"
$ZIP_FILE = "lambda-function.zip"
$AWS_REGION = "us-east-1"
$ROLE_ARN = "arn:aws:iam::975050239361:role/LabRole"

# Backend API configuration
$BACKEND_URL = "http://cloudops-dev-alb-1032674590.us-east-1.elb.amazonaws.com/api/v1"
$REPORTS_BUCKET = "cloudops-dev-reports"

# Retrieve Lambda API Key from Secrets Manager
Write-Host "Retrieving LAMBDA_API_KEY from Secrets Manager..." -ForegroundColor Cyan
try {
    $secretValue = aws secretsmanager get-secret-value --secret-id "cloudops-dev/LAMBDA_API_KEY" --region $AWS_REGION --query 'SecretString' --output text
    $LAMBDA_API_KEY = $secretValue
    Write-Host "API Key retrieved successfully`n" -ForegroundColor Green
} catch {
    Write-Host "Failed to retrieve API Key from Secrets Manager" -ForegroundColor Red
    Write-Host "Make sure you ran: .\scripts\populate-secrets.ps1" -ForegroundColor Yellow
    exit 1
}

Write-Host "Function Name: $FUNCTION_NAME" -ForegroundColor Yellow
Write-Host "Region: $AWS_REGION" -ForegroundColor Yellow
Write-Host "Backend API: $BACKEND_URL" -ForegroundColor Yellow
Write-Host "API Key: ${LAMBDA_API_KEY.Substring(0,8)}..." -ForegroundColor Yellow
Write-Host "`n"

# Step 1: Install dependencies
Write-Host "[1/5] Installing Node.js dependencies..." -ForegroundColor Cyan
Push-Location $LAMBDA_DIR
if (Test-Path "node_modules") {
    Remove-Item -Recurse -Force node_modules
}
if (Test-Path "package-lock.json") {
    Remove-Item -Force package-lock.json
}
npm install --production
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to install dependencies" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location
Write-Host "Dependencies installed successfully`n" -ForegroundColor Green

# Step 2: Create deployment package
Write-Host "[2/5] Creating Lambda deployment package..." -ForegroundColor Cyan
if (Test-Path $ZIP_FILE) {
    Remove-Item $ZIP_FILE -Force
}

Push-Location $LAMBDA_DIR
Compress-Archive -Path index.js,node_modules,package.json -DestinationPath "..\..\..\..\$ZIP_FILE" -Force
Pop-Location

$zipSize = (Get-Item $ZIP_FILE).Length / 1MB
Write-Host "Package created: $ZIP_FILE ($([math]::Round($zipSize, 2)) MB)`n" -ForegroundColor Green

# Step 3: Check if function exists
Write-Host "[3/5] Checking if Lambda function exists..." -ForegroundColor Cyan
$functionExists = $false
try {
    aws lambda get-function --function-name $FUNCTION_NAME --region $AWS_REGION 2>$null | Out-Null
    $functionExists = $true
    Write-Host "Function exists - will update`n" -ForegroundColor Yellow
} catch {
    Write-Host "Function does not exist - will create`n" -ForegroundColor Yellow
}

# Step 4: Create or Update Lambda function
if (-not $functionExists) {
    Write-Host "[4/5] Creating Lambda function..." -ForegroundColor Cyan
    aws lambda create-function `
        --function-name $FUNCTION_NAME `
        --runtime nodejs18.x `
        --role $ROLE_ARN `
        --handler index.handler `
        --zip-file "fileb://$ZIP_FILE" `
        --timeout 30 `
        --memory-size 512 `
        --environment "Variables={BACKEND_URL=$BACKEND_URL,LAMBDA_API_KEY=$LAMBDA_API_KEY,REPORTS_BUCKET=$REPORTS_BUCKET,AWS_REGION=$AWS_REGION,NODE_ENV=production}" `
        --region $AWS_REGION
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Lambda function created successfully`n" -ForegroundColor Green
    } else {
        Write-Host "Failed to create Lambda function" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "[4/5] Updating Lambda function code..." -ForegroundColor Cyan
    aws lambda update-function-code `
        --function-name $FUNCTION_NAME `
        --zip-file "fileb://$ZIP_FILE" `
        --region $AWS_REGION
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Lambda function code updated`n" -ForegroundColor Green
        
        # Wait for update to complete
        Write-Host "Waiting for update to complete..." -ForegroundColor Yellow
        Start-Sleep -Seconds 5
        
        # Update environment variables with API Key
        Write-Host "Updating environment variables with LAMBDA_API_KEY..." -ForegroundColor Cyan
        aws lambda update-function-configuration `
            --function-name $FUNCTION_NAME `
            --environment "Variables={BACKEND_URL=$BACKEND_URL,LAMBDA_API_KEY=$LAMBDA_API_KEY,REPORTS_BUCKET=$REPORTS_BUCKET,AWS_REGION=$AWS_REGION,NODE_ENV=production}" `
            --timeout 30 `
            --memory-size 512 `
            --region $AWS_REGION
        
        Write-Host "Lambda function updated successfully`n" -ForegroundColor Green
    } else {
        Write-Host "Failed to update Lambda function" -ForegroundColor Red
        exit 1
    }
}

# Step 5: Test the function
Write-Host "[5/5] Testing Lambda function with secured Backend API..." -ForegroundColor Cyan
aws lambda invoke `
    --function-name $FUNCTION_NAME `
    --payload '{}' `
    --region $AWS_REGION `
    --log-type Tail `
    test-output.json

if ($LASTEXITCODE -eq 0) {
    Write-Host "`nLambda function test successful!" -ForegroundColor Green
    Write-Host "`nResponse:" -ForegroundColor Yellow
    $testResult = Get-Content test-output.json | ConvertFrom-Json
    $testResult | ConvertTo-Json -Depth 10
    Remove-Item test-output.json -Force
} else {
    Write-Host "Lambda function test failed" -ForegroundColor Red
}

# Cleanup
if (Test-Path $ZIP_FILE) {
    Remove-Item $ZIP_FILE -Force
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Deployment Complete!" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "Function Name: $FUNCTION_NAME" -ForegroundColor Green
Write-Host "Region: $AWS_REGION" -ForegroundColor Green
Write-Host "Data Source: Backend API → RDS PostgreSQL (REAL DATA)" -ForegroundColor Green
Write-Host "Security: API Key authentication (X-API-Key header)" -ForegroundColor Green
Write-Host "Backend API: $BACKEND_URL" -ForegroundColor Green
Write-Host "`nAPI Gateway URL:" -ForegroundColor Yellow
Write-Host "https://wjjpb4yg76.execute-api.us-east-1.amazonaws.com/dev/reports/generate`n" -ForegroundColor Cyan
