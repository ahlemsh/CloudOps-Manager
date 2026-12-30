####################################
# CloudOps Manager - Monitoring Module Outputs
####################################

output "log_group_backend_name" {
  description = "CloudWatch log group name for the backend ECS tasks"
  value       = aws_cloudwatch_log_group.backend.name
}

output "log_group_frontend_name" {
  description = "CloudWatch log group name for the frontend ECS tasks"
  value       = aws_cloudwatch_log_group.frontend.name
}

output "sns_topic_arn" {
  description = "SNS topic ARN for CloudWatch alarm notifications"
  value       = aws_sns_topic.alerts.arn
}
