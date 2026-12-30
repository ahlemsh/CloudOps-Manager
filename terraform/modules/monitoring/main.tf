####################################
# CloudOps Manager - Monitoring Module
# CloudWatch log groups, SNS alerts, metric alarms
####################################

####################################
# CloudWatch Log Groups
####################################

resource "aws_cloudwatch_log_group" "backend" {
  name              = "/ecs/cloudops-backend"
  retention_in_days = 7
  tags              = var.tags
}

resource "aws_cloudwatch_log_group" "frontend" {
  name              = "/ecs/cloudops-frontend"
  retention_in_days = 7
  tags              = var.tags
}

####################################
# SNS Topic & Email Subscription
####################################

resource "aws_sns_topic" "alerts" {
  name = "cloudops-alerts"
  tags = var.tags
}

resource "aws_sns_topic_subscription" "email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

####################################
# Alarm: ASG CPU > 80 %
####################################

resource "aws_cloudwatch_metric_alarm" "asg_cpu_high" {
  alarm_name          = "cloudops-asg-cpu-high"
  alarm_description   = "ASG average CPU exceeded 80 % for 5 minutes"
  namespace           = "AWS/EC2"
  metric_name         = "CPUUtilization"
  statistic           = "Average"
  period              = 300
  evaluation_periods  = 1
  threshold           = 80
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"

  dimensions = {
    AutoScalingGroupName = var.asg_name
  }

  alarm_actions = [aws_sns_topic.alerts.arn]
  ok_actions    = [aws_sns_topic.alerts.arn]
  tags          = var.tags
}

####################################
# Alarm: UnHealthyHostCount > 0 (per target group)
####################################

resource "aws_cloudwatch_metric_alarm" "unhealthy_hosts" {
  for_each = var.target_group_arn_suffixes

  alarm_name          = "cloudops-${each.key}-unhealthy-hosts"
  alarm_description   = "One or more ${each.key} targets are unhealthy"
  namespace           = "AWS/ApplicationELB"
  metric_name         = "UnHealthyHostCount"
  statistic           = "Maximum"
  period              = 60
  evaluation_periods  = 1
  threshold           = 0
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"

  dimensions = {
    TargetGroup  = each.value
    LoadBalancer = var.alb_arn_suffix
  }

  alarm_actions = [aws_sns_topic.alerts.arn]
  ok_actions    = [aws_sns_topic.alerts.arn]
  tags          = var.tags
}

####################################
# Alarm: RDS CPU > 80 %
####################################

resource "aws_cloudwatch_metric_alarm" "rds_cpu_high" {
  alarm_name          = "cloudops-rds-cpu-high"
  alarm_description   = "RDS average CPU exceeded 80 % for 5 minutes"
  namespace           = "AWS/RDS"
  metric_name         = "CPUUtilization"
  statistic           = "Average"
  period              = 300
  evaluation_periods  = 1
  threshold           = 80
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"

  dimensions = {
    DBInstanceIdentifier = var.db_identifier
  }

  alarm_actions = [aws_sns_topic.alerts.arn]
  ok_actions    = [aws_sns_topic.alerts.arn]
  tags          = var.tags
}
