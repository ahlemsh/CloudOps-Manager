# CloudOps Manager — Well-Architected Review

> **Convention** : tout ce qui n'a pas été appliqué en production réelle est marqué "à vérifier".

---

## 1. Architecture déployée

### Vue d'ensemble

CloudOps Manager s'exécute sur AWS dans la région `us-east-1` via un Learner Lab académique.
L'infrastructure est entièrement décrite en Terraform (branche `terraform-deployment`).

| Couche | Ressource | Détail |
|--------|-----------|--------|
| Réseau | VPC `10.0.0.0/16` | 2 subnets publics (ALB + ASG), 2 subnets DB privés |
| Sécurité | Security Groups | ALB : 80 entrant ; ECS : sortant uniquement vers RDS 5432 |
| Entrée | ALB `cloudops-dev-alb` | Port 80 · `/api/v1/*` → backend · défaut → frontend |
| CDN | CloudFront | Origine ALB · TLS par défaut CloudFront |
| Calcul | ASG `cloudops-dev-ecs-asg` | 2 instances `t3.micro` · `LabInstanceProfile` · IMDSv2 |
| Conteneurs | ECS cluster sur EC2 | Capacity provider ASG · services backend (NestJS) et frontend (Next.js) |
| Images | ECR | 2 repositories · tags = commit SHA |
| Base de données | RDS PostgreSQL 15 | `db.t3.micro` · Single-AZ · chiffré · non public |
| Observabilité | CloudWatch + SNS | Log groups, alarmes CPU/UnHealthy, topic `cloudops-alerts` |
| Secrets | Secrets Manager | Module créé, non branché (droits LabRole à vérifier — voir §8) |

### Modules Terraform

```
terraform/
├── modules/
│   ├── network/        # VPC, subnets, subnet group RDS
│   ├── security/       # Security groups ALB, ECS, RDS
│   ├── ecs-cluster/    # Cluster ECS
│   ├── asg/            # Launch template, ASG, capacity provider
│   ├── ecs-services/   # Task definitions, services backend + frontend
│   ├── ecr/            # Repositories ECR
│   ├── alb/            # ALB, target groups, listener, règle /api/v1/*
│   ├── rds/            # Instance PostgreSQL
│   ├── cdn/            # Distribution CloudFront
│   ├── monitoring/     # Log groups, SNS, alarmes CloudWatch
│   └── secrets/        # Enveloppes Secrets Manager (non branché)
└── main.tf, variables.tf, outputs.tf, ...
```

---

## 2. Flux

### Flux utilisateur

```
Navigateur
  → HTTPS → CloudFront (TLS terminé)
  → HTTP  → ALB (port 80)
  → /api/v1/* → ECS service backend (NestJS :3001) → RDS PostgreSQL
  → autres  → ECS service frontend (Next.js :3000)
```

### Flux de déploiement

```
git push → GitHub Actions
  → lint + tests
  → docker build + push ECR (tag = commit SHA)
  → aws ecs update-service --force-new-deployment
  → ECS remplace les tâches (circuit breaker activé, rollback automatique)
```

### Flux logs et alertes

```
Conteneur ECS (awslogs driver)
  → CloudWatch Log Group /ecs/cloudops-backend  (rétention 7 j)
  → CloudWatch Log Group /ecs/cloudops-frontend (rétention 7 j)

CloudWatch Metric Alarms
  → CPU ASG > 80 % (5 min)
  → UnHealthyHostCount > 0 par target group (1 min)
  → CPU RDS > 80 % (5 min)
  → SNS topic cloudops-alerts
  → Email (var.alert_email, à confirmer après apply — voir §9)
```

---

## 3. Les 6 piliers Well-Architected

### Pilier 1 — Excellence opérationnelle

| Pratique | Statut |
|----------|--------|
| Infrastructure as Code (Terraform) | ✅ Implémenté |
| Tags sur toutes les ressources | ✅ Implémenté |
| Images taggées par commit SHA | ✅ Implémenté |
| Circuit breaker ECS + rollback automatique | ✅ Implémenté |
| Logs centralisés CloudWatch (7 jours) | ✅ Implémenté |
| Alarmes CloudWatch + notifications email | ✅ Implémenté |
| Pipeline CI/CD GitHub Actions | ✅ Implémenté |
| Runbooks documentés | À vérifier |
| Dashboard CloudWatch | À vérifier |

### Pilier 2 — Sécurité

