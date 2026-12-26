variable "project_name" {
  description = "Project name"
  type        = string
}

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "tags" {
  description = "Common tags"
  type        = map(string)
  default     = {}
}

variable "cluster_name" {
  description = "Name of the ECS cluster the instances join (output of the ecs-cluster module)"
  type        = string
}

variable "public_subnet_ids" {
  description = "Public subnet IDs where the ASG instances are launched (network module)"
  type        = list(string)
}

variable "ecs_security_group_id" {
  description = "Security group ID attached to the ECS instances (security module)"
  type        = string
}

variable "instance_type" {
  description = "EC2 instance type for ECS tasks. t3.micro = 1 GiB RAM, verify task memory before scaling tasks per instance"
  type        = string
  default     = "t3.micro"
}

variable "min_size" {
  description = "ASG minimum size"
  type        = number
  default     = 2
}

variable "max_size" {
  description = "ASG maximum size"
  type        = number
  default     = 3
}

variable "desired_capacity" {
  description = "ASG desired capacity"
  type        = number
  default     = 2
}

variable "iam_instance_profile_name" {
  description = "Existing IAM instance profile attached to the instances. Learner Lab: LabInstanceProfile"
  type        = string
  default     = "LabInstanceProfile"
}

variable "key_name" {
  description = "EC2 key pair name. Learner Lab: vockey. Set to empty string to launch without a key pair"
  type        = string
  default     = "vockey"
}

variable "ecs_ami_ssm_parameter" {
  description = "Public SSM parameter holding the ECS-optimized Amazon Linux 2023 AMI ID"
  type        = string
  default     = "/aws/service/ecs/optimized-ami/amazon-linux-2023/recommended/image_id"
}

variable "ami_id" {
  description = "Optional AMI ID override. Leave empty to resolve the ECS-optimized AMI from SSM"
  type        = string
  default     = ""
}

variable "root_volume_size" {
  description = "Root EBS volume size in GB (gp3, encrypted)"
  type        = number
  default     = 30
}

variable "health_check_grace_period" {
  description = "ASG health check grace period in seconds"
  type        = number
  default     = 300
}

variable "enable_managed_scaling" {
  description = "Enable ECS managed scaling on the capacity provider (requires the ECS service-linked role, may be unavailable in Learner Lab)"
  type        = bool
  default     = false
}

variable "enable_managed_termination_protection" {
  description = "Enable managed termination protection (only effective when enable_managed_scaling is true)"
  type        = bool
  default     = false
}

variable "minimum_scaling_step_size" {
  description = "ECS managed scaling minimum step size"
  type        = number
  default     = 1
}

variable "maximum_scaling_step_size" {
  description = "ECS managed scaling maximum step size"
  type        = number
  default     = 1
}

variable "target_capacity" {
  description = "ECS managed scaling target capacity percentage"
  type        = number
  default     = 100
}
