# AGENTS.md — `kinovox-sources` 维护指南

本文档面向负责维护本仓库的 AI Agent 与开发者，说明仓库结构、上游来源、规则移植方式、日常增删改与失效清理流程，以及本地/云端校验规范。

---

## 1. 仓库定位与安全红线

- **仓库性质**：`https://github.com/unifangg/kinovox-sources` 为 **公开仓库（Public）**，按 Kinovox 订阅协议 `kinovox.manifest/v1` 提供可直接跨 Windows / macOS / Linux / Android 运行的影视源清单与脚本。
- **绝对红线**：
  - 严禁在提交历史、代码、Workflow 日志或 `manifest.json` 中写入任何个人 Cookie（如夸克、B站等账号凭据）、Telegram Bot Token / Chat ID 或其他私密配置。
  - GitHub Actions 告警凭据仅通过仓库 Secrets（`TELEGRAM_BOT_TOKEN`、`TELEGRAM_CHAT_ID`、可选 `NOTIFY_WEBHOOK_URL`）注入。
- **目录结构**：
  - `manifest.json`：`kinovox.manifest/v1` 订阅入口文件（定义 `mirrors`、`network`、`adRules` 与 `items`）。
  - `scripts/*.js`：单文件 QuickJS `script_js` 点播插件源码（无外部 npm 运行时依赖）。
  - `sdk/kinovox-sdk.d.ts`：Kinovox `Host` 沙盒 TypeScript 类型定义（`Host.http`、`Host.html`、`Host.crypto`、`Host.codec`、`Host.text`、`Host.cloud`、`Host.raise` 等）。
  - `tools/check_manifest.py`：`manifest.json` 结构与引用校验脚本（支持 `--probe` 探测远端 `cms`/`t4` 源）。
  - `tools/check_health.mjs`：全量点播源真实运行巡检工具（Node VM 模拟 Kinovox 沙盒执行各插件 `home()` 并探测 `cms`/`t4`）。
  - `.github/workflows/source-health.yml`：每日北京时间 `10:00`（`0 2 * * *` UTC）自动巡检工作流。

---

## 2. 上游配置来源清单

本仓库的所有社区规则移植、域名修复与新增源调研优先参考以下上游仓库/配置（与 `README.md` 保持一致）：

| 来源项目 / 仓库 | 完整地址 | 用途说明 |
| :--- | :--- | :--- |
| `wliqi495-create/jaychou123` | `https://raw.githubusercontent.com/wliqi495-create/jaychou123/refs/heads/main/yingshi/test1.json` | 主要 Python Spider、T4 与部分 CMS 源移植来源 |
| `qist/tvbox` | `https://raw.githubusercontent.com/qist/tvbox/master/fty.json` | TVBox 社区配置参考来源 |
| `Bright Harbor` | `https://bright-harbor.pages.dev/v1/tvbox.json` | TVBox 社区配置参考来源 |
| `fangkuia/XPTV` | `https://raw.githubusercontent.com/fangkuia/XPTV/refs/heads/main/VOD/TV.json` | XPTV 点播源配置参考来源 |
| `Yswag/xptv-extensions` | `https://github.com/Yswag/xptv-extensions` | XPTV 扩展脚本规则参考来源（由 `fangkuia/XPTV` 引用） |
| `git8477/wexfnw` | `https://raw.githubusercontent.com/git8477/wexfnw/refs/heads/main/index.js.md5` | CatVodOpen 社区配置与 JS 规则参考来源 |
| `margbug01/MyDouyin` | `https://github.com/margbug01/MyDouyin` | 部分点播插件与接口规则参考来源 |
| `fiihxrt/cat` | `https://github.com/fiihxrt/cat` | CatVod 点播与网盘规则参考来源 |

---

## 3. 移植与重写规范（上游 -> Kinovox）

### 3.1 技术形态对应
- **Python Spider / 网页爬虫 / XPTV 扩展 -> `driver: "script_js"`**
  - 在 `scripts/<name>.js` 中以 IIFE 导出 `globalThis.KinovoxVod = { home, category, detail, search, play }`，仅使用 ES 标准库与 `sdk/kinovox-sdk.d.ts` 声明的 `Host.*` 接口。
  - 原有 Python `requests` + `BeautifulSoup` / `PyQuery`、XPTV `$fetch` + `cheerio` 或 `drpy` 选择器，统一改写为 `Host.http.*` 配合 `Host.html.parse / select / pdfa / pdfh / pd`、`Host.crypto.*`、`Host.codec.*`、`Host.text.*`。
  - 严禁依赖 Node 内置模块（`fs`、`http` 等）或第三方 npm 包；客户端运行环境为 QuickJS 沙盒。
- **网盘聚合站点 -> `Host.cloud`**
  - 夸克 / UC 网盘分享链接解析优先走内置 `Host.cloud`，避免在每个脚本内重复实现网盘签名。
  - 需要个人 Cookie 才能列目录的源（如 `quark-drive-js`），在 `tools/check_health.mjs` 中保持跳过策略，不得把个人凭据写入仓库。
- **标准采集站 / 远程接口 -> `driver: "cms"` / `"t4"` / `"http_api"`**
  - 可直接在 `manifest.json` 声明 `source.url` 与能力；HLS 广告过滤统一复用顶层 `adRules`（或条目级覆盖）。

