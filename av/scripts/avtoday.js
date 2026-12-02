// Ported from Yswag/xptv-extensions js/avtoday.js -> Kinovox script_js
// Verified: https://avtoday.io/cht/index.html .video-title a
(function () {
  const SITE = "https://avtoday.io";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

  function abs(u) {
    if (!u) return "";
    if (u.indexOf("//") === 0) return "https:" + u;
    if (/^https?:/i.test(u)) return u;
    if (u.charAt(0) === "/") return SITE + u;
    return SITE + "/" + u;
  }
  function get(url) {
    const res = Host.http.get(url, { headers: { "User-Agent": UA, Referer: SITE + "/" }, timeoutMs: 15000 });
    if (!res || res.status >= 400) Host.raise("http " + (res && res.status));
    return res.body || "";
  }
  function cards(html) {
    const root = Host.html.parse(html);
    const nodes = Host.html.select(root, ".video-title a");
    const out = [], seen = {};
    for (let i = 0; i < nodes.length; i++) {
      const href = Host.html.attr(nodes[i], "href") || "";
      const title = Host.html.text(nodes[i]).replace(/\s+/g, " ").trim();
      if (!href || href.indexOf("/video/") < 0 || !title || seen[href]) continue;
      if (title.indexOf("廣告") >= 0 || title.indexOf("广告") >= 0) continue;
      seen[href] = 1;
      out.push({ vod_id: abs(href), vod_name: title.slice(0, 120), vod_pic: "", vod_remarks: "" });
      if (out.length >= 40) break;
    }
    return out;
  }
  function home() {
    return { class: [{ type_id: "cht/index.html", type_name: "最新" }], list: cards(get(SITE + "/cht/index.html")) };
  }
  function category(tid, pg) {
    const page = Number(pg || 1);
    const url = SITE + "/" + (tid || "cht/index.html") + (page > 1 ? "?page=" + page : "");
    const list = cards(get(url));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function search(wd, quick, pg) {
    const page = Number(pg || 1);
    const list = cards(get(SITE + "/cht/search?q=" + encodeURIComponent(wd || "") + "&page=" + page));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function detail(ids) {
    const id = abs(String(Array.isArray(ids) ? ids[0] : ids));
    const html = get(id);
    const root = Host.html.parse(html);
    const title = Host.html.text(Host.html.select(root, "h1")[0] || Host.html.select(root, "title")[0] || root).replace(/\s+/g, " ").trim();
    const iframe = Host.html.select(root, "iframe")[0];
    const srcAttr = iframe ? Host.html.attr(iframe, "src") : "";
    const m = html.match(/https?:[^"'\s>]+\.(?:m3u8|mp4)[^"'\s>]*/i);
    const src = m ? m[0].replace(/\\u0026/g, "&").replace(/\\\//g, "/") : (srcAttr || id);
    return { list: [{ vod_id: id, vod_name: (title || id).slice(0, 120), vod_play_from: m ? "直链" : "avtoday", vod_play_url: "播放$" + abs(src) }] };
  }
  function play(flag, id) {
    const url = abs(id);
    const header = { "User-Agent": UA, Referer: SITE + "/" };
    if (/\.m3u8|\.mp4/i.test(url)) return { parse: 0, url: url, header: header };
    return { parse: 1, url: url, header: header };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
