####################################
# Network Outputs (Ahlem)
####################################

output "vpc_id" {
  description = "VPC ID"
  value       = module.network.vpc_id
}

output "public_subnet_ids" {
  description = "Public subnet IDs"
  value       = module.network.public_subnet_ids
}

output "private_subnet_ids" {
  description = "Private subnet IDs"
  value       = module.network.private_subnet_ids
}

####################################
# ALB Outputs (Salah)
####################################

output "alb_dns_name" {
  description = "ALB DNS name"
  value       = module.alb.alb_dns_name
}

output "alb_zone_id" {
  description = "ALB Zone ID"
  value       = module.alb.alb_zone_id
}

####################################
# RDS Outputs (Salah)
####################################

output "rds_endpoint" {
  description = "RDS endpoint"
  value       = module.rds.db_endpoint
  sensitive   = true
}

output "rds_port" {
  description = "RDS port"
  value       = module.rds.db_port
}

####################################
# ECR Outputs (Salah)
####################################

output "ecr_backend_repository_url" {
  description = "ECR backend repository URL"
  value       = module.ecr.backend_repository_url
}

output "ecr_frontend_repository_url" {
  description = "ECR frontend repository URL"
  value       = module.ecr.frontend_repository_url
}

####################################
# ECS Outputs (Wissem)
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
# Monitoring Outputs (Farah)
####################################

output "cloudwatch_log_group_backend" {
  description = "CloudWatch log group for backend"
  value       = module.monitoring.log_group_backend_name
}

output "cloudwatch_log_group_frontend" {
  description = "CloudWatch log group for frontend"
  value       = module.monitoring.log_group_frontend_name
}

output "sns_topic_arn" {
  description = "SNS topic ARN for alerts"
  value       = module.monitoring.sns_topic_arn
}

####################################
# Application URLs
####################################

output "application_url" {
  description = "Application URL (via ALB)"
  value       = "http://${module.alb.alb_dns_name}"
}

output "backend_api_url" {
  description = "Backend API URL"
  value       = "http://${module.alb.alb_dns_name}/api"
}
