// Kinovox script_js driver for avtoday.io
(function () {
  const SITE = "https://avtoday.io";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";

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
      headers: {
        "User-Agent": UA,
        Referer: referer || SITE + "/",
        "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8",
      },
      timeout: 15,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "avtoday HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const links = Host.html.selectAll(html, ".video-title a");
    for (var i = 0; i < links.length; i++) {
      const a = links[i];
      const href = (a.attrs && a.attrs.href) || "";
      const title = clean(a.text);
      if (!href || href.indexOf("/video/") < 0 || !title || seen[href]) continue;
      if (title.indexOf("廣告") >= 0 || title.indexOf("广告") >= 0) continue;
      seen[href] = true;
      items.push({
        vodId: abs(href),
        title: title.slice(0, 120),
        poster: null,
        remark: null,
      });
      if (items.length >= 40) break;
    }
    if (items.length > 0) {
      const imgs = Host.html.selectAll(html, "img.video-thumbnail, .video-card img, img");
      for (var j = 0; j < items.length && j < imgs.length; j++) {
        const src =
          (imgs[j].attrs && (imgs[j].attrs["data-src"] || imgs[j].attrs.src)) || "";
        if (src && src.indexOf("logo") < 0 && src.indexOf("avatar") < 0) {
          items[j].poster = abs(src);
        }
      }
    }
    return items;
  }

  globalThis.KinovoxVod = {
    async home() {
      const html = await fetchHtml("/cht/index.html");
      return {
        categories: [{ id: "cht/index.html", name: "最新", filters: [] }],
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const tid = String((payload && payload.categoryId) || "cht/index.html");
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const url = "/" + tid.replace(/^\//, "") + (page > 1 ? "?page=" + page : "");
      const items = parseCards(await fetchHtml(url));
      return { items: items, page: page, hasMore: items.length >= 20 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const url = "/search?s=" + encodeURIComponent(kw) + (page > 1 ? "&page=" + page : "");
      const items = parseCards(await fetchHtml(url));
      return { items: items, page: page, hasMore: items.length >= 20 };
    },

    async detail(payload) {
      const id = abs(payload && payload.vodId);
      const html = await fetchHtml(id);
      const title =
        clean(Host.html.text(html, "h1")) ||
        clean(Host.html.text(html, "title")) ||
        id;
      const iframe = Host.html.select(html, "iframe[src*='player']") || Host.html.select(html, "iframe");
      const playerPath = (iframe && iframe.attrs && iframe.attrs.src) || "";
      const playUrl = playerPath ? abs(playerPath) : id;
      return {
        vodId: id,
        title: title.slice(0, 120),
        sources: [
          {
            sourceId: "avtoday",
            name: "AVToday",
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
      const normalized = html.replace(/\\\//g, "/").replace(/\\u0026/g, "&");
      const m = /(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)[^\s"'<>]*)/i.exec(normalized);
      if (!m) Host.raise("NO_STREAM", "avtoday: no stream URL found in " + target);
      return {
        streams: [
          {
            label: "直链",
            url: m[1],
            userAgent: UA,
            headers: { Referer: target, Origin: SITE },
          },
        ],
      };
    },
  };
})();
