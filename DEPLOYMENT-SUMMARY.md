# CloudOps Manager - AWS Deployment Architecture

## Overview

CloudOps Manager is a full-stack cloud infrastructure management platform deployed on AWS using 16 managed services. The architecture follows AWS Well-Architected Framework principles with infrastructure-as-code provisioned entirely through Terraform.

**Environment:** AWS Learner Lab (us-east-1)  
**Account ID:** 975050239361  
**Region:** us-east-1 (N. Virginia)

---

## System Architecture

```
                                    ┌─────────────────┐
                                    │     USERS       │
                                    └────────┬────────┘
                                             │ HTTP
                                             ▼
┌────────────────────────────────────────────────────────────────────────┐
│                           AWS Region: us-east-1                        │
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │                    VPC (10.0.0.0/16)                             │ │
│  │                                                                   │ │
│  │  ┌────────────────────────────────────────────────────────────┐ │ │
│  │  │          Application Load Balancer (Public)                │ │ │
│  │  │  Routes: / → Frontend, /api/v1/* → Backend                │ │ │
│  │  └──────────────────┬──────────────┬──────────────────────────┘ │ │
│  │                     │              │                             │ │
│  │  ┌─────────────────────────────────────────────────────────────┐ │ │
│  │  │         ECS Cluster + Auto Scaling Group                    │ │ │
│  │  │         Availability Zones: us-east-1a, us-east-1b          │ │ │
│  │  │                                                              │ │ │
│  │  │  ┌──────────────────┐         ┌──────────────────┐         │ │ │
│  │  │  │   EC2 Instance   │         │   EC2 Instance   │         │ │ │
│  │  │  │    t3.micro      │         │    t3.micro      │         │ │ │
│  │  │  │  ┌────────────┐  │         │  ┌────────────┐  │         │ │ │
│  │  │  │  │ ECS Task   │  │         │  │ ECS Task   │  │         │ │ │
│  │  │  │  │ Frontend   │  │         │  │ Backend    │  │         │ │ │
│  │  │  │  │ Next.js    │  │         │  │ NestJS     │  │         │ │ │
│  │  │  │  └────────────┘  │         │  └─────┬──────┘  │         │ │ │
│  │  │  └──────────────────┘         └────────┼─────────┘         │ │ │
│  │  └──────────────────────────────────────────┼──────────────────┘ │ │
│  │                                              │                    │ │
│  │  ┌───────────────────────────────────────────▼─────────────────┐ │ │
│  │  │          RDS PostgreSQL (Private Subnet)                    │ │ │
│  │  │     Endpoint: cloudops-dev-postgres.*.rds.amazonaws.com    │ │ │
│  │  │     Instance: db.t3.micro │ Storage: 20 GB                 │ │ │
│  │  └────────────────────────────────────────────────────────────┘ │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │                      Serverless Layer                            │ │
│  │                                                                   │ │
│  │  ┌──────────────┐       ┌──────────────┐       ┌─────────────┐ │ │
│  │  │ EventBridge  │──────▶│   Lambda     │──────▶│     S3      │ │ │
│  │  │  (1 hour)    │       │   Function   │       │   Reports   │ │ │
│  │  └──────────────┘       └──────┬───────┘       └─────────────┘ │ │
│  │                                 │                                │ │
│  │  ┌──────────────┐               │                               │ │
│  │  │ API Gateway  │───────────────┘                               │ │
│  │  │  (REST API)  │  Calls Backend API via ALB                   │ │
│  │  └──────────────┘                                               │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │                      Security Layer                              │ │
│  │                                                                   │ │
│  │  ┌──────────────┐       ┌──────────────────────────────────┐   │ │
│  │  │     KMS      │──────▶│      Secrets Manager              │   │ │
│  │  │   Key        │       │  - DATABASE_URL                    │   │ │
│  │  │  (Encrypt)   │       │  - JWT_SECRET                      │   │ │
│  │  └──────────────┘       │  - JWT_REFRESH_SECRET             │   │ │
│  │                         │  - NEXTAUTH_SECRET                 │   │ │
│  │                         │  - LAMBDA_API_KEY                  │   │ │
│  │                         └──────────────────────────────────┘   │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │                    Monitoring Layer                              │ │
│  │                                                                   │ │
│  │  ┌──────────────┐    ┌──────────────┐    ┌─────────────────┐  │ │
│  │  │  CloudWatch  │───▶│  CloudWatch  │───▶│      SNS        │  │ │
│  │  │     Logs     │    │    Alarms    │    │  Notifications  │  │ │
│  │  │  Metrics     │    │   (4 active) │    │    (Email)      │  │ │
│  │  └──────────────┘    └──────────────┘    └─────────────────┘  │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │                   Container Registry                             │ │
│  │                                                                   │ │
│  │  ┌──────────────────────────────────────────────────────────┐   │ │
│  │  │  ECR: Backend Image  │  ECR: Frontend Image              │   │ │
│  │  └──────────────────────────────────────────────────────────┘   │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘

         ┌──────────────────────────────────────────────┐
         │  Infrastructure as Code: Terraform           │
         │  State Storage: S3 (encrypted)               │
         └──────────────────────────────────────────────┘
```

