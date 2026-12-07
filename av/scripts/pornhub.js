// Ported from fangkuia/XPTV js/pornhub.js -> Kinovox script_js
// Verified in browser 2026-12: https://cn.pornhub.com/video
// cards: a[href*="viewkey="][title]
(function () {
  const SITE = "https://cn.pornhub.com";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const CLASSES = [["sy", "首页"], ["cm", "最新"], ["mv", "最多观看"], ["ht", "最热"], ["tr", "最高分"]];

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
        Referer: SITE + "/",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "zh-CN,zh;q=0.9",
        Cookie: "accessAgeDisclaimerPH=1",
      },
      timeoutMs: 15000,
    });
    if (!res || res.status >= 400) Host.raise("http " + (res && res.status));
    return res.body || "";
  }
  function listUrl(id, pg) {
    const page = Number(pg || 1);
    let url = id && id !== "sy" ? SITE + "/video?o=" + id : SITE + "/video";
    if (page > 1) url += (url.indexOf("?") >= 0 ? "&" : "?") + "page=" + page;
    return url;
  }
  function cards(html) {
    const root = Host.html.parse(html);
    const nodes = Host.html.select(root, "a[href*='viewkey=']");
    const out = [], seen = {};
    for (let i = 0; i < nodes.length; i++) {
      const href = Host.html.attr(nodes[i], "href") || "";
      const title = (Host.html.attr(nodes[i], "title") || "").replace(/\s+/g, " ").trim();
      const key = (href.match(/viewkey=([^&]+)/) || [])[1] || href;
      if (!key || title.length < 2 || seen[key]) continue;
      seen[key] = 1;
      const img = Host.html.select(nodes[i], "img")[0];
      const pic = img ? (Host.html.attr(img, "data-mediumthumb") || Host.html.attr(img, "src") || "") : "";
      out.push({ vod_id: abs(href), vod_name: title.slice(0, 120), vod_pic: abs(pic), vod_remarks: "" });
      if (out.length >= 40) break;
    }
    return out;
  }
  function home() {
    return { class: CLASSES.map(function (c) { return { type_id: c[0], type_name: c[1] }; }), list: cards(get(listUrl("sy", 1))) };
  }
  function category(tid, pg) {
    const page = Number(pg || 1);
    const list = cards(get(listUrl(tid, page)));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function search(wd, quick, pg) {
    const page = Number(pg || 1);
    const list = cards(get(SITE + "/video/search?search=" + encodeURIComponent(wd || "") + "&page=" + page));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function detail(ids) {
    const id = abs(String(Array.isArray(ids) ? ids[0] : ids));
    const html = get(id);
    const root = Host.html.parse(html);
    const title = Host.html.text(Host.html.select(root, "h1")[0] || root).replace(/\s+/g, " ").trim();
    const m = html.match(/https?:[^"'\s>]+\.(?:m3u8|mp4)[^"'\s>]*/i);
    const src = m ? m[0].replace(/\\u0026/g, "&").replace(/\\\//g, "/") : id;
    return { list: [{ vod_id: id, vod_name: (title || id).slice(0, 120), vod_play_from: m ? "直链" : "Pornhub", vod_play_url: "播放$" + src }] };
  }
  function play(flag, id) {
    const url = abs(id);
    const header = { "User-Agent": UA, Referer: SITE + "/" };
    if (/\.m3u8|\.mp4/i.test(url)) return { parse: 0, url: url, header: header };
    return { parse: 1, url: url, header: header };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
