const $ = (id) => document.getElementById(id);

const TOKEN_KEY = "rag-kb-token";
const THEME_KEY = "rag-kb-theme";
const HISTORY_KEY = "rag-kb-history";

const MODE_LABELS = { paste: "入库正文", file: "上传并入库", url: "抓取并入库" };
const MODE_HINTS = {
  paste: "支持 Markdown、纯文本与网页复制内容",
  file: "可一次选择多个文件，逐个入库",
  url: "由 Worker 代抓页面并提取正文",
};
const ORIGIN_META = {
  upload: { label: "文件上传", icon: "upload" },
  paste: { label: "粘贴", icon: "clipboard" },
  url: { label: "网址抓取", icon: "link" },
};
const EXAMPLES = [
  "跨月的红字确认单要怎么处理才能正常开票？",
  "退货申请需要在几天内提交？",
  "发票开错了怎么重开？",
];
const SAMPLE_DOC = {
  title: "退货政策（示例）",
  text: "# 退货政策\n\n## 一、退货期限\n退货申请需在签收后七天内提交，逾期将无法受理。\n\n## 二、商品要求\n商品需保持完好，附带发票、赠品与包装。\n\n## 三、发票处理\n跨月发票需要先开具红字确认单，再重新开具发票。",
};

// 仅由本文件内的常量渲染，不接受任何外部输入
const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alert:
    '<path d="M12 8v5M12 16.5v.2"/><path d="M10.3 4.2 2.9 17a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  book:
    '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/><path d="M9 7.5h7M9 11h5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h4"/>',
  clipboard:
    '<rect x="8" y="3" width="8" height="4" rx="1"/><path d="M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><path d="M8 12h8M8 16h5"/>',
  link:
    '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.5 1.5"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.5-1.5"/>',
  upload: '<path d="M12 16V4m0 0L8 8m4-4 4 4"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  trash:
    '<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M10 11v5M14 11v5"/>',
  chat: '<path d="M21 12a8 8 0 0 1-8 8H4l2.4-3A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14h4"/>',
  sparkle:
    '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  listChecks:
    '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.5 1.5L7.5 5"/><path d="m3.5 12 1.5 1.5L7.5 11"/><path d="m3.5 18 1.5 1.5L7.5 17"/>',
  scale:
    '<path d="M12 3v18"/><path d="M5 7h14"/><path d="m5 7-3 6a3.5 3.5 0 0 0 6 0z"/><path d="m19 7-3 6a3.5 3.5 0 0 0 6 0z"/><path d="M8 21h8"/>',
  receipt:
    '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  lightbulb:
    '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.6 2.6L16 9.5"/>',
  shield: '<path d="M12 3 5 6v5c0 4.4 2.9 8.3 7 9.8 4.1-1.5 7-5.4 7-9.8V6z"/><path d="m9 12 2 2 4-4"/>',
  users:
    '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.5a3 3 0 0 1 0 5.8M17 14.2c2.3.7 4 2.8 4 5.8"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  quote:
    '<path d="M9 7H5a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2v1c0 2-1 3-3 4"/><path d="M19 7h-4a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2v1c0 2-1 3-3 4"/>',
  external: '<path d="M14 5h5v5"/><path d="M19 5 11 13"/><path d="M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  layers: '<path d="M12 3 3 7.5l9 4.5 9-4.5z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>',
  hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
  cpu: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v2M15 3v2M9 19v2M15 19v2M3 9h2M3 15h2M19 9h2M19 15h2"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
  bookOpen:
    '<path d="M12 6c-2-1.5-5-2-8-1.5v13C7 17 10 17.5 12 19c2-1.5 5-2 8-1.5v-13C17 4 14 4.5 12 6z"/><path d="M12 6v13"/>',
};

// 标题语义 → 图标与配色（按顺序匹配，兜底用星光）
const HEADING_ICONS = [
  { test: /步骤|操作|流程|怎么做|如何|方法/, icon: "listChecks", tone: "indigo" },
  { test: /对比|区别|比较|一览|差异|选型/, icon: "scale", tone: "violet" },
  { test: /期限|时间|时限|多久|截止|周期/, icon: "clock", tone: "teal" },
  { test: /发票|开票|票据|费用|金额|价格|收费|报销/, icon: "receipt", tone: "amber" },
  { test: /退货|退款|换货|售后|退换/, icon: "rotate", tone: "teal" },
  { test: /注意|风险|警告|限制|禁止|例外/, icon: "alert", tone: "amber" },
  { test: /原因|原理|为什么|背景|依据/, icon: "lightbulb", tone: "violet" },
  { test: /资料|材料|文件|要求|条件|清单|准备/, icon: "fileText", tone: "indigo" },
  { test: /结论|总结|要点|结果|建议|小结/, icon: "checkCircle", tone: "success" },
  { test: /安全|隐私|合规|权限/, icon: "shield", tone: "indigo" },
  { test: /联系|客服|人员|负责|支持/, icon: "users", tone: "violet" },
];

const state = {
  token: localStorage.getItem(TOKEN_KEY) || "",
  themeMode: localStorage.getItem(THEME_KEY) || "system",
  history: loadHistory(),
  status: null,
  counts: null,
  documents: [],
  mode: "paste",
  filter: "",
  sort: "newest",
  lastQuestion: "",
  lastAnswer: null,
  fileStatus: new Map(),
};

class ApiError extends Error {
  constructor(message, hints = []) {
    super(message);
    this.hints = hints;
  }
}

function toHints(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean).map(String);
  if (typeof raw === "string" && raw.trim()) return [raw.trim()];
  return [];
}

function loadHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((item) => typeof item === "string" && item.trim()).slice(0, 6) : [];
  } catch {
    return [];
  }
}

/* ---------------- 基础工具 ---------------- */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function svg(name, size = 18) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

function iconEl(name, size = 18) {
  const wrap = el("span", "icon");
  wrap.innerHTML = svg(name, size);
  return wrap;
}

function emptyIcon(name, size = 22) {
  const wrap = el("span", "empty-icon");
  wrap.innerHTML = svg(name, size);
  return wrap;
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/* ---------------- 主题 ---------------- */
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function resolveTheme(mode) {
  if (mode === "dark" || mode === "light") return mode;
  return darkQuery.matches ? "dark" : "light";
}

function applyTheme() {
  const resolved = resolveTheme(state.themeMode);
  document.documentElement.dataset.theme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", resolved === "dark" ? "#0b0f17" : "#f5f6fb");
  const button = $("themeBtn");
  button.innerHTML = svg(resolved === "dark" ? "sun" : "moon", 18);
  button.title = resolved === "dark" ? "切换到浅色主题" : "切换到深色主题";
  for (const option of document.querySelectorAll(".theme-opt")) {
    const active = option.dataset.themeMode === state.themeMode;
    option.classList.toggle("is-active", active);
    option.setAttribute("aria-checked", String(active));
  }
}

function setThemeMode(mode) {
  state.themeMode = mode;
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    /* 忽略隐私模式下的写入失败 */
  }
  applyTheme();
}

/* ---------------- 接口 ---------------- */
async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (state.token) headers.authorization = `Bearer ${state.token}`;
  let response;
  try {
    response = await fetch(path, { ...options, headers });
  } catch (error) {
    throw new ApiError(`网络请求失败：${error.message}`);
  }
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!response.ok) {
    const detail = body?.details || {};
    throw new ApiError(body?.error || `接口 ${path} 返回 HTTP ${response.status}`, toHints(detail.hint ?? body?.hint));
  }
  return body;
}

