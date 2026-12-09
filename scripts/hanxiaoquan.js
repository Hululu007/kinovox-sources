/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  "use strict";

  const BASE = "https://hxqapi.hiyun.tv";
  const APP_UA = "HanjuTV/6.8 (V2238A; Android 12; Scale/2.00)";
  const STREAM_UA = "tdc.8260";

  const EPE_SALT = "34F9Q53w/HJW8E6Q";
  const RSLV_SALT = "2E159Q/Z8979WckQ";
  const UK_KEY = "f349wghhe784tqwh";
  const UK_IV = "d3w8hf94fidk38lk";
  const URL_KEY = "FishHxq@Transit!";
  const URL_IVS = ["HxqSpiderConfig!", "Hxqfish20260000!"];
  const APS_SALT = "GIpxY0JPylRx";

  function randChars(chars, len) {
    let out = "";
    for (let i = 0; i < len; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  function getSession() {
    let sess = Host.cache.get("hxq:session");
    if (sess && sess.uid) return sess;
    const alnumLower = "abcdefghijklmnopqrstuvwxyz0123456789";
    const hex = "0123456789abcdef";
    const alnumUpper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    sess = {
      uid: randChars(alnumLower, 20),
      said: randChars(hex, 16),
      oa: randChars(hex, 16),
      deviceId: randChars(alnumUpper, 32),
      installTime: Date.now() - 1209600000,
    };
    Host.cache.set("hxq:session", sess, 3600);
    return sess;
  }

  function buildHeaders(sess) {
    const uid = sess.uid;
    const uidHash = Host.crypto.md5(uid);
    const uk = Host.crypto.aesEncrypt({
      data: uid,
      key: UK_KEY,
      iv: UK_IV,
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "base64",
    });
    const devicePayload = {
      emu: 0,
      ou: 0,
      it: sess.installTime,
      iit: sess.installTime,
      bs: 0,
      uid,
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
      ts: Date.now(),
      pa: 1,
      crec: 0,
      nw: 2,
      px: "0",
      isp: "",
      ai: sess.said,
      oa: sess.oa,
      dpc: 0,
      dsc: 0,
      qpc: 0,
      apad: 0,
      pk: "com.babycloud.hanju",
    };
    const sign = Host.crypto.aesEncrypt({
      data: JSON.stringify(devicePayload),
      key: uidHash.slice(0, 16),
      iv: uidHash.slice(16, 32),
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "base64",
    });
    return {
      app: "hj",
      ch: "vivo",
      said: sess.said,
      vn: "6.8",
      vc: "a_8260",
      "User-Agent": APP_UA,
      uk,
      sign,
    };
  }

  function decryptEpe(sess, payload) {
    if (!payload) return {};
    if (Number(payload.rescode) !== 0 && payload.rescode !== undefined) {
      Host.raise("NETWORK_ERROR", "韩小圈接口错误 rescode=" + payload.rescode);
    }
    if (payload.data == null) return payload;
    const raw = payload.data;
    if (typeof raw === "object") return raw;
    if (typeof raw !== "string") return {};
    if (raw.length <= 20) {
      try {
        return JSON.parse(raw);
      } catch (_) {
        return {};
      }
    }
    const tsStr = payload.ts != null ? String(payload.ts) : "";
    const c = Host.crypto.md5(Host.crypto.md5(sess.uid + tsStr) + EPE_SALT);
    let plain = Host.crypto.aesDecrypt({
      data: raw,
      dataEncoding: "base64",
      key: c.slice(0, 16),
      iv: c.slice(16, 32),
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "utf8",
    });
    const lastBrace = Math.max(plain.lastIndexOf("}"), plain.lastIndexOf("]"));
    if (lastBrace >= 0) plain = plain.slice(0, lastBrace + 1);
    return JSON.parse(plain);
  }

  async function apiGet(path, params, timeoutSec) {
    const sess = getSession();
    const res = await Host.http.get(BASE + path, {
      params: params || {},
      headers: buildHeaders(sess),
      headersPreset: "raw",
      insecureTls: true,
      timeout: timeoutSec || 12,
    });
    if (!res || !res.ok) Host.raise("NETWORK_ERROR", "韩小圈 HTTP " + (res ? res.status : 0));
    return decryptEpe(sess, res.json());
  }

  async function apiPost(path, bodyObj, timeoutSec) {
    const sess = getSession();
    const bodyStr = JSON.stringify(bodyObj || {});
    const headers = buildHeaders(sess);
    headers["Content-Type"] = "application/json";
    headers.aps = Host.crypto.md5(bodyStr + APS_SALT);
    const res = await Host.http.post(BASE + path, bodyStr, {
      headers,
      headersPreset: "raw",
      insecureTls: true,
      timeout: timeoutSec || 12,
    });
    if (!res || !res.ok) Host.raise("NETWORK_ERROR", "韩小圈 POST HTTP " + (res ? res.status : 0));
    return decryptEpe(sess, res.json());
  }

  function pickImage(it) {
    const img = it && it.image;
    if (typeof img === "string") return img;
    if (img && typeof img === "object") return img.url || img.thumb || "";
    return it.poster || "";
  }

  function mapSeriesCard(it) {
    if (!it || it.sid == null || !it.name) return null;
    const poster = pickImage(it);
    const remark = it.conerMemo || it.detailMemo || it.shorthand || "";
    return {
      vodId: String(it.sid),
      title: Host.text.htmlUnescape(String(it.name)).trim(),
      poster: poster || undefined,
      remark: remark ? String(remark).trim() : undefined,
      kind: "series",
    };
  }

  function collectRecommendSeries(node, out, seen) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      node.forEach((el) => collectRecommendSeries(el, out, seen));
      return;
    }
    if (node.sid != null && node.name && !seen[node.sid]) {
      const card = mapSeriesCard(node);
      if (card) {
        seen[node.sid] = true;
        out.push(card);
      }
    }
    Object.keys(node).forEach((k) => {
      const v = node[k];
      if (v && typeof v === "object") collectRecommendSeries(v, out, seen);
    });
  }

  function buildCategories(cateData) {
    const groups = Array.isArray(cateData && cateData.groups) ? cateData.groups : [];
    const sorts = Array.isArray(cateData && cateData.sorts) ? cateData.sorts : [];
    const years = Array.isArray(cateData && cateData.years) ? cateData.years : [];

    return groups.map((g) => {
      const filters = [];
      const cates = Array.isArray(g.cates) ? g.cates : [];
      if (cates.length > 0) {
        filters.push({
          key: "cid",
          name: "分类",
          defaultValue: "-1",
          options: [{ value: "-1", label: "全部" }].concat(
            cates.map((c) => ({ value: String(c.cid != null ? c.cid : c.id), label: String(c.name) })),
          ),
        });
      }
      if (sorts.length > 0) {
        filters.push({
          key: "sort",
          name: "排序",
          defaultValue: String(sorts[0].sort != null ? sorts[0].sort : sorts[0].value || "0"),
          options: sorts.map((s) => ({
            value: String(s.sort != null ? s.sort : s.value || "0"),
            label: String(s.name),
          })),
        });
      }
      if (years.length > 0) {
        filters.push({
          key: "year",
          name: "年份",
          defaultValue: "-1",
          options: [{ value: "-1", label: "全部" }].concat(
            years.map((y) => ({
              value: String(y.year != null ? y.year : y.value || y),
              label: String(y.name != null ? y.name : y),
            })),
          ),
        });
      }
      return {
        id: String(g.stype),
        name: String(g.name || g.stype),
        filters,
      };
    });
  }

  function decryptStreamData(sess, rawData) {
    const s = String(rawData || "").trim();
    if (/^https?:\/\//i.test(s)) return s;

    const candidates = URL_IVS.map((iv) => ({ key: URL_KEY, iv }));
    const key2 = Host.crypto.md5(Host.crypto.md5(sess.uid) + EPE_SALT);
    candidates.push({ key: key2.slice(0, 16), iv: key2.slice(16, 32) });

    for (let i = 0; i < candidates.length; i++) {
      try {
        let plain = Host.crypto.aesDecrypt({
          data: s,
          dataEncoding: "base64",
          key: candidates[i].key,
          iv: candidates[i].iv,
          mode: "cbc",
          padding: "pkcs7",
          outputEncoding: "utf8",
        });
        plain = String(plain || "").replace(/\0+$/, "").trim();
        if (plain.startsWith("{")) {
          const obj = JSON.parse(plain);
          const u = obj.playUrl || obj.url;
          if (u && /^https?:\/\//i.test(u)) return String(u);
        } else if (/^https?:\/\//i.test(plain)) {
          return plain;
        }
      } catch (_) {}
    }
    try {
      const b = String(Host.crypto.base64Decode(s) || "").trim();
      if (/^https?:\/\//i.test(b)) return b;
    } catch (_) {}
    return "";
  }

  function rewriteTouxiangHost(url) {
    try {
      const u = new URL(url);
      if (
        u.hostname.includes("51touxiang.com") &&
        (u.hostname.includes("voldn") || u.hostname.includes("hwcpicc") || u.protocol !== "http:")
      ) {
        return "http://piccc.cdn.51touxiang.com" + u.pathname + u.search;
      }
    } catch (_) {}
    return url;
  }

  async function getRewardToken(sess, pid) {
    const cacheKey = "hxq:ttk:" + pid;
    const cached = Host.cache.get(cacheKey);
    if (cached) return String(cached);

    const r1 = await apiGet("/api/carp/reward/v2", { scene: "ad_series_play" }, 10);
    const traceId = String(r1.traceId || "");
    const uidHash = Host.crypto.md5(sess.uid);
    const encData = Host.crypto.aesEncrypt({
      data: JSON.stringify({ pid, scene: "ad_series_play", traceId }),
      key: uidHash.slice(0, 16),
      iv: uidHash.slice(16, 32),
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "base64",
    });
    const r2 = await apiPost("/api/carp/reward/rp/v2", { data: encData }, 10);
    const info = r2.rewardTokenInfo || r2;
    const tok = String((info && info.token) || "");
    if (!tok) Host.raise("PARSE_ERROR", "未能获取韩小圈激励播放令牌");
    Host.cache.set(cacheKey, tok, 600);
    return tok;
  }

  globalThis.KinovoxVod = {
    async home() {
      const [cateData, recData] = await Promise.all([
        apiGet("/api/series2/arrange/cate", { stype: "1", page: "1" }, 12),
        apiGet("/api/index/recommend_v5", { page: "1" }, 12),
      ]);
      const categories = buildCategories(cateData);
      const featured = [];
      const seen = Object.create(null);
      collectRecommendSeries(recData, featured, seen);
      if (featured.length === 0) {
        (Array.isArray(cateData.seriesList) ? cateData.seriesList : []).forEach((it) => {
          const card = mapSeriesCard(it);
          if (card) featured.push(card);
        });
      }
      return {
        categories: categories.length > 0 ? categories : [{ id: "1", name: "韩剧" }],
        featured: featured.slice(0, 30),
      };
    },

    async category({ categoryId, page, filters }) {
      const pg = Math.max(1, Number(page || 1));
      const f = filters || {};
      const params = { stype: String(categoryId || "1"), page: String(pg) };
      if (f.cid && f.cid !== "-1") params.cid = String(f.cid);
      if (f.sort != null && f.sort !== "") params.sort = String(f.sort);
      if (f.year && f.year !== "-1") params.year = String(f.year);
      const data = await apiGet("/api/series2/arrange/cate", params, 12);
      const items = (Array.isArray(data.seriesList) ? data.seriesList : []).map(mapSeriesCard).filter(Boolean);
      const hasMore = Number(data.more || 0) > 0 || items.length >= 30;
      return { items, page: pg, hasMore };
    },

    async search({ keyword, page }) {
      const pg = Math.max(1, Number(page || 1));
      const kw = String(keyword || "").trim();
      if (!kw) return { items: [], page: pg, hasMore: false };
      const data = await apiGet("/api/search/s4", { srefer: "search", type: "0", page: String(pg), k: kw }, 5);
      const items = (Array.isArray(data.seriesList) ? data.seriesList : []).map(mapSeriesCard).filter(Boolean);
      const hasMore = Number(data.more || 0) > 0;
      return { items, page: pg, hasMore };
    },

    async detail({ vodId }) {
      const sid = String(vodId || "").trim();
      const data = await apiGet("/api/series2/detail/normal", { sid }, 12);
      const series = data.series || data || {};
      const playItems = Array.isArray(data.playItems) ? data.playItems : [];

      let qualities = Array.isArray(series.scopeQualities)
        ? series.scopeQualities.map((q) => ({
            name: String((q.name || "") + (q.resolution || "")).trim() || "标清",
            sq: String(q.value != null ? q.value : "1"),
            re: String(q.vtype != null ? q.vtype : "0"),
          }))
        : [];
      if (qualities.length === 0) {
        qualities = [
          { name: "蓝光HDR", sq: "11", re: "1" },
          { name: "蓝光1080P", sq: "10", re: "1" },
          { name: "高清720P", sq: "2", re: "0" },
          { name: "标清480P", sq: "1", re: "0" },
        ];
      }

      const sources = qualities.map((q) => ({
        sourceId: `hxq_${q.sq}_${q.re}`,
        name: q.name,
        episodes: playItems.map((ep, idx) => ({
          episodeId: String(ep.pid || ep.id || idx + 1),
          name: String(ep.title || ep.name || "第" + (idx + 1) + "集").replace(/[$#]/g, "").trim(),
          index: idx,
          episodeNumber: idx + 1,
          playData: JSON.stringify({
            sid,
            pid: String(ep.pid || ep.id),
            sq: q.sq,
            re: q.re,
            label: q.name,
          }),
        })),
      }));

      return {
        vodId: sid,
        title: Host.text.htmlUnescape(String(series.name || "韩小圈剧集")).trim(),
        poster: pickImage(series) || undefined,
        synopsis: series.intro ? String(series.intro).trim() : undefined,
        year: series.year ? Number(series.year) : undefined,
        remark: series.conerMemo || series.detailMemo || undefined,
        kind: "series",
        sources,
      };
    },

    async play({ playData }) {
      const sess = getSession();
      const p = JSON.parse(String(playData || "{}"));
      const pid = String(p.pid || "");
      const sq = String(p.sq || "10");
      const re = String(p.re || "1");

      const epDetail = await apiGet("/api/series2/episode/detail", { pid }, 10);
      const epItem = epDetail.playItem || epDetail || {};
      const srcArr = Array.isArray(epItem.sources) ? epItem.sources : [];
      const scid = srcArr[0] && srcArr[0].scid != null ? String(srcArr[0].scid) : "";
      if (!scid) Host.raise("PARSE_ERROR", "未能获取韩小圈剧集 scid");

      const ttk = await getRewardToken(sess, pid);
      const t = Math.floor(Date.now() / 1000);
      const udid = Host.crypto.md5(sess.uid);
      const signStr = `&version=6.8&uuid=${sess.deviceId}&udid=${udid}&ttk=${ttk}&t=${t}&sq=${sq}&scid=${scid}&re=${re}&pid=${pid}&dt=android&${RSLV_SALT}`;
      const sign = Host.crypto.md5(signStr);

      const rslv = await apiGet(
        "/api/series/rslvV4",
        {
          version: "6.8",
          uuid: sess.deviceId,
          t: String(t),
          sq,
          scid,
          re,
          pid,
          dt: "android",
          ttk,
          sign,
        },
        12,
      );

      const datas = Array.isArray(rslv.datas) ? rslv.datas : [];
      const streams = [];
      for (let i = 0; i < datas.length; i++) {
        const d = datas[i];
        if (!d || !d.data) continue;
        let url = decryptStreamData(sess, d.data);
        if (!url) continue;
        url = rewriteTouxiangHost(url);
        const isM3u8 = /\.m3u8(?:$|\?)/i.test(url);
        streams.push({
          label: (p.label || "默认") + (datas.length > 1 ? " 分段" + (i + 1) : ""),
          url: isM3u8 ? `kinovox-proxy:///m3u8?u=${encodeURIComponent(url)}` : url,
          userAgent: STREAM_UA,
          headers: { "User-Agent": STREAM_UA },
          relay: isM3u8 ? "always" : "auto",
        });
      }

      if (streams.length === 0) Host.raise("PARSE_ERROR", "韩小圈未解析到有效播放流");
      return { streams };
    },

    async proxy({ path, params }) {
      const targetUrl = String((params && params.u) || "").trim();
      if (!targetUrl) Host.raise("PARSE_ERROR", "missing proxy url");
      if (path === "/seg" || path === "seg") {
        return {
          upstreamUrl: targetUrl,
          headers: { "User-Agent": STREAM_UA },
        };
      }
      const res = await Host.http.get(targetUrl, {
        headers: { "User-Agent": STREAM_UA },
        headersPreset: "raw",
        insecureTls: true,
        timeout: 12,
      });
      if (!res || !res.ok) {
        return { status: (res && res.status) || 502, contentType: "text/plain", body: "upstream error" };
      }
      const raw = res.bodyText || res.body || "";
      if (!raw.includes("#EXTM3U")) {
        return { status: 200, contentType: "application/vnd.apple.mpegurl", body: raw };
      }
      const queryPart = targetUrl.includes("?") ? targetUrl.slice(targetUrl.indexOf("?")) : "";
      const rewritten = raw
        .split(/\r?\n/)
        .map((line) => {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith("#")) return line;
          let abs = Host.text.resolveUrl(targetUrl, trimmed);
          if (queryPart && !abs.includes("?")) abs += queryPart;
          return `kinovox-proxy:///seg?u=${encodeURIComponent(abs)}`;
        })
        .join("\n");
      return {
        status: 200,
        contentType: "application/vnd.apple.mpegurl",
        body: rewritten,
      };
    },
  };
})();
