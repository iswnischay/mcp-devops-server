# Deployment Guide

## 🚀 Step 1: Push to Docker Hub (Linux)

### Login to Docker Hub
```bash
sudo docker login
```
Enter your Docker Hub username and password when prompted.

### Tag Your Image
```bash
# Replace 'yourusername' with your Docker Hub username
sudo docker tag mcp-devops-server yourusername/mcp-devops-server:latest
```

### Push to Docker Hub
```bash
sudo docker push yourusername/mcp-devops-server:latest
```

**Example:**
```bash
sudo docker tag mcp-devops-server johndoe/mcp-devops-server:latest
sudo docker push johndoe/mcp-devops-server:latest
```

---

## 💻 Step 2: Use on Windows (Docker Desktop)

### Prerequisites
- Docker Desktop installed and running
- Minikube installed
- kubectl installed

### Pull the Image
```powershell
# Replace 'yourusername' with your Docker Hub username
docker pull yourusername/mcp-devops-server:latest
```

### Start Minikube
```powershell
minikube start
```

Verify it's running:
```powershell
minikube status
kubectl cluster-info
```

### Run the Container
```powershell
docker run -d `
  --name mcp-devops-server `
  -p 3000:3000 `
  -v ${HOME}/.kube:/root/.kube:ro `
  --network host `
  yourusername/mcp-devops-server:latest
```

**Alternative (if --network host doesn't work on Windows):**
```powershell
docker run -d `
  --name mcp-devops-server `
  -p 3000:3000 `
  -v ${HOME}/.kube:/root/.kube:ro `
  yourusername/mcp-devops-server:latest
```

### Test the Server
```powershell
# Health check
curl http://localhost:3000/health

# Expected output:
# {"status":"ok","server":"mcp-devops-server","version":"1.0.0"}
```

### View Logs
```powershell
docker logs -f mcp-devops-server
```

---

## 🤖 Step 3: Configure Claude Desktop (Windows)

### Create Configuration File
**Location:** `%APPDATA%\Claude\claude_desktop_config.json`

#### Using PowerShell:
```powershell
# Create directory
New-Item -ItemType Directory -Force -Path "$env:APPDATA\Claude"

# Create config file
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

#### Or Manually:
1. Open File Explorer
2. Navigate to: `%APPDATA%\Claude`
3. Create/edit `claude_desktop_config.json`
4. Add:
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

### Restart Claude Desktop
1. Completely quit Claude Desktop (right-click system tray → Quit)
2. Reopen Claude Desktop
3. The MCP server will auto-connect

### Test Connection
Ask Claude:
```
What MCP servers are connected?
List all pods in my cluster
Show me the cluster status
Get resource usage for nodes
```

---

## 💻 Step 4: Configure VS Code Copilot (Windows)

### Install Extension
1. Open VS Code
2. Install **Copilot MCP** extension (`automatalabs.copilot-mcp`)

### Configure
Create/edit `.vscode/settings.json` in your workspace:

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

### Test
Open Copilot Chat (`Ctrl+Shift+I`) and ask:
```
@mcp list all pods
@mcp show cluster status
@mcp get resource usage for nodes
```

---

## 🔗 Step 5: Connect with n8n (Future Integration)

### Option 1: HTTP Request Node

In n8n workflow, add **HTTP Request** node:

**Configuration:**
- **Method:** POST
- **URL:** `http://localhost:3000/message`
- **Headers:** 
  - `Content-Type: application/json`
- **Body (JSON):**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "list_pods",
    "arguments": {}
  }
}
```

**Example: List Pods**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "list_pods",
    "arguments": {
      "namespace": "default"
    }
  }
}
```

**Example: Get Resource Usage**
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "get_resource_usage",
    "arguments": {
      "resource_type": "nodes"
    }
  }
}
```

**Example: Get Pod Logs**
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "get_pod_logs",
    "arguments": {
      "pod_name": "nginx-abc123",
      "namespace": "default",
      "tail": 50
    }
  }
}
```

### Option 2: n8n MCP Integration (When Available)

If n8n adds native MCP support:

1. Add **MCP Tool** node
2. Configure server URL: `http://localhost:3000/sse`
3. Select tool from dropdown
4. Set parameters
5. Execute

### Option 3: Custom n8n Node

You can create a custom n8n node for MCP integration:

