// Ported from kanju47 -> Kinovox script_js (QuickJS Sandbox)
(function () {
  async function _kj_hostHttpRequest(input) {
    var inner = (input && input.request && typeof input.request === "object") ? input.request : (input || {});
    var hdrs = Object.assign({}, inner.headers || {});
    var flat = {
      url: String(inner.url || ""),
      method: inner.method || "GET",
      headers: hdrs,
      timeout: Math.max(5, Math.ceil((inner.timeoutMs || 15000) / 1000)),
      insecureTls: true
    };
    if (inner.body !== undefined) flat.body = inner.body;
    var res = await Host.http.request(flat);
    if (res && typeof res === "object") {
      if (res.status === undefined && res.statusCode !== undefined) res.status = res.statusCode;
      if (Array.isArray(res.setCookieHeaders) && res.setCookieHeaders.length && !(res.headers && res.headers["set-cookie"])) {
        res.headers = Object.assign({}, res.headers || {}, { "set-cookie": res.setCookieHeaders.join(", ") });
      }
    }
    return res;
  }

"use strict";
/* 看剧AI (kanju47.com) — LiveParse / AngelLive 纯 JS 插件
 * 站方 JSON API 需 HMAC-SHA256 签名头 (method\npath+query\nts\nnonce),
 * 密钥与站方公开前端一致; 宿主只有 md5, 故内嵌纯 JS SHA-256/HMAC。
 * 播放: 详情给每集 token -> GET /v1/playback/resolve/{token} 拿线路表 ->
 * 官方等 parse 线路为 resolve:// 票据, 需游客会话 (POST /v1/users/anonymous
 * 种 cookie) 后 POST /v1/playback/resolve-line 换签发地址; 其余为直连 m3u8。
 * 短剧模式 (qualityList): 一集一条 quality, 首集在 getPlayback 时预解析,
 * 其余 selectionBehavior=refreshOnSelect, 点选时 refreshPlayback 现解析。
 */
const PLUGIN_ID = "kanju47";
const PLUGIN_VERSION = "1.0.0";
const LIVE_TYPE = "70";
const HOST_BASE = "https://kanju47.com";
const SIGN_KEY = "557d0e4ae929f438da6bd84412374e6086b8af09b3fed54bf22601d5bf8c54a0";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const CLIENT_HEADERS = {
  "x-ai-movie-client-name": "dianyingtiantang-frontend",
  "x-ai-movie-client-version": "1.0.0",
  "x-ai-movie-build-version": "dianyingtiantang-v2026.11.22.1-default-directory-58ace940bd21-web",
  "x-ai-movie-protocol-version": "2026-07-05.library-v2.playback-v1"
};
const TOPS = [
  { id: "updates", title: "最近更新", genres: [] },
  { id: "movie", title: "电影", genres: ["喜剧", "爱情", "动作", "犯罪", "科幻", "奇幻", "冒险", "灾难", "恐怖", "惊悚", "剧情", "战争", "歌舞", "经典"] },
  { id: "series", title: "电视剧", genres: ["偶像", "爱情", "言情", "古装", "历史", "玄幻", "谍战", "历险", "都市", "科幻", "军旅", "喜剧", "武侠", "江湖"] },
  { id: "anime", title: "动漫", genres: ["热血", "格斗", "机战", "少女", "竞技", "科幻", "魔幻", "爆笑", "推理", "冒险", "恋爱", "校园", "治愈", "泡面"] },
  { id: "variety", title: "综艺", genres: ["真人秀", "选秀", "网综", "脱口秀", "搞笑", "竞技", "情感", "访谈", "演唱会", "晚会", "其它"] },
  { id: "short_drama", title: "短剧", genres: ["真人剧", "偶像", "爱情", "言情", "古装", "历史", "玄幻", "谍战", "都市", "历险", "科幻", "军旅", "喜剧"] }
];
const KIND_IDS = {};
TOPS.forEach(function (k) { KIND_IDS[k.id] = 1; });

// ---------------- 纯 JS SHA-256 / HMAC-SHA256 ----------------
function utf8Bytes(str) {
  const out = [];
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    let cp = s.charCodeAt(i);
    if (cp < 0x80) { out.push(cp); continue; }
    if (cp < 0x800) { out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f)); continue; }
    if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < s.length) {
      const lo = s.charCodeAt(i + 1);
      if (lo >= 0xdc00 && lo <= 0xdfff) {
        cp = 0x10000 + ((cp - 0xd800) << 10) + (lo - 0xdc00);
        i++;
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
        continue;
      }
    }
    out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
  }
  return out;
}
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];
function sha256Bytes(msgBytes) {
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bytes = msgBytes.slice();
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  // 64 位长度 (消息很短, 高 32 位为 0)
  bytes.push(0, 0, 0, 0, (bitLen >>> 24) & 0xff, (bitLen >>> 16) & 0xff, (bitLen >>> 8) & 0xff, bitLen & 0xff);
  const w = new Array(64);
  function rotr(x, n) { return ((x >>> n) | (x << (32 - n))) | 0; }
  for (let off = 0; off < bytes.length; off += 64) {
    for (let t = 0; t < 16; t++) {
      w[t] = ((bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) | (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3]) | 0;
    }
    for (let t = 16; t < 64; t++) {
      const s0 = (rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)) | 0;
      const s1 = (rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)) | 0;
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let t = 0; t < 64; t++) {
      const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) | 0;
      const ch = ((e & f) ^ (~e & g)) | 0;
      const t1 = (h + S1 + ch + SHA256_K[t] + w[t]) | 0;
      const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) | 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) | 0;
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  const out = [];
  H.forEach(function (x) {
    out.push((x >>> 24) & 0xff, (x >>> 16) & 0xff, (x >>> 8) & 0xff, x & 0xff);
  });
  return out;
}
function bytesToHex(bytes) {
  let s = "";
  bytes.forEach(function (b) { s += (b < 16 ? "0" : "") + b.toString(16); });
  return s;
}
function sha256Hex(str) { return bytesToHex(sha256Bytes(utf8Bytes(str))); }
function hmacSha256Hex(keyStr, msgStr) {
  let key = utf8Bytes(keyStr);
  if (key.length > 64) key = sha256Bytes(key);
  while (key.length < 64) key.push(0);
  const ipad = key.map(function (b) { return b ^ 0x36; });
  const opad = key.map(function (b) { return b ^ 0x5c; });
  const inner = sha256Bytes(ipad.concat(utf8Bytes(msgStr)));
  return bytesToHex(sha256Bytes(opad.concat(inner)));
}
function makeNonce() {
  let s = "";
  const seed = Date.now() * 2654435761 % 4294967296;
  for (let i = 0; i < 32; i++) {
    const v = Math.floor(Math.abs(Math.sin(seed + i * 97.13 + Math.random() * 1000)) * 16) % 16;
    s += "0123456789abcdef".charAt(v);
  }
  return s;
}


