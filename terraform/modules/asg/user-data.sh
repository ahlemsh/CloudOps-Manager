#!/bin/bash
# CloudOps Manager - EC2 bootstrap for the ECS-optimized Amazon Linux 2023 AMI.
# The ECS agent reads /etc/ecs/ecs.config at startup.
set -euo pipefail

cat > /etc/ecs/ecs.config <<'EOF'
ECS_CLUSTER=${cluster_name}
ECS_ENABLE_CONTAINER_METADATA=true
EOF

# Ensure the ECS agent starts on boot and reloads the configuration above.
systemctl enable ecs || true
systemctl restart ecs || true
