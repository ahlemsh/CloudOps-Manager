terraform {
  required_version = ">= 1.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

# Configure the AWS Provider
provider "aws" {
  region  = "us-east-1"
  profile = "default"

  # Skip certain API calls that are blocked in Learner Lab
  skip_requesting_account_id = false
  
  # Ignore S3 object lock configuration errors (Learner Lab restriction)
  default_tags {
    tags = {
      ManagedBy = "Terraform"
    }
  }
}
