####################################
# CloudOps Manager - Application Load Balancer
####################################
# Internet-facing ALB on public subnets.
# Two target groups, type = "instance" (ECS bridge mode with hostPort = 0).
#
#
# Routing (HTTP 80):
#   /api/v1/*  → backend target group  (NestJS, prefix set in main.ts)
#   default    → frontend target group (Next.js)
#
# Health checks:
#   backend:  GET /api/v1/health → 200  (@Public, health.controller.ts)
#   frontend: GET /              → 307 (redirect to /login); matcher 200-399
####################################

locals {
  name_prefix = "${var.project_name}-${var.environment}"
}

####################################
# ALB
####################################

resource "aws_lb" "main" {
  name               = "${local.name_prefix}-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [var.alb_sg_id]
  subnets            = var.public_subnet_ids

  # Access logs disabled (no S3 bucket configured — Learner Lab)
  enable_deletion_protection = false

  tags = merge(
    var.tags,
    {
      Name = "${local.name_prefix}-alb"
    }
  )
}

####################################
# Target Groups
####################################

resource "aws_lb_target_group" "frontend" {
  name                 = "${local.name_prefix}-fe-tg"
  port                 = var.frontend_port
  protocol             = "HTTP"
  vpc_id               = var.vpc_id
  target_type          = "instance"
  deregistration_delay = var.deregistration_delay

  health_check {
    enabled             = true
    path                = var.frontend_health_check_path
    protocol            = "HTTP"
    matcher             = "200-399" # GET / → 307 redirect to /login (Next.js)
    interval            = var.health_check_interval
    timeout             = var.health_check_timeout
    healthy_threshold   = var.healthy_threshold
    unhealthy_threshold = var.unhealthy_threshold
  }

  tags = merge(
    var.tags,
    {
      Name      = "${local.name_prefix}-fe-tg"
      Component = "frontend"
    }
  )
}

resource "aws_lb_target_group" "backend" {
  name                 = "${local.name_prefix}-be-tg"
  port                 = var.backend_port
  protocol             = "HTTP"
  vpc_id               = var.vpc_id
  target_type          = "instance"
  deregistration_delay = var.deregistration_delay

  health_check {
    enabled             = true
    path                = var.backend_health_check_path
    protocol            = "HTTP"
    matcher             = "200" # GET /api/v1/health → 200 (@Public)
    interval            = var.health_check_interval
    timeout             = var.health_check_timeout
    healthy_threshold   = var.healthy_threshold
    unhealthy_threshold = var.unhealthy_threshold
  }

  tags = merge(
    var.tags,
    {
      Name      = "${local.name_prefix}-be-tg"
      Component = "backend"
    }
  )
}

####################################
# Listener HTTP 80
####################################

resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.main.arn
  port              = 80
  protocol          = "HTTP"

  # Default action: forward to frontend
  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.frontend.arn
  }

  tags = merge(
    var.tags,
    {
      Name = "${local.name_prefix}-http-listener"
    }
  )
}

####################################
# Listener Rule: /api/v1/* → backend
####################################
# Path prefix matches the global prefix set in apps/backend/src/main.ts:
#   app.setGlobalPrefix('api/v1')
# Covers all NestJS routes: /api/v1/health, /api/v1/auth/*, /api/v1/servers/*, etc.
####################################

resource "aws_lb_listener_rule" "backend_api" {
  listener_arn = aws_lb_listener.http.arn
  priority     = 10

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.backend.arn
  }

  condition {
    path_pattern {
      values = ["/api/v1/*"]
    }
  }

  tags = merge(
    var.tags,
    {
      Name = "${local.name_prefix}-backend-api-rule"
    }
  )
}
