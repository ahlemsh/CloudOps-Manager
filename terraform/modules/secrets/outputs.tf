####################################
# CloudOps Manager - Secrets Module Outputs
# Format attendu par ecs-services : map(nom_variable_env => ARN)
####################################

output "kms_key_id" {
  description = "KMS Key ID for encrypting secrets"
  value       = aws_kms_key.secrets.id
}

output "kms_key_arn" {
  description = "KMS Key ARN for encrypting secrets"
  value       = aws_kms_key.secrets.arn
}

output "backend_secret_arns" {
  description = "Map of backend secret environment variable name => Secrets Manager ARN (DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET, LAMBDA_API_KEY)"
  value = {
    DATABASE_URL       = aws_secretsmanager_secret.database_url.arn
    JWT_SECRET         = aws_secretsmanager_secret.jwt_secret.arn
    JWT_REFRESH_SECRET = aws_secretsmanager_secret.jwt_refresh_secret.arn
    LAMBDA_API_KEY     = aws_secretsmanager_secret.lambda_api_key.arn
    # AWS credentials are in Secrets Manager but not loaded in ECS
    # (LabRole permission issues - credentials will be added via SSM or instance profile)
  }
}

output "aws_credentials_secret_arns" {
  description = "AWS credentials secret ARNs (stored but not loaded in ECS for now)"
  value = {
    AWS_ACCESS_KEY_ID     = aws_secretsmanager_secret.aws_access_key_id.arn
    AWS_SECRET_ACCESS_KEY = aws_secretsmanager_secret.aws_secret_access_key.arn
    AWS_SESSION_TOKEN     = aws_secretsmanager_secret.aws_session_token.arn
  }
}

output "frontend_secret_arns" {
  description = "Map of frontend secret environment variable name => Secrets Manager ARN (NEXTAUTH_SECRET)"
  value = {
    NEXTAUTH_SECRET = aws_secretsmanager_secret.nextauth_secret.arn
  }
}