| Pratique | Statut |
|----------|--------|
| Security groups au moindre privilège | ✅ Implémenté |
| Pas d'accès SSH entrant (SSM Session Manager) | ✅ Implémenté |
| IMDSv2 obligatoire (launch template) | ✅ Implémenté |
| EBS chiffré (gp3) | ✅ Implémenté |
| RDS chiffré, non public | ✅ Implémenté |
| Secrets hors code et hors state | ⚠️ Partiel — secrets dans `backend_environment` (tfvars) en attendant activation Secrets Manager |
| Rôles IAM dédiés (tâche, exécution) | ⚠️ Limité — LabRole unique (contrainte Learner Lab) |
| OIDC GitHub Actions → AWS | ❌ Non implémenté (Learner Lab interdit la création OIDC) |

**Lacune principale** : le `LabRole` est partagé entre tous les services. En production, créer trois rôles distincts : exécution ECS (pull ECR, push CloudWatch), tâche backend (lecture Secrets Manager), tâche frontend (lecture Secrets Manager).

### Pilier 3 — Fiabilité

| Pratique | Statut |
|----------|--------|
| ASG multi-instances (min 2) | ✅ Implémenté |
| Health checks ALB + grace period 60 s | ✅ Implémenté |
| Circuit breaker ECS | ✅ Implémenté |
| `treat_missing_data = "notBreaching"` | ✅ Implémenté |
| `skip_final_snapshot = false` | ⚠️ `true` (Learner Lab : éviter les snapshots orphelins) |
| RDS Multi-AZ | ❌ Désactivé (budget) — voir tableau cible vs réel |
| ALB multi-AZ | ✅ Implémenté (2 subnets publics) |
| RPO / RTO documentés | À vérifier |

### Pilier 4 — Efficacité des performances

| Pratique | Statut |
|----------|--------|
| Instance `t3.micro` dimensionnée pour le lab | ✅ Implémenté |
| EBS `gp3` | ✅ Implémenté |
| CloudFront pour le contenu statique | ✅ Implémenté |
| `deployment_minimum_healthy_percent = 0` | ⚠️ Accepté pour t3.micro (mémoire limitée) |
| Auto Scaling basé sur métriques | À vérifier — managed scaling désactivé (Learner Lab) |
| Tests de charge (k6) | À vérifier |

### Pilier 5 — Optimisation des coûts

| Pratique | Statut |
|----------|--------|
| `t3.micro` (le plus petit ECS-compatible) | ✅ Implémenté |
| `db.t3.micro`, Single-AZ | ✅ Implémenté |
| Pas de NAT Gateway | ✅ Implémenté (instances dans subnet public) |
| Rétention logs 7 jours | ✅ Implémenté |
| `recovery_window_in_days = 0` (secrets) | ✅ Implémenté (pas de frais de rétention) |
| Tags pour allocation de coût | ✅ Implémenté |
| Budget AWS ≤ 50 USD | À vérifier — voir §6 |
| Arrêt EC2 hors démo | À vérifier |

### Pilier 6 — Durabilité

| Pratique | Statut |
|----------|--------|
| Conteneurs (densité par instance) | ✅ Implémenté |
| `t3.micro` (faible consommation) | ✅ Implémenté |
| Rétention courte des logs | ✅ Implémenté |
| Instances arrêtées hors usage | À vérifier |
| Migration vers Graviton (`t4g`) | Roadmap |

---

## 4. Limites du Learner Lab

| Limite | Impact |
|--------|--------|
| Session de 4 h maximum | ALB, RDS et CloudFront continuent de facturer après "End Lab" — **stopper manuellement** |
| Pas de création IAM | LabRole unique partagé, pas d'OIDC, pas de rôles dédiés |
| Secrets Manager : droits non garantis | Module `secrets` créé mais non branché — voir §8 |
| Pas de NAT Gateway (budget) | ASG dans subnet public ; RDS dans subnet privé sans accès internet |
| Pas de ACM + Route 53 | HTTPS uniquement via CloudFront (pas de certificat propre) |
| Budget crédit ~50 USD | RDS + ALB = ~1,50 USD/h → ne pas laisser tourner inutilement |
| `skip_final_snapshot = true` | Snapshots RDS non créés à la destruction |

---

## 5. Tableau cible vs réel

