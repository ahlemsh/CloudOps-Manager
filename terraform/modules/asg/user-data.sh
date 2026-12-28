#!/bin/bash
# CloudOps Manager - EC2 bootstrap for the ECS-optimized Amazon Linux 2023 AMI.
# The ECS agent reads /etc/ecs/ecs.config at startup.
# Note: do NOT call systemctl restart ecs from user-data — it can deadlock the
# agent before it joins the cluster. Writing ecs.config is sufficient;
# the agent picks it up on its own first start.
set -euo pipefail

cat > /etc/ecs/ecs.config <<'EOF'
ECS_CLUSTER=${cluster_name}
ECS_ENABLE_CONTAINER_METADATA=true
EOF
