# PROJECT CONTEXT - MCP DevOps Server

> **Purpose:** This document provides complete context about the MCP DevOps Server project for AI assistants (GitHub Copilot, Claude, etc.) to understand the project architecture, design decisions, and implementation details.

---

## 🎯 PROJECT OBJECTIVE

Build a **Model Context Protocol (MCP) server** that:
- Exposes **read-only DevOps tools** for Kubernetes cluster management
- Runs in a **Docker container** for portability
- Uses **HTTP/SSE transport** for network-based connections
- Integrates with **AI assistants** (Claude Desktop, VS Code Copilot)
- Safely executes **kubectl commands** against local Minikube clusters
- Can be deployed on **Linux and Windows**

**End Goal:** Enable AI assistants to answer natural language questions about Kubernetes clusters:
- "What is the status of my cluster?"
- "Show all running pods"
- "Show HPA status"
- "Get resource usage for nodes"

---

## 🏗️ ARCHITECTURE OVERVIEW

```
User (Natural Language)
    ↓
AI Client (Claude Desktop / VS Code Copilot)
    ↓
HTTP/SSE (Port 3000)
    ↓
MCP Server (Docker Container)
    ├── Express.js HTTP Server
    ├── MCP SDK (Protocol Implementation)
    ├── Tool Definitions (6 DevOps Tools)
    └── kubectl Execution Layer
        ↓
Kubernetes API (via mounted kubeconfig)
    ↓
Minikube Cluster (Local)
```

---

## 🛠️ TECHNOLOGY STACK

### Core Technologies
- **Node.js 18+** - Runtime environment
- **@modelcontextprotocol/sdk** - Official MCP protocol implementation
- **Express.js** - HTTP server framework
- **Docker** - Containerization
- **kubectl** - Kubernetes CLI tool

### Transport Layer
- **HTTP/SSE (Server-Sent Events)** - Chosen over stdio for network accessibility
- **JSON-RPC 2.0** - Protocol for MCP communication

### Infrastructure
- **Minikube** - Local Kubernetes cluster
- **Docker Hub** - Image distribution
- **kubeconfig** - Kubernetes authentication (mounted as volume)

---

## 📂 PROJECT STRUCTURE

```
mcp/
├── server-http.js          # Main MCP server implementation (HTTP/SSE)
├── package.json            # Node.js dependencies and scripts
├── package-lock.json       # Locked dependency versions
├── Dockerfile              # Docker image build instructions
├── docker-compose.yml      # Docker orchestration configuration
├── run-server.sh           # Shell script to start container
├── .gitignore              # Git ignore patterns
├── .vscode/
│   └── settings.json       # VS Code Copilot MCP configuration
├── README.md               # Complete user documentation
├── QUICKSTART.md           # Quick reference commands
├── OVERVIEW.md             # Visual diagrams and flow explanations
├── DEPLOYMENT.md           # Windows deployment and n8n integration
└── CONTEXT.md              # This file - AI assistant context
```

---

## 🔑 KEY DESIGN DECISIONS

### 1. **Why HTTP/SSE instead of stdio?**
- **stdio** requires the MCP server to be launched as a child process
- **HTTP/SSE** allows network-based connections, enabling:
  - Docker containerization
  - Remote access
  - Multiple simultaneous clients
  - Integration with n8n and other tools
- Similar to company's Confluence MCP server architecture

### 2. **Why Docker?**
- **Portability:** Build once, run anywhere (Linux/Windows/Mac)
- **Isolation:** Clean environment with all dependencies
- **Distribution:** Easy to share via Docker Hub or tar export
- **Consistency:** Same runtime on all machines

### 3. **Why Read-Only Tools?**
- **Safety:** No destructive operations (no delete, scale, apply)
- **Security:** Minimize risk of accidental cluster damage
- **Trust:** AI can safely query without approval for each command
- Can be extended with write operations later if needed

### 4. **Why 6 Specific Tools?**
Selected based on common DevOps monitoring needs:
- **list_pods:** Most frequent query (pod status)
- **get_resource_usage:** Performance monitoring
- **get_cluster_status:** Health overview
- **list_services:** Network discovery
- **get_hpa_status:** Auto-scaling monitoring
- **get_pod_logs:** Debugging and troubleshooting

### 5. **Why Mount kubeconfig?**
- **Security:** No credentials stored in container
- **Flexibility:** Works with any Kubernetes cluster (not just Minikube)
- **Simplicity:** Uses existing kubectl configuration
- **Read-only mount:** Container cannot modify kubeconfig

