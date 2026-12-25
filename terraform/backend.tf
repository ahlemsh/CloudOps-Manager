# Backend S3 pour stocker le state Terraform
# À configurer après création du bucket S3

terraform {
  backend "s3" {
    bucket         = "cloudops-terraform-state"
    key            = "terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    
    # Pas de DynamoDB lock dans Learner Lab (permissions limitées)
    # dynamodb_table = "terraform-state-lock"
  }
}

# Note: Pour initialiser avec ce backend:
# 1. Créer d'abord le bucket S3 manuellement (voir scripts/setup-s3-backend.sh)
# 2. Exécuter: terraform init -backend-config="bucket=cloudops-terraform-state"
