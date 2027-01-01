####################################
# CloudOps Manager - Lambda Functions Module
# Serverless functions for reports and analytics
####################################

####################################
# S3 Bucket for Reports (using existing bucket)
####################################

# Reference existing bucket created manually to avoid Learner Lab restrictions
data "aws_s3_bucket" "reports" {
  bucket = "${var.project_name}-${var.environment}-reports"
}

resource "aws_s3_bucket_public_access_block" "reports" {
  bucket = data.aws_s3_bucket.reports.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

####################################
# Lambda Function - Generate Report
####################################

resource "aws_lambda_function" "generate_report" {
  filename         = "${path.module}/lambda/generate-report.zip"
  function_name    = "${var.project_name}-generate-report"
  role            = var.lambda_role_arn
  handler         = "index.handler"
  runtime         = "nodejs18.x"
  timeout         = 30
  memory_size     = 512

  environment {
    variables = {
      REPORTS_BUCKET = data.aws_s3_bucket.reports.id
      RDS_ENDPOINT   = var.rds_endpoint
      DATABASE_URL   = var.database_url
    }
  }

  tags = var.tags
}

####################################
# API Gateway REST API
####################################

resource "aws_api_gateway_rest_api" "cloudops" {
  name        = "${var.project_name}-api"
  description = "CloudOps Manager Serverless API"

  tags = var.tags
}

resource "aws_api_gateway_resource" "reports" {
  rest_api_id = aws_api_gateway_rest_api.cloudops.id
  parent_id   = aws_api_gateway_rest_api.cloudops.root_resource_id
  path_part   = "reports"
}

resource "aws_api_gateway_resource" "generate" {
  rest_api_id = aws_api_gateway_rest_api.cloudops.id
  parent_id   = aws_api_gateway_resource.reports.id
  path_part   = "generate"
}

resource "aws_api_gateway_method" "generate_post" {
  rest_api_id   = aws_api_gateway_rest_api.cloudops.id
  resource_id   = aws_api_gateway_resource.generate.id
  http_method   = "POST"
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "generate_lambda" {
  rest_api_id             = aws_api_gateway_rest_api.cloudops.id
  resource_id             = aws_api_gateway_resource.generate.id
  http_method             = aws_api_gateway_method.generate_post.http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.generate_report.invoke_arn
}

resource "aws_lambda_permission" "api_gateway" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.generate_report.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.cloudops.execution_arn}/*/*"
}

resource "aws_api_gateway_deployment" "cloudops" {
  depends_on = [
    aws_api_gateway_integration.generate_lambda
  ]

  rest_api_id = aws_api_gateway_rest_api.cloudops.id

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_api_gateway_stage" "cloudops" {
  deployment_id = aws_api_gateway_deployment.cloudops.id
  rest_api_id   = aws_api_gateway_rest_api.cloudops.id
  stage_name    = var.environment
}

####################################
# EventBridge - Scheduled Reports
####################################

resource "aws_cloudwatch_event_rule" "daily_report" {
  name                = "${var.project_name}-daily-report"
  description         = "Trigger daily report generation"
  schedule_expression = "cron(0 8 * * ? *)"
  tags                = var.tags
}

resource "aws_cloudwatch_event_target" "lambda" {
  rule      = aws_cloudwatch_event_rule.daily_report.name
  target_id = "GenerateReportLambda"
  arn       = aws_lambda_function.generate_report.arn
}

resource "aws_lambda_permission" "eventbridge" {
  statement_id  = "AllowEventBridgeInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.generate_report.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.daily_report.arn
}
