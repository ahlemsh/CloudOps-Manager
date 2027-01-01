output "api_gateway_url" {
  description = "API Gateway invoke URL"
  value       = "https://${aws_api_gateway_rest_api.cloudops.id}.execute-api.${var.aws_region}.amazonaws.com/${aws_api_gateway_stage.cloudops.stage_name}/reports/generate"
}

output "reports_bucket_name" {
  description = "S3 bucket for reports"
  value       = data.aws_s3_bucket.reports.id
}

output "lambda_function_name" {
  description = "Lambda function name"
  value       = aws_lambda_function.generate_report.function_name
}
