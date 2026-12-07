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
  function get(url) {
    const res = Host.http.get(url, {
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "zh-CN,zh;q=0.9",
        Referer: SITE + "/",
      },
      timeoutMs: 15000,
    });
    if (!res || res.status >= 400) Host.raise("http " + (res && res.status));
    return res.body || "";
  }
  function cards(html) {
    const root = Host.html.parse(html);
    const nodes = Host.html.select(root, "a[alt]");
    const out = [], seen = {};
    for (let i = 0; i < nodes.length; i++) {
      const href = Host.html.attr(nodes[i], "href") || "";
      const title = (Host.html.attr(nodes[i], "alt") || "").replace(/\s+/g, " ").trim();
      if (href.indexOf("/cn/") < 0 || href.indexOf("#") >= 0 || title.length < 2 || seen[href]) continue;
      seen[href] = 1;
      const img = Host.html.select(nodes[i], "img")[0];
      const pic = img ? (Host.html.attr(img, "data-src") || Host.html.attr(img, "src") || "") : "";
      out.push({ vodId: abs(href), title: title.slice(0, 120), poster: abs(pic), remark: "" });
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
  function home() {
    const items = cards(get(listUrl(CLASSES[0][0], 1)));
    return { categories: categories(), featured: items, items: items, page: 1, hasMore: items.length > 0 };
  }
  function category(payload) {
    const tid = payload && (payload.categoryId || payload.tid);
    const pg = payload && payload.page;
    const page = Number(pg || 1);
    const items = cards(get(listUrl(tid, page)));
    return { items: items, page: page, hasMore: items.length > 0 };
  }
  function search(payload) {
    const wd = payload && payload.keyword;
    const pg = payload && payload.page;
    const page = Number(pg || 1);
    const items = cards(get(listUrl("", page, wd)));
    return { items: items, page: page, hasMore: items.length > 0 };
  }
  function decodePacked(html) {
    const m = html.match(/eval\(function\(p,a,c,k,e,d\)\{[\s\S]*?\}\('([\s\S]*?)',(\d+),(\d+),'([\s\S]*?)'\.split\('\|'\)/);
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
  function detail(payload) {
    const id = abs(String((payload && (payload.vodId || payload.vod_id)) || payload || ""));
    const html = get(id);
    const root = Host.html.parse(html);
    const title = Host.html.text(Host.html.select(root, "h1")[0] || root).replace(/\s+/g, " ").trim();
    const decoded = decodePacked(html);
    const m = decoded.match(/https?:\/\/[^'"\s]+\.m3u8/i) || html.match(/https?:[^"'\s>]+\.m3u8[^"'\s>]*/i);
    const src = m ? m[0].replace(/\\u0026/g, "&").replace(/\\\//g, "/") : id;
    return {
      vodId: id,
      title: (title || id).slice(0, 120),
      sources: [{ sourceId: "missav", name: m ? "直链" : "MISSAV", episodes: [{ episodeId: "1", name: "播放", index: 0, playData: src }] }],
    };
  }
  function play(payload) {
    const url = abs(String((payload && payload.playData) || ""));
    const header = { "User-Agent": UA, Referer: SITE + "/" };
    if (/\.m3u8|\.mp4/i.test(url)) return { parse: 0, url: url, header: header };
    return { parse: 1, url: url, header: header };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
