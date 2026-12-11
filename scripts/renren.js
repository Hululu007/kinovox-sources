// Ported from margbug01/MyDouyin (internal/rr) -> Kinovox script_js (QuickJS Sandbox)
/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  "use strict";

  const PRIMARY_API = "https://api.yichengwlkj.com";
  const FALLBACK_API = "https://api.rrmj.plus";
  const WEB_ORIGIN = "https://mh.yichengwlkj.com";
  const WEB_REFERER = "https://mh.yichengwlkj.com/";
  const SLOT = "vod:renren-js";
  const UA =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

  const SIGN_KEY = "ES513W0B1CsdUrR13Qk5EgDAKPeeKZY";
  const RESP_AES_KEY = "3b744389882a4067";
  const PLAY_AES_IV = "b1da7878016e4e2b";

  const DEVICE_STORAGE_KEY = "renren:device_ids_v1";
  const OFFSET_CACHE_KEY = "renren:clock_offset_ms";
  const SEARCH_CURSOR_PREFIX = "renren:search_after:";

  let cachedIds = null;
  let lastPlayCallAt = 0;

  function makeRandomUpperUuid() {
    try {
      if (Host.crypto && typeof Host.crypto.uuid === "function") {
        const u = Host.crypto.uuid();
        if (typeof u === "string" && u.length >= 32) return u.toUpperCase();
      }
    } catch (_) {}
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx"
      .replace(/[xy]/g, (c) => {
        const r = Math.floor(Math.random() * 16);
        const v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      })
      .toUpperCase();
  }

  function parseSessionKv() {
    let raw = "";
    try {
      raw = String(Host.session.getCookieHeader(SLOT) || "").trim();
    } catch (_) {
      return Object.create(null);
    }
    const map = Object.create(null);
    if (!raw) return map;
    if (raw.startsWith("{")) {
      try {
        const obj = JSON.parse(raw);
        if (obj && typeof obj === "object") {
          Object.keys(obj).forEach((k) => {
            if (obj[k] != null) map[k] = String(obj[k]);
          });
          return map;
        }
      } catch (_) {}
    }
    raw.split(";").forEach((part) => {
      const idx = part.indexOf("=");
      if (idx <= 0) return;
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k && v) map[k] = v;
    });
    if (!map.token && !raw.includes("=")) {
      map.token = raw;
    }
    return map;
  }

  function decodeTokenVal(rawVal) {
    let val = String(rawVal || "").trim();
    if (!val) return "";
    if (/%[0-9A-Fa-f]{2}/.test(val)) {
      try {
        val = decodeURIComponent(val);
      } catch (_) {}
    }
    if (val.startsWith("{")) {
      try {
        const obj = JSON.parse(val);
        if (obj && typeof obj.value === "string" && obj.value.trim()) {
          if (obj.exp && Number(obj.exp) > 0 && Date.now() >= Number(obj.exp)) {
            return "";
          }
          return obj.value.trim();
        }
        if (obj && typeof obj.token === "string" && obj.token.trim()) {
          return obj.token.trim();
        }
      } catch (_) {}
    }
    return val;
  }

  function readSavedToken(kv) {
    const map = kv || parseSessionKv();
    const keys = ["token", "Token", "auth_token", "Authorization"];
    for (let i = 0; i < keys.length; i++) {
      if (map[keys[i]]) {
        const tok = decodeTokenVal(map[keys[i]]);
        if (tok) return tok;
      }
    }
    return "";
  }

  function stripOuterQuotes(v) {
    return String(v || "")
      .trim()
      .replace(/^["']+|["']+$/g, "");
  }

  function getClientIds(kv) {
    const map = kv || parseSessionKv();
    const savedDev = stripOuterQuotes(map.deviceId || "");
    const savedUmid = stripOuterQuotes(map.umid || "");
    if (savedDev) {
      return {
        aliId: savedDev,
        deviceId: savedDev,
        umid: savedUmid || savedDev,
      };
    }
    if (cachedIds) return cachedIds;
    try {
      const saved = Host.storage.get(DEVICE_STORAGE_KEY);
      if (saved && saved.aliId) {
        cachedIds = saved;
        return saved;
      }
    } catch (_) {}
    const uuid = makeRandomUpperUuid();
    cachedIds = { aliId: uuid, deviceId: uuid, umid: uuid };
    try {
      Host.storage.set(DEVICE_STORAGE_KEY, cachedIds);
    } catch (_) {}
    return cachedIds;
  }

  function getClockOffsetMs() {
    try {
      const v = Host.cache.get(OFFSET_CACHE_KEY);
      if (typeof v === "number" && isFinite(v)) return v;
    } catch (_) {}
    return 0;
  }

  function syncClockOffset(res) {
    try {
      const raw = res.header && (res.header("servertimestamp") || res.header("ServerTimestamp"));
      if (!raw) return;
      const srvMs = Number(String(raw).trim());
      if (!isFinite(srvMs) || srvMs < 1e12) return;
      Host.cache.set(OFFSET_CACHE_KEY, Math.trunc(srvMs - Date.now()), 300);
    } catch (_) {}
  }

  function buildSortedSignPath(path, queryObj) {
    if (!queryObj) return path;
    const keys = Object.keys(queryObj).filter(
      (k) => queryObj[k] !== undefined && queryObj[k] !== null && queryObj[k] !== "",
    );
    if (!keys.length) return path;
    keys.sort();
    const parts = keys.map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(String(queryObj[k])));
    return path + "?" + parts.join("&");
  }

  function decryptResponseEnvelope(rawText) {
    const trimmed = String(rawText || "").trim();
    if (!trimmed) Host.raise("PARSE_ERROR", "人人视频接口返回空响应");
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      return JSON.parse(trimmed);
    }
    const clean = trimmed.replace(/^"+|"+$/g, "").replace(/\s+/g, "");
    const decoded = Host.crypto.aesDecrypt({
      data: clean,
      dataEncoding: "base64",
      key: RESP_AES_KEY,
      keyEncoding: "utf8",
      mode: "ecb",
      padding: "pkcs7",
      outputEncoding: "utf8",
    });
    return JSON.parse(decoded);
  }

  function decryptPlayUrl(rawUrl, newSign) {
    const s = String(rawUrl || "").trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    const signStr = String(newSign || "");
    if (signStr.length < 20) Host.raise("PARSE_ERROR", "人人视频播放解密签名无效");
    const aesKey = signStr.slice(4, 20);
    const decoded = Host.crypto.aesDecrypt({
      data: s,
      dataEncoding: "base64",
      key: aesKey,
      keyEncoding: "utf8",
      iv: PLAY_AES_IV,
      ivEncoding: "utf8",
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "utf8",
    });
    return String(decoded || "").trim();
  }

  function parseAuthKeyExpiry(streamUrl) {
    const m = /[?&]auth_key=(\d+)-/i.exec(String(streamUrl || ""));
    if (m && m[1]) {
      const sec = Number(m[1]);
      if (isFinite(sec) && sec > 1e9) return Math.trunc(sec * 1000);
    }
    return Date.now() + 3 * 3600 * 1000;
  }

  function pacePlayIfNeeded(isPlayApi) {
    if (!isPlayApi) return;
    const now = Date.now();
    const diff = now - lastPlayCallAt;
    if (lastPlayCallAt > 0 && diff < 900) {
      try {
        Host.time.sleep(900 - diff);
      } catch (_) {}
    }
    lastPlayCallAt = Date.now();
  }

  async function rrRequest(method, path, queryObj, bodyObj, opts) {
    const options = opts || {};
    const isPlayApi = path === "/m-station/drama/page" || path === "/m-station/drama/play";
    const kv = parseSessionKv();
    const ids = getClientIds(kv);
    const token = options.forceGuest ? "" : readSavedToken(kv);
    const signPath = buildSortedSignPath(path, queryObj);
    const bodyStr = bodyObj !== undefined ? JSON.stringify(bodyObj) : undefined;
    const bases = [PRIMARY_API, FALLBACK_API];

    for (let b = 0; b < bases.length; b++) {
      const base = bases[b];
      for (let retry = 0; retry < 2; retry++) {
        pacePlayIfNeeded(isPlayApi);
        const ts = String(Math.trunc(Date.now() + getClockOffsetMs()));
        const canonical = `${method.toUpperCase()}\naliId:${ids.aliId}\nct:web_pc\ncv:1.0.0\nt:${ts}\n${signPath}`;
        const sigHex = Host.crypto.hmac("sha256", SIGN_KEY, canonical);
        const sign = Host.crypto.hexDecode(sigHex, "base64");
        const headers = {
          "User-Agent": UA,
          Accept: "application/json, text/plain, */*",
          Origin: WEB_ORIGIN,
          Referer: WEB_REFERER,
          clientType: "web_pc",
          ct: "web_pc",
          clientVersion: "1.0.0",
          cv: "1.0.0",
          deviceId: ids.deviceId,
          umid: ids.umid,
          aliId: ids.aliId,
          uet: "9",
          token,
          t: ts,
          "x-ca-sign": sign,
        };
        if (bodyStr !== undefined) headers["Content-Type"] = "application/json";

        let res;
        try {
          res = await Host.http.request({
            method,
            url: base + signPath,
            headers,
            body: bodyStr,
            insecureTls: true,
            timeout: options.timeout || 12,
          });
        } catch (err) {
          if (b === 0) break;
          Host.raise("NETWORK_ERROR", "人人视频网络请求失败: " + String(err && err.message ? err.message : err));
        }

        if (!res) {
          if (b === 0) break;
          Host.raise("NETWORK_ERROR", "人人视频网络无响应");
        }
        syncClockOffset(res);

        if (res.status === 429 && retry === 0) {
          try {
            Host.time.sleep(1200);
          } catch (_) {}
          continue;
        }
        if (res.status >= 500 && b === 0) {
          break;
        }
        if (!res.ok) {
          Host.raise("NETWORK_ERROR", "人人视频 HTTP " + res.status);
        }

        const env = decryptResponseEnvelope(res.body);
        const code = String(env.code == null ? "" : env.code);
        if ((code === "1024" || code === "10032") && !options.allowAuthErr) {
          Host.raise("AUTH_REQUIRED", "人人视频登录态已失效，请重新网页登录");
        }
        if (code !== "" && code !== "0000" && code !== "00000" && !options.allowApiErr) {
          Host.raise("PARSE_ERROR", `人人视频接口异常 (${code}): ${env.msg || ""}`);
        }
        return env;
      }
    }
    Host.raise("NETWORK_ERROR", "人人视频主备接口均不可用");
  }

  function fixPosterUrl(raw) {
    const s = String(raw || "").trim();
    if (!s) return undefined;
    if (s.startsWith("//")) return "https:" + s;
    return s.replace(/^http:\/\//i, "https://");
  }

  function mapKind(rawType) {
    const k = String(rawType || "")
      .trim()
      .toUpperCase();
    if (k === "MOVIE") return "movie";
    if (k === "TV" || k === "SERIES") return "series";
    if (k === "COMIC" || k === "ANIME") return "anime";
    if (k === "VARIETY") return "variety";
    if (k === "DOCUMENTARY") return "documentary";
    return "other";
  }

  function mapDramaCard(d) {
    if (!d || typeof d !== "object") return null;
    const id = d.dramaId != null ? d.dramaId : d.id;
    const title = Host.text.stripHtml(Host.text.htmlUnescape(String(d.title || ""))).trim();
    if (id == null || !title) return null;

    const pic = fixPosterUrl(d.coverUrl || d.cover || d.cover3Url || d.cover3 || d.verticalUrl);
    const remark = String(d.serialStatus || d.playStatus || d.cornerMark || d.subtitle || d.subTitle || "").trim();
    const yr = Number(d.year);
    const sc = Number(d.score);
    let genres;
    if (Array.isArray(d.plotTypeList)) genres = d.plotTypeList.map(String);
    else if (typeof d.plotType === "string" && d.plotType.trim()) genres = d.plotType.trim().split(/[\s,/]+/);

    return {
      vodId: String(id),
      title,
      poster: pic,
      remark: remark || undefined,
      rating: isFinite(sc) && sc > 0 ? sc.toFixed(1) : undefined,
      year: isFinite(yr) && yr > 1900 ? Math.trunc(yr) : undefined,
      region: d.area ? String(d.area).trim() : undefined,
      genres,
      kind: mapKind(d.dramaType || d.classify),
    };
  }

  function buildFilterGroupsFromApi(rawList) {
    const map = Object.create(null);
    (Array.isArray(rawList) ? rawList : []).forEach((grp) => {
      if (!grp || !grp.filterType || !Array.isArray(grp.dramaFilterItemList)) return;
      map[String(grp.filterType)] = grp.dramaFilterItemList
        .map((it) => ({
          value: String(it.value == null ? "" : it.value),
          label: String(it.displayName || it.value || "全部"),
        }))
        .filter((o, idx) => idx === 0 || o.value !== "");
    });

    const groups = [];
    if (map.area && map.area.length > 1) {
      groups.push({ key: "area", name: "地区", defaultValue: "", options: map.area });
    }
    if (map.plotType && map.plotType.length > 1) {
      groups.push({ key: "plotType", name: "类型", defaultValue: "", options: map.plotType });
    }
    if (map.year && map.year.length > 1) {
      groups.push({ key: "year", name: "年份", defaultValue: "", options: map.year });
    }
    groups.push({
      key: "sort",
      name: "排序",
      defaultValue: "hot",
      options:
        map.sort && map.sort.length > 1
          ? map.sort
          : [
              { value: "hot", label: "最热" },
              { value: "new", label: "最新" },
              { value: "discuss", label: "热议" },
            ],
    });
    return groups;
  }

  function buildCategories(rawFilters) {
    const groups = buildFilterGroupsFromApi(rawFilters);
    const baseCats = [
      { id: "TV", name: "电视剧" },
      { id: "MOVIE", name: "电影" },
      { id: "PLAYLET", name: "短剧" },
      { id: "COMIC", name: "动漫" },
      { id: "VARIETY", name: "综艺" },
      { id: "DOCUMENTARY", name: "纪录片" },
    ];
    return baseCats.map((c) => ({ id: c.id, name: c.name, filters: groups }));
  }

  function pickHighestPlayableQuality(sortedItems) {
    const order = ["AI4K", "AI_OD", "HD", "SD"];
    const byCode = Object.create(null);
    (Array.isArray(sortedItems) ? sortedItems : []).forEach((it) => {
      if (it && it.qualityCode) byCode[String(it.qualityCode)] = it;
    });
    for (let i = 0; i < order.length; i++) {
      const it = byCode[order[i]];
      if (it && it.canPlay) return it.qualityCode;
    }
    return "";
  }

  globalThis.KinovoxVod = {
    async home() {
      const [fltRes, idxRes] = await Promise.all([
        rrRequest("GET", "/m-station/drama/get_drama_filter").catch(() => ({ data: [] })),
        rrRequest("POST", "/m-station/drama/drama_filter_search", {}, {
          area: "",
          sort: "hot",
          year: "",
          dramaType: "",
          plotType: "",
          contentLabel: "",
          page: 1,
          rows: 24,
        }),
      ]);
      const categories = buildCategories(fltRes.data);
      const seen = Object.create(null);
      const featured = [];
      (Array.isArray(idxRes.data) ? idxRes.data : []).forEach((d) => {
        const card = mapDramaCard(d);
        if (!card || seen[card.vodId]) return;
        seen[card.vodId] = true;
        featured.push(card);
      });
      return { categories, featured };
    },

    async category({ categoryId, page, filters }) {
      const pg = Math.max(1, Number(page || 1));
      const f = filters || {};
      const rows = 30;
      const body = {
        area: String(f.area || ""),
        sort: String(f.sort || "hot"),
        year: String(f.year || ""),
        dramaType: String(categoryId || ""),
        plotType: String(f.plotType || ""),
        contentLabel: String(f.contentLabel || ""),
        page: pg,
        rows,
      };
      const env = await rrRequest("POST", "/m-station/drama/drama_filter_search", {}, body);
      const list = Array.isArray(env.data) ? env.data : [];
      const items = list.map(mapDramaCard).filter(Boolean);
      const total = Number(env.recordsTotal || 0);
      const totalPages = total > 0 ? Math.max(1, Math.ceil(total / rows)) : undefined;
      const hasMore = items.length >= rows && (total === 0 || pg * rows < total);
      return { items, page: pg, totalPages, hasMore };
    },

    async search({ keyword, page }) {
      const pg = Math.max(1, Number(page || 1));
      const kw = String(keyword || "").trim();
      if (!kw) return { items: [], page: pg, hasMore: false };

      const size = 24;
      const q = {
        keywords: kw,
        size: String(size),
        order: "match",
        isExecuteVipActivity: "true",
      };
      if (pg > 1) {
        let cursor = "";
        try {
          cursor = String(Host.cache.get(`${SEARCH_CURSOR_PREFIX}${kw}:${pg - 1}`) || "");
        } catch (_) {}
        if (!cursor) return { items: [], page: pg, hasMore: false };
        q.search_after = cursor;
      }

      const env = await rrRequest("GET", "/m-station/search/drama", q);
      const list = (env.data && Array.isArray(env.data.searchDramaList) && env.data.searchDramaList) || [];
      const items = list.map(mapDramaCard).filter(Boolean);
      const last = list.length ? list[list.length - 1] : null;
      if (last && last.search_after) {
        try {
          Host.cache.set(`${SEARCH_CURSOR_PREFIX}${kw}:${pg}`, String(last.search_after), 300);
        } catch (_) {}
      }
      const hasMore = Boolean(last && last.search_after && list.length >= size);
      return { items, page: pg, hasMore };
    },

    async detail({ vodId }) {
      const id = String(vodId || "").trim();
      if (!id) Host.raise("PARSE_ERROR", "人人视频缺少剧集 ID");

      const [pageEnv, introEnv] = await Promise.all([
        rrRequest("GET", "/m-station/drama/page", {
          dramaId: id,
          hsdrOpen: "0",
          isAgeLimit: "0",
          hevcOpen: "0",
          quality: "HD",
          tria4k: "0",
        }),
        rrRequest("GET", "/m-station/drama/intro", { dramaId: id }).catch(() => null),
      ]);

      const d = pageEnv.data || {};
      const info = d.dramaInfo || {};
      const card = mapDramaCard(info) || { vodId: id, title: String(info.title || "人人视频") };
      const rawEps = Array.isArray(d.episodeList) ? d.episodeList : [];
      const episodes = rawEps
        .filter((ep) => ep && (ep.sid || ep.id != null))
        .map((ep, idx) => {
          const epNo = Number(ep.episodeNo);
          const sid = String(ep.sid || ep.id);
          const title = String(ep.title || "").trim();
          const name = title || (epNo > 0 ? "第" + Math.trunc(epNo) + "集" : "第" + (idx + 1) + "集");
          return {
            episodeId: sid,
            name,
            index: idx,
            episodeNumber: epNo > 0 ? Math.trunc(epNo) : idx + 1,
            playData: JSON.stringify({ dramaId: id, episodeSid: sid }),
          };
        });

      const synopsisRaw = (introEnv && introEnv.data && introEnv.data.intro) || info.brief || info.description;
      return {
        vodId: id,
        title: card.title,
        poster: card.poster,
        remark: card.remark,
        rating: card.rating,
        year: card.year,
        region: card.region,
        genres: card.genres,
        kind: card.kind,
        synopsis: synopsisRaw ? Host.text.stripHtml(String(synopsisRaw)).trim() : undefined,
        actors: typeof info.actor === "string" ? info.actor.split(/[,/]/).map((s) => s.trim()).filter(Boolean) : undefined,
        directors:
          typeof info.director === "string" ? info.director.split(/[,/]/).map((s) => s.trim()).filter(Boolean) : undefined,
        sources: [{ sourceId: "renren", name: "人人视频", episodes }],
      };
    },

    async play({ vodId, episodeId, playData }) {
      let dramaId = String(vodId || "").trim();
      let episodeSid = String(episodeId || "").trim();
      if (playData) {
        try {
          const parsed = JSON.parse(String(playData));
          if (parsed.dramaId) dramaId = String(parsed.dramaId);
          if (parsed.episodeSid) episodeSid = String(parsed.episodeSid);
        } catch (_) {
          if (!episodeSid) episodeSid = String(playData);
        }
      }
      if (!dramaId || !episodeSid) Host.raise("PARSE_ERROR", "人人视频播放参数不完整");

      const hasToken = Boolean(readSavedToken());
      const desiredQuality = hasToken ? "AI4K" : "SD";
      async function fetchPlayWithFallback(quality, retryFlag) {
        const q = {
          dramaId,
          episodeSid,
          quality,
          hsdrOpen: "0",
          hevcOpen: "0",
          tria4k: "0",
        };
        if (retryFlag) q.retryFlag = String(retryFlag);
        return rrRequest("GET", "/m-station/drama/play", q, undefined, { allowApiErr: true });
      }

      let env = await fetchPlayWithFallback(desiredQuality, "");
      let data = env.data || {};
      let rawUrl = data.m3u8 && data.m3u8.url ? String(data.m3u8.url).trim() : "";

      if (Array.isArray(data.sortedItems)) {
        const bestPlayable = pickHighestPlayableQuality(data.sortedItems);
        const orderRank = { AI4K: 4, AI_OD: 3, HD: 2, SD: 1 };
        const shouldSwitch =
          (!rawUrl && bestPlayable && bestPlayable !== desiredQuality) ||
          (bestPlayable &&
            bestPlayable !== desiredQuality &&
            (orderRank[bestPlayable] || 0) > (orderRank[desiredQuality] || 0));
        if (shouldSwitch) {
          env = await fetchPlayWithFallback(bestPlayable, "");
          data = env.data || {};
          rawUrl = data.m3u8 && data.m3u8.url ? String(data.m3u8.url).trim() : "";
        }
      }

      if (!rawUrl) {
        const sorted = Array.isArray(data.sortedItems) ? data.sortedItems : [];
        const needLogin = sorted.some((it) => it && it.canShowLogin);
        if (!hasToken && needLogin) {
          Host.raise("AUTH_REQUIRED", "当前剧集需登录人人视频账号后方可观看");
        }
        const needVip = sorted.some((it) => it && it.canShowVip);
        Host.raise("PARSE_ERROR", needVip ? "该剧集需要人人视频 VIP 权限" : env.msg || "人人视频未返回有效播放地址");
      }

      let activeQuality = (data.m3u8 && data.m3u8.currentQuality) || desiredQuality;
      let finalUrl = decryptPlayUrl(rawUrl, data.newSign);
      if (!/^https?:\/\//i.test(finalUrl)) {
        Host.raise("PARSE_ERROR", "人人视频播放地址解密失败");
      }

      // Probe primary CDN once; if edge node rejects (403/5xx), fall back to AliCDN (retryFlag=3).
      try {
        const probe = await Host.http.request({
          method: "GET",
          url: finalUrl,
          headers: { "User-Agent": UA, Referer: WEB_REFERER, Range: "bytes=0-1" },
          insecureTls: true,
          timeout: 5,
        });
        if (!probe || probe.status >= 400) {
          const fallbackEnv = await fetchPlayWithFallback(activeQuality, "3");
          const fData = fallbackEnv.data || {};
          const fRaw = fData.m3u8 && fData.m3u8.url ? String(fData.m3u8.url).trim() : "";
          if (fRaw) {
            const fUrl = decryptPlayUrl(fRaw, fData.newSign);
            if (/^https?:\/\//i.test(fUrl)) {
              data = fData;
              finalUrl = fUrl;
              activeQuality = (fData.m3u8 && fData.m3u8.currentQuality) || activeQuality;
            }
          }
        }
      } catch (_) {}

      const qCode = activeQuality;
      const qLabels = { AI4K: "AI 4K", AI_OD: "蓝光", HD: "高清", SD: "标清" };
      const qNumMap = { AI4K: 2160, AI_OD: 1080, HD: 720, SD: 480 };
      const startSec = Number(data.m3u8 && data.m3u8.startingLength ? data.m3u8.startingLength : 0) / 1000;
      const openSec = Number(data.m3u8 && data.m3u8.openingLength ? data.m3u8.openingLength : 0) / 1000;
      const segments = [];
      if (startSec > 0) segments.push({ start: 0, end: startSec, kind: "ad" });

      const streams = [
        {
          label: qLabels[qCode] || String(qCode || "默认线路"),
          quality: qNumMap[qCode] || null,
          url: finalUrl,
          relay: "auto",
          expiresAt: parseAuthKeyExpiry(finalUrl),
          headers: {
            "User-Agent": UA,
            Referer: WEB_REFERER,
          },
        },
      ];
      const seenUrls = Object.create(null);
      seenUrls[finalUrl] = true;
      const extraOrder = ["AI4K", "AI_OD", "HD", "SD"];
      const playableExtras = (Array.isArray(data.sortedItems) ? data.sortedItems : [])
        .filter((it) => it && it.canPlay && it.qualityCode && it.qualityCode !== qCode)
        .map((it) => String(it.qualityCode))
        .sort((a, b) => extraOrder.indexOf(a) - extraOrder.indexOf(b))
        .slice(0, 2);
      for (let ei = 0; ei < playableExtras.length; ei++) {
        const ec = playableExtras[ei];
        try {
          const eEnv = await fetchPlayWithFallback(ec, "");
          const eData = (eEnv && eEnv.data) || {};
          const eRaw = eData.m3u8 && eData.m3u8.url ? String(eData.m3u8.url).trim() : "";
          if (!eRaw) continue;
          const eUrl = decryptPlayUrl(eRaw, eData.newSign);
          if (!/^https?:\/\//i.test(eUrl) || seenUrls[eUrl]) continue;
          seenUrls[eUrl] = true;
          const resolvedCode = String((eData.m3u8 && eData.m3u8.currentQuality) || ec);
          streams.push({
            label: qLabels[resolvedCode] || resolvedCode,
            quality: qNumMap[resolvedCode] || qNumMap[ec] || null,
            url: eUrl,
            relay: "auto",
            expiresAt: parseAuthKeyExpiry(eUrl),
            headers: {
              "User-Agent": UA,
              Referer: WEB_REFERER,
            },
          });
        } catch (_) {}
      }
      streams.sort((a, b) => (Number(b.quality) || 0) - (Number(a.quality) || 0));

      return {
        streams,
        skip:
          openSec > startSec || segments.length > 0
            ? {
                intro: openSec > startSec ? [startSec, openSec] : null,
                segments,
              }
            : null,
        renewable: true,
      };
    },
  };
})();
