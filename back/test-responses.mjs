// End-to-end test for `/responses`: a dummy upstream records what the proxy
// forwarded, and the client must receive the upstream stream unchanged.
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const children = [];

const freePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

const received = [];
const upstream = http.createServer((req, res) => {
  const chunks = [];
  req.on("data", (chunk) => chunks.push(chunk));
  req.on("end", () => {
    received.push({
      url: req.url,
      headers: req.headers,
      body: JSON.parse(Buffer.concat(chunks).toString("utf8")),
    });
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.write('data: {"type":"response.output_text.delta","delta":"Hi"}\n\n');
    res.write('data: {"type":"response.completed","response":{"usage":{"input_tokens":1,"output_tokens":1,"total_tokens":2}}}\n\n');
    res.end();
  });
});

const waitFor = async (url, attempts = 100) => {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out waiting for ${url}`);
};

try {
  await new Promise((resolve) => upstream.listen(0, "127.0.0.1", resolve));
  const upstreamPort = upstream.address().port;
  const port = await freePort();

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "chat-ai-responses-"));
  const configPath = path.join(tempDir, "back.json");
  await fs.writeFile(
    configPath,
    JSON.stringify({
      port,
      apiEndpoint: `http://127.0.0.1:${upstreamPort}`,
      apiKey: "test-key",
      serviceName: "Test",
      testMode: false,
    }),
  );

  const child = spawn(process.execPath, [path.join(here, "service.mjs")], {
    env: { ...process.env, CONFIG_LOCATION: configPath },
    stdio: "ignore",
  });
  children.push(child);

  await waitFor(`http://127.0.0.1:${port}/user`);

  const body = {
    model: "openai-gpt6-astra",
    input: [{ role: "user", content: "hello" }],
    stream: true,
    store: false,
    reasoning: { effort: "high" },
  };
  const response = await fetch(`http://127.0.0.1:${port}/responses`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "inference-id": "user-1",
      oidc_claim_uid: "uid-9",
    },
    body: JSON.stringify(body),
  });

  assert.equal(response.status, 200);
  const text = await response.text();
  assert.match(text, /response\.completed/);

  assert.equal(received.length, 1);
  assert.equal(received[0].url, "/responses");
  assert.deepEqual(received[0].body, body);
  assert.equal(received[0].headers["inference-service"], "openai-gpt6-astra");
  assert.equal(received[0].headers["inference-portal"], "Test");
  assert.equal(received[0].headers.user, "uid-9");
  assert.equal(received[0].headers["inference-id"], "user-1");
  assert.equal(received[0].headers.authorization, "Bearer test-key");

  console.log("responses proxy: ok");
} finally {
  for (const child of children) child.kill("SIGTERM");
  upstream.close();
}
