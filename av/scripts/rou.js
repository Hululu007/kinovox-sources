// Ported from fangkuia/XPTV js/rou.js -> Kinovox script_js
// Verified in browser 2026-12: https://rou.video/ shows an age gate;
// https://rou.video/home has a[href^="/v/"] with the title in the link text.
(function () {
  const SITE = "https://rou.video";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const CLASSES = [["home", "首页"], ["t/国产AV", "国产AV"], ["t/探花", "探花"], ["t/日本", "日本"]];

  function abs(u) {
    if (!u) return "";
    if (/^https?:/i.test(u)) return u;
    if (u.indexOf("//") === 0) return "https:" + u;
    return SITE + (u.charAt(0) === "/" ? u : "/" + u);
  }
  function get(url) {
    const res = Host.http.get(url, {
      headers: { "User-Agent": UA, Referer: SITE + "/home", Cookie: "age_verified=1; adult=1" },
      timeoutMs: 15000,
    });
    if (!res || res.status >= 400) Host.raise("http " + (res && res.status));
    return res.body || "";
  }
  function cards(html) {
    const root = Host.html.parse(html);
    const nodes = Host.html.select(root, "a[href^='/v/']");
    const out = [], seen = {};
    for (let i = 0; i < nodes.length; i++) {
      const href = Host.html.attr(nodes[i], "href") || "";
      let title = Host.html.text(nodes[i]).replace(/\s+/g, " ").trim();
      title = title.replace(/^開始觀看\s*/, "").replace(/\d+(\.\d+)?\s*[萬万千]?次觀看.*$/, "").trim();
      if (!href || href.length < 5 || title.length < 4 || seen[href]) continue;
      seen[href] = 1;
      const img = Host.html.select(nodes[i], "img")[0];
      const pic = img ? (Host.html.attr(img, "src") || "") : "";
      out.push({ vod_id: abs(href), vod_name: title.slice(0, 120), vod_pic: abs(pic), vod_remarks: "" });
      if (out.length >= 40) break;
    }
    return out;
  }
  function home() {
    return { class: CLASSES.map(function (c) { return { type_id: c[0], type_name: c[1] }; }), list: cards(get(SITE + "/home")) };
  }
  function category(tid, pg) {
    const page = Number(pg || 1);
    const path = !tid || tid === "home" ? "/home" : "/" + tid;
    const list = cards(get(SITE + path + (page > 1 ? "?page=" + page : "")));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function search(wd, quick, pg) {
    const page = Number(pg || 1);
    const list = cards(get(SITE + "/search?q=" + encodeURIComponent(wd || "") + "&page=" + page));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function detail(ids) {
    const id = abs(String(Array.isArray(ids) ? ids[0] : ids));
    const html = get(id);
    const root = Host.html.parse(html);
    const title = Host.html.text(Host.html.select(root, "h1")[0] || root).replace(/\s+/g, " ").trim();
    const m = html.match(/https?:[^"'\s>]+\.(?:m3u8|mp4)[^"'\s>]*/i);
    const src = m ? m[0].replace(/\\u0026/g, "&").replace(/\\\//g, "/") : id;
    return { list: [{ vod_id: id, vod_name: (title || id).slice(0, 120), vod_play_from: m ? "直链" : "肉视频", vod_play_url: "播放$" + src }] };
  }
  function play(flag, id) {
    const url = abs(id);
    const header = { "User-Agent": UA, Referer: SITE + "/home" };
    if (/\.m3u8|\.mp4/i.test(url)) return { parse: 0, url: url, header: header };
    return { parse: 1, url: url, header: header };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