/* ---------------- 提示浮层 ---------------- */
function toast(message, kind = "info") {
  const host = $("toasts");
  // 最多同时显示 3 条，新的顶掉最旧的，避免遮住页面操作
  while (host.children.length >= 3) host.firstElementChild.remove();
  const life = kind === "error" ? 9000 : 4200;
  const box = el("div", `toast is-${kind}`);
  box.style.setProperty("--toast-life", `${life}ms`);
  const icon = el("span", "toast-icon");
  icon.innerHTML = svg(kind === "error" ? "alert" : kind === "success" ? "check" : "info", 13);
  box.appendChild(icon);
  box.appendChild(el("span", "toast-text", message));
  const close = el("button", "toast-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "关闭提示");
  const remove = () => {
    box.remove();
    clearTimeout(timer);
  };
  close.addEventListener("click", remove);
  box.appendChild(close);
  host.appendChild(box);
  const timer = setTimeout(remove, life);
  return box;
}

function showNotice(target, error) {
  const hints = error instanceof ApiError ? error.hints : [];
  target.textContent = "";
  target.appendChild(el("div", "notice-title", error.message));
  if (hints.length) {
    const list = el("ul", "notice-list");
    for (const hint of hints) list.appendChild(el("li", "", hint));
    target.appendChild(list);
  }
  target.classList.remove("hidden");
}

function clearNotice(target) {
  target.textContent = "";
  target.classList.add("hidden");
}

function setBusy(button, busy, busyText) {
  if (!button) return;
  const label = button.querySelector(".btn-label") || button;
  if (busy) {
    if (!button.dataset.label) button.dataset.label = label.textContent;
    label.textContent = busyText || "处理中…";
    button.classList.add("is-busy");
    button.disabled = true;
  } else {
    if (button.dataset.label) label.textContent = button.dataset.label;
    delete button.dataset.label;
    button.classList.remove("is-busy");
    button.disabled = false;
  }
}

// 模型接口没配好时，问答与入库都不可用：按钮置灰，把原因写在 title 与顶部横幅里
function applyReadiness() {
  const ready = Boolean(state.status?.llm_ready);
  for (const id of ["askBtn", "ingestBtn", "regenerateBtn"]) {
    const button = $(id);
    if (!button || button.classList.contains("is-busy")) continue;
    button.disabled = !ready;
    if (id !== "regenerateBtn") {
      button.title = ready ? "" : "先在 Workers 控制台配好 API_URL / API_KEY，再刷新页面";
    }
  }
}

/* ---------------- 状态栏与概览 ---------------- */
function setModelStat(valueId, subId, value, sub) {
  const node = $(valueId);
  node.textContent = value || "—";
  node.title = value || "—";
  $(subId).textContent = sub || "";
}

function renderStatus() {
  const status = state.status;
  const chips = $("statChips");
  const facts = $("statusFacts");
  const line = $("statusLine");
  const pill = $("statusPill");
  const pillText = $("statusPillText");
  chips.textContent = "";
  facts.textContent = "";
  line.hidden = true;
  line.textContent = "";
  $("tokenSaved").classList.toggle("hidden", !state.token);

  if (!status) {
    line.hidden = false;
    line.textContent = "正在连接服务…";
    pill.dataset.state = "pending";
    pillText.textContent = "连接中…";
    return;
  }

  const stateChip = (ok, text) => {
    const node = el("span", "chip");
    node.append(el("span", `chip-dot ${ok ? "is-ok" : "is-warn"}`), document.createTextNode(text));
    return node;
  };
  const ready = status.provisioned && status.llm_ready;
  const authChip = () => {
    if (!status.auth_required) return stateChip(false, "未设令牌");
    return state.token ? stateChip(true, "已鉴权") : stateChip(false, "待填令牌");
  };
  chips.append(stateChip(ready, ready ? "服务就绪" : "待配置"), authChip());

  const row = (label, value) => {
    const wrap = el("div", "facts-row");
    wrap.append(el("dt", "", label), el("dd", "", value));
    facts.appendChild(wrap);
  };
  if (state.counts) row("资料", `${state.counts.docs} 篇文档 · ${state.counts.chunks} 个片段`);
  if (status.config.api_host) row("接口", status.config.api_host);
  // 嵌入单独走另一个平台时，把它的地址也摆出来，别让人以为走的是同一个
  if (status.config.embedding_api_host && status.config.embedding_api_host !== status.config.api_host) {
    row("嵌入接口", status.config.embedding_api_host);
  }
  // 嵌入走的是 Workers AI 还是第三方平台，说清楚
  const provider = status.config.embedding_provider === "workers-ai" ? " · Workers AI" : "";
  row("嵌入", `${status.config.embedding_model} · ${status.config.embedding_dimensions} 维${provider}`);
  row("生成", status.config.chat_model);

  // 顶栏状态胶囊
  let pillState = "ready";
  let pillLabel = "服务就绪";
  if (!status.auth_required) {
    pillState = "warn";
    pillLabel = "未设访问令牌";
  } else if (!status.llm_ready) {
    pillState = "warn";
    pillLabel = "待配置模型";
  } else if (!status.provisioned) {
    pillState = "warn";
    pillLabel = "待初始化资源";
  } else if (!state.token) {
    pillState = "warn";
    pillLabel = "待填访问令牌";
  }
  pill.dataset.state = pillState;
  pillText.textContent = pillLabel;

  // Hero 概览统计
  $("statDocs").textContent = state.counts ? state.counts.docs : "—";
  $("statChunks").textContent = state.counts ? state.counts.chunks : "—";
  const cfg = status.config || {};
  const embedSub = `${cfg.embedding_dimensions} 维 · ${cfg.embedding_provider === "workers-ai" ? "Workers AI" : "第三方接口"}`;
  setModelStat("statEmbed", "statEmbedSub", cfg.embedding_model, embedSub);
  setModelStat("statChat", "statChatSub", cfg.chat_model, "回答模型");
}

function renderBanners() {
  const status = state.status;
  const host = $("banners");
  host.textContent = "";
  host.hidden = true;
  if (!status) return;

  const banner = (title, text, options = {}) => {
    const box = el("div", `banner${options.warn ? " is-warn" : ""}`);
    const icon = el("span", "banner-icon");
    icon.innerHTML = svg(options.warn ? "alert" : "info", 18);
    box.appendChild(icon);
    const body = el("div", "banner-body");
    body.appendChild(el("div", "banner-title", title));
    const paragraph = el("div", "banner-text");
    for (const part of options.parts || [text]) {
      const line = el("p");
      for (const chunk of String(part).split(/(`[^`]+`)/)) {
        if (chunk.startsWith("`") && chunk.endsWith("`")) {
          line.appendChild(el("code", "banner-code", chunk.slice(1, -1)));
        } else if (chunk) {
          line.appendChild(document.createTextNode(chunk));
        }
      }
      paragraph.appendChild(line);
    }
    body.appendChild(paragraph);
    box.appendChild(body);
    if (options.action) {
      const actions = el("div", "banner-actions");
      const button = el("button", `btn ${options.action.primary === false ? "btn-ghost" : "btn-primary"}`);
      button.type = "button";
      button.appendChild(el("span", "btn-label", options.action.label));
      button.addEventListener("click", options.action.onClick);
      actions.appendChild(button);
      box.appendChild(actions);
    }
    host.appendChild(box);
    host.hidden = false;
  };

  if (!status.llm_ready) {
    banner("还差一步：配置模型接口", "", {
      parts: [
        "回答问题走你自己的第三方模型接口，请在 Workers 控制台 Settings → Variables and Secrets 里添加：",
        "变量 API_URL —— 第三方平台的接口根地址，例如 https://api.openai.com/v1",
        "Secret API_KEY —— 第三方平台的密钥",
        "入库用的嵌入默认走同一个平台；EMBEDDING_MODEL 填 BAAI/bge-m3 这类 Workers AI 上有的向量模型时，直接走 Cloudflare 自带的 Workers AI，不用另配密钥。",
        "改完点 Retry deployment 重新部署，再回来点「重新检查」。",
      ],
      action: { label: "重新检查", primary: false, onClick: () => loadStatus() },
    });
  }

  if (!status.provisioned) {
    const missing = [];
    if (!status.provision.credentials) missing.push("CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID");
    if (!status.provision.database) missing.push(`D1 数据库 ${status.config.database_name}`);
    if (!status.provision.tables) missing.push("documents / chunks 两张表");
    if (!status.provision.index) missing.push(`Vectorize 索引 ${status.config.index_name}`);
    const mismatch = status.provision.index?.mismatch;
    banner(mismatch ? "还差一步：重建向量索引" : "还差一步：初始化资源", "", {
      parts: mismatch
        ? [
            `索引 ${status.config.index_name} 是 ${status.provision.index.dimensions} 维，与模型 ${status.config.embedding_model} 的 ${status.config.embedding_dimensions} 维不符，向量检索会用不了。`,
            "重建会删掉旧索引，按当前模型新建，并拿库里保存的正文重新嵌入——文档不用重新上传。",
          ]
        : [
            `缺少：${missing.join("、")}。`,
            status.provision.credentials
              ? "点右侧按钮，Worker 会自己建库、建表、建向量索引，几秒钟完成，重复点不会重复创建。"
              : "先在 Workers 控制台添加 CLOUDFLARE_API_TOKEN 与 CLOUDFLARE_ACCOUNT_ID 两个 Secret，再回来点按钮。",
          ],
      action: { label: mismatch ? "重建索引" : "初始化资源", onClick: runSetup },
    });
  }

  if (!status.auth_required) {
    banner("还没有配置访问令牌", "", {
      warn: true,
      parts: [
        "除状态查询外，所有接口都要求令牌。请在 Workers 控制台添加 Secret ADMIN_TOKEN，",
        "然后点右上角的齿轮，填入同一个值并保存。",
      ],
    });
  }
}

/* ---------------- 回答与来源 ---------------- */
function focusSource(index) {
  const box = document.getElementById(`source-${index}`);
  if (!box) return;
  box.scrollIntoView({ behavior: "smooth", block: "center" });
  box.classList.add("is-flash");
  setTimeout(() => box.classList.remove("is-flash"), 1800);
}

// 安全 Markdown 渲染：只生成 DOM 节点、不拼 HTML，文档与回答里的内容永远当纯文本处理
function renderInline(target, text, sourceMap) {
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|\[\d+\]|~~[^~\n]+~~|\*[^*\n]+\*)/g;
  for (const part of String(text).split(pattern)) {
    if (!part) continue;
    if (/^\*\*[^*]+\*\*$/.test(part)) {
      target.appendChild(el("strong", "", part.slice(2, -2)));
    } else if (/^`[^`]+`$/.test(part)) {
      target.appendChild(el("code", "inline-code", part.slice(1, -1)));
    } else if (/^~~[^~\n]+~~$/.test(part)) {
      target.appendChild(el("del", "answer-del", part.slice(2, -2)));
    } else if (/^\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)$/.test(part)) {
      const match = part.match(/^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (match) {
        const link = el("a", "answer-link");
        link.href = match[2];
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.title = match[2];
        link.appendChild(el("span", "", match[1]));
        const ext = el("span", "link-icon");
        ext.setAttribute("aria-hidden", "true");
        ext.innerHTML = svg("external", 11);
        link.appendChild(ext);
        target.appendChild(link);
      }
    } else if (/^\[\d+\]$/.test(part)) {
      const number = part.slice(1, -1);
      const sourceTitle = sourceMap?.get(number);
      const chip = el("button", "cite", part);
      chip.type = "button";
      chip.title = sourceTitle ? `来源 ${number} · 《${sourceTitle}》` : `跳到来源 ${number}`;
      chip.setAttribute("aria-label", `查看来源 ${number}${sourceTitle ? `：${sourceTitle}` : ""}`);
      chip.addEventListener("click", () => focusSource(Number(number)));
      target.appendChild(chip);
    } else if (/^\*[^*\n]+\*$/.test(part)) {
      target.appendChild(el("em", "answer-em", part.slice(1, -1)));
    } else {
      target.appendChild(document.createTextNode(part));
    }
  }
}

function isTableSeparator(line) {
  if (!line.includes("|")) return false;
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{1,}:?$/.test(cell));
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function headingMeta(text) {
  const clean = String(text).replace(/[*`_~]/g, "").trim();
  for (const rule of HEADING_ICONS) {
    if (rule.test.test(clean)) return rule;
  }
  return { icon: "sparkle", tone: "indigo" };
}

function renderCodeBlock(target, lang, code) {
  const block = el("div", "code-block");
  const head = el("div", "code-head");
  const label = el("span", "code-label");
  const codeIcon = el("span", "code-icon");
  codeIcon.setAttribute("aria-hidden", "true");
  codeIcon.innerHTML = svg("code", 13);
  label.appendChild(codeIcon);
  label.appendChild(el("span", "code-lang", lang || "text"));
  head.appendChild(label);
  const copy = el("button", "code-copy");
  copy.type = "button";
  copy.setAttribute("aria-label", "复制代码");
  copy.innerHTML = `${svg("copy", 12)}<span class="btn-label">复制</span>`;
  copy.addEventListener("click", () => copyText(code, copy, "代码已复制到剪贴板"));
  head.appendChild(copy);
  block.appendChild(head);
  const pre = el("pre");
  pre.appendChild(el("code", "", code));
  block.appendChild(pre);
  target.appendChild(block);
}

function renderMarkdown(target, text, sourceMap) {
  const lines = String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n");
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // 围栏代码块
    const fence = line.match(/^```\s*([\w+#.-]*)\s*$/);
    if (fence) {
      const buffer = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) {
        buffer.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      renderCodeBlock(target, fence[1], buffer.join("\n"));
      continue;
    }

    // 标题：按语义配图标
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const titleText = heading[2].replace(/\s+#+\s*$/, "");
      const meta = headingMeta(titleText);
      const node = el("h4", `answer-h answer-h${level}`);
      node.dataset.tone = meta.tone;
      const badge = el("span", "answer-icon");
      badge.setAttribute("aria-hidden", "true");
      badge.innerHTML = svg(meta.icon, 15);
      node.appendChild(badge);
      const textWrap = el("span", "answer-h-text");
      renderInline(textWrap, titleText, sourceMap);
      node.appendChild(textWrap);
      target.appendChild(node);
      i += 1;
      continue;
    }

    // 分隔线
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      target.appendChild(el("hr", "answer-hr"));
      i += 1;
      continue;
    }

    // 表格：表头行 + 分隔行
    if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headerCells = splitTableRow(line);
      const aligns = splitTableRow(lines[i + 1]).map((cell) => {
        if (cell.startsWith(":") && cell.endsWith(":")) return "center";
        if (cell.endsWith(":")) return "right";
        return "";
      });
      const wrap = el("div", "table-wrap");
      const table = el("table", "answer-table");
      const thead = el("thead");
      const headRow = el("tr");
      headerCells.forEach((cellText, index) => {
        const th = el("th");
        if (aligns[index]) th.style.textAlign = aligns[index];
        renderInline(th, cellText, sourceMap);
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);
      i += 2;
      const tbody = el("tbody");
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        const cells = splitTableRow(lines[i]);
        const tr = el("tr");
        for (let c = 0; c < Math.max(headerCells.length, cells.length); c += 1) {
          const td = el("td");
          if (aligns[c]) td.style.textAlign = aligns[c];
          renderInline(td, cells[c] ?? "", sourceMap);
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
        i += 1;
      }
      table.appendChild(tbody);
      wrap.appendChild(table);
      target.appendChild(wrap);
      continue;
    }

    // 引用块：按内容判断语气并配图标
    if (/^>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        const content = lines[i].trim().replace(/^>\s?/, "");
        if (content.trim()) quoteLines.push(content);
        i += 1;
      }
      const joined = quoteLines.join(" ");
      const tone = /注意|警告|风险|禁止/.test(joined) ? "warn" : /提示|说明|备注/.test(joined) ? "indigo" : "violet";
      const quote = el("blockquote", "answer-quote");
      quote.dataset.tone = tone;
      const quoteIcon = el("span", "quote-icon");
      quoteIcon.setAttribute("aria-hidden", "true");
      quoteIcon.innerHTML = svg(tone === "warn" ? "alert" : "quote", 14);
      quote.appendChild(quoteIcon);
      const body = el("div", "quote-body");
      for (const content of quoteLines) {
        const p = el("p");
        renderInline(p, content, sourceMap);
        body.appendChild(p);
      }
      quote.appendChild(body);
      target.appendChild(quote);
      continue;
    }

    // 列表（支持缩进子项与任务项）
    const firstBullet = raw.match(/^(\s*)[-*+•]\s+(.*)$/);
    const firstOrdered = raw.match(/^(\s*)(\d+)[.、)]\s+(.*)$/);
    if (firstBullet || firstOrdered) {
      const ordered = Boolean(firstOrdered);
      const list = el(ordered ? "ol" : "ul", "answer-list");
      let baseIndent = null;
      while (i < lines.length) {
        const currentRaw = lines[i];
        const bullet = currentRaw.match(/^(\s*)[-*+•]\s+(.*)$/);
        const order = currentRaw.match(/^(\s*)(\d+)[.、)]\s+(.*)$/);
        if (!bullet && !order) break;
        const currentOrdered = Boolean(order);
        const indent = (order ? order[1] : bullet[1]).replace(/\t/g, "  ").length;
        if (baseIndent === null) baseIndent = indent;
        if (currentOrdered !== ordered && indent <= baseIndent) break;
        if (ordered && list.children.length === 0) {
          const start = Number(order[2]);
          if (start > 1) {
            list.start = start;
            list.style.counterReset = `ans ${start - 1}`;
          }
        }
        const content = order ? order[3] : bullet[2];
        const item = el("li");
        const isSub = indent > baseIndent;
        if (isSub) item.classList.add("is-sub");
        const task = content.match(/^\[([ xX])\]\s+(.*)$/);
        if (task) {
          const checked = task[1].toLowerCase() === "x";
          item.classList.add("is-task");
          if (checked) item.classList.add("is-checked");
          const box = el("span", "task-box");
          box.setAttribute("aria-hidden", "true");
          if (checked) box.innerHTML = svg("check", 11);
          item.appendChild(box);
          renderInline(item, task[2], sourceMap);
        } else {
          // 无序项与缩进子项用圆形箭头图标，有序项保留数字徽章
          if (!currentOrdered || isSub) {
            item.classList.add("has-mark");
            const mark = el("span", "li-mark");
            mark.setAttribute("aria-hidden", "true");
            mark.innerHTML = svg("chevron", isSub ? 10 : 11);
            item.appendChild(mark);
          }
          renderInline(item, content, sourceMap);
        }
        list.appendChild(item);
        i += 1;
      }
      target.appendChild(list);
      continue;
    }

    // 普通段落：连续行合并，单换行用 <br> 保留；以「注意/提示/结论」开头时渲染成带图标的提示块
    const paraLines = [];
    while (i < lines.length) {
      const current = lines[i];
      const trimmed = current.trim();
      if (!trimmed) break;
      if (paraLines.length > 0) {
        const blockStart =
          /^```/.test(trimmed) ||
          /^#{1,4}\s+/.test(trimmed) ||
          /^>\s?/.test(trimmed) ||
          /^(-{3,}|\*{3,}|_{3,})$/.test(trimmed) ||
          /^\s*[-*+•]\s+/.test(current) ||
          /^\s*\d+[.、)]\s+/.test(current) ||
          (trimmed.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]));
        if (blockStart) break;
      }
      paraLines.push(trimmed);
      i += 1;
    }

    const note = paraLines[0].match(/^(注意|警告|重要|提示|说明|备注|结论|总结)\s*[:：]\s*(.*)$/);
    if (note) {
      const kind = note[1];
      const tone = /注意|警告|重要/.test(kind) ? "warn" : /结论|总结/.test(kind) ? "success" : "indigo";
      const noteIcon = tone === "warn" ? "alert" : tone === "success" ? "checkCircle" : "info";
      const box = el("div", "answer-note");
      box.dataset.tone = tone;
      const icon = el("span", "note-icon");
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = svg(noteIcon, 15);
      box.appendChild(icon);
      const body = el("div", "note-body");
      const p = el("p");
      renderInline(p, note[2], sourceMap);
      for (let n = 1; n < paraLines.length; n += 1) {
        p.appendChild(el("br"));
        renderInline(p, paraLines[n], sourceMap);
      }
      body.appendChild(p);
      box.appendChild(body);
      target.appendChild(box);
      continue;
    }

    const paragraph = el("p", "answer-p");
    paraLines.forEach((lineText, index) => {
      if (index > 0) paragraph.appendChild(el("br"));
      renderInline(paragraph, lineText, sourceMap);
    });
    target.appendChild(paragraph);
  }

  if (!target.childNodes.length) target.appendChild(el("p", "answer-p answer-empty", "（没有返回正文）"));
}

function renderAnswer(target, data) {
  target.textContent = "";
  if (data.noContext) {
    const callout = el("div", "answer-callout");
    callout.appendChild(iconEl("info", 16));
    callout.appendChild(el("span", "", "没有找到足够相关的资料，本次未调用模型"));
    target.appendChild(callout);
  }
  const sourceMap = new Map((data.sources || []).map((source) => [String(source.index), source.title]));
  renderMarkdown(target, data.answer, sourceMap);
  if (!data.answer) target.appendChild(el("p", "answer-p answer-empty", "（没有返回正文）"));
}

function cleanExcerpt(text) {
  return String(text || "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*|__|`|~~/g, "")
    .replace(/^>\s?/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function renderExcerpt(target, text, terms) {
  const list = [...new Set((terms || []).filter((term) => typeof term === "string" && term.length >= 2))]
    .sort((a, b) => b.length - a.length)
    .slice(0, 12);
  if (!list.length) {
    target.textContent = text;
    return;
  }
  const pattern = new RegExp(`(${list.map(escapeRegExp).join("|")})`, "gi");
  const lowered = list.map((term) => term.toLowerCase());
  for (const part of String(text).split(pattern)) {
    if (!part) continue;
    if (lowered.includes(part.toLowerCase())) target.appendChild(el("mark", "hl", part));
    else target.appendChild(document.createTextNode(part));
  }
}

function renderSources(target, sources, terms) {
  target.textContent = "";
  if (!sources?.length) {
    const empty = el("div", "empty");
    empty.appendChild(emptyIcon("search"));
    empty.appendChild(el("div", "empty-title", "没有引用来源"));
    empty.appendChild(el("div", "empty-text", "这次提问没有召回到足够相关的片段。可以换成资料里的原词再问一次，或调大「召回片段」。"));
    target.appendChild(empty);
    return;
  }

  for (const source of sources) {
    const box = el("div", "source");
    box.id = `source-${source.index}`;

    const head = el("div", "source-head");
    head.appendChild(el("span", "source-num", String(source.index)));
    head.appendChild(el("span", "source-title", source.title));
    const tags = el("div", "source-tags");
    const scoreClass = source.score >= 0.6 ? "" : source.score >= 0.4 ? " is-mid" : " is-low";
    tags.appendChild(el("span", `tag tag-score${scoreClass}`, `综合 ${source.score.toFixed(3)}`));
    tags.appendChild(el("span", "tag tag-chunk", `片段 ${source.chunks.join("、")}`));
    head.appendChild(tags);
    box.appendChild(head);

    const meter = el("div", "source-meter");
    const fill = el("span");
    fill.style.width = `${Math.max(4, Math.min(100, source.score * 100))}%`;
    meter.appendChild(fill);
    box.appendChild(meter);

    const excerpt = cleanExcerpt(source.excerpt || "");
    const excerptBox = el("div", "source-excerpt");
    const excerptText = el("p", "excerpt-text");
    renderExcerpt(excerptText, excerpt + (excerpt.length >= 300 ? " …" : ""), terms);
    excerptBox.appendChild(excerptText);
    box.appendChild(excerptBox);
    if (excerpt.length > 120) {
      excerptText.classList.add("is-clamped");
      const toggle = el("button", "excerpt-toggle", "展开原文");
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", "false");
      toggle.addEventListener("click", () => {
        const clamped = excerptText.classList.toggle("is-clamped");
        toggle.textContent = clamped ? "展开原文" : "收起原文";
        toggle.setAttribute("aria-expanded", String(!clamped));
      });
      excerptBox.appendChild(toggle);
    }

    const detail = el("div", "source-detail");
    const add = (label, value) => {
      const item = el("span");
      item.append(`${label} `, el("b", "", value));
      detail.appendChild(item);
    };
    add("语义分", source.vector.toFixed(3));
    add("关键词命中", `${Math.round(source.lexical * 100)}%`);
    box.appendChild(detail);

    target.appendChild(box);
  }
}

function renderMeta(data) {
  const host = $("askMeta");
  host.textContent = "";
  const item = (label, value, warn = false, icon = "info") => {
    const node = el("span", `meta-item${warn ? " is-warn" : ""}`);
    node.appendChild(iconEl(icon, 12));
    node.append(el("b", "", label), document.createTextNode(value));
    return node;
  };
  host.appendChild(item("候选", `${data.timings.candidates} 个片段`, false, "layers"));
  host.appendChild(item("采用", `${data.sources.length} 个来源`, false, "checkCircle"));
  host.appendChild(item("耗时", `${data.timings.totalMs} ms`, false, "clock"));
  if (data.usage?.total_tokens) host.appendChild(item("Token", `${data.usage.total_tokens}`, false, "hash"));
  if (data.model) host.appendChild(item("模型", data.model, false, "cpu"));
  if (data.noContext) host.appendChild(item("状态", "资料不足，未调用模型", true, "alert"));
}

function renderTerms(terms) {
  const row = $("termsRow");
  row.textContent = "";
  const list = (terms || []).filter(Boolean);
  if (!list.length) {
    row.classList.add("hidden");
    return;
  }
  row.classList.remove("hidden");
  const label = el("span", "terms-label");
  label.appendChild(iconEl("tag", 12));
  label.appendChild(document.createTextNode("检索词"));
  row.appendChild(label);
  const shown = list.slice(0, 8);
  for (const term of shown) row.appendChild(el("span", "term-chip", term));
  if (list.length > shown.length) row.appendChild(el("span", "terms-label", `+${list.length - shown.length}`));
}

/* ---------------- 示例与历史提问 ---------------- */
function updateQuestionCount() {
  $("questionCount").textContent = `${$("question").value.length} / 2000`;
}

function fillQuestion(text) {
  const input = $("question");
  input.value = text;
  updateQuestionCount();
  autoGrow(input);
  input.focus();
  input.setSelectionRange(text.length, text.length);
}

function renderExamples() {
  const host = $("exampleChips");
  host.textContent = "";
  for (const text of EXAMPLES) {
    const button = el("button", "chip-example");
    button.type = "button";
    button.title = text;
    button.appendChild(el("span", "chip-text", text));
    button.addEventListener("click", () => fillQuestion(text));
    host.appendChild(button);
  }
}

function renderHistory() {
  const wrap = $("historyWrap");
  const host = $("historyChips");
  host.textContent = "";
  if (!state.history.length) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  for (const question of state.history) {
    const button = el("button", "chip-history");
    button.type = "button";
    button.title = question;
    button.appendChild(iconEl("clock", 13));
    button.appendChild(el("span", "chip-text", question));
    button.addEventListener("click", () => fillQuestion(question));
    host.appendChild(button);
  }
}

function pushHistory(question) {
  state.history = [question, ...state.history.filter((item) => item !== question)].slice(0, 6);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
  } catch {
    /* 忽略写入失败 */
  }
  renderHistory();
}

/* ---------------- 文档列表 ---------------- */
function formatTime(value) {
  if (!value) return "";
  const date = new Date(`${String(value).replace(" ", "T")}Z`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function visibleDocs() {
  const keyword = state.filter.trim().toLowerCase();
  const docs = keyword ? state.documents.filter((doc) => doc.title.toLowerCase().includes(keyword)) : [...state.documents];
  if (state.sort === "name") docs.sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
  else if (state.sort === "chunks") docs.sort((a, b) => b.chunk_count - a.chunk_count);
  else docs.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  return docs;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${String(value).replace(" ", "T")}Z`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" });
}

function renderDocSummary() {
  const host = $("docSummary");
  host.textContent = "";
  if (!state.documents.length) {
    host.classList.add("hidden");
    return;
  }
  host.classList.remove("hidden");
  const totalChunks = state.documents.reduce((sum, doc) => sum + (doc.chunk_count || 0), 0);
  const totalChars = state.documents.reduce((sum, doc) => sum + (doc.char_count || 0), 0);
  const latest = state.documents
    .map((doc) => doc.created_at || "")
    .sort()
    .slice(-1)[0];
  const cell = (label, value) => {
    const box = el("div", "summary-cell");
    box.appendChild(el("span", "", label));
    box.appendChild(el("b", "", value));
    host.appendChild(box);
  };
  cell("文档总数", `${state.documents.length} 篇`);
  cell("片段总数", `${totalChunks} 个`);
  cell("资料字数", `${totalChars.toLocaleString("zh-CN")} 字`);
  cell("最近入库", formatDate(latest));
}

function fillSampleDoc() {
  selectMode("paste");
  $("docTitle").value = SAMPLE_DOC.title;
  $("pasted").value = SAMPLE_DOC.text;
  updatePasteCount();
  autoGrow($("pasted"));
  $("ingestBtn").scrollIntoView({ behavior: "smooth", block: "center" });
  $("ingestBtn").focus();
  toast("已填入示例内容，点「入库正文」即可体验");
}

function renderDocs() {
  const target = $("docList");
  target.textContent = "";
  $("segDocCount").textContent = String(state.documents.length);
  $("docCountBadge").textContent = String(state.documents.length);
  renderDocSummary();

  if (!state.documents.length) {
    const empty = el("div", "empty");
    empty.appendChild(emptyIcon("book"));
    empty.appendChild(el("div", "empty-title", "知识库还是空的"));
    empty.appendChild(el("div", "empty-text", "在「添加知识」里粘贴正文、上传文件或填一个网址，资料会被切片、嵌入并写入向量库，之后就能提问了。"));
    const actions = el("div", "empty-actions");
    const action = el("button", "btn btn-primary btn-sm");
    action.type = "button";
    action.appendChild(el("span", "btn-label", "添加第一篇文档"));
    action.addEventListener("click", () => {
      $("docTitle").focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    const sample = el("button", "btn btn-ghost btn-sm");
    sample.type = "button";
    sample.appendChild(el("span", "btn-label", "填入示例内容"));
    sample.addEventListener("click", fillSampleDoc);
    actions.append(action, sample);
    empty.appendChild(actions);
    target.appendChild(empty);
    return;
  }

  const docs = visibleDocs();
  if (!docs.length) {
    const empty = el("div", "empty");
    empty.appendChild(emptyIcon("search"));
    empty.appendChild(el("div", "empty-title", "没有匹配的文档"));
    empty.appendChild(el("div", "empty-text", `没有名称包含「${state.filter.trim()}」的文档。`));
    const action = el("button", "btn btn-ghost btn-sm empty-action");
    action.type = "button";
    action.appendChild(el("span", "btn-label", "清除筛选"));
    action.addEventListener("click", () => {
      state.filter = "";
      $("docFilter").value = "";
      renderDocs();
    });
    empty.appendChild(action);
    target.appendChild(empty);
    return;
  }

  for (const doc of docs) {
    const row = el("div", "doc");
    const meta = ORIGIN_META[doc.origin] || { label: doc.origin, icon: "file" };
    const icon = el("span", "doc-icon");
    icon.dataset.origin = doc.origin;
    icon.innerHTML = svg(meta.icon, 18);
    row.appendChild(icon);

    const main = el("div", "doc-main");
    main.appendChild(el("div", "doc-title", doc.title));

    const info = el("div", "doc-meta");
    const origin = el("span", "origin", meta.label);
    origin.dataset.origin = doc.origin;
    info.appendChild(origin);
    info.appendChild(el("span", "", `${doc.chunk_count} 个片段`));
    info.appendChild(el("span", "", `${doc.char_count} 字`));
    info.appendChild(el("span", "", formatTime(doc.created_at)));
    main.appendChild(info);

    const del = el("button", "btn btn-danger btn-sm doc-del");
    del.type = "button";
    del.setAttribute("aria-label", `删除 ${doc.title}`);
    del.appendChild(iconEl("trash", 14));
    del.appendChild(el("span", "btn-label", "删除"));
    del.addEventListener("click", async () => {
      const confirmed = await openConfirm({
        title: "删除文档",
        text: `确定删除《${doc.title}》吗？它的 ${doc.chunk_count} 个片段与对应向量会一起清除，且无法恢复。`,
        confirmLabel: "删除",
        danger: true,
      });
      if (!confirmed) return;
      del.disabled = true;
      try {
        await api(`/api/documents/${doc.id}`, { method: "DELETE" });
        toast(`已删除《${doc.title}》`, "success");
        await Promise.all([loadDocs(), loadStatus()]);
      } catch (error) {
        toast(error.message, "error");
        del.disabled = false;
      }
    });

    row.append(main, del);
    target.appendChild(row);
  }
}

function fileKey(file) {
  return `${file.name}::${file.size}`;
}

function renderFiles() {
  const list = $("fileList");
  list.textContent = "";
  const files = [...$("files").files];
  for (const [index, file] of files.entries()) {
    const status = state.fileStatus.get(fileKey(file));
    const item = el("li", `file-item${status ? ` is-${status}` : ""}`);
    item.appendChild(iconEl("file", 16));
    item.appendChild(el("span", "file-name", file.name));
    item.appendChild(el("span", "file-size", formatSize(file.size)));
    if (status === "uploading" || status === "done" || status === "error") {
      const badge = el("span", `file-status is-${status}`);
      if (status === "done") badge.innerHTML = svg("check", 11);
      else if (status === "error") badge.innerHTML = svg("alert", 11);
      item.appendChild(badge);
    }
    if (status !== "uploading") {
      const remove = el("button", "file-remove", "×");
      remove.type = "button";
      remove.setAttribute("aria-label", `移除 ${file.name}`);
      remove.addEventListener("click", (event) => {
        event.preventDefault();
        removeFile(index);
      });
      item.appendChild(remove);
    }
    list.appendChild(item);
  }
  if (state.mode === "file") {
    const total = files.reduce((sum, file) => sum + file.size, 0);
    const uploading = files.some((file) => state.fileStatus.get(fileKey(file)) === "uploading");
    if (uploading) {
      const done = files.filter((file) => state.fileStatus.get(fileKey(file)) === "done").length;
      $("ingestHint").textContent = `正在入库 ${Math.min(done + 1, files.length)} / ${files.length}…`;
    } else {
      $("ingestHint").textContent = files.length ? `已选 ${files.length} 个文件，共 ${formatSize(total)}` : MODE_HINTS.file;
    }
  }
}

function setUploadProgress(done, total) {
  const wrap = $("uploadProgress");
  const bar = $("uploadProgressBar");
  if (!total || done >= total) {
    bar.style.width = total ? "100%" : "0%";
    if (!total) wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  bar.style.width = `${Math.round((done / total) * 100)}%`;
}

function resetUploadState() {
  state.fileStatus.clear();
  $("uploadProgress").classList.add("hidden");
  $("uploadProgressBar").style.width = "0%";
}

function onFilesChanged() {
  resetUploadState();
  renderFiles();
}

function removeFile(index) {
  const input = $("files");
  const remaining = [...input.files].filter((_, i) => i !== index);
  try {
    const transfer = new DataTransfer();
    for (const file of remaining) transfer.items.add(file);
    input.files = transfer.files;
  } catch {
    input.value = "";
  }
  renderFiles();
}

/* ---------------- 动作 ---------------- */
async function loadStatus() {
  try {
    state.status = await api("/api/status");
    renderStatus();
    renderBanners();
    applyReadiness();
  } catch (error) {
    state.status = null;
    $("statChips").textContent = "";
    $("statusFacts").textContent = "";
    const line = $("statusLine");
    line.hidden = false;
    line.textContent = `服务状态获取失败：${error.message}`;
    const pill = $("statusPill");
    pill.dataset.state = "error";
    $("statusPillText").textContent = "连接失败";
    toast(`服务状态获取失败：${error.message}`, "error");
  }
}

async function loadDocs() {
  const target = $("docList");
  const refresh = $("refreshBtn");
  refresh.disabled = true;
  try {
    const data = await api("/api/documents");
    state.documents = data.documents || [];
    state.counts = data.counts || null;
    renderDocs();
    renderStatus();
  } catch (error) {
    target.textContent = "";
    $("docSummary").classList.add("hidden");
    // 还没初始化资源时接口必然报错，这里给一个安静的引导，不弹错误提示
    if (state.status && !state.status.provisioned) {
      const empty = el("div", "empty");
      empty.appendChild(emptyIcon("book"));
      empty.appendChild(el("div", "empty-title", "资源尚未初始化"));
      empty.appendChild(el("div", "empty-text", "点页面顶部横幅里的「初始化资源」，Worker 会自动创建 D1 数据库、数据表与向量索引。"));
      target.appendChild(empty);
    } else {
      showNotice(target, error);
      toast(error.message, "error");
    }
  } finally {
    refresh.disabled = false;
  }
}

// 切回标签页时静默刷新状态与文档，不打扰当前操作
async function quietRefresh() {
  if (document.hidden) return;
  if (document.querySelector(".btn.is-busy")) return;
  if (!$("confirmScrim").hidden) return;
  try {
    const status = await api("/api/status");
    state.status = status;
    renderStatus();
    renderBanners();
    applyReadiness();
    if (status.provisioned) {
      const data = await api("/api/documents");
      state.documents = data.documents || [];
      state.counts = data.counts || null;
      renderDocs();
      renderStatus();
    }
  } catch {
    /* 静默刷新失败不打扰用户 */
  }
}

// 重建索引后正文要重新嵌入，一次 Worker 调用做不完，分批接着做
async function reembedRest(progress) {
  let offset = Number(progress.offset) || 0;
  let total = Number(progress.total) || 0;
  let remaining = Number(progress.remaining) || 0;
  while (remaining > 0) {
    const data = await api("/api/admin/reembed", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ offset }),
    });
    const next = Number(data.offset) || 0;
    if (next <= offset) throw new Error("重新嵌入没有推进，请点「重建索引」重来一次");
    offset = next;
    total = Number(data.total) || total;
    remaining = Number(data.remaining) || 0;
  }
  return total;
}

async function runSetup() {
  const button = $("banners").querySelector(".banner-actions .btn");
  if (button) setBusy(button, true, "初始化中…");
  try {
    const data = await api("/api/admin/setup", { method: "POST" });
    const detail = (data.steps || []).map((step) => `${step.step} ${step.action}`).join(" · ");
    toast(`资源已就绪${detail ? `（${detail}）` : ""}`, "success");
    if (data.reembed?.remaining) {
      if (button) {
        const label = button.querySelector(".btn-label") || button;
        label.textContent = `重新嵌入中…`;
      }
      const total = await reembedRest(data.reembed);
      toast(`已按新维度重新嵌入 ${total} 个片段`, "success");
    }
    await Promise.all([loadStatus(), loadDocs()]);
  } catch (error) {
    toast(error.message, "error");
    if (button) setBusy(button, false);
  }
}

function buildAnswerMarkdown(data) {
  if (!data) return "";
  const lines = [];
  lines.push(`# ${data.question || state.lastQuestion || "问答"}`);
  lines.push("");
  lines.push($("answer").innerText.trim());
  const sources = data.sources || [];
  if (sources.length) {
    lines.push("");
    lines.push("## 引用来源");
    lines.push("");
    for (const source of sources) {
      lines.push(
        `${source.index}. 《${source.title}》（片段 ${source.chunks.join("、")}）· 综合 ${source.score.toFixed(3)} · 语义 ${source.vector.toFixed(3)} · 关键词命中 ${Math.round(source.lexical * 100)}%`
      );
      if (source.excerpt) lines.push(`   > ${source.excerpt.replace(/\s*\n\s*/g, " ")}`);
    }
  }
  return lines.join("\n");
}

function downloadMarkdown() {
  const data = state.lastAnswer;
  if (!data) return;
  const text = buildAnswerMarkdown(data);
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `rag-answer-${stamp}.md`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("已导出 Markdown 文件", "success");
}

function flashButtonLabel(button, text) {
  const label = button.querySelector(".btn-label") || button;
  if (!label.dataset.original) label.dataset.original = label.textContent;
  label.textContent = text;
  clearTimeout(button._flashTimer);
  button._flashTimer = setTimeout(() => {
    label.textContent = label.dataset.original;
  }, 1500);
}

async function copyText(text, button, okMessage) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    if (button) flashButtonLabel(button, "已复制");
    toast(okMessage, "success");
  } catch {
    toast("复制失败，请手动选中文本复制", "error");
  }
}

function autoGrow(textarea) {
  if (!textarea) return;
  const max = textarea.id === "question" ? 300 : 520;
  textarea.style.height = "auto";
  const next = Math.min(textarea.scrollHeight + 2, max);
  textarea.style.height = `${next}px`;
  textarea.style.overflowY = textarea.scrollHeight > max ? "auto" : "hidden";
}

async function submitAsk() {
  const question = $("question").value.trim();
  if (!question) {
    toast("请先输入问题", "error");
    $("question").focus();
    return;
  }
  const button = $("askBtn");
  setBusy(button, true, "检索中…");
  clearNotice($("askError"));
  $("askResult").classList.add("hidden");
  $("askLoading").classList.remove("hidden");

  const stepItems = [...$("loadingSteps").children];
  const setStep = (index) => {
    stepItems.forEach((item, i) => {
      item.classList.toggle("is-active", i === index);
      item.classList.toggle("is-done", i < index);
    });
  };
  let stepIndex = 0;
  setStep(0);
  const stepTimer = setInterval(() => {
    stepIndex = Math.min(stepIndex + 1, stepItems.length - 1);
    setStep(stepIndex);
  }, 900);

  state.lastQuestion = question;
  pushHistory(question);
  try {
    const data = await api("/api/ask", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question, topK: Number($("topK").value) }),
    });
    state.lastAnswer = data;
    renderAnswer($("answer"), data);
    renderSources($("sources"), data.sources, data.terms);
    renderMeta(data);
    renderTerms(data.terms);
    $("sourceCount").textContent = String(data.sources?.length || 0);
    $("answerSub").textContent = data.noContext
      ? "没有找到足够相关的资料，未调用模型"
      : `由 ${data.model || "模型"} 依据检索到的资料生成`;

    $("resultQuestion").textContent = question;

    $("askResult").classList.toggle("is-nocontext", Boolean(data.noContext));
    for (const id of ["copyAnswer", "copyAnswerSources", "downloadAnswer"]) $(id).disabled = !data.answer;
    $("regenerateBtn").disabled = !state.status?.llm_ready;
    $("askResult").classList.remove("hidden");
    $("askResult").scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (error) {
    showNotice($("askError"), error);
  } finally {
    clearInterval(stepTimer);
    $("askLoading").classList.add("hidden");
    setBusy(button, false);
  }
}

function showIngestResult(results) {
  if (!results.length) return;
  const totalChunks = results.reduce((sum, item) => sum + (item.chunkCount || 0), 0);
  const cleaned = results.reduce(
    (acc, item) => {
      const stats = item.cleaned || {};
      acc.before += stats.before || 0;
      acc.after += stats.after || 0;
      acc.dropped += stats.droppedLines || 0;
      acc.merged += stats.mergedLines || 0;
      return acc;
    },
    { before: 0, after: 0, dropped: 0, merged: 0 }
  );
  const embedding = results[results.length - 1]?.embedding || {};

  $("ingestResultTitle").textContent = results.length === 1 ? `《${results[0].title}》已入库` : `已入库 ${results.length} 篇文档`;
  $("ingestResultSub").textContent = `共 ${totalChunks} 个片段已写入向量索引${
    embedding.model ? `（${embedding.model} · ${embedding.dimensions} 维）` : ""
  }`;

  const host = $("ingestStats");
  host.textContent = "";
  const cell = (label, value) => {
    const box = el("div", "stat-cell");
    box.appendChild(el("span", "", label));
    box.appendChild(el("b", "", value));
    host.appendChild(box);
  };
  cell("切片数量", `${totalChunks} 个`);
  cell("清洗前 → 后", `${cleaned.before} → ${cleaned.after} 字`);
  cell("去除噪声行", `${cleaned.dropped} 行`);
  cell("合并断行", `${cleaned.merged} 处`);
  cell("向量维度", embedding.dimensions ? `${embedding.dimensions} 维` : "—");
  $("ingestResult").classList.remove("hidden");
}

async function submitIngest() {
  const button = $("ingestBtn");
  const label = button.querySelector(".btn-label") || button;
  const title = $("docTitle").value.trim();
  const pasted = $("pasted").value.trim();
  const files = [...$("files").files];
  const url = $("pageUrl").value.trim();

  if (state.mode === "paste" && !pasted) return toast("请先粘贴要入库的正文", "error");
  if (state.mode === "file" && !files.length) return toast("请先选择要上传的文件", "error");
  if (state.mode === "url" && !url) return toast("请先填写要抓取的网址", "error");

  setBusy(button, true, state.mode === "file" && files.length > 1 ? `入库 1/${files.length}…` : "入库中…");
  clearNotice($("ingestError"));
  $("ingestResult").classList.add("hidden");
  if (state.mode === "file") {
    resetUploadState();
    renderFiles();
  }

  try {
    const results = [];
    if (state.mode === "paste") {
      results.push(
        await api("/api/documents", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ title: title || "未命名文档", text: pasted }),
        })
      );
    } else if (state.mode === "file") {
      for (const [index, file] of files.entries()) {
        const key = fileKey(file);
        state.fileStatus.set(key, "uploading");
        renderFiles();
        setUploadProgress(index, files.length);
        if (files.length > 1) label.textContent = `入库 ${index + 1}/${files.length}…`;
        const fileTitle = files.length === 1 && title ? title : file.name.replace(/\.[^.]+$/, "");
        try {
          results.push(
            await api("/api/documents", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ title: fileTitle, text: await file.text() }),
            })
          );
        } catch (error) {
          state.fileStatus.set(key, "error");
          renderFiles();
          throw error;
        }
        state.fileStatus.set(key, "done");
        renderFiles();
        setUploadProgress(index + 1, files.length);
      }
    } else {
      results.push(
        await api("/api/documents", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(title ? { url, title } : { url }),
        })
      );
    }

    const totalChunks = results.reduce((sum, item) => sum + (item.chunkCount || 0), 0);
    if (results.length === 1) {
      const stats = results[0].cleaned;
      const optimized = stats && stats.before > stats.after ? `，资料已优化 ${stats.before} → ${stats.after} 字` : "";
      toast(`《${results[0].title}》已入库，切成 ${results[0].chunkCount} 个片段${optimized}`, "success");
    } else {
      toast(`已入库 ${results.length} 篇文档，共 ${totalChunks} 个片段`, "success");
    }

    $("pasted").value = "";
    $("files").value = "";
    $("pageUrl").value = "";
    $("docTitle").value = "";
    resetUploadState();
    renderFiles();
    updatePasteCount();
    autoGrow($("pasted"));
    showIngestResult(results);
    await Promise.all([loadDocs(), loadStatus()]);
  } catch (error) {
    showNotice($("ingestError"), error);
  } finally {
    setBusy(button, false);
  }
}

