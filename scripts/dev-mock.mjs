// 离线冒烟/预览：起一个假的 Cloudflare REST API（D1 + Vectorize v2 端点）和一个假的第三方
// OpenAI 兼容接口（/v1/embeddings 与 /v1/chat/completions），
// Worker 代码走的是真实 REST 路径，所以不登录 Cloudflare 也能端到端验证「初始化 → 入库 → 检索 → 问答 → 删除」。
// Workers AI 的嵌入走 Worker 上的 AI 绑定，这里用 env.AI 模拟同一个接口。
// 用法：node scripts/dev-mock.mjs [port]
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import worker from "../src/index.js";
import { modelDimensions } from "../src/lib/models.js";

const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || "mock/bge-m3";
// 维度按模型名走（与 Worker 里一致）：已知模型不用手动配维度，未知模型才看 EMBEDDING_DIMENSIONS
const DIMENSIONS = modelDimensions(EMBEDDING_MODEL) || Number(process.env.EMBEDDING_DIMENSIONS || 1536);
// 假嵌入实际输出的维度：默认与配置一致。设成别的值可以模拟「模型维度与配置对不上」
const EMBED_DIM = Number(process.env.MOCK_EMBED_DIM || DIMENSIONS);
const APP_PORT = Number(process.argv[2]) || 8790;
const API_PORT = APP_PORT + 1;
const ACCOUNT_ID = "mock-account-0000";
const API_TOKEN = "mock-token";
const LLM_KEY = process.env.API_KEY || "mock-llm-key";

// ---- 假的 Cloudflare API ----------------------------------------------------
const databases = new Map(); // uuid -> { name, sqlite }
const indexes = new Map(); // name -> { config, vectors: Map }

function envelope(result, errors = []) {
  return JSON.stringify({ success: errors.length === 0, errors, result, messages: [] });
}

function badRequest(message, code = 400) {
  return { status: 400, body: envelope(null, [{ code, message }]) };
}

async function readBody(req) {
  const parts = [];
  for await (const chunk of req) parts.push(chunk);
  return Buffer.concat(parts).toString("utf8");
}

// 伪嵌入：字符 2-gram 哈希到固定维度，让「词重叠越多、向量越近」，检索结果才有判别力
function fakeEmbedding(text) {
  const vector = new Array(EMBED_DIM).fill(0);
  const clean = String(text).toLowerCase();
  const grams = [];
  for (let i = 0; i < clean.length - 1; i += 1) grams.push(clean.slice(i, i + 2));
  for (const word of clean.split(/[^a-z0-9_\u4e00-\u9fff]+/)) if (word.length > 1) grams.push(word);
  for (const gram of grams) {
    let hash = 2166136261;
    for (let i = 0; i < gram.length; i += 1) hash = ((hash ^ gram.charCodeAt(i)) * 16777619) >>> 0;
    vector[hash % DIMENSIONS] += 1;
  }
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map((value) => value / norm);
}

// 假的 /v1/models：聚合站都会给一份可用模型清单
const MOCK_MODELS = ["mock/bge-m3", "BAAI/bge-large-zh-v1.5", "mock/llama", "mock/qwen-max"];
// 模拟「平台只挂了对话渠道」：模型清单里没有向量模型，嵌入一律被拒
const CHAT_ONLY = process.env.MOCK_CHAT_ONLY === "1";

function mockModels(res) {
  const models = CHAT_ONLY ? MOCK_MODELS.filter((id) => !/bge|embed/i.test(id)) : MOCK_MODELS;
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ object: "list", data: models.map((id) => ({ id, object: "model", owned_by: "mock" })) }));
}

// 假的 /v1/embeddings：返回 OpenAI 兼容的 data 数组
function mockEmbeddings(res, body) {
  let payload;
  try {
    payload = JSON.parse(body || "{}");
  } catch (error) {
    return res.writeHead(400, { "content-type": "application/json" }), res.end(JSON.stringify({ error: { message: error.message } }));
  }
  // 聊天模型不能做嵌入：真平台会回 "Embedding model not found"
  if (payload.model && !/bge|embed/i.test(payload.model)) {
    return res.writeHead(400, { "content-type": "application/json" }),
      res.end(JSON.stringify({ errors: { message: `所有渠道均失败: mock [Key1/1]: HTTP 400 Embedding model not found: ${payload.model}` } }));
  }
  // 平台只有对话渠道：这个模型一个渠道都没挂上
  if (CHAT_ONLY) {
    return res.writeHead(503, { "content-type": "application/json" }),
      res.end(JSON.stringify({ error: { message: `没有可用渠道支持模型 ${payload.model}`, code: "no_channel" } }));
  }
  const input = Array.isArray(payload.input) ? payload.input : [payload.input];
  const data = input.map((text, index) => ({ object: "embedding", index, embedding: fakeEmbedding(text) }));
  res.writeHead(200, { "content-type": "application/json" });
  res.end(
    JSON.stringify({
      object: "list",
      data,
      model: payload.model || "mock-embedding",
      usage: { prompt_tokens: 8, total_tokens: 8 },
    })
  );
}

