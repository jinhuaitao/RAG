<div align="center">

# Cloudflare RAG 知识库问答

**连上 GitHub 就能部署的检索增强问答：上传资料 → 向量化入库 → 带引用的回答**

[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
![Vectorize](https://img.shields.io/badge/Vectorize-向量索引-4F5EE8)
![D1](https://img.shields.io/badge/D1-SQLite-7C4DFF)
![Zero Build](https://img.shields.io/badge/前端-零构建-0F8A5F)
![OpenAI Compatible](https://img.shields.io/badge/模型-OpenAI%20兼容-111827)

</div>

---

## ✨ 特性

- **四步上线**：浏览器里推仓库、连 Git、填变量、点初始化，不用装 wrangler、不用配 Actions
- **零构建**：Workers 跑逻辑，Workers Assets 直出前端单页（原生 HTML/CSS/JS）
- **自建资源**：Worker 调 Cloudflare REST API 创建 D1、建表、建 Vectorize 索引，不用手填资源 ID
- **模型自由**：OpenAI / DeepSeek / 硅基流动 / 通义千问 / 聚合站 / Ollama 等 OpenAI 兼容接口
- **嵌入兜底**：第三方没有向量模型时，自动改走 Cloudflare 自带 Workers AI
- **答得有据**：向量 + 关键词双路召回、本地重排，回答里的 `[1]` 点开就是原文
- **入库清洗**：自动去网页/PDF 排版噪声、合并断行、注入章节路径
- **网址入库**：Worker 代抓单页，带 SSRF 拦截、重定向逐跳复验与大小上限
- **默认安全**：除状态查询外全部接口强制访问令牌，前端全程纯文本渲染

## 🧭 架构

```text
浏览器 ──▶ Worker (src/index.js)
             ├─▶ API_URL + API_KEY    第三方接口（embeddings / chat）
             ├─▶ env.AI               Workers AI 向量模型（绑定随部署自动带上）
             ├─▶ env.ASSETS           前端单页（public/）
             └─▶ Cloudflare REST API  D1 + Vectorize
```

> Vectorize 索引在控制台没有创建入口，而 Git 集成首次部署又不接受占位资源 ID。把建资源交给 Worker 自己，才做到「控制台点几下就上线」。代价是 Worker 持有一个能建/删资源的 Token，所以访问令牌是**强制**的。

---

## 🚀 四步部署

准备：一个 GitHub 仓库、一个 Cloudflare 账号（免费计划即可）。

### 1 · 把代码推到 GitHub

```bash
cd rag-kb-cloudflare
git init -b main
git add . && git commit -m "feat: Cloudflare RAG 知识库问答"
gh repo create rag-kb-cloudflare --private --source=. --push
```

没有 `gh` 就在 GitHub 网页新建空仓库，再 `git remote add origin … && git push -u origin main`。

### 2 · 控制台连 GitHub 部署 Worker

**Workers & Pages → Create → Workers → Get started → Connect to Git**：

| 设置项 | 填什么 |
| --- | --- |
| Worker name | `rag-kb`（与 `wrangler.jsonc` 的 `name` 一致） |
| 仓库 / 分支 | 上一步的仓库，分支 `main` |
| Build command | 留空（零构建） |
| Entry point | 留空，配置里已声明 `src/index.js` |

点 **Deploy**，约 1 分钟后得到 `https://rag-kb.<你的账号子域>.workers.dev`。

### 3 · 配 Token、Secret 与模型接口

先造 Token：**My Profile → API Tokens → Create Token → Edit Cloudflare Workers** 模板，Account 选你的账号，确认包含 `Account · Workers Scripts: Edit`（Git 部署）、`Account · Workers D1: Edit`（建库建表读写）、`Account · Workers Vector Store: Edit`（建索引与检索）。

再到 **Workers & Pages → rag-kb → Settings → Variables and Secrets** 添加：

| 名称 | 类型 | 值 |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | **Secret** | 上面造的 Token |
| `CLOUDFLARE_ACCOUNT_ID` | **Secret** | 控制台右侧栏 Account ID |
| `ADMIN_TOKEN` | **Secret** | 自定随机长串：`openssl rand -hex 24` |
| `API_URL` | Text | 第三方接口根地址，填到 `/v1`，如 `https://api.deepseek.com/v1` |
| `API_KEY` | **Secret** | 第三方平台密钥 |

> [!IMPORTANT]
> **三个最容易踩的坑**
> 1. `API_URL` 只填根地址，别带 `/chat/completions`（粘了也会自动截掉）；
> 2. 模型 ID 用平台上登记的**完整名字**，聚合站常带渠道后缀（如 `DeepSeek-V4-Flash(AMD)`），少了会报「没有可用渠道支持模型 X」。拿不准就 `curl <API_URL>/models -H 'authorization: Bearer <API_KEY>'` 看一眼；
> 3. 平台得提供**向量模型**才能入库；只有对话模型的平台请让嵌入走 Workers AI（见下节）。

改完去 **Deployments → 最新一次 → Retry deployment** 生效。控制台提示变量由 Git 集成管理时，改在 **Settings → Build settings → Variables and secrets** 里添加。

### 4 · 点「初始化资源」

打开 Worker 地址 → 右上角齿轮 → 填 `ADMIN_TOKEN` → **保存**（只存浏览器 localStorage）→ 点 **初始化资源**。

Worker 会建好 D1 库 `rag-kb-db`、`documents` / `chunks` 两张表、Vectorize 索引 `rag-kb-index`（维度按嵌入模型自动算）。动作**幂等**，重复点只跳过已存在的资源。

已有同名但维度不符的索引时，页面提示「还差一步：重建向量索引」，点它即可——Worker 先探新模型维度，再删旧建新，并用库里保存的正文重新嵌入，**文档不用重传**。

---

## 🎯 第一次使用

1. **知识库管理** → 粘贴正文、上传文件（`.txt / .md / .csv / .json / .html`，支持拖拽与多选）或填网址 → **入库**。入库前自动清洗，切成约 600 字符、120 字符重叠的片段，同时写入 D1 与 Vectorize。
2. **问答** → 输入问题（⌘/Ctrl + Enter 提交）。`[1]` 是引用角标，点开定位来源卡，可看相似度分数与原文摘录。
3. 资料写错或过时 → 文档列表点**删除**，向量与切片一起清掉。

页面还支持：浅色 / 深色主题、示例与历史提问、回答 Markdown 渲染、来源检索词高亮、入库清洗统计、文档筛选与排序。之后每次 `git push` 只更新代码，D1 与 Vectorize 里的数据不会丢。

---

## 🧩 嵌入走哪儿

嵌入（文字 → 向量）和生成（回答问题）可以同平台，也可以分开：

| 场景 | 怎么配 |
| --- | --- |
| 平台既有对话也有向量模型 | 不用配，都走 `API_URL` / `API_KEY` |
| 平台只有对话模型（如 DeepSeek） | 不用另配：`EMBEDDING_MODEL` 填 `BAAI/bge-m3` 这类 Workers AI 模型，嵌入直接走 Workers AI |
| 嵌入固定走另一个平台 | 配 `EMBEDDING_API_URL` + `EMBEDDING_API_KEY`，`EMBEDDING_MODEL` 填它的向量模型（`EMBEDDING_DIMENSIONS` 已知模型不用填） |

**判定顺序**：`EMBEDDING_PROVIDER` 明确指定 → 模型 ID 含 `@cf/` → 配了 `EMBEDDING_API_URL`（以它为准）→ `BAAI/bge-m3` 等 Workers AI 模型 → 否则走 `API_URL` 平台。

**Workers AI**：

- 走 Worker 上的 **AI 绑定**（`wrangler.jsonc` 已声明 `"ai": { "binding": "AI" }`），每次部署自动带上，不用在控制台手动加；
- 不需要额外密钥，也不用给 API Token 加权限；
- `BAAI/bge-m3` 会自动补成 `@cf/baai/bge-m3`；第三方平台没有该向量模型时自动回退到 Workers AI；
- bge-m3 最长 512 token，超长片段自动切块嵌入后取平均；
- 设置里的「服务状态」会显示「嵌入 BAAI/bge-m3 · 1024 维 · Workers AI」。

> 只有**生成**必须走第三方平台，Worker 里没有对话模型；嵌入走 Workers AI 就够了。

---

## ⚙️ 配置项

**环境变量以控制台为唯一来源。** 默认值在 `src/lib/config.js`，控制台设了同名变量以控制台为准；`wrangler.jsonc` 不声明 `vars` 且开启 `keep_vars`，重新部署不会覆盖已有变量与 Secret。除下表外还需要三个 Secret：`CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`、`ADMIN_TOKEN`。

### 模型与接口

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `API_URL` | `https://api.openai.com/v1` | 第三方接口根地址；缺版本段自动补 `/v1`，粘完整端点自动截断 |
| `API_KEY` | 无（Secret） | 平台密钥；未配时问答与入库返回 503 并给指引 |
| `API_KEY_HEADER` / `API_KEY_PREFIX` | `authorization` / `Bearer ` | 密钥请求头与前缀；少数平台要 `x-api-key` 或裸 Key |
| `API_TIMEOUT_MS` | `60000` | 第三方接口超时（5–300 秒） |
| `CHAT_MODEL` | `gpt-4o-mini` | 生成模型 ID（`deepseek-chat`、`qwen-plus` 等） |
| `CHAT_MAX_TOKENS` | `1500` | 生成上限（1–4096）；推理模型的思考也占额度 |
| `EMBEDDING_MODEL` | `text-embedding-3-small` | 嵌入模型 ID，填平台实际名称 |
| `EMBEDDING_DIMENSIONS` | `1536` | 仅未知模型（平台自研）需要手填，已知模型自动算 |
| `EMBEDDING_API_URL` / `EMBEDDING_API_KEY` | 空 | 嵌入单独走另一平台时的根地址与密钥；密钥留空沿用 `API_KEY` |
| `EMBEDDING_PROVIDER` | 空 | `workers-ai` 或 `third-party`；留空按模型名判断 |
| `EMBEDDING_MAX_CHARS` / `EMBEDDING_METRIC` | `400` / `cosine` | 单次嵌入字符上限 / 距离度量 |

### 切片、检索、抓取与资源

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `TOP_K` | `6` | 默认召回片段数，请求可用 `topK` 覆盖（1–20） |
| `CHUNK_MAX_CHARS` / `CHUNK_OVERLAP_CHARS` | `600` / `120` | 切片目标长度 / 相邻重叠，防止句子在边界被切断 |
| `MAX_DOC_CHARS` / `MAX_CONTEXT_CHARS` | `200000` / `12000` | 单篇文档上限（超出 413）/ 拼进提示词的资料总长度上限 |
| `FETCH_TIMEOUT_MS` / `FETCH_MAX_BYTES` | `8000` / `800000` | 网址抓取单跳超时（2–30 秒）/ 正文大小上限 |
| `ALLOW_PRIVATE_URLS` | `false` | 设为 `true` 才允许抓本机/内网地址，仅供调试；元数据地址不受影响 |
| `DB_NAME` / `INDEX_NAME` | `rag-kb-db` / `rag-kb-index` | D1 数据库名 / Vectorize 索引名 |
| `CF_API_BASE` / `ACCOUNT_ID` | 见默认 | 内部用，一般不用改；`ACCOUNT_ID` 备用，优先读 Secret |

想永久改默认值就改 `src/lib/config.js` 的 `DEFAULTS`；只调这个 Worker 在控制台加同名变量即可。

---

## 🔄 换模型 / 换维度

- **只换生成模型**（`CHAT_MODEL`）：不影响已有向量，改完部署即可。
- **换嵌入模型**：维度会变，旧向量不可迁移；但正文都在 D1 里，**不用删文档重传**。改 `EMBEDDING_MODEL` 并重新部署，再点**初始化资源**：维度一致则跳过；不符则出现「重建向量索引」，Worker 先探新模型维度（不符会在删索引前拦住），再删旧建新并重新嵌入，片段多会自动分批续跑。换平台通常还要一起改 `API_URL`、`API_KEY`。

常用嵌入模型维度：`text-embedding-3-small` = 1536、`text-embedding-3-large` = 3072、`BAAI/bge-m3` = 1024、`BAAI/bge-large-zh-v1.5` = 1024、`Qwen3-Embedding-8B` = 4096。已知模型自动认，不用手改 `EMBEDDING_DIMENSIONS`；填错会在入库时报「向量维度不匹配」，改对后重建即可。

---

## 🔍 工作原理

### 入库前清洗（`src/lib/clean.js`）

纯规则处理，不调模型、不改写事实、不消耗额度：**去噪声行**（面包屑、返回顶部、分享收藏、版权、页码、目录点线、表格分隔行）、**去页眉页脚**（同一短行出现 ≥3 次）、**合并断行**（含英文 `exam-\nple`）、**展开行内标记**（链接/图片/标签/实体）、**注入章节路径**（识别 Markdown 标题、`第X条`、`一、`、`2.1`，写进片段开头如 `【一、发票开具】`）。

删除策略刻意保守：只有整行都是噪声词、或短行（≤40 字且不以句号结尾）命中强特征时才删。清洗后的文本就是库里保存的文本。

### 提问如何召回（`/api/ask`）

全程不调模型，双路召回 + 本地重排：

1. **向量召回**：问题嵌入后查 Vectorize，取候选池（`topK × 4`，上限 24）；
2. **关键词召回**：抽检索词，用 `LIKE` 打分 SQL 扫 `chunks.content`，补上向量漏掉的片段（全走绑定参数）；
3. **重排**：`综合分 = 0.42 × 语义分 + 0.58 × 关键词覆盖率`，词法权重更高；
4. **门槛**：关键词覆盖 < 12% 且语义分 < 0.45 的片段直接丢弃；
5. **去重**：相邻切片的重叠尾巴同时入选时抹掉重复部分；
6. **按文档组织引用**：同篇文档的多个片段并成一个引用块，编号对应**文档**而非片段；
7. **答不出来就明说**：无片段过门槛时不调模型，直接说明资料不足并给出改问法建议；提示词禁止写出资料里没出现过的数字、日期、金额、名称与条款号。

> 边界：关键词那一路是 `chunks` 全表扫描，片段上万后每次提问多花几十到几百毫秒，长期扩库建议换 D1 FTS5 或给 Vectorize 加 metadata 过滤；取词是纯规则，没有分词器。

### 上游接口自动适配

Worker 按报错自动换请求形状重试并记住成功过的形状：`max_tokens` / `max_completion_tokens` / `temperature` 不认 → 依次试 `max_completion_tokens` → 去掉生成参数；`role must be` / `last message must be user` → system 并进 user 只发一条 → 内容分片 `[{type:"text"}]`；其他报错直接抛出。聚合站把上游 4xx 包成 5xx 时，会从文本里挖出真实状态码。

---

## 🌐 用网址入库

在「添加知识」里填网址 → **抓取并入库**。抓取在 Worker 内完成（浏览器直接 fetch 会被 CORS 拦），只抓填写的这一个页面，不做整站爬取。流程：抓取 → `<article>`/`<main>`/`<body>` 取正文 → 去标签与实体还原 → 清洗切片 → 写库；文档名默认取 `og:title` → `<title>` → 域名。

- **超时与大小**：单跳最多 `FETCH_TIMEOUT_MS`（默认 8 秒）；先看 `Content-Length` 再边读边累计，超 `FETCH_MAX_BYTES`（默认 800 KB）立即中断返回 413；
- **内网拦截**：非 http/https、带账号密码、`localhost`/`*.local`/`*.internal`，以及 `127/8`、`10/8`、`172.16/12`、`192.168/16`、`100.64/10`、`169.254/16`、`0/8`、组播段与 IPv6 私网/链路本地一律 400；十进制、十六进制、短写 IPv4 先归一化再判断；
- **元数据地址永不放行**（`169.254.0.0/16`，含 `169.254.169.254`），不受任何开关影响；
- **重定向逐跳复验**：最多 3 跳，每跳 `Location` 重新校验，防「公网 302 到内网」；
- **只收文本**：PDF / Word / 图片 / `octet-stream` 一律 415；非 2xx 翻成中文提示。

已知限制：靠 JavaScript 渲染的页面（SPA、滚动加载）抓不到，返回 422 并提示改用「粘贴正文」；需要登录的站点抓不到；Workers 无法在抓取前做 DNS 解析，理论上存在 DNS rebinding 与 `1.2.3.4.nip.io` 类风险——知识库若开放给他人，建议给 Worker 加上 Access。

---

## ❓ 常见问题

<details>
<summary><b>配置与初始化：凭据缺失 / <code>llm_ready</code> 为 false / 忘了 <code>ADMIN_TOKEN</code> / 变量被覆盖</b></summary>

- **「缺少 Cloudflare API 凭据」**：确认 `CLOUDFLARE_API_TOKEN` 与 `CLOUDFLARE_ACCOUNT_ID` 拼写正确、类型是 **Secret** 而非 Text，然后 Retry deployment。
- **「还差一步：配置模型接口」**：加 `API_URL`（Text）和 `API_KEY`（**Secret**），保存后 Retry deployment，再点「重新检查」。
- **忘了 `ADMIN_TOKEN`**：它只以 Secret 存在 Worker 侧，无法查看；控制台删掉重设，再用齿轮填新值，数据不受影响。
- **变量会被重新部署冲掉吗**：不会。`wrangler.jsonc` 不声明 `vars` 且 `keep_vars: true`，部署只上传代码、不删 Secret；只有控制台主动改，或 GitHub 仓库配了 `API_KEY`（工作流会覆盖同名 Secret）才会变。
</details>

<details>
<summary><b>嵌入与维度：维度不匹配 / 没有嵌入模型 / 平台无向量模型 / Workers AI 报错</b></summary>

- **「向量维度不匹配」**：已知模型维度 Worker 自己算（`bge-m3` = 1024、`text-embedding-3-small` = 1536），对不上说明索引是旧的，点**初始化资源**按新模型重建；自研模型手填 `EMBEDDING_DIMENSIONS` 再重建。
- **「第三方平台没有这个嵌入模型」**：`EMBEDDING_MODEL` 填成了聊天模型，或平台没有该向量模型；报错会列出 `/models` 里可用的嵌入模型。`EMBEDDING_MODEL` 与 `CHAT_MODEL` 必须是两个不同的模型。
- **「清单里一个向量模型都没有」**：平台只有对话模型。若 `EMBEDDING_MODEL` 是 Workers AI 也有的模型（bge 系列等）会自动改走 Workers AI，可忽略；想固定别的平台就配 `EMBEDDING_API_URL` + `EMBEDDING_API_KEY`。
- **「Workers AI 上没有 X 这个模型」**：向量模型一般只认 `@cf/` 开头的名字，按报错列出的常用模型改 `EMBEDDING_MODEL`，维度不用动。
- **「没有绑定 Workers AI（AI）」**：`wrangler.jsonc` 少了 `"ai": { "binding": "AI" }` 或部署没用仓库配置，补上后 Retry deployment。
</details>

<details>
<summary><b>模型渠道与问答报错：没有可用渠道 / 401 / 404 / 429 / 400 / 思考被截断</b></summary>

- **「没有可用渠道支持模型 X」**：模型 ID 少了渠道后缀（如 `DeepSeek-V4-Flash(AMD)`），报错会列出 `/models` 完整清单，照抄一个。若报的是嵌入模型（503），说明平台没有该**向量**模型，地址没错、模型错了。
- **401 鉴权失败**：Key 不对、过期或没余额；检查有没有多复制引号空格，确认 Key 有权调用所配模型。
- **404 地址或模型不存在**：`API_URL` 少了版本段（应为 `https://xxx/v1` 根地址），或模型 ID 在该平台不存在。可本地验证：`curl -s https://你的接口/v1/embeddings -H 'authorization: Bearer 你的KEY' -H 'content-type: application/json' -d '{"model":"你的嵌入模型","input":"测试"}'`。
- **429 限流或额度不足**：等一会儿重试或充值；嵌入与生成分别计费，批量入库时嵌入更容易先撞限额。
- **400 请求被拒 / `Role must be in [...]`**：生成参数平台不认，Worker 已逐级降级（`temperature + max_tokens` → `max_completion_tokens` → 只发 `{model, messages}`）。若最简请求仍被拒，确认 `API_URL` 指向 OpenAI 兼容接口根地址而非网页；「所有渠道均失败」说明聚合站逐渠道转发均失败。
- **「思考过程没写完就被截断，正文为空」**：推理模型（DeepSeek-R1 之类）先思考再给正文，思考也占 `CHAT_MAX_TOKENS`；调到 2500–3000，换非推理模型时设回 900。正常情况 Worker 会剥掉思考块只留正文。
</details>

<details>
<summary><b>回答不准 / 漏信息 / 答非所问</b></summary>

先看来源卡上的**关键词命中**：命中率低、来源却是无关文档 → 提问用词与文档说法不一致，改用文档原词（专有名词、条款号、数字写全）；来源里没有目标文档 → 确认资料已入库且清洗后有正文，必要时把「召回片段」调到 10；返回「知识库中没有足够相关的资料」→ 刻意设计，无片段过门槛时不调模型，按提示换问法；来源对但漏细节 → 长文档按主题拆篇，或调大 `CHUNK_MAX_CHARS`。
</details>

<details>
<summary><b>抓不到正文 / 422；能上传 PDF / Word 吗？</b></summary>

只有服务端返回的 HTML 抓得到；SPA 与需登录页面抓不到，返回 422，请改用「粘贴正文」。PDF / Word 等二进制接口返回 415：Worker 内没有可靠解析器，请先导出为 `.md` / `.txt`（如 `pandoc in.docx -t gfm -o out.md`）。
</details>

<details>
<summary><b>子请求超限、D1 批量报错与额度</b></summary>

- **「Too many subrequests」**：Workers 每次请求子请求有硬额度（免费 50 / 付费 1000）。一次入库 ≈ `1（抓页）+ 片段数÷16（嵌入）+ 片段数÷50（写向量）+ 若干（写 D1）`。D1 写入已合批；仍超限就升级 Workers Paid、拆成几次入库，或调大 `CHUNK_MAX_CHARS`。
- **D1 报 `Invalid input: Expected object, received array`**：公开 REST 端点只认 `{sql, params}` 或 `{batch: [...]}`，顶层必须是对象。项目已按 `{batch: […]}` 合批；若响应出现 `d1Sequential`，说明端点仍拒批量体，Worker 自动退回逐条执行，功能不受影响。
- **额度**：Workers 免费版每天 10 万次请求；Vectorize 免费版可建索引并存有限向量。模型费用走第三方平台：嵌入按 token（一次入库 ≈ 片段数 × 数百 token），生成按 token（每次提问约 6–8k 输入 + ≤1.5k 输出）。
</details>

---

## 🛠 本地开发

前置：Node ≥ 22。

```bash
npm install
npm run preview      # → http://127.0.0.1:8790 ，访问令牌 mock-token
```

`preview` 是**离线端到端模拟**：内存版 D1 + 向量库 + 假 OpenAI 兼容接口 + 假 Cloudflare REST API（同进程，端口 8791）。「初始化 → 入库 → 问答 → 删除」整条真实代码路径都能在零登录、零额度下跑通；数据重启即清空，自带示例页 `http://127.0.0.1:8790/fixture/redirect`。

想调真实资源：`cp .dev.vars.example .dev.vars` 填 Secret → `npx wrangler login` → `npm run dev`（连真实 D1 / Vectorize）。其他脚本：`npm test`（单元与逻辑测试）、`npm run check`（语法检查）、`npm run schema:dump`（导出 `schema.sql`）、`npm run deploy`（只部署代码）。

---

## 🔌 HTTP API

```bash
BASE=https://rag-kb.<子域>.workers.dev
AUTH='authorization: Bearer <ADMIN_TOKEN>'

curl -s $BASE/api/status                                         # 状态（唯一免鉴权）
curl -s -X POST $BASE/api/admin/setup -H "$AUTH"                 # 初始化资源（幂等）
curl -s -X POST $BASE/api/admin/reembed -H "$AUTH" \
  -H 'content-type: application/json' -d '{"offset":150}'        # 重建索引续跑（分批）

curl -s -X POST $BASE/api/documents -H "$AUTH" -H 'content-type: application/json' \
  -d '{"title":"退货政策","text":"退货申请需在签收后七天内提交……"}'   # 粘贴入库
curl -s -X POST $BASE/api/documents -H "$AUTH" -H 'content-type: application/json' \
  -d '{"url":"https://example.com/help/return-policy"}'          # 网址入库
curl -s -X POST $BASE/api/documents -H "$AUTH" -F 'file=@手册.md' # 文件入库

curl -s $BASE/api/documents -H "$AUTH"                           # 列表
curl -s -X DELETE $BASE/api/documents/<docId> -H "$AUTH"         # 删除

curl -s -X POST $BASE/api/ask -H "$AUTH" -H 'content-type: application/json' \
  -d '{"question":"退货申请要在几天内提交？","topK":4}'            # 问答
```

除 `/api/status` 外全部要求令牌；出错返回 `{"error":"中文说明","details":{"hint":"下一步该做什么"}}`。上游失败也会翻成中文提示（401/403 鉴权失败、404 地址或模型不存在、429 限流或额度不足）。

---

## 🔐 安全说明

- **访问令牌强制**：除 `/api/status` 外所有接口要求 `Authorization: Bearer <ADMIN_TOKEN>`；未设置该 Secret 直接 403；比较走 `crypto.timingSafeEqual`。
- **Token 最小化**：只授予上表三项权限，不要塞 Global Key 或 Zone 权限。
- **不会被注入**：文档正文、回答与来源一律用 `textContent` 渲染，不执行 HTML；SQL 全走占位符参数。
- **有上限**：请求体、单篇文档长度、召回片段数都有边界，PDF 等二进制直接拒收。
- **抓取不越界**：只走 http/https、最多 3 跳且逐跳复验，内网/回环/链路本地/组播一律拒绝，元数据段不受开关影响；出站请求只带公开 UA 与 Accept 头，**不携带 `ADMIN_TOKEN` 或 Cloudflare API Token**。
- 建议给 Worker 域名开启访问控制（Zero Trust / Access），或至少保持 `ADMIN_TOKEN` 足够长。

---

## 📁 项目结构

```text
wrangler.jsonc           只声明 Assets / AI 绑定与 keep_vars，不声明 d1 / vectorize 绑定
schema.sql               由 src/lib/schema.js 导出的建表 SQL（仅参考，运行时不读）
src/index.js             路由、鉴权、参数校验，唯一 HTTP 入口
src/lib/config.js        环境变量默认值与合并规则（控制台值优先）
src/lib/cfapi.js         Cloudflare REST API：D1 建库/查询、Vectorize 建索引/写入/检索/删除
src/lib/setup.js         「初始化资源」幂等逻辑与 provisioning 状态探测
src/lib/store.js         通过 REST 读写 D1（切片原文按向量 id 回查）
src/lib/llm.js           第三方 OpenAI 兼容接口：地址归一化、嵌入/生成、中文错误提示
src/lib/models.js        已知向量模型维度表与 Workers AI 模型清单
src/lib/workersai.js     Workers AI 向量模型：走 AI 绑定，长文本切块取平均
src/lib/rag.js           嵌入、批量 upsert、向量检索、维度校验
src/lib/rank.js          检索词抽取、关键词召回 SQL、两路分数重排、重叠去重
src/lib/chunk.js         中英混合切片（段落 → 句子 → 重叠打包）与标题层级识别
src/lib/clean.js         入库前规则清洗：去噪声行、合并硬断行、展开行内标记
src/lib/grab.js          网址入库：SSRF 拦截、超时与大小上限、HTML 抽正文
src/lib/answer.js        中文系统提示词、上下文拼装、生成调用
src/lib/http.js          JSON 响应、错误包装、请求体解析、令牌校验
src/lib/schema.js        建表 SQL 唯一来源
public/                  问答与知识库管理页面（原生 HTML/CSS/JS，无构建）
fixtures/                示例网页，供本地抓取与测试使用
scripts/dev-mock.mjs     离线端到端模拟（假 Cloudflare REST API + 假模型接口）
scripts/dump-schema.mjs  从 src/lib/schema.js 导出 schema.sql
scripts/test.mjs         切片、清洗、抓取、重排与模型接口层回归测试
scripts/test-e2e.mjs     端到端回归：初始化 → 入库 → 检索 → 问答 → 索引重建
scripts/check.sh         语法检查
.github/workflows/       附录「GitHub Actions 自动部署」路径
```

---

## 📎 附录

### 命令行部署

等价于第 2–3 步（第 4 步仍在浏览器点按钮或用 curl）：

```bash
export CLOUDFLARE_API_TOKEN=<Token>
export CLOUDFLARE_ACCOUNT_ID=<Account ID>
npm install
npx wrangler deploy
npx wrangler secret put ADMIN_TOKEN    # 交互输入，只写这一个
npx wrangler secret put API_KEY
```

`secret put` 每次只覆盖同名项；`API_URL` 是普通变量，在控制台加即可。资源不用建：Worker 首次「初始化资源」时通过 REST API 自建 D1 与 Vectorize。

### GitHub Actions 自动部署

仓库自带 `.github/workflows/deploy.yml`：push 到 `main` 时跑语法检查与离线测试，然后 `wrangler deploy`（只部署代码，不建资源）。需要三个仓库 Secret：`CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_API_TOKEN`（权限见第 3 步）、`API_KEY`（可留空）。

`ADMIN_TOKEN` 与 `API_URL` 不在列表里：前者在控制台手动设一次，后者是普通变量也在控制台设。`API_KEY` 留空时工作流跳过写入，保留控制台里手工设的值；填了则以仓库为准。

> 控制台连 Git 与 GitHub Actions 二选一即可，同时启用会互相覆盖同一个 Worker。
