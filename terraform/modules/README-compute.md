# CloudOps Manager — Modules compute (Wissem)

Périmètre : **ECS sur EC2 + Auto Scaling Group + Task Definitions / Services**.
Branche : `feature/aws-compute` (part de `feature/aws-deployment`).

## Modules livrés

| Module | Fichiers | Ressources |
|--------|----------|------------|
| `modules/ecs-cluster` | `main.tf`, `variables.tf`, `outputs.tf` | `aws_ecs_cluster` (`cloudops-<env>-cluster`) |
| `modules/asg` | `main.tf`, `variables.tf`, `outputs.tf`, `user-data.sh` | `aws_launch_template`, `aws_autoscaling_group` (min 2 / desired 2 / max 3), `aws_ecs_capacity_provider`, `aws_ecs_cluster_capacity_providers` |
| `modules/ecs-services` | `main.tf`, `variables.tf`, `outputs.tf` | 2 × `aws_ecs_task_definition` (backend NestJS, frontend Next.js), 2 × `aws_ecs_service` |

Détails d'implémentation :

- **AMI** : Amazon Linux 2023 ECS-optimized résolue via SSM (`/aws/service/ecs/optimized-ami/amazon-linux-2023/recommended/image_id`), surchargeable avec `ami_id`.
- **User-data** : `user-data.sh` écrit `ECS_CLUSTER=<cluster>` et `ECS_ENABLE_CONTAINER_METADATA=true` dans `/etc/ecs/ecs.config`, puis active/redémarre l'agent ECS.
- **Instance** : `t3.micro`, IP publique, `LabInstanceProfile` par défaut (`iam_instance_profile_name`), key pair `vockey` par défaut (`key_name`, chaîne vide pour désactiver), volume root gp3 30 Go chiffré, IMDSv2 obligatoire (`http_tokens = required`).
- **Placement** : mode réseau `bridge`, ports hôtes dynamiques (`hostPort = 0`), `distinctInstance` pour que chaque tâche d'un service tourne sur une instance différente.
- **Déploiement** : `minimum_healthy_percent = 50`, `maximum_percent = 100`, circuit breaker avec rollback activés par défaut.
- **Logs** : driver `awslogs` vers les log groups fournis par le module monitoring (`/ecs/cloudops-backend`, `/ecs/cloudops-frontend` par défaut).
- **Secrets** : passés en `map(string)` `nom_env => ARN Secrets Manager/SSM` (`backend_secrets`, `frontend_secrets`) — aucune valeur de secret dans Terraform.
- **Rôles IAM** : `task_execution_role_arn` et `task_role_arn` sont des inputs ; si vides, fallback sur `arn:aws:iam::<account>:role/LabRole` (seul rôle disponible en Learner Lab).
- **Capacity provider** : `cloudops-<env>-cp-asg`, associé au cluster comme stratégie par défaut ; le scaling managé ECS est désactivable (désactivé par défaut, `enable_managed_scaling = true` pour l'activer, service-linked role requis).

## Câblage dans `terraform/main.tf` (à intégrer par Ahlem)

```hcl
module "ecs_cluster" {
  source = "./modules/ecs-cluster"

  project_name = var.project_name
  environment  = var.environment
  tags         = local.tags
}

module "asg" {
  source = "./modules/asg"

  project_name           = var.project_name
  environment            = var.environment
  tags                   = local.tags
  cluster_name           = module.ecs_cluster.cluster_name
  public_subnet_ids      = module.network.public_subnet_ids
  ecs_security_group_id  = module.security.ecs_security_group_id
  instance_type          = var.ecs_instance_type
  min_size               = var.asg_min_size
  max_size               = var.asg_max_size
  desired_capacity       = var.asg_desired_capacity
  iam_instance_profile_name = "LabInstanceProfile"
  key_name               = "vockey"
}

module "ecs_services" {
  source = "./modules/ecs-services"

  project_name            = var.project_name
  environment             = var.environment
  tags                    = local.tags
  cluster_name            = module.ecs_cluster.cluster_name
  capacity_provider_name  = module.asg.capacity_provider_name

  backend_repository_url  = module.ecr.backend_repository_url
  frontend_repository_url = module.ecr.frontend_repository_url
  image_tag               = "latest" # ou SHA du commit publié par le CI

  backend_target_group_arn  = module.alb.backend_target_group_arn
  frontend_target_group_arn = module.alb.frontend_target_group_arn

  backend_log_group_name  = module.monitoring.log_group_backend_name
  frontend_log_group_name = module.monitoring.log_group_frontend_name

  backend_task_cpu     = var.backend_task_cpu
  backend_task_memory  = var.backend_task_memory
  frontend_task_cpu    = var.frontend_task_cpu
  frontend_task_memory = var.frontend_task_memory

  backend_url    = "http://${module.alb.alb_dns_name}/api/v1"
  frontend_url   = "http://${module.alb.alb_dns_name}" # ou URL CloudFront une fois le module cdn disponible
  public_api_url = "http://${module.alb.alb_dns_name}/api/v1"

  # Fournis par le module IAM / secrets (Farah, Ahlem) :
  # task_execution_role_arn = module.iam.ecs_execution_role_arn
  # task_role_arn           = module.iam.ecs_task_role_arn
  # backend_secrets = {
  #   DATABASE_URL       = "<ARN secret>"
  #   JWT_SECRET         = "<ARN secret>"
  #   JWT_REFRESH_SECRET = "<ARN secret>"
  # }
  # frontend_secrets = {
  #   NEXTAUTH_SECRET = "<ARN secret>"
  # }
}
```

Outputs à ajouter dans `terraform/outputs.tf` :

```hcl
output "ecs_service_names" {
  description = "ECS service names"
  value       = module.ecs_services.service_names
}

output "asg_name" {
  description = "ECS Auto Scaling Group name"
  value       = module.asg.asg_name
}
```

## Points de vigilance Learner Lab

- **Ordre de déploiement** : `ecr` doit exister et contenir les images (`backend` et `frontend`) avant que les services ECS puissent démarrer des tâches. Sinon les tâches restent en `PENDING` / boucle de pull.
- **Mémoire t3.micro** : 1 GiB de RAM par instance. Une tâche backend (400 Mo) + une tâche frontend (400 Mo) sur la **même** instance frôle la limite une fois l'agent ECS et le système pris en compte. On garde donc `desired_count = 1` par service (2 tâches au total) avec `distinctInstance` pour répartir sur les 2 instances. Vérifier avec `docker stats` / métriques CloudWatch avant toute montée à 2 tâches par service.
- **Rôle d'instance** : `LabInstanceProfile` doit exister (pré-créé en Learner Lab). Vérifier ses permissions ECS/ECR/CloudWatch avant l'apply ; ne pas présumer que `LabRole` ou `LabInstanceProfile` suffisent.
- **Provider OIDC indisponible** : le pipeline publie les images via credentials temporaires ; le service ECS se met à jour avec `aws ecs update-service --cluster <cluster> --service <service> --force-new-deployment` (le tag `latest` reste mutable si le CI ne pousse pas de nouveau tag).
- **`latest` vs SHA** : `image_tag` est une variable de module ; pour un déploiement immuable, passer le SHA du commit produit par le CI.
- **Secrets** : si Secrets Manager n'est pas autorisé dans le compte, utiliser SSM Parameter Store (`SecureString`) et passer les ARN dans les maps `*_secrets`.
- **Health checks** : le backend exécute `npx prisma migrate deploy` au démarrage (CMD du Dockerfile) ; la grâce ECS est à 60 s par défaut (`health_check_grace_period_seconds`). Le target group backend doit sonder `/api/v1/health`.
- **URLs** : `BACKEND_URL` côté frontend (appels SSR/NextAuth) doit pointer vers l'ALB ou CloudFront avec le suffixe `/api/v1` ; `FRONTEND_URL` côté backend sert au CORS ; `NEXTAUTH_URL` doit correspondre à l'URL publique réellement utilisée par le navigateur.

## Vérifications effectuées

```bash
terraform fmt -check -recursive terraform/modules
# validation de chaque module isolément : terraform init -backend=false && terraform validate
```

À faire une fois les credentials Learner Lab renouvelés et les modules des autres membres fusionnés :

1. `terraform init` / `terraform plan` depuis `terraform/` (ou répertoire `infra` selon l'arborescence retenue).
2. Après apply : `aws ecs describe-clusters --clusters cloudops-<env>-cluster` → `registeredContainerInstancesCount = 2`.
3. `aws ecs describe-services --cluster cloudops-<env>-cluster --services cloudops-<env>-backend cloudops-<env>-frontend` → `runningCount = 1` et `deployments[].rolloutState = COMPLETED`.
4. Logs visibles dans `/ecs/cloudops-backend` et `/ecs/cloudops-frontend` (CloudWatch).
5. Test de remplacement d'instance : terminer une instance EC2 de l'ASG → l'ASG en recrée une, elle rejoint le cluster, ECS replace la tâche.
6. Destructions : `terraform destroy` en fin de démo (le bucket de state est conservé).
