# MCP DevOps Server - Complete Guide

## 📖 Table of Contents
1. [Overview](#overview)
2. [Architecture](#architecture)
3. [How It Works](#how-it-works)
4. [Project Structure](#project-structure)
5. [Building the Server](#building-the-server)
6. [Running the Server](#running-the-server)
7. [Connecting to Claude Desktop](#connecting-to-claude-desktop)
8. [Connecting to VS Code Copilot](#connecting-to-vs-code-copilot)
9. [Available Tools](#available-tools)
10. [Deployment](#deployment)
11. [Troubleshooting](#troubleshooting)

---

## 📋 Overview

This project is a **Model Context Protocol (MCP) server** that provides read-only DevOps tools for interacting with Kubernetes clusters (Minikube). It allows AI assistants like Claude Desktop or GitHub Copilot (via MCP extension) to query your cluster status, list pods, check resource usage, and more.

**Key Features:**
- ✅ Read-only, safe operations (no destructive commands)
- 🐳 Fully containerized with Docker
- 🌐 HTTP/SSE transport for network access
- 🔧 6 DevOps tools for Kubernetes management
- 🔌 Works with Claude Desktop and VS Code Copilot MCP extension

---

## 🏗️ Architecture

```
┌─────────────────────────┐
│   AI Client             │
│  (Claude/Copilot)       │
│                         │
│  - Natural language     │
│    queries              │
└───────────┬─────────────┘
            │
            │ HTTP/SSE
            │ (Port 3000)
            ▼
┌─────────────────────────┐
│  MCP Server (Docker)    │
│                         │
│  server-http.js         │
│  - HTTP/SSE transport   │
│  - Tool definitions     │
│  - Request handlers     │
└───────────┬─────────────┘
            │
            │ kubectl commands
            │ (via mounted kubeconfig)
            ▼
┌─────────────────────────┐
│  Kubernetes Cluster     │
│  (Minikube)             │
│                         │
│  - Pods, Services       │
│  - Nodes, HPA           │
│  - Resource metrics     │
└─────────────────────────┘
```

**Flow:**
1. User asks Claude/Copilot: "Show me all running pods"
2. AI client connects to MCP server via HTTP/SSE (`http://localhost:3000/sse`)
3. MCP server receives `list_pods` tool request
4. Server executes `kubectl get pods --all-namespaces`
5. kubectl queries local Minikube cluster (via mounted `~/.kube/config`)
6. Results returned to MCP server
7. MCP server sends formatted response back to AI client
8. AI presents results to user in natural language

---

## 🎯 How It Works

### 1. **MCP Protocol**
Model Context Protocol (MCP) is Anthropic's standard for connecting AI assistants to external tools and data sources. It defines:
- Tool definitions (what tools are available)
- Request/response format (JSON-RPC over various transports)
- Transport layers (stdio, HTTP/SSE)

### 2. **Transport Layer (HTTP/SSE)**
- **HTTP**: Standard HTTP requests for tool invocation
- **SSE (Server-Sent Events)**: Long-lived connection for real-time communication
- Our server uses Express.js to handle both

### 3. **Tool Execution**
Each tool:
1. Receives parameters (e.g., namespace, pod name)
2. Constructs safe kubectl command
3. Executes command using Node.js `child_process.exec`
4. Returns output or error to AI client

### 4. **Docker Container**
- Packages Node.js runtime, MCP server code, and kubectl
- Mounts host's kubeconfig for cluster access
- Exposes port 3000 for HTTP connections
- Isolated, portable, and reproducible

---

## 📁 Project Structure

```
mcp/
├── server-http.js          # MCP server with HTTP/SSE transport
├── package.json            # Node.js dependencies
├── package-lock.json       # Locked dependency versions
├── Dockerfile              # Docker image definition
├── docker-compose.yml      # Docker Compose configuration
├── run-server.sh           # Helper script to run container
├── .gitignore              # Git ignore patterns
├── .vscode/
│   └── settings.json       # VS Code MCP configuration
└── README.md               # This file
```

### Key Files Explained

#### **server-http.js**
The main MCP server implementation:
- Imports MCP SDK and sets up Express server
- Defines 6 DevOps tools with schemas
- Implements tool execution logic using kubectl
- Handles HTTP/SSE connections on port 3000

#### **package.json**
Defines project metadata and dependencies:
- `@modelcontextprotocol/sdk` - Official MCP SDK
- `express` - HTTP server framework
- Node.js 18+ required

#### **Dockerfile**
Multi-stage Docker image:
1. Base: Node.js 18 Alpine (lightweight)
2. Install kubectl binary
3. Copy application files
4. Install npm dependencies
5. Expose port 3000
6. Run server-http.js

#### **docker-compose.yml**
Simplifies Docker deployment:
- Builds image from Dockerfile
- Maps port 3000
- Mounts kubeconfig volume
- Auto-restart configuration

#### **run-server.sh**
Convenience script:
- Runs Docker container with proper flags
- Displays connection info
- Shows management commands

---

## 🔨 Building the Server

### Prerequisites
- Node.js 18+ installed
- Docker installed
- kubectl configured
- Minikube running (or any Kubernetes cluster)

### Step 1: Install Dependencies
```bash
npm install
```

This installs:
- `@modelcontextprotocol/sdk@^1.0.4` - MCP protocol implementation
- `express@^4.18.2` - HTTP server

### Step 2: Build Docker Image
```bash
sudo docker build -t mcp-devops-server .
```

**What happens:**
1. Pulls Node.js 18 Alpine base image
2. Downloads latest stable kubectl binary
3. Copies package files and installs dependencies
4. Copies server code
5. Sets up health checks
6. Tags image as `mcp-devops-server`

**Build time:** ~2-3 minutes (first time), ~30 seconds (cached)

### Step 3: Verify Build
```bash
sudo docker images | grep mcp-devops-server
```

Should show:
```
mcp-devops-server   latest   ddaa423639c7   X minutes ago   XXX MB
```

---

## 🚀 Running the Server

### Option 1: Using Helper Script (Recommended)
```bash
./run-server.sh
```

### Option 2: Docker Run Command
```bash
sudo docker run -d \
  --name mcp-devops-server \
  -p 3000:3000 \
  -v ~/.kube:/root/.kube:ro \
  --network host \
  mcp-devops-server
```

**Flags explained:**
- `-d` - Run in detached mode (background)
- `--name mcp-devops-server` - Container name
- `-p 3000:3000` - Map port 3000 (host:container)
- `-v ~/.kube:/root/.kube:ro` - Mount kubeconfig (read-only)
- `--network host` - Use host network for minikube access

### Option 3: Docker Compose
```bash
docker-compose up -d
```

### Verify Server is Running
```bash
# Check container status
sudo docker ps | grep mcp-devops-server

# Test health endpoint
curl http://localhost:3000/health

# Expected output:
# {"status":"ok","server":"mcp-devops-server","version":"1.0.0"}
```

### View Logs
```bash
sudo docker logs -f mcp-devops-server
```

---

## 🤖 Connecting to Claude Desktop

### Linux Configuration

**File:** `~/.config/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "devops": {
      "url": "http://localhost:3000/sse",
      "transport": "sse"
    }
  }
}
```

**Setup Commands:**
```bash
mkdir -p ~/.config/Claude

cat > ~/.config/Claude/claude_desktop_config.json << 'EOF'
{
  "mcpServers": {
    "devops": {
      "url": "http://localhost:3000/sse",
      "transport": "sse"
    }
  }
}
EOF
```

### Windows Configuration

**File:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "devops": {
      "url": "http://localhost:3000/sse",
      "transport": "sse"
    }
  }
}
```

**PowerShell Setup:**
```powershell
New-Item -ItemType Directory -Force -Path "$env:APPDATA\Claude"

@"
{
  "mcpServers": {
    "devops": {
      "url": "http://localhost:3000/sse",
      "transport": "sse"
    }
  }
}
"@ | Out-File -FilePath "$env:APPDATA\Claude\claude_desktop_config.json" -Encoding utf8
```

### Restart Claude Desktop
1. Completely quit Claude Desktop (not just close window)
2. Reopen Claude Desktop
3. MCP server will auto-connect

### Test Connection
Ask Claude:
```
What MCP servers are connected?
List all pods in my cluster
Show me the cluster status
```

---

## 💻 Connecting to VS Code Copilot

### Prerequisites
Install the **Copilot MCP** extension:
- Extension ID: `automatalabs.copilot-mcp`
- Or search "Copilot MCP" in VS Code Extensions

### Configuration

The workspace already has configuration at `.vscode/settings.json`:

```json
{
  "mcp.servers": {
    "devops": {
      "url": "http://localhost:3000/sse",
      "transport": "sse"
    }
  }
}
```

### Alternative: User Settings
Press `Ctrl+Shift+P` → `Preferences: Open User Settings (JSON)`

Add the same configuration above.

### Test Connection
Open Copilot Chat (`Ctrl+Shift+I`) and ask:
```
@mcp list all pods
@mcp show cluster status
@mcp get resource usage for nodes
```

---

## 🛠️ Available Tools

### 1. **list_pods**
Lists all pods with status, namespace, and age

**Parameters:**
- `namespace` (optional) - Specific namespace or all

**Example:**
```
List all pods
Show pods in kube-system namespace
```

**kubectl command:** `kubectl get pods --all-namespaces -o wide`

---

### 2. **get_resource_usage**
Get CPU and memory usage

**Parameters:**
- `resource_type` (required) - "nodes" or "pods"
- `namespace` (optional) - For pods only

**Example:**
```
Show resource usage for nodes
Get pod resource usage in default namespace
```

**kubectl commands:** 
- `kubectl top nodes`
- `kubectl top pods --all-namespaces`

---

### 3. **get_cluster_status**
Overall cluster health

**Parameters:** None

**Example:**
```
What is the cluster status?
Show me cluster health
```

**kubectl commands:**
- `kubectl get nodes`
- `kubectl get pods -n kube-system`

---

### 4. **list_services**
List all services

**Parameters:**
- `namespace` (optional)

**Example:**
```
Show all services
List services in default namespace
```

**kubectl command:** `kubectl get services --all-namespaces -o wide`

---

### 5. **get_hpa_status**
Horizontal Pod Autoscaler status

**Parameters:**
- `namespace` (optional)

**Example:**
```
Show HPA status
What HPAs are configured?
```

**kubectl command:** `kubectl get hpa --all-namespaces`

---

### 6. **get_pod_logs**
Fetch pod logs

**Parameters:**
- `pod_name` (required)
- `namespace` (optional, default: "default")
- `tail` (optional, default: 100)

**Example:**
```
Show logs from nginx-abc123
Get last 50 lines of logs from pod my-app in production namespace
```

**kubectl command:** `kubectl logs <pod> -n <namespace> --tail=<lines>`

---

## 📦 Deployment

### Local Testing
Already covered - run container locally with mounted kubeconfig

### Docker Hub Deployment

#### Push Image
```bash
# Login
sudo docker login

# Tag (replace 'yourusername')
sudo docker tag mcp-devops-server yourusername/mcp-devops-server:latest

# Push
sudo docker push yourusername/mcp-devops-server:latest
```

#### Pull on Another Machine
```bash
docker pull yourusername/mcp-devops-server:latest

docker run -d -p 3000:3000 \
  -v ~/.kube:/root/.kube:ro \
  --name mcp-devops-server \
  yourusername/mcp-devops-server:latest
```

### Export/Import (Air-gapped)

#### Export on Linux
```bash
sudo docker save mcp-devops-server > mcp-devops-server.tar
```

#### Import on Windows
```powershell
docker load -i mcp-devops-server.tar

docker run -d -p 3000:3000 `
  -v ${HOME}/.kube:/root/.kube:ro `
  --name mcp-devops-server `
  mcp-devops-server
```

### Remote Access
For remote servers, configure firewall and use secure connection:

```bash
# Open port (firewall)
sudo ufw allow 3000/tcp

# Run with exposed IP
sudo docker run -d -p 0.0.0.0:3000:3000 ...
```

**Configure client with server IP:**
```json
{
  "mcpServers": {
    "devops": {
      "url": "http://YOUR_SERVER_IP:3000/sse",
      "transport": "sse"
    }
  }
}
```

⚠️ **Security:** Use VPN, SSH tunnel, or reverse proxy (nginx) in production!

---

## 🔧 Troubleshooting

### Container won't start
```bash
# Check logs
sudo docker logs mcp-devops-server

# Common issue: Port already in use
sudo docker stop mcp-devops-server
sudo docker rm mcp-devops-server
./run-server.sh
```

### Can't access Minikube from container
```bash
# Ensure host network mode
sudo docker run -d --name mcp-devops-server \
  --network host \
  -v ~/.kube:/root/.kube:ro \
  mcp-devops-server

# Verify minikube is running
minikube status

# Check kubeconfig
kubectl cluster-info
```

### Health check fails
```bash
# Test from host
curl http://localhost:3000/health

# If fails, check if container is running
sudo docker ps

# Check port mapping
sudo docker port mcp-devops-server
```

### Claude/Copilot not connecting
```bash
# Verify SSE endpoint
curl -N http://localhost:3000/sse

# Check config file syntax (valid JSON)
cat ~/.config/Claude/claude_desktop_config.json | jq .

# Restart Claude/VS Code completely
```

### kubectl commands fail in container
```bash
# Exec into container
sudo docker exec -it mcp-devops-server sh

# Test kubectl inside
kubectl get nodes

# If fails, check kubeconfig mount
ls -la /root/.kube/
cat /root/.kube/config
```

### Permission denied (Docker)
```bash
# Add user to docker group
sudo usermod -aG docker $USER

# Logout and login
# Or use newgrp
newgrp docker

# Now run without sudo
docker ps
```

---

## 📚 Additional Resources

- [MCP Documentation](https://modelcontextprotocol.io/)
- [MCP SDK GitHub](https://github.com/modelcontextprotocol/sdk)
- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [Docker Documentation](https://docs.docker.com/)

---

## 🎉 Summary

You've built a production-ready MCP server that:
1. ✅ Runs in Docker container
2. ✅ Exposes DevOps tools via HTTP/SSE
3. ✅ Connects to local or remote Kubernetes clusters
4. ✅ Works with Claude Desktop and VS Code Copilot
5. ✅ Uses read-only, safe operations
6. ✅ Portable across Linux/Windows/Mac

**Next Steps:**
- Add more tools (deployments, configmaps, secrets)
- Implement authentication/authorization
- Add metrics and monitoring
- Deploy to cloud (AWS ECS, GCP Cloud Run)

Happy DevOps! 🚀