// ---------------- 基础工具 / Host.http ----------------
function lpThrow(code, message, context) {
  if (globalThis.Host && typeof Host.raise === "function") Host.raise(code, message, context || {});
  throw new Error(String(message || "unknown error"));
}
function cleanText(s) {
  if (s == null) return "";
  return String(s).replace(/ /g, " ").replace(/\s+/g, " ").replace(/\$/g, " ").replace(/#/g, " ").trim();
}
function payloadObj(payload) {
  if (!payload) return {};
  if (typeof payload === "string") {
    const t = payload.trim();
    if (t.charAt(0) === "{") { try { return JSON.parse(t); } catch (e) { return { value: t }; } }
    return { value: t };
  }
  return payload;
}
function pickScalar(v) {
  if (typeof v === "string" && v.trim() !== "") return v.trim();
  if (typeof v === "number" && isFinite(v)) return String(v);
  return "";
}
function pickStr(obj, keys) {
  for (let i = 0; i < keys.length; i++) {
    const s = pickScalar(obj[keys[i]]);
    if (s) return s;
  }
  return "";
}
function pickPage(obj) {
  const n = parseInt(pickStr(obj, ["page", "pageIndex", "pageNumber", "pg", "pageNo"]), 10);
  return isNaN(n) || n < 1 ? 1 : n;
}
function roomIdOf(obj) {
  let s = pickStr(obj, ["roomId", "room_id", "vodId", "vod_id"]);
  if (s) return s;
  if (typeof obj.id === "string" || typeof obj.id === "number") return pickScalar(obj.id);
  return pickStr(obj, ["value"]);
}
function headerValue(headers, name) {
  if (!headers || typeof headers !== "object") return "";
  const want = name.toLowerCase();
  const keys = Object.keys(headers);
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].toLowerCase() === want) {
      const v = headers[keys[i]];
      if (Array.isArray(v)) return v.join(", ");
      return String(v == null ? "" : v);
    }
  }
  return "";
}
async function httpRequest(reqObj) {
  if (!globalThis.Host || !Host.http || typeof Host.http.request !== "function") {
    lpThrow("HOST_UNAVAILABLE", "Host.http.request is not available", {});
  }
  try {
    const res = await _kj_hostHttpRequest({
      platformId: PLUGIN_ID,
      authMode: "none",
      request: reqObj
    });
    if (!res) return { status: 0, text: "", headers: {} };
    const status = typeof res.status === "number" ? res.status : 0;
    let text = "";
    if (typeof res.bodyText === "string" && res.bodyText) text = res.bodyText;
    else if (typeof res.body === "string") text = res.body;
    return { status: status, text: text, headers: res.headers || {} };
  } catch (e) {
    return { status: 0, text: "", headers: {} };
  }
}