/* ---------------- 确认弹窗 ---------------- */
let confirmResolve = null;

function openConfirm({ title, text, confirmLabel = "确认", danger = false }) {
  return new Promise((resolve) => {
    confirmResolve = resolve;
    $("confirmTitle").textContent = title;
    $("confirmText").textContent = text;
    const ok = $("confirmOk");
    ok.textContent = confirmLabel;
    ok.className = `btn ${danger ? "btn-danger-solid" : "btn-primary"}`;
    const scrim = $("confirmScrim");
    scrim.hidden = false;
    document.body.classList.add("modal-open");
    void scrim.offsetWidth;
    scrim.classList.add("is-open");
    ok.focus();
  });
}

function closeConfirm(result) {
  const scrim = $("confirmScrim");
  if (scrim.hidden) return;
  scrim.classList.remove("is-open");
  document.body.classList.remove("modal-open");
  setTimeout(() => {
    scrim.hidden = true;
  }, 180);
  if (confirmResolve) {
    const resolve = confirmResolve;
    confirmResolve = null;
    resolve(result);
  }
}

/* ---------------- 面板与模式 ---------------- */
function selectTab(name) {
  for (const tab of document.querySelectorAll(".seg")) {
    const active = tab.dataset.tab === name;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  }
  for (const panel of document.querySelectorAll(".panel")) {
    panel.classList.toggle("is-active", panel.id === `panel-${name}`);
  }
  positionSegIndicator();
}

