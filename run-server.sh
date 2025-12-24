#!/bin/bash

# Run MCP DevOps Server in Docker
# This connects the container to your local kubectl/minikube

echo "Starting MCP DevOps Server..."

sudo docker run -d \
  --name mcp-devops-server \
  -p 3000:3000 \
  -v ~/.kube:/root/.kube:ro \
  --network host \
  --restart unless-stopped \
  mcp-devops-server

echo ""
echo "✅ MCP Server started!"
echo ""
echo "Server URL: http://localhost:3000"
echo "SSE Endpoint: http://localhost:3000/sse"
echo "Health Check: http://localhost:3000/health"
echo ""
echo "Test it: curl http://localhost:3000/health"
echo ""
echo "Configure Copilot MCP:"
echo "  URL: http://localhost:3000/sse"
echo ""
echo "View logs: sudo docker logs -f mcp-devops-server"
echo "Stop: sudo docker stop mcp-devops-server"
echo "Remove: sudo docker rm mcp-devops-server"
