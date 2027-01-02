####################################
# Network Outputs
####################################

output "vpc_id" {
  description = "VPC ID"
  value       = module.network.vpc_id
}

output "public_subnet_ids" {
  description = "Public subnet IDs"
  value       = module.network.public_subnet_ids
}

output "database_subnet_ids" {
  description = "Database subnet IDs"
  value       = module.network.database_subnet_ids
}

output "db_subnet_group_name" {
  description = "Database subnet group name"
  value       = module.network.db_subnet_group_name
}

####################################
# Security Group Outputs
####################################

output "alb_security_group_id" {
  description = "ALB security group ID"
  value       = module.security.alb_security_group_id
}

output "ecs_security_group_id" {
  description = "ECS security group ID"
  value       = module.security.ecs_security_group_id
}

output "rds_security_group_id" {
  description = "RDS security group ID"
  value       = module.security.rds_security_group_id
}

####################################
# ECS Cluster Outputs
####################################

output "ecs_cluster_name" {
  description = "ECS cluster name"
  value       = module.ecs_cluster.cluster_name
}

output "ecs_cluster_arn" {
  description = "ECS cluster ARN"
  value       = module.ecs_cluster.cluster_arn
}

####################################
# Auto Scaling Group Outputs
####################################

output "asg_name" {
  description = "Auto Scaling Group name"
  value       = module.asg.asg_name
}

output "capacity_provider_name" {
  description = "ECS Capacity Provider name"
  value       = module.asg.capacity_provider_name
}

####################################
# ECR Outputs               
####################################

output "backend_repository_url" {
  description = "Backend ECR repository URL (without tag)"
  value       = module.ecr.backend_repository_url
}

output "frontend_repository_url" {
  description = "Frontend ECR repository URL (without tag)"
  value       = module.ecr.frontend_repository_url
}

####################################
# ALB Outputs               
####################################

output "alb_dns_name" {
  description = "ALB DNS name — public entry point (http://<alb_dns_name>)"
  value       = module.alb.alb_dns_name
}

output "backend_target_group_arn" {
  description = "Backend ALB target group ARN — pass to ecs-services module"
  value       = module.alb.backend_target_group_arn
}

output "frontend_target_group_arn" {
  description = "Frontend ALB target group ARN — pass to ecs-services module"
  value       = module.alb.frontend_target_group_arn
}

####################################
# RDS Outputs               
####################################

output "db_endpoint" {
  description = "RDS hostname (address only). Build DATABASE_URL: postgresql://<user>:<pass>@<endpoint>:<port>/<db>"
  value       = module.rds.db_endpoint
}

output "db_port" {
  description = "RDS port (PostgreSQL: 5432)"
  value       = module.rds.db_port
}

####################################
# Lambda Outputs (Serverless) - COMMENTED OUT
####################################

# output "api_gateway_url" {
#   description = "API Gateway URL for Lambda functions"
#   value       = module.lambda.api_gateway_url
# }
# 
# output "reports_bucket_name" {
#   description = "S3 bucket for generated reports"
#   value       = module.lambda.reports_bucket_name
# }
# 
# output "lambda_function_name" {
#   description = "Lambda function name for report generation"
#   value       = module.lambda.lambda_function_name
# }

####################################
# Application URLs
####################################

output "application_url" {
  description = "Main application URL (ALB)"
  value       = "http://${module.alb.alb_dns_name}"
}

output "api_url" {
  description = "Backend API URL"
  value       = "http://${module.alb.alb_dns_name}/api/v1"
}

# CloudFront output - will be added after manual creation + import
# output "cloudfront_url" {
#   description = "CloudFront CDN URL (HTTPS)"
#   value       = module.cloudfront.cloudfront_url
# }

####################################
# Security Outputs (KMS + Secrets Manager)
####################################

output "kms_key_id" {
  description = "KMS Key ID for secrets encryption"
  value       = module.secrets.kms_key_id
}

output "secrets_manager_arns" {
  description = "Secrets Manager ARNs"
  value = {
    backend  = module.secrets.backend_secret_arns
    frontend = module.secrets.frontend_secret_arns
  }
}
