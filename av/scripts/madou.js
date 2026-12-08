// Kinovox script_js driver for madou.club
(function () {
  const SITE = "https://madou.club";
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
      headers: { "User-Agent": UA, Referer: referer || SITE + "/" },
      timeout: 15,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "madou HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, "article.excerpt");
    for (var i = 0; i < nodes.length; i++) {
      const card = nodes[i];
      const a = Host.html.select(card.html || "", "h2 a");
      const href = (a && a.attrs && a.attrs.href) || "";
      const title = clean(a && a.text);
      if (!href || title.length < 2 || seen[href]) continue;
      seen[href] = true;
      const img = Host.html.select(card.html || "", "img");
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
        categories: [{ id: "", name: "最新", filters: [] }],
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const items = parseCards(await fetchHtml(page > 1 ? "/page/" + page : "/"));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const items = parseCards(await fetchHtml("/page/" + page + "/?s=" + encodeURIComponent(kw)));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async detail(payload) {
      const id = abs(payload && payload.vodId);
      const html = await fetchHtml(id);
      const title = clean(Host.html.text(html, "h1")) || id;
      const iframe =
        Host.html.select(html, "article iframe") ||
        Host.html.select(html, "iframe[src*='dash.madou']") ||
        Host.html.select(html, "iframe");
      const src = (iframe && iframe.attrs && iframe.attrs.src) || "";
      const playUrl = src ? abs(src) : id;
      return {
        vodId: id,
        title: title.slice(0, 120),
        sources: [
          {
            sourceId: "madou",
            name: "麻豆社",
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
      const dashOrigin = /^https?:\/\/[^/]+/i.exec(target);
      const origin = dashOrigin ? dashOrigin[0] : "https://dash.madou.club";
      const m3 = /var\s+m3u8\s*=\s*['"]([^'"]+)['"]/i.exec(html);
      const tok = /var\s+token\s*=\s*['"]([^'"]+)['"]/i.exec(html);
      let streamUrl = "";
      if (m3) {
        const pathOrUrl = m3[1];
        streamUrl = /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : origin + pathOrUrl;
        if (tok && tok[1] && streamUrl.indexOf("token=") < 0) {
          streamUrl += (streamUrl.indexOf("?") >= 0 ? "&" : "?") + "token=" + tok[1];
        }
      } else {
        const direct = /(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)[^\s"'<>]*)/i.exec(
          html.replace(/\\\//g, "/")
        );
        if (direct) streamUrl = direct[1];
      }
      if (!streamUrl) Host.raise("NO_STREAM", "madou: no m3u8 found in " + target);
      return {
        streams: [
          {
            label: "直链",
            url: streamUrl,
            userAgent: UA,
            headers: { Referer: origin + "/", Origin: origin },
          },
        ],
      };
    },
  };
})();
