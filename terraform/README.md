# CloudOps Manager - Infrastructure Terraform

Infrastructure as Code pour déployer CloudOps Manager sur AWS avec ECS EC2, Auto Scaling Group, RDS PostgreSQL, ALB et monitoring.

## 🏗️ Architecture

- **VPC**: 2 Availability Zones (us-east-1a, us-east-1b)
- **Compute**: ECS on EC2 (t3.micro) + Auto Scaling Group
- **Load Balancer**: Application Load Balancer (ALB)
- **Database**: RDS PostgreSQL (t3.micro, Single-AZ)
- **Registry**: Amazon ECR (2 repositories)
- **Monitoring**: CloudWatch + SNS

## 📁 Structure

```
terraform/
├── main.tf              # Orchestration principale
├── providers.tf         # Configuration AWS provider
├── variables.tf         # Toutes les variables
├── outputs.tf           # Outputs exposés
├── backend.tf           # Backend S3 pour state
├── terraform.tfvars.example  # Template de configuration
└── modules/
    ├── network/         # VPC, subnets, routes
    ├── security/        # Security Groups
    ├── ecr/            # ECR repositories
    ├── rds/            # RDS PostgreSQL
    ├── alb/            # Application Load Balancer
    ├── monitoring/      # CloudWatch, SNS
    ├── ecs-cluster/     # ECS Cluster
    ├── asg/            # Auto Scaling Group
    └── ecs-services/    # ECS Services et Tasks
```

## 🚀 Démarrage rapide

### 1. Prérequis

- AWS CLI configuré avec credentials Learner Lab
- Terraform >= 1.0
- Docker installé

### 2. Créer le backend S3

```powershell
.\scripts\setup-s3-backend.ps1
```

### 3. Créer votre fichier de configuration

```powershell
# Copier le template
cp terraform\terraform.tfvars.example terraform\terraform.tfvars

# Éditer et remplir les valeurs:
# - aws_account_id (obtenir via: aws sts get-caller-identity)
# - db_password
# - jwt_secret, jwt_refresh_secret, nextauth_secret
```

### 4. Déployer l'infrastructure

```powershell
# Plan
cd terraform
terraform init
terraform plan

# Apply
terraform apply
```

Ou utiliser le script automatisé :

```powershell
.\scripts\deploy.ps1
```

### 5. Pusher les images Docker vers ECR

```powershell
.\scripts\push-to-ecr.ps1
```

### 6. Accéder à l'application

```powershell
cd terraform
terraform output application_url
# Ouvrir l'URL dans le navigateur
```

## 🔧 Commandes utiles

### Vérifier le plan sans apply
```powershell
terraform plan
```

### Détruire l'infrastructure
```powershell
terraform destroy

# Ou avec le script
.\scripts\deploy.ps1 -Destroy
```

### Voir les outputs
```powershell
terraform output
terraform output -json
terraform output alb_dns_name
```

### Rafraîchir le state
```powershell
terraform refresh
```

## 📊 Coûts estimés (par mois)

| Service | Configuration | Coût mensuel |
|---------|--------------|--------------|
| EC2 (2× t3.micro) | 2 instances | $7-10 |
| RDS (t3.micro) | Single-AZ, 20GB | $12-15 |
| ALB | Internet-facing | $16 |
| Data Transfer | 10GB sortant | $1 |
| CloudWatch | Logs + métriques | $2-3 |
| **Total** | | **~$38-45** |

Budget Learner Lab : $50/mois ✅

## ⚠️ Limitations Learner Lab

- **Pas d'OIDC**: Impossible de créer Identity Provider pour GitHub Actions
- **Credentials temporaires**: Expirent toutes les 4 heures
- **IAM restreint**: Utiliser `LabInstanceProfile` existant pour EC2
- **Pas de Multi-AZ**: Coûts trop élevés pour le budget
- **t3.micro only**: Seul type d'instance autorisé

## 🔐 Sécurité

### Secrets à ne JAMAIS committer

```
terraform.tfstate
terraform.tfstate.backup
.terraform/
*.tfvars (sauf .example)
*.pem
*.key
credentials.env
```

### Variables sensibles

Toutes les variables sensibles sont marquées `sensitive = true` :
- `db_password`
- `jwt_secret`
- `jwt_refresh_secret`
- `nextauth_secret`

## 👥 Répartition du travail

| Module | Responsable | Livrables |
|--------|-------------|-----------|
| network, security | Membre 1 | VPC, subnets, SG |
| ecs-cluster, asg, ecs-services | Membre 2 | Compute infrastructure |
| alb, rds, ecr | Membre 3 | Services & database |
| monitoring | Membre 4 | CloudWatch, SNS, docs |

## 🐛 Troubleshooting

### Error: "No valid credential sources found"
```powershell
# Renouveler les credentials depuis Learner Lab
export AWS_ACCESS_KEY_ID="ASIAxxxxxxxxx"
export AWS_SECRET_ACCESS_KEY="xxxxxxxxx"
export AWS_SESSION_TOKEN="xxxxxxxxx"
```

### Error: "Bucket does not exist"
```powershell
# Créer le bucket S3 pour le state
.\scripts\setup-s3-backend.ps1
```

### ECS tasks ne démarrent pas
```powershell
# Vérifier les logs CloudWatch
aws logs tail /ecs/cloudops-backend --follow

# Vérifier le status des tasks
aws ecs describe-tasks --cluster cloudops-prod-cluster --tasks <task-id>
```

### Images ECR non trouvées
```powershell
# Vérifier que les repositories existent
aws ecr describe-repositories --region us-east-1

# Pusher les images
.\scripts\push-to-ecr.ps1
```

## 📚 Documentation

- [Architecture AWS](../docs/aws-architecture.drawio)
- [Well-Architected Framework](../docs/well-architected.md)
- [Roadmap de déploiement](../docs/roadmap.pdf)

