# Project Overview

## 📂 Final File Structure

```
mcp/
├── 📄 server-http.js          ⭐ Main MCP server (HTTP/SSE)
├── 📦 package.json            ⭐ Dependencies & scripts
├── 📦 package-lock.json       ⭐ Locked versions
├── 🐳 Dockerfile              ⭐ Docker image definition
├── 🐳 docker-compose.yml      ⭐ Docker Compose config
├── 🚀 run-server.sh           ⭐ Start script
├── 📖 README.md               ⭐ Complete documentation
├── 📖 QUICKSTART.md           ⭐ Quick reference
├── 🙈 .gitignore              Git ignore patterns
├── 📁 .vscode/
│   └── ⚙️ settings.json       ⭐ VS Code MCP config
└── 📁 node_modules/           NPM packages (auto-generated)
```

**⭐ = Essential files**

---

## 🔄 How Everything Connects

### 1️⃣ **Development Files**
```
package.json ──► Defines dependencies
                 (@modelcontextprotocol/sdk, express)
                 
server-http.js ──► Implements MCP server
                   - 6 DevOps tools
                   - HTTP/SSE transport
                   - kubectl execution
```

### 2️⃣ **Docker Containerization**
```
Dockerfile ──────► Build instructions
                   - Node.js 18 Alpine base
                   - Install kubectl
                   - Copy & install app
                   
docker-compose.yml ► Simplified deployment
                     - Port mapping (3000)
                     - Volume mounts (kubeconfig)
                     
run-server.sh ────► Quick start script
                    - Runs docker with proper flags
```

### 3️⃣ **AI Client Configuration**
```
.vscode/settings.json ──► VS Code Copilot MCP
                           URL: http://localhost:3000/sse
                           
Claude config ───────────► Claude Desktop MCP
~/.config/Claude/          URL: http://localhost:3000/sse
claude_desktop_config.json
```

---

## 🌐 Connection Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERACTION                         │
└────────────────────────────┬────────────────────────────────────┘
                             │
                ┌────────────┴───────────┐
                │                        │
        ┌───────▼──────┐        ┌───────▼──────┐
        │ Claude       │        │ VS Code      │
        │ Desktop      │        │ Copilot      │
        └──────┬───────┘        └──────┬───────┘
               │                       │
               │  "List all pods"      │  "@mcp list pods"
               │                       │
               └───────┬───────────────┘
                       │
                       │ HTTP/SSE Request
                       │ POST to /message
                       │
            ┌──────────▼───────────┐
            │   MCP SERVER         │
            │   (Docker Container) │
            │                      │
            │   Port: 3000         │
            │   Transport: SSE     │
            │                      │
            │   server-http.js     │
            │   - Express.js       │
            │   - MCP SDK          │
            │   - Tool handlers    │
            └──────────┬───────────┘
                       │
                       │ Execute kubectl command
                       │ kubectl get pods --all-namespaces
                       │
                       │ Volume mount: ~/.kube -> /root/.kube
                       │
            ┌──────────▼────────────┐
            │   KUBERNETES CLUSTER  │
            │   (Minikube)          │
            │                       │
            │   - API Server        │
            │   - Pods, Services    │
            │   - Nodes, HPA        │
            └───────────────────────┘
```

---

## 🔧 Tool Execution Lifecycle

```
1. AI Request
   Claude: "List all pods"
   ↓
   
2. MCP Client → Server
   {
     "method": "tools/call",
     "params": {
       "name": "list_pods",
       "arguments": {}
     }
   }
   ↓
   
3. Server Receives Request
   server-http.js:CallToolRequestSchema handler
   ↓
   
4. Execute kubectl Command
   execAsync("kubectl get pods --all-namespaces -o wide")
   ↓
   
5. kubectl → Kubernetes API
   HTTP request to minikube API server
   ↓
   
6. Kubernetes Response
   JSON with pod data
   ↓
   
7. Server Formats Response
   {
     "content": [{
       "type": "text",
       "text": "NAMESPACE  NAME  STATUS  ..."
     }]
   }
   ↓
   
8. MCP Client Receives
   Parses response
   ↓
   
9. AI Presents to User
   Claude: "Here are all the pods in your cluster:..."
```

---

## 🏗️ Build & Deploy Process

```
┌─────────────┐
│ Source Code │
│             │
│ *.js        │
│ package.json│
└──────┬──────┘
       │
       │ npm install
       │
┌──────▼──────┐
│ Dependencies│
│             │
│ node_modules│
└──────┬──────┘
       │
       │ docker build
       │
┌──────▼──────┐
│ Docker Image│
│             │
│ Node + Code │
│ + kubectl   │
└──────┬──────┘
       │
       │ docker run
       │
┌──────▼──────┐
│  Container  │
│             │
│ Running on  │
│ port 3000   │
└──────┬──────┘
       │
       │ Configure
       │
┌──────▼──────┐
│ AI Clients  │
│             │
│ Connected & │
│ Ready       │
└─────────────┘
```

---

## 🎯 What Each File Does

### **server-http.js** (Core Logic)
- Imports MCP SDK and Express
- Defines 6 tools with JSON schemas
- Sets up HTTP server on port 3000
- Handles SSE connections at `/sse`
- Executes kubectl commands safely
- Returns formatted responses

### **package.json** (Dependencies)
- Specifies Node.js 18+ requirement
- Lists dependencies (MCP SDK, Express)
- Defines npm scripts (start, start:http)

### **Dockerfile** (Containerization)
- Starts with Node.js 18 Alpine
- Installs curl and kubectl
- Copies app files
- Installs production dependencies
- Exposes port 3000
- Runs server-http.js

### **docker-compose.yml** (Orchestration)
- Builds from Dockerfile
- Maps port 3000
- Mounts kubeconfig volume
- Configures restart policy

### **run-server.sh** (Convenience)
- Stops existing container
- Starts new container with proper flags
- Displays connection info

### **.vscode/settings.json** (IDE Config)
- Configures Copilot MCP extension
- Points to http://localhost:3000/sse

### **README.md** (Documentation)
- Complete guide (this file!)
- Architecture diagrams
- Setup instructions
- Troubleshooting

---

## 🚀 Quick Commands Summary

```bash
# Build
sudo docker build -t mcp-devops-server .

# Run
./run-server.sh

# Test
curl http://localhost:3000/health

# Logs
sudo docker logs -f mcp-devops-server

# Stop
sudo docker stop mcp-devops-server && sudo docker rm mcp-devops-server

# Export
sudo docker save mcp-devops-server > mcp-devops-server.tar

# Import
docker load -i mcp-devops-server.tar
```

---

## ✨ Key Features Summary

✅ **Read-only Operations** - No destructive kubectl commands
✅ **Containerized** - Portable, reproducible environment
✅ **HTTP/SSE Transport** - Network-accessible MCP server
✅ **Multi-platform** - Works on Linux, Windows, Mac
✅ **AI-ready** - Claude Desktop & VS Code Copilot support
✅ **6 DevOps Tools** - Comprehensive Kubernetes monitoring
✅ **Docker Hub Compatible** - Easy distribution
✅ **Health Checks** - Built-in monitoring
✅ **Secure** - Mounted kubeconfig, no hardcoded credentials

---

**You're all set! 🎉**

See [README.md](README.md) for complete documentation.
See [QUICKSTART.md](QUICKSTART.md) for quick reference.
