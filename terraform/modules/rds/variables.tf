####################################
# CloudOps Manager - RDS Module Variables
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

variable "db_subnet_group_name" {
  description = "DB subnet group name (output of the network module: module.network.db_subnet_group_name)"
  type        = string
}

variable "rds_sg_id" {
  description = "Security group ID for RDS (output of the security module: module.security.rds_security_group_id)"
  type        = string
}

variable "db_name" {
  description = "PostgreSQL database name"
  type        = string
  default     = "cloudops_db"
}

variable "db_username" {
  description = "PostgreSQL master username"
  type        = string
  default     = "cloudops_admin"
}

variable "db_password" {
  description = <<-EOT
    PostgreSQL master password (sensitive). Provide via TF_VAR_db_password — never hardcode.
    WARNING: Terraform stores this value in plain text in the shared S3 tfstate file
    (cloudops-tfstate-975050239361). Restrict S3 bucket access to the team only.
    If Secrets Manager becomes available in the Learner Lab, migrate to
    manage_master_user_password = true and remove this variable.
  EOT
  type        = string
  sensitive   = true
}

variable "instance_class" {
  description = "RDS instance class. db.t3.micro is the smallest available in us-east-1 for PostgreSQL."
  type        = string
  default     = "db.t3.micro"
}

variable "allocated_storage" {
  description = "Allocated storage in GB (minimum 20 for PostgreSQL)"
  type        = number
  default     = 20
}

variable "multi_az" {
  description = <<-EOT
    Enable Multi-AZ deployment. False by default to stay within Learner Lab budget.
    Signal to Farah (monitoring) if this is changed: failover behaviour affects alert thresholds.
  EOT
  type        = bool
  default     = false
}

variable "postgres_version" {
  description = "PostgreSQL major version"
  type        = string
  default     = "15"
}

variable "backup_retention_period" {
  description = "Number of days to retain automated backups (0 disables backups)"
  type        = number
  default     = 0
}