function positionSegIndicator() {
  const indicator = $("segIndicator");
  const active = document.querySelector(".seg.is-active");
  if (!indicator || !active) return;
  indicator.style.width = `${active.offsetWidth}px`;
  indicator.style.transform = `translateX(${active.offsetLeft}px)`;
  indicator.classList.add("is-ready");
}

function selectMode(mode) {
  state.mode = mode;
  for (const button of document.querySelectorAll(".mode")) {
    const active = button.dataset.mode === mode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  }
  for (const panel of document.querySelectorAll(".mode-panel")) {
    panel.classList.toggle("is-active", panel.dataset.panel === mode);
  }
  const button = $("ingestBtn");
  const label = button.querySelector(".btn-label") || button;
  const text = MODE_LABELS[mode];
  label.textContent = text;
  button.dataset.label = text;
  if (mode === "file") renderFiles();
  else $("ingestHint").textContent = MODE_HINTS[mode] || "";
}

function updatePasteCount() {
  $("pasteCount").textContent = `${$("pasted").value.length} 字`;
}

/* ---------------- 设置抽屉 ---------------- */
const settingsPanel = $("settingsPanel");
const settingsScrim = $("settingsScrim");

function setSettings(open) {
  settingsPanel.classList.toggle("is-open", open);
  settingsScrim.classList.toggle("is-open", open);
  document.body.classList.toggle("settings-open", open);
  settingsPanel.toggleAttribute("inert", !open);
  $("settingsBtn").setAttribute("aria-expanded", String(open));
  (open ? $("settingsClose") : $("settingsBtn")).focus();
}

