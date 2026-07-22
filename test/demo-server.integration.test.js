const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

async function getFreePort() {
  const server = http.createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function waitForHealth(url, child) {
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error("demo server exited before becoming healthy");
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
  throw new Error("demo server did not become healthy");
}

function parseSse(text) {
  return String(text)
    .split(/\r?\n\r?\n/)
    .map((frame) => {
      const event = frame.split(/\r?\n/).find((line) => line.startsWith("event:"))?.slice(6).trim();
      const data = frame.split(/\r?\n/).find((line) => line.startsWith("data:"))?.slice(5).trim();
      return event && data ? { event, data: JSON.parse(data) } : null;
    })
    .filter(Boolean);
}

test("zero-key demo server supports login, tool events, streaming, and history", { timeout: 15000 }, async () => {
  const port = await getFreePort();
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "worldcupmind-demo-test-"));
  const child = spawn(process.execPath, ["scripts/demo-server.js"], {
    cwd: path.resolve(__dirname, ".."),
    env: {
      ...process.env,
      PORT: String(port),
      DATA_DIR: dataDir,
      DEMO_STREAM_DELAY_MS: "1"
    },
    stdio: ["ignore", "ignore", "pipe"]
  });
  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });

  try {
    const baseUrl = "http://127.0.0.1:" + port;
    await waitForHealth(baseUrl + "/health", child);

    const login = await fetch(baseUrl + "/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "demo", password: "demo" })
    });
    assert.equal(login.status, 200);
    const loginBody = await login.json();
    assert.deepEqual(loginBody.models, ["worldcupmind-demo"]);
    const cookie = login.headers.get("set-cookie").split(";", 1)[0];

    const stream = await fetch(baseUrl + "/api/analyze/stream", {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        question: "下一场世界杯比赛最重要的变量是什么？",
        model: "worldcupmind-demo",
        conversation: []
      })
    });
    assert.equal(stream.status, 200);
    const events = parseSse(await stream.text());
    assert.ok(events.some((event) => event.event === "start"));
    assert.ok(events.some((event) => event.event === "tool" && event.data.status === "running"));
    assert.ok(events.some((event) => event.event === "tool" && event.data.status === "complete"));
    assert.match(
      events.filter((event) => event.event === "delta").map((event) => event.data.delta).join(""),
      /演示模式/
    );
    assert.ok(events.some((event) => event.event === "done"));

    const me = await fetch(baseUrl + "/api/me", { headers: { cookie } }).then((response) => response.json());
    assert.equal(me.history.length, 1);
    assert.equal(me.history[0].model, "worldcupmind-demo");
  } finally {
    child.kill("SIGTERM");
    await new Promise((resolve) => {
      if (child.exitCode !== null) resolve();
      else child.once("exit", resolve);
    });
    await fs.rm(dataDir, { recursive: true, force: true });
  }

  assert.equal(stderr, "");
});
