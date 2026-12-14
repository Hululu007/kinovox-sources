/// <reference path="../sdk/kinovox-sdk.d.ts" />
// Ported from wexfnw (animegongheguo) -> Kinovox script_js (QuickJS Sandbox)

(function () {
  "use strict";

  const BASE_URL = "https://bkbfdm.cenmo.fun";
  const PAGE_LIMIT = 24;
  const AUTH_AES_KEY = "ziISjqkXPsGUMRNGyWigxDGtJbfTdcGv";
  const AUTH_AES_IV = "WonrnVkxeIxDcFbv";
  const HEX_ID_RE = /^(?:new-)?[a-fA-F0-9]{32}$/;

  const RSA_PRIV_B64 =
    "MIIEuwIBADANBgkqhkiG9w0BAQEFAASCBKUwggShAgEAAoIBAQC9seBMLsLkNymx" +
    "zsY8Nm0Pln2pBeiE5vl0O/K3YDGQWcw0VKxMWu+zD/mOQFAQ2jEWUck24P+byyK0" +
    "1ZPx4IYS206rAiOqFN8svTxpJ5B4fA62PWHjO3g5oamTMnlVLYxHjAFsBux336KZ" +
    "YYG+F3i2fGQSlK8x0WbwW7SiRYtSyzbzoaymxc9DlPS77DITMvtx972p8TZOWwCN" +
    "mIBVrJWIKPie5UPSJMRBi4c6Kr458/Vvgizneu/JEUDI3uC9+3Ez04xqKjGp1YjL" +
    "VwZA5sGsXqwlZthb41GTPOl7jPkUmLKc/4us5DPfq7mYNLHotKtjBS6gk9H2PxZv" +
    "ASvKsnkdAgMBAAECggEAEbJgfHr4T5Yd26qwr7lcH1Io0vXsJUnvB7r3/8eHmDHo" +
    "bRFhKZZqOkhJPc4eKhRQ9AYZQXdoIT6oNDqgnLYXi/bNtgJzFVDxKRlWY3D/d14L" +
    "eVDsquhHZQkB6uuQijO/nIUhNNTIhr5kSu7fzb4e0tdz9o/McFdaxR2pEmJuhwCo" +
    "5ohE/z1Oo+PC2OGiXRuVoBm4GWckBdPi1XyK/5nINmcEkXN1A0DnLzqlSMBSyqFW" +
    "z3klQcKXK9KFoDjLL0kha1Uqyz5Yv5YD/tGeC7jDZrLmfSrJOXOFXaHZXXh5yfkL" +
    "rahRkz5iXEP0PqgVpu4LGtVRQtnfbFkLkNMyxjDCeQKBgQDCpAd7ChDT4rbempyH" +
    "9aUmKpF02Y9aLXLhcjUdyczqIKUBFPtuKo6waMemYYqwToHjuh5cl7ER9O45jTn1" +
    "pAP/JN2F8pJ8NXCNBHkAH1bIgnJyb3LIxTfvb11KZehbpKcQt+wNQ+2wtFboTysn" +
    "2W/3lgI84IP+nmnGmFbuqa5EEwKBgQD5frNAn1+8xdgGsdSC5JyKgqH7+bLyR5l1" +
    "uQRmpMvUmQoU1DEUbnpBu2D1DaaFjCQ2WogLJQCtvkr/FC8eLk2AxxXs/gjtu3Wq" +
    "bZ1BR+Ho8LbU9017L/hkWla+rxDB2KujdNyXTL5WgehZl5LdFubTay7SQZBGT9uu" +
    "DdGyuokUDwKBgBIXxUo+qUnI7U7L+Hj68JsXoeXGw3iSePdT8nQOainpVu0+0hBv" +
    "jEwBsW1Z69ZvtctBZckdoKwWpH5dDmIzGNwCxUTKQ6ugHBI/tC+6ugpxdcoFahoX" +
    "mxd6tqVPy8WZDJ6VOjARfGrMmLeHhG9z2uCc5SBbjmmAuDxptMsCotxZAoGBALiJ" +
    "iFgyCYP86g35lm/CXC7u9JUFWeBuKQmz8ZdiKQl0sMo7MJomJPNdfxeCIzsALwCs" +
    "8ZccpWXdLGeDLF6sbNLlbkg+lagRUbTfIsNYQbYj5Xeb+4k0MAs57pNXtZNLiZh7" +
    "JXYbY2Vk7NDnlc9F0zFpQ9ZsfCQliR0yR3plEmLtAn9G1h4VRqeBI3CA55Ho7Sb8" +
    "CxwNN1RUh2JjJd8nzv1PABmz6/ya2oAzSfuhlpTl0dcsR54chj+MIh8xVHNitpEZ" +
    "Rb8wosoDdZE5fn92zUk54C8qEq874ffnq5r6VPfTpr8PVONxDF4TK7YlQUGIoIlh" +
    "uiT3/5qCKjQe+GSkICSf";

  const RSA_PRIV_PEM =
    "-----BEGIN PRIVATE KEY-----\n" +
    RSA_PRIV_B64.replace(/(.{64})/g, "$1\n").replace(/\n$/, "") +
    "\n-----END PRIVATE KEY-----";

  function cleanLabel(s) {
    return String(s == null ? "" : s).replace(/[$#]/g, " ").trim();
  }

  function validHttpUrl(u) {
    return /^https?:\/\//i.test(String(u || ""));
  }

  function randomInt(max) {
    const bytes = Host.crypto.randomBytes(4, "bytes");
    const n = (((bytes[0] << 24) >>> 0) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
    return max > 0 ? n % max : 0;
  }

  function randomHex(len) {
    return String(Host.crypto.randomBytes(Math.ceil(len / 2), "hex")).slice(0, len);
  }

  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function extractVarString(scriptText, name) {
    const m = new RegExp("\\b" + escapeRegex(name) + '\\s*=\\s*"([^"\\r\\n]*)"').exec(scriptText);
    if (!m) Host.raise("PARSE_ERROR", "播放规则缺少参数 " + name);
    return m[1];
  }

  function extractVarInt(scriptText, name, fallback) {
    const m = new RegExp("\\b" + escapeRegex(name) + "\\s*=\\s*(\\d+)").exec(scriptText);
    if (!m) return fallback;
    const n = parseInt(m[1], 10);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  }

  function extractVarBlock(scriptText, name) {
    const m = new RegExp("\\b" + escapeRegex(name) + "\\s*=\\s*\\{([\\s\\S]*?)\\}").exec(scriptText);
    if (!m) Host.raise("PARSE_ERROR", "播放规则缺少配置 " + name);
    return m[1];
  }

  function buildQueryUrl(base, path, params) {
    const qs = [];
    const keys = Object.keys(params || {});
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = params[k];
      if (v !== undefined && v !== null && String(v) !== "") {
        qs.push(Host.codec.urlEncode(k) + "=" + Host.codec.urlEncode(String(v)));
      }
    }
    return base + path + (qs.length > 0 ? "?" + qs.join("&") : "");
  }

  function decryptApiResponse(bodyText) {
    const t = String(bodyText || "").trim();
    if (t.charAt(0) === "{") return JSON.parse(t);
    const dot = t.indexOf(".");
    if (dot < 0 || t.indexOf(".", dot + 1) >= 0) {
      Host.raise("PARSE_ERROR", "共和动漫响应格式无效");
    }
    const part0 = t.slice(0, dot);
    const part1 = t.slice(dot + 1);
    const keyHex = Host.crypto.rsaDecrypt({
      data: part0,
      dataEncoding: "base64",
      privateKey: RSA_PRIV_PEM,
      padding: "pkcs1",
      outputEncoding: "hex",
    });
    if (!keyHex || keyHex.length !== 32) {
      Host.raise("PARSE_ERROR", "共和动漫密文密钥长度无效");
    }
    const ivHex = keyHex.match(/../g).reverse().join("");
    const plain = Host.crypto.aesDecrypt({
      data: part1,
      dataEncoding: "base64",
      key: keyHex,
      keyEncoding: "hex",
      iv: ivHex,
      ivEncoding: "hex",
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "utf8",
    });
    return JSON.parse(String(plain || "").trim());
  }

  async function apiGet(path, params) {
    const ts = String(Date.now());
    const authRaw = Host.crypto.base64Encode("0.1.0-" + ts + "-3-1.0.0-win32");
    const auth = Host.crypto.aesEncrypt({
      data: authRaw,
      dataEncoding: "utf8",
      key: AUTH_AES_KEY,
      keyEncoding: "utf8",
      iv: AUTH_AES_IV,
      ivEncoding: "utf8",
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "base64",
    });
    const res = await Host.http.get(buildQueryUrl(BASE_URL, path, params), {
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-version": "2024-09-24",
        appid: "4150439554430627",
        system: "3",
        requrl: BASE_URL,
        ts: ts,
        authentication: auth,
        "User-Agent": "Mozilla/5.0",
      },
      timeout: 20,
      insecureTls: true,
    });
    const data = decryptApiResponse((res && (res.bodyText || res.body)) || "");
    const code = Number((data && data.code) || 0);
    if (code !== 20000) {
      const msg = (data && (data.message || data.msg)) || "";
      Host.raise("NETWORK_ERROR", "接口请求未成功 (code " + code + (msg ? ": " + msg : "") + ")");
    }
    if (data.data && typeof data.data === "object" && !Array.isArray(data.data)) {
      return data.data;
    }
    return data;
  }

  async function loadChannels() {
    const cached = Host.cache.get("ghg:channels");
    if (Array.isArray(cached) && cached.length > 0) return cached;
    const raw = await apiGet("/pc/channel", { "top-level": "true" });
    const list = Array.isArray(raw)
      ? raw
      : Array.isArray(raw && raw.data) && raw.data.length > 0
        ? raw.data
        : Array.isArray(raw && raw.list)
          ? raw.list
          : [];
    if (list.length === 0) Host.raise("PARSE_ERROR", "分类数据格式异常");
    Host.cache.set("ghg:channels", list, 1800);
    return list;
  }

  function buildFilterOptions(arr) {
    const opts = [{ value: "", label: "全部" }];
    const seen = Object.create(null);
    if (Array.isArray(arr)) {
      for (let i = 0; i < arr.length; i++) {
        const v = String(arr[i] == null ? "" : arr[i]).trim();
        if (v && !seen[v]) {
          seen[v] = true;
          opts.push({ value: v, label: v });
        }
      }
    }
    return opts;
  }

  function buildCategories(channels) {
    const out = [];
    for (let i = 0; i < channels.length; i++) {
      const ch = channels[i] || {};
      const id = String(ch.id == null ? "" : ch.id).trim();
      const name = String(ch.name == null ? "" : ch.name).trim();
      if (!id || !name) continue;
      const filters = [];
      const types = buildFilterOptions(ch.types);
      if (types.length > 1) filters.push({ key: "type", name: "类型", options: types, defaultValue: "" });
      const areas = buildFilterOptions(ch.areas);
      if (areas.length > 1) filters.push({ key: "area", name: "地区", options: areas, defaultValue: "" });
      const years = buildFilterOptions(ch.years);
      if (years.length > 1) filters.push({ key: "year", name: "年份", options: years, defaultValue: "" });
      filters.push({
        key: "sort",
        name: "排序",
        defaultValue: "default",
        options: [
          { value: "default", label: "综合排序" },
          { value: "addtime", label: "最新上线" },
          { value: "hits", label: "热度最高" },
          { value: "gold", label: "最好评" },
          { value: "weight", label: "最多播放" },
        ],
      });
      out.push({ id: id, name: name, filters: filters });
    }
    return out;
  }

  function mapVodList(items) {
    if (!Array.isArray(items)) return [];
    const out = [];
    for (let i = 0; i < items.length; i++) {
      const e = items[i];
      if (!e) continue;
      const id = String(e.id == null ? "" : e.id).trim();
      const title = String(e.name == null ? "" : e.name).trim();
      if (!id || !title) continue;
      const pic = String(e.pic == null ? "" : e.pic).trim();
      const remark = String(e.continu == null ? "" : e.continu).trim();
      out.push({
        vodId: id,
        title: title,
        poster: validHttpUrl(pic) ? pic : null,
        remark: remark || null,
        kind: "anime",
      });
    }
    return out;
  }

  function signHeaderValue(key, extras, path, sVal, signPart, expire) {
    const exp = expire > 0 ? Math.floor(Date.now() / 1000) + expire : 0;
    const rand = randomHex(20);
    const parts = [path, sVal, signPart];
    if (exp > 0) parts.push(String(exp));
    for (let i = 0; i < extras.length; i++) parts.push(extras[i]);
    parts.push(rand, key);
    return "v1:" + (exp > 0 ? exp + ":" : "") + rand + ":" + Host.crypto.md5(parts.join("|"));
  }

  function decryptSwappedField(b64, ivAsKey, keyAsIv) {
    if (!b64) return "";
    try {
      return Host.crypto
        .aesDecrypt({
          data: String(b64),
          dataEncoding: "base64",
          key: ivAsKey,
          keyEncoding: "utf8",
          iv: keyAsIv,
          ivEncoding: "utf8",
          mode: "cbc",
          padding: "pkcs7",
          outputEncoding: "utf8",
        })
        .trim();
    } catch (_) {
      return String(b64);
    }
  }

  function rewriteCdnUrl(url, domain) {
    if (String(domain || "").indexOf("anixx.r2") >= 0) {
      return "https://sns-music.xhscdn.com/104002e031m0qe7o84s0m6saf3o";
    }
    let u = String(url || "")
      .replace(/play\.ddmm\.hzhcbkj\.cn/g, "m3bkbfdm.hzhcbkj.cn")
      .replace(/new\.ddmm\.hzhcbkj\.cn/g, "m3bkbfdm.hzhcbkj.cn")
      .replace(/bdmov\.a\.yximgs\.com/g, "v4-kling.kechuangai.com")
      .replace(/hwmov6\.a\.yximgs\.com/g, "v4-kling.kechuangai.com");
    if (/v[123]-ad\.video\.yximgs\.com/.test(u)) {
      const hosts = [
        "v1-ad.video.yximgs.com",
        "alimov2.a.yximgs.com",
        "v4-kling.kechuangai.com",
        "h2.static.yximgs.com",
      ];
      u = u.replace(/v[123]-ad\.video\.yximgs\.com/g, function () {
        return hosts[randomInt(hosts.length)];
      });
    }
    if (u.indexOf("sns-video-default.xhscdn.com") >= 0) {
      const xhs = [
        "sns-video-bd.xhscdn.com",
        "sns-video-hw.xhscdn.com",
        "sns-video-hs.xhscdn.com",
      ];
      u = u.replace(/sns-video-default\.xhscdn\.com/g, function () {
        return xhs[randomInt(xhs.length)];
      });
    }
    return u;
  }

  async function resolveLineUrls(entry) {
    const parseRule = String((entry && entry.parse) || "");
    const rawUrl = String((entry && entry.url) || "").trim();
    if (!parseRule || parseRule.indexOf("wrap_md5_id") < 0) {
      return validHttpUrl(rawUrl) ? [rawUrl] : [];
    }
    if (!HEX_ID_RE.test(rawUrl)) {
      Host.raise("PARSE_ERROR", "尚不支持此线路的播放解析规则");
    }

    const md5Key = extractVarString(parseRule, "MD5_AES_KEY");
    const md5Iv = extractVarString(parseRule, "MD5_AES_IV");
    if (md5Key.length !== 16 || md5Iv.length !== 16) {
      Host.raise("PARSE_ERROR", "播放规则 AES 参数无效");
    }

    const authCfg = extractVarBlock(parseRule, "API_AUTH_CONFIG");
    const hdrAuth = extractVarBlock(parseRule, "API_HEADER_AUTH");
    const authPath = "/" + extractVarString(authCfg, "PATH").replace(/^\/+|\/+$/g, "");
    const prefix4 = String(randomInt(10000)).padStart(4, "0");
    const revHex = rawUrl.replace(/^new-/, "").toLowerCase().split("").reverse().join("");
    const tag2 = Host.crypto.md5(prefix4 + ":" + revHex + ":" + md5Key + ":" + md5Iv).slice(0, 2);
    const tokenPlain = prefix4 + "-" + revHex.slice(0, 16) + tag2 + revHex.slice(16);
    const encToken = Host.crypto.aesEncrypt({
      data: tokenPlain,
      dataEncoding: "utf8",
      key: md5Key,
      keyEncoding: "utf8",
      iv: md5Iv,
      ivEncoding: "utf8",
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "base64",
    });

    const expire = extractVarInt(authCfg, "EXPIRE", 600);
    const deadline = Math.floor(Date.now() / 1000) + expire;
    const nonce = randomHex(16);
    const digest = Host.crypto.md5(authPath + "-" + deadline + "-" + nonce + "-0-" + extractVarString(authCfg, "KEY"));
    const signStr = "sign=" + deadline + "-" + nonce + "-0-" + digest;

    const sig1 = signHeaderValue(extractVarString(hdrAuth, "KEY"), [], authPath, encToken, signStr, expire);
    const sig2 = signHeaderValue(extractVarString(hdrAuth, "EXTRA_KEY"), [sig1], authPath, encToken, signStr, 0);
    const sig3 = signHeaderValue(extractVarString(hdrAuth, "CHECK_KEY"), [sig1, sig2], authPath, encToken, signStr, 0);

    const apiUrl = extractVarString(parseRule, "API_ENDPOINT") + Host.codec.urlEncode(encToken) + "&" + signStr;
    if (!validHttpUrl(apiUrl)) Host.raise("PARSE_ERROR", "播放解析地址无效");

    const headers = {
      Accept: "*/*",
      Connection: "keep-alive",
      "User-Agent": "Mozilla/5.0",
    };
    headers[extractVarString(hdrAuth, "HEADER")] = sig1;
    headers[extractVarString(hdrAuth, "EXTRA_HEADER")] = sig2;
    headers[extractVarString(hdrAuth, "PROBE_HEADER")] = extractVarString(hdrAuth, "PROBE_KEY");
    headers[extractVarString(hdrAuth, "CHECK_HEADER")] = sig3;

    const resp = await Host.http.get(apiUrl, { headers: headers, timeout: 20, insecureTls: true });
    const json = (resp && resp.json && resp.json()) || {};
    if (Number(json.code != null ? json.code : -1) !== 0) {
      Host.raise("NO_STREAM", "上游未返回可播放媒体地址");
    }

    const addrs = Array.isArray(json.data && json.data.playAddr) ? json.data.playAddr.slice() : [];
    addrs.sort(function (a, b) {
      return String((a && a.desc) || "").localeCompare(String((b && b.desc) || ""));
    });

    const urls = [];
    for (let i = 0; i < addrs.length; i++) {
      const row = addrs[i] || {};
      if (!row.addr || !row.m3u8FileDomain) continue;
      // NOTE: upstream swaps key & iv when decrypting playAddr fields ($40(val, c, o))
      const domain = decryptSwappedField(row.m3u8FileDomain, md5Iv, md5Key);
      const path = decryptSwappedField(row.addr, md5Iv, md5Key);
      const joined = domain + path;
      if (validHttpUrl(joined)) urls.push(rewriteCdnUrl(joined, domain));
    }
    return urls;
  }

  globalThis.KinovoxVod = {
    async home() {
      const channels = await loadChannels();
      const categories = buildCategories(channels);
      let featured = [];
      if (categories.length > 0) {
        const first = await apiGet("/pc/video/list", {
          channel: categories[0].id,
          page: 1,
          limit: PAGE_LIMIT,
          sort: "default",
        });
        featured = mapVodList(first && first.items);
      }
      return { categories: categories, featured: featured };
    },

    async category(payload) {
      const pg = Math.max(1, parseInt(payload && payload.page, 10) || 1);
      const filters = (payload && payload.filters) || {};
      const data = await apiGet("/pc/video/list", {
        channel: String((payload && payload.categoryId) || ""),
        page: pg,
        limit: PAGE_LIMIT,
        type: String(filters.type || filters.class || ""),
        area: String(filters.area || ""),
        year: String(filters.year || ""),
        sort: String(filters.sort || "default"),
      });
      const total = Math.max(0, Number((data && data.total) || 0));
      const items = mapVodList(data && data.items);
      const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));
      return {
        items: items,
        page: pg,
        totalPages: totalPages,
        hasMore: pg < totalPages && items.length > 0,
      };
    },

    async search(payload) {
      const kw = String((payload && payload.keyword) || "").trim();
      const pg = Math.max(1, parseInt(payload && payload.page, 10) || 1);
      if (!kw) return { items: [], page: pg, totalPages: 1, hasMore: false };
      const data = await apiGet("/pc/video/search", {
        key: kw,
        page: pg,
        limit: PAGE_LIMIT,
      });
      const total = Math.max(0, Number((data && data.total) || 0));
      const items = mapVodList(data && data.items);
      const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));
      return {
        items: items,
        page: pg,
        totalPages: totalPages,
        hasMore: pg < totalPages && items.length > 0,
      };
    },

    async detail(payload) {
      const id = String((payload && payload.vodId) || "").trim();
      if (!/^\d+$/.test(id)) Host.raise("NOT_FOUND", "共和动漫影片 ID 无效");
      const d = await apiGet("/pc/video/detail", { id: id });
      if (!d || !d.name) Host.raise("NOT_FOUND", "共和动漫详情为空");

      const parts = Array.isArray(d.parts) ? d.parts : [];
      const sources = [];
      for (let i = 0; i < parts.length; i++) {
        const line = parts[i] || {};
        const playKey = String(line.play || "").trim();
        if (!playKey || !Array.isArray(line.part)) continue;
        const episodes = [];
        for (let j = 0; j < line.part.length; j++) {
          const ep = String(line.part[j] == null ? "" : line.part[j]).trim();
          if (!ep) continue;
          const token = Host.crypto.base64UrlEncode(JSON.stringify({ id: id, play: playKey, part: ep }));
          episodes.push({
            episodeId: "ep_" + i + "_" + (j + 1),
            name: cleanLabel(ep),
            index: episodes.length,
            playData: token,
          });
        }
        if (episodes.length > 0) {
          sources.push({
            sourceId: playKey,
            name: cleanLabel(line.play_zh || playKey) || "播放",
            episodes: episodes,
          });
        }
      }

      return {
        vodId: id,
        title: String(d.name || "").trim(),
        poster: validHttpUrl(d.pic) ? String(d.pic).trim() : null,
        remark: d.continu ? String(d.continu).trim() : null,
        year: d.year ? parseInt(d.year, 10) || null : null,
        region: d.area ? String(d.area).trim() : null,
        kind: "anime",
        actors: d.actor ? String(d.actor).split(/[,，/\s]+/).filter(Boolean) : [],
        directors: d.director ? String(d.director).split(/[,，/\s]+/).filter(Boolean) : [],
        synopsis: d.content ? String(d.content).trim() : null,
        sources: sources,
      };
    },

    async play(payload) {
      const raw = String((payload && payload.playData) || "").trim();
      let req = null;
      try {
        req = JSON.parse(Host.crypto.base64UrlDecode(raw, "utf8"));
      } catch (_) {
        req = null;
      }
      if (!req || !/^\d+$/.test(String(req.id || "")) || !req.play || !req.part) {
        Host.raise("PARSE_ERROR", "播放 ID 无效，请重新打开详情");
      }

      const res = await apiGet("/pc/video/play", {
        id: String(req.id),
        play: String(req.play),
        part: String(req.part),
      });
      const list = Array.isArray(res && res.data) && res.data.length > 0
        ? res.data
        : Array.isArray(res && res.list)
          ? res.list
          : [];
      if (list.length === 0) Host.raise("NO_STREAM", "此剧集暂无可用线路");

      const streams = [];
      for (let i = 0; i < list.length; i++) {
        const entry = list[i] || {};
        const label = cleanLabel(entry.res) || "默认";
        const urls = await resolveLineUrls(entry);
        for (let j = 0; j < urls.length; j++) {
          streams.push({
            label: urls.length > 1 ? label + " " + (j + 1) : label,
            url: urls[j],
            userAgent: "Mozilla/5.0",
            headers: { "User-Agent": "Mozilla/5.0" },
            relay: "auto",
          });
        }
      }
      if (streams.length === 0) Host.raise("NO_STREAM", "此剧集暂无可用线路");
      return { streams: streams };
    },
  };
})();