/* ---------------- 事件绑定 ---------------- */
document.querySelectorAll(".seg").forEach((tab) => {
  tab.addEventListener("click", () => selectTab(tab.dataset.tab));
});

document.querySelectorAll(".mode").forEach((button) => {
  button.addEventListener("click", () => selectMode(button.dataset.mode));
});

$("statusPill").addEventListener("click", () => setSettings(true));
$("settingsBtn").addEventListener("click", () => {
  setSettings(!settingsPanel.classList.contains("is-open"));
});
$("settingsClose").addEventListener("click", () => setSettings(false));
settingsScrim.addEventListener("click", () => setSettings(false));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!$("confirmScrim").hidden) {
      closeConfirm(false);
      return;
    }
    if (settingsPanel.classList.contains("is-open")) setSettings(false);
  }
});

// aria-modal 的抽屉要把 Tab 圈在里面，否则键盘会跑到背后的页面上
settingsPanel.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;
  const focusable = settingsPanel.querySelectorAll("button, input, select, textarea, a[href]");
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

$("themeBtn").addEventListener("click", () => {
  setThemeMode(resolveTheme(state.themeMode) === "dark" ? "light" : "dark");
});

document.querySelectorAll(".theme-opt").forEach((option) => {
  option.addEventListener("click", () => setThemeMode(option.dataset.themeMode));
});

