/// <reference path="../sdk/kinovox-sdk.d.ts" />
// Ported from wexfnw (hanxiaoquan) -> Kinovox script_js (QuickJS Sandbox)

(function () {
  "use strict";

  const DEFAULT_HOST = "https://hxqapi.hiyun.tv";
  const APP_UA = "HanjuTV/6.8 (V2238A; Android 12; Scale/2.00)";
  const PLAY_UA = "tdc.8260";
  const VN = "6.8";
  const VC = "a_8260";
  const CH = "vivo";
  const INSTALL_OFFSET_MS = 1209600000;
  const STORAGE_KEY = "hanxiaoquan:device_v1";

  const HP0 = "34F9Q53w/HJW8E6Q";
  const IZT = "2E159Q/Z8979WckQ";
  const AZT = "f349wghhe784tqwh";
  const OZT = "d3w8hf94fidk38lk";
  const SZT = "FishHxq@Transit!";
  const XZT = ["HxqSpiderConfig!", "Hxqfish20260000!"];
  const CZT = "GIpxY0JPylRx";

  const DEFAULT_QUALITIES = [
    ["蓝光HDR", "11", "1"],
    ["蓝光1080P", "10", "1"],
    ["高清720P", "2", "0"],
    ["标清480P", "1", "0"],
  ];

  const FALLBACK_QUALITIES = [
    ["11", "1"],
    ["10", "1"],
    ["2", "0"],
    ["1", "0"],
  ];

  let cachedDevice = null;

  function stripTrailingSlash(s) {
    return String(s || "").replace(/\/+$/, "");
  }

  function getHost(config) {
    const raw = (config && (config.host || config.url)) || DEFAULT_HOST;
    return stripTrailingSlash(raw) || DEFAULT_HOST;
  }

  function randomStr(alphabet, len) {
    const bytes = Host.crypto.randomBytes(len, "bytes");
    let out = "";
    for (let i = 0; i < len; i++) {
      out += alphabet.charAt((bytes[i] & 0xff) % alphabet.length);
    }
    return out;
  }

  function getDevice() {
    if (cachedDevice) return cachedDevice;
    let saved = null;
    try {
      saved = Host.storage.get(STORAGE_KEY);
    } catch (_) {
      saved = null;
    }
    if (saved && typeof saved === "string") {
      try {
        saved = JSON.parse(saved);
      } catch (_) {
        saved = null;
      }
    }
    if (saved && typeof saved === "object" && saved.uid && saved.deviceId) {
      cachedDevice = saved;
      return cachedDevice;
    }
    cachedDevice = {
      uid: randomStr("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", 20),
      said: randomStr("0123456789abcdef", 16),
      oa: randomStr("0123456789abcdef", 16),
      installTime: Date.now() - INSTALL_OFFSET_MS,
      deviceId: randomStr("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", 32),
    };
    try {
      Host.storage.set(STORAGE_KEY, cachedDevice);
    } catch (_) {}
    return cachedDevice;
  }

  function md5Hex(s) {
    return String(Host.crypto.md5(String(s || "")));
  }

  function aesEncryptB64(plain, key16, iv16) {
    return Host.crypto.aesEncrypt({
      data: String(plain),
      dataEncoding: "utf8",
      key: key16,
      keyEncoding: "utf8",
      iv: iv16,
      ivEncoding: "utf8",
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "base64",
    });
  }

  function aesDecryptB64(b64Cipher, key16, iv16) {
    try {
      return Host.crypto.aesDecrypt({
        data: String(b64Cipher || ""),
        dataEncoding: "base64",
        key: key16,
        keyEncoding: "utf8",
        iv: iv16,
        ivEncoding: "utf8",
        mode: "cbc",
        padding: "pkcs7",
        outputEncoding: "utf8",
      });
    } catch (_) {
      return "";
    }
  }

  function trimJsonTail(s) {
    const t = String(s || "").trim();
    const idx = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
    return idx >= 0 ? t.slice(0, idx + 1) : t;
  }

  function buildHeaders(dev) {
    const ts = Date.now();
    const uidMd5 = md5Hex(dev.uid);
    const meta = {
      emu: 0,
      ou: 0,
      it: dev.installTime,
      iit: dev.installTime,
      bs: 0,
      uid: dev.uid,
      pc: 0,
      tm: 81,
      d8m: "0,0,0,0,0,0,0,4",
      md: "V2238A",
      maker: "vivo",
      osv: "12",
      br: 95,
      rpc: 0,
      scc: 2,
      plc: 6,
      toc: 19,
      tsc: 10,
      ts: ts,
      pa: 1,
      crec: 0,
      nw: 2,
      px: "0",
      isp: "",
      ai: dev.said,
      oa: dev.oa,
      dpc: 0,
      dsc: 0,
      qpc: 0,
      apad: 0,
      pk: "com.babycloud.hanju",
    };
    return {
      app: "hj",
      ch: CH,
      said: dev.said,
      uk: aesEncryptB64(dev.uid, AZT, OZT),
      vn: VN,
      sign: aesEncryptB64(JSON.stringify(meta), uidMd5.slice(0, 16), uidMd5.slice(16, 32)),
      "User-Agent": APP_UA,
      vc: VC,
      Accept: "application/json",
    };
  }

  function buildUrl(host, path, params) {
    const qs = [];
    const keys = Object.keys(params || {});
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = params[k];
      if (v !== undefined && v !== null) {
        qs.push(Host.codec.urlEncode(k) + "=" + Host.codec.urlEncode(String(v)));
      }
    }
    return host + path + (qs.length > 0 ? "?" + qs.join("&") : "");
  }

  async function apiGetRaw(host, path, params, dev) {
    const res = await Host.http.get(buildUrl(host, path, params), {
      headers: buildHeaders(dev),
      timeout: 15,
      insecureTls: true,
    });
    const txt = (res && (res.bodyText || res.body)) || "";
    try {
      return JSON.parse(txt);
    } catch (_) {
      return null;
    }
  }

  function decryptPayload(dev, resp) {
    try {
      const dataStr = String((resp && resp.data) || "");
      if (!dataStr || dataStr.length <= 20) return resp;
      const k1 = md5Hex(dev.uid + String(resp.ts || ""));
      const k2 = md5Hex(k1 + HP0);
      const plain = trimJsonTail(aesDecryptB64(dataStr, k2.slice(0, 16), k2.slice(16, 32)));
      return plain ? JSON.parse(plain) : null;
    } catch (_) {
      return null;
    }
  }

  async function apiGet(host, path, params, dev) {
    const raw = await apiGetRaw(host, path, params, dev);
    if (!raw || Number(raw.rescode != null ? raw.rescode : -1) !== 0) return null;
    return decryptPayload(dev, raw);
  }

  function kindForCategory(cat) {
    const n = Number(cat || 0);
    if (n === 1) return "series";
    if (n === 2) return "variety";
    if (n === 3) return "movie";
    return "series";
  }

  function pickPoster(row) {
    if (!row) return null;
    const img = row.image;
    if (img && typeof img === "object") {
      return String(img.url || img.thumb || "").trim() || null;
    }
    if (typeof img === "string" && img.trim()) return img.trim();
    const fb = String(row.poster || row.thumb || "").trim();
    return fb || null;
  }

  function formatRemark(row) {
    if (!row) return null;
    const c = Number(row.count || 0);
    if (c > 0) return row.isFinished ? c + "集全" : "更新至" + c + "集";
    const r = String(row.conerMemo || row.detailMemo || row.shorthand || "").trim();
    return r || null;
  }

  function cleanSynopsis(raw) {
    return String(raw || "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/?(p|div|h[1-6]|ul|li|ol|section|article)[^>]*>/gi, "\n")
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
  }

  function mapSeriesList(arr, defaultKind) {
    if (!Array.isArray(arr)) return [];
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      const t = arr[i];
      if (!t || !t.sid || !t.name) continue;
      out.push({
        vodId: String(t.sid),
        title: String(t.name).trim(),
        poster: pickPoster(t),
        remark: formatRemark(t),
        kind: t.category ? kindForCategory(t.category) : defaultKind || "series",
      });
    }
    return out;
  }

  function collectRecommendList(obj, out, seen) {
    if (!obj) return;
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) collectRecommendList(obj[i], out, seen);
      return;
    }
    if (typeof obj === "object") {
      if (obj.sid && obj.name) {
        const sid = String(obj.sid);
        if (!seen[sid]) {
          seen[sid] = true;
          out.push({
            vodId: sid,
            title: String(obj.name).trim(),
            poster: pickPoster(obj),
            remark: formatRemark(obj),
            kind: obj.category ? kindForCategory(obj.category) : "series",
          });
        }
        return;
      }
      const vals = Object.values(obj);
      for (let i = 0; i < vals.length; i++) collectRecommendList(vals[i], out, seen);
    }
  }

  function buildFilterOptions(arr, includeAll) {
    const opts = includeAll ? [{ value: "-1", label: "全部" }] : [];
    const seen = Object.create(null);
    if (Array.isArray(arr)) {
      for (let i = 0; i < arr.length; i++) {
        const it = arr[i];
        const label = String((it && it.name) || "").trim();
        const value = String((it && it.value) || "").trim();
        if (label && value && !seen[value]) {
          seen[value] = true;
          opts.push({ value: value, label: label });
        }
      }
    }
    return opts;
  }

  function buildCategories(cateData) {
    const groups = Array.isArray(cateData && cateData.groups) ? cateData.groups : [];
    const sortOpts = buildFilterOptions(cateData && cateData.sorts, false);
    const yearOpts = buildFilterOptions(cateData && cateData.years, true);
    const cats = [];
    for (let i = 0; i < groups.length; i++) {
      const g = groups[i];
      const id = String((g && g.stype) || "").trim();
      const name = String((g && g.name) || "").trim();
      if (!id || !name) continue;
      const filters = [];
      const cidOpts = buildFilterOptions(g.cates, true);
      if (cidOpts.length > 0) filters.push({ key: "cid", name: "类型", options: cidOpts, defaultValue: "-1" });
      if (sortOpts.length > 0) filters.push({ key: "sort", name: "排序", options: sortOpts });
      if (yearOpts.length > 0) filters.push({ key: "year", name: "年份", options: yearOpts, defaultValue: "-1" });
      cats.push({ id: id, name: name, filters: filters });
    }
    return cats;
  }

  async function fetchScid(host, dev, pid) {
    try {
      const res = await apiGet(host, "/api/series2/episode/detail", { pid: pid }, dev);
      const sources = res && res.playItem && res.playItem.sources;
      return Array.isArray(sources) && sources[0] ? String(sources[0].scid || "") : "";
    } catch (_) {
      return "";
    }
  }

  async function fetchRewardToken(host, dev, pid) {
    const cacheKey = "hxq:ttk:" + pid;
    const cached = Host.cache.get(cacheKey);
    if (cached && typeof cached === "string") return cached;

    const v2Raw = await apiGetRaw(host, "/api/carp/reward/v2", { scene: "ad_series_play" }, dev);
    let traceId = String((v2Raw && v2Raw.traceId) || "");
    if (!traceId) {
      const dec = decryptPayload(dev, v2Raw);
      traceId = String((dec && dec.traceId) || "");
    }
    if (!traceId) return "";

    const uidMd5 = md5Hex(dev.uid);
    const bodyPlain = JSON.stringify({ pid: pid, scene: "ad_series_play", traceId: traceId });
    const postBody = JSON.stringify({ data: aesEncryptB64(bodyPlain, uidMd5.slice(0, 16), uidMd5.slice(16, 32)) });
    const headers = Object.assign({}, buildHeaders(dev), {
      "Content-Type": "application/json",
      aps: md5Hex(postBody + CZT),
    });

    const rpRes = await Host.http.post(host + "/api/carp/reward/rp/v2", postBody, {
      headers: headers,
      timeout: 15,
      insecureTls: true,
    });
    const rpTxt = (rpRes && (rpRes.bodyText || rpRes.body)) || "";
    let rpJson = null;
    try {
      rpJson = JSON.parse(rpTxt);
    } catch (_) {
      return "";
    }
    if (!rpJson || Number(rpJson.rescode != null ? rpJson.rescode : -1) !== 0) return "";
    const rpDec = decryptPayload(dev, rpJson);
    const info = (rpDec && rpDec.rewardTokenInfo) || {};
    const token = String(info.token || "");
    const ttl = Number(info.expireTime || info.expires || 21600);
    if (token) {
      Host.cache.set(cacheKey, token, Math.max(60, ttl - 60));
    }
    return token;
  }

  function isValidUrlOrJson(s) {
    return Boolean(s) && (/^https?:\/\//i.test(s) || s.charAt(0) === "{");
  }

  function unwrapPlayUrl(s) {
    if (s.charAt(0) !== "{") return s;
    try {
      const obj = JSON.parse(trimJsonTail(s));
      return String(obj.playUrl || obj.url || "");
    } catch (_) {
      return s;
    }
  }

  function decryptPlayUrl(dev, cipher) {
    const raw = String(cipher || "").trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    for (let i = 0; i < XZT.length; i++) {
      const s = aesDecryptB64(raw, SZT, XZT[i]).trim();
      if (isValidUrlOrJson(s)) return unwrapPlayUrl(s);
    }
    const key = md5Hex(md5Hex(dev.uid) + HP0);
    const s2 = aesDecryptB64(raw, key.slice(0, 16), key.slice(16, 32)).trim();
    if (isValidUrlOrJson(s2)) return unwrapPlayUrl(s2);
    try {
      const s3 = Host.crypto.base64Decode(raw).trim();
      if (isValidUrlOrJson(s3)) return unwrapPlayUrl(s3);
    } catch (_) {}
    return "";
  }

  function normalizeMediaUrl(u) {
    const s = String(u || "");
    if (s.indexOf("51touxiang.com") < 0) return s;
    if (s.indexOf("voldn") >= 0 || s.indexOf("hwcpicc") >= 0 || s.indexOf("http://") !== 0) {
      const scheme = s.indexOf("://");
      const slash = scheme >= 0 ? s.indexOf("/", scheme + 3) : -1;
      if (slash >= 0) return "http://piccc.cdn.51touxiang.com" + s.slice(slash);
    }
    return s;
  }

  async function resolveStream(host, dev, pid, scid, sq, re, ttk) {
    const ts = Math.floor(Date.now() / 1000);
    const signStr =
      "&version=" +
      VN +
      "&uuid=" +
      dev.deviceId +
      "&udid=" +
      md5Hex(dev.uid) +
      "&ttk=" +
      ttk +
      "&t=" +
      ts +
      "&sq=" +
      sq +
      "&scid=" +
      scid +
      "&re=" +
      re +
      "&pid=" +
      pid +
      "&dt=android&" +
      IZT;
    const res = await apiGetRaw(
      host,
      "/api/series/rslvV4",
      {
        version: VN,
        uuid: dev.deviceId,
        t: String(ts),
        sq: sq,
        scid: scid,
        re: re,
        pid: pid,
        dt: "android",
        ttk: ttk,
        sign: md5Hex(signStr),
      },
      dev
    );
    if (!res || Number(res.rescode != null ? res.rescode : -1) !== 0) return [];
    const datas = Array.isArray(res.datas) ? res.datas : [];
    const urls = [];
    for (let i = 0; i < datas.length; i++) {
      const u = decryptPlayUrl(dev, datas[i] && datas[i].data);
      if (u) urls.push(normalizeMediaUrl(u));
    }
    return urls;
  }

  globalThis.KinovoxVod = {
    async home(payload) {
      const host = getHost(payload && payload.config);
      const dev = getDevice();
      const cate = await apiGet(host, "/api/series2/arrange/cate", { stype: "1", page: "1" }, dev);
      const rec = await apiGet(host, "/api/index/recommend_v5", { page: "1" }, dev).catch(function () {
        return null;
      });
      const featured = [];
      const seen = Object.create(null);
      if (rec) collectRecommendList(rec, featured, seen);
      if (featured.length === 0 && cate) {
        featured.push.apply(featured, mapSeriesList(cate.seriesList, "series"));
      }
      return {
        categories: buildCategories(cate),
        featured: featured,
      };
    },

    async category(payload) {
      const host = getHost(payload && payload.config);
      const dev = getDevice();
      const pg = Math.max(1, parseInt(payload && payload.page, 10) || 1);
      const stype = String((payload && payload.categoryId) || "1");
      const filters = (payload && payload.filters) || {};
      const params = { stype: stype, page: String(pg) };
      const cid = String(filters.cid || filters.cates || "").trim();
      if (cid && cid !== "-1") params.cid = cid;
      const sort = String(filters.sort || filters.sorts || "").trim();
      if (sort) params.sort = sort;
      const year = String(filters.year || filters.years || "").trim();
      if (year && year !== "-1") params.year = year;

      const cate = await apiGet(host, "/api/series2/arrange/cate", params, dev);
      const items = mapSeriesList(cate && cate.seriesList, kindForCategory(stype === "1" ? 1 : stype));
      return {
        items: items,
        page: pg,
        hasMore: Number((cate && cate.more) || 0) > 0 || items.length >= 30,
      };
    },

    async search(payload) {
      const host = getHost(payload && payload.config);
      const dev = getDevice();
      const kw = String((payload && payload.keyword) || "").trim();
      const pg = Math.max(1, parseInt(payload && payload.page, 10) || 1);
      if (!kw) return { items: [], page: pg, hasMore: false };
      const res = await apiGet(host, "/api/search/s4", {
        srefer: "search",
        type: "0",
        page: String(pg),
        k: kw,
      }, dev);
      return {
        items: mapSeriesList(res && res.seriesList, "series"),
        page: pg,
        hasMore: Number((res && res.more) || 0) > 0,
      };
    },

    async detail(payload) {
      const host = getHost(payload && payload.config);
      const dev = getDevice();
      const sid = String((payload && payload.vodId) || "").trim();
      if (!sid) Host.raise("NOT_FOUND", "韩小圈缺少剧集 ID");

      const data = await apiGet(host, "/api/series2/detail/normal", { sid: sid }, dev);
      const s = (data && data.series) || {};
      if (!s.name) Host.raise("NOT_FOUND", "韩小圈详情获取失败");

      const playItems = Array.isArray(data && data.playItems) ? data.playItems : [];
      const firstPid = playItems[0] && playItems[0].pid ? String(playItems[0].pid) : "";
      const firstScid = firstPid ? await fetchScid(host, dev, firstPid) : "";

      const scope = Array.isArray(s.scopeQualities) ? s.scopeQualities : [];
      const qualities = [];
      for (let i = 0; i < scope.length; i++) {
        const q = scope[i] || {};
        const label = String(q.name || "") + String(q.resolution || "");
        const val = String(q.value || "");
        const vtype = String(q.vtype != null ? q.vtype : "0");
        if (label && val) qualities.push([label, val, vtype]);
      }
      const qList = qualities.length > 0 ? qualities : DEFAULT_QUALITIES;

      const sources = qList.map(function (q, qIdx) {
        const episodes = playItems.map(function (ep, eIdx) {
          const pid = String((ep && ep.pid) || "");
          const serial = String((ep && ep.serialNo) || eIdx + 1);
          const epTitle = ep && ep.title ? "【" + serial + "】" + ep.title : "第" + serial + "集";
          return {
            episodeId: "ep_" + qIdx + "_" + (eIdx + 1),
            name: epTitle,
            index: eIdx,
            playData: [sid, pid, pid && pid === firstPid ? firstScid : "", q[1], q[2]].join("|||"),
          };
        });
        return {
          sourceId: "hxq_" + q[1] + "_" + qIdx,
          name: q[0],
          episodes: episodes,
        };
      });

      return {
        vodId: sid,
        title: String(s.name || "").trim(),
        poster: pickPoster(s),
        remark: formatRemark(s),
        year: s.year ? parseInt(s.year, 10) || null : null,
        region: "韩国",
        kind: kindForCategory(s.category),
        actors: s.crew ? String(s.crew).split(/[,，/\s]+/).filter(Boolean) : [],
        synopsis: cleanSynopsis(s.intro || s.shorthand || "") || null,
        sources: sources,
      };
    },

    async play(payload) {
      const host = getHost(payload && payload.config);
      const dev = getDevice();
      const parts = String((payload && payload.playData) || "").split("|||");
      const pid = parts[1] || "";
      let scid = parts[2] || "";
      const sq = parts[3] || "10";
      const re = parts[4] || "0";

      if (!pid) Host.raise("PARSE_ERROR", "韩小圈播放参数无效");
      if (!scid) scid = await fetchScid(host, dev, pid);
      if (!scid) Host.raise("NO_STREAM", "韩小圈播放源获取失败");

      const ttk = await fetchRewardToken(host, dev, pid);
      if (!ttk) Host.raise("NO_STREAM", "韩小圈播放凭证获取失败");

      let urls = await resolveStream(host, dev, pid, scid, sq, re, ttk);
      if (urls.length === 0) {
        for (let i = 0; i < FALLBACK_QUALITIES.length; i++) {
          const fq = FALLBACK_QUALITIES[i];
          if (fq[0] === sq && fq[1] === re) continue;
          urls = await resolveStream(host, dev, pid, scid, fq[0], fq[1], ttk);
          if (urls.length > 0) break;
        }
      }
      if (urls.length === 0) Host.raise("NO_STREAM", "韩小圈播放地址为空");

      const targetUrl = urls[0];
      const streamUrl =
        /\.m3u8(\?|$)/i.test(targetUrl) || targetUrl.toLowerCase().indexOf(".m3u8") >= 0
          ? "kinovox-proxy://hxq.m3u8?u=" + Host.crypto.base64UrlEncode(targetUrl)
          : targetUrl;

      return {
        streams: [
          {
            label: "默认线路",
            url: streamUrl,
            userAgent: PLAY_UA,
            headers: { "User-Agent": PLAY_UA },
            relay: "auto",
          },
        ],
      };
    },

    async proxy(payload) {
      const enc = String((payload && payload.params && payload.params.u) || "").trim();
      if (!enc) {
        return { status: 400, contentType: "text/plain; charset=utf-8", body: "Missing url" };
      }
      let rawUrl = "";
      try {
        rawUrl = String(Host.crypto.base64UrlDecode(enc, "utf8") || "").trim();
      } catch (_) {
        rawUrl = "";
      }
      if (!/^https?:\/\//i.test(rawUrl)) {
        return { status: 400, contentType: "text/plain; charset=utf-8", body: "Invalid url" };
      }
      const res = await Host.http.get(rawUrl, {
        headers: { "User-Agent": "Mozilla/5.0" },
        timeout: 15,
        insecureTls: true,
      });
      if (!res || !res.ok) {
        return {
          status: (res && res.status) || 502,
          contentType: "text/plain; charset=utf-8",
          body: "Upstream m3u8 failed",
        };
      }
      const qIdx = rawUrl.indexOf("?");
      const q = qIdx >= 0 ? rawUrl.slice(qIdx) : "";
      const origin = rawUrl.replace(/^(https?:\/\/[^/]+).*$/i, "$1");
      const baseDir = rawUrl.replace(/[^/]*(\?.*)?$/, "");
      const lines = String((res.bodyText || res.body) || "").split(/\r?\n/);
      const rewritten = lines.map(function (line) {
        const t = line.trim();
        if (!t || t.charAt(0) === "#") return line;
        let abs = t;
        if (!/^https?:\/\//i.test(t)) {
          abs = t.charAt(0) === "/" ? origin + t : baseDir + t;
        }
        if (q && abs.indexOf("?") < 0) abs += q;
        return abs;
      });
      return {
        status: 200,
        contentType: "application/vnd.apple.mpegurl; charset=utf-8",
        body: rewritten.join("\n"),
      };
    },
  };
})();
