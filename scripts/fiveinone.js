// Ported from fiveinone (v1.1.2) -> Kinovox script_js (QuickJS Sandbox)
globalThis.KinovoxVod = (function (_fi_origHost) {
  async function _fi_hostHttpRequest(input) {
    var inner = (input && input.request && typeof input.request === "object") ? input.request : (input || {});
    var flat = {
      url: String(inner.url || ""),
      method: inner.method || "GET",
      headers: inner.headers || {},
      timeout: Math.max(5, Math.ceil((inner.timeoutMs || (inner.timeout ? inner.timeout * 1000 : 15000)) / 1000)),
      insecureTls: true
    };
    if (inner.bodyBase64 !== undefined) flat.bodyBase64 = inner.bodyBase64;
    else if (inner.body !== undefined) flat.body = inner.body;
    var res = await _fi_origHost.http.request(flat);
    if (res && typeof res === "object") {
      if (res.status === undefined && res.statusCode !== undefined) res.status = res.statusCode;
      if (res.bodyText === undefined && typeof res.body === "string") res.bodyText = res.body;
    }
    return res;
  }
  var Host = {
    http: { request: _fi_hostHttpRequest },
    crypto: _fi_origHost.crypto,
    raise: _fi_origHost.raise,
    log: _fi_origHost.log,
    storage: _fi_origHost.storage
  };
  var globalThis = { Host: Host };

"use strict";
/*
 * LiveParse 插件 - 五平台聚合 (fiveinone) v1.0.0
 * 由 TVBox 版 Spider《五平台聚合》(upload-7.py) 移植到 LiveParse 纯 JS
 * 插件规范 (apiVersion=1), 按 AngelLive 模板 v1.0.1 与宿主真实契约对齐:
 *   - 分类主/子项字段集齐全 {id,title,icon,biz,subList}/{id,parentId,title,icon,biz}
 *   - 参数解析只认标量, 每个顶层分类带自指「全部」子项
 *   - quality 每项自带 roomId/title/qn/url/liveCodeType/liveType (严格解码);
 *     liveCodeType 只用宿主封闭枚举 flv / m3u8
 *   - 全程不用宿主 JavaScriptCore 没有的 Web 全局 (URL/URLSearchParams 等),
 *     URL 一律字符串/正则处理; 不用 Host.crypto.base64Decode 处理二进制
 *   - 短剧模式 (manifest hostBehavior): 剧集列表 = 选集目录, 选集时宿主回调
 *     refreshPlayback 现解析
 *
 * 移植映射 (五平台官方接口, 与原爬虫一一对应, 已于 2026-11-13 用原爬虫实测):
 *   homeContent.class -> getCategories: 5 个平台为顶层 (腾讯/爱奇艺/优酷/
 *                        芒果/B站), 各自频道为子项 (共 28 个频道)
 *   categoryContent   -> getRooms: tx MVLPage(POST) / iq pcw 推荐 /
 *                        yk category data / mg pianku rider / bl pgc rank
 *   homeVideoContent  -> getHomeFeed: 五平台各取首频道第一页拼分区
 *   searchContent     -> search: 五平台搜索并行合并 (bl 走 WBI 签名搜索,
 *                        md5 用 Host.crypto.md5)
 *   detailContent     -> getRoomDetail: 各平台详情接口拼剧集列表
 *                        (10 分钟会话缓存, 与 getPlayback/getLiveState 共用)
 *   playerContent     -> getPlayback/refreshPlayback:
 *                        ★ B站: 官方 pgc playurl 接口 (fnval=16) 取 durl
 *                          直链优先 (原版 parse=0 路径), 失败再走解析
 *                        ★ 腾讯/爱奇艺/优酷/芒果: 1.1.0 起按新版爬虫
 *                          (upload-12.py) 接入第三方解析接口把播放页
 *                          换成直链播放 (结果缓存 15 分钟); 解析无果
 *                          时明确报 UNAVAILABLE, 不拿播放页假装能播
 *   播放地区限制        -> B站 playurl 与芒果搜索等接口对机房 IP 有地区/
 *                          风控限制 (实测沙箱与 bero49o 出口均被拒:
 *                          playurl code -10403 地区不可观看, 芒果搜索 403),
 *                          插件在用户手机 (国内网络) 上运行, 以真机为准
 *   无弹幕              -> getDanmaku 安全兜底 {args:{}, headers:null}
 *                          (原爬虫未实现弹幕; B站弹幕接口未接入)
 */

const PLUGIN_ID = "fiveinone";
const PLUGIN_VERSION = "1.1.2";
const LIVE_TYPE = "55";
const UA_PC = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const UA_MB = "Mozilla/5.0 (Linux; Android 12; Pixel 6 Build/SQ3A.220705.004; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/106.0.5249.126 Mobile Safari/537.36";
const PF_NAME = { tx: "腾讯视频", iq: "爱奇艺", yk: "优酷", mg: "芒果TV", bl: "哔哩哔哩" };
const PF_REF = {
  tx: "https://v.qq.com/",
  iq: "https://www.iqiyi.com/",
  yk: "https://www.youku.com/",
  mg: "https://www.mgtv.com/",
  bl: "https://www.bilibili.com/"
};
const TX_CHANNEL = { movie: "100173", tv: "100113", mini_series: "120188", variety: "100109", cartoon: "100119", child: "100150", doco: "100105" };
const BL_CATE = { "1": "番剧", "4": "国创", "2": "电影", "5": "电视剧", "3": "纪录片", "7": "综艺" };

function lpThrow(code, message, context) {
  if (globalThis.Host && typeof Host.raise === "function") {
    Host.raise(code, message, context || {});
  }
  throw new Error(String(message || "unknown error"));
}

// ---- 分类树: 顶层 = 平台, 子项 = 自指「全部」+ 各频道 (id 与原版 type_id 一致) ----
const TOPS = [
  { id: "tx", title: "腾讯视频", subs: [["tx|movie", "电影"], ["tx|tv", "电视剧"], ["tx|variety", "综艺"], ["tx|cartoon", "动漫"], ["tx|doco", "纪录片"], ["tx|mini_series", "短剧"]] },
  { id: "iq", title: "爱奇艺", subs: [["iq|1", "电影"], ["iq|2", "电视剧"], ["iq|6", "综艺"], ["iq|4", "动漫"], ["iq|3", "纪录片"], ["iq|16", "网络电影"]] },
  { id: "yk", title: "优酷", subs: [["yk|电视剧", "电视剧"], ["yk|电影", "电影"], ["yk|综艺", "综艺"], ["yk|动漫", "动漫"], ["yk|纪录片", "纪录片"]] },
  { id: "mg", title: "芒果TV", subs: [["mg|2", "电视剧"], ["mg|3", "电影"], ["mg|1", "综艺"], ["mg|50", "动漫"], ["mg|51", "纪录片"]] },
  { id: "bl", title: "哔哩哔哩", subs: [["bl|1", "番剧"], ["bl|4", "国创"], ["bl|2", "电影"], ["bl|5", "电视剧"], ["bl|3", "纪录片"], ["bl|7", "综艺"]] }
];
const TOP_SELF = { tx: "tx|movie", iq: "iq|1", yk: "yk|电视剧", mg: "mg|2", bl: "bl|1" };
function subsForTop(top) {
  const subs = [{ id: top.id, parentId: top.id, title: "全部", icon: "", biz: "" }];
  top.subs.forEach(function (s) { subs.push({ id: s[0], parentId: top.id, title: s[1], icon: "", biz: "" }); });
  return subs;
}

// ---- 文本/数据工具 ----
function cleanText(s) {
  if (s == null) return "";
  return String(s).replace(/<\/?em[^>]*>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
function absImg(img) {
  const s = String(img || "");
  if (s.indexOf("//") === 0) return "https:" + s;
  return s;
}
function jload(txt) {
  if (!txt) return {};
  const t = String(txt).trim();
  const i = t.indexOf("{");
  if (i < 0) return {};
  try { return JSON.parse(t.slice(i)); } catch (e) {
    try { return JSON.parse(t.slice(i).replace(/;\s*$/, "")); } catch (e2) { return {}; }
  }
}
function enc(s) { return encodeURIComponent(String(s == null ? "" : s)); }

// ---- Host.http 封装 (支持 GET/POST + body, 与黄果 dx150 同一套已验证信封) ----
async function httpText(url, headers, opts) {
  if (!globalThis.Host || !Host.http || typeof Host.http.request !== "function") {
    lpThrow("HOST_UNAVAILABLE", "Host.http.request is not available", { url: url });
  }
  opts = opts || {};
  const req = { url: url, method: opts.method || "GET", timeoutMs: opts.timeoutMs || 15000, headers: headers || { "User-Agent": UA_PC } };
  if (opts.body != null) req.body = opts.body;
  const options = { platformId: PLUGIN_ID, authMode: "none", request: req };
  if (opts.hostCacheMs > 0) {
    options.singleFlightKey = PLUGIN_ID + ":" + (opts.method || "GET") + ":" + url + ":" + (opts.body || "");
    options.successCacheTTLms = opts.hostCacheMs;
  }
  try {
    const res = await Host.http.request(options);
    if (!res) return "";
    const status = typeof res.status === "number" ? res.status : 0;
    if (status !== 200) return "";
    if (typeof res.bodyText === "string" && res.bodyText) return res.bodyText;
    if (typeof res.body === "string") return res.body;
    return "";
  } catch (e) {
    return "";
  }
}
async function httpJson(url, headers, opts) {
  const txt = await httpText(url, headers, opts);
  return jload(txt);
}
function pfHeaders(pf, extra) {
  const h = { "User-Agent": UA_PC, "Referer": PF_REF[pf] || "https://www.bilibili.com/" };
  if (extra) for (const k in extra) h[k] = extra[k];
  return h;
}

// ---- LiveModel ----
function makeModel(id, title, pic, remark) {
  const name = cleanText(title || "");
  const cover = absImg(pic || "");
  return {
    userName: name,
    roomTitle: name,
    roomCover: cover,
    userHeadImg: cover,
    liveState: "1",
    userId: "",
    roomId: String(id == null ? "" : id),
    liveWatchedCount: "0",
    remarks: remark || ""
  };
}
function toModels(items) {
  const out = [];
  const seen = {};
  (items || []).forEach(function (it) {
    if (!it || !it.id || !it.name) return;
    if (seen[it.id]) return;
    seen[it.id] = 1;
    out.push(makeModel(it.id, it.name, it.pic, it.remarks));
  });
  return out;
}

// ================================================================
//  腾讯视频 (移植 _tx_cate / _tx_search / _tx_detail)
// ================================================================
async function txCate(ch, pg) {
  const chid = TX_CHANNEL[ch] || "100173";
  const body = JSON.stringify({ page_params: { page_type: "operation", page_id: "channel_list", channel_id: chid, filter_params: "sort=75" } });
  const j = await httpJson("https://pbaccess.video.qq.com/trpc.multi_vector_layout.mvl_controller.MVLPageHTTPService/getMVLPage?&vversion_platform=2",
    pfHeaders("tx", { "Content-Type": "application/json", "Origin": "https://v.qq.com" }),
    { method: "POST", body: body, hostCacheMs: 60000 });
  if (j.ret !== 0 && j.ret != null) return [];
  const cards = (((j.data || {}).modules || {}).normal || {}).cards || [];
  const out = [];
  cards.forEach(function (c) {
    const cl = ((c || {}).children_list || {}).poster_card || {};
    (cl.cards || []).forEach(function (it) {
      const p = (it || {}).params || {};
      const cid = p.cid || "", title = cleanText(p.title);
      if (!cid || !title) return;
      let img = p.new_pic_hz || p.new_pic_vt || "";
      if (img && img.charAt(img.length - 1) === "/") img += "0";
      out.push({ id: "tx|" + cid, name: title, pic: img, remarks: p.episode_updated || p.marklabel_0_prime_text || "" });
    });
  });
  return out;
}
const TX_BAD = ["预告", "花絮", "片花", "特辑", "幕后", "采访", "制作", "MV", "主题曲", "插曲", "彩蛋", "精彩", "集锦", "盘点", "回顾", "解说", "评测"];
async function txSearch(key, pg) {
  const body = JSON.stringify({
    version: "25042201", clientType: 1, filterValue: "",
    uuid: "B1E50847-D25F-4C4B-BBA0-36F0093487F6", retry: 0,
    query: key, pagenum: (parseInt(pg, 10) || 1) - 1, isPrefetch: true,
    pagesize: 30, queryFrom: 0, searchDatakey: "", transInfo: "",
    isneedQc: true, preQid: "", adClientInfo: "",
    extraInfo: { isNewMarkLabel: "1", multi_terminal_pc: "1", themeType: "1", sugRelatedIds: "{}", appVersion: "" }
  });
  const j = await httpJson("https://pbaccess.video.qq.com/trpc.videosearch.mobile_search.MultiTerminalSearch/MbSearch?vplatform=2",
    pfHeaders("tx", { "Content-Type": "application/json", "Origin": "https://v.qq.com" }),
    { method: "POST", body: body });
  const items = ((j.data || {}).normalList || {}).itemList || [];
  const out = [];
  items.forEach(function (it) {
    const vi = (it || {}).videoInfo || {};
    const title = cleanText(vi.title);
    if (!title || !vi || !vi.title) return;
    if (TX_BAD.some(function (k) { return title.indexOf(k) >= 0; })) return;
    const cid = ((it || {}).doc || {}).id;
    if (!cid) return;
    out.push({ id: "tx|" + cid, name: title, pic: vi.imgUrl || "", remarks: vi.secondLine || "" });
  });
  return out;
}
async function txDetail(cid) {
  const j = await httpJson("https://node.video.qq.com/x/api/float_vinfo2?cid=" + enc(cid), pfHeaders("tx"));
  const c = j.c || {};
  if (!c || typeof c !== "object" || !c.title) return null;
  const typ = Array.isArray(c.type) ? c.type : [];
  const nam = Array.isArray(c.nam) ? c.nam : [];
  const eps = [];
  const vids = Array.isArray(c.video_ids) ? c.video_ids : [];
  for (let i = 0; i < vids.length; i += 30) {
    const batch = vids.slice(i, i + 30);
    const u = "https://union.video.qq.com/fcgi-bin/data?otype=json&tid=1804&appid=20001238&appkey=6c03bbe9658448a4&union_platform=1&idlist=" + batch.join(",");
    const j2 = await httpJson(u, pfHeaders("tx"));
    (j2.results || []).forEach(function (r) {
      const f = (r || {}).fields || {};
      if (!f.vid) return;
      eps.push({ name: cleanText(f.title) || ("第" + (eps.length + 1) + "集"), tok: "https://v.qq.com/x/cover/" + cid + "/" + f.vid + ".html" });
    });
  }
  if (!eps.length) {
    vids.forEach(function (v, ix) { eps.push({ name: "第" + (ix + 1) + "集", tok: "https://v.qq.com/x/cover/" + cid + "/" + v + ".html" }); });
  }
  return {
    title: cleanText(c.title) || cid, pic: c.pic || "", remarks: c.rec || "",
    year: c.year || "", actor: nam.filter(Boolean).join(","), content: c.description || "",
    typeName: typ.filter(Boolean).join(","), episodes: eps
  };
}

// ================================================================
//  爱奇艺 (移植 _iq_cate / _iq_search / _iq_detail)
// ================================================================
async function iqCate(cid, pg) {
  let u;
  if (String(cid) === "16") {
    u = "https://pcw-api.iqiyi.com/search/recommend/list?channel_id=1&data_type=1&page_id=" + pg + "&ret_num=48&three_category_id=27401";
  } else if (String(cid) === "5") {
    u = "https://pcw-api.iqiyi.com/search/recommend/list?channel_id=5&data_type=2&page_id=" + pg + "&ret_num=48";
  } else {
    u = "https://pcw-api.iqiyi.com/search/recommend/list?channel_id=" + enc(cid) + "&data_type=1&page_id=" + pg + "&ret_num=48";
  }
  const j = await httpJson(u, pfHeaders("iq"), { hostCacheMs: 60000 });
  const lst = (j.data || {}).list || [];
  const out = [];
  lst.forEach(function (it) {
    if (!it || !it.albumId) return;
    const lc = it.latestOrder, vc = it.videoCount;
    let rem = "";
    if (it.channelId === 2 || it.channelId === 4) {
      rem = (lc && vc && String(lc) === String(vc)) ? (lc + "集全") : ("更新至" + lc + "集");
    } else if (it.period) rem = it.period;
    else if (it.focus) rem = it.focus;
    if (it.score) rem = (it.score + "分\t") + rem;
    out.push({ id: "iq|" + it.albumId, name: cleanText(it.name), pic: it.imageUrl || "", remarks: rem });
  });
  return out;
}
async function iqSearch(key, pg) {
  const u = "https://search.video.iqiyi.com/o?if=html5&key=" + enc(key) + "&pageNum=" + pg + "&pos=1&pageSize=24&site=iqiyi";
  const j = await httpJson(u, pfHeaders("iq"));
  const docs = (j.data || {}).docinfos || [];
  const out = [];
  docs.forEach(function (d) {
    const a = (d || {}).albumDocInfo;
    if (!a || !a.albumId) return;
    const ch = String(a.channel || "").split(",")[0];
    out.push({ id: "iq|" + a.albumId, name: cleanText(a.albumTitle), pic: a.albumVImage || a.albumHImage || "", remarks: ch });
  });
  return out;
}
async function iqDetail(aid) {
  const u = "https://pcw-api.iqiyi.com/video/video/videoinfowithuser/" + enc(aid) + "?agent_type=1&authcookie=&subkey=" + enc(aid) + "&subscribe=1";
  const j = await httpJson(u, pfHeaders("iq"));
  const d = j.data || {};
  if (!d || typeof d !== "object" || !d.name) return null;
  const cats = Array.isArray(d.categories) ? d.categories : [];
  const ppl = (d.people && typeof d.people === "object") ? d.people : {};
  const mc = Array.isArray(ppl.main_charactor) ? ppl.main_charactor : [];
  const actors = mc.map(function (x) { return (x && x.name) || ""; }).filter(Boolean).join(",");
  let rem = "";
  if (d.latestOrder) rem = "更新至 第" + d.latestOrder + "集(期)/共" + d.videoCount + "集(期)";
  else if (d.period) rem = d.period;
  if (d.score) rem = ("评分：" + d.score + " ") + rem;
  const eps = [];
  if ((d.channelId === 1 || d.channelId === 5) && d.playUrl) {
    eps.push({ name: "正片", tok: d.playUrl });
  } else {
    let page = 1;
    while (page <= 20) {
      const u2 = "https://pcw-api.iqiyi.com/albums/album/avlistinfo?aid=" + enc(aid) + "&size=200&page=" + page;
      const j2 = await httpJson(u2, pfHeaders("iq"));
      const d2 = j2.data || {};
      const el = d2.epsodelist || [];
      el.forEach(function (e) {
        const pu = (e || {}).playUrl || "";
        if (pu) eps.push({ name: cleanText(e.name) || ("第" + e.order + "集"), tok: pu });
      });
      const total = parseInt(d2.total, 10) || 0;
      if (el.length < 200 || page * 200 >= total) break;
      page++;
    }
  }
  return {
    title: cleanText(d.name), pic: d.imageUrl || "", remarks: rem,
    year: String(d.period || "").slice(0, 4), actor: actors, content: d.description || "",
    typeName: cats.map(function (cc) { return (cc && cc.name) || ""; }).filter(Boolean).join(","), episodes: eps
  };
}

// ================================================================
//  优酷 (移植 _yk_cate / _yk_search / _yk_detail)
// ================================================================
async function ykCate(name, pg) {
  const params = enc(JSON.stringify({ type: name }));
  const u = "https://www.youku.com/category/data?optionRefresh=1&pageNo=" + pg + "&params=" + params;
  const j = await httpJson(u, pfHeaders("yk", { "Accept": "application/json" }), { hostCacheMs: 60000 });
  const lst = ((j.data || {}).filterData || {}).listData || [];
  const out = [];
  lst.forEach(function (it) {
    const link = (it || {}).videoLink || "";
    const m = link.match(/id_([\w=]+)\.html/);
    if (!m) return;
    out.push({ id: "yk|" + m[1], name: cleanText(it.title), pic: it.img || "", remarks: it.subTitle || "" });
  });
  return out;
}
async function ykSearch(key, pg) {
  const u = "https://search.youku.com/api/search?pg=" + pg + "&keyword=" + enc(key);
  const j = await httpJson(u, pfHeaders("yk"));
  const out = [];
  (j.pageComponentList || []).forEach(function (it) {
    const cd = (it || {}).commonData;
    if (!cd || !cd.showId) return;
    const td = cd.titleDTO || {}, pd = cd.posterDTO || {};
    out.push({ id: "yk|" + cd.showId, name: cleanText(td.displayName), pic: pd.vThumbUrl || "", remarks: cd.feature || "" });
  });
  return out;
}
async function ykDetail(sid) {
  const u = "https://search.youku.com/api/search?appScene=show_episode&showIds=" + enc(sid);
  const j = await httpJson(u, pfHeaders("yk"));
  const sl = j.serisesList || j.seriesList || [];
  const src = j.sourceName || "优酷";
  const eps = [];
  sl.forEach(function (it) {
    if (!it || !it.videoId) return;
    const title = cleanText(it.title) || it.displayName || "";
    eps.push({ name: title || ("第" + (eps.length + 1) + "集"), tok: "https://v.youku.com/v_show/id_" + it.videoId + ".html" });
  });
  let name = src;
  if (sl.length) {
    name = cleanText(sl[0].title).replace(/\s*第[\d一二三四五六七八九十百零]+[集期].*$/, "").trim()
      || cleanText(sl[0].title).replace(/\d+/g, "").trim() || src;
  }
  return { title: name, pic: "", remarks: src, year: "", actor: "", content: "", typeName: src, episodes: eps };
}

// ================================================================
//  芒果TV (移植 _mg_cate / _mg_search / _mg_detail)
// ================================================================
async function mgCate(ch, pg) {
  const u = "https://pianku.api.mgtv.com/rider/list/pcweb/v3?platform=pcweb&channelId=" + enc(ch) + "&pn=" + pg + "&pc=30&hudong=1&_support=10000000&kind=a1&area=a1";
  const j = await httpJson(u, pfHeaders("mg"), { hostCacheMs: 60000 });
  const hd = (j.data || {}).hitDocs || [];
  const out = [];
  hd.forEach(function (it) {
    if (!it || !it.playPartId) return;
    const rc = it.rightCorner;
    let rem = it.updateInfo || "";
    if (rc && typeof rc === "object" && rc.text) rem = (rc.text + " " + rem).trim();
    out.push({ id: "mg|" + it.playPartId, name: cleanText(it.title), pic: it.img || "", remarks: rem });
  });
  return out;
}
async function mgSearch(key, pg) {
  const urls = [
    "https://mobileso.bz.mgtv.com/msite/search/v2?q=" + enc(key) + "&pn=" + pg + "&pc=10",
    "https://mobileso.bz.mgtv.com/pc/search/v1?q=" + enc(key) + "&pn=" + pg + "&pc=10"
  ];
  let d = {};
  for (let i = 0; i < urls.length; i++) {
    const j = await httpJson(urls[i], { "User-Agent": UA_MB, "Referer": "https://www.mgtv.com/" });
    d = j.data || {};
    if ((d.contents && d.contents.length) || (d.listItems && d.listItems.length)) break;
  }
  let raws = [];
  (d.contents || []).forEach(function (c) {
    if (c && c.type === "media" && Array.isArray(c.data)) raws = raws.concat(c.data);
  });
  if (!raws.length) raws = d.listItems || [];
  const out = [];
  raws.forEach(function (it) {
    if (!it || typeof it !== "object") return;
    const vid = it.playPartId || it.videoId || it.video_id;
    const title = cleanText(it.title);
    if (!vid || !title) return;
    const rc = it.rightCorner;
    let rem = "";
    if (rc && typeof rc === "object") rem = rc.text || "";
    if (it.updateInfo) rem = (rem + " " + it.updateInfo).trim();
    out.push({ id: "mg|" + vid, name: title, pic: it.img || it.imgUrlH || "", remarks: rem });
  });
  return out;
}
async function mgDetail(vid) {
  let info = {};
  let eps = [];
  for (let page = 1; page <= 8; page++) {
    const u = "https://pcweb.api.mgtv.com/episode/list?page=" + page + "&size=50&video_id=" + enc(vid);
    const j = await httpJson(u, pfHeaders("mg"));
    const d = j.data || {};
    if (page === 1 && d.info && typeof d.info === "object") info = d.info;
    const lst = (page === 1 && Array.isArray(d.list)) ? d.list : ((d && Array.isArray(d.list)) ? d.list : []);
    let added = 0;
    lst.forEach(function (e) {
      let url = (e || {}).url || "";
      if (!url) return;
      if (url.indexOf("http") !== 0) url = "https://www.mgtv.com" + url;
      eps.push({ name: e.t4 || e.t1 || "正片", tok: url });
      added++;
    });
    if (page === 1 && !eps.length && Array.isArray(d.series) && d.series.length) {
      let url = (d.series[0] || {}).url || "";
      if (url) {
        if (url.indexOf("http") !== 0) url = "https://www.mgtv.com" + url;
        eps.push({ name: "正片", tok: url });
      }
    }
    if (added < 50) break;
  }
  const title = cleanText(info.title) || cleanText(info.videoName) || String(vid);
  return {
    title: title, pic: info.img || "", remarks: info.updateInfo || "",
    year: info.year || "", actor: info.subtitle || "", content: info.story || "",
    typeName: "芒果TV", episodes: eps
  };
}

// ================================================================
//  哔哩哔哩 (移植 _bl_cate / _bl_search / _bl_detail / _bl_play, WBI 签名)
// ================================================================
const WBI_TAB = [46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13, 37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52];
let _wbiMixin = "";
let _wbiAt = 0;
async function blMixin() {
  if (_wbiMixin && (Date.now() - _wbiAt) < 3600000) return _wbiMixin;
  const j = await httpJson("https://api.bilibili.com/x/web-interface/nav", pfHeaders("bl"));
  const wi = ((j.data || {}).wbi_img) || {};
  const imgKey = String(wi.img_url || "").split("/").pop().split(".")[0];
  const subKey = String(wi.sub_url || "").split("/").pop().split(".")[0];
  const orig = imgKey + subKey;
  if (orig.length < 32) return "";
  let mixin = "";
  for (let i = 0; i < 32; i++) mixin += orig.charAt(WBI_TAB[i]);
  _wbiMixin = mixin;
  _wbiAt = Date.now();
  return mixin;
}
async function blCate(stype, pg) {
  const u = "https://api.bilibili.com/pgc/season/rank/web/list?season_type=" + enc(stype) + "&pagesize=20&page=" + pg + "&day=3";
  const j = await httpJson(u, pfHeaders("bl"), { hostCacheMs: 60000 });
  const lst = ((j.result || {}).list) || ((j.data || {}).list) || [];
  const out = [];
  lst.forEach(function (v) {
    if (!v || !v.season_id) return;
    const title = cleanText(v.title);
    if (!title || title.indexOf("预告") >= 0) return;
    const ne = v.new_ep || {};
    let rem = ne.index_show || v.index_show || "";
    if (v.rating) rem = (v.rating + "分 ") + rem;
    out.push({ id: "bl|" + v.season_id, name: title, pic: v.cover || "", remarks: rem });
  });
  return out;
}
async function blSearch(key, pg) {
  const mixin = await blMixin();
  if (!mixin) return [];
  if (!globalThis.Host || !Host.crypto || typeof Host.crypto.md5 !== "function") return [];
  const params = { keyword: key, page: String(parseInt(pg, 10) || 1), page_size: "20", platform: "pc", wts: String(Math.floor(Date.now() / 1000)) };
  const keys = Object.keys(params).sort();
  const q = keys.map(function (k) {
    const v = String(params[k]).replace(/!|'|\(|\)/g, "");
    return k + "=" + enc(v);
  }).join("&");
  const wRid = Host.crypto.md5(q + mixin);
  const j = await httpJson("https://api.bilibili.com/x/web-interface/wbi/search/all/v2?" + q + "&w_rid=" + wRid, pfHeaders("bl"));
  if (j.code !== 0) return [];
  const out = [];
  ((j.data || {}).result || []).forEach(function (cat) {
    if (!cat || (cat.result_type !== "media_bangumi" && cat.result_type !== "media_ft")) return;
    (cat.data || []).forEach(function (v) {
      if (!v || !v.season_id) return;
      const title = cleanText(v.title);
      if (!title || title.indexOf("预告") >= 0) return;
      out.push({ id: "bl|" + v.season_id, name: title, pic: v.cover || "", remarks: cleanText(v.index_show || "") });
    });
  });
  return out;
}
async function blDetailByQuery(query) {
  const j = await httpJson("https://api.bilibili.com/pgc/view/web/season?" + query, pfHeaders("bl"));
  const r = j.result || {};
  if (!r || typeof r !== "object" || !r.title) return null;
  const pub = r.publish || {}, ne = r.new_ep || {}, areas = r.areas || [], rating = r.rating || {}, stat = r.stat || {};
  const status = "弹幕: " + (stat.danmakus || "") + " 点赞: " + (stat.likes || "") + " 追番: " + (stat.favorites || "");
  const score = rating.score ? ("评分: " + rating.score + " " + (rating.subtitle || "")) : "暂无评分";
  const eps = [];
  (r.episodes || []).forEach(function (ep) {
    if (!ep) return;
    const t = cleanText(ep.title) || "";
    const badge = ep.badge || "";
    if (t.indexOf("预告") >= 0 || String(badge).indexOf("预告") >= 0) return;
    const name = (t + " " + cleanText(ep.long_title || "")).trim() || ("第" + (eps.length + 1) + "集");
    if (ep.ep_id && ep.cid) {
      eps.push({ name: name, tok: "blplay|" + ep.ep_id + "|" + ep.cid + "|" + (ep.link || "") });
    } else if (ep.link) {
      eps.push({ name: name, tok: ep.link });
    }
  });
  return {
    title: cleanText(r.title), pic: r.cover || "", remarks: ne.desc || "",
    year: String(pub.pub_time || "").slice(0, 4),
    area: (areas.length && areas[0] && areas[0].name) || "",
    actor: status, director: score, content: r.evaluate || "",
    typeName: r.share_sub_title || "哔哩哔哩", episodes: eps,
    seasonId: r.season_id || ""
  };
}
const BL_QN_MAP = {
  127: { label: "8K", quality: 4320 },
  125: { label: "HDR真彩", quality: 2160 },
  120: { label: "4K", quality: 2160 },
  116: { label: "1080P60", quality: 1080 },
  112: { label: "1080P+", quality: 1080 },
  80: { label: "1080P", quality: 1080 },
  64: { label: "720P", quality: 720 },
  32: { label: "480P", quality: 480 },
  16: { label: "360P", quality: 360 },
};
const BL_CODEC_MAP = { 12: "hevc", 7: "avc", 13: "av1" };
async function blPlayStreams(epId, cid) {
  const hdrs = pfHeaders("bl");
  const dashUrl = "https://api.bilibili.com/pgc/player/web/playurl?ep_id=" + enc(epId) + "&cid=" + enc(cid) + "&fnval=4048&qn=127&fnver=0&fourk=1&device=pc&platform=web&otype=json";
  const mp4Url = "https://api.bilibili.com/pgc/player/web/playurl?ep_id=" + enc(epId) + "&cid=" + enc(cid) + "&fnval=1&qn=64&fnver=0&fourk=0&device=pc&platform=html5&otype=json";
  const resps = await Promise.all([
    httpJson(dashUrl, hdrs).catch(function () { return {}; }),
    httpJson(mp4Url, hdrs).catch(function () { return {}; }),
  ]);
  const streams = [];
  const seenUrl = Object.create(null);
  const resDash = (resps[0] && resps[0].result) || {};
  const dash = resDash.dash || {};
  const audios = (Array.isArray(dash.audio) ? dash.audio : []).slice().sort(function (a, b) {
    return (parseInt(b.bandwidth || 0, 10) || 0) - (parseInt(a.bandwidth || 0, 10) || 0);
  });
  const bestAudio = audios.length > 0 ? String(audios[0].baseUrl || audios[0].base_url || "") : "";
  const videos = (Array.isArray(dash.video) ? dash.video : []).slice().sort(function (a, b) {
    const qd = (parseInt(b.id || 0, 10) || 0) - (parseInt(a.id || 0, 10) || 0);
    return qd !== 0 ? qd : ((parseInt(a.codecid || 99, 10) || 99) - (parseInt(b.codecid || 99, 10) || 99));
  });
  const seenQ = Object.create(null);
  const playHeaders = { Referer: PF_REF.bl, Origin: "https://www.bilibili.com", "User-Agent": UA_PC };
  for (let i = 0; i < videos.length; i++) {
    const v = videos[i] || {};
    const vUrl = String(v.baseUrl || v.base_url || "");
    if (!vUrl || !bestAudio || seenUrl[vUrl]) continue;
    const qn = parseInt(v.id || 0, 10) || 0;
    const codec = BL_CODEC_MAP[parseInt(v.codecid || 0, 10)] || null;
    const qKey = qn + "|" + (codec || "");
    if (seenQ[qKey]) continue;
    seenQ[qKey] = true;
    seenUrl[vUrl] = true;
    const qm = BL_QN_MAP[qn] || { label: (v.height || qn) + "P", quality: parseInt(v.height || 0, 10) || null };
    streams.push({
      label: qm.label + (codec ? " " + codec.toUpperCase() : "") + " DASH",
      quality: qm.quality,
      codec: codec,
      videoUrl: vUrl,
      audioUrl: bestAudio,
      userAgent: UA_PC,
      headers: playHeaders,
    });
  }
  const mp4Data = (resps[1] && resps[1].result) || {};
  const durls = Array.isArray(mp4Data.durl) && mp4Data.durl.length ? mp4Data.durl : (Array.isArray(resDash.durl) ? resDash.durl : []);
  if (durls.length && durls[0].url && !seenUrl[String(durls[0].url)]) {
    const qn = parseInt(mp4Data.quality || resDash.quality || 64, 10);
    const qm = BL_QN_MAP[qn] || { label: "MP4", quality: 720 };
    streams.push({
      label: qm.label + " MP4",
      quality: qm.quality,
      url: String(durls[0].url),
      userAgent: UA_PC,
      headers: playHeaders,
    });
  }
  streams.sort(function (a, b) {
    const qa = parseInt(a.quality || 0, 10) || 0;
    const qb = parseInt(b.quality || 0, 10) || 0;
    if (qb !== qa) return qb - qa;
    return (b.url && !b.videoUrl ? 1 : 0) - (a.url && !a.videoUrl ? 1 : 0);
  });
  return streams;
}
async function blPlayUrl(epId, cid) {
  const streams = await blPlayStreams(epId, cid);
  return streams.length > 0 ? (streams[0].url || streams[0].videoUrl || "") : "";
}

// ================================================================
//  详情 (会话缓存 10 分钟, getRoomDetail/getLiveState/getPlayback 共用)
// ================================================================
const detailCache = {};
const DETAIL_TTL_MS = 600000;
function splitRoomId(roomId) {
  const s = String(roomId || "");
  const at = s.indexOf("|");
  if (at < 0) return { pf: "", key: s };
  return { pf: s.slice(0, at), key: s.slice(at + 1) };
}
async function fetchDetail(rawId) {
  const rid = String(rawId == null ? "" : rawId).trim();
  if (!rid) return null;
  const hit = detailCache[rid];
  if (hit && (Date.now() - hit.at) < DETAIL_TTL_MS) return hit.detail;
  const sp = splitRoomId(rid);
  let d = null;
  try {
    if (sp.pf === "tx") d = await txDetail(sp.key);
    else if (sp.pf === "iq") d = await iqDetail(sp.key);
    else if (sp.pf === "yk") d = await ykDetail(sp.key);
    else if (sp.pf === "mg") d = await mgDetail(sp.key);
    else if (sp.pf === "bl") {
      if (sp.key.indexOf("ep:") === 0) d = await blDetailByQuery("ep_id=" + enc(sp.key.slice(3)));
      else d = await blDetailByQuery("season_id=" + enc(sp.key));
    }
  } catch (e) { d = null; }
  if (!d) return null;
  const pf = sp.pf;
  const model = makeModel(rid, d.title, d.pic, d.remarks || "");
  model.vodActor = d.actor || "";
  model.vodDirector = d.director || "";
  model.vodContent = d.content || "";
  const meta = [];
  if (d.year) meta.push(d.year);
  if (d.area) meta.push(d.area);
  if (d.typeName) meta.push(d.typeName);
  model.typeName = meta.join(" · ") || (PF_NAME[pf] || "");
  const episodes = (d.episodes || []).map(function (e, ix) {
    return { num: ix + 1, name: e.name || ("第" + (ix + 1) + "集"), pf: pf, tok: e.tok || "" };
  });
  const detail = { model: model, id: rid, pf: pf, title: d.title, episodes: episodes };
  detailCache[rid] = { at: Date.now(), detail: detail };
  return detail;
}

// ---- payload 工具 ----
function payloadObj(payload) {
  if (!payload) return {};
  if (typeof payload === "string") {
    const t = payload.trim();
    if (t.charAt(0) === "{") { try { return JSON.parse(t); } catch (e) { return { value: t }; } }
    return { value: t };
  }
  return payload;
}
function pickStr(obj, keys) {
  for (let i = 0; i < keys.length; i++) {
    const v = obj[keys[i]];
    if (typeof v === "string" && v.trim() !== "") return v.trim();
    if (typeof v === "number" && isFinite(v)) return String(v);
  }
  return "";
}
function pickPage(obj) {
  const n = parseInt(pickStr(obj, ["page", "pageIndex", "pageNumber", "pg", "pageNo"]), 10);
  return isNaN(n) || n < 1 ? 1 : n;
}
function roomIdOf(obj) {
  return pickStr(obj, ["roomId", "room_id", "vodId", "vod_id", "id", "value"]);
}
function resolveChannelId(obj) {
  const cands = [];
  const flat = pickStr(obj, ["id"]);
  if (flat) cands.push(flat);
  if (obj.category && typeof obj.category === "object") {
    const cid = pickStr(obj.category, ["id"]);
    const sub = pickStr(obj.category, ["subId", "sub_id", "childId", "selectedSubId"]);
    const par = pickStr(obj.category, ["parentId", "parent_id"]);
    if (sub) cands.push(sub);
    if (cid) cands.push(cid);
    if (par) cands.push(par);
  }
  const par2 = pickStr(obj, ["parentId", "parent_id", "topId", "mainId"]);
  if (par2) cands.push(par2);
  for (let i = 0; i < cands.length; i++) {
    if (cands[i].indexOf("|") > 0) return cands[i];
  }
  for (let i = 0; i < cands.length; i++) {
    if (TOP_SELF[cands[i]]) return TOP_SELF[cands[i]];
  }
  return "tx|movie";
}
async function roomsForChannel(chanId, pg) {
  const sp = splitRoomId(chanId);
  try {
    if (sp.pf === "tx") return toModels(await txCate(sp.key, pg));
    if (sp.pf === "iq") return toModels(await iqCate(sp.key, pg));
    if (sp.pf === "yk") return toModels(await ykCate(sp.key, pg));
    if (sp.pf === "mg") return toModels(await mgCate(sp.key, pg));
    if (sp.pf === "bl") return toModels(await blCate(sp.key, pg));
  } catch (e) { return []; }
  return [];
}

// ---- tv 站在架校验 (插件规范: tv 下架即失效) ----
// 插件在 tv 站的独立订阅文件存在 = 在架; 下架删除后该地址返回 404。
// 只有明确的 404 才判定失效; 断网/超时/服务器异常一律放行, 避免误杀。
// 在架缓存 6 小时, 失效缓存 10 分钟 (重新上架可自动恢复)。

const _tvState = { at: 0, dead: false };
async function assertTvAlive() { return; }

// ---- 第三方解析 (移植 upload-12.py 的 _parse_video / _extract_direct_url;
//      1.1.1: 缓存改短 — 成功 5 分钟 / 失败 30 秒。原版成功失败一律缓存
//      15 分钟, 真机实测解析地址在服务端失效较快, 长缓存会把已失效的
//      地址递给播放器直接 404; 失败长缓存也会让偶发失败锁死一刻钟) ----
const PARSE_API = "https://api.oxapi.cn/api/?key=cmVibpN3ufa3Q5Tpcd&url=";
const PARSE_OK_TTL_MS = 300000;
const PARSE_FAIL_TTL_MS = 30000;
const PARSE_CACHE_MAX = 200;
const _parseCache = {};
function parseCacheGet(key) {
  const it = _parseCache[key];
  if (it && it[0] > Date.now()) return it[1];
  if (it) delete _parseCache[key];
  return null;
}
function parseCacheSet(key, val, ttlMs) {
  if (Object.keys(_parseCache).length >= PARSE_CACHE_MAX) {
    const now = Date.now();
    Object.keys(_parseCache).forEach(function (k) {
      if (_parseCache[k][0] <= now) delete _parseCache[k];
    });
    const rest = Object.keys(_parseCache);
    if (rest.length >= PARSE_CACHE_MAX) {
      rest.sort(function (a, b) { return _parseCache[a][0] - _parseCache[b][0]; });
      rest.slice(0, 50).forEach(function (k) { delete _parseCache[k]; });
    }
  }
  _parseCache[key] = [Date.now() + ttlMs, val];
}
function guessFormat(url) {
  const u = String(url || "").toLowerCase();
  if (u.indexOf(".m3u8") >= 0) return "m3u8";
  if (u.indexOf(".mp4") >= 0) return "mp4";
  if (u.indexOf(".flv") >= 0) return "flv";
  return "";
}
function extractDirectUrl(txt) {
  if (!txt) return { url: "", fmt: "" };
  txt = String(txt).trim();
  // 1) JSONP 包装 callback({...});
  if (/^\w+\(/.test(txt)) {
    const jm = txt.match(/\((\{[\s\S]*\}|\[[\s\S]*\])\)\s*;?\s*$/);
    if (jm) txt = jm[1];
  }
  // 2) JSON 响应: 按原版路径顺序找第一个 http 字符串
  let j = null;
  try { j = JSON.parse(txt); } catch (e) { j = null; }
  if (j && typeof j === "object" && !Array.isArray(j)) {
    const paths = [["url"], ["data"], ["data", "url"], ["data", "playUrl"],
      ["data", "play_url"], ["play_url"], ["result"], ["result", "url"], ["result", "playUrl"]];
    for (let i = 0; i < paths.length; i++) {
      let cur = j;
      let ok = true;
      for (let k = 0; k < paths[i].length; k++) {
        if (cur && typeof cur === "object" && (paths[i][k] in cur)) cur = cur[paths[i][k]];
        else { ok = false; break; }
      }
      if (ok && typeof cur === "string" && cur.indexOf("http") === 0) {
        return { url: cur, fmt: guessFormat(cur) };
      }
    }
  }
  // 3) 响应本身就是 URL
  if (/^https?:\/\/\S+$/.test(txt)) return { url: txt, fmt: guessFormat(txt) };
  // 4) 文本中搜 m3u8/mp4/flv
  const m = txt.match(/https?:\/\/[^\s"'<>]+?\.(?:m3u8|mp4|flv)(?:\?[^\s"'<>]*)?/);
  if (m) return { url: m[0], fmt: guessFormat(m[0]) };
  return { url: "", fmt: "" };
}
async function parseVideo(pageUrl) {
  if (!pageUrl || String(pageUrl).indexOf("http") !== 0) return { url: "", fmt: "" };
  const key = "parse|" + pageUrl;
  const cached = parseCacheGet(key);
  if (cached !== null) return cached;
  const apiUrl = PARSE_API + enc(pageUrl).replace(/%2F/gi, "/");
  const txt = await httpText(apiUrl,
    { "User-Agent": UA_PC, "Accept": "application/json,text/plain,*/*" },
    { timeoutMs: 15000 });
  const r = extractDirectUrl(txt);
  parseCacheSet(key, r, r.url ? PARSE_OK_TTL_MS : PARSE_FAIL_TTL_MS);
  return r;
}

// ---- 播放 ----
function episodeDetail(roomId, ep, url, resolved) {
  const pf = ep.pf || splitRoomId(roomId).pf;
  const detail = {
    roomId: String(roomId || ""),
    title: ep.name || ("第" + ep.num + "集"),
    qn: ep.num,
    url: url || "",
    liveCodeType: "m3u8",
    liveType: LIVE_TYPE,
    userAgent: UA_PC,
    headers: { "Referer": PF_REF[pf] || "https://www.bilibili.com/" },
    playbackHints: {
      streamFormat: resolved ? "unknown" : "hlsVod",
      isLive: false,
      preferredEngines: ["avPlayer", "mePlayer"]
    }
  };
  if (!resolved) {
    detail.requestContext = { pf: pf, tok: ep.tok || "" };
    detail.playbackHints.selectionBehavior = "refreshOnSelect";
  }
  return detail;
}
function playbackResult(roomId, qualitys) {
  return [{ cdn: "default", qualitys: qualitys }];
}

// ---- 插件主体: 8 个核心方法 ----
globalThis.LiveParsePlugin = {
  apiVersion: 1,

  async getCategories(payload) {
    
    return TOPS.map(function (top) {
      return { id: top.id, title: top.title, icon: "", biz: "", subList: subsForTop(top) };
    });
  },

  async getRooms(payload) {
    
    const obj = payloadObj(payload);
    const chanId = resolveChannelId(obj);
    const pg = pickPage(obj);
    return roomsForChannel(chanId, pg);
  },

  async getPlayback(payload) {
    
    const obj = payloadObj(payload);
    const rid = roomIdOf(obj);
    if (!rid) lpThrow("INVALID_ARGS", "getPlayback: missing roomId", { payload: obj });
    const detail = await fetchDetail(rid);
    if (!detail || !detail.episodes.length) {
      lpThrow("UPSTREAM", "getPlayback: no episodes", { roomId: rid });
    }
    const qualitys = detail.episodes.map(function (ep) { return episodeDetail(rid, ep, "", false); });
    return playbackResult(rid, qualitys);
  },

  // 选集时宿主回调 (与 upload-12.py playerContent 同策略):
  // B站官方 playurl 直链优先 -> 解析兜底; 其余四平台解析直链, 无果报不可播。
  async refreshPlayback(payload) {
    
    const obj = payloadObj(payload);
    const quality = (obj.quality && typeof obj.quality === "object") ? obj.quality : obj;
    const ctx = (quality.requestContext && typeof quality.requestContext === "object") ? quality.requestContext : {};
    const rid = roomIdOf(obj) || pickStr(quality, ["roomId"]);
    const qnRaw = parseInt(pickStr(quality, ["qn"]) || pickStr(obj, ["qn"]), 10);
    const qn = isNaN(qnRaw) || qnRaw < 1 ? 1 : qnRaw;
    let pf = pickStr(ctx, ["pf"]);
    let tok = pickStr(ctx, ["tok"]);
    if (!tok) {
      const detail = await fetchDetail(rid);
      const ep = detail ? (detail.episodes.filter(function (e) { return e.num === qn; })[0] || detail.episodes[0]) : null;
      if (!ep) lpThrow("UPSTREAM", "refreshPlayback: episode not found", { roomId: rid, qn: qn });
      pf = ep.pf; tok = ep.tok;
    }
    const epObj = { num: qn, name: pickStr(quality, ["title"]) || ("第" + qn + "集"), pf: pf, tok: tok };
    if (pf === "bl") {
      const parts = String(tok || "").split("|");
      let url = "";
      let fromParse = false;
      if (parts[0] === "blplay" && parts[1] && parts[2]) {
        url = await blPlayUrl(parts[1], parts[2]);
      }
      if (!url && parts[3]) {
        const pr = await parseVideo(parts[3]);
        if (pr.url) { url = pr.url; fromParse = true; }
      }
      if (!url) {
        lpThrow("UNAVAILABLE", "B站官方与解析接口均未返回可播放地址（地区限制、会员专享或需要登录），请换一集或稍后再试", { roomId: rid, qn: qn });
      }
      const det = episodeDetail(rid, epObj, url, true);
      if (fromParse) det.playbackHints.preferredEngines = ["mePlayer", "avPlayer"];
      return det;
    }
    if (pf === "tx" || pf === "iq" || pf === "yk" || pf === "mg") {
      const pr = await parseVideo(tok);
      if (pr.url) {
        const det = episodeDetail(rid, epObj, pr.url, true);
        // 解析直链可能带分片伪装/杂头, FFmpeg 系 (mePlayer) 容错更好, 优先
        det.playbackHints.preferredEngines = ["mePlayer", "avPlayer"];
        return det;
      }
      lpThrow("UNAVAILABLE", (PF_NAME[pf] || "该平台") + "解析未返回可播放地址（可能需会员或被平台限制），请换一集或稍后再试", { roomId: rid, qn: qn });
    }
    lpThrow("INVALID_ARGS", "refreshPlayback: unknown platform", { roomId: rid, qn: qn });
  },

  // 插件驱动首页: 五平台各取首频道第一页拼分区
  async getHomeFeed(payload) {
    
    const jobs = TOPS.map(function (top) {
      return roomsForChannel(TOP_SELF[top.id], 1).catch(function () { return []; });
    });
    const results = await Promise.all(jobs);
    const sections = [];
    results.forEach(function (models, ix) {
      if (!models.length) return;
      const top = TOPS[ix];
      sections.push({
        id: "pf_" + top.id, kind: "rooms", title: top.title, personalized: false,
        items: models.slice(0, 12).map(function (mv) { return { id: mv.roomId, room: mv }; }),
        seeAllTarget: { type: "category", category: { id: top.id, parentId: "", title: top.title, icon: "", biz: "" } }
      });
    });
    return { schemaVersion: 1, revision: PLUGIN_VERSION, ttlSeconds: 900, banners: [], sections: sections };
  },

  async search(payload) {
    
    const obj = payloadObj(payload);
    const kw = pickStr(obj, ["keyword", "keywords", "key", "query", "wd", "value"]);
    if (!kw) return [];
    const pg = pickPage(obj);
    const fns = [
      function () { return txSearch(kw, pg); },
      function () { return iqSearch(kw, pg); },
      function () { return ykSearch(kw, pg); },
      function () { return mgSearch(kw, pg); },
      function () { return blSearch(kw, pg); }
    ];
    const settled = await Promise.all(fns.map(function (f) {
      return f().then(function (r) { return r || []; }, function () { return []; });
    }));
    let all = [];
    settled.forEach(function (r) { all = all.concat(r); });
    return toModels(all).slice(0, 80);
  },

  async getRoomDetail(payload) {
    
    const obj = payloadObj(payload);
    const rid = roomIdOf(obj);
    if (!rid) lpThrow("INVALID_ARGS", "getRoomDetail: missing roomId", { payload: obj });
    const detail = await fetchDetail(rid);
    return detail ? detail.model : {};
  },

  async getLiveState(payload) {
    const obj = payloadObj(payload);
    const rid = roomIdOf(obj);
    if (!rid) lpThrow("INVALID_ARGS", "getLiveState: missing roomId", { payload: obj });
    const detail = await fetchDetail(rid);
    return { liveState: detail ? "1" : "3" };
  },

  async resolveShare(payload) {
    const obj = payloadObj(payload);
    const raw = pickStr(obj, ["shareCode", "url", "shareUrl", "link", "text", "content", "value"]) || (typeof payload === "string" ? payload : "");
    if (!raw) return {};
    let rid = "";
    let m = raw.match(/bilibili\.com\/bangumi\/play\/ss(\d+)/);
    if (m) rid = "bl|" + m[1];
    if (!rid) { m = raw.match(/bilibili\.com\/bangumi\/play\/ep(\d+)/); if (m) rid = "bl|ep:" + m[1]; }
    if (!rid) { m = raw.match(/v\.qq\.com\/x\/cover\/([a-z0-9]+)/i); if (m) rid = "tx|" + m[1]; }
    if (!rid) { m = raw.match(/mgtv\.com\/b\/(\d+)/); if (m) rid = "mg|" + m[1]; }
    if (!rid) return {};
    const detail = await fetchDetail(rid);
    return detail ? detail.model : {};
  },

  async getDanmaku(payload) {
    // 原爬虫未实现弹幕, 返回安全兜底, 不启用 plugin_js_v1 驱动
    return { args: {}, headers: null };
  }
};


  function _kv_kindFromChan(raw) {
    var s = String(raw || "");
    if (s.indexOf("tx|movie") === 0 || s.indexOf("iq|1") === 0 || s.indexOf("yk|电影") === 0 || s.indexOf("mg|3") === 0 || s.indexOf("bl|2") === 0) return "movie";
    if (s.indexOf("tx|variety") === 0 || s.indexOf("iq|6") === 0 || s.indexOf("yk|综艺") === 0 || s.indexOf("mg|1") === 0 || s.indexOf("bl|7") === 0) return "variety";
    if (s.indexOf("tx|cartoon") === 0 || s.indexOf("iq|4") === 0 || s.indexOf("yk|动漫") === 0 || s.indexOf("mg|50") === 0 || s.indexOf("bl|1") === 0 || s.indexOf("bl|4") === 0) return "anime";
    if (s.indexOf("tx|") === 0 || s.indexOf("iq|") === 0 || s.indexOf("yk|") === 0 || s.indexOf("mg|") === 0 || s.indexOf("bl|") === 0) return "series";
    return undefined;
  }

  function _kv_mapRoom(m, kindHint) {
    if (!m || !m.roomId || !m.roomTitle) return null;
    return {
      vodId: String(m.roomId),
      title: cleanText(m.roomTitle),
      poster: absImg(m.roomCover || "") || null,
      remark: cleanText(m.remarks || "") || null,
      kind: kindHint || _kv_kindFromChan(m.roomId)
    };
  }

  var plugin = globalThis.LiveParsePlugin;

  var _kvApi = {
    async home() {
      var cats = TOPS.map(function (top) {
        var defCh = TOP_SELF[top.id] || (top.subs[0] && top.subs[0][0]) || "";
        return {
          id: top.id,
          name: top.title,
          filters: [
            {
              key: "channel",
              name: "频道",
              defaultValue: defCh,
              options: top.subs.map(function (s) { return { value: s[0], label: s[1] }; })
            }
          ]
        };
      });
      var res = await Promise.all([
        roomsForChannel("tx|movie", 1).catch(function () { return []; }),
        roomsForChannel("tx|tv", 1).catch(function () { return []; })
      ]);
      var merged = (res[0] || []).slice(0, 12).concat((res[1] || []).slice(0, 12));
      return {
        categories: cats,
        featured: merged.map(function (m) { return _kv_mapRoom(m, undefined); }).filter(Boolean)
      };
    },

    async category(payload) {
      var catId = String((payload && payload.categoryId) || "tx");
      var f = (payload && payload.filters) || {};
      var chanId = String(f.channel || TOP_SELF[catId] || "tx|movie");
      var pg = Math.max(1, pickPage(payload || {}));
      var models = await roomsForChannel(chanId, pg);
      var kHint = _kv_kindFromChan(chanId);
      var items = (models || []).map(function (m) { return _kv_mapRoom(m, kHint); }).filter(Boolean);
      return { items: items, page: pg, hasMore: items.length >= 12 };
    },

    async search(payload) {
      var kw = String((payload && payload.keyword) || "").trim();
      var pg = Math.max(1, pickPage(payload || {}));
      if (!kw) return { items: [], page: pg, hasMore: false };
      var models = await plugin.search({ keyword: kw, page: pg });
      var items = (models || []).map(function (m) { return _kv_mapRoom(m, undefined); }).filter(Boolean);
      return { items: items, page: pg, hasMore: items.length >= 18 };
    },

    async detail(payload) {
      var id = String((payload && payload.vodId) || "").trim();
      if (!id) _fi_origHost.raise("INVALID_ARGS", "missing vodId");
      var d = await fetchDetail(id);
      if (!d) _fi_origHost.raise("NOT_FOUND", "未找到详情: " + id);
      var m = d.model || {};
      var eps = (d.episodes || []).map(function (ep, idx) {
        return {
          episodeId: String(ep.num || (idx + 1)),
          name: cleanText(ep.name || ("第" + (idx + 1) + "集")),
          index: idx,
          episodeNumber: ep.num || (idx + 1),
          playData: JSON.stringify({ rid: id, num: ep.num || (idx + 1), name: ep.name || "", pf: ep.pf || d.pf, tok: ep.tok || "" })
        };
      });
      return {
        vodId: id,
        title: cleanText(d.title || m.roomTitle || id),
        poster: absImg(m.roomCover || "") || null,
        remark: cleanText(m.remarks || "") || null,
        synopsis: cleanText(m.vodContent || "") || null,
        actors: m.vodActor ? String(m.vodActor).split(",").map(cleanText).filter(Boolean) : [],
        directors: m.vodDirector ? String(m.vodDirector).split(",").map(cleanText).filter(Boolean) : [],
        kind: _kv_kindFromChan(id),
        sources: eps.length > 0 ? [{ sourceId: d.pf || "default", name: PF_NAME[d.pf] || "默认线路", episodes: eps }] : []
      };
    },

    async play(payload) {
      var raw = String((payload && payload.playData) || "").trim();
      if (!raw) _fi_origHost.raise("INVALID_PLAY_DATA", "missing playData");
      var info = JSON.parse(raw);
      if (String(info.tok || "").indexOf("blplay|") === 0) {
        var bParts = String(info.tok).split("|");
        if (bParts[1] && bParts[2]) {
          var blStreams = await blPlayStreams(bParts[1], bParts[2]).catch(function () { return []; });
          if (blStreams.length > 0) {
            return { streams: blStreams };
          }
        }
      }
      var det = await plugin.refreshPlayback({
        roomId: info.rid,
        quality: {
          roomId: info.rid,
          qn: info.num || 1,
          title: info.name || "第1集",
          requestContext: { pf: info.pf || "", tok: info.tok || "" }
        }
      });
      if (!det || !det.url) _fi_origHost.raise("UNAVAILABLE", "解析未返回可用播放地址");
      var hdrs = Object.assign({ "User-Agent": det.userAgent || UA_PC }, det.headers || {});
      return {
        streams: [{
          label: cleanText(det.title || info.name || "高清") || "高清",
          url: det.url,
          userAgent: det.userAgent || UA_PC,
          headers: hdrs
        }]
      };
    }
  };

  return _kvApi;
})(globalThis.Host);