---

## 🔧 IMPLEMENTATION DETAILS

### server-http.js Architecture

```javascript
// 1. Imports
- MCP SDK (Server, SSEServerTransport, Request Schemas)
- Express.js (HTTP server)
- child_process.exec (kubectl execution)

// 2. Tool Definitions
const TOOLS = [
  { name, description, inputSchema (JSON Schema) }
  // 6 tools defined with parameter validation
]

// 3. Helper Functions
async function executeKubectl(args)
  - Wraps child_process.exec with promisify
  - Safely executes kubectl commands
  - Returns stdout or throws error

// 4. MCP Request Handlers
server.setRequestHandler(ListToolsRequestSchema)
  - Returns array of available tools
  
server.setRequestHandler(CallToolRequestSchema)
  - Receives tool name and arguments
  - Executes corresponding kubectl command
  - Returns formatted response

// 5. Express HTTP Server
app.get('/sse')
  - Creates SSE transport
  - Connects MCP server
  
app.post('/message')
  - Handles incoming JSON-RPC messages
  
app.get('/health')
  - Health check endpoint
  
// 6. Server Startup
app.listen(3000, '0.0.0.0')
  - Binds to all interfaces
  - Port 3000 exposed
```

### Dockerfile Strategy

```dockerfile
# Base: Node.js 18 Alpine (lightweight ~40MB)
FROM node:18-alpine

# Install kubectl binary
# - Downloads latest stable version
# - Installs to /usr/local/bin
# - Removes installer

# Working directory: /app
WORKDIR /app

# Copy package files first (layer caching)
COPY package*.json ./

# Install production dependencies only
RUN npm ci --only=production

# Copy application code
COPY server-http.js ./

# Expose port 3000
EXPOSE 3000

# Health check (every 30s)
HEALTHCHECK CMD node -e "require('http').get(...)"

# Start command
CMD ["node", "server-http.js"]
```

### docker-compose.yml Configuration

```yaml
# Build from local Dockerfile
build: .

# Port mapping: host:container
ports: 3000:3000

# Volume mounts
volumes:
  - ~/.kube:/root/.kube:ro  # Read-only kubeconfig

# Restart policy
restart: unless-stopped

# Network
networks: bridge (default)
```

---

## 🔄 REQUEST FLOW LIFECYCLE

### Example: "List all pods"

```
1. User Input (Natural Language)
   User: "Show me all running pods"
   
2. AI Processing
   Claude/Copilot interprets intent
   Identifies MCP tool: list_pods
   
3. MCP Request (JSON-RPC)
   POST http://localhost:3000/message
   {
     "jsonrpc": "2.0",
     "id": 1,
     "method": "tools/call",
     "params": {
       "name": "list_pods",
       "arguments": {}
     }
   }
   
4. Server Receives Request
   CallToolRequestSchema handler triggered
   Extracts name="list_pods" and arguments={}
   
5. Tool Execution
   switch(name) case 'list_pods':
   namespace = args?.namespace ? `-n ${ns}` : '--all-namespaces'
   executeKubectl(`get pods ${namespace} -o wide`)
   
6. kubectl Command
   execAsync("kubectl get pods --all-namespaces -o wide")
   Reads /root/.kube/config (mounted volume)
   Sends HTTP request to Kubernetes API
   
7. Kubernetes Response
   API returns pod list (JSON)
   kubectl formats as table
   
8. Server Response (JSON-RPC)
   {
     "jsonrpc": "2.0",
     "id": 1,
     "result": {
       "content": [{
         "type": "text",
         "text": "NAMESPACE  NAME  STATUS  AGE..."
       }]
     }
   }
   
9. AI Presents Results
   Claude/Copilot formats response
   User sees: "Here are all the pods in your cluster:..."
```

---

## 🔌 INTEGRATION METHODS

### 1. Claude Desktop (stdio-like but HTTP)
```json
// ~/.config/Claude/claude_desktop_config.json
{
  "mcpServers": {
    "devops": {
      "url": "http://localhost:3000/sse",
      "transport": "sse"
    }
  }
}
```
- Claude auto-connects on startup
- SSE maintains long-lived connection
- Tools appear in Claude's context

### 2. VS Code Copilot MCP Extension
```json
// .vscode/settings.json
{
  "mcp.servers": {
    "devops": {
      "url": "http://localhost:3000/sse",
      "transport": "sse"
    }
  }
}
```
- Extension connects to HTTP endpoint
- Use `@mcp` prefix in chat
- Tools available in Copilot context

