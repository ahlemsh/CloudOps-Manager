#!/usr/bin/env bash
# =============================================================================
# CloudOps Manager — Prisma migrate deploy via ECS run-task
# =============================================================================
# Runs "npx prisma migrate deploy" as a one-shot ECS task inside the VPC.
# The backend image already contains the Prisma CLI and all migration files
# (see apps/backend/Dockerfile: COPY prisma ./prisma + RUN npx prisma generate).
#
# Prerequisites:
#   - AWS CLI configured (Learner Lab credentials in ~/.aws)
#   - terraform output -json has been run to populate the variables below, OR
#     you override them manually as environment variables before calling this script
#   - The ECS cluster, ASG instances, and RDS are already up (terraform apply done)
#   - The backend task definition exists (ecs-services module applied by Wissem)
#     Coordinate with Wissem: the task definition must have DATABASE_URL set,
#     either as an environment variable or a secret pointing to Secrets Manager/SSM.
#
# Usage:
#   # Option 1: auto-resolve from terraform outputs
#   cd terraform && bash ../scripts/migrate.sh
#
#   # Option 2: set variables manually
#   CLUSTER_NAME=cloudops-dev-cluster \
#   TASK_DEFINITION=cloudops-dev-backend \
#   SUBNET_ID=subnet-xxxxxxxxxxxxxxxxx \
#   SECURITY_GROUP_ID=sg-xxxxxxxxxxxxxxxxx \
#   AWS_REGION=us-east-1 \
#   bash scripts/migrate.sh
#
# ⚠️  DO NOT run this script without approval — it modifies the production database.
# =============================================================================

set -euo pipefail

# ---------------------------------------------------------------------------
# Colour helpers
# ---------------------------------------------------------------------------
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
info()    { echo -e "${GREEN}[migrate]${NC} $*"; }
warn()    { echo -e "${YELLOW}[migrate]${NC} $*"; }
error()   { echo -e "${RED}[migrate]${NC} $*" >&2; exit 1; }

# ---------------------------------------------------------------------------
# Resolve configuration — terraform outputs take precedence over env vars
# ---------------------------------------------------------------------------
TF_DIR="$(cd "$(dirname "$0")/../terraform" && pwd)"

resolve_tf_output() {
  # $1 = output name, $2 = fallback env var name
  local value
  value=$(terraform -chdir="$TF_DIR" output -raw "$1" 2>/dev/null || true)
  if [[ -n "$value" ]]; then
    echo "$value"
  else
    echo "${!2:-}"
  fi
}

info "Resolving configuration from terraform outputs (or environment variables)…"

CLUSTER_NAME="${CLUSTER_NAME:-$(resolve_tf_output ecs_cluster_name CLUSTER_NAME)}"
# Task definition family name: cloudops-<env>-backend (set by ecs-services module, Wissem)
TASK_DEFINITION="${TASK_DEFINITION:-$(resolve_tf_output "" TASK_DEFINITION || true)}"
# Fallback: derive from cluster name  (cloudops-dev-cluster → cloudops-dev-backend)
if [[ -z "${TASK_DEFINITION:-}" ]]; then
  TASK_DEFINITION="${CLUSTER_NAME%-cluster}-backend"
fi
# Use first public subnet (ECS instances are in public subnets — no NAT in lab)
SUBNET_ID="${SUBNET_ID:-$(resolve_tf_output "" SUBNET_ID || true)}"
if [[ -z "${SUBNET_ID:-}" ]]; then
  SUBNET_ID=$(terraform -chdir="$TF_DIR" output -json public_subnet_ids 2>/dev/null \
    | python3 -c "import sys,json; print(json.load(sys.stdin)[0])" 2>/dev/null || true)
fi
SECURITY_GROUP_ID="${SECURITY_GROUP_ID:-$(resolve_tf_output ecs_security_group_id SECURITY_GROUP_ID)}"
AWS_REGION="${AWS_REGION:-$(terraform -chdir="$TF_DIR" output -raw "" 2>/dev/null \
  || aws configure get region 2>/dev/null || echo "us-east-1")}"

# ---------------------------------------------------------------------------
# Validate required values
# ---------------------------------------------------------------------------
[[ -z "${CLUSTER_NAME:-}"       ]] && error "CLUSTER_NAME is not set. Run from terraform/ or export it manually."
[[ -z "${TASK_DEFINITION:-}"    ]] && error "TASK_DEFINITION is not set."
[[ -z "${SUBNET_ID:-}"          ]] && error "SUBNET_ID is not set."
[[ -z "${SECURITY_GROUP_ID:-}"  ]] && error "SECURITY_GROUP_ID is not set."

info "  Cluster:          $CLUSTER_NAME"
info "  Task definition:  $TASK_DEFINITION"
info "  Subnet:           $SUBNET_ID"
info "  Security group:   $SECURITY_GROUP_ID"
info "  Region:           $AWS_REGION"
echo ""
warn "This will run 'npx prisma migrate deploy' against the RDS database."
warn "The task runs inside the VPC (no NAT needed — instances are in public subnets)."
read -r -p "$(echo -e "${YELLOW}Continue? [y/N]:${NC} ")" confirm
[[ "${confirm,,}" == "y" ]] || { info "Aborted."; exit 0; }

# ---------------------------------------------------------------------------
# Submit the ECS run-task
# ---------------------------------------------------------------------------
info "Submitting ECS run-task…"

TASK_ARN=$(aws ecs run-task \
  --region          "$AWS_REGION" \
  --cluster         "$CLUSTER_NAME" \
  --task-definition "$TASK_DEFINITION" \
  --launch-type     EC2 \
  --overrides '{
    "containerOverrides": [{
      "name": "backend",
      "command": ["npx", "prisma", "migrate", "deploy"]
    }]
  }' \
  --query 'tasks[0].taskArn' \
  --output text)

[[ -z "$TASK_ARN" || "$TASK_ARN" == "None" ]] && error "run-task failed — check IAM permissions and task definition."

info "Task submitted: $TASK_ARN"
info "Waiting for task to stop (timeout: 10 min)…"

# ---------------------------------------------------------------------------
# Wait and check exit code
# ---------------------------------------------------------------------------
aws ecs wait tasks-stopped \
  --region  "$AWS_REGION" \
  --cluster "$CLUSTER_NAME" \
  --tasks   "$TASK_ARN"

EXIT_CODE=$(aws ecs describe-tasks \
  --region  "$AWS_REGION" \
  --cluster "$CLUSTER_NAME" \
  --tasks   "$TASK_ARN" \
  --query   'tasks[0].containers[0].exitCode' \
  --output  text)

STOP_REASON=$(aws ecs describe-tasks \
  --region  "$AWS_REGION" \
  --cluster "$CLUSTER_NAME" \
  --tasks   "$TASK_ARN" \
  --query   'tasks[0].stoppedReason' \
  --output  text 2>/dev/null || true)

echo ""
if [[ "$EXIT_CODE" == "0" ]]; then
  info "✅  Migrations applied successfully (exit code 0)."
else
  error "❌  Task exited with code $EXIT_CODE. Reason: ${STOP_REASON:-unknown}
  Check CloudWatch logs: /ecs/cloudops-backend
  aws logs tail /ecs/cloudops-backend --follow --region $AWS_REGION"
fi
