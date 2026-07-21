const loginScreen = document.querySelector("#login-screen");
const loginForm = document.querySelector("#login-form");
const loginUsername = document.querySelector("#login-username");
const loginPassword = document.querySelector("#login-password");
const loginError = document.querySelector("#login-error");
const loginButton = document.querySelector("#login-button");
const appShell = document.querySelector("#app-shell");
const sidebar = document.querySelector(".sidebar");
const mobileSidebarToggle = document.querySelector("#mobile-sidebar-toggle");
const logoutButton = document.querySelector("#logout-button");
const currentUser = document.querySelector("#current-user");
const currentRole = document.querySelector("#current-role");
const newChatButton = document.querySelector("#new-chat");
const historyList = document.querySelector("#history-list");
const historyCount = document.querySelector("#history-count");
const clearHistoryButton = document.querySelector("#clear-history");
const messages = document.querySelector("#messages");
const suggestions = document.querySelector("#suggestions");
const form = document.querySelector("#analysis-form");
const input = document.querySelector("#question-input");
const modelSelect = document.querySelector("#model-select");
const submitButton = document.querySelector("#submit-question");
const stopButton = document.querySelector("#stop-question");
const statusText = document.querySelector("#status-text");
const passwordModal = document.querySelector("#password-modal");
const passwordModalClose = document.querySelector("#password-modal-close");
const passwordCancel = document.querySelector("#password-cancel");
const passwordForm = document.querySelector("#password-form");
const currentPassword = document.querySelector("#current-password");
const newPassword = document.querySelector("#new-password");
const confirmPassword = document.querySelector("#confirm-password");
const passwordError = document.querySelector("#password-error");

let activeHistory = [];
let currentConversation = [];
let activeController = null;
let hasStartedChat = false;
let hotTopics = [];
const streamViews = new WeakMap();
const historyDetailCache = new Map();

function setStatus(text) {
  statusText.textContent = text;
  const indicator = statusText.closest(".status-indicator");
  if (!indicator) return;
  indicator.classList.toggle("is-busy", /正在|检索|分析|生成|工具|重试/.test(text));
  indicator.classList.toggle("is-error", /失败|错误/.test(text));
  indicator.classList.toggle("is-stopped", /停止/.test(text));
}

function isRetryableFetchError(error) {
  return error?.name !== "AbortError" && (error instanceof TypeError || String(error?.message || "").includes("Failed to fetch"));
}

function waitForFetchRetry(ms, signal) {
  if (signal?.aborted) return Promise.reject(Object.assign(new Error("operation aborted"), { name: "AbortError" }));
  return new Promise((resolve, reject) => {
    const cleanup = () => signal?.removeEventListener("abort", abort);
    const timeout = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const abort = () => {
      clearTimeout(timeout);
      cleanup();
      reject(Object.assign(new Error("operation aborted"), { name: "AbortError" }));
    };
    signal?.addEventListener("abort", abort, { once: true });
  });
}

async function fetchWithRetry(path, options, retryCount = 0) {
  let lastError = null;
  for (let attempt = 0; attempt <= retryCount; attempt += 1) {
    try {
      return await fetch(path, options);
    } catch (error) {
      lastError = error;
      if (attempt >= retryCount || !isRetryableFetchError(error) || options.signal?.aborted) throw error;
      setStatus("连接失败，正在重试...");
      await waitForFetchRetry(600, options.signal);
    }
  }
  throw lastError || new Error("fetch failed");
}

async function apiFetch(path, options = {}) {
  const { retry = 0, ...fetchOptions } = options;
  const response = await fetchWithRetry(path, {
    ...fetchOptions,
    credentials: "same-origin",
    headers: {
      ...(fetchOptions.body ? { "content-type": "application/json" } : {}),
      ...(fetchOptions.headers || {})
    }
  }, retry);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "请求失败");
  return payload;
}

function clearElement(target) {
  while (target.firstChild) target.removeChild(target.firstChild);
}

