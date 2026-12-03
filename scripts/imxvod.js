// Ported from jaychou123 IMXVOD影视.py -> Kinovox script_js (QuickJS Sandbox)
(function () {
  const HOST = "https://imxvod.com";
  const UA = "okhttp/4.12.0";
  const PLAY_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";

  const CATEGORIES = [
    ["dianying", "电影"],
    ["dianshiju", "电视剧"],
    ["zongyi", "综艺"],
    ["dongman", "动漫"],
    ["duanju", "短剧"],
    ["dianyingjieshuo", "电影解说"],
    ["aimanju", "AI漫剧"],
  ];

  const SUBCATS = {
    dianying: ["动作片", "喜剧片", "爱情片", "科幻片", "恐怖片", "战争片", "剧情片", "动画片", "悬疑片", "纪录片", "奇幻片", "灾难片"],
    dianshiju: ["国产剧", "香港剧", "台湾剧", "日本剧", "韩国剧", "欧美剧", "海外剧"],
    zongyi: ["大陆综艺", "港台综艺", "日韩综艺", "欧美综艺"],
    dongman: ["国产动漫", "日韩动漫", "欧美动漫", "港台动漫"],
  };

  const ADULT_RE = /伦理|福利|成人|色情|情色|里番/;

  function getHeaders(referer) {
    return {
      "User-Agent": UA,
      Referer: referer || HOST + "/",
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
    return HOST + (s.startsWith("/") ? s : "/" + s);
  }

  function parseYear(raw) {
    const m = /(\d{4})/.exec(String(raw || ""));
    if (!m) return null;
    const n = parseInt(m[1], 10);
    return n >= 1900 && n <= 2100 ? n : null;
  }

  function splitNames(raw) {
    return cleanText(raw)
      .split(/[,，/\s]+/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  function buildFilters(slug) {
    const groups = [];
    const sub = SUBCATS[slug];
    if (sub && sub.length > 0) {
      groups.push({
        key: "class",
        name: "类型",
        options: [{ label: "全部", value: "" }].concat(
          sub.map(function (n) { return { label: n, value: n }; })
        ),
      });
    }
    groups.push({
      key: "area",
      name: "地区",
      options: [{ label: "全部", value: "" }].concat(
        ["中国", "大陆", "美国", "香港", "台湾", "日本", "韩国", "英国", "泰国"].map(function (a) {
          return { label: a, value: a };
        })
      ),
    });
    groups.push({
      key: "year",
      name: "年份",
      options: [{ label: "全部", value: "" }].concat(
        ["2026", "2025", "2024", "2023", "2022", "2021", "2020"].map(function (y) {
          return { label: y, value: y };
        })
      ),
    });
    groups.push({
      key: "by",
      name: "排序",
      options: [
        { label: "更新排序", value: "time" },
        { label: "热门排序", value: "hits" },
        { label: "评分排序", value: "score" },
      ],
    });
    return groups;
  }

  async function fetchHtml(pathOrUrl, referer) {
    const url = absUrl(pathOrUrl) || HOST;
    const resp = await Host.http.get(url, {
      headers: getHeaders(referer),
      insecureTls: true,
      timeout: 15,
    });
    if (!resp || !resp.ok) {
      Host.raise("HTTP_ERROR", "imxvod HTTP " + (resp ? resp.status : 0));
    }
    return resp.bodyText || resp.body || "";
  }

  function parseCards(html) {
    const items = [];
    const seen = Object.create(null);
    const cardRe =
      /<div[^>]*class="[^"]*module-(?:item|search-item)[^"]*"[^>]*>([\s\S]*?)<\/div>\s*(?:<\/div>)?/gi;
    let m;
    while ((m = cardRe.exec(html)) !== null) {
      const seg = m[1];
      let vid = "";
      const dm = /href="\/voddetail\/(\d+)\.html"/i.exec(seg);
      const pm = /href="\/vodplay\/(\d+)-\d+-\d+\.html"/i.exec(seg);
      if (dm) vid = dm[1];
      else if (pm) vid = pm[1];
      if (!vid || seen[vid]) continue;

      let title = "";
      const tm = /class="[^"]*module-item-title[^"]*"[^>]*>([\s\S]*?)<\/a>/i.exec(seg) ||
        /<a[^>]*title="([^"]+)"/i.exec(seg) ||
        /<img[^>]*alt="([^"]+)"/i.exec(seg);
      if (tm) title = cleanText(tm[1]).replace(/^(?:立刻播放|立即播放)\s*/, "").trim();
      if (!title || ADULT_RE.test(title)) continue;

      let pic = "";
      const im = /data-(?:original|src)="([^"]+)"/i.exec(seg) || /<img[^>]*src="([^"]+)"/i.exec(seg);
      if (im && im[1].indexOf("data:image") !== 0) pic = im[1];

      let remark = "";
      const rm = /class="[^"]*(?:video-serial|module-item-text)[^"]*"[^>]*>([\s\S]*?)<\//i.exec(seg);
      if (rm) remark = cleanText(rm[1]);

      seen[vid] = true;
      items.push({
        vodId: vid,
        title: title,
        poster: absUrl(pic),
        remark: remark || null,
      });
    }

    if (items.length === 0) {
      const linkRe = /<a[^>]*href="\/vodplay\/(\d+)-\d+-\d+\.html"[^>]*title="([^"]+)"[\s\S]{0,600}?(?=<a[^>]*href="\/vodplay\/|$)/gi;
      let lm;
      while ((lm = linkRe.exec(html)) !== null) {
        const vid = lm[1];
        if (seen[vid]) continue;
        const title = cleanText(lm[2]).replace(/^(?:立刻播放|立即播放)\s*/, "").trim();
        if (!title || ADULT_RE.test(title)) continue;
        seen[vid] = true;
        const chunk = lm[0];
        const im = /data-(?:original|src)="([^"]+)"/i.exec(chunk) || /<img[^>]*src="([^"]+)"/i.exec(chunk);
        items.push({
          vodId: vid,
          title: title,
          poster: im ? absUrl(im[1]) : null,
          remark: null,
        });
      }
    }

    return items;
  }

  function decodePlayUrl(raw, encrypt) {
    const s = String(raw || "").trim();
    if (!s) return "";
    const enc = String(encrypt || "0");
    if (enc === "1") return Host.codec.urlDecode(s);
    if (enc === "2") return Host.codec.urlDecode(Host.crypto.base64Decode(s));
    return s.replace(/\\\//g, "/");
  }

  function filterAndRankSources(sources) {
    if (!Array.isArray(sources) || sources.length <= 1) return sources;
    const deadRe = /^(?:全网备用\s*[①②]|国内备用\s*[①②③])$/;
    const filtered = sources.filter(function (s) {
      return !deadRe.test(String(s && s.name || "").trim());
    });
    const pool = filtered.length > 0 ? filtered : sources;
    const order = [
      "推荐全网 ⑤", "全网备用 ③", "推荐国内 ①", "国内备用 ④", "国内备用 ⑤",
      "推荐全网 ①", "推荐全网 ④", "推荐全网 ②", "推荐国内 ②",
      "国内线路 ③", "国内线路 ④", "国内线路 ⑤", "推荐全网 ③"
    ];
    return pool
      .map(function (s, idx) {
        var r = order.indexOf(String(s && s.name || "").trim());
        return { s: s, r: r >= 0 ? r : 999, idx: idx };
      })
      .sort(function (a, b) { return a.r !== b.r ? a.r - b.r : a.idx - b.idx; })
      .map(function (x) { return x.s; });
  }

  globalThis.KinovoxVod = {
    async home() {
      const html = await fetchHtml("/");
      return {
        categories: CATEGORIES.map(function (c) {
          return { id: c[0], name: c[1], filters: buildFilters(c[0]) };
        }),
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const slug = String((payload && payload.categoryId) || "dianying").trim() || "dianying";
      const f = (payload && payload.filters) || {};
      const enc = function (v) { return v ? Host.codec.urlEncode(String(v)) : ""; };
      const parts = [
        slug,
        enc(f.area),
        enc(f.by),
        enc(f.class),
        enc(f.lang),
        "", "", "",
        String(page),
        "", "",
        enc(f.year),
      ];
      const html = await fetchHtml("/vodshow/" + parts.join("-") + ".html");
      const items = parseCards(html);
      return {
        items: items,
        page: page,
        totalPages: items.length >= 20 ? page + 1 : page,
        hasMore: items.length >= 20,
      };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw || ADULT_RE.test(kw)) return { items: [], page: 1, totalPages: 1, hasMore: false };
      try {
        const resp = await Host.http.get(
          HOST + "/index.php/ajax/suggest?mid=1&wd=" + Host.codec.urlEncode(kw) + "&page=" + page,
          { headers: getHeaders(), insecureTls: true, timeout: 15 }
        );
        if (resp && resp.ok) {
          const json = typeof resp.json === "function" ? resp.json() : JSON.parse(resp.bodyText || resp.body || "{}");
          const list = Array.isArray(json && json.list) ? json.list : [];
          if (list.length > 0 || json.code === 1) {
            const items = [];
            for (var i = 0; i < list.length; i++) {
              const row = list[i];
              if (!row || !row.id) continue;
              const title = cleanText(row.name || "");
              if (!title || ADULT_RE.test(title)) continue;
              items.push({
                vodId: String(row.id),
                title: title,
                poster: absUrl(row.pic),
                remark: null,
              });
            }
            const totalPages = Math.max(page, parseInt(json.pagecount || 1, 10) || 1);
            return {
              items: items,
              page: page,
              totalPages: totalPages,
              hasMore: page < totalPages && list.length > 0,
            };
          }
        }
      } catch (_) {}
      const html = await fetchHtml(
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
      const vid = String((payload && payload.vodId) || "").trim();
      const html = await fetchHtml("/voddetail/" + vid + ".html");

      let title = "";
      const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
      if (h1) title = cleanText(h1[1]);
      if (!title) {
        const og = /<meta[^>]*property="og:title"[^>]*content="([^"]+)"/i.exec(html);
        if (og) title = cleanText(og[1].split("_")[0]);
      }
      if (!title) title = "影片 " + vid;
      if (ADULT_RE.test(title)) {
        Host.raise("BLOCKED_CONTENT", "adult content is filtered");
      }

      let pic = null;
      const cm = /<div[^>]*class="[^"]*video-cover[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(html);
      if (cm) {
        const im = /data-(?:original|src)="([^"]+)"/i.exec(cm[1]) || /<img[^>]*src="([^"]+)"/i.exec(cm[1]);
        if (im) pic = absUrl(im[1]);
      }

      let desc = "";
      const dm = /<div[^>]*class="[^"]*video-info-content[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(html);
      if (dm) desc = cleanText(dm[1]).replace(/(收起|展开)$/, "").trim();

      let tabs = [];
      const tabRe = /<div[^>]*class="[^"]*module-tab-item[^"]*"[^>]*data-dropdown-value="([^"]*)"/gi;
      let tm;
      while ((tm = tabRe.exec(html)) !== null) {
        const t = cleanText(tm[1]);
        if (t) tabs.push(t);
      }

      const panels = [];
      const chunks = html.split(/<div[^>]*class="[^"]*module-player-list[^"]*"[^>]*>/i);
      for (var c = 1; c < chunks.length; c++) {
        var chunk = chunks[c];
        var sbIdx = chunk.indexOf("module-blocklist scroll-box");
        var endIdx = chunk.indexOf("</div></div>");
        if (endIdx < 0 || (sbIdx >= 0 && sbIdx < endIdx)) {
          endIdx = sbIdx;
        }
        panels.push(endIdx >= 0 ? chunk.slice(0, endIdx) : chunk.slice(0, 65536));
      }

      const sources = [];
      for (var i = 0; i < panels.length; i++) {
        const lineName = tabs[i] || "线路" + (i + 1);
        const eps = [];
        const seenEp = Object.create(null);
        const epRe = /href="(\/vodplay\/\d+-\d+-\d+\.html)"[^>]*>([\s\S]*?)<\/a>/gi;
        let em;
        while ((em = epRe.exec(panels[i])) !== null) {
          const href = em[1];
          if (seenEp[href]) continue;
          seenEp[href] = true;
          eps.push({
            episodeId: i + "_" + eps.length,
            name: cleanText(em[2]) || "第" + (eps.length + 1) + "集",
            index: eps.length,
            playData: absUrl(href),
          });
        }
        if (eps.length > 0) {
          sources.push({
            sourceId: "imx_" + (i + 1),
            name: lineName,
            episodes: eps,
          });
        }
      }

      return {
        vodId: vid,
        title: title,
        poster: pic,
        remark: null,
        year: null,
        region: null,
        genres: [],
        actors: [],
        directors: [],
        synopsis: desc || null,
        sources: filterAndRankSources(sources),
      };
    },

    async play(payload) {
      const raw = String((payload && payload.playData) || "").trim();
      if (!raw) Host.raise("NO_STREAM", "imxvod empty playData");
      const sanitizeStreamUrl = function (u) {
        return /[^\x00-\x7F]/.test(u) ? encodeURI(u) : u;
      };
      if (/\.(m3u8|mp4|flv)([?#]|$)/i.test(raw)) {
        return {
          streams: [{ label: "默认线路", url: sanitizeStreamUrl(raw), userAgent: PLAY_UA, headers: {} }],
        };
      }

      const html = await fetchHtml(raw);
      const pm = /player_aaaa\s*=\s*(\{[\s\S]*?\})\s*(?:<\/script>|;)/i.exec(html);
      let streamUrl = "";
      if (pm) {
        try {
          const p = JSON.parse(pm[1]);
          streamUrl = decodePlayUrl(p.url, p.encrypt);
        } catch (_) {}
      }
      if (!streamUrl) {
        const mm = /(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)[^\s"'<>]*)/i.exec(html);
        if (mm) streamUrl = mm[1];
      }
      if (!/^https?:\/\//i.test(streamUrl)) {
        Host.raise("NO_STREAM", "imxvod failed to extract stream URL");
      }
      return {
        streams: [
          { label: "默认线路", url: sanitizeStreamUrl(streamUrl), userAgent: PLAY_UA, headers: {} },
        ],
      };
    },
  };
})();
