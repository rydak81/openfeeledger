import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createServer } from "./tools.ts";

const limit = 256 * 1024;
export async function handleMcp(request: Request) {
  const origin = request.headers.get("origin");
  const host = process.env.OPENFEELEDGER_SITE_URL || new URL(request.url).origin;
  if (origin && origin !== new URL(host).origin) return new Response("Untrusted origin", { status: 403 });
  if (!request.body) return new Response("Expected JSON", { status: 400 });
  const reader = request.body.getReader();
  let length = 0;
  const buffer = new Uint8Array(limit);
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if ((length += value.byteLength) > limit) {
      await reader.cancel();
      return new Response("Request too large", { status: 413 });
    }
    buffer.set(value, length - value.byteLength);
  }
  let parsedBody;
  try {
    parsedBody = JSON.parse(new TextDecoder().decode(buffer.subarray(0, length)));
  } catch {
    return Response.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Invalid JSON" } },
      { status: 400 },
    );
  }
  // Isolate requests. No shared sessions, stored uploads, writes or server-initiated events.
  const server = createServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request, { parsedBody });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } finally {
    await server.close();
  }
}
