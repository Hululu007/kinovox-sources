// Ported from fangkuia/XPTV js/taiav.js -> Kinovox script_js
// Verified via proxy 2026-12: https://taiav.com/ a[href*="/movie/"]
(function () {
  const SITE = "https://taiav.com";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const CLASSES = [["cn", "首页"], ["cn/genre/censored", "有码"], ["cn/genre/uncensored", "无码"], ["cn/genre/chinese-subtitle", "中字"]];

  function abs(u) {
    if (!u) return "";
    if (/^https?:/i.test(u)) return u;
    if (u.indexOf("//") === 0) return "https:" + u;
    return SITE + (u.charAt(0) === "/" ? u : "/" + u);
  }
  function get(url) {
    const res = Host.http.get(url, { headers: { "User-Agent": UA, Referer: SITE + "/" }, timeoutMs: 15000 });
    if (!res || res.status >= 400) Host.raise("http " + (res && res.status));
    return res.body || "";
  }
  function cards(html) {
    const root = Host.html.parse(html);
    const nodes = Host.html.select(root, "a[href*='/movie/']");
    const out = [], seen = {};
    for (let i = 0; i < nodes.length; i++) {
      const href = Host.html.attr(nodes[i], "href") || "";
      if (!href || seen[href]) continue;
      const img = Host.html.select(nodes[i], "img")[0];
      const title = ((img && Host.html.attr(img, "alt")) || Host.html.attr(nodes[i], "title") || "").replace(/\s+/g, " ").trim();
      if (title.length < 2) continue;
      seen[href] = 1;
      const pic = img ? (Host.html.attr(img, "src") || "") : "";
      out.push({ vod_id: abs(href), vod_name: title.slice(0, 120), vod_pic: abs(pic), vod_remarks: "" });
      if (out.length >= 40) break;
    }
    return out;
  }
  function home() {
    return { class: CLASSES.map(function (c) { return { type_id: c[0], type_name: c[1] }; }), list: cards(get(SITE + "/")) };
  }
  function category(tid, pg) {
    const page = Number(pg || 1);
    const path = "/" + String(tid || "cn").replace(/^\//, "");
    const list = cards(get(SITE + path + (page > 1 ? "?page=" + page : "")));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function search(wd, quick, pg) {
    const page = Number(pg || 1);
    const list = cards(get(SITE + "/cn/search?q=" + encodeURIComponent(wd || "") + "&page=" + page));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function detail(ids) {
    const id = abs(String(Array.isArray(ids) ? ids[0] : ids));
    const html = get(id);
    const root = Host.html.parse(html);
    const title = Host.html.text(Host.html.select(root, "h1")[0] || root).replace(/\s+/g, " ").trim();
    const m = html.match(/https?:[^"'\s>]+\.(?:m3u8|mp4)[^"'\s>]*/i);
    const src = m ? m[0].replace(/\\u0026/g, "&").replace(/\\\//g, "/") : id;
    return { list: [{ vod_id: id, vod_name: (title || id).slice(0, 120), vod_play_from: m ? "直链" : "Taiav", vod_play_url: "播放$" + src }] };
  }
  function play(flag, id) {
    const url = abs(id);
    const header = { "User-Agent": UA, Referer: SITE + "/" };
    if (/\.m3u8|\.mp4/i.test(url)) return { parse: 0, url: url, header: header };
    return { parse: 1, url: url, header: header };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
