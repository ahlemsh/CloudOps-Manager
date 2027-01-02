####################################
# CloudOps Manager - ECS Task Definitions & Services
####################################

data "aws_region" "current" {}

data "aws_caller_identity" "current" {}

locals {
  name_prefix = "${var.project_name}-${var.environment}"

  # In Learner Lab the only usable role is LabRole. A dedicated task
  # execution role / task role can be passed from the IAM module instead.
  execution_role_arn = var.task_execution_role_arn != "" ? var.task_execution_role_arn : "arn:aws:iam::${data.aws_caller_identity.current.account_id}:role/LabRole"
  task_role_arn      = var.task_role_arn != "" ? var.task_role_arn : "arn:aws:iam::${data.aws_caller_identity.current.account_id}:role/LabRole"

  backend_container_name  = "backend"
  frontend_container_name = "frontend"

  backend_image  = "${var.backend_repository_url}:${var.image_tag}"
  frontend_image = "${var.frontend_repository_url}:${var.image_tag}"

  backend_environment = merge(
    {
      NODE_ENV   = "production"
      PORT       = tostring(var.backend_container_port)
      AWS_REGION = "us-east-1"
    },
    var.frontend_url != "" ? { FRONTEND_URL = var.frontend_url } : {},
    var.backend_environment,
  )

  frontend_environment = merge(
    {
      NODE_ENV = "production"
      PORT     = tostring(var.frontend_container_port)
      HOSTNAME = "0.0.0.0"
    },
    var.backend_url != "" ? { BACKEND_URL = var.backend_url } : {},
    var.frontend_url != "" ? { NEXTAUTH_URL = var.frontend_url } : {},
    var.public_api_url != "" ? { NEXT_PUBLIC_API_URL = var.public_api_url } : {},
    var.frontend_environment,
  )

  backend_container_definition = merge(
    {
      name      = local.backend_container_name
      image     = local.backend_image
      essential = true
      cpu       = var.backend_task_cpu
      memory    = var.backend_task_memory
      portMappings = [
        {
          containerPort = var.backend_container_port
          hostPort      = 0
          protocol      = "tcp"
        }
      ]
      environment = [
        for key, value in local.backend_environment : { name = key, value = tostring(value) }
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = var.backend_log_group_name
          "awslogs-region"        = data.aws_region.current.name
          "awslogs-stream-prefix" = "ecs"
        }
      }
    },
    length(var.backend_secrets) > 0 ? {
      secrets = [
        for key, value_from in var.backend_secrets : { name = key, valueFrom = value_from }
      ]
    } : {},
  )

  frontend_container_definition = merge(
    {
      name      = local.frontend_container_name
      image     = local.frontend_image
      essential = true
      cpu       = var.frontend_task_cpu
      memory    = var.frontend_task_memory
      portMappings = [
        {
          containerPort = var.frontend_container_port
          hostPort      = 0
          protocol      = "tcp"
        }
      ]
      environment = [
        for key, value in local.frontend_environment : { name = key, value = tostring(value) }
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = var.frontend_log_group_name
          "awslogs-region"        = data.aws_region.current.name
          "awslogs-stream-prefix" = "ecs"
        }
      }
    },
    length(var.frontend_secrets) > 0 ? {
      secrets = [
        for key, value_from in var.frontend_secrets : { name = key, valueFrom = value_from }
      ]
    } : {},
  )
}

####################################
# Backend Task Definition & Service
####################################

resource "aws_ecs_task_definition" "backend" {
  family                   = "${local.name_prefix}-backend"
  requires_compatibilities = ["EC2"]
  network_mode             = "bridge"
  cpu                      = tostring(var.backend_task_cpu)
  memory                   = tostring(var.backend_task_memory)
  execution_role_arn       = local.execution_role_arn
  task_role_arn            = local.task_role_arn
  container_definitions    = jsonencode([local.backend_container_definition])

  tags = merge(
    var.tags,
    {
      Name = "${local.name_prefix}-backend-task"
    }
  )
}

resource "aws_ecs_service" "backend" {
  name            = "${local.name_prefix}-backend"
  cluster         = var.cluster_name
  task_definition = aws_ecs_task_definition.backend.arn
  desired_count   = var.backend_desired_count

  capacity_provider_strategy {
    capacity_provider = var.capacity_provider_name
    base              = 1
    weight            = 1
  }

  deployment_minimum_healthy_percent = var.deployment_minimum_healthy_percent
  deployment_maximum_percent         = var.deployment_maximum_healthy_percent
  health_check_grace_period_seconds  = var.health_check_grace_period_seconds

  dynamic "placement_constraints" {
    for_each = var.distinct_instance_placement ? [1] : []
    content {
      type = "distinctInstance"
    }
  }

  load_balancer {
    target_group_arn = var.backend_target_group_arn
    container_name   = local.backend_container_name
    container_port   = var.backend_container_port
  }

  dynamic "deployment_circuit_breaker" {
    for_each = var.enable_deployment_circuit_breaker ? [1] : []
    content {
      enable   = true
      rollback = var.deployment_circuit_breaker_rollback
    }
  }

  tags = merge(
    var.tags,
    {
      Name = "${local.name_prefix}-backend-service"
    }
  )
}

####################################
# Frontend Task Definition & Service
####################################

resource "aws_ecs_task_definition" "frontend" {
  family                   = "${local.name_prefix}-frontend"
  requires_compatibilities = ["EC2"]
  network_mode             = "bridge"
  cpu                      = tostring(var.frontend_task_cpu)
  memory                   = tostring(var.frontend_task_memory)
  execution_role_arn       = local.execution_role_arn
  task_role_arn            = local.task_role_arn
  container_definitions    = jsonencode([local.frontend_container_definition])

  tags = merge(
    var.tags,
    {
      Name = "${local.name_prefix}-frontend-task"
    }
  )
}

resource "aws_ecs_service" "frontend" {
  name            = "${local.name_prefix}-frontend"
  cluster         = var.cluster_name
  task_definition = aws_ecs_task_definition.frontend.arn
  desired_count   = var.frontend_desired_count

  capacity_provider_strategy {
    capacity_provider = var.capacity_provider_name
    base              = 1
    weight            = 1
  }

  deployment_minimum_healthy_percent = var.deployment_minimum_healthy_percent
  deployment_maximum_percent         = var.deployment_maximum_healthy_percent
  health_check_grace_period_seconds  = var.health_check_grace_period_seconds

  dynamic "placement_constraints" {
    for_each = var.distinct_instance_placement ? [1] : []
    content {
      type = "distinctInstance"
    }
  }

  load_balancer {
    target_group_arn = var.frontend_target_group_arn
    container_name   = local.frontend_container_name
    container_port   = var.frontend_container_port
  }

  dynamic "deployment_circuit_breaker" {
    for_each = var.enable_deployment_circuit_breaker ? [1] : []
    content {
      enable   = true
      rollback = var.deployment_circuit_breaker_rollback
    }
  }

  tags = merge(
    var.tags,
    {
      Name = "${local.name_prefix}-frontend-service"
    }
  )
}
