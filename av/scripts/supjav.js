// Ported from fangkuia/XPTV VOD/AV.json -> Kinovox script_js
// site: https://supjav.com/zh
globalThis.__AV_CFG = {"id": "supjav", "name": "SupJav", "site": "https://supjav.com/zh", "classes": [["popular", "热门"], ["category/censored-jav", "有码"], ["category/uncensored-jav", "无码"], ["category/amateur", "素人"], ["category/chinese-subtitles", "中文字幕"]], "list_url": "{site}/{tid}/page/{pg}", "search_url": "{site}/search/{wd}/page/{pg}", "item": ".post", "link": "a", "img": "img", "title_attr": "title", "img_attr": "data-original"};
(function () {
  const CFG = globalThis.__AV_CFG;
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  function enc(s) { return encodeURIComponent(s || ""); }
  function pageUrl(tid, pg, wd) {
    const offset = String((Math.max(1, Number(pg) || 1) - 1) * 48);
    const tpl = wd && CFG.search_url ? CFG.search_url : CFG.list_url;
    return String(tpl).split("{site}").join(CFG.site).split("{tid}").join(tid || "").split("{pg}").join(String(pg || 1)).split("{wd}").join(enc(wd)).split("{offset}").join(offset);
  }
  function abs(u) {
    if (!u) return "";
    u = String(u).trim().split(" ")[0];
    if (u.indexOf("//") === 0) return "https:" + u;
    if (/^https?:/i.test(u)) return u;
    const base = String(CFG.site).replace(/\/$/, "");
    if (u.charAt(0) === "/") return base + u;
    return base + "/" + u;
  }
  function get(url) {
    const res = Host.http.get(url, { headers: { "User-Agent": UA, Referer: CFG.site + "/" }, timeoutMs: 15000 });
    if (!res || res.status >= 400) Host.raise("http " + (res && res.status) + " " + url);
    return res.body || "";
  }
  function textOf(node) { return node ? Host.html.text(node).replace(/\s+/g, " ").trim() : ""; }
  function cardFrom(node) {
    const linkNode = CFG.link === "self" ? node : ((Host.html.select(node, CFG.link || "a")[0]) || node);
    const href = Host.html.attr(linkNode, "href") || Host.html.attr(node, "href") || "";
    const img = Host.html.select(node, CFG.img || "img")[0];
    let pic = "";
    if (img) pic = Host.html.attr(img, CFG.img_attr || "data-src") || Host.html.attr(img, "data-original") || Host.html.attr(img, "src") || "";
    let title = "";
    if (CFG.title_sel) { const t = Host.html.select(node, CFG.title_sel)[0]; if (t) title = textOf(t); }
    if (!title && img && CFG.title_attr) title = Host.html.attr(img, CFG.title_attr) || "";
    if (!title) title = Host.html.attr(linkNode, "title") || textOf(linkNode);
    title = String(title || "").replace(/\s+/g, " ").trim();
    let remarks = "";
    if (CFG.remarks) { const r = Host.html.select(node, CFG.remarks)[0]; if (r) remarks = textOf(r); }
    if (!href || !title || title.length < 2) return null;
    return { vod_id: abs(href), vod_name: title.slice(0, 120), vod_pic: abs(pic), vod_remarks: remarks };
  }
  function cardsFromHtml(html) {
    const root = Host.html.parse(html);
    const nodes = Host.html.select(root, CFG.item || "a");
    const out = [], seen = {};
    for (let i = 0; i < nodes.length; i++) {
      const c = cardFrom(nodes[i]);
      if (!c || seen[c.vod_id]) continue;
      seen[c.vod_id] = 1; out.push(c);
      if (out.length >= 60) break;
    }
    return out;
  }
  function cardsFromCms(body) {
    const list = (JSON.parse(body).list) || [];
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      const id = String(e.vod_id || e.id || ""), name = e.vod_name || e.name || "";
      if (id && name) out.push({ vod_id: id, vod_name: name, vod_pic: e.vod_pic || e.poster_url || "", vod_remarks: e.vod_remarks || e.tag || "" });
    }
    return out;
  }
  function cardsFromTaiav(body) {
    const data = JSON.parse(body);
    const list = Array.isArray(data) ? data : (data.list || data.data || []);
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const e = list[i] || {};
      const id = String(e._id || e.id || ""), name = e.originalname || e.title || e.name || "";
      if (id && name) out.push({ vod_id: id, vod_name: name, vod_pic: e.poster2 && e.poster2.url ? abs(e.poster2.url) : "", vod_remarks: e.duration || "" });
    }
    return out;
  }
  function cardsFromBeeg(body) {
    const arr = JSON.parse(body);
    const list = Array.isArray(arr) ? arr : [];
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const id = String((list[i] && list[i].id) || "");
      if (id) out.push({ vod_id: id, vod_name: list[i].title || id, vod_pic: "https://img.beeg.com/264x198/" + id + ".jpg", vod_remarks: "" });
    }
    return out;
  }
  function loadCards(tid, pg, wd) {
    const body = get(pageUrl(tid, pg, wd));
    if (CFG.mode === "cmsjson") return cardsFromCms(body);
    if (CFG.mode === "taiav") return cardsFromTaiav(body);
    if (CFG.mode === "beeg") return cardsFromBeeg(body);
    return cardsFromHtml(body);
  }
  function home() {
    return { class: CFG.classes.map(function (c) { return { type_id: c[0], type_name: c[1] }; }), list: loadCards(CFG.classes[0][0], 1) };
  }
  function category(tid, pg) {
    const page = Number(pg || 1), list = loadCards(tid, page);
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function search(wd, quick, pg) {
    const page = Number(pg || 1);
    if (!CFG.search_url) return { page: page, pagecount: 1, list: [] };
    const list = loadCards(CFG.classes[0][0], page, wd);
    return { page: page, pagecount: list.length ? page + 1 : page, list: list };
  }
  function push(grouped, flag, src) {
    if (!src) return;
    if (!grouped[flag]) grouped[flag] = [];
    grouped[flag].push("播放$" + abs(src));
  }
  function detail(ids) {
    const id = String(Array.isArray(ids) ? ids[0] : ids);
    if (CFG.mode === "cmsjson") {
      const e = ((JSON.parse(get(CFG.site + "?ac=detail&ids=" + enc(id))).list) || [])[0] || {};
      return { list: [{ vod_id: id, vod_name: e.vod_name || e.name || id, vod_pic: e.vod_pic || e.poster_url || "", vod_play_from: e.vod_play_from || "播放", vod_play_url: e.vod_play_url || "" }] };
    }
    if (CFG.mode === "beeg") return { list: [{ vod_id: id, vod_name: id, vod_play_from: "beeg", vod_play_url: "播放$" + id }] };
    const page = abs(id), html = get(page), root = Host.html.parse(html);
    const title = textOf(Host.html.select(root, "h1")[0] || Host.html.select(root, "title")[0]) || id;
    const grouped = {};
    const iframes = Host.html.select(root, "iframe");
    for (let i = 0; i < iframes.length; i++) push(grouped, "iframe", Host.html.attr(iframes[i], "src"));
    const sources = Host.html.select(root, "source");
    for (let i = 0; i < sources.length; i++) push(grouped, "直链", Host.html.attr(sources[i], "src"));
    const m = html.match(/https?:[^"'\s>]+\.(?:m3u8|mp4)[^"'\s>]*/i);
    if (m) push(grouped, "直链", m[0].replace(/\\u0026/g, "&").replace(/\\\//g, "/"));
    if (!Object.keys(grouped).length) push(grouped, "页面", page);
    const from = Object.keys(grouped);
    return { list: [{ vod_id: id, vod_name: title.slice(0, 120), vod_play_from: from.join("$$$"), vod_play_url: from.map(function (f) { return grouped[f].join("#"); }).join("$$$") }] };
  }
  function play(flag, playId) {
    let url = abs(playId);
    const header = { "User-Agent": UA, Referer: CFG.site + "/" };
    if (CFG.mode === "beeg") {
      try {
        const data = JSON.parse(get("https://store.externulls.com/facts/file/" + playId));
        if (data && typeof data.hls === "string" && data.hls) url = data.hls;
      } catch (e) {}
    }
    if (/\.m3u8|\.mp4|surrit|externulls/i.test(url)) return { parse: 0, url: url, header: header };
    return { parse: 1, url: url, header: header };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
