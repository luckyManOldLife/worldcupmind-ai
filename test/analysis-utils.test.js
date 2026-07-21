const test = require("node:test");
const assert = require("node:assert/strict");

const {
  extractStreamDelta,
  textToHistoryAnalysis,
  toHistorySummary
} = require("../analysis-utils");

test("extractStreamDelta returns Responses API text deltas", () => {
  assert.equal(
    extractStreamDelta({ type: "response.output_text.delta", delta: "韩国队" }),
    "韩国队"
  );
});

test("extractStreamDelta ignores completed and non-text typed deltas", () => {
  assert.equal(
    extractStreamDelta({ type: "response.output_text.done", text: "重复的完整回答" }),
    ""
  );
  assert.equal(
    extractStreamDelta({ type: "response.function_call_arguments.delta", delta: "{\"query\":" }),
    ""
  );
});

test("extractStreamDelta supports chat completions deltas", () => {
  assert.equal(
    extractStreamDelta({
      choices: [
        { delta: { content: "上半场" } },
        { delta: { content: "走势" } }
      ]
    }),
    "上半场走势"
  );
});

test("textToHistoryAnalysis stores the answer without invented confidence", () => {
  const item = textToHistoryAnalysis("## 结论\n韩国队更有机会。", "韩国队下一场如何？", "test-model");

  assert.equal(item.question, "韩国队下一场如何？");
  assert.equal(item.model, "test-model");
  assert.equal(item.answer, "## 结论\n韩国队更有机会。");
  assert.equal(item.confidence, null);
  assert.match(item.id, /^[0-9a-f-]{36}$/);
});

test("toHistorySummary only exposes bounded summary fields", () => {
  const summary = toHistorySummary({
    id: "history-1",
    createdAt: "2026-07-21T00:00:00.000Z",
    question: "问".repeat(2000),
    model: "test-model",
    topic: "世界杯预测",
    conclusion: "结论".repeat(200),
    answer: "full answer",
    confidence: 90,
    evidence: ["evidence"],
    risks: ["risk"],
    expansions: ["expansion"],
    followups: ["followup"]
  });

  assert.deepEqual(Object.keys(summary), ["id", "createdAt", "question", "model", "topic", "conclusion"]);
  assert.equal(summary.question.length, 120);
  assert.equal(summary.conclusion.length, 120);
  assert.equal("answer" in summary, false);
  assert.equal("evidence" in summary, false);
});

test("thirty maximum-size summaries stay comfortably below 50 KB", () => {
  const source = {
    id: "i".repeat(256),
    createdAt: "2026-07-21T00:00:00.000Z",
    question: "问".repeat(2000),
    model: "m".repeat(500),
    topic: "赛".repeat(500),
    conclusion: "结".repeat(1000),
    answer: "答".repeat(30000)
  };
  const payload = JSON.stringify(Array.from({ length: 30 }, () => toHistorySummary(source)));

  assert.ok(Buffer.byteLength(payload, "utf8") < 50 * 1024);
});