### 3.2 `manifest.json` 条目规范
- **双镜像脚本地址**：`script_js` 条目的 `source.url` 指向 `https://raw.githubusercontent.com/unifangg/kinovox-sources/main/scripts/<name>.js`，并在 `source.urls` 中提供对应 `https://cdn.jsdelivr.net/gh/unifangg/kinovox-sources@main/scripts/<name>.js`。
- **版本号递增（关键）**：每次修改既有 `scripts/*.js` 后，**必须同步递增** `manifest.json` 中对应条目的 `source.version`（如 `1.0.0` -> `1.0.1`），否则客户端可能继续命中旧脚本缓存。
- **地域与内容标记**：
  - 对依赖大陆/亚洲出口或易被海外云机房封锁（如 Cloudflare 对数据中心 IP 返回 `403`）的站点，在 `meta.geoHint` 中标注 `"CN"`。
  - 涉及成人/敏感内容的源必须标记 `"nsfw": true`，默认保持关闭由客户端设置控制。

---

## 4. 日常维护 SOP（适配上游增、删、改）

### 4.1 适配上游「新增源」
1. 拉取上述上游清单，比对新增站点并确认其目标站非空壳/恶意跳转。
2. **本地网络验证全链路**：依次验证 `home()`（分类与推荐）、`category()`（分页与筛选）、`search()`（关键词搜索）、`detail()`（线路与剧集列表）、`play()`（最终可播放直链与必要 `headers`）。
3. 编写 `scripts/<name>.js`（可于首行保留来源注释，如 `// Ported from ... -> Kinovox script_js`），在 `manifest.json` 注册完整元数据并运行校验脚本。

### 4.2 适配上游「修改与域名/反爬变更」
1. 当某个源出现失效告警或用户反馈无法搜索/播放时，先对照上游清单查看其是否更换了主域名、备用域名或改用 JSON/加密接口。
2. 常见反爬与接口兼容经验：
   - **Cloudflare / 浏览器特征拦截 403**：优先尝试 `User-Agent: "okhttp/4.12.0"` 与移动端/App API 接口（参见 `scripts/imxvod.js`）。
   - **HTML 搜索页触发 JS 质询**：优先改为站点自带的 AJAX / Suggest JSON 搜索接口（例如 `/index.php/ajax/suggest`）。
3. 修复完成后递增 `manifest.json` 中该条目的 `source.version`，并在本地实测跑通。

### 4.3 删除失效站点（**强制本地网络验证**）
> ⚠️ **硬性规定：禁止仅凭 GitHub Actions 云端巡检日志直接删除站点！**
> GitHub Actions 运行在海外 Azure 机房，大量国内/中文站会对海外机房 IP 限流或返回 `HTTP 403`。因此 `.github/workflows/source-health.yml` 传入了 `--classify-geo` 参数，并通过阿里 DoH（`https://dns.alidns.com/resolve`）将此类情况归类为 `geo_blocked`（仅提醒二次确认，不计入 `broken`）。

执行删除前必须按以下步骤完成**本地国内网络人工/脚本复核**：
1. **在本地真实网络下运行巡检**（不带 `--classify-geo`，并确保 `cheerio` 可被解析，见第 5 节命令），确认目标源确实报错（如 `NXDOMAIN`、持续 `404`/`5xx`、站点关停、或返回 `200` 但解析结果为 0 且站点源码已改版失效）。
2. **排查替代域名**：检查第 2 节各上游最新配置，确认上游是否也已下线或更换可用新域名（若上游有可用新域名，优先修复而非删除）。
3. **执行清理**：
   - 从 `manifest.json` 的 `items` 数组中移除该条目；
   - 删除对应的孤立脚本文件 `scripts/<name>.js`（确认仓库内无其他引用）；
   - 运行完整本地校验确认无残留坏引用。

---

## 5. 校验命令与云端巡检机制

### 本地校验命令
```bash
# 1. 校验 manifest.json 格式、字段、脚本引用与版本完整性
python3 tools/check_manifest.py

# 2. 额外探测声明式 cms / t4 源连通性
python3 tools/check_manifest.py --probe

# 3. JavaScript 语法检查（修改了工具脚本或某插件时）
node --check tools/check_health.mjs
node --check scripts/<name>.js

# 4. 本地真实网络全量运行时探测（需临时安装 cheerio@1.0.0 以启用 Host.html.*）
npm install --no-save --prefix /tmp/probe-deps cheerio@1.0.0
NODE_PATH=/tmp/probe-deps/node_modules NODE_TLS_REJECT_UNAUTHORIZED=0 \
  node tools/check_health.mjs --timeout-ms 12000
```
*(Windows PowerShell 下将 `NODE_PATH` / `NODE_TLS_REJECT_UNAUTHORIZED` 改为 `$env:...` 即可；验证结束后不要把 `node_modules` 或临时报告提交进仓库。)*

### 云端定时巡检（`source-health.yml`）
- 每天北京时间 `10:00` 自动运行 `node tools/check_health.mjs --classify-geo` 并生成 Markdown/JSON 产物。
- 仅当存在真实 `broken > 0`（如非 403 的 `404`/`5xx`、`NXDOMAIN`、返回 `200` 但空列表、脚本运行时报错）时，工作流才会更新/开启带 `source-health` 标签的追踪 Issue 并向 Telegram Bot 发送告警；`geo_blocked` 源仅记录于报告产物供本地二次确认。

---

## 6. 提交与推送规范

- 每次变更前务必通过 `python3 tools/check_manifest.py` 与本地实测（增删改源需在本地网络验证）。
- 使用清晰的 Conventional Commits 信息，例如：
  - `feat(sources): ...`（新增源）
  - `fix(<id>): ...`（修复域名、UA、解析规则）
  - `chore(sources): remove dead <id>`（经本地网络确认失效后删除）
  - `docs: ...` / `ci(...): ...`
- 推送至 `origin main`（即 `unifangg/kinovox-sources`）；若本机存在多 GitHub 账号，请在操作前后保持默认 `gh auth` 账号不被残留篡改。
