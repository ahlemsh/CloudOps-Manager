####################################
# Global Variables
####################################

variable "aws_region" {
  description = "AWS Region"
  type        = string
  default     = "us-east-1"
}

variable "aws_account_id" {
  description = "637423360093"
  type        = string
}

variable "project_name" {
  description = "CloudOps Manager"
  type        = string
  default     = "cloudops"
}

variable "environment" {
  description = "Environment (dev/prod)"
  type        = string
  default     = "dev"
}

variable "common_tags" {
  description = "Common tags for all resources"
  type        = map(string)
  default = {
    Project   = "CloudOps Manager"
    ManagedBy = "Terraform"
  }
}

####################################
# Network Variables
####################################

variable "vpc_cidr" {
  description = "VPC CIDR block"
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "Availability Zones"
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b"]
}

####################################
# ECS & ASG Variables
####################################

variable "ecs_instance_type" {
  description = "EC2 instance type for ECS"
  type        = string
  default     = "t3.micro"
}

variable "asg_min_size" {
  description = "ASG minimum size"
  type        = number
  default     = 2
}

variable "asg_max_size" {
  description = "ASG maximum size"
  type        = number
  default     = 4
}

variable "asg_desired_capacity" {
  description = "ASG desired capacity"
  type        = number
  default     = 2
}

variable "backend_task_cpu" {
  description = "Backend task CPU units"
  type        = number
  default     = 512
}

variable "backend_task_memory" {
  description = "Backend task memory (MB)"
  type        = number
  default     = 400
}

variable "frontend_task_cpu" {
  description = "Frontend task CPU units"
  type        = number
  default     = 512
}

variable "frontend_task_memory" {
  description = "Frontend task memory (MB)"
  type        = number
  default     = 400
}

variable "backend_repository_url" {
  description = "Backend ECR repository URL, without image tag"
  type        = string
}

variable "frontend_repository_url" {
  description = "Frontend ECR repository URL, without image tag"
  type        = string
}

variable "backend_target_group_arn" {
  description = "Backend ALB target group ARN"
  type        = string
}

variable "frontend_target_group_arn" {
  description = "Frontend ALB target group ARN"
  type        = string
}

####################################
# RDS Variables
####################################

variable "rds_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t3.micro"
}

variable "rds_allocated_storage" {
  description = "RDS allocated storage (GB)"
  type        = number
  default     = 20
}

variable "rds_multi_az" {
  description = "Enable Multi-AZ for RDS"
  type        = bool
  default     = false
}

variable "db_name" {
  description = "Database name"
  type        = string
  default     = "cloudops_db"
}

variable "db_username" {
  description = "Database master username"
  type        = string
  sensitive   = true
}

variable "db_password" {
  description = <<-EOT
    PostgreSQL master password. Provide via TF_VAR_db_password — never hardcode.
    WARNING: Terraform stores this value in plain text in the shared S3 tfstate file
    (cloudops-tfstate-975050239361). Restrict bucket access to the team only.
    If Secrets Manager becomes available in the lab, migrate to
    manage_master_user_password = true and remove this variable.
  EOT
  type        = string
  sensitive   = true
}

####################################
# Application Variables
####################################

variable "backend_port" {
  description = "Backend application port"
  type        = number
  default     = 3001
}

variable "frontend_port" {
  description = "Frontend application port"
  type        = number
  default     = 3000
}

variable "jwt_secret" {
  description = "JWT secret for authentication"
  type        = string
  sensitive   = true
}

variable "jwt_refresh_secret" {
  description = "JWT refresh token secret"
  type        = string
  sensitive   = true
}

variable "nextauth_secret" {
  description = "NextAuth secret"
  type        = string
  sensitive   = true
}

####################################
# ECR Variables             
####################################

variable "image_tag" {
  description = <<-EOT
    Docker image tag to deploy. No default — must be provided explicitly.
    The CI pipeline sets this to the commit SHA (TF_VAR_image_tag).
    Example: TF_VAR_image_tag=abc1234
  EOT
  type        = string
}

####################################
# RDS Variables (additional)        
####################################
# rds_instance_class, rds_allocated_storage, rds_multi_az,
# db_name, db_username, db_password already declared above — not duplicated.
