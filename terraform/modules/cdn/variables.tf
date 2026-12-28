####################################
# CloudOps Manager - CloudFront Module Variables
####################################

variable "alb_dns_name" {
  description = "ALB DNS name used as the CloudFront origin"
  type        = string
}

variable "tags" {
  description = "Common tags applied to all resources"
  type        = map(string)
  default     = {}
}
