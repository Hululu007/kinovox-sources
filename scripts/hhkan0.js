// hhkan0.com (好好看) -> MioVid script_js (QuickJS Sandbox)
// Site is protected by cdndefend (HTTP 850 + SHA1 proof-of-work JS challenge).
// The script solves the PoW itself and replays `cdndefend_js_cookie`; the app's
// WebView challenge fallback also covers it when UI is available.
(function () {
  const HOST = "https://www.hhkan0.com";
  // Site's LazyImageLoader resolves relative /vod1/... cover paths against the
  // fastest resource domain (resourceDomainChecker.js) instead of www.hhkan0.com.
  const RESOURCE_HOST = "https://vres.jzxjlj.com";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const ADULT_RE = /伦理|福利|成人|色情|情色|里番/;

  const CATEGORIES = [
    ["1", "电影"],
    ["2", "连续剧"],
    ["3", "动漫"],
    ["4", "综艺纪录"],
    ["6", "短剧"],
  ];

  let clearanceCookie = "";
  let searchToken = "";

  function cleanText(raw) {
    return decodeEntities(String(raw || ""))
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function decodeEntities(s) {
    return String(s || "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#0*39;|&#x0*27;/gi, "'");
  }

  function absUrl(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    if (s.startsWith("//")) return "https:" + s;
    if (/^https?:\/\//i.test(s)) return s;
    return HOST + (s.startsWith("/") ? s : "/" + s);
  }

  function pickImage(segment) {
    const re = /<img\b[^>]*>/gi;
    let m;
    while ((m = re.exec(segment)) !== null) {
      const tag = m[0];
      const am = /(?:data-original|data-src|src)\s*=\s*["']([^"']+)["']/i.exec(tag);
      if (!am) continue;
      const url = decodeEntities(am[1]).trim();
      if (!url || url.indexOf("data:image") === 0) continue;
      if (/logo_placeholder/i.test(url)) continue;
      if (url.startsWith("//")) return "https:" + url;
      if (/^https?:\/\//i.test(url)) return url;
      if (url.startsWith("/")) return RESOURCE_HOST + url;
      return absUrl(url);
    }
    return null;
  }

  // ---------- cdndefend PoW solver ----------
  function solveChallenge(html) {
    const text = String(html || "");
    // The challenge script embeds its constants as: const a0_xxx=['<hex prefix>','cdndefend_js_cookie=','array'];
    const arrRe = /const\s+\w+\s*=\s*\[((?:'[^']*'\s*,?\s*)+)\]/g;
    let m;
    let prefix = "";
    let cookieName = "";
    while ((m = arrRe.exec(text)) !== null) {
      const items = [];
      const itemRe = /'([^']*)'/g;
      let im;
      while ((im = itemRe.exec(m[1])) !== null) items.push(im[1]);
      for (let i = 0; i < items.length; i++) {
        const s = items[i];
        if (/^[0-9A-Fa-f]{32,64}$/.test(s)) prefix = s;
        else if (/^[A-Za-z0-9_\-]+=$/.test(s)) cookieName = s;
      }
      if (prefix && cookieName) break;
    }
    if (!prefix || !cookieName) {
      // Fallback: find them anywhere in the challenge page.
      const pm = /['"]([0-9A-Fa-f]{32,64})['"]/.exec(text);
      const cm = /['"]([A-Za-z0-9_\-]+=)['"]/.exec(text);
      if (pm) prefix = pm[1];
      if (cm) cookieName = cm[1];
    }
    if (!prefix || !cookieName) return "";
    if (!/cdndefend/i.test(cookieName)) cookieName = "cdndefend_js_cookie=";

    let b1 = "b0";
    let b2 = "0b";
    const bm = /===0x([0-9a-fA-F]+)\s*&&\s*\w+\[[^\]]+\+0x1\]\s*===0x([0-9a-fA-F]+)/.exec(text);
    if (bm) {
      b1 = parseInt(bm[1], 16).toString(16);
      b2 = parseInt(bm[2], 16).toString(16);
      if (b1.length < 2) b1 = "0" + b1;
      if (b2.length < 2) b2 = "0" + b2;
    }
    const n1 = parseInt(prefix[0], 16);
    const pos = n1 * 2;
    // Host.crypto.sha1 is a native call (~50x faster than pure JS SHA-1 under QuickJS).
    for (let i = 0; i < 2000000; i++) {
      const h = String(Host.crypto.sha1(prefix + String(i)) || "").toLowerCase();
      if (h.substr(pos, 2) === b1 && h.substr(pos + 2, 2) === b2) {
        return cookieName + prefix + String(i);
      }
    }
    return "";
  }

  function looksLikeCdndefend(resp, body) {
    if (resp && (resp.status === 850 || resp.status === 701)) return true;
    return (
      /Protected by cdndefend/i.test(body) ||
      body.indexOf("cdn_recaptcha_token") >= 0 ||
      body.indexOf("cdndefend_js_cookie") >= 0
    );
  }

  async function rawRequest(pathOrUrl, referer, allowWebView) {
    const url = absUrl(pathOrUrl) || HOST + "/";
    const headers = {
      "User-Agent": UA,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    };
    if (referer) headers.Referer = referer;
    if (clearanceCookie) headers.Cookie = clearanceCookie;
    const opts = {
      headers: headers,
      insecureTls: true,
      timeout: 20,
    };
    // `ureq` skips the app's interactive WebView challenge prompt; the script
    // solves cdndefend's PoW silently on its own. If that ever fails we retry
    // with `auto` so the native transport + WebView fallback can handle it.
    opts.channel = allowWebView ? "auto" : "ureq";
    return await Host.http.get(url, opts);
  }

  async function fetchHtml(pathOrUrl, referer) {
    let resp = await rawRequest(pathOrUrl, referer, false);
    let body = String((resp && (resp.bodyText || resp.body)) || "");
    if (looksLikeCdndefend(resp, body)) {
      const solved = solveChallenge(body);
      if (solved) {
        clearanceCookie = solved;
        resp = await rawRequest(pathOrUrl, referer, false);
        body = String((resp && (resp.bodyText || resp.body)) || "");
      } else {
        resp = await rawRequest(pathOrUrl, referer, true);
        body = String((resp && (resp.bodyText || resp.body)) || "");
      }
    }
    if (!resp || !resp.ok) {
      Host.raise(
        "HTTP_ERROR",
        "hhkan0 HTTP " + (resp ? resp.status : 0) + " " + String(pathOrUrl || "")
      );
    }
    return body;
  }

  // ---------- parsing ----------
  function parseCards(html) {
    const items = [];
    const seen = Object.create(null);
    const re = /<a\b[^>]*href="\/detail\/(\d+)\.html"[^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      const vid = m[1];
      const seg = m[2] || "";
      if (seen[vid]) continue;
      if (!/v-item/.test(seg) && !/v-item/.test(m[0])) {
        // not a card link (e.g. search-result-item handled elsewhere)
        if (!/v-item-cover|v-item-footer/.test(seg)) continue;
      }
      let title = "";
      const tm = /<div[^>]*class="v-item-title"[^>]*>([\s\S]*?)<\/div>/gi;
      let mm;
      while ((mm = tm.exec(seg)) !== null) {
        const full = mm[0];
        const style = /style\s*=\s*"([^"]*)"/i.exec(full);
        if (style && /display\s*:\s*none/i.test(style[1])) continue;
        const t = cleanText(mm[1]);
        if (t) {
          title = t;
          break;
        }
      }
      if (!title) {
        const ima = /<img[^>]*\balt="([^"]+)"/i.exec(seg);
        if (ima) title = cleanText(ima[1]);
      }
      if (!title || ADULT_RE.test(title)) continue;

      let remark = "";
      const rm = /<div[^>]*class="v-item-bottom"[^>]*>([\s\S]*?)<\/div>/i.exec(seg);
      if (rm) remark = cleanText(rm[1]);
      if (remark && remark.length > 30) remark = remark.slice(0, 30);

      seen[vid] = true;
      items.push({
        vodId: vid,
        title: title,
        poster: pickImage(seg),
        remark: remark || null,
      });
    }
    return items;
  }

  function parseSearch(html) {
    const items = [];
    const seen = Object.create(null);
    const starts = [];
    const re = /<a\b[^>]*href="\/detail\/(\d+)\.html"[^>]*class="search-result-item"[^>]*>/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      starts.push({ index: m.index, end: re.lastIndex, vid: m[1] });
    }
    for (let i = 0; i < starts.length; i++) {
      const s = starts[i];
      const nextIndex = i + 1 < starts.length ? starts[i + 1].index : html.length;
      const seg = html.slice(s.end, Math.min(nextIndex, s.end + 20000));
      if (seen[s.vid]) continue;
      const tm = /<div[^>]*class="title"[^>]*>([\s\S]*?)<\/div>/i.exec(seg);
      let title = tm ? cleanText(tm[1]) : "";
      if (!title) continue;
      if (ADULT_RE.test(title)) continue;
      let remark = "";
      const hm = /<div[^>]*class="search-result-item-header"[^>]*>([\s\S]*?)<\/div>/i.exec(seg);
      if (hm) remark = cleanText(hm[1]);
      seen[s.vid] = true;
      items.push({
        vodId: s.vid,
        title: title,
        poster: pickImage(seg),
        remark: remark || null,
      });
    }
    return items;
  }

  async function ensureSearchToken() {
    if (searchToken) return searchToken;
    const html = await fetchHtml("/");
    const m = /name=["']t["'][^>]*value=["']([^"']+)["']/i.exec(html) ||
      /value=["']([^"']+)["'][^>]*name=["']t["']/i.exec(html);
    if (m) searchToken = decodeEntities(m[1]);
    return searchToken;
  }

  function parseDetail(html, vid) {
    let title = "";
    const dt = /<div[^>]*class="detail-title"[^>]*>([\s\S]*?)<\/div>/i.exec(html);
    if (dt) {
      const strongs = [];
      const sre = /<strong[^>]*>([\s\S]*?)<\/strong>/gi;
      let sm;
      while ((sm = sre.exec(dt[1])) !== null) strongs.push(cleanText(sm[1]));
      const real = strongs.filter(function (s) {
        return s && !/[𝕜𝕪𝕤𝟘𝟙𝕔𝕠𝕞]/.test(s) && !/\.(com|tv|net)/i.test(s);
      });
      if (strongs.length >= 2 && strongs[1]) title = strongs[1];
      else if (real.length > 0) title = real[0];
      else if (strongs.length > 0) title = strongs[0];
    }
    if (!title) {
      const t = /<title>([\s\S]*?)<\/title>/i.exec(html);
      if (t) title = cleanText(t[1]).split("-")[0].trim();
    }
    if (!title) title = "影片 " + vid;

    let poster = null;
    const dp = /<div[^>]*class="detail-pic"[^>]*>([\s\S]*?)<\/div>/i.exec(html);
    if (dp) poster = pickImage(dp[1]);
    if (!poster) poster = pickImage(html.slice(0, 60000));

    let desc = "";
    const dm = /<meta\s+name="description"\s+content="([\s\S]*?)"\s*\/?>/i.exec(html);
    if (dm) desc = cleanText(dm[1]);
    if (!desc) {
      const pm = /<div[^>]*class="detail-info-content"[^>]*>([\s\S]*?)<\/div>/i.exec(html);
      if (pm) desc = cleanText(pm[1]);
    }

    let year = null;
    let region = null;
    const genres = [];
    const tags = [];
    const tre = /<a[^>]*class="detail-tags-item"[^>]*>([\s\S]*?)<\/a>/gi;
    let tm;
    while ((tm = tre.exec(html)) !== null) {
      const t = cleanText(tm[1]);
      if (t) tags.push(t);
    }
    for (let i = 0; i < tags.length; i++) {
      const t = tags[i];
      if (/^\d{4}$/.test(t) && !year) year = parseInt(t, 10);
      else if (!region && !/[，,、\/]/.test(t) && t.length <= 8) region = t;
      else if (!ADULT_RE.test(t)) genres.push(t);
    }

    const labels = [];
    const lre = /<span[^>]*class="source-item-label"[^>]*>([\s\S]*?)<\/span>/gi;
    let lm;
    while ((lm = lre.exec(html)) !== null) labels.push(cleanText(lm[1]));

    const listBlocks = [];
    const lbre = /<div[^>]*class="episode-list"[^>]*>([\s\S]*?)<\/div>/gi;
    let lb;
    while ((lb = lbre.exec(html)) !== null) listBlocks.push(lb[1]);

    const sources = [];
    for (let i = 0; i < listBlocks.length; i++) {
      const eps = [];
      const seenEp = Object.create(null);
      const ere = /<a\b[^>]*href="(\/play\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
      let em;
      while ((em = ere.exec(listBlocks[i])) !== null) {
        const href = em[1];
        if (seenEp[href]) continue;
        seenEp[href] = true;
        const name = cleanText(em[2]) || "第" + (eps.length + 1) + "集";
        eps.push({
          episodeId: i + "_" + eps.length,
          name: name,
          index: eps.length,
          playData: absUrl(href),
        });
      }
      if (eps.length === 0) continue;
      sources.push({
        sourceId: "hhkan0_" + (i + 1),
        name: labels[i] || "线路" + (i + 1),
        episodes: eps,
      });
    }

    // The "4K" line frequently ships an empty player src; keep it last.
    // "大陆专用" hosts sometimes reject non-browser TLS probes; rank it lower too.
    const ranked = sources
      .map(function (s, idx) {
        const nm = s.name.trim();
        let r = 0;
        if (/^4K$/i.test(nm)) r = 999;
        else if (nm === "大陆专用") r = 50;
        return { s: s, r: r, idx: idx };
      })
      .sort(function (a, b) { return a.r !== b.r ? a.r - b.r : a.idx - b.idx; })
      .map(function (x) { return x.s; });

    return {
      vodId: vid,
      title: title,
      poster: poster,
      remark: null,
      year: year,
      region: region,
      genres: genres,
      actors: [],
      directors: [],
      synopsis: desc || null,
      sources: ranked,
    };
  }

  function extractStream(html) {
    let url = "";
    const sm = /playSource\s*=\s*\{[\s\S]{0,600}?src\s*:\s*["']([^"']*)["']/i.exec(html);
    if (sm) url = String(sm[1] || "").trim();
    if (!url) {
      const mm = /(https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4|flv)[^\s"'<>\\]*)/i.exec(html);
      if (mm) url = mm[1];
    }
    url = url.replace(/\\\//g, "/");
    if (url && /[^\x00-\x7F]/.test(url)) url = encodeURI(url);
    return url;
  }

  globalThis.MioVidVod = {
    async home() {
      const html = await fetchHtml("/");
      return {
        categories: CATEGORIES.map(function (c) {
          return { id: c[0], name: c[1], filters: [] };
        }),
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const cid = String((payload && payload.categoryId) || "1").trim() || "1";
      if (!/^\d+$/.test(cid)) Host.raise("INVALID_ARGUMENT", "hhkan0 invalid categoryId");
      if (page > 1) {
        return { items: [], page: page, totalPages: page, hasMore: false };
      }
      const html = await fetchHtml("/channel/" + cid + ".html");
      const items = parseCards(html);
      return {
        items: items,
        page: 1,
        totalPages: 1,
        hasMore: false,
      };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw || ADULT_RE.test(kw)) {
        return { items: [], page: 1, totalPages: 1, hasMore: false };
      }
      const token = await ensureSearchToken();
      let url =
        "/search?k=" + encodeURIComponent(kw) + "&page=" + page;
      if (token) url += "&t=" + encodeURIComponent(token);
      const html = await fetchHtml(url, HOST + "/");
      const items = parseSearch(html);
      const hasMore = /class="[^"]*page-item-next[^"]*"/i.test(html);
      return {
        items: items,
        page: page,
        totalPages: hasMore ? page + 1 : page,
        hasMore: hasMore,
      };
    },

    async detail(payload) {
      const vid = String((payload && payload.vodId) || "").trim();
      if (!/^\d+$/.test(vid)) Host.raise("INVALID_ARGUMENT", "hhkan0 invalid vodId");
      const html = await fetchHtml("/detail/" + vid + ".html");
      const detail = parseDetail(html, vid);
      if (ADULT_RE.test(detail.title)) {
        Host.raise("BLOCKED_CONTENT", "adult content is filtered");
      }
      return detail;
    },

    async play(payload) {
      const raw = String((payload && payload.playData) || "").trim();
      if (!raw) Host.raise("NO_STREAM", "hhkan0 empty playData");
      if (/\.(m3u8|mp4|flv)([?#]|$)/i.test(raw)) {
        return {
          streams: [{ label: "默认线路", url: raw, userAgent: UA, headers: {} }],
        };
      }
      const html = await fetchHtml(raw, HOST + "/");
      const url = extractStream(html);
      if (!url || !/^https?:\/\//i.test(url)) {
        Host.raise("NO_STREAM", "hhkan0 failed to extract stream URL");
      }
      return {
        streams: [{ label: "默认线路", url: url, userAgent: UA, headers: {} }],
      };
    },
  };
})();
