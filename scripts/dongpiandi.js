// Ported from margbug01/MyDouyin (dongpian plugin.ts) -> Kinovox script_js (QuickJS Sandbox)
/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  "use strict";

  const DEFAULT_BASE = "https://www.dongpian.ai";
  const DEFAULT_HOST = "www.dongpian.ai";
  const UA =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const DEFAULT_SECRET =
    "8b9a908a05eac640e1ee06f52acaa741bfe4ba9e004eeffdbeb635e532e06666";
  const CLIENT_NAME = "movie-search-frontend";
  const CLIENT_VERSION = "1.0.0";
  const PROTOCOL_VERSION = "2026-07-05.library-v2.playback-v1";
  const SECRET_STORAGE_KEY = "dongpiandi:hmac_secret";
  const SESSION_STORAGE_KEY = "dongpiandi:anon_cookie";
  const SESSION_CACHE_KEY = "dongpiandi:anon_cookie_ttl";

  let memorySecret = "";
  let memoryCookie = "";

  function baseOf(config) {
    const raw = String((config && config.baseUrl) || DEFAULT_BASE)
      .trim()
      .replace(/\/+$/, "");
    return /^https?:\/\//i.test(raw) ? raw : DEFAULT_BASE;
  }

  function hostOf(base) {
    const m = /^https?:\/\/([^/:?#]+)/i.exec(base);
    return m ? m[1] : DEFAULT_HOST;
  }

  function getSecret() {
    if (memorySecret) return memorySecret;
    try {
      const saved = Host.storage.get(SECRET_STORAGE_KEY);
      if (typeof saved === "string" && /^[0-9a-f]{64,68}$/i.test(saved.trim())) {
        memorySecret = saved.trim();
        return memorySecret;
      }
    } catch (_) {}
    return DEFAULT_SECRET;
  }

  function saveSecret(secret) {
    memorySecret = secret;
    try {
      Host.storage.set(SECRET_STORAGE_KEY, secret);
    } catch (_) {}
  }

  function randomHex16() {
    try {
      if (Host.crypto && typeof Host.crypto.randomBytes === "function") {
        const h = Host.crypto.randomBytes(16, "hex");
        if (typeof h === "string" && h.length >= 32) return h.slice(0, 32).toLowerCase();
      }
    } catch (_) {}
    let out = "";
    for (let i = 0; i < 32; i++) {
      out += Math.floor(Math.random() * 16).toString(16);
    }
    return out;
  }

  function buildQuery(pairs) {
    const out = [];
    for (let i = 0; i < pairs.length; i++) {
      const k = pairs[i][0];
      const v = pairs[i][1];
      if (v === undefined || v === null || v === "") continue;
      out.push(encodeURIComponent(String(k)) + "=" + encodeURIComponent(String(v)));
    }
    return out.length ? "?" + out.join("&") : "";
  }

  function buildSignedHeaders(siteHost, method, pathAndQuery, secret, hasBody, cookie) {
    const ts = String(Math.trunc(Date.now()));
    const nonce = randomHex16();
    const canonical = `${method.toUpperCase()}\n${pathAndQuery}\n${ts}\n${nonce}`;
    const sig = Host.crypto.hmac("sha256", secret, canonical);
    const headers = {
      "User-Agent": UA,
      Accept: "application/json",
      "X-AI-Movie-Site-Host": siteHost,
      "x-ai-movie-client-name": CLIENT_NAME,
      "x-ai-movie-client-version": CLIENT_VERSION,
      "x-ai-movie-protocol-version": PROTOCOL_VERSION,
      "x-ai-movie-timestamp": ts,
      "x-ai-movie-nonce": nonce,
      "x-ai-movie-signature": sig,
    };
    if (hasBody) headers["Content-Type"] = "application/json";
    if (cookie) headers.Cookie = cookie;
    return headers;
  }

  function extractSecretFromJs(js) {
    const src = String(js || "");
    const idx = src.indexOf("x-ai-movie-signature");
    const scopes = [];
    if (idx >= 0) {
      scopes.push(src.slice(Math.max(0, idx - 512), Math.min(src.length, idx + 1024)));
    }
    scopes.push(src);
    const re = /["']([0-9a-f]{64,68})["']/gi;
    for (let s = 0; s < scopes.length; s++) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(scopes[s])) !== null) {
        const cand = m[1].toLowerCase();
        if (!/^([0-9a-f])\1+$/.test(cand)) return cand;
      }
    }
    return "";
  }

  async function refreshSecretFromHome(base) {
    const res = await Host.http.get(base + "/", {
      headers: { "User-Agent": UA },
      insecureTls: true,
      timeout: 12,
    });
    if (!res || !res.ok) return "";
    const html = String(res.body || "");
    const seen = Object.create(null);
    const urls = [];
    const patterns = [
      /(?:src|href)=["']([^"']*movie-card-runtime-[^"']*\.js[^"']*)["']/gi,
      /(?:src|href)=["']([^"']*assets\/[^"']+\.js[^"']*)["']/gi,
    ];
    for (let p = 0; p < patterns.length; p++) {
      const re = patterns[p];
      let m;
      while ((m = re.exec(html)) !== null && urls.length < 6) {
        const abs = Host.text.resolveUrl(base + "/", m[1]);
        if (abs && !seen[abs]) {
          seen[abs] = true;
          urls.push(abs);
        }
      }
    }
    for (let i = 0; i < urls.length; i++) {
      const jsRes = await Host.http.get(urls[i], {
        headers: { "User-Agent": UA },
        insecureTls: true,
        timeout: 12,
      });
      if (!jsRes || !jsRes.ok) continue;
      const found = extractSecretFromJs(jsRes.body);
      if (found) {
        saveSecret(found);
        return found;
      }
    }
    return "";
  }

  function extractCookieFromResponse(res) {
    const list = [];
    if (Array.isArray(res.setCookieHeaders)) {
      for (let i = 0; i < res.setCookieHeaders.length; i++) {
        list.push(String(res.setCookieHeaders[i] || ""));
      }
    }
    const rawHeader = res.header && res.header("set-cookie");
    if (rawHeader) list.push(String(rawHeader));

    let chosen = "";
    for (let i = 0; i < list.length; i++) {
      const re = /ai_movie_session=([^;\s,]+)/g;
      let m;
      while ((m = re.exec(list[i])) !== null) {
        if (m[1] && m[1].length > 10) {
          chosen = "ai_movie_session=" + m[1];
        }
      }
    }
    return chosen;
  }

  async function apiRequest(base, method, pathAndQuery, bodyObj, options) {
    const opts = options || {};
    const siteHost = hostOf(base);
    const bodyStr = bodyObj !== undefined ? JSON.stringify(bodyObj) : undefined;
    let secret = getSecret();

    for (let attempt = 0; attempt < 3; attempt++) {
      const headers = buildSignedHeaders(
        siteHost,
        method,
        pathAndQuery,
        secret,
        bodyStr !== undefined,
        opts.cookie || "",
      );
      const res = await Host.http.request({
        method,
        url: base + pathAndQuery,
        headers,
        body: bodyStr,
        insecureTls: true,
        timeout: opts.timeout || 12,
      });
      if (!res) Host.raise("NETWORK_ERROR", "懂片帝网络无响应");

      if (res.status === 401 && !opts._refreshedSecret) {
        const raw = String(res.body || "");
        if (raw.indexOf("invalid_request_signature") >= 0) {
          const nextSecret = await refreshSecretFromHome(base);
          if (nextSecret && nextSecret !== secret) {
            secret = nextSecret;
            opts._refreshedSecret = true;
            continue;
          }
        }
      }

      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < 1) {
        try {
          Host.time.sleep(220);
        } catch (_) {}
        continue;
      }

      if (!res.ok) {
        return { ok: false, status: res.status, body: String(res.body || ""), res };
      }
      let json = {};
      try {
        json = res.json() || {};
      } catch (_) {
        Host.raise("PARSE_ERROR", "懂片帝返回非 JSON 响应");
      }
      return { ok: true, status: res.status, data: json, res };
    }
    Host.raise("NETWORK_ERROR", "懂片帝请求失败");
  }

  async function apiJson(base, method, pathAndQuery, bodyObj, options) {
    const out = await apiRequest(base, method, pathAndQuery, bodyObj, options);
    if (!out.ok) {
      Host.raise("NETWORK_ERROR", "懂片帝 HTTP " + out.status);
    }
    return out.data;
  }

  async function ensureAnonCookie(base, forceRefresh) {
    if (!forceRefresh) {
      if (memoryCookie) return memoryCookie;
      try {
        const cached = Host.cache.get(SESSION_CACHE_KEY);
        if (typeof cached === "string" && cached) {
          memoryCookie = cached;
          return cached;
        }
      } catch (_) {}
      try {
        const stored = Host.storage.get(SESSION_STORAGE_KEY);
        if (typeof stored === "string" && stored) {
          memoryCookie = stored;
          try {
            Host.cache.set(SESSION_CACHE_KEY, stored, 3600);
          } catch (_) {}
          return stored;
        }
      } catch (_) {}
    } else {
      memoryCookie = "";
      try {
        Host.cache.del(SESSION_CACHE_KEY);
      } catch (_) {}
      try {
        Host.storage.del(SESSION_STORAGE_KEY);
      } catch (_) {}
    }

    const res = await apiJson(base, "POST", "/v1/users/anonymous", {}, { timeout: 10 });
    void res;
    // Wait: apiJson strips response object; use apiRequest to read setCookieHeaders cleanly
    return "";
  }

  async function obtainAnonCookie(base, forceRefresh) {
    if (!forceRefresh) {
      if (memoryCookie) return memoryCookie;
      try {
        const cached = Host.cache.get(SESSION_CACHE_KEY);
        if (typeof cached === "string" && cached) {
          memoryCookie = cached;
          return cached;
        }
      } catch (_) {}
      try {
        const stored = Host.storage.get(SESSION_STORAGE_KEY);
        if (typeof stored === "string" && stored) {
          memoryCookie = stored;
          try {
            Host.cache.set(SESSION_CACHE_KEY, stored, 3600);
          } catch (_) {}
          return stored;
        }
      } catch (_) {}
    } else {
      memoryCookie = "";
      try {
        Host.cache.del(SESSION_CACHE_KEY);
      } catch (_) {}
      try {
        Host.storage.del(SESSION_STORAGE_KEY);
      } catch (_) {}
    }

    const out = await apiRequest(base, "POST", "/v1/users/anonymous", {}, { timeout: 10 });
    if (!out.ok) return "";
    const cookie = extractCookieFromResponse(out.res);
    if (!cookie) return "";
    memoryCookie = cookie;
    try {
      Host.cache.set(SESSION_CACHE_KEY, cookie, 3600);
    } catch (_) {}
    try {
      Host.storage.set(SESSION_STORAGE_KEY, cookie);
    } catch (_) {}
    return cookie;
  }
  void ensureAnonCookie;

  function mapKind(rawKind) {
    const k = String(rawKind || "")
      .trim()
      .toLowerCase();
    if (k === "movie") return "movie";
    if (k === "series" || k === "tv") return "series";
    if (k === "anime" || k === "comic") return "anime";
    if (k === "variety") return "variety";
    if (k === "documentary") return "documentary";
    return "other";
  }

  function mapCard(base, w) {
    if (!w || typeof w !== "object") return null;
    const id = w.variant_id || w.selected_variant_id || w.default_variant_id || w.id;
    const title = Host.text.stripHtml(Host.text.htmlUnescape(String(w.title || ""))).trim();
    if (!id || !title) return null;

    let poster = String(w.poster_url || "").trim();
    if (poster) poster = Host.text.resolveUrl(base + "/", poster);
    let backdrop = String(w.backdrop_url || w.carousel_url || "").trim();
    if (backdrop) backdrop = Host.text.resolveUrl(base + "/", backdrop);

    let scoreRaw = w.score != null ? w.score : w.douban_score != null ? w.douban_score : w.rating;
    let rating;
    if (typeof scoreRaw === "number" && scoreRaw > 0) {
      rating = scoreRaw.toFixed(1);
    } else if (typeof scoreRaw === "string") {
      const s = scoreRaw.trim();
      if (s && s !== "0" && s !== "0.0") rating = s;
    }

    const yr = Number(w.year);
    return {
      vodId: String(id),
      title,
      poster: poster || undefined,
      backdrop: backdrop || undefined,
      remark: w.remarks
        ? String(w.remarks).trim()
        : w.episode_progress_text
          ? String(w.episode_progress_text).trim()
          : undefined,
      rating,
      year: yr > 1900 ? Math.trunc(yr) : undefined,
      region: w.area ? String(w.area).trim() : undefined,
      genres: Array.isArray(w.genres) ? w.genres.map(String) : undefined,
      kind: mapKind(w.content_kind),
    };
  }

  function buildFilterGroups() {
    return [
      {
        key: "genre",
        name: "类型",
        defaultValue: "",
        options: [
          { value: "", label: "全部" },
          { value: "剧情", label: "剧情" },
          { value: "喜剧", label: "喜剧" },
          { value: "动作", label: "动作" },
          { value: "爱情", label: "爱情" },
          { value: "科幻", label: "科幻" },
          { value: "悬疑", label: "悬疑" },
          { value: "惊悚", label: "惊悚" },
          { value: "犯罪", label: "犯罪" },
          { value: "动画", label: "动画" },
          { value: "奇幻", label: "奇幻" },
          { value: "古装", label: "古装" },
          { value: "武侠", label: "武侠" },
          { value: "纪录片", label: "纪录片" },
        ],
      },
      {
        key: "area",
        name: "地区",
        defaultValue: "",
        options: [
          { value: "", label: "全部" },
          { value: "中国大陆", label: "中国大陆" },
          { value: "中国香港", label: "中国香港" },
          { value: "中国台湾", label: "中国台湾" },
          { value: "美国", label: "美国" },
          { value: "日本", label: "日本" },
          { value: "韩国", label: "韩国" },
          { value: "英国", label: "英国" },
          { value: "法国", label: "法国" },
          { value: "泰国", label: "泰国" },
        ],
      },
      {
        key: "year",
        name: "年份",
        defaultValue: "",
        options: [
          { value: "", label: "全部" },
          { value: "2026", label: "2026" },
          { value: "2025", label: "2025" },
          { value: "2024", label: "2024" },
          { value: "2023", label: "2023" },
          { value: "2022", label: "2022" },
          { value: "2021", label: "2021" },
          { value: "2020", label: "2020" },
        ],
      },
      {
        key: "sort",
        name: "排序",
        defaultValue: "",
        options: [
          { value: "", label: "默认" },
          { value: "trending", label: "本周热门" },
          { value: "latest", label: "最新上线" },
          { value: "rating", label: "高分优先" },
        ],
      },
    ];
  }

  function normFilterVal(val) {
    const s = String(val || "").trim();
    return !s || s === "all" || s === "全部" ? "" : s;
  }

  function formatEpisodeName(ep, fallbackIdx) {
    const track = String(ep.track || ep.episode_track || "").trim();
    const title = String(ep.title || "").trim();
    const num = Number(ep.number);
    const base = title || (num > 0 ? "第" + Math.trunc(num) + "集" : "第" + (fallbackIdx + 1) + "集");
    return track && track !== "default" && base.indexOf(track) < 0 ? `${track} · ${base}` : base;
  }

  globalThis.KinovoxVod = {
    async home({ config }) {
      const base = baseOf(config);
      const data = await apiJson(
        base,
        "GET",
        "/v1/feed/home?scope=public&mode=preview&sections=6&cards=12",
      );
      const filters = buildFilterGroups();
      const categories = [
        { id: "movie", name: "电影", filters },
        { id: "series", name: "剧集", filters },
        { id: "anime", name: "动漫", filters },
        { id: "variety", name: "综艺", filters },
        { id: "short_drama", name: "短剧", filters },
      ];

      const seen = Object.create(null);
      const featured = [];
      const sections = Array.isArray(data.sections) ? data.sections : [];
      for (let i = 0; i < sections.length; i++) {
        const cards = Array.isArray(sections[i] && sections[i].cards) ? sections[i].cards : [];
        for (let j = 0; j < cards.length; j++) {
          const mapped = mapCard(base, cards[j]);
          if (!mapped || seen[mapped.vodId]) continue;
          seen[mapped.vodId] = true;
          featured.push(mapped);
          if (featured.length >= 24) break;
        }
        if (featured.length >= 24) break;
      }
      return { categories, featured };
    },

    async category({ categoryId, page, filters, config }) {
      const base = baseOf(config);
      const pg = Math.max(1, Number(page || 1));
      const f = filters || {};
      const sortVal = normFilterVal(f.sort);
      const pairs = [
        ["page", String(pg)],
        ["limit", "24"],
        ["kind", normFilterVal(categoryId)],
        ["genre", normFilterVal(f.genre)],
        ["area", normFilterVal(f.area)],
        ["year", normFilterVal(f.year)],
        ["sort", sortVal],
        ["window", sortVal === "trending" ? "week" : ""],
      ];
      const pq = "/v1/browse/catalog" + buildQuery(pairs);
      const raw = await apiJson(base, "GET", pq);
      const cards = Array.isArray(raw.cards) ? raw.cards : [];
      const items = [];
      for (let i = 0; i < cards.length; i++) {
        const mapped = mapCard(base, cards[i]);
        if (mapped) items.push(mapped);
      }
      const pag = raw.pagination || {};
      const outPage = pag.page > 0 ? Math.trunc(pag.page) : pg;
      const hasMore =
        typeof pag.has_more === "boolean"
          ? pag.has_more
          : typeof raw.has_more === "boolean"
            ? raw.has_more
            : items.length >= 24;
      const totalPages = Number(pag.total_pages) > 0 ? Math.trunc(pag.total_pages) : undefined;
      return { items, page: outPage, totalPages, hasMore };
    },

    async search({ keyword, page, config }) {
      const base = baseOf(config);
      const pg = Math.max(1, Number(page || 1));
      const kw = String(keyword || "").trim();
      if (!kw) return { items: [], page: pg, hasMore: false };
      const pq =
        "/v1/browse/catalog" +
        buildQuery([
          ["page", String(pg)],
          ["limit", "24"],
          ["q", kw],
          ["query_mode", "fast_v3"],
          ["search_fields", "all"],
        ]);
      const raw = await apiJson(base, "GET", pq);
      const cards = Array.isArray(raw.cards) ? raw.cards : [];
      const items = [];
      for (let i = 0; i < cards.length; i++) {
        const mapped = mapCard(base, cards[i]);
        if (mapped) items.push(mapped);
      }
      const pag = raw.pagination || {};
      const outPage = pag.page > 0 ? Math.trunc(pag.page) : pg;
      const hasMore =
        typeof pag.has_more === "boolean" ? pag.has_more : items.length >= 24;
      return { items, page: outPage, hasMore };
    },

    async detail({ vodId, config }) {
      const base = baseOf(config);
      const vid = String(vodId || "").trim();
      if (!vid) Host.raise("PARSE_ERROR", "懂片帝缺少片源 ID");

      const env = await apiJson(base, "GET", `/v1/catalog/${encodeURIComponent(vid)}/detail`);
      const cardObj = env.card && (env.card.id || env.card.variant_id || env.card.title) ? env.card : env;
      const baseCard = mapCard(base, cardObj) || { vodId: vid, title: String(env.title || "懂片帝") };

      const allEps = [];
      const seenEp = Object.create(null);
      let offset = 0;
      for (let loop = 0; loop < 50; loop++) {
        const pq =
          `/v1/catalog/${encodeURIComponent(vid)}/episodes` +
          buildQuery([
            ["limit", "48"],
            ["offset", String(offset)],
            ["fallback", "default"],
          ]);
        const epPage = await apiJson(base, "GET", pq);
        const batch = Array.isArray(epPage.episodes) ? epPage.episodes : [];
        let added = 0;
        for (let i = 0; i < batch.length; i++) {
          const ep = batch[i];
          if (!ep || !ep.token) continue;
          const dedupKey = String(ep.id || ep.token || ep.key);
          if (seenEp[dedupKey]) continue;
          seenEp[dedupKey] = true;
          added++;
          allEps.push(ep);
        }
        const pag = epPage.episode_pagination || {};
        offset += batch.length;
        if (
          added === 0 ||
          batch.length === 0 ||
          pag.has_more !== true ||
          (pag.total_count > 0 && offset >= pag.total_count) ||
          allEps.length >= 2000
        ) {
          break;
        }
      }

      const episodes = allEps.map((ep, idx) => {
        const num = Number(ep.number);
        return {
          episodeId: String(ep.id || ep.token),
          name: formatEpisodeName(ep, idx),
          index: idx,
          episodeNumber: num > 0 ? Math.trunc(num) : idx + 1,
          playData: String(ep.token),
        };
      });

      const synopsisRaw = env.description || cardObj.description || cardObj.summary;
      return {
        vodId: baseCard.vodId || vid,
        title: baseCard.title,
        poster: baseCard.poster,
        backdrop: baseCard.backdrop,
        remark: String(env.episode_progress_text || env.remarks || baseCard.remark || "").trim() || undefined,
        rating: baseCard.rating,
        year: baseCard.year,
        region: baseCard.region,
        genres: baseCard.genres,
        kind: baseCard.kind,
        synopsis: synopsisRaw ? Host.text.stripHtml(String(synopsisRaw)).trim() : undefined,
        actors: Array.isArray(cardObj.actors) ? cardObj.actors.map(String) : undefined,
        directors: Array.isArray(cardObj.directors) ? cardObj.directors.map(String) : undefined,
        sources: [{ sourceId: "dongpiandi", name: "懂片帝", episodes }],
      };
    },

    async play({ playData, config }) {
      const base = baseOf(config);
      const token = String(playData || "").trim();
      if (!token) Host.raise("PARSE_ERROR", "缺少播放凭证");

      const resData = await apiJson(
        base,
        "GET",
        `/v1/playback/resolve/${encodeURIComponent(token)}?view=compact`,
      );
      const rawLines = Array.isArray(resData.line_options)
        ? resData.line_options
        : Array.isArray(resData.lines)
          ? resData.lines
          : [];
      if (!rawLines.length) Host.raise("PARSE_ERROR", "懂片帝暂未找到可用播放线路");

      const lines = rawLines.slice().sort((a, b) => Number(b.preference_weight || 0) - Number(a.preference_weight || 0));
      const ticketLines = [];
      const directLines = [];
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        if (!ln || !ln.url) continue;
        const rawUrl = String(ln.url).trim();
        const needsResolve =
          ln.resolve_required === true || rawUrl.indexOf("resolve://") === 0 || ln.url_kind === "resolve_ticket";
        if (needsResolve) {
          ticketLines.push(ln);
        } else if (/^https?:\/\//i.test(rawUrl)) {
          directLines.push(ln);
        }
      }

      const streams = [];
      const seenUrls = Object.create(null);
      let cookie = "";
      if (ticketLines.length > 0) {
        cookie = await obtainAnonCookie(base, false);
      }

      const maxTickets = Math.min(ticketLines.length, 3);
      for (let i = 0; i < maxTickets; i++) {
        const ln = ticketLines[i];
        const ticket = String(ln.url || "")
          .trim()
          .replace(/^resolve:\/\//, "");
        if (!ticket) continue;

        let out = await apiRequest(base, "POST", "/v1/playback/resolve-line?view=compact", { ticket }, { cookie });
        if (!out.ok && out.status === 401 && out.body.indexOf("playback_user_session_required") >= 0) {
          cookie = await obtainAnonCookie(base, true);
          if (cookie) {
            out = await apiRequest(base, "POST", "/v1/playback/resolve-line?view=compact", { ticket }, { cookie });
          }
        }
        if (!out.ok) continue;
        const resolved = (out.data && out.data.line) || out.data || {};
        const finalUrl = String(resolved.url || "").trim();
        if (!/^https?:\/\//i.test(finalUrl) || seenUrls[finalUrl]) continue;
        seenUrls[finalUrl] = true;
        streams.push({
          label: String(resolved.label || ln.label || "官方线路").trim(),
          quality: ln.quality ? String(ln.quality) : undefined,
          url: finalUrl,
          relay: "auto",
          headers: { "User-Agent": UA },
        });
      }

      const maxDirect = Math.min(directLines.length, 5);
      for (let i = 0; i < maxDirect; i++) {
        const ln = directLines[i];
        const finalUrl = String(ln.url || "").trim();
        if (!/^https?:\/\//i.test(finalUrl) || seenUrls[finalUrl]) continue;
        seenUrls[finalUrl] = true;
        streams.push({
          label: String(ln.label || "备用线路 " + (i + 1)).trim(),
          quality: ln.quality ? String(ln.quality) : undefined,
          url: finalUrl,
          relay: "auto",
          headers: { "User-Agent": UA },
        });
      }

      if (!streams.length) {
        Host.raise("PARSE_ERROR", "懂片帝所有线路解析失败");
      }
      return { streams };
    },
  };
})();
