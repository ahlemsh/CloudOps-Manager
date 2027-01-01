terraform {
  backend "s3" {
    bucket  = "cloudops-tfstate-975050239361"
    key     = "terraform.tfstate"
    region  = "us-east-1"
    encrypt = true
  }
}
