output "asg_name" {
  description = "Auto Scaling Group name"
  value       = aws_autoscaling_group.ecs.name
}

output "asg_arn" {
  description = "Auto Scaling Group ARN"
  value       = aws_autoscaling_group.ecs.arn
}

output "capacity_provider_name" {
  description = "ECS capacity provider name backed by the ASG"
  value       = aws_ecs_capacity_provider.asg.name
}

output "launch_template_id" {
  description = "Launch Template ID"
  value       = aws_launch_template.ecs.id
}

output "launch_template_latest_version" {
  description = "Latest Launch Template version"
  value       = aws_launch_template.ecs.latest_version
}

output "ami_id" {
  description = "ECS-optimized AMI ID used by the Launch Template"
  value       = data.aws_ami.ecs.id
}
