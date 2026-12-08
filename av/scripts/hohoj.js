// Kinovox script_js driver for hohoj.tv
(function () {
  const SITE = "https://hohoj.tv";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASSES = [
    ["", "全部"],
    ["censored", "有码"],
    ["uncensored", "无码"],
    ["chinese", "中字"],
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

  async function fetchHtml(url, referer) {
    const res = await Host.http.get(abs(url), {
      headers: { "User-Agent": UA, Referer: referer || SITE + "/" },
      timeout: 15,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "hohoj HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, ".video-item");
    for (var i = 0; i < nodes.length; i++) {
      const box = nodes[i];
      const a = Host.html.select(box.html || "", "a[href*='/video']");
      const href = (a && a.attrs && a.attrs.href) || "";
      if (!href || seen[href]) continue;
      const title =
        clean(Host.html.text(box.html || "", ".video-item-title")) ||
        clean(box.text);
      if (title.length < 2) continue;
      seen[href] = true;
      const img = Host.html.select(box.html || "", "img");
      const pic = img && img.attrs ? abs(img.attrs["data-src"] || img.attrs.src || "") : null;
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

  globalThis.KinovoxVod = {
    async home() {
      const html = await fetchHtml("/");
      return {
        categories: CLASSES.map(function (c) {
          return { id: c[0], name: c[1], filters: [] };
        }),
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const tid = String((payload && payload.categoryId) || "");
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const base = tid ? "/category/" + tid : "";
      const url = page > 1 ? base + "/page/" + page : base + "/";
      const items = parseCards(await fetchHtml(url));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const url = "/search?q=" + encodeURIComponent(kw) + (page > 1 ? "&page=" + page : "");
      const items = parseCards(await fetchHtml(url));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async detail(payload) {
      const id = abs(payload && payload.vodId);
      const html = await fetchHtml(id);
      const title =
        clean(Host.html.text(html, "h1")) ||
        clean(Host.html.text(html, "title")) ||
        id;
      const iframe = Host.html.select(html, "iframe[src*='embed']") || Host.html.select(html, "iframe");
      const src = (iframe && iframe.attrs && iframe.attrs.src) || "";
      const playUrl = src ? abs(src) : id;
      return {
        vodId: id,
        title: title.slice(0, 120),
        sources: [
          {
            sourceId: "hohoj",
            name: "HoHoJ",
            episodes: [
              {
                episodeId: "1",
                name: "正片",
                index: 0,
                playData: JSON.stringify({ url: playUrl, referer: id }),
              },
            ],
          },
        ],
      };
    },

    async play(payload) {
      let target = String((payload && payload.playData) || "");
      let referer = SITE + "/";
      if (target.startsWith("{")) {
        const parsed = JSON.parse(target);
        target = parsed.url || "";
        referer = parsed.referer || referer;
      }
      if (/\.m3u8|\.mp4/i.test(target)) {
        return {
          streams: [{ label: "直链", url: target, userAgent: UA, headers: { Referer: referer } }],
        };
      }
      const html = await fetchHtml(target, referer);
      const m = /(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)[^\s"'<>]*)/i.exec(
        html.replace(/\\\//g, "/").replace(/\\u0026/g, "&")
      );
      if (!m) Host.raise("NO_STREAM", "hohoj: no stream found in " + target);
      return {
        streams: [{ label: "直链", url: m[1], userAgent: UA, headers: { Referer: target } }],
      };
    },
  };
})();
