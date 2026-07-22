const test = require("node:test");
const assert = require("node:assert/strict");
const { buildDemoAnswer, streamDemoAnswer } = require("../demo-mode");

test("buildDemoAnswer labels sample data and includes the question", () => {
  const answer = buildDemoAnswer("法国队的中场风险是什么？");
  assert.match(answer, /演示模式/);
  assert.match(answer, /法国队的中场风险是什么/);
  assert.match(answer, /关键变量/);
  assert.match(answer, /示例证据/);
});

test("streamDemoAnswer emits research events and reconstructs the answer", async () => {
  const tools = [];
  const chunks = [];
  const answer = await streamDemoAnswer({
    question: "下一场比赛怎么看？",
    delayMs: 1,
    onTool: (event) => tools.push(event),
    onDelta: (chunk) => chunks.push(chunk)
  });

  assert.equal(chunks.join(""), answer);
  assert.equal(tools.filter((event) => event.status === "running").length, 4);
  assert.equal(tools.filter((event) => event.status === "complete").length, 4);
});

test("streamDemoAnswer stops when aborted", async () => {
  const controller = new AbortController();
  const promise = streamDemoAnswer({
    question: "停止测试",
    signal: controller.signal,
    delayMs: 20
  });
  controller.abort();
  await assert.rejects(promise, { name: "AbortError" });
});
