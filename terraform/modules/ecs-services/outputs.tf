output "service_names" {
  description = "Names of the ECS services"
  value = [
    aws_ecs_service.backend.name,
    aws_ecs_service.frontend.name,
  ]
}

output "backend_service_name" {
  description = "Backend ECS service name"
  value       = aws_ecs_service.backend.name
}

output "frontend_service_name" {
  description = "Frontend ECS service name"
  value       = aws_ecs_service.frontend.name
}

output "backend_service_arn" {
  description = "Backend ECS service ARN"
  value       = aws_ecs_service.backend.arn
}

output "frontend_service_arn" {
  description = "Frontend ECS service ARN"
  value       = aws_ecs_service.frontend.arn
}

output "backend_task_definition_arn" {
  description = "Backend task definition ARN"
  value       = aws_ecs_task_definition.backend.arn
}

output "frontend_task_definition_arn" {
  description = "Frontend task definition ARN"
  value       = aws_ecs_task_definition.frontend.arn
}

output "backend_image" {
  description = "Backend image deployed (repository:tag)"
  value       = local.backend_image
}

output "frontend_image" {
  description = "Frontend image deployed (repository:tag)"
  value       = local.frontend_image
}
