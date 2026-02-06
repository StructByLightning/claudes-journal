import express from "express";
import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {StreamableHTTPServerTransport} from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {registerTools} from "./tools.js";

const PORT = process.env.PORT || 3001;

const server = new McpServer({
  name: "claude-journal",
  version: "1.0.0",
});

registerTools(server);

const app = express();
app.use(express.json());

app.post("/mcp", async (req, res) => {
  try {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    res.on("close", () => {
      transport.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("MCP request error:", err);
    if (!res.headersSent) {
      res.status(500).json({error: "Internal server error"});
    }
  }
});

app.get("/mcp", async (req, res) => {
  res.writeHead(405).end(JSON.stringify({error: "Method not allowed. Use POST for stateless requests."}));
});

app.delete("/mcp", async (req, res) => {
  res.writeHead(405).end(JSON.stringify({error: "Method not allowed. Stateless server does not support session termination."}));
});

app.listen(PORT, () => {
  console.log(`Claude Journal MCP server running on http://localhost:${PORT}/mcp`);
});