darkQuery.addEventListener("change", () => {
  if (state.themeMode === "system") applyTheme();
});

$("toggleToken").addEventListener("click", () => {
  const input = $("token");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  $("toggleToken").setAttribute("aria-label", show ? "隐藏令牌" : "显示令牌");
  input.focus();
});

$("saveToken").addEventListener("click", () => {
  state.token = $("token").value.trim();
  if (state.token) localStorage.setItem(TOKEN_KEY, state.token);
  else localStorage.removeItem(TOKEN_KEY);
  $("tokenSaved").classList.toggle("hidden", !state.token);
  toast(state.token ? "令牌已保存在本地浏览器" : "已清空令牌", state.token ? "success" : "info");
  setSettings(false);
  loadStatus();
  loadDocs();
});

$("clearToken").addEventListener("click", () => {
  state.token = "";
  $("token").value = "";
  localStorage.removeItem(TOKEN_KEY);
  $("tokenSaved").classList.add("hidden");
  toast("已清除本地令牌");
  setSettings(false);
  loadStatus();
  loadDocs();
});

$("token").addEventListener("keydown", (event) => {
  if (event.key === "Enter") $("saveToken").click();
});

$("askBtn").addEventListener("click", submitAsk);
$("question").addEventListener("input", () => {
  updateQuestionCount();
  autoGrow($("question"));
});
$("question").addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") submitAsk();
});

