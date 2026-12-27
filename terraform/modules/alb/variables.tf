####################################
# CloudOps Manager - ALB Module Variables
####################################

variable "project_name" {
  description = "Project name (prefix for all resources)"
  type        = string
}

variable "environment" {
  description = "Environment name (dev/prod)"
  type        = string
}

variable "tags" {
  description = "Common tags applied to all resources"
  type        = map(string)
  default     = {}
}

variable "vpc_id" {
  description = "VPC ID (output of the network module)"
  type        = string
}

variable "public_subnet_ids" {
  description = "Public subnet IDs for the ALB (output of the network module)"
  type        = list(string)
}

variable "alb_sg_id" {
  description = "Security group ID for the ALB (output of the security module)"
  type        = string
}

variable "backend_port" {
  description = "Backend container port (ECS bridge: used in target group, not host port)"
  type        = number
  default     = 3001
}

variable "frontend_port" {
  description = "Frontend container port (ECS bridge: used in target group, not host port)"
  type        = number
  default     = 3000
}

variable "backend_health_check_path" {
  description = "Health check path for the backend target group. Must be a real route that returns 200."
  type        = string
  # GET /api/v1/health exists in health.controller.ts and is decorated @Public()
  default = "/api/v1/health"
}

variable "frontend_health_check_path" {
  description = <<-EOT
    Health check path for the frontend target group.
    GET / triggers a Next.js redirect("/login") which emits a 307.
    The matcher is set to "200-399" to accept redirects.
  EOT
  type        = string
  default     = "/"
}

variable "health_check_interval" {
  description = "Health check interval in seconds"
  type        = number
  default     = 30
}

variable "health_check_timeout" {
  description = "Health check timeout in seconds"
  type        = number
  default     = 5
}

variable "healthy_threshold" {
  description = "Number of consecutive successful health checks before marking healthy"
  type        = number
  default     = 2
}

variable "unhealthy_threshold" {
  description = "Number of consecutive failed health checks before marking unhealthy"
  type        = number
  default     = 3
}

variable "deregistration_delay" {
  description = "Seconds to wait before deregistering a target (drain time)"
  type        = number
  default     = 30
}
