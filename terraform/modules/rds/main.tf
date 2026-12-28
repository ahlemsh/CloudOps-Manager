####################################
# CloudOps Manager - RDS PostgreSQL
####################################
# - Private subnets (database tier from network module), not publicly accessible.
# - Security group: only ECS tasks SG can reach port 5432 (set by security module).
# - Storage encrypted at rest.
# - skip_final_snapshot = true (Learner Lab: avoid orphaned snapshots on destroy).
# - Password via var.db_password (sensitive, TF_VAR_db_password).
#
# ⚠️  SECURITY NOTE: Terraform writes the master password in plain text to the
#     shared S3 tfstate (cloudops-tfstate-975050239361). Restrict bucket access
#     to the team. When AWS Secrets Manager becomes available in the lab, migrate
#     to manage_master_user_password = true and remove var.db_password.
####################################

locals {
  name_prefix = "${var.project_name}-${var.environment}"
  identifier  = "${local.name_prefix}-postgres"
}

resource "aws_db_instance" "main" {
  identifier = local.identifier

  # Engine
  engine         = "postgres"
  engine_version = var.postgres_version
  instance_class = var.instance_class

  # Storage
  allocated_storage = var.allocated_storage
  storage_type      = "gp2"
  storage_encrypted = true

  # Database
  db_name  = var.db_name
  username = var.db_username
  password = var.db_password

  # Network
  db_subnet_group_name   = var.db_subnet_group_name
  vpc_security_group_ids = [var.rds_sg_id]
  publicly_accessible    = false
  multi_az               = var.multi_az

  # Backups & maintenance
  backup_retention_period = var.backup_retention_period
  skip_final_snapshot     = true
  deletion_protection     = false

  # Performance Insights disabled (not supported on db.t3.micro in Learner Lab)
  performance_insights_enabled = false

  tags = merge(
    var.tags,
    {
      Name = local.identifier
    }
  )
}
