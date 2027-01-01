terraform {
  backend "s3" {
    bucket  = "cloudops-terraform-state-wissem"
    key     = "terraform.tfstate"
    region  = "us-east-1"
    encrypt = true
  }
}
