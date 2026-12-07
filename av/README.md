# Kinovox AV 源

成人向点播订阅，不并入仓库根目录 `manifest.json`。

```text
https://raw.githubusercontent.com/unifangg/kinovox-sources/main/av/manifest.json
```

GitHub raw 打不开时用这个加速地址：

```text
https://gh-proxy.org/https://raw.githubusercontent.com/unifangg/kinovox-sources/main/av/manifest.json
```

本地调试直接导入本目录 `manifest.json`。

## 融合

| 上游                                                                                                                               | 收入                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [fangkuia/XPTV `VOD/AV.json`](https://raw.githubusercontent.com/fangkuia/XPTV/refs/heads/main/VOD/AV.json)                         | 全部 28 个站点，另加同配置里的秋名山见直播，改写为 `av/scripts/*.js` |
| [jaychou123 `yingshi/test1.json`](https://raw.githubusercontent.com/wliqi495-create/jaychou123/refs/heads/main/yingshi/test1.json) | NSFW相关 CMS / JSON 采集接口                                         |

直连失败不作为删除条件。部分站点需要客户端代理才能打开。

AVDB、KanAV、xHamster、avtoday 已按实测页面单独写解析。其余脚本使用同一套列表页适配：拉 `list_url`，用配置里的选择器取卡片；详情页提取 iframe、`<source>` 和 m3u8/mp4。

## 显示

这些站点都标记了 `meta.nsfw = true`，并且默认关闭。导入后先到 Kinovox 的「设置 -> 通用」打开 NSFW 内容开关，订阅里的 AV 站点才会显示。
