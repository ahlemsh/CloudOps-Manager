# Lambda Deployment - Manual Process

## Pourquoi un déploiement manuel ?

Le module Lambda a été conçu avec Terraform mais déployé manuellement à cause d'une **restriction AWS Learner Lab** :

- **Problème** : L'API `s3:GetBucketObjectLockConfiguration` est bloquée par une Service Control Policy (SCP)
- **Impact** : Terraform (AWS Provider v5) ne peut pas créer de buckets S3 car il essaie de lire cette configuration
- **Solution** : Déploiement manuel via AWS CLI

## Architecture Lambda

### Composants déployés :

1. **Lambda Function** : `cloudops-generate-report`
   - Runtime : Node.js 18.x
   - Mémoire : 512 MB
   - Timeout : 30 secondes
   - Rôle : LabRole (seul rôle disponible dans Learner Lab)

2. **API Gateway** : REST API
   - Endpoint : `POST /dev/reports/generate`
   - URL : https://wjjpb4yg76.execute-api.us-east-1.amazonaws.com/dev/reports/generate
   - Authentification : Aucune (public)

3. **S3 Bucket** : `cloudops-dev-reports`
   - Stockage des rapports générés
   - Créé manuellement via AWS CLI

4. **EventBridge Rule** : `cloudops-daily-report`
   - Cron : `cron(0 8 * * ? *)` (tous les jours à 8h UTC)
   - Déclenche automatiquement la génération de rapports

## Processus de déploiement

### Commande unique :
```powershell
.\scripts\deploy-lambda.ps1
```

### Étapes détaillées :

1. **Build du package Lambda**
   ```powershell
   cd terraform/modules/lambda/lambda
   npm install --production
   Compress-Archive -Path index.js, node_modules, package.json -DestinationPath generate-report.zip
   ```

2. **Créer la fonction Lambda**
   ```bash
   aws lambda create-function \
     --function-name cloudops-generate-report \
     --runtime nodejs18.x \
     --role arn:aws:iam::975050239361:role/LabRole \
     --handler index.handler \
     --zip-file fileb://generate-report-fixed.zip \
     --timeout 30 \
     --memory-size 512 \
     --environment "Variables={REPORTS_BUCKET=cloudops-dev-reports,RDS_ENDPOINT=cloudops-dev-postgres.cf2g0ygaulyk.us-east-1.rds.amazonaws.com}" \
     --region us-east-1
   ```

3. **Créer l'API Gateway**
   ```bash
   # Créer REST API
   aws apigateway create-rest-api --name "cloudops-api" --region us-east-1
   
   # Créer ressources /reports/generate
   aws apigateway create-resource --rest-api-id <api-id> --parent-id <root-id> --path-part "reports"
   aws apigateway create-resource --rest-api-id <api-id> --parent-id <reports-id> --path-part "generate"
   
   # Créer méthode POST
   aws apigateway put-method --rest-api-id <api-id> --resource-id <generate-id> --http-method POST --authorization-type NONE
   
   # Intégrer avec Lambda
   aws apigateway put-integration --rest-api-id <api-id> --resource-id <generate-id> --http-method POST --type AWS_PROXY --integration-http-method POST --uri <lambda-arn>
   
   # Déployer
   aws apigateway create-deployment --rest-api-id <api-id> --stage-name dev
   ```

4. **Configurer EventBridge**
   ```bash
   # Créer règle cron
   aws events put-rule --name cloudops-daily-report --schedule-expression "cron(0 8 * * ? *)" --state ENABLED
   
   # Ajouter Lambda comme target
   aws events put-targets --rule cloudops-daily-report --targets "Id=1,Arn=<lambda-arn>"
   
   # Permission EventBridge → Lambda
   aws lambda add-permission --function-name cloudops-generate-report --statement-id AllowEventBridgeInvoke --action lambda:InvokeFunction --principal events.amazonaws.com
   ```

## Test

### Test direct :
```bash
aws lambda invoke --function-name cloudops-generate-report --payload '{}' response.json
cat response.json
```

### Test via API Gateway :
```bash
curl -X POST https://wjjpb4yg76.execute-api.us-east-1.amazonaws.com/dev/reports/generate
```

### Vérifier les rapports dans S3 :
```bash
aws s3 ls s3://cloudops-dev-reports/
aws s3 cp s3://cloudops-dev-reports/report-all-<timestamp>.json -
```

## Code Terraform (non utilisé mais documenté)

Le code Terraform complet existe dans `terraform/modules/lambda/main.tf` mais est **commenté** dans `terraform/main.tf` à cause des restrictions Learner Lab.

Pour un environnement AWS standard (hors Learner Lab), décommenter dans `terraform/main.tf` :
```hcl
module "lambda" {
  source = "./modules/lambda"
  
  project_name    = var.project_name
  environment     = var.environment
  aws_region      = var.aws_region
  lambda_role_arn = "arn:aws:iam::${var.aws_account_id}:role/LabRole"
  rds_endpoint    = module.rds.db_endpoint
  database_url    = "postgresql://..."
  tags            = local.tags
}
```

## Fonctionnalité

La Lambda génère des rapports JSON contenant :
- Résumé des serveurs (total, running, stopped)
- Métriques moyennes (CPU, Memory)
- Nombre d'alertes actives
- Liste des serveurs avec leurs métriques
- Statistiques de performance

Les rapports sont stockés dans S3 avec le format : `report-<projectId>-<timestamp>.json`