// ---------------- 签名 API (含游客会话 cookie) ----------------
let sessionCookie = "";
function captureCookie(headers) {
  const sc = headerValue(headers, "set-cookie");
  if (!sc) return;
  const m = sc.match(/ai_movie_session=[^;,]+/);
  if (m) sessionCookie = m[0];
}
async function apiCall(method, pathQuery, bodyObj) {
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ts = String(Date.now());
    const nonce = makeNonce();
    const msg = method + "\n" + pathQuery + "\n" + ts + "\n" + nonce;
    const headers = {
      "User-Agent": UA,
      "Accept": "application/json",
      "x-ai-movie-timestamp": ts,
      "x-ai-movie-nonce": nonce,
      "x-ai-movie-signature": hmacSha256Hex(SIGN_KEY, msg)
    };
    Object.keys(CLIENT_HEADERS).forEach(function (k) { headers[k] = CLIENT_HEADERS[k]; });
    if (sessionCookie) headers["Cookie"] = sessionCookie;
    const reqObj = { url: HOST_BASE + pathQuery, method: method, headers: headers, timeoutMs: 20000 };
    if (bodyObj !== undefined && bodyObj !== null) {
      headers["Content-Type"] = "application/json";
      reqObj.body = JSON.stringify(bodyObj);
    }
    const r = await httpRequest(reqObj);
    captureCookie(r.headers);
    if (r.status >= 200 && r.status < 300 && r.text) {
      try { return JSON.parse(r.text); } catch (e) { return {}; }
    }
    if (r.status === 0 && r.text) {
      try { return JSON.parse(r.text); } catch (e) { /* fallthrough */ }
    }
    lastErr = new Error("HTTP " + r.status);
    lastErr.status = r.status;
  }
  throw lastErr || new Error("request failed");
}
function apiGet(pathQuery) { return apiCall("GET", pathQuery); }
function apiPost(pathQuery, obj) { return apiCall("POST", pathQuery, obj); }
async function ensureSession() {
  if (sessionCookie) return true;
  try {
    await apiPost("/v1/users/anonymous", { anonymous_id: "anon_" + makeNonce().slice(0, 24) });
  } catch (e) { /* 无会话时 parse 线路可能 401, 直连线路仍可用 */ }
  return !!sessionCookie;
}

