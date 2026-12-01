// Ported from XPTV yiys.js -> KinoDeck script_js (QuickJS Sandbox)
(function () {
  const HOST = "https://aleig4ah.yiys05.com";
  const UA = "Android/OkHttp";
  const PUB_KEY =
    "-----BEGIN PUBLIC KEY-----\n" +
    "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAw4qpeOgv+MeXi57MVPqZ\n" +
    "F7SRmHR3FUelCTfrvI6vZ8kgTPpe1gMyP/8ZTvedTYjTDMqZBmn8o8Ym98yTx3z\n" +
    "HaskPpmDR80e+rcRciPoYZcWNpwpFkrHp1l6Pjs9xHLXzf3U+N3a8QneY+jSMvgM\n" +
    "br00DC4XfvamfrkPMXQ+x9t3gNcP5YtuRhGFREBKP2q20gP783MCOBFwyxhZTIA\n" +
    "sFiXrLkgZ97uaUAtqW6wtKR4HWpeaN+RLLxhBdnVjuMc9jaBl6sHMdSvTJgAajBT\n" +
    "Ad6LLA9cDmbGTxH7RGp//iZU86kFhxGl5yssZvBcx/K95ADeTmLKCsabexZVZ0Fu\n" +
    "3dDQIDAQAB\n" +
    "-----END PUBLIC KEY-----";

  const APP_ID_KEY = "yiys:appId";
  const TOKEN_KEY = "yiys:token";

  function ts() {
    return String(Math.floor(Host.time.nowMillis() / 1000));
  }

  function ensureAppId() {
    const cached = Host.cache.get(APP_ID_KEY);
    if (cached && /^[0-9a-f]{16}$/i.test(String(cached))) {
      return String(cached);
    }
    const id = String(Host.crypto.randomBytes(8, "hex"));
    Host.cache.set(APP_ID_KEY, id);
    return id;
  }

  function qs(obj) {
    const keys = Object.keys(obj);
    const out = [];
    for (var i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = obj[k];
      if (v === undefined || v === null || v === "") continue;
      out.push(Host.codec.urlEncode(k) + "=" + Host.codec.urlEncode(String(v)));
    }
    return out.join("&");
  }

  function computeHash(params, token) {
    const keys = Object.keys(params).sort();
    const pairs = [];
    for (var i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = params[k];
      if (v === undefined || v === null || v === "") continue;
      pairs.push(k + "=" + String(v));
    }
    return Host.crypto.sha256(pairs.join("&") + "&token=" + token);
  }

  async function refreshToken(appId) {
    const resp = await Host.http.post(
      HOST + "/vod-app/index/getGenerateKey",
      qs({ appID: appId, timestamp: ts() }),
      {
        headers: {
          "User-Agent": UA,
          "APP-ID": appId,
          Authorization: "",
          "X-Auth-Flow": "1",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        insecureTls: true,
        timeout: 15,
      }
    );
    const json = resp && resp.json ? resp.json() : null;
    if (!json || !json.data) {
      Host.raise("AUTH_ERROR", "yiys getGenerateKey failed");
    }
    const token = Host.crypto.rsaPublicDecrypt({
      data: String(json.data),
      publicKey: PUB_KEY,
      padding: "pkcs1",
      dataEncoding: "base64",
      outputEncoding: "utf8",
    });
    if (!token) {
      Host.raise("AUTH_ERROR", "yiys RSA token decrypt returned empty");
    }
    Host.cache.set(TOKEN_KEY, token);
    return token;
  }

  async function ensureToken(appId, force) {
    if (!force) {
      const cached = Host.cache.get(TOKEN_KEY);
      if (cached) return String(cached);
    }
    return refreshToken(appId);
  }

  async function apiReq(path, payload) {
    const appId = ensureAppId();
    let token = await ensureToken(appId, false);
    const body = qs(payload);

    for (var attempt = 0; attempt < 2; attempt++) {
      const headers = {
        "User-Agent": UA,
        "APP-ID": appId,
        Authorization: "",
        "X-HASH-Data": computeHash(payload, token),
        "Content-Type": "application/x-www-form-urlencoded",
      };
      const resp = await Host.http.post(HOST + path, body, {
        headers: headers,
        insecureTls: true,
        timeout: 15,
      });
      if (resp && resp.status === 400 && attempt === 0) {
        token = await ensureToken(appId, true);
        continue;
      }
      if (!resp || !resp.ok) {
        Host.raise("HTTP_ERROR", "yiys HTTP " + (resp ? resp.status : 0) + " on " + path);
      }
      return resp.json();
    }
    Host.raise("HTTP_ERROR", "yiys failed after retry on " + path);
  }

  function cleanText(raw) {
    return String(raw || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function splitNames(raw) {
    return cleanText(raw)
      .split(/[,，/\s]+/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  function parseYear(raw) {
    const m = /(\d{4})/.exec(String(raw || ""));
    if (!m) return null;
    const n = parseInt(m[1], 10);
    return n >= 1900 && n <= 2100 ? n : null;
  }

  function mapCard(v) {
    if (!v || !v.id || !v.name) return null;
    return {
      vodId: String(v.id),
      title: cleanText(v.name),
      poster: v.vodPic ? String(v.vodPic) : null,
      remark: cleanText(v.vodRemarks || "") || null,
    };
  }

  function buildFilters(ext) {
    if (!ext || typeof ext !== "object") return [];
    const groups = [];
    const defs = [
      ["classType", "类型", ext.class],
      ["area", "地区", ext.area],
      ["lang", "语言", ext.lang],
      ["year", "年份", ext.year],
    ];
    for (var i = 0; i < defs.length; i++) {
      const key = defs[i][0];
      const label = defs[i][1];
      const raw = defs[i][2];
      if (!raw) continue;
      const opts = [{ label: "全部", value: "" }];
      String(raw).split(",").forEach(function (s) {
        const t = s.trim();
        if (t) opts.push({ label: t, value: t });
      });
      if (opts.length > 1) groups.push({ key: key, name: label, options: opts });
    }
    groups.push({
      key: "sort",
      name: "排序",
      options: [
        { label: "最新", value: "time" },
        { label: "最热", value: "hits" },
        { label: "评分", value: "score" },
      ],
    });
    return groups;
  }

  function cdnScore(url) {
    const u = String(url || "").toLowerCase();
    // Prefer direct reliable HLS CDNs ahead of known flaky ones when multiple exist.
    if (u.indexOf("kuktxu") >= 0 || u.indexOf("lz") >= 0 || u.indexOf("ffzy") >= 0 || u.indexOf("bfvvs") >= 0) {
      return 1;
    }
    if (u.indexOf("xluuss") >= 0 || u.indexOf("jisuzyv") >= 0) {
      return 20;
    }
    if (/\.(m3u8|mp4)([?#]|$)/i.test(u)) return 5;
    return 15;
  }

  globalThis.KinoDeckVod = {
    async home() {
      const typesJson = await apiReq("/vod-app/type/list", { timestamp: ts() });
      const list = Array.isArray(typesJson && typesJson.data) ? typesJson.data : [];
      const categories = list.map(function (it) {
        return {
          id: String(it.typeId),
          name: cleanText(it.typeName),
          filters: buildFilters(it.type_extend_obj),
        };
      });
      let featured = [];
      if (categories.length > 0) {
        const firstJson = await apiReq("/vod-app/vod/list", {
          tid: categories[0].id,
          page: "1",
          limit: "20",
          by: "time",
          timestamp: ts(),
        });
        const rows = (firstJson && firstJson.data && Array.isArray(firstJson.data.data) && firstJson.data.data) || [];
        featured = rows.map(mapCard).filter(Boolean);
      }
      return { categories: categories, featured: featured };
    },

    async category(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const tid = String((payload && payload.categoryId) || "1").trim() || "1";
      const f = (payload && payload.filters) || {};
      const reqPayload = {
        tid: tid,
        page: String(page),
        limit: "20",
        by: String(f.sort || "time"),
        timestamp: ts(),
      };
      if (f.classType) reqPayload.classType = String(f.classType);
      if (f.area) reqPayload.area = String(f.area);
      if (f.lang) reqPayload.lang = String(f.lang);
      if (f.year) reqPayload.year = String(f.year);

      const json = await apiReq("/vod-app/vod/list", reqPayload);
      const data = (json && json.data) || {};
      const rows = Array.isArray(data.data) ? data.data : [];
      const totalPages = Math.max(page, parseInt(data.totalPageCount || page, 10) || page);
      return {
        items: rows.map(mapCard).filter(Boolean),
        page: page,
        totalPages: totalPages,
        hasMore: page < totalPages && rows.length > 0,
      };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: 1, totalPages: 1, hasMore: false };
      const json = await apiReq("/vod-app/vod/segSearch", {
        key: kw,
        limit: "20",
        page: String(page),
        timestamp: ts(),
      });
      const data = (json && json.data) || {};
      const rows = Array.isArray(data.data) ? data.data : [];
      const totalPages = Math.max(page, parseInt(data.totalPageCount || page, 10) || page);
      return {
        items: rows.map(mapCard).filter(Boolean),
        page: page,
        totalPages: totalPages,
        hasMore: page < totalPages && rows.length > 0,
      };
    },

    async detail(payload) {
      const vid = String((payload && payload.vodId) || "").trim();
      const json = await apiReq("/vod-app/vod/info", {
        vodId: vid,
        timestamp: ts(),
      });
      const d = (json && json.data) || {};
      const rawSources = (Array.isArray(d.vodSources) ? d.vodSources : []).slice().sort(function (a, b) {
        const aUrls = (a && a.vodPlayList && a.vodPlayList.urls) || [];
        const bUrls = (b && b.vodPlayList && b.vodPlayList.urls) || [];
        const aScore = aUrls[0] ? cdnScore(aUrls[0].url) : 50;
        const bScore = bUrls[0] ? cdnScore(bUrls[0].url) : 50;
        if (aScore !== bScore) return aScore - bScore;
        return (a.sort || 0) - (b.sort || 0);
      });

      const sources = [];
      for (var i = 0; i < rawSources.length; i++) {
        const src = rawSources[i];
        const urls = (src && src.vodPlayList && Array.isArray(src.vodPlayList.urls) && src.vodPlayList.urls) || [];
        const eps = [];
        for (var j = 0; j < urls.length; j++) {
          const u = urls[j];
          if (!u || !u.url) continue;
          eps.push({
            episodeId: (src.sourceCode || "s" + i) + "_" + j,
            name: cleanText(u.name) || "第" + (j + 1) + "集",
            index: eps.length,
            playData: JSON.stringify({ sourceCode: src.sourceCode || "", url: String(u.url) }),
          });
        }
        if (eps.length > 0) {
          sources.push({
            sourceId: String(src.sourceCode || "src_" + i),
            name: cleanText(src.sourceName || src.sourceCode || "线路" + (i + 1)),
            episodes: eps,
          });
        }
      }

      return {
        vodId: String(d.id || vid),
        title: cleanText(d.vodName || d.name || "影片 " + vid),
        poster: d.vodPic ? String(d.vodPic) : null,
        remark: cleanText(d.vodRemarks || "") || null,
        year: parseYear(d.vodYear),
        region: cleanText(d.vodArea || "") || null,
        genres: splitNames(d.vodClass || ""),
        actors: splitNames(d.vodActor || ""),
        directors: splitNames(d.vodDirector || ""),
        synopsis: cleanText(d.vodContent || d.vodBlurb || "") || null,
        sources: sources,
      };
    },

    async play(payload) {
      const raw = String((payload && payload.playData) || "").trim();
      let info;
      try {
        info = JSON.parse(raw);
      } catch (_) {
        info = { sourceCode: "", url: raw };
      }
      const rawUrl = String((info && info.url) || "").trim();
      const sourceCode = String((info && info.sourceCode) || "").trim();
      if (!rawUrl) Host.raise("NO_STREAM", "yiys empty playData");

      if (/^https?:\/\//i.test(rawUrl) && /\.(m3u8|mp4|flv|mkv|ts)([?#]|$)/i.test(rawUrl)) {
        return {
          streams: [{ label: "默认线路", url: rawUrl, userAgent: UA, headers: {} }],
        };
      }

      try {
        const urlEncode = /^https?:\/\//i.test(rawUrl) ? Host.codec.urlEncode(rawUrl) : rawUrl;
        const json = await apiReq("/vod-app/vod/playUrl", {
          sourceCode: sourceCode,
          timestamp: ts(),
          urlEncode: urlEncode,
        });
        const playUrl = String((json && json.data && json.data.url) || "").trim();
        if (/^https?:\/\//i.test(playUrl)) {
          return {
            streams: [{ label: "默认线路", url: playUrl, userAgent: UA, headers: {} }],
          };
        }
      } catch (_) {}

      if (/^https?:\/\//i.test(rawUrl)) {
        return {
          streams: [{ label: "默认线路", url: rawUrl, userAgent: UA, headers: {} }],
        };
      }
      Host.raise("NO_STREAM", "yiys failed to resolve stream URL");
    },
  };
})();
