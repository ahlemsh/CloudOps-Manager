####################################
# CloudOps Manager - Main Terraform Configuration
####################################

locals {
  name_prefix = "${var.project_name}-${var.environment}"

  tags = merge(
    var.common_tags,
    {
      Environment = var.environment
      Terraform   = "true"
    }
  )
}

####################################
# Module 1: Network
####################################

module "network" {
  source = "./modules/network"

  project_name       = var.project_name
  environment        = var.environment
  vpc_cidr           = var.vpc_cidr
  availability_zones = var.availability_zones
  tags               = local.tags
}

####################################
# Module 2: Security Groups
####################################

module "security" {
  source = "./modules/security"

  project_name = var.project_name
  environment  = var.environment
  vpc_id       = module.network.vpc_id
  tags         = local.tags
}

####################################
# Module 3: ECS Cluster
####################################

module "ecs_cluster" {
  source = "./modules/ecs-cluster"

  project_name = var.project_name
  environment  = var.environment
  tags         = local.tags
}

####################################
# Module 4: ECS Auto Scaling Group
####################################

module "asg" {
  source = "./modules/asg"

  project_name          = var.project_name
  environment           = var.environment
  tags                  = local.tags
  cluster_name          = module.ecs_cluster.cluster_name
  public_subnet_ids     = module.network.public_subnet_ids
  ecs_security_group_id = module.security.ecs_security_group_id

  instance_type    = var.ecs_instance_type
  min_size         = var.asg_min_size
  max_size         = var.asg_max_size
  desired_capacity = var.asg_desired_capacity
}

####################################
# Module 5: ECS Services
####################################

module "ecs_services" {
  source = "./modules/ecs-services"

  project_name           = var.project_name
  environment            = var.environment
  tags                   = local.tags
  cluster_name           = module.ecs_cluster.cluster_name
  capacity_provider_name = module.asg.capacity_provider_name

  backend_repository_url    = var.backend_repository_url
  frontend_repository_url   = var.frontend_repository_url
  backend_target_group_arn  = var.backend_target_group_arn
  frontend_target_group_arn = var.frontend_target_group_arn

  backend_task_cpu     = var.backend_task_cpu
  backend_task_memory  = var.backend_task_memory
  frontend_task_cpu    = var.frontend_task_cpu
  frontend_task_memory = var.frontend_task_memory
}