| Fonctionnalité | Cible production | Réel Learner Lab | Raison de l'écart |
|----------------|-----------------|------------------|-------------------|
| RDS Multi-AZ | Oui | Non (`rds_multi_az = false`) | Coût ~2x, budget 50 USD |
| CloudFront | Oui | Oui (module cdn) | — |
| OIDC GitHub → AWS | Oui | Non | Création IAM interdite dans le lab |
| Secrets Manager | Oui | Module créé, non branché | Droits LabRole à vérifier (§8) |
| Rôles IAM dédiés | 3 rôles (exec, backend, frontend) | LabRole unique | Création IAM interdite |
| ALB HTTPS (ACM) | Oui | Non (HTTP 80, TLS CloudFront) | Pas de Route 53 ni ACM dans le lab |
| NAT Gateway | Oui | Non | ~32 USD/mois, hors budget |
| Graviton (t4g) | Oui | Non (t3.micro) | AMI ECS Graviton disponible, non testée |

---

## 6. Budget estimé (50 USD)

> Estimation indicative, à vérifier dans AWS Cost Explorer.

| Ressource | Tarif indicatif | Hypothèse |
|-----------|----------------|-----------|
| EC2 t3.micro × 2 | ~0,021 USD/h | 2 instances permanentes |
| RDS db.t3.micro | ~0,017 USD/h | Single-AZ |
| ALB | ~0,008 USD/h + LCU | Trafic académique faible |
| CloudFront | Gratuit (Free Tier) | < 1 TB/mois |
| ECR | ~0,10 USD/Go/mois | Quelques images |
| CloudWatch | Gratuit (5 Go logs Free Tier) | Rétention 7 j |
| Secrets Manager | ~0,40 USD/secret/mois × 4 | Si activé |
| **Total estimé** | **~1,50–2,00 USD/h** | Hors Free Tier, à vérifier |

**À 50 USD de crédit** : environ 25–33 heures de fonctionnement continu avant épuisement. Arrêter EC2 et RDS entre les démos.

---

## 7. Nettoyage

Commandes à exécuter **après** chaque session de démo, dans l'ordre :

```bash
# 1. Arrêter les instances EC2 (stoppe la facturation compute)
aws autoscaling update-auto-scaling-group \
  --auto-scaling-group-name cloudops-dev-ecs-asg \
  --min-size 0 --max-size 0 --desired-capacity 0

# 2. Vérifier que les tâches ECS sont arrêtées
aws ecs list-tasks --cluster cloudops-dev

# 3. Optionnel : supprimer toute l'infra (terraform destroy interdit pendant le lab,
#    mais possible depuis une session avec credentials valides)
#    NE PAS exécuter sans accord de l'équipe.
```

Après "End Lab", **vérifier dans la console AWS** que ALB, RDS et CloudFront sont bien arrêtés ou supprimés — ils continuent de facturer même après la fin de la session.

---

## 8. Activer les secrets (Secrets Manager)

Cette section documente les étapes à suivre quand les droits LabRole sont confirmés.

### Étape 1 — Vérifier les droits du LabRole

```bash
# Remplacer ACCOUNT_ID par la valeur de : aws sts get-caller-identity --query Account --output text
aws iam simulate-principal-policy \
  --policy-source-arn arn:aws:iam::ACCOUNT_ID:role/LabRole \
  --action-names secretsmanager:GetSecretValue secretsmanager:DescribeSecret \
  --query 'EvaluationResults[*].{Action:EvalActionName,Decision:EvalDecision}'
```

Résultat attendu pour activer le module :
```json
[
  { "Action": "secretsmanager:GetSecretValue", "Decision": "allowed" },
  { "Action": "secretsmanager:DescribeSecret",  "Decision": "allowed" }
]
```

Si l'un des deux est `implicitDeny` ou `explicitDeny`, utiliser SSM Parameter Store à la place (voir note en fin de section).

### Étape 2 — Brancher le module secrets dans main.tf

Ajouter le bloc suivant dans `terraform/main.tf` (après le module monitoring) :

```hcl
####################################
# Module 11: Secrets Manager
####################################

module "secrets" {
  source = "./modules/secrets"
  tags   = local.tags
}
```

### Étape 3 — Remplacer backend_environment / frontend_environment dans module "ecs_services"

Remplacer dans `terraform/main.tf` :

```hcl
# SUPPRIMER ces lignes :
backend_environment = {
  DATABASE_URL       = "postgresql://${urlencode(var.db_username)}:${urlencode(var.db_password)}@${module.rds.db_endpoint}:${module.rds.db_port}/${var.db_name}?sslmode=require"
  JWT_SECRET         = var.jwt_secret
  JWT_REFRESH_SECRET = var.jwt_refresh_secret
}
frontend_environment = {
  NEXTAUTH_SECRET = var.nextauth_secret
}

# AJOUTER à la place :
backend_secrets  = module.secrets.backend_secret_arns
frontend_secrets = module.secrets.frontend_secret_arns
```

