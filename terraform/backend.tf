# Backend S3 pour stocker le state Terraform
# À configurer après création du bucket S3

terraform {
  backend "s3" {
    bucket  = "cloudops-terraform-state"
    key     = "terraform.tfstate"
    region  = "us-east-1"
    encrypt = true
  }
}
