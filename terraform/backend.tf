# Backend S3 pour stocker le state Terraform
# À configurer après création du bucket S3

terraform {
  backend "s3" {
    bucket  = "cloudops-tfstate-975050239361"
    key     = "terraform.tfstate"
    region  = "us-east-1"
    encrypt = true
  }
}