// ---------------- 数据整形 ----------------
function fixPic(p) {
  p = String(p || "");
  if (p.indexOf("//") === 0) p = "https:" + p;
  return p;
}
function cardToRoom(c) {
  if (!c || typeof c !== "object") return null;
  const id = pickScalar(c.id);
  if (!id) return null;
  const title = cleanText(c.title || c.normalized_title || "");
  if (!title) return null;
  const genres = Array.isArray(c.genres) ? c.genres : [];
  const remarksBits = [];
  const rk = cleanText(c.remarks || c.badge || "");
  if (rk) remarksBits.push(rk);
  if (c.year) remarksBits.push(String(c.year));
  const area = cleanText(c.area || "");
  if (area) remarksBits.push(area);
  return {
    userName: cleanText(genres[0] || "") || "看剧AI",
    roomTitle: title,
    roomCover: fixPic(c.poster_url || c.backdrop_url || ""),
    userHeadImg: "",
    liveState: "1",
    userId: "",
    roomId: id,
    liveWatchedCount: "0",
    remarks: remarksBits.join(" · ")
  };
}
function cardsToRooms(arr) {
  const out = [];
  (arr || []).forEach(function (c) {
    const r = cardToRoom(c);
    if (r) out.push(r);
  });
  return out;
}

// 分类解析: 顶层 id = kind 本身 (全部/默认最热); 子分类:
// "<kind>@new" = 最新更新排序; "<kind>@<genre>" = 该 kind 的 genre 筛选。
// "updates" 顶层 = 跨类最新 (sort=updated_desc, 不带 kind)。
function resolveBrowse(obj) {
  const cands = [];
  const flat = pickScalar(obj.id);
  if (flat) cands.push(flat);
  if (obj.category && typeof obj.category === "object") {
    const cid = pickScalar(obj.category.id);
    if (cid) cands.push(cid);
  }
  const parent = pickStr(obj, ["parentId", "parent_id"]);
  if (parent) cands.push(parent);
  for (let i = 0; i < cands.length; i++) {
    const raw = cands[i];
    const at = raw.indexOf("@");
    if (at > 0) {
      const kind = raw.slice(0, at);
      const sub = raw.slice(at + 1);
      if (KIND_IDS[kind] && kind !== "updates") {
        if (sub === "new") return { kind: kind, sort: "updated_desc" };
        if (sub) return { kind: kind, genre: sub };
      }
    }
    if (raw === "updates") return { sort: "updated_desc" };
    if (KIND_IDS[raw]) return { kind: raw };
  }
  return { sort: "updated_desc" };
}

// ---------------- 详情 (含分集分页, 10 分钟缓存) ----------------
const detailCache = {};
async function fetchDetail(roomId) {
  const hit = detailCache[roomId];
  if (hit && Date.now() - hit.at < 600000) return hit.data;
  const j = await apiGet("/v1/catalog/" + encodeURIComponent(roomId));
  const card = (j && typeof j === "object" && j.card) ? j.card : (j || {});
  let eps = Array.isArray(card.episodes) ? card.episodes.slice() : [];
  const need = parseInt(card.episode_count || card.total_episode_count || 0, 10) || 0;
  let guard = 0;
  while (need > eps.length && guard < 20) {
    guard++;
    const ej = await apiGet("/v1/catalog/" + encodeURIComponent(roomId) +
      "/episodes?limit=48&offset=" + eps.length);
    const arr = (ej && Array.isArray(ej.episodes)) ? ej.episodes : [];
    if (!arr.length) break;
    eps = eps.concat(arr);
    const p = (ej && ej.episode_pagination) || {};
    if (!p.has_more) break;
  }
  const data = { card: card, episodes: eps };
  detailCache[roomId] = { at: Date.now(), data: data };
  return data;
}
function episodeTitle(e, idx) {
  const t = cleanText((e && (e.title || e.display_name)) || "");
  if (t) return t;
  return "第" + (idx + 1) + "集";
}