**Node Structure:**
```javascript
// MCPDevOpsNode.js
export class MCPDevOpsNode implements INodeType {
  description = {
    displayName: 'MCP DevOps',
    name: 'mcpDevOps',
    group: ['transform'],
    properties: [
      {
        displayName: 'Tool',
        name: 'tool',
        type: 'options',
        options: [
          { name: 'List Pods', value: 'list_pods' },
          { name: 'Get Resource Usage', value: 'get_resource_usage' },
          { name: 'Get Cluster Status', value: 'get_cluster_status' },
          { name: 'List Services', value: 'list_services' },
          { name: 'Get HPA Status', value: 'get_hpa_status' },
          { name: 'Get Pod Logs', value: 'get_pod_logs' },
        ],
      },
      // ... parameter fields
    ],
  };
  
  async execute() {
    // Make HTTP request to MCP server
    const response = await this.helpers.request({
      method: 'POST',
      url: 'http://localhost:3000/message',
      json: {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: tool,
          arguments: args,
        },
      },
    });
    return [this.helpers.returnJsonArray(response)];
  }
}
```

---

## 🛠️ Docker Management (Windows)

### Common Commands
```powershell
# View running containers
docker ps

# View logs
docker logs -f mcp-devops-server

# Stop container
docker stop mcp-devops-server

# Remove container
docker rm mcp-devops-server

# Restart container
docker restart mcp-devops-server

# Check container health
docker inspect --format='{{.State.Health.Status}}' mcp-devops-server

# View container stats
docker stats mcp-devops-server
```

### Update to New Version
```powershell
# Stop and remove old container
docker stop mcp-devops-server
docker rm mcp-devops-server

# Pull latest version
docker pull yourusername/mcp-devops-server:latest

# Run new container
docker run -d `
  --name mcp-devops-server `
  -p 3000:3000 `
  -v ${HOME}/.kube:/root/.kube:ro `
  yourusername/mcp-devops-server:latest
```

---

## 🔐 Security Considerations

### For Production Use:

1. **Add Authentication**
   - Implement API key or token-based auth
   - Use environment variables for credentials

2. **Use HTTPS**
   - Add reverse proxy (nginx)
   - Configure SSL certificates

3. **Network Security**
   - Use VPN or SSH tunnel for remote access
   - Restrict firewall rules
   - Don't expose directly to internet

4. **RBAC in Kubernetes**
   - Use service account with limited permissions
   - Don't mount admin kubeconfig

### Example with Authentication:
```javascript
// Add to server-http.js
const AUTH_TOKEN = process.env.AUTH_TOKEN;

app.use((req, res, next) => {
  const token = req.headers.authorization;
  if (token !== `Bearer ${AUTH_TOKEN}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});
```

Then run with:
```powershell
docker run -d `
  -e AUTH_TOKEN=your-secret-token `
  -p 3000:3000 `
  yourusername/mcp-devops-server:latest
```

---

## 📊 Monitoring & Logging

### View Container Metrics
```powershell
docker stats mcp-devops-server
```

### Export Logs
```powershell
docker logs mcp-devops-server > mcp-server.log
```

### Check Health Status
```powershell
docker inspect --format='{{.State.Health.Status}}' mcp-devops-server
```

---

## ❓ Troubleshooting (Windows)

### Container won't start
```powershell
# Check Docker Desktop is running
docker version

# View error logs
docker logs mcp-devops-server
```

### Can't connect to Minikube
```powershell
# Verify Minikube is running
minikube status

# Check kubeconfig
kubectl cluster-info

# Verify config path
echo $HOME\.kube\config
```

### Port 3000 already in use
```powershell
# Find process using port
netstat -ano | findstr :3000

# Stop the process or use different port
docker run -d -p 3001:3000 ...
```

### Claude/Copilot not connecting
```powershell
# Test endpoint
curl http://localhost:3000/health
curl -N http://localhost:3000/sse

# Check config file
Get-Content "$env:APPDATA\Claude\claude_desktop_config.json"

# Restart applications
```

---

## 🎉 Quick Reference

### Essential URLs
- Health Check: `http://localhost:3000/health`
- SSE Endpoint: `http://localhost:3000/sse`

### Docker Hub
- Image: `yourusername/mcp-devops-server:latest`
- Pull: `docker pull yourusername/mcp-devops-server:latest`

### Config Files
- Claude: `%APPDATA%\Claude\claude_desktop_config.json`
- VS Code: `.vscode/settings.json`

### Support
- Check logs: `docker logs -f mcp-devops-server`
- Health status: `curl http://localhost:3000/health`
- See [README.md](README.md) for complete documentation