// 假的 /v1/chat/completions：从提示词里认出资料与问题，拼一段排版完整的模拟回答
function summarize(text, max = 72) {
  const clean = String(text)
    .split("\n")
    .filter((line) => !/^\s*#{1,6}\s+/.test(line))
    .join("\n")
    .replace(/\*\*|__|`|~~/g, "")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*[-*+•]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return "";
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const stop = Math.max(
    cut.lastIndexOf("。"),
    cut.lastIndexOf("！"),
    cut.lastIndexOf("？"),
    cut.lastIndexOf("；"),
    cut.lastIndexOf("，")
  );
  return stop > max * 0.45 ? cut.slice(0, stop + 1) : `${cut}…`;
}

function parseContextBlocks(context) {
  return context
    .split(/\n\n---\n\n/)
    .map((block) => {
      const match = block.trim().match(/^【(\d+)】《([^》]+)》（片段 ([^）]+)）\n?([\s\S]*)$/);
      if (!match) return null;
      return { n: match[1], title: match[2], chunks: match[3], body: match[4] || "" };
    })
    .filter(Boolean);
}

function mockChat(res, body) {
  let payload;
  try {
    payload = JSON.parse(body || "{}");
  } catch (error) {
    return res.writeHead(400, { "content-type": "application/json" }), res.end(JSON.stringify({ error: { message: error.message } }));
  }
  const last = [...(payload.messages ?? [])].reverse().find((message) => message.role === "user");
  const raw = last?.content;
  // content 可能是字符串，也可能是 [{type:"text",text:"…"}] 分片
  const user = typeof raw === "string" ? raw : (raw ?? []).map((part) => part?.text ?? "").join("");
  const context = user.match(/【参考资料】([\s\S]*?)【问题】/)?.[1] ?? "";
  // 只取问题正文，末尾的【重点词】是提示词附加线索，不该出现在回答里
  const question = (user.match(/【问题】\n([\s\S]*?)(?:\n【重点词】|$)/)?.[1] ?? "").trim();
  // 提问里带「模拟失败」就模拟魔搭社区这类网关：只收「最后一条 role 是 user」的单条消息，
  // 多条消息或非 user 结尾一律拒绝，用来验证自动降级重试
  if (/模拟失败/.test(question)) {
    const messages = payload.messages ?? [];
    const last = messages[messages.length - 1];
    const single = messages.length === 1 && last?.role === "user";
    if (!single) {
      res.writeHead(500, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          errors: {
            message:
              '所有渠道均失败: 魔搭社区: HTTP 400 {"errors":{"message":"<400> InternalError.Algo.InvalidParameter: Role must be in [\\"user\\", \\"assistant\\", \\"system\\", \\"function\\", \\"plugin\\", \\"tool\\"] and the role in last message must be user"}}',
          },
        })
      );
      return;
    }
  }
  const blocks = parseContextBlocks(context.trim());
  let content;
  if (!context.trim() || !blocks.length) {
    content = "知识库中没有相关信息。";
  } else {
    const lines = [];
    lines.push("> **模拟回答**：当前使用离线假模型，以下内容用于预览排版；接入真实模型后会依据资料生成正式回答。");
    lines.push("");
    lines.push(`关于“${question}”，根据知识库中检索到的资料，可以确认以下要点：`);
    lines.push("");
    for (const block of blocks) {
      const snippet = summarize(block.body);
      lines.push(`${block.n}. **《${block.title}》**：${snippet ? `${snippet} ` : ""}[${block.n}]`);
    }
    lines.push("");
    lines.push("### 说明");
    lines.push("");
    lines.push(`- 以上要点均来自已入库文档，点击角标 [${blocks[0].n}] 可定位到来源核对原文`);
    lines.push(`- 本次共命中 ${blocks.length} 个文档片段，模拟模型仅依据这些片段作答`);
    lines.push("- 接入真实模型只需在 Workers 控制台配置 API_URL 与 API_KEY");
    content = lines.join("\n");
  }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(
    JSON.stringify({
      id: `chatcmpl-${randomUUID()}`,
      object: "chat.completion",
      created: Math.floor(Date.now() / 1000),
      model: payload.model || "mock-chat",
      choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
      usage: { prompt_tokens: 128, completion_tokens: 42, total_tokens: 170 },
    })
  );
}

async function handleApi(req, res) {
  const url = new URL(req.url, `http://127.0.0.1:${API_PORT}`);
  const send = (status, body, type = "application/json") => {
    res.writeHead(status, { "content-type": type });
    res.end(body);
  };

  const path = url.pathname.replace(`/client/v4/accounts/${ACCOUNT_ID}`, "");
  const body = ["POST", "PUT"].includes(req.method) ? await readBody(req) : "";

  // 第三方 OpenAI 兼容接口：走自己的鉴权，不吃 Cloudflare 的 Token
  if (path === "/v1/models" && req.method === "GET") {
    if ((req.headers.authorization || "") !== `Bearer ${LLM_KEY}`) {
      return send(401, JSON.stringify({ error: { message: "Incorrect API key provided", type: "invalid_request_error" } }));
    }
    return mockModels(res);
  }
  if (path === "/v1/embeddings" || path === "/v1/chat/completions") {
    if ((req.headers.authorization || "") !== `Bearer ${LLM_KEY}`) {
      return send(401, JSON.stringify({ error: { message: "Incorrect API key provided", type: "invalid_request_error" } }));
    }
    return path === "/v1/embeddings" ? mockEmbeddings(res, body) : mockChat(res, body);
  }

  if ((req.headers.authorization || "") !== `Bearer ${API_TOKEN}`) {
    return send(401, envelope(null, [{ code: 10000, message: "Authentication error" }]));
  }

  // D1：列库 / 建库
  if (path === "/d1/database" && req.method === "GET") {
    return send(200, envelope([...databases].map(([uuid, database]) => ({ uuid, name: database.name }))));
  }
  if (path === "/d1/database" && req.method === "POST") {
    const { name } = JSON.parse(body || "{}");
    if ([...databases.values()].some((database) => database.name === name)) {
      return send(409, envelope(null, [{ code: 7502, message: "A database with that name already exists" }]));
    }
    const uuid = randomUUID();
    databases.set(uuid, { name, sqlite: new DatabaseSync(":memory:") });
    return send(200, envelope({ uuid, name }));
  }

  // D1：执行 SQL。公开 REST 的请求体只有两种合法分支：{sql, params} 与 {batch:[{sql, params}]}。
  // 裸数组是 workerd 内部绑定的格式，真实端点会拒（MOCK_REJECT_BATCH=1 可以演这个退回路径）
  const queryMatch = path.match(/^\/d1\/database\/([0-9a-f-]{36})\/query$/);
  if (queryMatch) {
    const database = databases.get(queryMatch[1]);
    if (!database) return send(404, envelope(null, [{ code: 7001, message: "Database not found" }]));
    const payload = JSON.parse(body || "{}");
    const run = ({ sql, params = [] }) => {
      try {
        return { success: true, meta: { changes: 0 }, results: database.sqlite.prepare(sql).all(...params) };
      } catch (error) {
        // 与真实 D1 一致：失败体是 { success:false, error:"…" }，不是 errors 数组
        return { success: false, error: error.message };
      }
    };
    if (Array.isArray(payload) || (payload.batch && process.env.MOCK_REJECT_BATCH)) {
      return send(400, envelope(null, [{ code: 10000, message: "Invalid input: Expected object, received array" }]));
    }
    if (payload.batch) return send(200, envelope(payload.batch.map(run)));
    // 真实端点即使单条也把 result 包成数组，这里保持一致
    return send(200, envelope([run(payload)]));
  }

  // Vectorize v2：索引列表 / 创建 / 获取
  if (path === "/vectorize/v2/indexes" && req.method === "GET") {
    return send(200, envelope([...indexes].map(([name, index]) => ({ name, config: index.config, created_on: "2026-01-01T00:00:00Z" }))));
  }
  if (path === "/vectorize/v2/indexes" && req.method === "POST") {
    const payload = JSON.parse(body || "{}");
    if (!payload.name || !payload.config?.dimensions || !payload.config?.metric) return send(400, envelope(null, [{ message: "缺少 name 或 config.dimensions/metric" }]));
    indexes.set(payload.name, { config: payload.config, vectors: new Map() });
    return send(200, envelope({ name: payload.name, config: payload.config, created_on: "2026-01-01T00:00:00Z" }));
  }
  const indexMatch = path.match(/^\/vectorize\/v2\/indexes\/([^/]+)(?:\/(upsert|query|delete_by_ids|insert))?$/);
  if (!indexMatch) return send(404, envelope(null, [{ message: `mock 未实现 ${req.method} ${path}` }]));

  const indexName = decodeURIComponent(indexMatch[1]);
  const action = indexMatch[2];
  const index = indexes.get(indexName);
  if (!index && !action) return send(404, envelope(null, [{ message: "Index not found" }]));
  if (!index) return send(404, envelope(null, [{ message: `Index ${indexName} 不存在，请先初始化` }]));

  if (req.method === "GET") return send(200, envelope({ name: indexName, config: index.config }));
  if (req.method === "DELETE") {
    indexes.delete(indexName);
    return send(200, envelope({ name: indexName, deleted: true }));
  }

  if (action === "upsert") {
    const contentType = req.headers["content-type"] || "";
    if (!contentType.includes("application/x-ndjson")) {
      return send(400, envelope(null, [{ message: `upsert 需要 application/x-ndjson，实际 ${contentType}` }]));
    }
    let count = 0;
    for (const line of body.split("\n").filter(Boolean)) {
      const item = JSON.parse(line);
      if (!item.id || !Array.isArray(item.values)) return badRequest("NDJSON 每行必须含 id 与 values");
      if (item.values.length !== index.config.dimensions) {
        return badRequest(`failed to parse upsert vectors: dimension mismatch ${item.values.length} != ${index.config.dimensions}`);
      }
      index.vectors.set(item.id, item);
      count += 1;
    }
    return send(200, envelope({ mutationId: randomUUID(), upsertCount: count }));
  }

  if (action === "query") {
    let payload;
    try {
      payload = JSON.parse(body || "");
    } catch (error) {
      return badRequest(`Failed to parse the request body as JSON: ${error.message}`);
    }
    const { vector, topK } = payload;
    if (!Array.isArray(vector)) return badRequest("query 需要 vector 数组");
    if (vector.length !== index.config.dimensions) {
      return badRequest(`dimension mismatch ${vector.length} != ${index.config.dimensions}`);
    }
    if (vector.some((value) => typeof value !== "number" || !Number.isFinite(value))) {
      return badRequest("vector 含非数字值");
    }
    const scored = [...index.vectors].map(([id, item]) => {
      let dot = 0;
      for (let i = 0; i < vector.length; i += 1) dot += vector[i] * item.values[i];
      return { id, score: dot, metadata: item.metadata ?? {}, namespace: "" };
    });
    scored.sort((a, b) => b.score - a.score);
    return send(200, envelope({ timestamp: Date.now(), partial: false, matches: scored.slice(0, topK || 10) }));
  }

  if (action === "delete_by_ids") {
    const payload = JSON.parse(body || "null");
    if (Array.isArray(payload)) {
      // 复刻真实服务端：裸数组会被按 Vec<Seq> 解析并报错，只接受 {ids: [...]}
      return badRequest(`Failed to deserialize the JSON body into the target type: [0]: invalid type: string ${JSON.stringify(payload[0])}, expected a sequence`);
    }
    const ids = payload?.ids;
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
      return badRequest("delete_by_ids 需要 {ids: string[]}");
    }
    for (const id of ids) index.vectors.delete(id);
    return send(200, envelope({ mutationId: randomUUID(), deleteCount: ids.length }));
  }

  return send(404, envelope(null, [{ message: `mock 不支持 ${req.method} ${path}` }]));
}

const api = createServer((req, res) => {
  handleApi(req, res).catch((error) => {
    console.error(`mock API 未捕获异常：${error.stack || error.message}`);
    res.writeHead(500, { "content-type": "application/json" });
    res.end(envelope(null, [{ message: `mock 内部错误：${error.message}` }]));
  });
});

// ---- 假的第三方 OpenAI 兼容接口 ------------------------------------------------
const env = {
  ASSETS: {
    fetch: async (request) => {
      const path = new URL(request.url).pathname;
      const file = path === "/" ? "index.html" : path.replace(/^\/+/, "");
      try {
        const content = readFileSync(new URL(`../public/${file}`, import.meta.url));
        const type = file.endsWith(".css") ? "text/css" : file.endsWith(".js") ? "text/javascript" : "text/html";
        return new Response(content, { headers: { "content-type": `${type}; charset=utf-8`, "cache-control": "no-store" } });
      } catch {
        return new Response("Not found", { status: 404 });
      }
    },
  },
  CF_API_BASE: `http://127.0.0.1:${API_PORT}/client/v4`,
  CLOUDFLARE_API_TOKEN: API_TOKEN,
  CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID,
  // 假的 AI 绑定：对应 wrangler.jsonc 里的 ai.binding，run(model, { text }) 返回 { data: [[…]], shape: [n, dim] }
  AI: {
    run: async (model, options) => {
      if (!/bge|embed/i.test(String(model))) {
        throw new Error(`7003 Could not process request: model ${model} not found`);
      }
      const input = Array.isArray(options?.text) ? options.text : [options?.text];
      const data = input.map((text) => fakeEmbedding(text));
      return { data, shape: [data.length, DIMENSIONS] };
    },
  },
  DB_NAME: "rag-kb-db",
  INDEX_NAME: "rag-kb-index",
  API_URL: `http://127.0.0.1:${API_PORT}/v1`,
  API_KEY: LLM_KEY,
  API_TIMEOUT_MS: "60000",
  EMBEDDING_MODEL: EMBEDDING_MODEL,
  EMBEDDING_DIMENSIONS: String(DIMENSIONS),
  EMBEDDING_METRIC: "cosine",
  EMBEDDING_PROVIDER: process.env.EMBEDDING_PROVIDER || "",
  EMBEDDING_MAX_CHARS: process.env.EMBEDDING_MAX_CHARS || "400",
  CHAT_MODEL: process.env.CHAT_MODEL || "mock/llama",
  CHAT_MAX_TOKENS: "1500",
  TOP_K: "6",
  CHUNK_MAX_CHARS: "600",
  CHUNK_OVERLAP_CHARS: "120",
  MAX_DOC_CHARS: "200000",
  MAX_CONTEXT_CHARS: "12000",
  ADMIN_TOKEN: process.env.ADMIN_TOKEN || "mock-token",
  // 本机端到端要抓取 127.0.0.1 的示例页，所以只在 mock 里放开内网拦截
  ALLOW_PRIVATE_URLS: "true",
  FETCH_TIMEOUT_MS: "5000",
  FETCH_MAX_BYTES: "800000",
};

api.listen(API_PORT, "127.0.0.1");

const SAMPLE_PAGE = readFileSync(new URL("../fixtures/return-policy.html", import.meta.url));

function serveSample(res, status, headers) {
  res.writeHead(status, headers);
  res.end(SAMPLE_PAGE);
}

createServer(async (req, res) => {
  const path = new URL(req.url, `http://127.0.0.1:${APP_PORT}`).pathname;
  // 供网址抓取端到端使用：一个真实网页 + 一次重定向，都走本机地址
  if (path === "/fixture/page") {
    return serveSample(res, 200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  }
  if (path === "/fixture/redirect") {
    return serveSample(res, 302, { location: `http://127.0.0.1:${APP_PORT}/fixture/page`, "cache-control": "no-store" });
  }
  if (path === "/fixture/plain") {
    return serveSample(res, 200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
  }

  const parts = [];
  for await (const chunk of req) parts.push(chunk);
  const request = new Request(`http://127.0.0.1:${APP_PORT}${req.url}`, {
    method: req.method,
    headers: new Headers(req.headers),
    body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(parts),
  });
  const response = await worker.fetch(request, env, {});
  res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(APP_PORT, "127.0.0.1", () => {
  console.log(`✓ 应用 http://127.0.0.1:${APP_PORT}  ·  假 Cloudflare API http://127.0.0.1:${API_PORT}/client/v4`);
  console.log(`  访问令牌（ADMIN_TOKEN）= ${env.ADMIN_TOKEN}   D1/Vectorize 为内存模拟，重启即清空`);
  console.log(`  假模型接口 ${env.API_URL}  ·  API_KEY=${env.API_KEY}`);
});
