#!/bin/bash

# Script de test pour ajouter un serveur AWS avec CloudWatch
# Usage: ./test-cloudwatch.sh <INSTANCE_ID> <IP_ADDRESS>

INSTANCE_ID=${1:-"i-1234567890abcdef0"}
IP_ADDRESS=${2:-"54.123.45.67"}

echo "🧪 Test CloudWatch Integration"
echo "================================"
echo "Instance ID: $INSTANCE_ID"
echo "IP Address: $IP_ADDRESS"
echo ""

# Get authentication token
echo "📝 Logging in..."
TOKEN=$(curl -s -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "wyssem.bouhamda@gmail.com",
    "password": "Admin1234!"
  }' | jq -r '.access_token')

if [ "$TOKEN" == "null" ] || [ -z "$TOKEN" ]; then
  echo "❌ Login failed. Make sure the backend is running."
  exit 1
fi

echo "✅ Login successful"
echo ""

# Get environments
echo "📋 Fetching environments..."
ENV_RESPONSE=$(curl -s -X GET "http://localhost:3001/api/v1/projects?limit=100" \
  -H "Authorization: Bearer $TOKEN")

PROJECT_ID=$(echo $ENV_RESPONSE | jq -r '.data[0].id')
echo "Project ID: $PROJECT_ID"

# Get first environment
ENV_ID=$(curl -s -X GET "http://localhost:3001/api/v1/projects/$PROJECT_ID/environments" \
  -H "Authorization: Bearer $TOKEN" | jq -r '.[0].id')

echo "Environment ID: $ENV_ID"
echo ""

# Create server with CloudWatch configuration
echo "🚀 Creating server with CloudWatch integration..."
RESPONSE=$(curl -s -X POST http://localhost:3001/api/v1/servers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{
    \"name\": \"aws-cloudwatch-test\",
    \"provider\": \"AWS\",
    \"region\": \"us-east-1\",
    \"ip_address\": \"$IP_ADDRESS\",
    \"cpu_cores\": 2,
    \"ram_gb\": 4,
    \"storage_gb\": 20,
    \"status\": \"RUNNING\",
    \"environment_id\": \"$ENV_ID\",
    \"cloud_instance_id\": \"$INSTANCE_ID\",
    \"cloud_region\": \"us-east-1\"
  }")

SERVER_ID=$(echo $RESPONSE | jq -r '.id // .data.id')

if [ "$SERVER_ID" == "null" ] || [ -z "$SERVER_ID" ]; then
  echo "❌ Failed to create server"
  echo "Response: $RESPONSE"
  exit 1
fi

echo "✅ Server created successfully!"
echo "Server ID: $SERVER_ID"
echo ""

echo "⏳ Waiting 35 seconds for first metric collection..."
sleep 35

# Check if metrics were collected
echo ""
echo "📊 Checking collected metrics..."
METRICS=$(curl -s -X GET "http://localhost:3001/api/v1/servers/$SERVER_ID/metrics?limit=5" \
  -H "Authorization: Bearer $TOKEN")

METRIC_COUNT=$(echo $METRICS | jq -r '.data | length')

echo "Metrics collected: $METRIC_COUNT"
echo ""

if [ "$METRIC_COUNT" -gt 0 ]; then
  echo "✅ Metrics collection working!"
  echo ""
  echo "Latest metric:"
  echo $METRICS | jq -r '.data[0] | "CPU: \(.cpu_percent)%, RAM: \(.ram_percent)%, Network In: \(.network_in_kbps)kbps, Network Out: \(.network_out_kbps)kbps"'
else
  echo "⚠️  No metrics collected yet. Check backend logs for errors."
fi

echo ""
echo "🎉 Test complete!"
echo ""
echo "Next steps:"
echo "1. Check backend logs for CloudWatch messages"
echo "2. Go to http://localhost:3000/dashboard/metrics"
echo "3. Select 'aws-cloudwatch-test' from the dropdown"
echo "4. You should see real metrics from CloudWatch!"
