// Ported from fangkuia/XPTV js/ppp.js -> Kinovox script_js
// Verified via proxy 2026-12: https://ppp.porn/pp1/ a[href*="/v/"] img[alt]
(function () {
  const SITE = "https://ppp.porn";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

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
    const nodes = Host.html.select(root, "a[href*='/v/']");
    const out = [], seen = {};
    for (let i = 0; i < nodes.length; i++) {
      const href = Host.html.attr(nodes[i], "href") || "";
      const img = Host.html.select(nodes[i], "img")[0];
      const title = ((img && Host.html.attr(img, "alt")) || "").replace(/\s+/g, " ").trim();
      if (!href || title.length < 2 || seen[href]) continue;
      seen[href] = 1;
      const pic = img ? (Host.html.attr(img, "data-src") || Host.html.attr(img, "src") || "") : "";
      out.push({ vod_id: abs(href), vod_name: title.slice(0, 120), vod_pic: abs(pic), vod_remarks: "" });
      if (out.length >= 40) break;
    }
    return out;
  }
  function home() {
    return { class: [{ type_id: "pp1", type_name: "精选" }], list: cards(get(SITE + "/pp1/")) };
  }
  function category(tid, pg) {
    const page = Number(pg || 1);
    const list = cards(get(SITE + "/pp1/" + (page > 1 ? "?page=" + page : "")));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function search(wd, quick, pg) {
    const page = Number(pg || 1);
    const list = cards(get(SITE + "/search/" + encodeURIComponent(wd || "") + "/" + (page > 1 ? "?page=" + page : "")));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function detail(ids) {
    const id = abs(String(Array.isArray(ids) ? ids[0] : ids));
    const html = get(id);
    const root = Host.html.parse(html);
    const title = Host.html.text(Host.html.select(root, "h1")[0] || root).replace(/\s+/g, " ").trim();
    const source = Host.html.select(root, "source")[0];
    const src = source ? Host.html.attr(source, "src") : "";
    const m = html.match(/https?:[^"'\s>]+\.(?:m3u8|mp4)[^"'\s>]*/i);
    const play = m ? m[0].replace(/\\u0026/g, "&").replace(/\\\//g, "/") : (src || id);
    return { list: [{ vod_id: id, vod_name: (title || id).slice(0, 120), vod_play_from: m || src ? "直链" : "pppHub", vod_play_url: "播放$" + abs(play) }] };
  }
  function play(flag, id) {
    const url = abs(id);
    const header = { "User-Agent": UA, Referer: SITE + "/" };
    if (/\.m3u8|\.mp4/i.test(url)) return { parse: 0, url: url, header: header };
    return { parse: 1, url: url, header: header };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
