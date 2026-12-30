####################################
# CloudOps Manager - Monitoring Module Variables
####################################

variable "alert_email" {
  description = "Email address for SNS alarm notifications"
  type        = string
}

variable "asg_name" {
  description = "Auto Scaling Group name (output of the asg module: module.asg.asg_name)"
  type        = string
}

variable "alb_arn_suffix" {
  description = "ALB ARN suffix used as CloudWatch dimension (e.g. app/cloudops-dev-alb/xxx). Derive with split(\"loadbalancer/\", module.alb.alb_arn)[1]"
  type        = string
}

variable "target_group_arn_suffixes" {
  description = "Map of service name => target group ARN suffix used as CloudWatch dimension (e.g. { backend = \"targetgroup/cloudops-dev-be-tg/xxx\" })"
  type        = map(string)
}

variable "db_identifier" {
  description = "RDS instance identifier (output of the rds module: module.rds.db_identifier)"
  type        = string
}

variable "tags" {
  description = "Common tags applied to all resources"
  type        = map(string)
  default     = {}
}
