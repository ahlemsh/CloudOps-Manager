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
  description = "DB subnet group name"
  value       = module.network.db_subnet_group_name
}

####################################
# Security Outputs
####################################

output "security_group_alb_id" {
  description = "Security group ID for ALB"
  value       = module.security.alb_security_group_id
}

output "security_group_app_id" {
  description = "Security group ID for app"
  value       = module.security.ecs_security_group_id
}

output "security_group_rds_id" {
  description = "Security group ID for RDS"
  value       = module.security.rds_security_group_id
}

####################################
# Modules à venir (ALB, RDS, ECR, ECS, Monitoring)
# Ces outputs seront activés quand les modules seront ajoutés à main.tf
####################################

# output "alb_dns_name"                  { value = module.alb.alb_dns_name }
# output "alb_zone_id"                   { value = module.alb.alb_zone_id }
# output "rds_endpoint"                  { value = module.rds.db_endpoint   sensitive = true }
# output "rds_port"                      { value = module.rds.db_port }
# output "ecr_backend_repository_url"    { value = module.ecr.backend_repository_url }
# output "ecr_frontend_repository_url"   { value = module.ecr.frontend_repository_url }
# output "ecs_cluster_name"              { value = module.ecs_cluster.cluster_name }
# output "ecs_cluster_arn"               { value = module.ecs_cluster.cluster_arn }
# output "cloudwatch_log_group_backend"  { value = module.monitoring.log_group_backend_name }
# output "cloudwatch_log_group_frontend" { value = module.monitoring.log_group_frontend_name }
# output "sns_topic_arn"                 { value = module.monitoring.sns_topic_arn }
# output "application_url"              { value = "http://${module.alb.alb_dns_name}" }
# output "backend_api_url"              { value = "http://${module.alb.alb_dns_name}/api" }