// ---------------- 播放解析 ----------------
function rankLines(lines) {
  return lines.map(function (o, i) { return { o: o, i: i }; }).sort(function (a, b) {
    function rank(o) {
      const label = String(o.label || "");
      const pid = String(o.provider_id || "");
      const official = (label.indexOf("官方") >= 0) || pid.indexOf("official") === 0;
      const parse = o.resolve_mode === "parse" || String(o.url || "").indexOf("resolve://") === 0;
      return (official || parse ? 0 : 2) + (label.toUpperCase().indexOf("4K") >= 0 ? 0 : 1);
    }
    const d = rank(a.o) - rank(b.o);
    return d !== 0 ? d : (a.i - b.i);
  }).map(function (x) { return x.o; });
}
function isMediaUrl(u) {
  // 换址结果若是图片/封面地址不能当播放地址 (片帝踩过)
  if (!u || typeof u !== "string" || u.indexOf("http") !== 0) return false;
  const path = u.split("?")[0].toLowerCase();
  if (/\.(jpg|jpeg|png|webp|gif|bmp|image)$/.test(path)) return false;
  if (path.indexOf("~tplv-") >= 0) return false;
  return true;
}
function lineUrlFromResolveResponse(r) {
  if (!r || typeof r !== "object") return "";
  const cands = [r.line, r.data && r.data.line, r, r.data];
  for (let i = 0; i < cands.length; i++) {
    const c = cands[i];
    if (c && typeof c === "object" && typeof c.url === "string" && isMediaUrl(c.url)) return c.url;
  }
  return "";
}
function parseQualityNum(raw) {
  const s = String(raw || "").toUpperCase();
  if (/4K|2160/.test(s)) return 2160;
  if (/2K|1440/.test(s)) return 1440;
  if (/1080|蓝光|超清|原画/.test(s)) return 1080;
  if (/720|高清/.test(s)) return 720;
  if (/480|标清/.test(s)) return 480;
  if (/360|流畅/.test(s)) return 360;
  return null;
}
async function resolveEpisodeStreams(token) {
  const j = await apiGet("/v1/playback/resolve/" + encodeURIComponent(token));
  const raw = (j && Array.isArray(j.line_options)) ? j.line_options : [];
  const lines = raw.filter(function (x) { return x && typeof x === "object" && x.url; });
  if (!lines.length) lpThrow("NOT_FOUND", "该集暂无播放线路", {});
  const ordered = rankLines(lines);
  const streams = [];
  const seenUrl = Object.create(null);
  let resolveCount = 0;
  let directCount = 0;
  for (let i = 0; i < ordered.length; i++) {
    const ln = ordered[i];
    const url = String(ln.url || "");
    const labelBase = cleanText(ln.label || ln.name || "");
    const qBase = parseQualityNum(ln.quality || labelBase);
    try {
      if (url.indexOf("resolve://") === 0) {
        if (resolveCount >= 2) continue;
        await ensureSession();
        const ticket = url.slice("resolve://".length);
        const r = await apiPost("/v1/playback/resolve-line?view=compact", { ticket: ticket });
        const play = lineUrlFromResolveResponse(r);
        if (play && !seenUrl[play]) {
          seenUrl[play] = true;
          resolveCount += 1;
          const rLine = (r && (r.line || (r.data && r.data.line) || r.data || r)) || {};
          const lbl = cleanText(rLine.label || labelBase) || ("官方线路 " + resolveCount);
          const qn = parseQualityNum(rLine.quality || lbl) || qBase;
          streams.push({ label: lbl, quality: qn, url: play, official: 1 });
        }
      } else if (url.indexOf("http") === 0 && isMediaUrl(url) && !seenUrl[url]) {
        if (directCount >= 4) continue;
        seenUrl[url] = true;
        directCount += 1;
        streams.push({
          label: labelBase || ("备用线路 " + directCount),
          quality: qBase,
          url: url,
          official: 0,
        });
      }
    } catch (e) { /* 换下一条线路 */ }
  }
  if (!streams.length) lpThrow("UPSTREAM", "所有线路均解析失败, 请稍后重试", {});
  streams.sort(function (a, b) {
    const qa = parseInt(a.quality || 0, 10) || 0;
    const qb = parseInt(b.quality || 0, 10) || 0;
    if (qb !== qa) return qb - qa;
    return b.official - a.official;
  });
  return streams.map(function (s) {
    const item = {
      label: s.label,
      url: s.url,
      userAgent: UA,
      headers: { "User-Agent": UA, Referer: HOST_BASE + "/" },
    };
    if (s.quality) item.quality = s.quality;
    return item;
  });
}
async function resolveEpisodeUrl(token) {
  const streams = await resolveEpisodeStreams(token);
  return streams.length ? streams[0].url : "";
}
function episodeQuality(roomId, e, idx, url) {
  return {
    roomId: roomId,
    title: "选集 · " + episodeTitle(e, idx),
    qn: idx + 1,
    url: url || "",
    liveCodeType: "m3u8",
    liveType: LIVE_TYPE,
    userAgent: UA,
    requestContext: { token: String(e.token || ""), ep: String(idx + 1) },
    playbackHints: {
      isLive: false,
      streamFormat: "hlsVod",
      selectionBehavior: "refreshOnSelect",
      preferredEngines: ["mePlayer", "avPlayer"]
    }
  };
}

