import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const serverPath = resolve(__dirname, "./server.ts");

function runMcpSession(requests: object[]): Promise<Record<string, unknown>[]> {
  return new Promise((res, rej) => {
    const child = spawn(process.execPath, [serverPath], { stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (err += d.toString()));
    child.on("error", rej);
    child.on("close", (code) => {
      if (code !== 0) return rej(new Error(`MCP exited ${code}: ${err}`));
      const lines = out.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
      res(lines);
    });
    for (const r of requests) child.stdin.write(JSON.stringify(r) + "\n");
    child.stdin.end();
  });
}

test("MCP server responds to initialize, tools/list, get_fees, and calculate_margin over stdio", async () => {
  const responses = await runMcpSession([
    { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
    { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_fees", arguments: {} } },
    {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "calculate_margin",
        arguments: { marketplace: "amazon", category: "everything-else", salePrice: 40, cogs: 10, fulfillmentCost: 5.5 },
      },
    },
    {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: {
        name: "calculate_margin",
        arguments: { marketplace: "amazon", category: "everything-else", salePrice: 25, cogs: 4.25, fulfillmentCost: null },
      },
    },
  ]);

  assert.equal(responses.length, 5);
  assert.equal((responses[0].result as { serverInfo: { name: string } }).serverInfo.name, "openfeeledger-mcp");
  const tools = (responses[1].result as { tools: { name: string }[] }).tools.map((t) => t.name);
  assert.deepEqual(tools, ["get_fees", "calculate_margin", "compare_marketplaces"]);

  const feeData = JSON.parse((responses[2].result as { content: { text: string }[] }).content[0].text);
  assert.equal(feeData.marketplaces.length, 6);
  assert.ok(feeData.marketplaces.some((m: { slug: string }) => m.slug === "tiktok-shop"));

  const marginData = JSON.parse((responses[3].result as { content: { text: string }[] }).content[0].text);
  assert.equal(marginData.totalMarketplaceFees, 6);
  assert.equal(marginData.netProfit, 18.5);

  const unknownCost = JSON.parse((responses[4].result as { content: { text: string }[] }).content[0].text);
  assert.equal(unknownCost.fulfillmentCost, null);
  assert.equal(unknownCost.netProfit, null);
});
