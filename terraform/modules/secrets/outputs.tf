####################################
# CloudOps Manager - Secrets Module Outputs
# Format attendu par ecs-services : map(nom_variable_env => ARN)
####################################

output "backend_secret_arns" {
  description = "Map of backend secret environment variable name => Secrets Manager ARN (DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET)"
  value = {
    DATABASE_URL       = aws_secretsmanager_secret.database_url.arn
    JWT_SECRET         = aws_secretsmanager_secret.jwt_secret.arn
    JWT_REFRESH_SECRET = aws_secretsmanager_secret.jwt_refresh_secret.arn
  }
}

output "frontend_secret_arns" {
  description = "Map of frontend secret environment variable name => Secrets Manager ARN (NEXTAUTH_SECRET)"
  value = {
    NEXTAUTH_SECRET = aws_secretsmanager_secret.nextauth_secret.arn
  }
}
