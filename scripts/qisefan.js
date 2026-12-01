// Ported from XPTV 7sefun.js -> KinoDeck script_js (QuickJS Sandbox)
(function () {
  const SITE = "https://www.7sefun.top";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

  const CATEGORIES = [
    ["1", "TV番剧"],
    ["5", "国漫"],
    ["2", "剧场电影"],
    ["4", "特摄剧"],
  ];

  // Prioritize built-in dp/art direct routes ahead of external lmm/jx wrappers.
  const LINE_PRIORITY = {
    ndx: 1,
    "2bdm": 2,
    H265: 3,
    CYDD1: 4,
    funzy4K: 5,
    funzycn: 6,
    gmfun4k: 7,
    gmfun: 8,
    tsfun: 9,
    funzyjp: 10,
    sssfuncn: 11,
    funzy: 30,
    sssfun: 40,
    lmm: 80,
  };

  function getHeaders(referer) {
    return {
      "User-Agent": UA,
      Referer: referer || SITE + "/",
      "Accept-Language": "zh-CN,zh;q=0.9",
    };
  }

  function cleanText(raw) {
    return String(raw || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/\s+/g, " ")
      .trim();
  }

  function absUrl(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    if (s.startsWith("//")) return "https:" + s;
    if (/^https?:\/\//i.test(s)) return s;
    return SITE + (s.startsWith("/") ? s : "/" + s);
  }

  async function fetchText(pathOrUrl, referer) {
    const url = absUrl(pathOrUrl) || SITE;
    const resp = await Host.http.get(url, {
      headers: getHeaders(referer),
      insecureTls: true,
      timeout: 15,
    });
    if (!resp || !resp.ok) {
      Host.raise("HTTP_ERROR", "7sefun HTTP " + (resp ? resp.status : 0) + " for " + url);
    }
    return resp.bodyText || resp.body || "";
  }

  function parseCards(html) {
    const items = [];
    const seen = Object.create(null);
    const re =
      /<a[^>]*class="[^"]*video-wrapper[^"]*"[^>]*href="(\/voddetail\/(\d+)\.html)"[^>]*>([\s\S]{0,1400}?)(?=<a[^>]*class="[^"]*video-wrapper|<div[^>]*class="[^"]*page|$)/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      const vid = m[2];
      if (seen[vid]) continue;
      seen[vid] = true;
      const seg = m[3];

      let title = "";
      const nm = /class="[^"]*video-name[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(seg);
      if (nm) title = cleanText(nm[1]);
      if (!title) {
        const am = /<img[^>]*alt="([^"]+)"/i.exec(seg);
        if (am) title = cleanText(am[1]);
      }
      if (!title) continue;

      let cover = "";
      const im =
        /<img[^>]*class="[^"]*videoimg[^"]*"[^>]*src="([^"]+)"/i.exec(seg) ||
        /<img[^>]*src="([^"]+)"/i.exec(seg);
      if (im) cover = im[1];

      let remark = "";
      const rm = /class="[^"]*video-(?:view|time)[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(seg);
      if (rm) remark = cleanText(rm[1]);

      items.push({
        vodId: vid,
        title: title,
        poster: absUrl(cover),
        remark: remark || null,
        kind: "anime",
      });
    }

    return items;
  }

  function buildFilters() {
    return [
      {
        key: "order",
        name: "排序",
        options: [
          { label: "最新", value: "time" },
          { label: "最热", value: "hits" },
          { label: "评分", value: "score" },
        ],
      },
      {
        key: "area",
        name: "地区",
        options: [
          { label: "全部", value: "" },
          { label: "日本", value: "日本" },
          { label: "中国", value: "中国" },
        ],
      },
      {
        key: "year",
        name: "年份",
        options: [
          { label: "全部", value: "" },
          { label: "2026", value: "2026" },
          { label: "2025", value: "2025" },
          { label: "2024", value: "2024" },
          { label: "2023", value: "2023" },
          { label: "2022", value: "2022" },
        ],
      },
    ];
  }

  function buildShowUrl(tid, page, f) {
    const enc = function (v) {
      return v ? Host.codec.urlEncode(String(v)) : "";
    };
    const parts = [
      String(tid),
      enc(f.area),
      enc(f.order || "time"),
      enc(f.type),
      enc(f.lang),
      enc(f.letter),
      "",
      "",
      String(page),
      "",
      "",
      enc(f.year),
    ];
    return "/vodshow/" + parts.join("-") + ".html";
  }

  function routePriorityFromEpisodeHref(href, name) {
    // Try mapping known route names too so direct routes always sort before 七色A线 (lmm).
    if (name.indexOf("B线") >= 0) return LINE_PRIORITY.ndx;
    if (name.indexOf("R线") >= 0) return LINE_PRIORITY["2bdm"];
    if (name.indexOf("H265") >= 0) return LINE_PRIORITY.H265;
    if (name.indexOf("C线") >= 0) return LINE_PRIORITY.CYDD1;
    if (name.indexOf("国漫") >= 0) return LINE_PRIORITY.gmfun;
    if (name.indexOf("国语高清") >= 0) return LINE_PRIORITY.funzycn;
    if (name.indexOf("4K") >= 0) return LINE_PRIORITY.funzy4K;
    if (name.indexOf("A线") >= 0) return LINE_PRIORITY.lmm;
    return 20;
  }

  function decodePlayerUrl(raw, encrypt) {
    const s = String(raw || "").trim();
    if (!s) return "";
    const enc = String(encrypt || "0");
    if (enc === "1") return Host.codec.urlDecode(s);
    if (enc === "2") return Host.codec.urlDecode(Host.crypto.base64Decode(s));
    return s.replace(/\\\//g, "/");
  }

  globalThis.KinoDeckVod = {
    async home() {
      const html = await fetchText(buildShowUrl("1", 1, {}));
      const filters = buildFilters();
      return {
        categories: CATEGORIES.map(function (c) {
          return { id: c[0], name: c[1], filters: filters };
        }),
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const tid = String((payload && payload.categoryId) || "1").trim() || "1";
      const html = await fetchText(buildShowUrl(tid, page, (payload && payload.filters) || {}));
      const items = parseCards(html);
      return {
        items: items,
        page: page,
        totalPages: items.length >= 16 ? page + 1 : page,
        hasMore: items.length >= 16,
      };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: 1, totalPages: 1, hasMore: false };
      const html = await fetchText(
        "/vodsearch/" + Host.codec.urlEncode(kw) + "----------" + page + "---.html"
      );
      const items = parseCards(html);
      return {
        items: items,
        page: page,
        totalPages: items.length >= 10 ? page + 1 : page,
        hasMore: items.length >= 10,
      };
    },

    async detail(payload) {
      const rawId = String((payload && payload.vodId) || "").trim();
      const idMatch = /(\d+)/.exec(rawId);
      const vid = idMatch ? idMatch[1] : rawId;
      const html = await fetchText("/voddetail/" + vid + ".html");

      let title = "";
      const tm = /<title>([\s\S]*?)<\/title>/i.exec(html);
      if (tm) {
        title = cleanText(tm[1]).replace(/^《([^》]+)》.*$/, "$1").replace(/\s*简介.*$/, "");
      }
      if (!title) title = "番剧 " + vid;

      let desc = "";
      const dm = /<meta[^>]*name="description"[^>]*content="([^"]+)"/i.exec(html);
      if (dm) desc = cleanText(dm[1]);

      let cover = null;
      const cm = /<img[^>]*class="[^"]*videoimg[^"]*"[^>]*src="([^"]+)"/i.exec(html);
      if (cm) cover = absUrl(cm[1]);

      const headersArr = Host.html.pdfa(html, ".chat-stream .chat-header.anim") || [];
      const containers = Host.html.pdfa(html, ".vod-play-list-container") || [];

      const rawSources = [];
      for (var i = 0; i < containers.length; i++) {
        const lineName = cleanText(Host.html.pdfh(headersArr[i] || "", ".chat-stream-bfq&&Text")) ||
          "线路" + (i + 1);
        const anchors = Host.html.pdfa(containers[i], "span") || [];
        const eps = [];
        for (var j = 0; j < anchors.length; j++) {
          const epName = cleanText(Host.html.pdfh(anchors[j], "a&&Text")) || "第" + (j + 1) + "集";
          const epHref = String(Host.html.pdfh(anchors[j], "a&&href") || "").trim();
          if (!epHref) continue;
          eps.push({
            episodeId: i + "_" + j,
            name: epName,
            index: eps.length,
            playData: absUrl(epHref),
          });
        }
        if (eps.length > 0) {
          rawSources.push({
            sourceId: "line_" + (i + 1),
            name: lineName,
            episodes: eps,
            priority: routePriorityFromEpisodeHref(eps[0].playData, lineName),
          });
        }
      }

      rawSources.sort(function (a, b) {
        return a.priority - b.priority;
      });
      const sources = rawSources.map(function (s) {
        return { sourceId: s.sourceId, name: s.name, episodes: s.episodes };
      });

      return {
        vodId: vid,
        title: title,
        poster: cover,
        remark: null,
        year: null,
        region: null,
        genres: [],
        actors: [],
        directors: [],
        synopsis: desc || null,
        kind: "anime",
        sources: sources,
      };
    },

    async play(payload) {
      const raw = String((payload && payload.playData) || "").trim();
      if (!raw) Host.raise("NO_STREAM", "empty qisefan playData");
      const headers = getHeaders(raw);
      if (/\.(m3u8|mp4|flv)([?#]|$)/i.test(raw)) {
        return { streams: [{ label: "默认线路", url: raw, userAgent: UA, headers: headers }] };
      }

      const html = await fetchText(raw);
      const pm = /var\s+player_aaaa\s*=\s*(\{[\s\S]*?\})\s*<\/script>/i.exec(html);
      if (!pm) {
        Host.raise("NO_STREAM", "qisefan missing player_aaaa");
      }
      const cfg = JSON.parse(pm[1]);
      const videoUrl = decodePlayerUrl(cfg.url, cfg.encrypt);
      if (/^https?:\/\//i.test(videoUrl) && /\.(m3u8|mp4|flv)([?#]|$)/i.test(videoUrl)) {
        return { streams: [{ label: "默认线路", url: videoUrl, userAgent: UA, headers: headers }] };
      }

      const from = String(cfg.from || "");
      const linkTail = String(cfg.link || "").split("/").pop() || "";
      const id = linkTail.split("-")[0] || "";
      const indexUrl =
        SITE +
        "/addons/dp/player/index.php?key=0&id=" +
        Host.codec.urlEncode(id) +
        "&uid=0&from=" +
        Host.codec.urlEncode(from) +
        "&url=" +
        Host.codec.urlEncode(videoUrl);

      const indexHtml = await fetchText(indexUrl, raw);
      const hm = /href="([^"]+)"/i.exec(indexHtml);
      if (!hm) {
        Host.raise("NO_STREAM", "qisefan player index missing redirect");
      }

      const playerUrl = absUrl(hm[1]);
      const playerHtml = await fetchText(playerUrl, indexUrl);
      let finalUrl = "";
      const um =
        /["']url["']\s*:\s*["'](https?:\/\/[^"']+)["']/i.exec(playerHtml) ||
        /\burl\s*:\s*["'](https?:\/\/[^"']+)["']/i.exec(playerHtml) ||
        /(https?:\/\/[^\s"'<>\\]+\.(?:mp4|m3u8|flv)(?:[^\s"'<>\\]*))/i.exec(playerHtml);
      if (um && um[1]) {
        finalUrl = um[1].replace(/\\\//g, "/");
      }

      if (!finalUrl) {
        Host.raise("NO_STREAM", "qisefan failed to extract direct stream for from=" + from);
      }

      return {
        streams: [{ label: "默认线路", url: finalUrl, userAgent: UA, headers: headers }],
      };
    },
  };
})();
