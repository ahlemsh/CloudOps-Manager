variable "project_name" {
  description = "Project name"
  type        = string
}

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "tags" {
  description = "Common tags"
  type        = map(string)
  default     = {}
}

variable "cluster_name" {
  description = "ECS cluster name (output of the ecs-cluster module)"
  type        = string
}

variable "capacity_provider_name" {
  description = "ECS capacity provider name backed by the ASG (output of the asg module)"
  type        = string
}

####################################
# Images
####################################

variable "backend_repository_url" {
  description = "Backend ECR repository URL without tag (output of the ecr module)"
  type        = string
}

variable "frontend_repository_url" {
  description = "Frontend ECR repository URL without tag (output of the ecr module)"
  type        = string
}

variable "image_tag" {
  description = "Image tag deployed for both services. Use the immutable commit SHA when available (e.g. from CI), or latest"
  type        = string
  default     = "latest"
}

####################################
# Task sizing & placement
####################################

variable "backend_task_cpu" {
  description = "Backend task CPU units (512 = 0.5 vCPU)"
  type        = number
  default     = 512
}

variable "backend_task_memory" {
  description = "Backend task memory in MB. 400 MB x 2 tasks + ECS overhead is near the 1 GiB limit of t3.micro"
  type        = number
  default     = 400
}

variable "frontend_task_cpu" {
  description = "Frontend task CPU units (512 = 0.5 vCPU)"
  type        = number
  default     = 512
}

variable "frontend_task_memory" {
  description = "Frontend task memory in MB. 400 MB x 2 tasks + ECS overhead is near the 1 GiB limit of t3.micro"
  type        = number
  default     = 400
}

variable "backend_desired_count" {
  description = "Number of backend tasks. Keep 1 on t3.micro instances"
  type        = number
  default     = 1
}

variable "frontend_desired_count" {
  description = "Number of frontend tasks. Keep 1 on t3.micro instances"
  type        = number
  default     = 1
}

variable "distinct_instance_placement" {
  description = "Add the distinctInstance placement constraint so each task of a service runs on a different EC2 instance"
  type        = bool
  default     = true
}

variable "deployment_minimum_healthy_percent" {
  description = "ECS deployment minimum healthy percent"
  type        = number
  default     = 50
}

variable "deployment_maximum_healthy_percent" {
  description = "ECS deployment maximum percent"
  type        = number
  default     = 100
}

variable "health_check_grace_period_seconds" {
  description = "Seconds ECS waits before starting ALB health checks after a task starts (Prisma migrations run at backend startup)"
  type        = number
  default     = 60
}

variable "enable_deployment_circuit_breaker" {
  description = "Enable the ECS deployment circuit breaker"
  type        = bool
  default     = true
}

variable "deployment_circuit_breaker_rollback" {
  description = "Automatically roll back failed deployments (only used when the circuit breaker is enabled)"
  type        = bool
  default     = true
}

####################################
# Ports
####################################

variable "backend_container_port" {
  description = "Backend container port"
  type        = number
  default     = 3001
}

variable "frontend_container_port" {
  description = "Frontend container port"
  type        = number
  default     = 3000
}

####################################
# Load Balancer / Logs
####################################

variable "backend_target_group_arn" {
  description = "Backend ALB target group ARN (output of the alb module)"
  type        = string
}

variable "frontend_target_group_arn" {
  description = "Frontend ALB target group ARN (output of the alb module)"
  type        = string
}

variable "backend_log_group_name" {
  description = "CloudWatch log group name for the backend (output of the monitoring module)"
  type        = string
  default     = "/ecs/cloudops-backend"
}

variable "frontend_log_group_name" {
  description = "CloudWatch log group name for the frontend (output of the monitoring module)"
  type        = string
  default     = "/ecs/cloudops-frontend"
}

####################################
# IAM
####################################

variable "task_execution_role_arn" {
  description = "ECS task execution role ARN (ECR pull, CloudWatch logs, secrets). Empty string falls back to the Learner Lab LabRole"
  type        = string
  default     = ""
}

variable "task_role_arn" {
  description = "ECS task role ARN (application AWS permissions). Empty string falls back to the Learner Lab LabRole"
  type        = string
  default     = ""
}

####################################
# Application configuration & secrets
####################################

variable "backend_environment" {
  description = "Extra non-secret environment variables for the backend container (overrides defaults)"
  type        = map(string)
  default     = {}
}

variable "frontend_environment" {
  description = "Extra non-secret environment variables for the frontend container (overrides defaults)"
  type        = map(string)
  default     = {}
}

variable "backend_secrets" {
  description = "Map of backend secret environment variable name => Secrets Manager ARN / SSM parameter ARN (e.g. DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET). Values are never stored in Terraform"
  type        = map(string)
  default     = {}
}

variable "frontend_secrets" {
  description = "Map of frontend secret environment variable name => Secrets Manager ARN / SSM parameter ARN (e.g. NEXTAUTH_SECRET). Values are never stored in Terraform"
  type        = map(string)
  default     = {}
}

variable "backend_url" {
  description = "URL the frontend uses server-side to reach the backend API, e.g. http://<alb_dns_name>/api/v1. Sets BACKEND_URL on the frontend"
  type        = string
  default     = ""
}

variable "frontend_url" {
  description = "Public URL of the application, e.g. https://<cloudfront_domain> or http://<alb_dns_name>. Sets FRONTEND_URL on the backend (CORS) and NEXTAUTH_URL on the frontend"
  type        = string
  default     = ""
}

variable "public_api_url" {
  description = "API base URL exposed to the browser (NEXT_PUBLIC_API_URL). Must match the value baked at frontend image build time for client-side calls"
  type        = string
  default     = ""
}