// ---------------- tv 站在架校验 (插件规范: tv 下架即失效) ----------------

const _tvState = { at: 0, dead: false };
async function assertTvAlive() {
  const now = Date.now();
  const ttl = _tvState.dead ? 600000 : 21600000;
  if (_tvState.at && now - _tvState.at < ttl) {
    if (_tvState.dead) lpThrow("UNAVAILABLE", "插件失效 来自官方TG群: @tgzby", {});
    return;
  }
  const r = await httpRequest({ url: TV_STATUS_URL, method: "GET", headers: { "User-Agent": UA }, timeoutMs: 8000 });
  _tvState.at = now;
  _tvState.dead = r.status === 404;
  if (_tvState.dead) lpThrow("UNAVAILABLE", "插件失效 来自官方TG群: @tgzby", {});
}

// ---------------- 插件主体 ----------------


  function _kv_mapKind(rawKind, catId) {
    var k = String(rawKind || catId || "").toLowerCase();
    if (k === "short_drama" || k === "shortdrama") return "short_drama";
    if (k === "movie") return "movie";
    if (k === "series" || k === "tv") return "series";
    if (k === "anime") return "anime";
    if (k === "variety") return "variety";
    return undefined;
  }

  function _kv_mapCard(c, catId) {
    if (!c || typeof c !== "object") return null;
    var id = pickScalar(c.id);
    var title = cleanText(c.title || c.normalized_title || "");
    if (!id || !title) return null;
    var kd = _kv_mapKind(c.content_kind || c.kind, catId);
    return {
      vodId: id,
      title: title,
      poster: fixPic(c.poster_url || c.backdrop_url || "") || null,
      remark: cleanText(c.remarks || c.episode_progress_text || c.badge || "") || null,
      year: c.year ? Number(c.year) : null,
      region: cleanText(c.area || "") || null,
      genres: Array.isArray(c.genres) ? c.genres.map(String) : [],
      kind: kd,
      orientation: kd === "short_drama" ? "portrait" : undefined
    };
  }

  globalThis.KinovoxVod = {
    async home() {
      var cats = TOPS.filter(function (t) { return t.id !== "updates"; }).map(function (k) {
        var filters = [];
        if (k.genres && k.genres.length) {
          filters.push({
            key: "genre",
            name: "类型",
            defaultValue: "",
            options: [{ value: "", label: "全部" }].concat(k.genres.map(function (g) { return { value: g, label: g }; }))
          });
        }
        filters.push({
          key: "sort",
          name: "排序",
          defaultValue: "",
          options: [{ value: "", label: "热门" }, { value: "updated_desc", label: "最新" }]
        });
        return { id: k.id, name: k.title, filters: filters };
      });
      var j = await apiGet("/v1/feed/home");
      var secs = (j && Array.isArray(j.sections)) ? j.sections : [];
      var cards = [];
      for (var i = 0; i < secs.length; i++) {
        if (secs[i] && Array.isArray(secs[i].cards) && secs[i].cards.length) {
          cards = secs[i].cards;
          if (secs[i].id === "feed_sec_everyone_watching" || secs[i].type === "trend") break;
        }
      }
      return {
        categories: cats,
        featured: cards.map(function (c) { return _kv_mapCard(c, ""); }).filter(Boolean)
      };
    },

    async category(payload) {
      var catId = String((payload && payload.categoryId) || "movie");
      var f = (payload && payload.filters) || {};
      var pg = Math.max(1, pickPage(payload || {}));
      var q = "?page=" + pg + "&limit=20&kind=" + encodeURIComponent(catId);
      if (f.genre) q += "&genre=" + encodeURIComponent(String(f.genre));
      if (f.sort) q += "&sort=" + encodeURIComponent(String(f.sort));
      var j = await apiGet("/v1/browse/catalog" + q);
      var items = ((j && j.cards) || []).map(function (c) { return _kv_mapCard(c, catId); }).filter(Boolean);
      return { items: items, page: pg, hasMore: items.length >= 18 };
    },

    async search(payload) {
      var kw = String((payload && payload.keyword) || "").trim();
      var pg = Math.max(1, pickPage(payload || {}));
      if (!kw) return { items: [], page: pg, hasMore: false };
      var j = await apiGet("/v1/browse/catalog?q=" + encodeURIComponent(kw) + "&page=" + pg + "&limit=20");
      var items = ((j && j.cards) || []).map(function (c) { return _kv_mapCard(c, ""); }).filter(Boolean);
      return { items: items, page: pg, hasMore: items.length >= 18 };
    },

    async detail(payload) {
      var id = String((payload && payload.vodId) || "").trim();
      if (!id) Host.raise("INVALID_ARGS", "missing vodId");
      var d = await fetchDetail(id);
      var card = d.card || {};
      var kd = _kv_mapKind(card.content_kind || card.kind, "");
      var eps = (d.episodes || []).filter(function (e) { return e && e.token; }).map(function (e, idx) {
        return {
          episodeId: String(e.token),
          name: episodeTitle(e, idx),
          index: idx,
          episodeNumber: idx + 1,
          playData: String(e.token)
        };
      });
      return {
        vodId: id,
        title: cleanText(card.title || card.normalized_title || id),
        poster: fixPic(card.poster_url || card.backdrop_url || "") || null,
        remark: cleanText(card.episode_progress_text || card.update_status || card.remarks || "") || null,
        year: card.year ? Number(card.year) : null,
        region: cleanText(card.area || "") || null,
        genres: Array.isArray(card.genres) ? card.genres.map(String) : [],
        synopsis: cleanText(card.overview || card.synopsis || card.description || "") || null,
        kind: kd,
        orientation: kd === "short_drama" ? "portrait" : undefined,
        sources: eps.length > 0 ? [{ sourceId: "kanju47", name: "默认线路", episodes: eps }] : []
      };
    },

    async play(payload) {
      var token = String((payload && payload.playData) || "").trim();
      if (!token) Host.raise("INVALID_PLAY_DATA", "missing episode token");
      var streams = await resolveEpisodeStreams(token);
      if (!streams.length) Host.raise("NOT_FOUND", "看剧AI解析失败");
      return { streams: streams };
    }
  };
})();
