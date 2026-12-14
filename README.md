# kinovox-sources

Kinovox 官方订阅协议（`kinovox.manifest/v1`）的点播源示例与社区兼容迁移仓库，提供可跨 Windows / macOS / Linux / Android 运行的原生 `script_js`、`t4`、`cms` 与 `playlist`（IPTV）订阅清单。

## 在 Kinovox 中导入

在 Kinovox 中打开 **订阅管理 → 添加订阅**，填入订阅地址：

```text
https://raw.githubusercontent.com/unifangg/kinovox-sources/main/manifest.json
```

GitHub raw 打不开时用这个加速地址：

```text
https://gh-proxy.org/https://raw.githubusercontent.com/unifangg/kinovox-sources/main/manifest.json
```

> 本地调试时，也可直接在 Kinovox 中导入本仓库的 [manifest.json](./manifest.json)。

## 源来源与移植说明

本仓库不单独罗列具体影视站点清单，所有内置源均移植或整理自以下开源社区配置与规则生态，并统一重写为 Kinovox 协议与沙盒接口：

### 上游配置参考来源

| 来源仓库 / 项目 | 完整链接 | 说明 |
| :--- | :--- | :--- |
| [wliqi495-create/jaychou123](https://github.com/wliqi495-create/jaychou123) | `https://raw.githubusercontent.com/wliqi495-create/jaychou123/refs/heads/main/yingshi/test1.json` | 主要 Python Spider、T4 与部分 CMS 源移植来源 |
| [qist/tvbox](https://github.com/qist/tvbox) | `https://raw.githubusercontent.com/qist/tvbox/master/fty.json` | TVBox 社区配置参考来源 |
| [Bright Harbor](https://bright-harbor.pages.dev/) | `https://bright-harbor.pages.dev/v1/tvbox.json` | TVBox 社区配置参考来源 |
| [fangkuia/XPTV](https://github.com/fangkuia/XPTV) | `https://raw.githubusercontent.com/fangkuia/XPTV/refs/heads/main/VOD/TV.json` | XPTV 点播源配置参考来源 |
| [Yswag/xptv-extensions](https://github.com/Yswag/xptv-extensions) | `https://github.com/Yswag/xptv-extensions` | XPTV 扩展脚本规则参考来源（由 `fangkuia/XPTV` 配置引用） |
| [git8477/wexfnw](https://github.com/git8477/wexfnw) | `https://raw.githubusercontent.com/git8477/wexfnw/refs/heads/main/index.js.md5` | CatVodOpen 社区配置与 JS 规则参考来源 |
| [margbug01/MyDouyin](https://github.com/margbug01/MyDouyin) | `https://github.com/margbug01/MyDouyin` | 部分点播插件与接口规则参考来源 |
| [fiihxrt/cat](https://github.com/fiihxrt/cat) | `https://github.com/fiihxrt/cat` | CatVod 点播与网盘规则参考来源 |
| [DataShare-duo/IPTV-Source](https://github.com/DataShare-duo/IPTV-Source) | `https://raw.githubusercontent.com/DataShare-duo/IPTV-Source/main/movie_live.m3u` | IPTV 直播 M3U 播放列表来源（`movie_live.m3u`） |

- **移植与重写方式**：
  - 将原本依赖 Python 运行时、本地 HTTP 代理与 `BeautifulSoup` / `PyQuery` 的爬虫规则，重写为无外部依赖的单文件 QuickJS `script_js` 插件（通过 `Host.http`、`Host.html`、`Host.crypto`、`Host.codec` 与 `Host.text` 原生桥接运行）。
  - 保留原有 `drpy` 选择器链路（`Host.html.pdfa` / `pdfh` / `pd`）与标准 `cms` / `t4` 声明式配置，配合 `adRules` 完成 HLS 广告切片净化。

> 如果想学习如何从零编写 Kinovox 点播源、直播扩展或将这些社区规则迁移到 Kinovox，请访问 [Kinovox 官方文档](https://kinovox.github.io/docs/)。

## 目录结构

- [manifest.json](./manifest.json)：`kinovox.manifest/v1` 订阅入口文件
- [scripts/](./scripts/)：原生 QuickJS 点播与直播插件脚本源码（单文件 `.js`）
- [sdk/kinovox-sdk.d.ts](./sdk/kinovox-sdk.d.ts)：Kinovox `Host` 沙盒 TypeScript 类型定义（供开发新插件补全与校验）
- [tools/check_manifest.py](./tools/check_manifest.py)：清单校验与接口测活工具
- [tools/check_health.mjs](./tools/check_health.mjs)：基于 Node/QuickJS 沙盒的 `script_js` 点播与直播插件端到端测活脚本

## 开发与校验

```bash
# 校验 manifest.json 与本地脚本引用
python tools/check_manifest.py

# 额外探测远端 CMS/T4 站点连通性
python tools/check_manifest.py --probe

# 端到端测活指定 script_js 点播或直播插件
node tools/check_health.mjs --only=hongguo-js,ysp-live-js
```

## 扩展能力支持（点播弹幕与 `http_api`）

Kinovox Manifest v1 采用 **`driver`（执行方式）× `capabilities`（提供能力）** 正交模型，并支持向前兼容扩展：

1. **独立的声明式弹幕源（`driver: "http_api"`）**：可在 `manifest.json` 的 `items` 中追加 `"capabilities": ["danmaku"]` 与 `"danmaku": { "protocol": "dandanplay", "priority": 100, "autoMatch": true }`，无需编写 JS 脚本即可对接 DandanPlay / 自建 `danmu_api`。
2. **随片自带时间轴弹幕（`play()` 多轨返回）**：`script_js` 插件可在 `play()` 返回对象中附加 `danmakuTracks` 数组及 `skip: { intro, outro, segments }`；详见 [sdk/kinovox-sdk.d.ts](./sdk/kinovox-sdk.d.ts)。
3. **自定义脚本弹幕源（`driver: "script_js"`）**：声明 `"capabilities": ["danmaku"]` 的脚本可按需实现 `searchDanmaku` / `getDanmaku`。