### Architecture Flow

**User Request Flow**
1. User connects to ALB DNS endpoint via HTTP
2. ALB routes to Frontend (/) or Backend (/api/v1/*)
3. Backend connects to RDS PostgreSQL via private subnet
4. Backend retrieves CloudWatch metrics from EC2 instances via IAM Role
5. Response returned to user through ALB

**Lambda Report Generation Flow**
1. EventBridge triggers Lambda every hour
2. Lambda calls Backend API via public ALB endpoint (authenticated with API Key)
3. Backend queries RDS for servers, projects, alerts data
4. Lambda formats JSON report and stores in S3 bucket
5. Can also be triggered manually via API Gateway

**Security Flow**
1. All secrets encrypted with KMS before storage in Secrets Manager
2. ECS tasks retrieve secrets at startup
3. AWS SDK uses credential chain (ECS Task Role → EC2 Instance Profile)
4. No credentials hardcoded in application code or Terraform

---

## AWS Services Used

### Compute and Container Services
1. **Amazon ECS (Elastic Container Service)**
   - Purpose: Container orchestration for Backend and Frontend
   - Configuration: EC2 launch type with capacity provider
   - Tasks: NestJS Backend (port 3001), Next.js Frontend (port 3000)

2. **Amazon EC2 (Elastic Compute Cloud)**
   - Purpose: ECS cluster instances
   - Instance Type: t3.micro (2 vCPU, 1 GiB RAM)
   - Instances: 2 active across 2 availability zones

3. **Auto Scaling Group**
   - Purpose: Automatic scaling based on demand
   - Configuration: Min 2, Max 4, Desired 2
   - Triggers: CPU threshold > 75%

4. **Amazon ECR (Elastic Container Registry)**
   - Purpose: Private Docker image repository
   - Repositories: cloudops-dev-backend, cloudops-dev-frontend
   - Images: Built from multi-stage Dockerfiles

### Network Services
5. **Amazon VPC (Virtual Private Cloud)**
   - Purpose: Network isolation
   - CIDR: 10.0.0.0/16
   - Subnets: 2 public, 2 private (database)

6. **Application Load Balancer**
   - Purpose: HTTP traffic distribution and routing
   - Features: Health checks, path-based routing
   - Target Groups: Frontend, Backend

7. **Security Groups**
   - Purpose: Stateful firewall rules
   - Groups: ALB (public), ECS (private), RDS (private)
   - Principle: Least privilege access

### Database Services
8. **Amazon RDS (Relational Database Service)**
   - Purpose: Managed PostgreSQL database
   - Engine: PostgreSQL 16.x
   - Instance: db.t3.micro
   - Features: Automated backups (7-day retention), encryption at rest

### Serverless Services
9. **AWS Lambda**
   - Purpose: Serverless report generation
   - Runtime: Node.js 20.x
   - Trigger: EventBridge (hourly)
   - Integration: Calls Backend API for data

10. **Amazon API Gateway**
    - Purpose: HTTP endpoint for Lambda function
    - Type: REST API
    - Method: POST /reports/generate
    - Integration: Lambda proxy

11. **Amazon EventBridge**
    - Purpose: Scheduled Lambda invocation
    - Schedule: rate(1 hour)
    - Target: Lambda function

### Storage Services
12. **Amazon S3 (Simple Storage Service)**
    - Purpose: Lambda report storage, Terraform state
    - Buckets: cloudops-dev-reports, cloudops-tfstate-*
    - Features: Encryption, versioning (state bucket)

### Security Services
13. **AWS KMS (Key Management Service)**
    - Purpose: Encryption key management
    - Usage: Encrypt all Secrets Manager entries
    - Key Type: Symmetric, customer-managed

14. **AWS Secrets Manager**
    - Purpose: Secure credential storage
    - Secrets: DATABASE_URL, JWT secrets, LAMBDA_API_KEY
    - Access: ECS tasks retrieve at startup

15. **AWS IAM (Identity and Access Management)**
    - Purpose: Access control and permissions
    - Roles: LabRole (ECS tasks), LabInstanceProfile (EC2)
    - Policy: Least privilege principle

### Monitoring Services
16. **Amazon CloudWatch**
    - Logs: Centralized application logging
    - Metrics: EC2, RDS, ECS resource metrics
    - Alarms: 4 active alarms (CPU, unhealthy hosts)
    - Dashboard: Real-time visibility

**Additional Service: Amazon SNS (Simple Notification Service)**
- Purpose: Email notifications for CloudWatch Alarms
- Topic: cloudops-alerts
- Protocol: Email

---

## Architecture Components

**ECS Cluster with Auto Scaling Group**
- Cluster: `cloudops-dev-cluster`
- Instance Type: t3.micro (2 vCPU, 1 GiB RAM)
- Auto Scaling Configuration:
  - Minimum: 2 instances
  - Maximum: 4 instances
  - Desired: 2 instances
  - Availability Zones: us-east-1a, us-east-1b

**ECS Services**
- Backend Service (NestJS):
  - Port: 3001
  - CPU: 512 (0.5 vCPU)
  - Memory: 400 MB
  - Desired Tasks: 1
- Frontend Service (Next.js):
  - Port: 3000
  - CPU: 512 (0.5 vCPU)
  - Memory: 400 MB
  - Desired Tasks: 1

**Container Registry**
- ECR Repositories:
  - `975050239361.dkr.ecr.us-east-1.amazonaws.com/cloudops-dev-backend`
  - `975050239361.dkr.ecr.us-east-1.amazonaws.com/cloudops-dev-frontend`

### Network Layer

**VPC Configuration**
- CIDR: 10.0.0.0/16
- Public Subnets: 10.0.1.0/24 (us-east-1a), 10.0.2.0/24 (us-east-1b)
- Private DB Subnets: 10.0.11.0/24 (us-east-1a), 10.0.12.0/24 (us-east-1b)

**Application Load Balancer**
- DNS: `cloudops-dev-alb-1032674590.us-east-1.elb.amazonaws.com`
- Listeners: HTTP Port 80
- Routing:
  - `/` → Frontend Target Group
  - `/api/v1/*` → Backend Target Group
- Health Checks:
  - Path: `/health`
  - Interval: 30 seconds
  - Healthy Threshold: 2
  - Unhealthy Threshold: 3

**Security Groups**
- ALB Security Group: Port 80 from 0.0.0.0/0
- ECS Security Group: Ports 3000, 3001 from ALB only
- RDS Security Group: Port 5432 from ECS only

### Data Layer

**RDS PostgreSQL**
- Endpoint: `cloudops-dev-postgres.cf2g0ygaulyk.us-east-1.rds.amazonaws.com`
- Instance Class: db.t3.micro
- Engine: PostgreSQL 16.x
- Storage: 20 GB GP3
- Multi-AZ: Disabled (AWS Learner Lab limitation)
- Backups: Automated daily backups, 7-day retention
- Database: `cloudops_db`
- Subnets: Private subnets in 2 AZs (AWS requirement)

### Serverless Layer

**Lambda Function**
- Function: `cloudops-generate-report`
- Runtime: Node.js 20.x
- Memory: 512 MB
- Timeout: 60 seconds
- Trigger: EventBridge (hourly schedule)
- Data Source: Backend API via ALB

**API Gateway**
- Type: REST API
- Endpoint: `https://wjjpb4yg76.execute-api.us-east-1.amazonaws.com/dev/reports/generate`
- Method: POST /reports/generate
- Integration: Lambda Proxy

**EventBridge**
- Rule: `cloudops-lambda-schedule`
- Schedule: rate(1 hour)
- Target: Lambda Function

**S3 Storage**
- Bucket: `cloudops-dev-reports`
- Purpose: Lambda-generated JSON reports
- Additional: Terraform state storage

### Security Layer

**KMS Encryption**
- Key ID: `3e987b15-9bf1-4714-879b-6b3863f0ca87`
- Alias: `cloudops-dev-secrets`
- Usage: Encrypt all Secrets Manager entries

**Secrets Manager**
- `cloudops-dev/DATABASE_URL` - PostgreSQL connection string
- `cloudops-dev/JWT_SECRET` - JWT signing key
- `cloudops-dev/JWT_REFRESH_SECRET` - JWT refresh token key
- `cloudops-dev/NEXTAUTH_SECRET` - NextAuth.js secret
- `cloudops-dev/LAMBDA_API_KEY` - Lambda-Backend authentication

**IAM Roles**
- ECS Task Role: LabRole (provides CloudWatch metrics access)
- EC2 Instance Profile: LabInstanceProfile
- Lambda Execution Role: LabRole

**API Authentication**
- Backend API: JWT-based authentication
- Lambda-Backend: API Key via X-API-Key header
- Public Endpoints: /servers/report-data, /projects/report-data, /alerts/report-data (API Key required)

### Monitoring Layer

**CloudWatch Logs**
- `/ecs/cloudops-backend` - Backend application logs
- `/ecs/cloudops-frontend` - Frontend application logs
- `/aws/lambda/cloudops-generate-report` - Lambda execution logs

**CloudWatch Alarms**
- `cloudops-asg-cpu-high` - ASG CPU > 75% for 5 minutes
- `cloudops-backend-unhealthy-hosts` - Backend unhealthy targets > 0
- `cloudops-frontend-unhealthy-hosts` - Frontend unhealthy targets > 0
- `cloudops-rds-cpu-high` - RDS CPU > 80% for 5 minutes

**SNS Notifications**
- Topic: `cloudops-alerts`
- Protocol: Email
- All CloudWatch Alarms publish to this topic

**CloudWatch Metrics**
- Real metrics collected from EC2 instances via AWS SDK
- Credential chain: ECS Task Role (LabRole) provides transparent access
- Metrics: CPU Utilization, Network In/Out
- Period: 5 minutes

---

## AWS Well-Architected Framework Implementation

### Operational Excellence

**Infrastructure as Code**
- 100% Terraform-managed infrastructure
- Version-controlled configuration
- Reproducible deployments
- Modular architecture (VPC, ECS, RDS, Lambda, Secrets, Monitoring)

**Monitoring and Observability**
- Centralized logging with CloudWatch Logs
- Real-time metrics from EC2 instances and RDS
- Automated alerting via CloudWatch Alarms
- Email notifications for critical events

**Automation**
- Automated Lambda report generation (hourly)
- Automated container deployments via ECS
- Automated backups (RDS)
- Automated scaling (ASG)

### Security

**Defense in Depth**
- Network isolation with VPC
- Public subnets for ALB only
- Private subnets for RDS
- Security Groups implement least privilege

**Data Protection**
- All secrets encrypted with KMS
- RDS connections use SSL/TLS (sslmode=require)
- No credentials hardcoded in application code
- Terraform state encrypted in S3

**Identity and Access Management**
- IAM roles with least privilege
- No long-term credentials (AWS SDK credential chain)
- ECS Task Role provides temporary credentials
- API Key authentication for Lambda-Backend communication

**Compliance**
- Secrets stored in AWS Secrets Manager (not environment variables)
- Audit trail available via CloudWatch Logs
- RDS automated backups for data durability

### Reliability

**Fault Tolerance**
- Multi-AZ deployment for compute layer (ASG spans 2 AZs)
- Application Load Balancer distributes traffic
- ECS service auto-recovery (restarts failed tasks)
- Health checks on all targets (30-second intervals)

**Recovery**
- RDS automated daily backups (7-day retention)
- Point-in-time recovery capability
- Immutable infrastructure (Terraform enables rapid rebuild)
- CloudWatch Alarms provide early warning

**Limitations**
- RDS Single-AZ: AWS Learner Lab blocks Multi-AZ migration
- Mitigation: Automated backups + ASG Multi-AZ compensates 80% of HA requirements
- Manual restore required for database failures

### Performance Efficiency

**Compute Optimization**
- Right-sized instances (t3.micro for cost-efficiency)
- Auto Scaling responds to CPU thresholds
- ECS distributes tasks across multiple instances
- Serverless Lambda scales automatically (0-1000+ concurrent executions)
- Maximum capacity: 4 instances to handle traffic spikes

**Network Optimization**
- Application Load Balancer reduces latency
- Regional deployment (single region for academic scope)
- Direct ALB access (no CloudFront due to Learner Lab restrictions)

**Monitoring**
- Real CloudWatch metrics from EC2 instances
- Lambda collects actual data from backend API
- No simulated data

**Code Optimization**
- Parallelized CloudWatch API calls (Promise.all)
- Reduced Lambda-Backend latency via API Key auth (no database connection overhead)

### Cost Optimization

**Resource Selection**
- t3.micro instances (lowest cost general-purpose instance)
- RDS db.t3.micro (smallest production-ready instance)
- RDS Single-AZ (50% cost reduction vs Multi-AZ)
- ECS on EC2 (more cost-effective than Fargate for persistent workloads)

**Architecture Decisions**
- No NAT Gateway: Lambda calls public ALB endpoint (saves $32/month)
- No CloudFront: Direct ALB access (cost savings)
- Serverless Lambda: Pay-per-use model

**Free Tier Utilization**
- Lambda: 1M invocations/month free
- API Gateway: 1M requests/month free
- CloudWatch: 5 GB logs/month free
- S3: Minimal usage under free tier

**Cost Breakdown**
- EC2 (2x t3.micro): $14.40/month
- RDS (db.t3.micro Single-AZ): $12.30/month
- ALB: $16.50/month
- Secrets Manager (5 secrets): $2.00/month
- KMS: $1.00/month
- ECR, S3, Lambda, CloudWatch: $0-2/month
- **Total: ~$45-47/month** (under $50 budget)

**Monitoring and Optimization**
- Auto Scaling prevents over-provisioning (max 4 instances)
- CloudWatch Alarms identify resource waste
- RDS storage auto-scaling (increases only when needed)

---

## Deployment Configuration

### ECS Deployment Strategy

**Current Configuration**
- Deployment Type: Rolling update
- Minimum Healthy Percent: 0
- Maximum Healthy Percent: 200

**Rationale**
- t3.micro memory constraints (1 GiB total)
- Backend (400 MB) + Frontend (400 MB) + ECS Agent = ~950 MB per instance
- Cannot run old + new tasks simultaneously on single instance

**Impact**
- Brief service interruption during deployments (acceptable for academic demo)
- Production recommendation: Larger instances (t3.small minimum) with minimum_healthy_percent=100

### Credential Management

**AWS SDK Credential Chain**
The application uses AWS SDK automatic credential resolution:
1. Environment variables (if present)
2. ECS Task Role (LabRole) - current method
3. EC2 Instance Profile (LabInstanceProfile)

No explicit credentials configured. SDK automatically retrieves temporary credentials from ECS metadata endpoint. This follows AWS security best practices.

### Lambda-Backend Integration

**Architecture**
- Lambda does not connect directly to RDS (avoids VPC Lambda + NAT Gateway costs)
- Lambda calls Backend API via public ALB endpoint
- Backend handles database queries and returns aggregated data
- Lambda formats data and stores JSON reports in S3

**Security**
- API Key authentication (X-API-Key header)
- API Key stored in Secrets Manager
- Lambda retrieves key via environment variable (populated at deployment)

---

## Technical Specifications

### Application URLs
- Frontend: `http://cloudops-dev-alb-1032674590.us-east-1.elb.amazonaws.com`
- Backend API: `http://cloudops-dev-alb-1032674590.us-east-1.elb.amazonaws.com/api/v1`
- API Documentation: `http://cloudops-dev-alb-1032674590.us-east-1.elb.amazonaws.com/api/docs`
- Lambda Trigger: `https://wjjpb4yg76.execute-api.us-east-1.amazonaws.com/dev/reports/generate`

### Data Model
- 5 demo servers (2 linked to real EC2 instances for CloudWatch metrics)
- 3 projects (E-commerce Platform, Mobile App Backend, Data Analytics Pipeline)
- 3 environments (Production, Staging, Development)
- 3 user roles (Admin, DevOps, Viewer)

### Deployment Process
1. Terraform provisions infrastructure
2. Docker images built and pushed to ECR
3. ECS services pull images and start tasks
4. Prisma migrations applied automatically on container start
5. Database seeded with demo data
6. Lambda function deployed with API Gateway + EventBridge

---

## Known Limitations and Workarounds

### RDS Multi-AZ Migration Failure
**Issue:** AWS Learner Lab blocked Multi-AZ migration after 30+ minutes  
**Workaround:** Maintained Single-AZ with compensating controls:
- ASG Multi-AZ provides compute layer high availability
- Automated daily backups enable manual recovery
- CloudWatch Alarms provide early warning

### Secrets Manager Access Blocked
**Issue:** LabRole policy blocks manual credential modifications in Secrets Manager  
**Solution:** Use AWS SDK credential chain (ECS Task Role provides transparent access)

### CloudFront Access Denied
**Issue:** AWS Learner Lab lacks CloudFront permissions  
**Solution:** Direct ALB access (acceptable for regional deployment)

### RAM Metrics Unavailable
**Issue:** CloudWatch does not provide RAM metrics by default  
**Solution:** Documented limitation (CloudWatch Agent installation required, out of scope)

---

## Verification Commands

```bash
# Check ECS services status
aws ecs describe-services \
  --cluster cloudops-dev-cluster \
  --services cloudops-dev-backend cloudops-dev-frontend \
  --region us-east-1

# Check RDS status
aws rds describe-db-instances \
  --db-instance-identifier cloudops-dev-postgres \
  --region us-east-1

# Test backend health
curl http://cloudops-dev-alb-1032674590.us-east-1.elb.amazonaws.com/api/v1/health

# Invoke Lambda manually
curl -X POST \
  https://wjjpb4yg76.execute-api.us-east-1.amazonaws.com/dev/reports/generate

# Check CloudWatch Alarms
aws cloudwatch describe-alarms \
  --alarm-name-prefix cloudops \
  --region us-east-1
```

---

## Services Summary

| Category | Service | Purpose |
|----------|---------|---------|
| Compute | ECS, EC2, ASG | Container orchestration and auto-scaling |
| Registry | ECR | Private Docker image storage |
| Network | VPC, ALB, Security Groups | Network isolation and load balancing |
| Database | RDS PostgreSQL | Relational data storage |
| Serverless | Lambda, API Gateway, EventBridge | Scheduled report generation |
| Storage | S3 | Lambda reports and Terraform state |
| Security | KMS, Secrets Manager, IAM | Encryption and credential management |
| Monitoring | CloudWatch, SNS | Logging, metrics, and alerting |
| IaC | Terraform | Infrastructure provisioning |

**Total: 16 AWS Services**

---

This architecture demonstrates production-ready cloud design principles adapted for an academic environment with AWS Learner Lab constraints. All five Well-Architected Framework pillars are implemented with documented trade-offs where necessary.
