const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

async function listen(server) {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return server.address().port;
}

async function getFreePort() {
  const server = http.createServer();
  const port = await listen(server);
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function waitForHealth(url, child) {
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error("test server exited before becoming healthy");
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
  throw new Error("test server did not become healthy");
}

function parseSse(text) {
  return String(text)
    .split(/\r?\n\r?\n/)
    .map((frame) => {
      let event = "message";
      const data = [];
      for (const line of frame.split(/\r?\n/)) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        if (line.startsWith("data:")) data.push(line.slice(5).trim());
      }
      if (!data.length) return null;
      return { event, data: JSON.parse(data.join("\n")) };
    })
    .filter(Boolean);
}

test("stream completion returns a small summary and history detail stays lazy", { timeout: 15000 }, async () => {
  const answer = "## 结论\n韩国队测试回答";
  const upstream = http.createServer((request, response) => {
    if (request.method !== "POST" || request.url !== "/v1/responses") {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store"
    });
    response.write("data: " + JSON.stringify({ type: "response.output_text.delta", delta: answer }) + "\n\n");
    response.write("data: " + JSON.stringify({ type: "response.output_text.done", text: answer }) + "\n\n");
    response.end("data: [DONE]\n\n");
  });

  const upstreamPort = await listen(upstream);
  const appPort = await getFreePort();
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "worldcupmind-test-"));
  const child = spawn(process.execPath, ["server.js"], {
    cwd: path.resolve(__dirname, ".."),
    env: {
      ...process.env,
      PORT: String(appPort),
      DATA_DIR: dataDir,
      BOOTSTRAP_USERS: "tester:admin:Test User",
      BOOTSTRAP_PASSWORD: "test-password",
      MODEL_API_BASE_URL: "http://127.0.0.1:" + upstreamPort + "/v1",
      MODEL_API_KEY: "test-key",
      MODEL_DEFAULT: "gpt-test",
      MODEL_ALLOWLIST: "gpt-test",
      AGENT_TOOLS_ENABLED: "false",
      RESEARCH_AGENT_ENABLED: "false",
      FORCE_WEB_SEARCH: "false",
      FOOTBALL_DATA_ENABLED: "false",
      API_FOOTBALL_ENABLED: "false",
      OPENLIGADB_ENABLED: "false",
      HOT_TOPICS_ENABLED: "false",
      MODEL_RETRY_ATTEMPTS: "0"
    },
    stdio: ["ignore", "ignore", "pipe"]
  });

  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });

  try {
    const baseUrl = "http://127.0.0.1:" + appPort;
    await waitForHealth(baseUrl + "/health", child);
    const health = await fetch(baseUrl + "/health").then((response) => response.json());
    assert.deepEqual(Object.keys(health), ["ok", "version"]);
    assert.equal(health.ok, true);

    const login = await fetch(baseUrl + "/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "tester", password: "test-password" })
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie").split(";", 1)[0];

    const streamResponse = await fetch(baseUrl + "/api/analyze/stream", {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ question: "韩国队下一场如何？", model: "gpt-test", conversation: [] })
    });
    assert.equal(streamResponse.status, 200);
    const streamText = await streamResponse.text();
    const events = parseSse(streamText);
    const deltas = events.filter((item) => item.event === "delta").map((item) => item.data.delta).join("");
    const done = events.find((item) => item.event === "done");

    assert.equal(deltas, answer);
    assert.ok(done);
    assert.deepEqual(Object.keys(done.data), ["historyItem"]);
    assert.equal("answer" in done.data.historyItem, false);
    assert.ok(Buffer.byteLength(JSON.stringify(done.data), "utf8") < 2048);

    const meResponse = await fetch(baseUrl + "/api/me", { headers: { cookie } });
    const meText = await meResponse.text();
    const me = JSON.parse(meText);
    assert.equal(me.history.length, 1);
    assert.equal("answer" in me.history[0], false);
    assert.ok(Buffer.byteLength(meText, "utf8") < 4096);

    const detailResponse = await fetch(
      baseUrl + "/api/history/" + encodeURIComponent(done.data.historyItem.id),
      { headers: { cookie } }
    );
    const detail = await detailResponse.json();
    assert.equal(detailResponse.status, 200);
    assert.equal(detail.data.answer, answer);
  } finally {
    child.kill("SIGTERM");
    await new Promise((resolve) => {
      if (child.exitCode !== null) resolve();
      else child.once("exit", resolve);
    });
    await new Promise((resolve) => upstream.close(resolve));
    await fs.rm(dataDir, { recursive: true, force: true });
  }

  assert.equal(stderr, "");
});