function showLogin() {
  activeController = null;
  historyDetailCache.clear();
  loginScreen.classList.remove("hidden");
  appShell.classList.add("hidden");
}

function showApp() {
  loginScreen.classList.add("hidden");
  appShell.classList.remove("hidden");
  input.focus();
}

function openPasswordModal() {
  passwordError.textContent = "";
  passwordForm.reset();
  passwordModal.classList.remove("hidden");
  currentPassword.focus();
}

function closePasswordModal() {
  passwordModal.classList.add("hidden");
  passwordError.textContent = "";
  passwordForm.reset();
}

function formatDate(value) {
  return new Date(value).toLocaleString("zh-CN", { hour12: false });
}

function enterChatMode() {
  if (hasStartedChat) return;
  hasStartedChat = true;
  clearElement(messages);
  suggestions.classList.add("hidden");
  messages.classList.add("has-chat");
}

function shouldFollowMessages() {
  return messages.scrollHeight - messages.scrollTop - messages.clientHeight < 140;
}

function scrollMessages(force = false) {
  if (!force && !shouldFollowMessages()) return;
  requestAnimationFrame(() => {
    messages.scrollTop = messages.scrollHeight;
  });
}

function addMessage(role, content, options = {}) {
  enterChatMode();
  const article = document.createElement("article");
  article.className = `message ${role}-message${options.loading ? " loading-message" : ""}`;
  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "user" ? "你" : "AI";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  if (typeof content === "string") {
    const p = document.createElement("p");
    p.textContent = content;
    bubble.appendChild(p);
  } else {
    bubble.appendChild(content);
  }
  article.append(avatar, bubble);
  messages.appendChild(article);
  scrollMessages(true);
  return { article, bubble };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderInlineMarkdown(value) {
  return escapeHtml(value)
    .replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g, '<img src="$2" alt="$1" loading="lazy" />')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

function renderMarkdown(text) {
  const lines = String(text || "").split(/\r?\n/);
  const html = [];
  let listType = "";
  let tableRows = [];
  let codeLanguage = "";
  let codeLines = null;

  const closeList = () => {
    if (!listType) return;
    html.push("</" + listType + ">");
    listType = "";
  };

  const openList = (type) => {
    if (listType === type) return;
    closeList();
    listType = type;
    html.push("<" + type + ">");
  };

  const flushTable = () => {
    if (!tableRows.length) return;
    closeList();
    const rows = tableRows.map((line) =>
      line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => renderInlineMarkdown(cell.trim()))
    );
    const separatorIndex = rows.findIndex((row) =>
      row.every((cell) => /^:?-{3,}:?$/.test(cell.replace(/<[^>]+>/g, "")))
    );
    html.push('<div class="md-table-wrap"><table>');
    rows.forEach((row, index) => {
      if (index === separatorIndex) return;
      const tag = separatorIndex === 1 && index === 0 ? "th" : "td";
      html.push("<tr>" + row.map((cell) => "<" + tag + ">" + cell + "</" + tag + ">").join("") + "</tr>");
    });
    html.push("</table></div>");
    tableRows = [];
  };

  const flushCode = () => {
    if (!codeLines) return;
    const language = codeLanguage ? ' data-language="' + escapeHtml(codeLanguage) + '"' : "";
    html.push("<pre" + language + "><code>" + escapeHtml(codeLines.join("\n")) + "</code></pre>");
    codeLanguage = "";
    codeLines = null;
  };

  for (const line of lines) {
    const fence = line.match(/^\`\`\`([\w-]*)\s*$/);
    if (fence) {
      flushTable();
      closeList();
      if (codeLines) flushCode();
      else {
        codeLanguage = fence[1] || "";
        codeLines = [];
      }
      continue;
    }
    if (codeLines) {
      codeLines.push(line);
      continue;
    }
    if (/^\s*\|.+\|\s*$/.test(line)) {
      tableRows.push(line);
      continue;
    }
    flushTable();
    if (!line.trim()) {
      closeList();
      continue;
    }
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      closeList();
      const level = Math.min(heading[1].length + 1, 4);
      html.push("<h" + level + ">" + renderInlineMarkdown(heading[2]) + "</h" + level + ">");
      continue;
    }
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (bullet) {
      openList("ul");
      html.push("<li>" + renderInlineMarkdown(bullet[1]) + "</li>");
      continue;
    }
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (ordered) {
      openList("ol");
      html.push("<li>" + renderInlineMarkdown(ordered[1]) + "</li>");
      continue;
    }
    const quote = line.match(/^\s*>\s?(.+)$/);
    if (quote) {
      closeList();
      html.push("<blockquote>" + renderInlineMarkdown(quote[1]) + "</blockquote>");
      continue;
    }
    if (/^\s*(?:---+|___+)\s*$/.test(line)) {
      closeList();
      html.push("<hr />");
      continue;
    }
    closeList();
    html.push("<p>" + renderInlineMarkdown(line) + "</p>");
  }

  flushTable();
  closeList();
  flushCode();
  return html.join("");
}

function buildLoadingBubble(label = "正在分析问题...") {
  const root = document.createElement("div");
  root.className = "stream-answer is-loading";

  const status = document.createElement("div");
  status.className = "generation-status";
  const spinner = document.createElement("span");
  spinner.className = "spinner";
  spinner.setAttribute("aria-hidden", "true");
  const statusLabel = document.createElement("span");
  statusLabel.className = "generation-label";
  statusLabel.textContent = label;
  status.append(spinner, statusLabel);

  const body = document.createElement("div");
  body.className = "markdown-body";
  body.hidden = true;
  root.append(status, body);
  streamViews.set(root, { status, spinner, statusLabel, body, renderedText: "" });
  return root;
}

function resolveStreamView(bubble) {
  let root = bubble.querySelector(".stream-answer");
  if (!root) {
    root = buildLoadingBubble();
    bubble.replaceChildren(root);
  }
  let view = streamViews.get(root);
  if (!view) {
    const status = root.querySelector(".generation-status") || document.createElement("div");
    const spinner = status.querySelector(".spinner") || document.createElement("span");
    const statusLabel = status.querySelector(".generation-label") || document.createElement("span");
    const body = root.querySelector(".markdown-body") || document.createElement("div");
    view = { status, spinner, statusLabel, body, renderedText: body.textContent || "" };
    streamViews.set(root, view);
  }
  return { root, ...view };
}

function prepareRenderedMedia(body) {
  body.querySelectorAll("img").forEach((image) => {
    image.addEventListener("error", () => image.remove(), { once: true });
  });
}

function updateStreamBubble(bubble, text, options = {}) {
  const { loading = false, label = "", state = "" } = options;
  const follow = shouldFollowMessages();
  const view = resolveStreamView(bubble);
  const normalizedText = String(text || "");

  view.root.classList.toggle("is-loading", loading);
  view.root.dataset.state = state;
  view.status.className = "generation-status" + (state ? " is-" + state : "");
  view.status.hidden = !loading && !label;
  view.spinner.hidden = !loading;
  view.statusLabel.textContent = label || (loading ? "正在生成回答..." : "");

  if (view.renderedText !== normalizedText) {
    view.body.innerHTML = renderMarkdown(normalizedText);
    view.body.hidden = !normalizedText.trim();
    view.renderedText = normalizedText;
    streamViews.set(view.root, view);
    prepareRenderedMedia(view.body);
  }

  if (follow) scrollMessages(true);
}

async function readSse(response, handlers) {
  if (!response.body) throw new Error("stream is not available");
  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() || "";
    for (const frame of frames) {
      const eventLine = frame.split(/\r?\n/).find((line) => line.startsWith("event:"));
      const dataLine = frame.split(/\r?\n/).find((line) => line.startsWith("data:"));
      if (!dataLine) continue;
      const event = eventLine ? eventLine.slice(6).trim() : "message";
      const data = JSON.parse(dataLine.slice(5).trim());
      if (handlers[event]) handlers[event](data);
    }
  }
}

function buildPlainAnswer(analysis) {
  if (analysis && typeof analysis.answer === "string" && analysis.answer.trim()) return analysis.answer.trim();
  const sections = [
    analysis?.topic ? "主题：" + analysis.topic : "",
    analysis?.conclusion ? "结论：" + analysis.conclusion : "",
    Number.isFinite(Number(analysis?.confidence)) ? "置信度：" + Number(analysis.confidence) + "%" : "",
    Array.isArray(analysis?.evidence) && analysis.evidence.length ? "依据：" + analysis.evidence.join("；") : "",
    Array.isArray(analysis?.risks) && analysis.risks.length ? "风险：" + analysis.risks.join("；") : ""
  ];
  return sections.filter(Boolean).join("\n");
}

const copyIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"></path></svg>';
const copiedIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"></path></svg>';
const copyErrorIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5"></path><path d="M12 17h.01"></path><circle cx="12" cy="12" r="9"></circle></svg>';

function setCopyButtonState(button, state) {
  const copied = state === "copied";
  const failed = state === "error";
  button.classList.toggle("is-copied", copied);
  button.classList.toggle("is-copy-error", failed);
  button.innerHTML = copied ? copiedIcon : failed ? copyErrorIcon : copyIcon;
  button.setAttribute("aria-label", copied ? "回答已复制" : failed ? "复制失败" : "复制回答");
  button.title = copied ? "回答已复制" : failed ? "复制失败" : "复制回答";
}

async function copyAnswerText(text, button) {
  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(String(text || ""));
      copied = true;
    }
  } catch {}

  if (!copied) {
    const helper = document.createElement("textarea");
    helper.value = String(text || "");
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    try {
      copied = document.execCommand("copy") === true;
    } catch {
      copied = false;
    } finally {
      helper.remove();
    }
  }

  setCopyButtonState(button, copied ? "copied" : "error");
  window.setTimeout(() => setCopyButtonState(button, "idle"), 1200);
}

function buildAnswerActions(text) {
  const actions = document.createElement("div");
  actions.className = "answer-actions";
  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.className = "answer-action";
  copyButton.setAttribute("aria-live", "polite");
  setCopyButtonState(copyButton, "idle");
  copyButton.addEventListener("click", () => void copyAnswerText(text, copyButton));
  actions.appendChild(copyButton);
  return actions;
}

function buildMarkdownAnswer(text) {
  const wrap = document.createElement("div");
  wrap.className = "stream-answer";
  const body = document.createElement("div");
  body.className = "markdown-body";
  body.innerHTML = renderMarkdown(text);
  prepareRenderedMedia(body);
  wrap.append(body, buildAnswerActions(text));
  return wrap;
}

function appendAnswerActions(bubble, text) {
  bubble.querySelector(".answer-actions")?.remove();
  bubble.appendChild(buildAnswerActions(text));
}

function buildAnalysisBubble(analysis) {
  if (analysis && typeof analysis.answer === "string" && analysis.answer.trim()) {
    return buildMarkdownAnswer(analysis.answer);
  }

  const wrap = document.createElement("div");
  wrap.className = "analysis-answer";
  const topic = String(analysis?.topic || "").trim();
  const question = String(analysis?.question || "").trim();
  const confidence = Number(analysis?.confidence);

  if (topic && topic !== question) {
    const title = document.createElement("div");
    title.className = "answer-title";
    const heading = document.createElement("strong");
    heading.textContent = topic;
    title.appendChild(heading);
    if (Number.isFinite(confidence)) {
      const badge = document.createElement("span");
      badge.textContent = confidence + "%";
      title.appendChild(badge);
    }
    wrap.appendChild(title);
  }

  if (analysis?.conclusion) {
    const conclusion = document.createElement("p");
    conclusion.className = "answer-conclusion";
    conclusion.textContent = analysis.conclusion;
    wrap.appendChild(conclusion);
  }

  const makeSection = (heading, items) => {
    if (!Array.isArray(items) || !items.length) return null;
    const section = document.createElement("section");
    section.className = "answer-section";
    const h = document.createElement("h3");
    h.textContent = heading;
    const ul = document.createElement("ul");
    items.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      ul.appendChild(li);
    });
    section.append(h, ul);
    return section;
  };

  [
    makeSection("预测依据", analysis?.evidence),
    makeSection("风险与复核", analysis?.risks),
    makeSection("可继续追问", analysis?.expansions)
  ].filter(Boolean).forEach((section) => wrap.appendChild(section));

  if (Array.isArray(analysis?.followups) && analysis.followups.length) {
    const followups = document.createElement("div");
    followups.className = "followups";
    analysis.followups.forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item;
      button.addEventListener("click", () => {
        input.value = item;
        resizeInput();
        updateSubmitState();
        form.requestSubmit();
      });
      followups.appendChild(button);
    });
    wrap.appendChild(followups);
  }

  const plainText = buildPlainAnswer(analysis);
  if (plainText) wrap.appendChild(buildAnswerActions(plainText));
  return wrap;
}

function groupHistory(history) {
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;
  return history.reduce((groups, item) => {
    const time = new Date(item.createdAt).getTime();
    const key = time >= startOfToday ? "今天" : time >= startOfYesterday ? "昨天" : "更早";
    groups[key] = groups[key] || [];
    groups[key].push(item);
    return groups;
  }, {});
}

function upsertHistorySummary(item) {
  if (!item?.id) return;
  renderHistory([item, ...activeHistory.filter((entry) => entry.id !== item.id)].slice(0, 30));
}

async function loadHistoryDetail(summary) {
  if (!summary?.id) return summary;
  if (historyDetailCache.has(summary.id)) return historyDetailCache.get(summary.id);
  const payload = await apiFetch(`/api/history/${encodeURIComponent(summary.id)}`);
  historyDetailCache.set(summary.id, payload.data);
  return payload.data;
}

function showHistoryDetail(item) {
  resetChat(false);
  currentConversation = [
    { role: "user", content: item.question },
    { role: "assistant", content: buildPlainAnswer(item) }
  ];
  addMessage("user", item.question);
  addMessage("assistant", buildAnalysisBubble(item));
  setStatus("已载入历史");
  sidebar.classList.remove("open");
}

function renderHistory(history) {
  activeHistory = Array.isArray(history) ? history : [];
  historyCount.textContent = String(activeHistory.length);
  clearElement(historyList);
  if (!activeHistory.length) {
    const empty = document.createElement("p");
    empty.textContent = "暂无历史。";
    historyList.appendChild(empty);
    return;
  }
  const groups = groupHistory(activeHistory);
  ["今天", "昨天", "更早"].forEach((groupName) => {
    const items = groups[groupName];
    if (!items || !items.length) return;
    const label = document.createElement("div");
    label.className = "history-group";
    label.textContent = groupName;
    historyList.appendChild(label);
    items.forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "history-item";
      button.innerHTML = `<strong></strong><span></span>`;
      button.querySelector("strong").textContent = item.question;
      button.querySelector("span").textContent = `${formatDate(item.createdAt)} · ${item.model || "model"}`;
      button.addEventListener("click", async () => {
        if (button.dataset.loading === "true") return;
        const meta = button.querySelector("span");
        const originalMeta = meta.textContent;
        button.dataset.loading = "true";
        button.classList.add("is-loading");
        meta.textContent = "正在载入完整回答...";
        try {
          const detail = await loadHistoryDetail(item);
          showHistoryDetail(detail);
        } catch (error) {
          setStatus(error instanceof Error ? error.message : "历史加载失败");
        } finally {
          button.dataset.loading = "false";
          button.classList.remove("is-loading");
          meta.textContent = originalMeta;
        }
      });
      historyList.appendChild(button);
    });
  });
}

function fallbackSuggestions() {
  return [
    { title: "接下来焦点战预测", question: "请查询接下来几场世界杯比赛，选择最值得关注的一场并预测胜平负倾向。", meta: "赛前预测 · 焦点比赛" },
    { title: "首发阵容变化", question: "请查询下一场世界杯焦点战的最新伤停和预计首发，分析对比赛结果的影响。", meta: "赛前预测 · 阵容状态" },
    { title: "晋级形势推演", question: "请结合接下来的世界杯赛程，分析关键球队的晋级条件和最可能路径。", meta: "赛前预测 · 晋级路径" },
    { title: "冷门风险扫描", question: "请查询接下来几场世界杯比赛的最新数据和新闻，找出冷门风险最高的一场。", meta: "赛前预测 · 风险信号" }
  ];
}

function renderSuggestions(items) {
  hotTopics = Array.isArray(items) && items.length ? items.slice(0, 4) : fallbackSuggestions();
  clearElement(suggestions);
  hotTopics.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.question = item.question || item.title || "";
    const title = document.createElement("strong");
    title.textContent = item.title || item.question || "世界杯热点问题";
    const detail = document.createElement("span");
    detail.textContent = item.meta || item.question || "点击后自动开始问数分析";
    button.append(title, detail);
    suggestions.appendChild(button);
  });
}

async function refreshHotTopics() {
  try {
    const payload = await apiFetch("/api/hot-topics", { retry: 1 });
    renderSuggestions(payload.topics || []);
  } catch {
    renderSuggestions(fallbackSuggestions());
  }
}
function renderModels(models, activeModel) {
  if (!Array.isArray(models) || !models.length) return;
  clearElement(modelSelect);
  models.forEach((model) => {
    const option = document.createElement("option");
    option.value = model;
    option.textContent = model;
    modelSelect.appendChild(option);
  });
  if (activeModel && models.includes(activeModel)) modelSelect.value = activeModel;
}

function renderUser(user, history, models, activeModel) {
  currentUser.textContent = user.displayName || user.username;
  currentRole.textContent = `${user.username} · ${user.role}`;
  renderModels(models, activeModel);
  renderHistory(history || []);
}

function renderEmptyState() {
  clearElement(messages);
  messages.classList.remove("has-chat");
  const empty = document.createElement("div");
  empty.className = "empty-state";
  empty.innerHTML = `<img src="./favicon.svg" alt="" aria-hidden="true" /><h1>今天想预测哪场世界杯比赛？</h1><p>直接输入对阵、球队、阵容变化或比赛阶段。当前会话会自动保留上下文。</p>`;
  messages.appendChild(empty);
  suggestions.classList.remove("hidden");
  renderSuggestions(hotTopics.length ? hotTopics : fallbackSuggestions());
  hasStartedChat = false;
}

function resetChat(withWelcome = true) {
  currentConversation = [];
  if (withWelcome) renderEmptyState();
  else {
    clearElement(messages);
    messages.classList.add("has-chat");
    suggestions.classList.add("hidden");
    hasStartedChat = true;
  }
}

function updateSubmitState() {
  submitButton.disabled = Boolean(activeController) || !input.value.trim();
}

function setBusy(isBusy) {
  input.setAttribute("aria-busy", String(isBusy));
  modelSelect.disabled = isBusy;
  submitButton.classList.toggle("hidden", isBusy);
  stopButton.classList.toggle("hidden", !isBusy);
  stopButton.disabled = !isBusy;
  updateSubmitState();
}

function resizeInput() {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 180)}px`;
}

async function loadMe() {
  const payload = await apiFetch("/api/me");
  renderUser(payload.user, payload.history, payload.models, payload.activeModel);
  showApp();
  resetChat();
  currentConversation = Array.isArray(payload.conversation) ? payload.conversation.slice(-16) : [];
  setStatus("就绪");
  void refreshHotTopics();
}

async function resetServerConversation() {
  try {
    await apiFetch("/api/conversation/reset", { method: "POST" });
  } catch (error) {
    if (String(error.message).includes("unauthorized")) showLogin();
  }
}

async function analyzeFallback(question, previousConversation, assistant, streamError) {
  updateStreamBubble(assistant.bubble, "", {
    loading: true,
    label: "流式连接异常，正在切换普通分析..."
  });
  const payload = await apiFetch("/api/analyze", {
    method: "POST",
    retry: 1,
    signal: activeController.signal,
    body: JSON.stringify({
      question,
      model: modelSelect.value,
      conversation: previousConversation
    })
  });
  assistant.bubble.replaceChildren(buildAnalysisBubble(payload.data));
  currentConversation.push({ role: "assistant", content: buildPlainAnswer(payload.data) });
  currentConversation = currentConversation.slice(-16);
  if (payload.historyItem?.id) {
    historyDetailCache.set(payload.historyItem.id, payload.data);
    upsertHistorySummary(payload.historyItem);
  }
  setStatus("就绪");
  return streamError;
}

async function analyze(question) {
  const previousConversation = currentConversation.slice(-12);
  const selectedModel = modelSelect.value;
  addMessage("user", question);
  const assistant = addMessage("assistant", buildLoadingBubble("正在规划分析步骤..."), { loading: true });
  currentConversation.push({ role: "user", content: question });
  activeController = new AbortController();
  setBusy(true);
  setStatus("正在分析");

  let streamedText = "";
  let latestStage = "正在规划分析步骤...";
  let renderFrame = 0;
  let didComplete = false;

  const flushStream = (loading = true, label = latestStage, state = "") => {
    if (renderFrame) {
      cancelAnimationFrame(renderFrame);
      renderFrame = 0;
    }
    updateStreamBubble(assistant.bubble, streamedText, { loading, label, state });
  };

  const scheduleStreamRender = () => {
    if (renderFrame) return;
    renderFrame = requestAnimationFrame(() => {
      renderFrame = 0;
      updateStreamBubble(assistant.bubble, streamedText, {
        loading: true,
        label: latestStage
      });
    });
  };

  const finalizeStream = (historyItem = null) => {
    if (didComplete) return;
    didComplete = true;
    latestStage = "";
    flushStream(false, "", "complete");
    appendAnswerActions(assistant.bubble, streamedText);
    currentConversation.push({ role: "assistant", content: streamedText });
    currentConversation = currentConversation.slice(-16);
    if (historyItem?.id) {
      historyDetailCache.set(historyItem.id, { ...historyItem, question, answer: streamedText });
      upsertHistorySummary(historyItem);
    }
    setStatus("就绪");
  };

  try {
    const response = await fetchWithRetry("/api/analyze/stream", {
      method: "POST",
      signal: activeController.signal,
      credentials: "same-origin",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        question,
        model: selectedModel,
        conversation: previousConversation
      })
    }, 1);
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      let message = "请求失败";
      try {
        message = JSON.parse(detail).error || message;
      } catch {
        if (detail.trim()) message = detail.trim().slice(0, 220);
      }
      throw new Error(message);
    }

    await readSse(response, {
      start: () => {
        latestStage = "正在理解问题...";
        updateStreamBubble(assistant.bubble, streamedText, { loading: true, label: latestStage });
      },
      tool: ({ label }) => {
        latestStage = label || "正在检索世界杯资料...";
        updateStreamBubble(assistant.bubble, streamedText, { loading: true, label: latestStage });
        setStatus(latestStage);
      },
      delta: ({ delta }) => {
        streamedText += delta || "";
        latestStage = "正在生成回答...";
        assistant.article.classList.remove("loading-message");
        scheduleStreamRender();
        setStatus("正在生成");
      },
      done: ({ historyItem }) => {
        finalizeStream(historyItem || null);
      },
      error: ({ error }) => {
        throw new Error(error || "analysis failed");
      }
    });

    if (!streamedText.trim()) {
      await analyzeFallback(question, previousConversation, assistant, new Error("empty stream response"));
    } else if (!didComplete) {
      finalizeStream();
    }
  } catch (error) {
    if (error.name === "AbortError") {
      flushStream(false, "已停止生成", "stopped");
      setStatus("已停止");
      return;
    }
    if (String(error.message).includes("unauthorized")) {
      showLogin();
      return;
    }
    try {
      await analyzeFallback(question, previousConversation, assistant, error);
    } catch (fallbackError) {
      const message = fallbackError instanceof Error
        ? fallbackError.message
        : error instanceof Error
          ? error.message
          : "未知错误";
      streamedText = "分析失败：" + message;
      flushStream(false, "生成失败", "error");
      setStatus("调用失败");
    }
  } finally {
    if (renderFrame) cancelAnimationFrame(renderFrame);
    activeController = null;
    setBusy(false);
    if (window.matchMedia("(pointer: fine)").matches) input.focus();
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginError.textContent = "";
  loginButton.disabled = true;
  try {
    const payload = await apiFetch("/api/login", {
      method: "POST",
      body: JSON.stringify({ username: loginUsername.value, password: loginPassword.value })
    });
      renderUser(payload.user, [], payload.models, payload.activeModel);
    await loadMe();
    loginPassword.value = "";
  } catch (error) {
    loginError.textContent = error instanceof Error ? error.message : "登录失败";
  } finally {
    loginButton.disabled = false;
  }
});

