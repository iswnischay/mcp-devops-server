#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { exec } from 'child_process';
import { promisify } from 'util';
import express from 'express';

const execAsync = promisify(exec);
const app = express();
const PORT = process.env.PORT || 3000;

// Initialize MCP server
const server = new Server(
  {
    name: 'mcp-devops-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool definitions
const TOOLS = [
  {
    name: 'list_pods',
    description: 'List all pods in the cluster with their status, namespace, and age',
    inputSchema: {
      type: 'object',
      properties: {
        namespace: {
          type: 'string',
          description: 'Namespace to list pods from (optional, defaults to all namespaces)',
        },
      },
    },
  },
  {
    name: 'get_resource_usage',
    description: 'Get CPU and memory usage for nodes or pods in the cluster',
    inputSchema: {
      type: 'object',
      properties: {
        resource_type: {
          type: 'string',
          enum: ['nodes', 'pods'],
          description: 'Type of resource to check (nodes or pods)',
        },
        namespace: {
          type: 'string',
          description: 'Namespace for pods (optional, only applies when resource_type is pods)',
        },
      },
      required: ['resource_type'],
    },
  },
  {
    name: 'get_cluster_status',
    description: 'Get the overall status of the Kubernetes cluster including nodes and system pods',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'list_services',
    description: 'List all services in the cluster with their type, cluster IP, and ports',
    inputSchema: {
      type: 'object',
      properties: {
        namespace: {
          type: 'string',
          description: 'Namespace to list services from (optional, defaults to all namespaces)',
        },
      },
    },
  },
  {
    name: 'get_hpa_status',
    description: 'Get Horizontal Pod Autoscaler (HPA) status showing current/desired replicas and metrics',
    inputSchema: {
      type: 'object',
      properties: {
        namespace: {
          type: 'string',
          description: 'Namespace to check HPA status (optional, defaults to all namespaces)',
        },
      },
    },
  },
  {
    name: 'get_pod_logs',
    description: 'Get logs from a specific pod',
    inputSchema: {
      type: 'object',
      properties: {
        pod_name: {
          type: 'string',
          description: 'Name of the pod to get logs from',
        },
        namespace: {
          type: 'string',
          description: 'Namespace of the pod (optional, defaults to default)',
        },
        tail: {
          type: 'number',
          description: 'Number of lines to show from the end of logs (optional, defaults to 100)',
        },
      },
      required: ['pod_name'],
    },
  },
];

// Helper function to execute kubectl commands safely
async function executeKubectl(args) {
  try {
    const { stdout, stderr } = await execAsync(`kubectl ${args}`);
    if (stderr && !stdout) {
      throw new Error(stderr);
    }
    return stdout;
  } catch (error) {
    throw new Error(`kubectl command failed: ${error.message}`);
  }
}

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: TOOLS,
  };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result;

    switch (name) {
      case 'list_pods': {
        const namespace = args?.namespace ? `-n ${args.namespace}` : '--all-namespaces';
        result = await executeKubectl(`get pods ${namespace} -o wide`);
        break;
      }

      case 'get_resource_usage': {
        const resourceType = args.resource_type;
        if (resourceType === 'nodes') {
          result = await executeKubectl('top nodes');
        } else if (resourceType === 'pods') {
          const namespace = args?.namespace ? `-n ${args.namespace}` : '--all-namespaces';
          result = await executeKubectl(`top pods ${namespace}`);
        } else {
          throw new Error('Invalid resource_type. Must be "nodes" or "pods"');
        }
        break;
      }

      case 'get_cluster_status': {
        const nodes = await executeKubectl('get nodes');
        const systemPods = await executeKubectl('get pods -n kube-system');
        result = `=== NODES ===\n${nodes}\n\n=== SYSTEM PODS ===\n${systemPods}`;
        break;
      }

      case 'list_services': {
        const namespace = args?.namespace ? `-n ${args.namespace}` : '--all-namespaces';
        result = await executeKubectl(`get services ${namespace} -o wide`);
        break;
      }

      case 'get_hpa_status': {
        const namespace = args?.namespace ? `-n ${args.namespace}` : '--all-namespaces';
        result = await executeKubectl(`get hpa ${namespace}`);
        break;
      }

      case 'get_pod_logs': {
        const podName = args.pod_name;
        const namespace = args?.namespace || 'default';
        const tail = args?.tail || 100;
        result = await executeKubectl(`logs ${podName} -n ${namespace} --tail=${tail}`);
        break;
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: result,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

// Setup Express routes for SSE
app.get('/sse', async (req, res) => {
  console.log('New SSE connection');
  const transport = new SSEServerTransport('/message', res);
  await server.connect(transport);
});

app.post('/message', async (req, res) => {
  // Handle incoming messages
  res.status(200).end();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', server: 'mcp-devops-server', version: '1.0.0' });
});

// Start HTTP server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`MCP DevOps Server (HTTP/SSE) listening on http://0.0.0.0:${PORT}`);
  console.log(`SSE endpoint: http://0.0.0.0:${PORT}/sse`);
  console.log(`Health check: http://0.0.0.0:${PORT}/health`);
});
