output "alb_dns_name" {
  description = "ALB DNS name (public entry point). Use as FRONTEND_URL and to build NEXT_PUBLIC_API_URL."
  value       = aws_lb.main.dns_name
}

output "alb_arn" {
  description = "ALB ARN"
  value       = aws_lb.main.arn
}

output "alb_zone_id" {
  description = "ALB canonical hosted zone ID (for Route 53 alias records)"
  value       = aws_lb.main.zone_id
}

output "backend_target_group_arn" {
  description = "Backend target group ARN. Pass to ecs-services module as backend_target_group_arn."
  value       = aws_lb_target_group.backend.arn
}

output "frontend_target_group_arn" {
  description = "Frontend target group ARN. Pass to ecs-services module as frontend_target_group_arn."
  value       = aws_lb_target_group.frontend.arn
}

output "http_listener_arn" {
  description = "HTTP listener ARN (port 80)"
  value       = aws_lb_listener.http.arn
}