logoutButton.addEventListener("click", async () => {
  try {
    if (activeController) activeController.abort();
    await apiFetch("/api/logout", { method: "POST" });
  } finally {
    showLogin();
  }
});

newChatButton.addEventListener("click", () => {
  if (activeController) activeController.abort();
  resetChat();
  setStatus("新会话");
  void resetServerConversation();
  void refreshHotTopics();
  sidebar.classList.remove("open");
  input.focus();
});

clearHistoryButton.addEventListener("click", async () => {
  if (!confirm("确认清空当前用户的历史回答？")) return;
  const payload = await apiFetch("/api/history", { method: "DELETE" });
  historyDetailCache.clear();
  renderHistory(payload.history);
  resetChat();
  setStatus("历史已清空");
});

const changePasswordButton = document.querySelector("#change-password");
if (changePasswordButton) {
  changePasswordButton.addEventListener("click", openPasswordModal);
}

stopButton.addEventListener("click", () => {
  if (activeController) activeController.abort();
});

mobileSidebarToggle.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

passwordModalClose.addEventListener("click", closePasswordModal);
passwordCancel.addEventListener("click", closePasswordModal);
passwordModal.addEventListener("click", (event) => {
  if (event.target === passwordModal) closePasswordModal();
});

passwordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  passwordError.textContent = "";
  const submit = passwordForm.querySelector("#password-submit");
  submit.disabled = true;
  try {
    await apiFetch("/api/password", {
      method: "POST",
      body: JSON.stringify({
        currentPassword: currentPassword.value,
        newPassword: newPassword.value,
        confirmPassword: confirmPassword.value
      })
    });
    closePasswordModal();
    setStatus("密码已更新");
  } catch (error) {
    passwordError.textContent = error instanceof Error ? error.message : "修改失败";
  } finally {
    submit.disabled = false;
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (activeController) return;
  const question = input.value.trim();
  if (!question) {
    input.focus();
    return;
  }
  input.value = "";
  resizeInput();
  updateSubmitState();
  void analyze(question);
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

input.addEventListener("input", () => {
  resizeInput();
  updateSubmitState();
});

suggestions.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || activeController) return;
  input.value = button.dataset.question || button.querySelector("strong")?.textContent || button.textContent.trim();
  resizeInput();
  updateSubmitState();
  form.requestSubmit();
});

updateSubmitState();
loadMe().catch(() => showLogin());
