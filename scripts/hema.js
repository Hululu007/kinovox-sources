// Ported from hema.py -> Kinovox script_js (QuickJS Sandbox)
(function () {
  const DEFAULT_HOST = "https://www.kuaikaw.cn";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0";

  const CATEGORIES = [
    ["462", "甜宠"],
    ["1102", "古装仙侠"],
    ["1145", "现代言情"],
    ["1170", "青春"],
    ["585", "豪门恩怨"],
    ["417-464", "逆袭"],
    ["439-465", "重生"],
    ["1159", "系统"],
    ["1147", "总裁"],
    ["943", "职场商战"],
  ];

  function getHost(config) {
    const raw = (config && (config.host || config.url)) || DEFAULT_HOST;
    return String(raw).trim().replace(/\/+$/, "") || DEFAULT_HOST;
  }

  function cleanPoster(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    if (s.startsWith("//")) return "https:" + s;
    return s;
  }

  function cleanText(raw) {
    return String(raw || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }

  function makeRemark(status, totalChapters) {
    const s = cleanText(status);
    const t = cleanText(totalChapters);
    if (s && t) return s + " " + t + "集";
    if (t) return t + "集";
    return s || null;
  }

  async function fetchHtml(host, pathOrUrl) {
    const url = /^https?:\/\//i.test(pathOrUrl)
      ? pathOrUrl
      : host + (pathOrUrl.startsWith("/") ? pathOrUrl : "/" + pathOrUrl);
    try {
      const resp = await Host.http.get(url, {
        headers: {
          "User-Agent": UA,
          Referer: host + "/",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        },
        insecureTls: true,
        timeout: 15,
      });
      return resp && resp.ok ? resp.bodyText || resp.body || "" : "";
    } catch (_) {
      return "";
    }
  }

  function extractPageProps(html) {
    if (!html) return {};
    const m = /<script[^>]+id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i.exec(html);
    if (!m) return {};
    try {
      const data = JSON.parse(m[1]);
      return (data && data.props && data.props.pageProps) || {};
    } catch (_) {
      return {};
    }
  }

  function mapBooks(books, seen) {
    const out = [];
    if (!Array.isArray(books)) return out;
    for (var i = 0; i < books.length; i++) {
      const b = books[i];
      if (!b || !b.bookId || !b.bookName) continue;
      const vid = String(b.bookId);
      if (seen) {
        if (seen[vid]) continue;
        seen[vid] = true;
      }
      out.push({
        vodId: vid,
        title: String(b.bookName),
        poster: cleanPoster(b.coverWap || b.wapUrl),
        remark: makeRemark(b.statusDesc, b.totalChapterNum),
        kind: "short_drama",
      });
    }
    return out;
  }

  function inferHemaQuality(url, defQ) {
    const s = String(url || "").toLowerCase();
    if (/2160p|4k/.test(s)) return 2160;
    if (/1080p/.test(s)) return 1080;
    if (/720p/.test(s)) return 720;
    if (/540p/.test(s)) return 540;
    if (/480p/.test(s)) return 480;
    if (/360p/.test(s)) return 360;
    return defQ || 720;
  }

  function collectStreamsFromChapter(ch, headers) {
    const v = ch && ch.chapterVideoVo;
    if (!v || typeof v !== "object") return [];
    const cands = [
      { key: "mp41080p", label: "1080P", quality: 1080 },
      { key: "m3u81080p", label: "1080P HLS", quality: 1080 },
      { key: "mp4720p", label: "720P", quality: 720 },
      { key: "m3u8720p", label: "720P HLS", quality: 720 },
      { key: "mp4", label: "原画", quality: null },
      { key: "m3u8", label: "HLS", quality: null },
      { key: "vodMp4Url", label: "备用线路", quality: null },
    ];
    const seen = Object.create(null);
    const out = [];
    for (var i = 0; i < cands.length; i++) {
      const c = cands[i];
      const u = String(v[c.key] || "").trim();
      if (!/^https?:\/\//i.test(u) || seen[u]) continue;
      seen[u] = true;
      const q = c.quality || inferHemaQuality(u, 720);
      const lbl = c.label === "原画" || c.label === "HLS" ? q + "P" : c.label;
      out.push({
        label: lbl,
        quality: q,
        url: u,
        userAgent: UA,
        headers: headers || {},
      });
    }
    out.sort(function (a, b) {
      return (b.quality || 0) - (a.quality || 0);
    });
    return out;
  }

  function pickMp4FromChapter(ch) {
    const list = collectStreamsFromChapter(ch, {});
    return list.length > 0 ? list[0].url : "";
  }

  globalThis.KinovoxVod = {
    async home(payload) {
      const host = getHost(payload && payload.config);
      const html = await fetchHtml(host, "/");
      const props = extractPageProps(html);
      const seen = Object.create(null);
      let featured = mapBooks(props.bannerList, seen);
      if (Array.isArray(props.seoColumnVos)) {
        for (var i = 0; i < props.seoColumnVos.length; i++) {
          const col = props.seoColumnVos[i];
          if (col && Array.isArray(col.bookInfos)) {
            featured = featured.concat(mapBooks(col.bookInfos, seen));
          }
        }
      }
      return {
        categories: CATEGORIES.map(function (c) {
          return { id: c[0], name: c[1], filters: [] };
        }),
        featured: featured,
      };
    },

    async category(payload) {
      const host = getHost(payload && payload.config);
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const tid = String((payload && payload.categoryId) || "462").trim();
      const html = await fetchHtml(host, "/browse/" + tid + "/" + page);
      const props = extractPageProps(html);
      const curPage = parseInt(props.page || page, 10) || page;
      const totalPages = Math.max(curPage, parseInt(props.pages || curPage, 10) || curPage);
      return {
        items: mapBooks(props.bookList, null),
        page: curPage,
        totalPages: totalPages,
        hasMore: curPage < totalPages,
      };
    },

    async search(payload) {
      const host = getHost(payload && payload.config);
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: 1, totalPages: 1, hasMore: false };
      let data = {};
      try {
        const resp = await Host.http.post(
          host + "/seo/video/6007",
          JSON.stringify({ sourceType: 1, keyword: kw, index: page }),
          {
            headers: {
              "User-Agent": UA,
              "Content-Type": "application/json",
              pname: "www.kuaikaw.cn",
              Origin: host,
              Referer: host + "/search",
            },
            insecureTls: true,
            timeout: 15,
          }
        );
        if (resp && resp.ok) {
          const parsed = JSON.parse(resp.bodyText || resp.body || "{}");
          if (parsed && parsed.retCode === 0 && parsed.data && typeof parsed.data === "object") {
            data = parsed.data;
          }
        }
      } catch (_) {}
      const items = mapBooks(data.bookList, null);
      const totalSize = parseInt(data.totalSize || 0, 10) || 0;
      const totalPages = totalSize > 0 ? Math.max(page, Math.ceil(totalSize / 10)) : page;
      return {
        items: items,
        page: page,
        totalPages: totalPages,
        hasMore: items.length > 0 && page < totalPages,
      };
    },

    async detail(payload) {
      const host = getHost(payload && payload.config);
      const raw = String((payload && payload.vodId) || "").trim();
      let bookId = raw;
      if (raw.startsWith("/episode/")) {
        bookId = raw.replace("/episode/", "").split("/")[0];
      } else if (raw.startsWith("/drama/")) {
        bookId = raw.replace("/drama/", "");
      }
      bookId = bookId.replace(/^\/+/, "");

      const html = await fetchHtml(host, "/drama/" + bookId);
      const props = extractPageProps(html);
      const info = props.bookInfoVo || {};
      const chapterList = Array.isArray(props.chapterList) ? props.chapterList : [];

      const genres = [];
      if (Array.isArray(info.categoryList)) {
        for (var i = 0; i < info.categoryList.length; i++) {
          const n = cleanText(info.categoryList[i] && info.categoryList[i].name);
          if (n) genres.push(n);
        }
      }

      const actors = [];
      if (Array.isArray(info.performerList)) {
        for (var j = 0; j < info.performerList.length; j++) {
          const n = cleanText(info.performerList[j] && info.performerList[j].name);
          if (n) actors.push(n);
        }
      }

      const episodes = [];
      const playHeaders = { Referer: host + "/" };
      for (var k = 0; k < chapterList.length; k++) {
        const ch = chapterList[k];
        if (!ch) continue;
        const cid = String(ch.chapterId || "");
        const cname = cleanText(ch.chapterName || "") || "第" + (k + 1) + "集";
        const chStreams = collectStreamsFromChapter(ch, playHeaders);
        if (chStreams.length > 1) {
          episodes.push({
            episodeId: cid || String(k + 1),
            name: cname,
            index: episodes.length,
            playData: JSON.stringify({
              streams: chStreams.map(function (s) {
                return { label: s.label, quality: s.quality, url: s.url };
              }),
            }),
          });
        } else if (chStreams.length === 1) {
          episodes.push({
            episodeId: cid || String(k + 1),
            name: cname,
            index: episodes.length,
            playData: chStreams[0].url,
          });
        } else if (cid) {
          episodes.push({
            episodeId: cid,
            name: cname,
            index: episodes.length,
            playData: bookId + "/" + cid,
          });
        }
      }

      return {
        vodId: bookId,
        title: cleanText(info.bookName || info.title || "") || "短剧 " + bookId,
        poster: cleanPoster(info.coverWap),
        remark: info.totalChapterNum ? String(info.totalChapterNum) + "集" : null,
        year: null,
        region: cleanText(info.countryName || "") || null,
        genres: genres,
        actors: actors,
        directors: [],
        synopsis: cleanText(info.introduction || "") || null,
        kind: "short_drama",
        sources: episodes.length > 0 ? [{ sourceId: "hema", name: "河马剧场", episodes: episodes }] : [],
      };
    },

    async play(payload) {
      const host = getHost(payload && payload.config);
      const headers = { Referer: host + "/" };
      const raw = String((payload && payload.playData) || "").trim();
      if (!raw) Host.raise("INVALID_PLAY_DATA", "missing playData");

      if (raw.charAt(0) === "{") {
        try {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.streams) && parsed.streams.length > 0) {
            return {
              streams: parsed.streams.map(function (s) {
                return {
                  label: s.label || "720P",
                  quality: s.quality || 720,
                  url: s.url,
                  userAgent: UA,
                  headers: headers,
                };
              }),
            };
          }
        } catch (_) {}
      }

      if (/^https?:\/\//i.test(raw) && raw.indexOf(".mp4") >= 0) {
        const q = inferHemaQuality(raw, 720);
        return { streams: [{ label: q + "P", quality: q, url: raw, userAgent: UA, headers: headers }] };
      }

      const parts = raw.split("/");
      const bookId = parts[0];
      const chapterId = parts[1] || "";
      const html = await fetchHtml(host, "/episode/" + bookId + "/" + chapterId);
      const props = extractPageProps(html);

      let streams = [];
      const chapterList = Array.isArray(props.chapterList) ? props.chapterList : [];
      for (var i = 0; i < chapterList.length; i++) {
        if (String(chapterList[i] && chapterList[i].chapterId) === chapterId) {
          streams = collectStreamsFromChapter(chapterList[i], headers);
          if (streams.length) break;
        }
      }
      if (!streams.length && props.chapterInfo) {
        streams = collectStreamsFromChapter(props.chapterInfo, headers);
      }
      if (!streams.length) {
        let mp4Url = "";
        const re = /https?:\/\/[^"']+\.mp4[^"']*/g;
        let m;
        while ((m = re.exec(html)) !== null) {
          if (!mp4Url) mp4Url = m[0];
          if (chapterId && m[0].indexOf(chapterId) >= 0) {
            mp4Url = m[0];
            break;
          }
        }
        if (mp4Url) {
          const fq = inferHemaQuality(mp4Url, 720);
          streams.push({ label: fq + "P", quality: fq, url: mp4Url, userAgent: UA, headers: headers });
        }
      }

      if (!streams.length) {
        Host.raise("NO_STREAM", "hema could not extract mp4 for " + raw);
      }
      return { streams: streams };
    },
  };
})();
