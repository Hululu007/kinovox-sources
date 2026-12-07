// Ported from Yswag/xptv-extensions js/hdys.js -> Kinovox script_js
// Verified 2026-12: https://hd.huaduys.org/vodshow/{tid}--------{pg}---.html
// cards are a.stui-vodlist__thumb[href*="/voddetail"]
(function () {
  const SITE = "https://hd.huaduys.org";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const CLASSES = [["1", "电影"], ["2", "连续剧"], ["3", "综艺"], ["4", "动漫"]];

  function abs(u) {
    if (!u) return "";
    if (/^https?:/i.test(u)) return u;
    if (u.indexOf("//") === 0) return "https:" + u;
    return SITE + (u.charAt(0) === "/" ? u : "/" + u);
  }
  function decode(s) {
    return String(s || "").replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); }).replace(/\s+/g, " ").trim();
  }
  function get(url) {
    const res = Host.http.get(url, { headers: { "User-Agent": UA, Referer: SITE + "/" }, timeoutMs: 15000 });
    if (!res || res.status >= 400) Host.raise("http " + (res && res.status));
    return res.body || "";
  }
  function cards(html) {
    const root = Host.html.parse(html);
    const nodes = Host.html.select(root, "a.stui-vodlist__thumb");
    const out = [], seen = {};
    for (let i = 0; i < nodes.length; i++) {
      const href = Host.html.attr(nodes[i], "href") || "";
      if (href.indexOf("/voddetail") < 0 || seen[href]) continue;
      const title = decode(Host.html.attr(nodes[i], "title"));
      if (title.length < 2) continue;
      seen[href] = 1;
      const img = Host.html.select(nodes[i], "img")[0];
      const pic = img ? (Host.html.attr(img, "data-original") || Host.html.attr(img, "src") || "") : "";
      out.push({ vod_id: abs(href), vod_name: title.slice(0, 120), vod_pic: abs(pic), vod_remarks: "" });
      if (out.length >= 40) break;
    }
    return out;
  }
  function pageUrl(tid, pg) {
    return SITE + "/vodshow/" + (tid || "1") + "--------" + Number(pg || 1) + "---.html";
  }
  function home() {
    return { class: CLASSES.map(function (c) { return { type_id: c[0], type_name: c[1] }; }), list: cards(get(pageUrl("1", 1))) };
  }
  function category(tid, pg) {
    const page = Number(pg || 1);
    const list = cards(get(pageUrl(tid, page)));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function search(wd, quick, pg) {
    const page = Number(pg || 1);
    const list = cards(get(SITE + "/vodsearch/-------------.html?wd=" + encodeURIComponent(wd || "")));
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function detail(ids) {
    const id = abs(String(Array.isArray(ids) ? ids[0] : ids));
    const html = get(id);
    const root = Host.html.parse(html);
    const title = decode(Host.html.text(Host.html.select(root, "h1")[0] || Host.html.select(root, "title")[0] || root));
    const m = html.match(/https?:[^"'\s>]+\.(?:m3u8|mp4)[^"'\s>]*/i);
    const src = m ? m[0].replace(/\\u0026/g, "&").replace(/\\\//g, "/") : id;
    return { list: [{ vod_id: id, vod_name: (title || id).slice(0, 120), vod_play_from: m ? "直链" : "花都", vod_play_url: "播放$" + src }] };
  }
  function play(flag, id) {
    const url = abs(id);
    const header = { "User-Agent": UA, Referer: SITE + "/" };
    if (/\.m3u8|\.mp4/i.test(url)) return { parse: 0, url: url, header: header };
    return { parse: 1, url: url, header: header };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
