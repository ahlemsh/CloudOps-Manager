####################################
# CloudOps Manager - Main Terraform Configuration
# Équipe: Ahlem, Wissem, Salah, Farah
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
# Module 1: Network (Ahlem)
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
# Module 2: Security Groups (Ahlem)
####################################

module "security" {
  source = "./modules/security"

  project_name = var.project_name
  environment  = var.environment
  vpc_id       = module.network.vpc_id
  vpc_cidr     = var.vpc_cidr
  tags         = local.tags
}

####################################
# Module 3: ECR Repositories (Salah)
####################################

module "ecr" {
  source = "./modules/ecr"

  project_name = var.project_name
  environment  = var.environment
  tags         = local.tags
}

####################################
# Module 4: RDS PostgreSQL (Salah)
####################################

module "rds" {
  source = "./modules/rds"

  project_name          = var.project_name
  environment           = var.environment
  vpc_id                = module.network.vpc_id
  db_subnet_ids         = module.network.database_subnet_ids
  db_security_group_id  = module.security.rds_security_group_id
  
  instance_class        = var.rds_instance_class
  allocated_storage     = var.rds_allocated_storage
  multi_az              = var.rds_multi_az
  
  db_name               = var.db_name
  db_username           = var.db_username
  db_password           = var.db_password
  
  tags                  = local.tags
}

####################################
# Module 5: Application Load Balancer (Salah)
####################################

module "alb" {
  source = "./modules/alb"

  project_name          = var.project_name
  environment           = var.environment
  vpc_id                = module.network.vpc_id
  public_subnet_ids     = module.network.public_subnet_ids
  alb_security_group_id = module.security.alb_security_group_id
  
  backend_port          = var.backend_port
  frontend_port         = var.frontend_port
  
  tags                  = local.tags
}

####################################
# Module 6: CloudWatch & Monitoring (Farah)
####################################

module "monitoring" {
  source = "./modules/monitoring"

  project_name = var.project_name
  environment  = var.environment
  tags         = local.tags
}

####################################
# Module 7: ECS Cluster (Wissem)
####################################

module "ecs_cluster" {
  source = "./modules/ecs-cluster"

  project_name = var.project_name
  environment  = var.environment
  tags         = local.tags
}

####################################
# Module 8: Auto Scaling Group (Wissem)
####################################

module "asg" {
  source = "./modules/asg"

  project_name          = var.project_name
  environment           = var.environment
  vpc_id                = module.network.vpc_id
  public_subnet_ids     = module.network.public_subnet_ids
  ecs_security_group_id = module.security.ecs_security_group_id
  
  ecs_cluster_name      = module.ecs_cluster.cluster_name
  instance_type         = var.ecs_instance_type
  min_size              = var.asg_min_size
  max_size              = var.asg_max_size
  desired_capacity      = var.asg_desired_capacity
  
  tags                  = local.tags
}

####################################
# Module 9: ECS Services (Wissem)
####################################

module "ecs_services" {
  source = "./modules/ecs-services"

  project_name         = var.project_name
  environment          = var.environment
  
  # ECS
  ecs_cluster_id       = module.ecs_cluster.cluster_id
  ecs_cluster_name     = module.ecs_cluster.cluster_name
  
  # Network
  private_subnet_ids   = module.network.private_subnet_ids
  ecs_security_group_id = module.security.ecs_security_group_id
  
  # ALB Target Groups
  backend_target_group_arn  = module.alb.backend_target_group_arn
  frontend_target_group_arn = module.alb.frontend_target_group_arn
  
  # ECR
  backend_image_url    = "${module.ecr.backend_repository_url}:latest"
  frontend_image_url   = "${module.ecr.frontend_repository_url}:latest"
  
  # Task Configuration
  backend_task_cpu     = var.backend_task_cpu
  backend_task_memory  = var.backend_task_memory
  frontend_task_cpu    = var.frontend_task_cpu
  frontend_task_memory = var.frontend_task_memory
  
  # Application Ports
  backend_port         = var.backend_port
  frontend_port        = var.frontend_port
  
  # CloudWatch
  log_group_backend    = module.monitoring.log_group_backend_name
  log_group_frontend   = module.monitoring.log_group_frontend_name
  
  # Environment Variables
  database_url         = "postgresql://${var.db_username}:${var.db_password}@${module.rds.db_endpoint}/${var.db_name}"
  jwt_secret           = var.jwt_secret
  jwt_refresh_secret   = var.jwt_refresh_secret
  nextauth_secret      = var.nextauth_secret
  
  tags                 = local.tags
  
  depends_on = [
    module.asg,
    module.rds
  ]
}
