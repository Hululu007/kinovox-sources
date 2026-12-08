// Kinovox script_js driver for www.pornhub.com
(function () {
  const SITE = "https://www.pornhub.com";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASSES = [
    ["sy", "推荐"],
    ["cm", "最新"],
    ["mv", "最多观看"],
    ["ht", "最热"],
    ["tr", "最高分"],
  ];

  function abs(u) {
    const s = String(u || "").trim();
    if (!s) return "";
    if (s.startsWith("//")) return "https:" + s;
    if (/^https?:\/\//i.test(s)) return s;
    return SITE + (s.startsWith("/") ? s : "/" + s);
  }

  function clean(s) {
    return Host.text.htmlUnescape(String(s || "")).replace(/\s+/g, " ").trim();
  }

  async function fetchHtml(url) {
    const res = await Host.http.get(abs(url), {
      headers: {
        "User-Agent": UA,
        Referer: SITE + "/",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        Cookie: "accessAgeDisclaimerPH=1",
      },
      timeout: 20,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "pornhub HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html, selector) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, selector || "a[href*='viewkey=']");
    for (var i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const href = (a.attrs && a.attrs.href) || "";
      const km = /viewkey=([^&]+)/.exec(href);
      const key = (km && km[1]) || href;
      if (!key || seen[key]) continue;
      const img = Host.html.select(a.html || "", "img");
      const title = clean(
        (a.attrs && a.attrs.title) || (img && img.attrs && img.attrs.alt) || a.text
      );
      if (title.length < 2) continue;
      seen[key] = true;
      const pic =
        img && img.attrs
          ? abs(img.attrs["data-mediumthumb"] || img.attrs["data-src"] || img.attrs.src || "")
          : null;
      items.push({
        vodId: abs(href),
        title: title.slice(0, 120),
        poster: pic || null,
        remark: null,
      });
      if (items.length >= 40) break;
    }
    return items;
  }

  function listPath(tid, page) {
    const t = String(tid || "sy");
    if (t && t !== "sy") {
      return "/video?o=" + encodeURIComponent(t) + (page > 1 ? "&page=" + page : "");
    }
    return page > 1 ? "/video?page=" + page : "/video";
  }

  globalThis.KinovoxVod = {
    async home() {
      const html = await fetchHtml("/video");
      return {
        categories: CLASSES.map(function (c) {
          return { id: c[0], name: c[1], filters: [] };
        }),
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const tid = String((payload && payload.categoryId) || "sy");
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const items = parseCards(await fetchHtml(listPath(tid, page)));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const html = await fetchHtml("/video/search?search=" + encodeURIComponent(kw) + "&page=" + page);
      let items = parseCards(html, "#videoSearchResult a[href*='viewkey=']");
      if (items.length === 0) {
        items = parseCards(html);
      }
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async detail(payload) {
      const id = abs(payload && payload.vodId);
      const html = await fetchHtml(id);
      const title =
        clean(Host.html.text(html, "h1")) ||
        clean(Host.html.text(html, "title")) ||
        id;
      return {
        vodId: id,
        title: title.slice(0, 120),
        sources: [
          {
            sourceId: "pornhub",
            name: "Pornhub",
            episodes: [{ episodeId: "1", name: "正片", index: 0, playData: id }],
          },
        ],
      };
    },

    async play(payload) {
      const playPage = abs(payload && payload.playData);
      const html = await fetchHtml(playPage);
      const m = /var\s+flashvars_\d+\s*=\s*/.exec(html);
      const streams = [];
      if (m) {
        const rawJson = Host.text.extractJson(html.slice(m.index), m[0]);
        if (rawJson) {
          try {
            const obj = JSON.parse(rawJson);
            const defs = Array.isArray(obj.mediaDefinitions) ? obj.mediaDefinitions : [];
            const hlsDefs = defs
              .filter(function (d) {
                return d && d.format === "hls" && /^https?:\/\//i.test(String(d.videoUrl || ""));
              })
              .sort(function (a, b) {
                return (parseInt(b.quality, 10) || 0) - (parseInt(a.quality, 10) || 0);
              });
            for (var i = 0; i < hlsDefs.length; i++) {
              const d = hlsDefs[i];
              streams.push({
                label: d.quality ? String(d.quality) + "P" : "HLS",
                url: String(d.videoUrl).trim(),
                userAgent: UA,
                headers: { Referer: SITE + "/" },
              });
            }
          } catch (_) {}
        }
      }
      if (streams.length === 0) {
        Host.raise("NO_STREAM", "pornhub: no HLS stream in flashvars");
      }
      return { streams: streams };
    },
  };
})();
