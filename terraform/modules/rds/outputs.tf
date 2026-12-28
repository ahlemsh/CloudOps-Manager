output "db_endpoint" {
  description = "RDS instance hostname (address only, without port). Use in DATABASE_URL: postgresql://<user>:<pass>@<endpoint>:<port>/<db>"
  value       = aws_db_instance.main.address
}

output "db_port" {
  description = "RDS instance port (PostgreSQL default: 5432)"
  value       = aws_db_instance.main.port
}

output "db_name" {
  description = "Database name"
  value       = aws_db_instance.main.db_name
}

output "db_identifier" {
  description = "RDS instance identifier"
  value       = aws_db_instance.main.identifier
}

output "db_arn" {
  description = "RDS instance ARN"
  value       = aws_db_instance.main.arn
}
