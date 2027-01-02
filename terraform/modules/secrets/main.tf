####################################
# CloudOps Manager - Secrets Module
# Crée les enveloppes Secrets Manager avec chiffrement KMS.
# Les valeurs sont injectées en CLI (put-secret-value) après l'apply,
# jamais dans le code ni dans le state.
####################################

# KMS Key for encrypting secrets
resource "aws_kms_key" "secrets" {
  description             = "KMS key for encrypting CloudOps Manager secrets"
  deletion_window_in_days = 7
  enable_key_rotation     = true

  tags = merge(
    var.tags,
    {
      Name = "${var.project_name}-${var.environment}-secrets-key"
    }
  )
}

resource "aws_kms_alias" "secrets" {
  name          = "alias/${var.project_name}-${var.environment}-secrets"
  target_key_id = aws_kms_key.secrets.key_id
}

resource "aws_secretsmanager_secret" "lambda_api_key" {
  name                    = "${var.project_name}-${var.environment}/LAMBDA_API_KEY"
  kms_key_id              = aws_kms_key.secrets.id
  recovery_window_in_days = 0
  tags                    = var.tags
}

resource "aws_secretsmanager_secret" "database_url" {
  name                    = "${var.project_name}-${var.environment}/DATABASE_URL"
  kms_key_id              = aws_kms_key.secrets.id
  recovery_window_in_days = 0
  tags                    = var.tags
}

resource "aws_secretsmanager_secret" "jwt_secret" {
  name                    = "${var.project_name}-${var.environment}/JWT_SECRET"
  kms_key_id              = aws_kms_key.secrets.id
  recovery_window_in_days = 0
  tags                    = var.tags
}

resource "aws_secretsmanager_secret" "jwt_refresh_secret" {
  name                    = "${var.project_name}-${var.environment}/JWT_REFRESH_SECRET"
  kms_key_id              = aws_kms_key.secrets.id
  recovery_window_in_days = 0
  tags                    = var.tags
}

resource "aws_secretsmanager_secret" "nextauth_secret" {
  name                    = "${var.project_name}-${var.environment}/NEXTAUTH_SECRET"
  kms_key_id              = aws_kms_key.secrets.id
  recovery_window_in_days = 0
  tags                    = var.tags
}

resource "aws_secretsmanager_secret" "aws_access_key_id" {
  name                    = "${var.project_name}-${var.environment}/AWS_ACCESS_KEY_ID"
  kms_key_id              = aws_kms_key.secrets.id
  recovery_window_in_days = 0
  tags                    = var.tags
}

resource "aws_secretsmanager_secret" "aws_secret_access_key" {
  name                    = "${var.project_name}-${var.environment}/AWS_SECRET_ACCESS_KEY"
  kms_key_id              = aws_kms_key.secrets.id
  recovery_window_in_days = 0
  tags                    = var.tags
}

resource "aws_secretsmanager_secret" "aws_session_token" {
  name                    = "${var.project_name}-${var.environment}/AWS_SESSION_TOKEN"
  kms_key_id              = aws_kms_key.secrets.id
  recovery_window_in_days = 0
  tags                    = var.tags
}