$("copyAnswer").addEventListener("click", () => {
  copyText($("answer").innerText.trim(), $("copyAnswer"), "答案已复制到剪贴板");
});

$("copyAnswerSources").addEventListener("click", () => {
  copyText(buildAnswerMarkdown(state.lastAnswer), $("copyAnswerSources"), "已复制回答与引用来源");
});

$("downloadAnswer").addEventListener("click", downloadMarkdown);

$("regenerateBtn").addEventListener("click", () => {
  if (!state.lastQuestion) return;
  if ($("question").value.trim() !== state.lastQuestion) {
    $("question").value = state.lastQuestion;
    updateQuestionCount();
    autoGrow($("question"));
  }
  submitAsk();
});

$("clearHistory").addEventListener("click", () => {
  state.history = [];
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    /* 忽略 */
  }
  renderHistory();
});

$("ingestBtn").addEventListener("click", submitIngest);
$("pageUrl").addEventListener("keydown", (event) => {
  if (event.key === "Enter") submitIngest();
});
$("files").addEventListener("change", onFilesChanged);
$("refreshBtn").addEventListener("click", loadDocs);
$("refreshStatus").addEventListener("click", async () => {
  await loadStatus();
  toast("服务状态已刷新", "success");
});

$("pasted").addEventListener("input", () => {
  updatePasteCount();
  autoGrow($("pasted"));
});
$("clearPaste").addEventListener("click", () => {
  $("pasted").value = "";
  updatePasteCount();
  autoGrow($("pasted"));
  $("pasted").focus();
});

