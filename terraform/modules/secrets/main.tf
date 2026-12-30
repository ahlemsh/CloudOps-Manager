####################################
# CloudOps Manager - Secrets Module
# Crée les enveloppes Secrets Manager sans valeur.
# Les valeurs sont injectées en CLI (put-secret-value) après l'apply,
# jamais dans le code ni dans le state.
####################################

resource "aws_secretsmanager_secret" "database_url" {
  name                    = "cloudops/DATABASE_URL"
  recovery_window_in_days = 0
  tags                    = var.tags
}

resource "aws_secretsmanager_secret" "jwt_secret" {
  name                    = "cloudops/JWT_SECRET"
  recovery_window_in_days = 0
  tags                    = var.tags
}

resource "aws_secretsmanager_secret" "jwt_refresh_secret" {
  name                    = "cloudops/JWT_REFRESH_SECRET"
  recovery_window_in_days = 0
  tags                    = var.tags
}

resource "aws_secretsmanager_secret" "nextauth_secret" {
  name                    = "cloudops/NEXTAUTH_SECRET"
  recovery_window_in_days = 0
  tags                    = var.tags
}
