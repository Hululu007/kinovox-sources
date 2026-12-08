// Ported from fangkuia/XPTV js/missav.js -> Kinovox script_js
// Verified via proxy 2026-12: https://missav.live/dm539/cn/new?page=1
// cards: a[href*="/cn/"][alt]
(function () {
  const SITE = "https://missav.live";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const CLASSES = [
    ["dm539/cn/new", "最近更新"],
    ["dm265/cn/chinese-subtitle", "中文字幕"],
    ["dm509/cn/release", "新作上市"],
    ["dm561/cn/uncensored-leak", "无码流出"],
    ["dm242/cn/today-hot", "今日热门"],
  ];

  function abs(u) {
    if (!u) return "";
    if (/^https?:/i.test(u)) return u;
    if (u.indexOf("//") === 0) return "https:" + u;
    return SITE + (u.charAt(0) === "/" ? u : "/" + u);
  }
  async function get(url) {
    // Kinovox 的 Host.http 现在会补全与 User-Agent 自洽的 Chrome 头
    // （sec-ch-ua / sec-fetch-* / Accept-Encoding）并按 Chrome 线上顺序发送，
    // 脚本只保留语义头即可。
    const res = await Host.http.get(url, {
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "zh-CN,zh;q=0.9",
        Referer: SITE + "/",
      },
      timeoutMs: 15000,
    });
    if (!res || res.status >= 400) {
      // 把判定依据带进错误里：cf-ray / cf-mitigated 说明是前置反爬，
      // 否则是源站自己拒绝。
      const h = (res && res.headers) || {};
      const tag = h["cf-mitigated"] || h["cf-ray"] || h["served-by"] || h["x-cache"] || "";
      const cut = String((res && (res.bodyText || res.body)) || "")
        .replace(/[\s\u0000-\u001f]+/g, " ")
        .slice(0, 120);
      Host.raise(
        "http " + (res && res.status) +
        (tag ? " [" + tag + "]" : "") +
        (cut ? " " + cut : "")
      );
    }
    return res.bodyText || res.body || "";
  }
  function cards(html) {
    const nodes = Host.html.selectAll(html, "a");
    const out = [], seen = {};
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const href = (node.attrs && node.attrs.href) || "";
      const title = ((node.attrs && node.attrs.alt) || node.text || "").replace(/\s+/g, " ").trim();
      if (href.indexOf("/dm") >= 0 || !/\/cn\/[a-z0-9]+(?:-[a-z0-9]+)+$/i.test(href) || title.length < 2 || seen[href]) continue;
      seen[href] = 1;
      // 导航里的分类链接（/cn/chinese-subtitle 等）也匹配上面的路径规则，
      // 但只有真实卡片带缩略图/预览 video，用这一点把它们排掉。
      const img = Host.html.selectAll(node.html || "", "img")[0];
      if (!img && !Host.html.selectAll(node.html || "", "video")[0]) continue;
      // 卡片封面是懒加载的 <img data-src="https://d.surrit.com/<slug>/cover-t.jpg">。
      // 读节点自身的 attrs（node.html 是 innerHTML，取不到 <img> 的属性）。
      const pic = (img && img.attrs && (img.attrs["data-src"] || img.attrs.src || img.attrs.poster)) || "";
      const slugMatch = String(href).match(/\/([^\/?#]+)\/?$/);
      const slug = slugMatch ? slugMatch[1] : "";
      const poster = pic || (slug ? "https://d.surrit.com/" + slug + "/cover-t.jpg" : "");
      out.push({ vodId: abs(href), title: title.slice(0, 120), poster: abs(poster), remark: "" });
      if (out.length >= 40) break;
    }
    return out;
  }
  function listUrl(tid, pg, wd) {
    const page = Number(pg || 1);
    if (wd) return SITE + "/cn/search/" + encodeURIComponent(wd) + "?page=" + page;
    return SITE + "/" + (tid || CLASSES[0][0]) + "?page=" + page;
  }
  function categories() {
    return CLASSES.map(function (c) { return { id: c[0], name: c[1] }; });
  }
  async function home() {
    let items;
    try {
      items = cards(await get(listUrl(CLASSES[0][0], 1)));
    }
    catch (e) { Host.raise("MISSAV_HOME", String(e && e.message || e)); }
    return { categories: categories(), featured: items, items: items, page: 1, hasMore: items.length > 0 };
  }
  async function category(payload) {
    const tid = payload && (payload.categoryId || payload.tid);
    const pg = payload && payload.page;
    const page = Number(pg || 1);
    const items = cards(await get(listUrl(tid, page)));
    return { items: items, page: page, hasMore: items.length > 0 };
  }
  async function search(payload) {
    const wd = payload && payload.keyword;
    const pg = payload && payload.page;
    const page = Number(pg || 1);
    const items = cards(await get(listUrl("", page, wd)));
    return { items: items, page: page, hasMore: items.length > 0 };
  }
  function decodePacked(html) {
    const start = html.indexOf("source='https://");
    const packed = start >= 0 ? html.slice(Math.max(0, start - 3000), start + 5000) : html;
    const m = packed.match(/eval\(function\(p,a,c,k,e,d\)\{[\s\S]*?\}\('([\s\S]*?)',(\d+),(\d+),'([\s\S]*?)'\.split\('\|'\)/);
    if (!m) return "";
    const words = m[4].split("|");
    const base = Number(m[2]);
    const chars = "0123456789abcdefghijklmnopqrstuvwxyz";
    function encode(n) {
      let out = "";
      do { out = chars.charAt(n % base) + out; n = Math.floor(n / base); } while (n > 0);
      return out || "0";
    }
    const table = {};
    for (let i = 0; i < words.length; i++) table[encode(i)] = words[i] || encode(i);
    return m[1].replace(/\b\w+\b/g, function (token) { return Object.prototype.hasOwnProperty.call(table, token) ? table[token] : token; });
  }
  async function detail(payload) {
    const id = abs(String((payload && (payload.vodId || payload.vod_id)) || payload || ""));
    let html;
    try { html = await get(id); }
    catch (e) { Host.raise("MISSAV_DETAIL", String(e && e.message || e)); }
    const title = String(Host.html.text(html, "h1") || "").replace(/\s+/g, " ").trim();
    // 详情页里第一个 UUID 是广告 iframe 的（t.snaptrckr.fun/s1/<uuid>），不是视频。
    // 真正的视频 UUID 只出现在 c.surrit.com/<uuid>/… 里。注意页面里的 URL 是
    // JSON/JS 转义形式（https:\/\/c.surrit.com\/…），所以先还原 \/。
    const source = (decodePacked(html) + "\n" + html).replace(/\\\//g, "/");
    const UU = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
    const uuid =
      (source.match(new RegExp("c\\.surrit\\.com/(" + UU + ")", "i")) || [])[1] ||
      (source.match(new RegExp("(" + UU + ")/seek", "i")) || [])[1] ||
      (source.match(new RegExp("(" + UU + ")/playlist", "i")) || [])[1] ||
      (source.match(new RegExp(UU, "i")) || [])[0] ||
      "";
    const src = uuid ? "https://c.surrit.com/" + uuid + "/playlist.m3u8" : id;
    return {
      vodId: id,
      title: (title || id).slice(0, 120),
      sources: [{ sourceId: "missav", name: uuid ? "直链" : "MISSAV", episodes: [{ episodeId: "1", name: "播放", index: 0, playData: src }] }],
    };
  }
  function play(payload) {
    const url = abs(String((payload && payload.playData) || ""));
    const header = { "User-Agent": UA, Referer: SITE + "/" };
    // 片源 CDN 由 Cloudflare 保护，只认脚本给出的 Referer，而且宿主/播放器
    // 的直连 TLS 指纹会被挡；声明 always 让 Kinovox 用本地 relay 转发，
    // relay 会注入 header 并在需要时换传输通道。
    if (/\.m3u8|\.mp4/i.test(url)) return { parse: 0, url: url, header: header, relay: "always" };
    return { parse: 1, url: url, header: header, relay: "always" };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