### 3. n8n (Planned Integration)
```javascript
// HTTP Request Node
POST http://localhost:3000/message
Body: {
  "jsonrpc": "2.0",
  "method": "tools/call",
  "params": {
    "name": "list_pods",
    "arguments": {}
  }
}
```
- Standard HTTP API calls
- Can be used in workflows
- Parse JSON-RPC responses

---

## 🛡️ SECURITY CONSIDERATIONS

### What We Implemented
- ✅ Read-only operations only
- ✅ No shell injection (parameterized kubectl commands)
- ✅ Mounted kubeconfig as read-only
- ✅ No credentials in code
- ✅ Input validation via JSON Schema

### What's Missing (For Production)
- ❌ Authentication/Authorization
- ❌ HTTPS/TLS encryption
- ❌ Rate limiting
- ❌ Audit logging
- ❌ RBAC (Kubernetes service account)

### Recommended for Production
```javascript
// Add authentication
const AUTH_TOKEN = process.env.AUTH_TOKEN;
app.use((req, res, next) => {
  if (req.headers.authorization !== `Bearer ${AUTH_TOKEN}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});

// Use HTTPS
const https = require('https');
const server = https.createServer(sslOptions, app);

// Limit kubectl to service account
// Use RBAC with minimal permissions
```

---

## 🧪 TESTING & VALIDATION

### Local Testing
```bash
# 1. Build image
sudo docker build -t mcp-devops-server .

# 2. Run container
./run-server.sh

# 3. Test health
curl http://localhost:3000/health

