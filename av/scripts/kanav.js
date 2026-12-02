// Ported from fangkuia/XPTV js/kanav.js -> Kinovox script_js
// Verified host: https://kanav.info redirects to https://kanav.ad
// Cards: a[href*="/vod/play/"][title]
(function () {
  const SITE = "https://kanav.ad";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const CLASSES = [["1", "中文字幕"], ["2", "日韩有码"], ["3", "日韩无码"], ["4", "国产AV"]];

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
    const nodes = Host.html.select(root, "a[href*='/vod/play/']");
    const out = [], seen = {};
    for (let i = 0; i < nodes.length; i++) {
      const title = (Host.html.attr(nodes[i], "title") || "").replace(/\s+/g, " ").trim();
      const href = Host.html.attr(nodes[i], "href") || "";
      if (!title || title.length < 4 || !href || seen[href]) continue;
      seen[href] = 1;
      const img = Host.html.select(nodes[i], "img")[0];
      const pic = img ? (Host.html.attr(img, "data-original") || Host.html.attr(img, "src") || "") : "";
      out.push({ vod_id: abs(href), vod_name: title.slice(0, 120), vod_pic: abs(pic), vod_remarks: "" });
      if (out.length >= 40) break;
    }
    return out;
  }
  function home() {
    return { class: CLASSES.map(function (c) { return { type_id: c[0], type_name: c[1] }; }), list: cards(get(SITE + "/index.php/vod/type/id/1/page/1.html")) };
  }
  function category(tid, pg) {
    const page = Number(pg || 1);
    const list = cards(get(SITE + "/index.php/vod/type/id/" + tid + "/page/" + page + ".html"));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function search(wd, quick, pg) {
    const page = Number(pg || 1);
    const list = cards(get(SITE + "/index.php/vod/search/page/" + page + "/wd/" + encodeURIComponent(wd || "") + ".html"));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function detail(ids) {
    const id = abs(String(Array.isArray(ids) ? ids[0] : ids));
    const html = get(id);
    const root = Host.html.parse(html);
    const title = Host.html.text(Host.html.select(root, "h1")[0] || Host.html.select(root, "title")[0] || root).replace(/\s+/g, " ").trim();
    const m = html.match(/https?:[^"'\s>]+\.(?:m3u8|mp4)[^"'\s>]*/i);
    const src = m ? m[0].replace(/\\u0026/g, "&").replace(/\\\//g, "/") : id;
    return { list: [{ vod_id: id, vod_name: title.slice(0, 120) || id, vod_play_from: m ? "直链" : "KanAV", vod_play_url: "播放$" + src }] };
  }
  function play(flag, id) {
    const url = abs(id);
    const header = { "User-Agent": UA, Referer: SITE + "/" };
    if (/\.m3u8|\.mp4/i.test(url)) return { parse: 0, url: url, header: header };
    return { parse: 1, url: url, header: header };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