Supprimer ensuite dans `terraform/variables.tf` les variables `jwt_secret`, `jwt_refresh_secret`, `nextauth_secret`, et dans `terraform.tfvars.example` les lignes correspondantes.

### Étape 4 — Appliquer puis injecter les valeurs des secrets

```bash
# terraform init + terraform apply (hors scope Kiro)

# Après l'apply, injecter les valeurs (remplacer les placeholders) :

# DATABASE_URL — format PostgreSQL avec sslmode=require
aws secretsmanager put-secret-value \
  --secret-id cloudops/DATABASE_URL \
  --secret-string "postgresql://cloudops_admin:MotDePasse1234@cloudops-dev-postgres.xxxxxxxx.us-east-1.rds.amazonaws.com:5432/cloudops_db?sslmode=require"

# JWT_SECRET — chaîne aléatoire longue
aws secretsmanager put-secret-value \
  --secret-id cloudops/JWT_SECRET \
  --secret-string "jwt-secret-fictif-remplacer-par-valeur-reelle-32-chars"

# JWT_REFRESH_SECRET
aws secretsmanager put-secret-value \
  --secret-id cloudops/JWT_REFRESH_SECRET \
  --secret-string "jwt-refresh-fictif-remplacer-par-valeur-reelle-32-chars"

# NEXTAUTH_SECRET
aws secretsmanager put-secret-value \
  --secret-id cloudops/NEXTAUTH_SECRET \
  --secret-string "nextauth-fictif-remplacer-par-valeur-reelle-32-chars"
```

> ⚠️ Ces valeurs sont fictives. Utiliser des secrets générés aléatoirement (`openssl rand -base64 32`) en production.

### Alternative SSM Parameter Store

Si Secrets Manager n'est pas disponible dans le lab, créer les paramètres en CLI :

```bash
aws ssm put-parameter --name "/cloudops/DATABASE_URL" --type SecureString \
  --value "postgresql://cloudops_admin:MotDePasse1234@ENDPOINT:5432/cloudops_db?sslmode=require"

aws ssm put-parameter --name "/cloudops/JWT_SECRET"         --type SecureString --value "VALEUR"
aws ssm put-parameter --name "/cloudops/JWT_REFRESH_SECRET" --type SecureString --value "VALEUR"
aws ssm put-parameter --name "/cloudops/NEXTAUTH_SECRET"    --type SecureString --value "VALEUR"
```

Les ARN sont de la forme `arn:aws:ssm:us-east-1:ACCOUNT_ID:parameter/cloudops/DATABASE_URL`.
Les passer dans `backend_secrets` / `frontend_secrets` de la même façon que les ARN Secrets Manager.

---

## 9. Après l'apply

### Confirmer l'abonnement email SNS

```bash
# Vérifier que la subscription est en attente de confirmation
aws sns list-subscriptions-by-topic \
  --topic-arn $(terraform -chdir=terraform output -raw sns_topic_arn 2>/dev/null || \
    aws sns list-topics --query 'Topics[?contains(TopicArn,`cloudops-alerts`)].TopicArn' --output text) \
  --query 'Subscriptions[*].{Endpoint:Endpoint,Status:SubscriptionArn}'

# → Ouvrir l'email reçu et cliquer sur "Confirm subscription"
```

### Vérifier les logs dans les deux log groups

```bash
# Logs backend (dernières 10 minutes)
aws logs tail /ecs/cloudops-backend --since 10m --follow

# Logs frontend
aws logs tail /ecs/cloudops-frontend --since 10m --follow
```

### Tester une alarme CloudWatch

```bash
# Passer l'alarme CPU ASG en état ALARM pour tester la notification email
aws cloudwatch set-alarm-state \
  --alarm-name cloudops-asg-cpu-high \
  --state-value ALARM \
  --state-reason "Test manuel de l'alarme"

# Remettre en état OK après vérification
aws cloudwatch set-alarm-state \
  --alarm-name cloudops-asg-cpu-high \
  --state-value OK \
  --state-reason "Fin du test"

# Tester l'alarme UnHealthyHosts backend
aws cloudwatch set-alarm-state \
  --alarm-name cloudops-backend-unhealthy-hosts \
  --state-value ALARM \
  --state-reason "Test manuel"
```

> À vérifier : chaque `set-alarm-state` ALARM doit déclencher un email de la part de SNS.
