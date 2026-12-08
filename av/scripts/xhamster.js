// Kinovox script_js driver for zh.xhamster.com
(function () {
  const SITE = "https://zh.xhamster.com";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASSES = [
    ["", "首页"],
    ["newest", "最新"],
    ["best/weekly", "本周"],
    ["4k", "4K"],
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
      headers: { "User-Agent": UA, Referer: SITE + "/" },
      timeout: 15,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "xhamster HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, "a[href*='/videos/']");
    for (var i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const href = (a.attrs && a.attrs.href) || "";
      if (!/\/videos\/[^/?#]+/.test(href) || seen[href]) continue;
      if (href.indexOf("/creators/videos") >= 0) continue;
      const img = Host.html.select(a.html || "", "img");
      const title = clean(
        (img && img.attrs && img.attrs.alt) || (a.attrs && a.attrs.title) || a.text
      );
      if (title.length < 4) continue;
      seen[href] = true;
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
      const url = !tid
        ? page > 1
          ? "/newest/" + page
          : "/"
        : "/" + tid + (page > 1 ? "/" + page : "");
      const items = parseCards(await fetchHtml(url));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const items = parseCards(
        await fetchHtml("/search/" + encodeURIComponent(kw) + "?page=" + page)
      );
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async detail(payload) {
      const id = abs(payload && payload.vodId);
      const html = await fetchHtml(id);
      const title = clean(Host.html.text(html, "h1")) || id;
      const norm = html.replace(/\\\//g, "/").replace(/\\u0026/g, "&");
      let mp4Url = "";
      let hlsUrl = "";
      const re = /(https?:\/\/[^\s"'<>]+\.(?:mp4|m3u8)[^\s"'<>]*)/gi;
      let mm;
      while ((mm = re.exec(norm)) !== null) {
        const u = mm[1];
        if (u.indexOf("thumb") >= 0 || u.indexOf("preview") >= 0) continue;
        if (u.indexOf(".m3u8") >= 0 && !hlsUrl) hlsUrl = u;
        if (u.indexOf(".mp4") >= 0 && !mp4Url && u.indexOf(".m3u8") < 0) mp4Url = u;
      }
      const picked = mp4Url || hlsUrl;
      const sources = picked
        ? [
            {
              sourceId: "xhamster",
              name: "xHamster",
              episodes: [{ episodeId: "1", name: "正片", index: 0, playData: picked }],
            },
          ]
        : [];
      return { vodId: id, title: title.slice(0, 120), sources: sources };
    },

    async play(payload) {
      const url = abs(payload && payload.playData);
      if (!url) Host.raise("NO_STREAM", "xhamster empty stream");
      return {
        streams: [{ label: "直链", url: url, userAgent: UA, headers: { Referer: SITE + "/" } }],
      };
    },
  };
})();
