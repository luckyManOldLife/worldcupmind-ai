const crypto = require("node:crypto");

function extractStreamDelta(payload) {
  if (!payload || typeof payload !== "object") return "";
  const type = typeof payload.type === "string" ? payload.type : "";

  if (type) {
    if (type === "response.output_text.delta" && typeof payload.delta === "string") return payload.delta;
    if (type.includes("done") || type.includes("completed") || type.endsWith(".delta")) return "";
  }

  if (Array.isArray(payload.choices)) {
    return payload.choices
      .map((choice) => choice?.delta?.content || choice?.text || "")
      .filter(Boolean)
      .join("");
  }
  if (!type && typeof payload.delta === "string") return payload.delta;
  if (!type && typeof payload.text === "string") return payload.text;
  return "";
}

function textToHistoryAnalysis(text, question, model) {
  const normalizedQuestion = String(question || "");
  const normalizedModel = String(model || "");
  const cleaned = String(text || "").replace(/[#*_`>\-]/g, "").replace(/\s+/g, " ").trim();
  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    question: normalizedQuestion,
    model: normalizedModel,
    topic: normalizedQuestion.slice(0, 80) || "世界杯比赛预测",
    answer: String(text || "").slice(0, 30000),
    conclusion: cleaned.slice(0, 180) || "已生成世界杯预测分析。",
    confidence: null,
    evidence: [],
    expansions: [],
    risks: [],
    followups: []
  };
}

function toHistorySummary(item) {
  return {
    id: String(item?.id || "").slice(0, 128),
    createdAt: item?.createdAt || null,
    question: String(item?.question || "").slice(0, 120),
    model: String(item?.model || "").slice(0, 64),
    topic: String(item?.topic || "").slice(0, 80),
    conclusion: String(item?.conclusion || "").slice(0, 120)
  };
}

module.exports = {
  extractStreamDelta,
  textToHistoryAnalysis,
  toHistorySummary
};
