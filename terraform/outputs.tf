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
