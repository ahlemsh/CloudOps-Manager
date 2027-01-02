 
# CloudOps Manager - Main Terraform Configuration
 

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

 
# Module 1: Network
 

module "network" {
  source = "./modules/network"

  project_name       = var.project_name
  environment        = var.environment
  vpc_cidr           = var.vpc_cidr
  availability_zones = var.availability_zones
  tags               = local.tags
}

 
# Module 2: Security Groups
 

module "security" {
  source = "./modules/security"

  project_name = var.project_name
  environment  = var.environment
  vpc_id       = module.network.vpc_id
  tags         = local.tags
}

 
# Module 3: ECS Cluster
 

module "ecs_cluster" {
  source = "./modules/ecs-cluster"

  project_name              = var.project_name
  environment               = var.environment
  enable_container_insights = false
  tags                      = local.tags
}

 
# Module 4: ECS Auto Scaling Group
 

module "asg" {
  source = "./modules/asg"

  project_name          = var.project_name
  environment           = var.environment
  cluster_name          = module.ecs_cluster.cluster_name
  public_subnet_ids     = module.network.public_subnet_ids
  ecs_security_group_id = module.security.ecs_security_group_id
  instance_type         = var.ecs_instance_type
  min_size              = var.asg_min_size
  max_size              = var.asg_max_size
  desired_capacity      = var.asg_desired_capacity
  tags                  = local.tags
}


 
# Module 5: Secrets Manager + KMS (avant ECS)
 

module "secrets" {
  source = "./modules/secrets"

  project_name = var.project_name
  environment  = var.environment
  tags         = local.tags
}

 
# Module 6: ECS Services
 

module "ecs_services" {
  source = "./modules/ecs-services"

  project_name           = var.project_name
  environment            = var.environment
  tags                   = local.tags
  cluster_name           = module.ecs_cluster.cluster_name
  capacity_provider_name = module.asg.capacity_provider_name

  backend_repository_url    = module.ecr.backend_repository_url
  frontend_repository_url   = module.ecr.frontend_repository_url
  backend_target_group_arn  = module.alb.backend_target_group_arn
  frontend_target_group_arn = module.alb.frontend_target_group_arn

  backend_task_cpu     = var.backend_task_cpu
  backend_task_memory  = var.backend_task_memory
  frontend_task_cpu    = var.frontend_task_cpu
  frontend_task_memory = var.frontend_task_memory

  backend_log_group_name  = module.monitoring.log_group_backend_name
  frontend_log_group_name = module.monitoring.log_group_frontend_name

  # Use Secrets Manager instead of plaintext environment variables
  backend_secrets = module.secrets.backend_secret_arns
  frontend_secrets = module.secrets.frontend_secret_arns

  # Note: For demo, we keep some non-sensitive values in environment
  # In production, move all sensitive data to Secrets Manager
  backend_environment = {}
  frontend_environment = {}
  
  # Use ALB direct access (CloudFront will be added later)
  frontend_url = "http://${module.alb.alb_dns_name}"
  backend_url  = "http://${module.alb.alb_dns_name}/api/v1"
  public_api_url = "http://${module.alb.alb_dns_name}/api"

  deployment_minimum_healthy_percent = 0  # For demo with limited t3.micro capacity
}


 
# Module 6: ECR Repositories
 

module "ecr" {
  source = "./modules/ecr"

  project_name = var.project_name
  environment  = var.environment
  tags         = local.tags
}

 
# Module 7: Application Load Balancer
 

module "alb" {
  source = "./modules/alb"

  project_name      = var.project_name
  environment       = var.environment
  vpc_id            = module.network.vpc_id
  public_subnet_ids = module.network.public_subnet_ids
  alb_sg_id         = module.security.alb_security_group_id
  backend_port      = var.backend_port
  frontend_port     = var.frontend_port
  tags              = local.tags
}

 
# Module 8: RDS PostgreSQL   
 

module "rds" {
  source = "./modules/rds"

  project_name         = var.project_name
  environment          = var.environment
  db_subnet_group_name = module.network.db_subnet_group_name
  rds_sg_id            = module.security.rds_security_group_id
  db_name              = var.db_name
  db_username          = var.db_username
  db_password          = var.db_password
  instance_class       = var.rds_instance_class
  allocated_storage    = var.rds_allocated_storage
  multi_az             = var.rds_multi_az
  tags                 = local.tags
}

   
# Module 9: Lambda Functions (Serverless)
# TEMPORAIREMENT COMMENTÉ - Problème avec Learner Lab S3 Object Lock API
   

# module "lambda" {
#   source = "./modules/lambda"
#
#   project_name    = var.project_name
#   environment     = var.environment
#   aws_region      = var.aws_region
#   lambda_role_arn = "arn:aws:iam::${var.aws_account_id}:role/LabRole"
#   rds_endpoint    = module.rds.db_endpoint
#   database_url    = "postgresql://${urlencode(var.db_username)}:${urlencode(var.db_password)}@${module.rds.db_endpoint}:${module.rds.db_port}/${var.db_name}?sslmode=require"
#   tags            = local.tags
# }

 
# Module 10: Monitoring
 

moved {
  from = aws_cloudwatch_log_group.backend
  to   = module.monitoring.aws_cloudwatch_log_group.backend
}

moved {
  from = aws_cloudwatch_log_group.frontend
  to   = module.monitoring.aws_cloudwatch_log_group.frontend
}

module "monitoring" {
  source = "./modules/monitoring"

  alert_email    = var.alert_email
  asg_name       = module.asg.asg_name
  alb_arn_suffix = split("loadbalancer/", module.alb.alb_arn)[1]
  target_group_arn_suffixes = {
    backend  = element(split(":", module.alb.backend_target_group_arn), 5)
    frontend = element(split(":", module.alb.frontend_target_group_arn), 5)
  }
  db_identifier = module.rds.db_identifier
  tags          = local.tags
}