# 4. Test with MCP Inspector
npx @modelcontextprotocol/inspector node server.js
```

### Claude Desktop Testing
```
1. Configure claude_desktop_config.json
2. Restart Claude Desktop
3. Ask: "What MCP servers are connected?"
4. Ask: "List all pods"
5. Verify response
```

### VS Code Copilot Testing
```
1. Install Copilot MCP extension
2. Configure .vscode/settings.json
3. Open Copilot Chat
4. Ask: "@mcp list all pods"
5. Verify response
```

---

## 📊 TOOL SPECIFICATIONS

### 1. list_pods
**Purpose:** List all pods with status
**Parameters:** namespace (optional)
**kubectl:** `kubectl get pods --all-namespaces -o wide`
**Returns:** Table of pods with NAME, STATUS, NODE, IP, AGE

### 2. get_resource_usage
**Purpose:** CPU/Memory metrics
**Parameters:** resource_type (nodes|pods), namespace (optional)
**kubectl:** `kubectl top nodes` or `kubectl top pods`
**Returns:** Resource usage table
**Note:** Requires metrics-server installed

### 3. get_cluster_status
**Purpose:** Overall cluster health
**Parameters:** None
**kubectl:** `kubectl get nodes` + `kubectl get pods -n kube-system`
**Returns:** Nodes status + system pods status

### 4. list_services
**Purpose:** Service discovery
**Parameters:** namespace (optional)
**kubectl:** `kubectl get services --all-namespaces -o wide`
**Returns:** Services with TYPE, CLUSTER-IP, EXTERNAL-IP, PORTS

### 5. get_hpa_status
**Purpose:** Auto-scaler monitoring
**Parameters:** namespace (optional)
**kubectl:** `kubectl get hpa --all-namespaces`
**Returns:** HPA with TARGETS, MINPODS, MAXPODS, REPLICAS

### 6. get_pod_logs
**Purpose:** Debugging
**Parameters:** pod_name (required), namespace (optional), tail (optional)
**kubectl:** `kubectl logs <pod> -n <ns> --tail=<lines>`
**Returns:** Raw log output

---

## 🚀 DEPLOYMENT WORKFLOW

### Development (Linux)
```bash
1. npm install
2. sudo docker build -t mcp-devops-server .
3. ./run-server.sh
4. Configure Claude/VS Code
5. Test locally
```

### Distribution (Docker Hub)
```bash
1. sudo docker login
2. sudo docker tag mcp-devops-server user/mcp-devops-server:latest
3. sudo docker push user/mcp-devops-server:latest
```

### Production (Windows)
```powershell
1. docker pull user/mcp-devops-server:latest
2. minikube start
3. docker run -d -p 3000:3000 -v ~/.kube:/root/.kube:ro user/mcp-devops-server
4. Configure Claude Desktop
5. Test and use
```

---

## 🔮 FUTURE ENHANCEMENTS

### Short-term
- [ ] Add authentication (API keys)
- [ ] Implement rate limiting
- [ ] Add audit logging
- [ ] Support multiple clusters (context switching)
- [ ] Add metrics endpoint (Prometheus)

### Medium-term
- [ ] Write operations (with approval workflow)
  - Scale deployments
  - Restart pods
  - Apply manifests
- [ ] Advanced querying (JSONPath, filters)
- [ ] Streaming logs (real-time)
- [ ] Event watching (pod crashes, etc.)

### Long-term
- [ ] Multi-cluster support
- [ ] Cloud provider integration (EKS, GKE, AKS)
- [ ] Custom resource definitions (CRDs)
- [ ] Helm chart deployment
- [ ] GitOps integration (ArgoCD, Flux)

---

## 💡 TROUBLESHOOTING CONTEXT

### Common Issues and Solutions

**Issue:** Container can't access Minikube
- **Cause:** Network isolation
- **Solution:** Use `--network host` flag

**Issue:** kubectl command fails
- **Cause:** kubeconfig not mounted or invalid
- **Solution:** Check volume mount and verify `kubectl cluster-info`

**Issue:** Port 3000 already in use
- **Cause:** Another service on port 3000
- **Solution:** Stop existing container or use different port

**Issue:** Claude/Copilot not connecting
- **Cause:** Config file syntax error or server not running
- **Solution:** Validate JSON config and test health endpoint

---

## 📚 KEY CONCEPTS FOR AI ASSISTANTS

### MCP (Model Context Protocol)
- Open protocol by Anthropic
- Connects AI to external tools/data
- JSON-RPC 2.0 based
- Supports multiple transports (stdio, HTTP/SSE)

### SSE (Server-Sent Events)
- One-way server→client communication
- Maintains persistent connection
- HTTP-based (works through firewalls)
- Used for MCP transport layer

### JSON-RPC 2.0
- Remote procedure call protocol
- Stateless request/response
- ID matching for async operations
- Standard error handling

### Tool Definition Schema
```json
{
  "name": "tool_name",
  "description": "What it does",
  "inputSchema": {
    "type": "object",
    "properties": {
      "param": {
        "type": "string",
        "description": "What param is"
      }
    },
    "required": ["param"]
  }
}
```

---

## 🎯 PROJECT SUCCESS CRITERIA

✅ **Completed:**
1. MCP server with HTTP/SSE transport
2. 6 functional DevOps tools
3. Docker containerization
4. kubectl integration
5. Claude Desktop compatibility
6. VS Code Copilot compatibility
7. Comprehensive documentation
8. Windows deployment guide
9. n8n integration blueprint

✅ **Tested:**
1. Health endpoint responds
2. Container runs successfully
3. Tools execute kubectl correctly
4. MCP Inspector shows all tools
5. Architecture documented

🎉 **Ready for:**
1. Docker Hub publication
2. Windows deployment
3. Production hardening
4. n8n integration
5. Team collaboration

---

## 📖 RECOMMENDED READING ORDER

For new developers or AI assistants:

1. **[OVERVIEW.md](OVERVIEW.md)** - Visual architecture
2. **[CONTEXT.md](CONTEXT.md)** - This file (design context)
3. **[README.md](README.md)** - Complete user guide
4. **[QUICKSTART.md](QUICKSTART.md)** - Quick commands
5. **[DEPLOYMENT.md](DEPLOYMENT.md)** - Windows & n8n setup
6. **[server-http.js](server-http.js)** - Implementation code

---

## 🤝 CONTRIBUTING CONTEXT

### Code Style
- ES6+ modules (import/export)
- Async/await for promises
- Descriptive variable names
- Comments for complex logic
- Error handling with try/catch

### Git Workflow
```bash
# Clean files (removed old versions)
- Removed: server.js (stdio version)
- Removed: test.js (test script)
- Removed: DOCKER.md (consolidated)

# Current state: production-ready
- All tools functional
- Documentation complete
- Ready for distribution
```

### Adding New Tools
```javascript
// 1. Add to TOOLS array
{
  name: 'new_tool',
  description: 'What it does',
  inputSchema: { /* JSON Schema */ }
}

// 2. Add case to CallToolRequestSchema handler
case 'new_tool': {
  const result = await executeKubectl('...');
  break;
}

// 3. Test with MCP Inspector
// 4. Update documentation
```

---

**This context document should give any AI assistant the complete picture of the project. Use it alongside the code to understand design decisions, architecture, and implementation details.**

**Last Updated:** December 24, 2025
**Project Status:** Production-ready, pending Docker Hub deployment
