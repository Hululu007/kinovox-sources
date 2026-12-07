// Ported from fangkuia/XPTV js/hohoj.js -> Kinovox script_js
// Verified 2026-12: https://hohoj.tv/ .video-item > a[href^="/video?id="]
(function () {
  const SITE = "https://hohoj.tv";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const CLASSES = [["", "全部"], ["censored", "有码"], ["uncensored", "无码"], ["chinese", "中字"]];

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
  function listUrl(tid, pg, wd) {
    const page = Number(pg || 1);
    if (wd) return SITE + "/search?q=" + encodeURIComponent(wd) + (page > 1 ? "&page=" + page : "");
    const base = tid ? SITE + "/category/" + tid : SITE;
    return page > 1 ? base + "/page/" + page : base + "/";
  }
  function cards(html) {
    const root = Host.html.parse(html);
    const nodes = Host.html.select(root, ".video-item");
    const out = [], seen = {};
    for (let i = 0; i < nodes.length; i++) {
      const a = Host.html.select(nodes[i], "a")[0];
      const href = a ? Host.html.attr(a, "href") : "";
      if (!href || href.indexOf("/video") < 0 || seen[href]) continue;
      const titleNode = Host.html.select(nodes[i], ".video-item-title")[0];
      const title = (titleNode ? Host.html.text(titleNode) : Host.html.text(nodes[i])).replace(/\s+/g, " ").trim();
      if (title.length < 2) continue;
      seen[href] = 1;
      const img = Host.html.select(nodes[i], "img")[0];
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
    const list = cards(get(listUrl(tid, page)));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function search(wd, quick, pg) {
    const page = Number(pg || 1);
    const list = cards(get(listUrl("", page, wd)));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function detail(ids) {
    const id = abs(String(Array.isArray(ids) ? ids[0] : ids));
    const html = get(id);
    const root = Host.html.parse(html);
    const title = Host.html.text(Host.html.select(root, "h1")[0] || Host.html.select(root, "title")[0] || root).replace(/\s+/g, " ").trim();
    const m = html.match(/https?:[^"'\s>]+\.(?:m3u8|mp4)[^"'\s>]*/i);
    const src = m ? m[0].replace(/\\u0026/g, "&").replace(/\\\//g, "/") : id;
    return { list: [{ vod_id: id, vod_name: (title || id).slice(0, 120), vod_play_from: m ? "直链" : "hohoj", vod_play_url: "播放$" + src }] };
  }
  function play(flag, id) {
    const url = abs(id);
    const header = { "User-Agent": UA, Referer: SITE + "/" };
    if (/\.m3u8|\.mp4/i.test(url)) return { parse: 0, url: url, header: header };
    return { parse: 1, url: url, header: header };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
