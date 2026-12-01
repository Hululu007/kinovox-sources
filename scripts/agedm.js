// Ported from XPTV agedm.js -> KinoDeck script_js (QuickJS Sandbox)
(function () {
  const API_BASE = "https://api.agedm.io/v2";
  const WEB_ORIGIN = "https://m.agedm.io";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

  const CATEGORIES = [
    ["all", "全部动画"],
    ["TV", "TV番剧"],
    ["剧场版", "剧场版"],
    ["OVA", "OVA"],
  ];

  // Put reliable HLS routes first; skip bfzym3u8 (dead 404 CDN) when alternatives exist.
  const LINE_PRIORITY = {
    lzm3u8: 1,
    ffm3u8: 2,
    wjm3u8: 3,
    hnm3u8: 4,
    sdm3u8: 5,
    bfzym3u8: 99,
  };

  function getHeaders() {
    return {
      "User-Agent": UA,
      Referer: WEB_ORIGIN + "/",
      Origin: WEB_ORIGIN,
      Accept: "application/json, text/plain, */*",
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

  function cleanPoster(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    if (s.startsWith("//")) return "https:" + s;
    return s;
  }

  function parseYear(raw) {
    const m = /(\d{4})/.exec(String(raw || ""));
    if (!m) return null;
    const n = parseInt(m[1], 10);
    return n >= 1900 && n <= 2100 ? n : null;
  }

  function splitNames(raw) {
    if (Array.isArray(raw)) {
      return raw.map(cleanText).filter(Boolean);
    }
    return cleanText(raw)
      .split(/[,，/\s]+/)
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean);
  }

  function mapVideoCard(it) {
    if (!it || !it.id || !it.name) return null;
    return {
      vodId: String(it.id),
      title: cleanText(it.name),
      poster: cleanPoster(it.cover),
      remark: cleanText(it.uptodate || it.status || "") || null,
      kind: "anime",
    };
  }

  function buildFilters() {
    return [
      {
        key: "region",
        name: "地区",
        options: [
          { label: "全部", value: "all" },
          { label: "日本", value: "日本" },
          { label: "中国", value: "中国" },
          { label: "欧美", value: "欧美" },
        ],
      },
      {
        key: "status",
        name: "状态",
        options: [
          { label: "全部", value: "all" },
          { label: "连载", value: "连载" },
          { label: "完结", value: "完结" },
        ],
      },
      {
        key: "year",
        name: "年份",
        options: [
          { label: "全部", value: "all" },
          { label: "2026", value: "2026" },
          { label: "2025", value: "2025" },
          { label: "2024", value: "2024" },
          { label: "2023", value: "2023" },
          { label: "2022", value: "2022" },
          { label: "2021", value: "2021" },
          { label: "2020", value: "2020" },
        ],
      },
      {
        key: "order",
        name: "排序",
        options: [
          { label: "更新时间", value: "time" },
          { label: "播放热度", value: "hits" },
        ],
      },
    ];
  }

  async function apiGet(path, params) {
    const resp = await Host.http.get(API_BASE + path, {
      params: params || {},
      headers: getHeaders(),
      insecureTls: true,
      timeout: 15,
    });
    if (!resp || !resp.ok) {
      Host.raise("HTTP_ERROR", "agedm request failed: " + (resp ? resp.status : 0));
    }
    return resp.json();
  }

  globalThis.KinoDeckVod = {
    async home() {
      const filters = buildFilters();
      const data = await apiGet("/catalog", {
        genre: "all",
        label: "all",
        letter: "all",
        order: "time",
        region: "all",
        resource: "all",
        season: "all",
        status: "all",
        year: "all",
        size: "20",
        page: "1",
      });
      const videos = Array.isArray(data && data.videos) ? data.videos : [];
      return {
        categories: CATEGORIES.map(function (c) {
          return { id: c[0], name: c[1], filters: filters };
        }),
        featured: videos.map(mapVideoCard).filter(Boolean),
      };
    },

    async category(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const genre = String((payload && payload.categoryId) || "all").trim() || "all";
      const f = (payload && payload.filters) || {};
      const data = await apiGet("/catalog", {
        genre: genre,
        label: "all",
        letter: "all",
        order: String(f.order || "time"),
        region: String(f.region || "all"),
        resource: "all",
        season: "all",
        status: String(f.status || "all"),
        year: String(f.year || "all"),
        size: "20",
        page: String(page),
      });
      const videos = Array.isArray(data && data.videos) ? data.videos : [];
      const total = parseInt((data && data.total) || 0, 10) || videos.length;
      const totalPages = Math.max(page, Math.ceil(total / 20) || 1);
      return {
        items: videos.map(mapVideoCard).filter(Boolean),
        page: page,
        totalPages: totalPages,
        hasMore: page < totalPages && videos.length > 0,
      };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: 1, totalPages: 1, hasMore: false };
      const data = await apiGet("/search", { query: kw, page: String(page) });
      const videos = (data && data.data && Array.isArray(data.data.videos) && data.data.videos) || [];
      const total = parseInt((data && data.data && data.data.total) || 0, 10) || videos.length;
      const totalPages = Math.max(page, Math.ceil(total / 20) || 1);
      return {
        items: videos.map(mapVideoCard).filter(Boolean),
        page: page,
        totalPages: totalPages,
        hasMore: page < totalPages && videos.length > 0,
      };
    },

    async detail(payload) {
      const vid = String((payload && payload.vodId) || "").trim();
      const json = await apiGet("/detail/" + encodeURIComponent(vid), {});
      const v = (json && json.video) || {};
      const labels = (json && json.player_label_arr) || {};
      const playlists = v.playlists || {};
      const jx = (json && json.player_jx) || {};
      const vipMap = (json && json.player_vip) || {};

      const keys = Object.keys(playlists).filter(function (k) {
        return k.indexOf("m3u8") >= 0 && Array.isArray(playlists[k]) && playlists[k].length > 0;
      });
      const hasHealthyLine = keys.some(function (k) {
        return k !== "bfzym3u8";
      });
      const usableKeys = (hasHealthyLine ? keys.filter(function (k) { return k !== "bfzym3u8"; }) : keys)
        .slice()
        .sort(function (a, b) {
          return (LINE_PRIORITY[a] || 50) - (LINE_PRIORITY[b] || 50);
        });

      const sources = [];
      for (var i = 0; i < usableKeys.length; i++) {
        const key = usableKeys[i];
        const prefix = Object.prototype.hasOwnProperty.call(vipMap, key)
          ? String(jx.vip || "")
          : String(jx.zj || "");
        if (!prefix) continue;
        const eps = [];
        const rawList = playlists[key];
        for (var j = 0; j < rawList.length; j++) {
          const entry = rawList[j];
          if (!Array.isArray(entry) || entry.length < 2) continue;
          eps.push({
            episodeId: key + "_" + j,
            name: cleanText(entry[0]) || "第" + (j + 1) + "集",
            index: eps.length,
            playData: prefix + String(entry[1]),
          });
        }
        if (eps.length > 0) {
          sources.push({
            sourceId: key,
            name: cleanText(labels[key] || key),
            episodes: eps,
          });
        }
      }

      return {
        vodId: String(v.id || vid),
        title: cleanText(v.name || "番剧 " + vid),
        poster: cleanPoster(v.cover),
        remark: cleanText(v.uptodate || v.status || "") || null,
        year: parseYear(v.year || v.premiere),
        region: cleanText(v.region || "") || null,
        genres: splitNames(v.tags_arr || v.tags || ""),
        actors: [],
        directors: splitNames(v.company || v.writer || ""),
        synopsis: cleanText(v.intro || "") || null,
        kind: "anime",
        sources: sources,
      };
    },

    async play(payload) {
      const raw = String((payload && payload.playData) || "").trim();
      if (!raw) Host.raise("NO_STREAM", "empty agedm playData");
      const headers = getHeaders();
      if (/\.(m3u8|mp4)([?#]|$)/i.test(raw)) {
        return { streams: [{ label: "默认线路", url: raw, userAgent: UA, headers: headers }] };
      }

      const resp = await Host.http.get(raw, {
        headers: headers,
        insecureTls: true,
        timeout: 15,
      });
      const body = resp && resp.ok ? resp.bodyText || resp.body || "" : "";
      let streamUrl = "";
      const vm = /Vurl\s*=\s*['"]([^'"]+)['"]/.exec(body);
      if (vm && vm[1]) {
        streamUrl = vm[1].trim();
      } else {
        const mm = /https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*/i.exec(body);
        if (mm) streamUrl = mm[0];
      }
      if (!streamUrl) {
        Host.raise("NO_STREAM", "agedm failed to resolve Vurl");
      }
      return {
        streams: [{ label: "默认线路", url: streamUrl, userAgent: UA, headers: headers }],
      };
    },
  };
})();
