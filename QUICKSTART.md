# Quick Reference

## Start Server
```bash
./run-server.sh
```

## Test Health
```bash
curl http://localhost:3000/health
```

## Docker Commands
```bash
# View logs
sudo docker logs -f mcp-devops-server

# Stop
sudo docker stop mcp-devops-server

# Remove
sudo docker rm mcp-devops-server

# Rebuild
sudo docker build -t mcp-devops-server .
```

## Claude Desktop Config
**File:** `~/.config/Claude/claude_desktop_config.json` (Linux)
**File:** `%APPDATA%\Claude\claude_desktop_config.json` (Windows)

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

## VS Code Copilot Config
**File:** `.vscode/settings.json`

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

## Export/Import
```bash
# Export
sudo docker save mcp-devops-server > mcp-devops-server.tar

# Import
docker load -i mcp-devops-server.tar
```

## Push to Docker Hub
```bash
sudo docker login
sudo docker tag mcp-devops-server yourusername/mcp-devops-server:latest
sudo docker push yourusername/mcp-devops-server:latest
```