// 拖拽上传
const dropzone = $("dropzone");
for (const name of ["dragenter", "dragover"]) {
  dropzone.addEventListener(name, (event) => {
    event.preventDefault();
    dropzone.classList.add("is-dragover");
  });
}
for (const name of ["dragleave", "drop"]) {
  dropzone.addEventListener(name, (event) => {
    event.preventDefault();
    dropzone.classList.remove("is-dragover");
  });
}
dropzone.addEventListener("drop", (event) => {
  const dropped = [...(event.dataTransfer?.files || [])];
  if (!dropped.length) return;
  try {
    const transfer = new DataTransfer();
    for (const file of dropped) transfer.items.add(file);
    $("files").files = transfer.files;
  } catch {
    toast("当前浏览器不支持拖拽，请点击选择文件", "error");
    return;
  }
  onFilesChanged();
});

$("ingestResultClose").addEventListener("click", () => $("ingestResult").classList.add("hidden"));
$("goAskBtn").addEventListener("click", () => {
  selectTab("ask");
  window.scrollTo({ top: 0, behavior: "smooth" });
  $("question").focus();
});

$("docFilter").addEventListener("input", (event) => {
  state.filter = event.target.value;
  renderDocs();
});
$("docSort").addEventListener("change", (event) => {
  state.sort = event.target.value;
  renderDocs();
});

$("confirmCancel").addEventListener("click", () => closeConfirm(false));
$("confirmOk").addEventListener("click", () => closeConfirm(true));
$("confirmScrim").addEventListener("click", (event) => {
  if (event.target === $("confirmScrim")) closeConfirm(false);
});
$("confirmScrim").addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;
  const first = $("confirmCancel");
  const last = $("confirmOk");
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

/* ---------------- 初始化 ---------------- */
const topbar = document.querySelector(".topbar");
const updateTopbarShadow = () => topbar.classList.toggle("is-scrolled", window.scrollY > 8);
window.addEventListener("scroll", updateTopbarShadow, { passive: true });

window.addEventListener("resize", positionSegIndicator);
document.addEventListener("visibilitychange", quietRefresh);

// 按 / 聚焦提问框（输入控件内不拦截）
document.addEventListener("keydown", (event) => {
  if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  const tag = target?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
  if (!$("confirmScrim").hidden || settingsPanel.classList.contains("is-open")) return;
  if (!$("panel-ask").classList.contains("is-active")) return;
  event.preventDefault();
  $("question").focus();
});

applyTheme();
renderExamples();
renderHistory();
$("token").value = state.token;
selectMode("paste");
updatePasteCount();
updateTopbarShadow();
requestAnimationFrame(positionSegIndicator);
if (document.fonts?.ready) document.fonts.ready.then(positionSegIndicator);
loadStatus().then(() => loadDocs());
