function normalizeQuestion(question) {
  return String(question || "").trim().slice(0, 500) || "下一场世界杯比赛应该关注什么？";
}

function buildDemoAnswer(question) {
  const normalizedQuestion = normalizeQuestion(question);
  return [
    "> **演示模式**：以下内容使用内置样例数据生成，不代表实时赛程或投注建议。",
    "",
    "## 问题",
    normalizedQuestion,
    "",
    "## 结论",
    "这类比赛应先判断阵容可用性和赛程消耗，再结合双方在高压逼抢下的出球质量。若强队核心中场缺席或连续经历加时，纸面优势会明显下降，平局与低比分冷门的权重需要上调。",
    "",
    "## 关键变量",
    "- **首发与伤停**：核心中轴是否完整，替补席能否维持比赛强度。",
    "- **近期机会质量**：优先比较非点球预期进球、禁区内射门和重大机会，而不是只看比分。",
    "- **战术相克**：高位压迫能否限制对手第一脚出球，边路回防是否会暴露肋部空间。",
    "- **体能与赛制**：休息天数、旅行距离以及加时赛消耗会放大下半场波动。",
    "",
    "## 示例证据",
    "| 证据 | 示例判断 |",
    "| --- | --- |",
    "| 阵容状态 | 核心中场出场存疑，降低控球稳定性 |",
    "| 进攻质量 | 最近阶段禁区内射门稳定，但转换效率波动 |",
    "| 风险信号 | 防线身后空间较大，领先后仍可能被追平 |",
    "",
    "## 下一步",
    "接入真实模型与足球数据源后，系统会用最新赛程、伤停、首发和新闻替换这些样例证据，并给出带来源的实时分析。"
  ].join("\n");
}

function abortError() {
  return Object.assign(new Error("operation aborted"), { name: "AbortError" });
}

function waitForDelay(ms, signal) {
  if (signal?.aborted) return Promise.reject(abortError());
  return new Promise((resolve, reject) => {
    const cleanup = () => signal?.removeEventListener("abort", abort);
    const timeout = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const abort = () => {
      clearTimeout(timeout);
      cleanup();
      reject(abortError());
    };
    signal?.addEventListener("abort", abort, { once: true });
  });
}

async function streamDemoAnswer({ question, signal, onTool, onDelta, delayMs = 45 }) {
  const steps = [
    { id: "plan", label: "理解问题并生成研究计划" },
    { id: "fixtures", label: "读取世界杯赛程样例数据" },
    { id: "evidence", label: "比较阵容、状态和战术变量" },
    { id: "synthesis", label: "整理证据并生成回答" }
  ];

  for (const step of steps) {
    if (signal?.aborted) throw abortError();
    onTool?.({ ...step, status: "running" });
    await waitForDelay(delayMs, signal);
    onTool?.({ ...step, status: "complete" });
  }

  const answer = buildDemoAnswer(question);
  for (let index = 0; index < answer.length; index += 28) {
    if (signal?.aborted) throw abortError();
    const chunk = answer.slice(index, index + 28);
    onDelta?.(chunk);
    await waitForDelay(Math.max(8, Math.floor(delayMs / 3)), signal);
  }
  return answer;
}

module.exports = {
  buildDemoAnswer,
  streamDemoAnswer
};
