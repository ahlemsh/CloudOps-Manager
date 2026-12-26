####################################
# CloudOps Manager - EC2 Auto Scaling Group for ECS
####################################

data "aws_ssm_parameter" "ecs_ami" {
  name = var.ecs_ami_ssm_parameter
}

locals {
  name_prefix            = "${var.project_name}-${var.environment}"
  base_ami_id            = var.ami_id != "" ? var.ami_id : data.aws_ssm_parameter.ecs_ami.value
  capacity_provider_name = "${local.name_prefix}-cp-asg"
}

# Resolve the root device name of the selected ECS-optimized AMI so the
# launch template block device mapping always targets the right device.
data "aws_ami" "ecs" {
  most_recent = true
  owners      = ["amazon"]

  filter {
    name   = "image-id"
    values = [local.base_ami_id]
  }
}

resource "aws_launch_template" "ecs" {
  name_prefix   = "${local.name_prefix}-ecs-"
  image_id      = data.aws_ami.ecs.id
  instance_type = var.instance_type
  key_name      = var.key_name != "" ? var.key_name : null

  vpc_security_group_ids = [var.ecs_security_group_id]

  iam_instance_profile {
    name = var.iam_instance_profile_name
  }

  user_data = base64encode(
    templatefile("${path.module}/user-data.sh", {
      cluster_name = var.cluster_name
    })
  )

  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 2
  }

  monitoring {
    enabled = false
  }

  block_device_mappings {
    device_name = data.aws_ami.ecs.root_device_name

    ebs {
      volume_size           = var.root_volume_size
      volume_type           = "gp3"
      encrypted             = true
      delete_on_termination = true
    }
  }

  tag_specifications {
    resource_type = "instance"
    tags = merge(var.tags, {
      Name = "${local.name_prefix}-ecs-instance"
    })
  }

  tag_specifications {
    resource_type = "volume"
    tags = merge(var.tags, {
      Name = "${local.name_prefix}-ecs-volume"
    })
  }

  tags = merge(
    var.tags,
    {
      Name = "${local.name_prefix}-ecs-launch-template"
    }
  )

  update_default_version = true
}

resource "aws_autoscaling_group" "ecs" {
  name                = "${local.name_prefix}-ecs-asg"
  vpc_zone_identifier = var.public_subnet_ids

  min_size         = var.min_size
  max_size         = var.max_size
  desired_capacity = var.desired_capacity

  health_check_type         = "EC2"
  health_check_grace_period = var.health_check_grace_period

  launch_template {
    id      = aws_launch_template.ecs.id
    version = aws_launch_template.ecs.latest_version
  }

  dynamic "tag" {
    for_each = merge(var.tags, {
      Name = "${local.name_prefix}-ecs-instance"
    })
    content {
      key                 = tag.key
      value               = tag.value
      propagate_at_launch = true
    }
  }
}

resource "aws_ecs_capacity_provider" "asg" {
  name = local.capacity_provider_name

  auto_scaling_group_provider {
    auto_scaling_group_arn         = aws_autoscaling_group.ecs.arn
    managed_termination_protection = var.enable_managed_scaling && var.enable_managed_termination_protection ? "ENABLED" : "DISABLED"

    dynamic "managed_scaling" {
      for_each = var.enable_managed_scaling ? [1] : []
      content {
        maximum_scaling_step_size = var.maximum_scaling_step_size
        minimum_scaling_step_size = var.minimum_scaling_step_size
        status                    = "ENABLED"
        target_capacity           = var.target_capacity
      }
    }
  }

  tags = merge(
    var.tags,
    {
      Name = local.capacity_provider_name
    }
  )
}

resource "aws_ecs_cluster_capacity_providers" "main" {
  cluster_name       = var.cluster_name
  capacity_providers = [aws_ecs_capacity_provider.asg.name]

  default_capacity_provider_strategy {
    capacity_provider = aws_ecs_capacity_provider.asg.name
    base              = 1
    weight            = 1
  }
}
