// Kinovox script_js driver for taiav.com
(function () {
  const SITE = "https://taiav.com";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASSES = [
    ["cn", "首页"],
    ["cn/genre/censored", "有码"],
    ["cn/genre/uncensored", "无码"],
    ["cn/genre/chinese-subtitle", "中字"],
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
      Host.raise("UPSTREAM_ERROR", "taiav HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, "a[href*='/movie/']");
    for (var i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const href = (a.attrs && a.attrs.href) || "";
      if (!href || seen[href]) continue;
      const img = Host.html.select(a.html || "", "img");
      const title = clean(
        (img && img.attrs && img.attrs.alt) || (a.attrs && a.attrs.title) || a.text
      );
      if (title.length < 2) continue;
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
      const tid = String((payload && payload.categoryId) || "cn").replace(/^\//, "");
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const url = "/" + tid + (page > 1 ? "?page=" + page : "");
      const items = parseCards(await fetchHtml(url));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const items = parseCards(
        await fetchHtml("/cn/search?q=" + encodeURIComponent(kw) + "&page=" + page)
      );
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async detail(payload) {
      const id = abs(payload && payload.vodId);
      const html = await fetchHtml(id);
      const title = clean(Host.html.text(html, "h1")) || id;
      const hdM = /var\s+hd\s*=\s*["']([^"']+)["']/i.exec(html);
      const idM = /\/movie\/([a-f0-9]+)/i.exec(id);
      const hd = hdM ? hdM[1] : "1280";
      const movieId = idM ? idM[1] : "";
      const sources = movieId
        ? [
            {
              sourceId: "taiav",
              name: "Taiav",
              episodes: [
                {
                  episodeId: "1",
                  name: "正片 (" + hd + ")",
                  index: 0,
                  playData: JSON.stringify({ movieId: movieId, hd: hd, referer: id }),
                },
              ],
            },
          ]
        : [];
      return { vodId: id, title: title.slice(0, 120), sources: sources };
    },

    async play(payload) {
      const parsed = JSON.parse(String((payload && payload.playData) || "{}"));
      const movieId = parsed.movieId;
      const hd = parsed.hd || "1280";
      const referer = parsed.referer || SITE + "/";
      if (!movieId) Host.raise("NO_STREAM", "taiav missing movieId");
      const res = await Host.http.get(
        SITE + "/api/getmovie?type=" + encodeURIComponent(hd) + "&id=" + encodeURIComponent(movieId),
        {
          headers: {
            "User-Agent": UA,
            Referer: referer,
            Accept: "application/json, text/plain, */*",
          },
          timeout: 15,
        }
      );
      if (!res || !res.ok) Host.raise("UPSTREAM_ERROR", "taiav api HTTP " + (res ? res.status : 0));
      const data = res.json();
      const rawUrl = data && data.m3u8;
      if (!rawUrl) {
        Host.raise("NO_STREAM", (data && data.message) || "taiav returned no m3u8");
      }
      return {
        streams: [
          {
            label: "直链",
            url: abs(rawUrl),
            userAgent: UA,
            headers: { Referer: referer, Origin: SITE },
          },
        ],
      };
    },
  };
})();
