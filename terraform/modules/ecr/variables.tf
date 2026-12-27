####################################
# CloudOps Manager - ECR Module Variables
####################################

variable "project_name" {
  description = "Project name (prefix for all resources)"
  type        = string
}

variable "environment" {
  description = "Environment name (dev/prod)"
  type        = string
}

variable "tags" {
  description = "Common tags applied to all resources"
  type        = map(string)
  default     = {}
}

variable "max_image_count" {
  description = "Maximum number of images to retain per repository (lifecycle policy)"
  type        = number
  default     = 10
}
