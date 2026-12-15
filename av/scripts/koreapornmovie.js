// Kinovox script_js driver for koreanpornmovie.com
(function () {
  const SITE = "https://koreanpornmovie.com";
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

  async function fetchHtml(url) {
    const res = await Host.http.get(abs(url), {
      headers: { "User-Agent": UA, Referer: SITE + "/" },
      timeout: 15,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "koreapornmovie HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, "article[data-video-id]");
    for (var i = 0; i < nodes.length; i++) {
      const box = nodes[i];
      const a = Host.html.select(box.html || "", "a");
      const href = (a && a.attrs && a.attrs.href) || "";
      if (!href || seen[href]) continue;
      if (href.indexOf("/video") < 0 && href.indexOf("koreanpornmovie.com") < 0) continue;
      const img = Host.html.select(box.html || "", "img");
      const title = clean(
        (img && img.attrs && img.attrs.alt) || (a && a.attrs && a.attrs.title) || a.text
      );
      if (title.length < 2) continue;
      seen[href] = true;
      const pic =
        (img && img.attrs && (img.attrs["data-src"] || img.attrs.src)) ||
        (box.attrs && box.attrs["data-main-thumb"]) ||
        "";
      items.push({
        vodId: abs(href),
        title: title.slice(0, 120),
        poster: pic ? abs(pic) : null,
        remark: null,
      });
      if (items.length >= 40) break;
    }
    return items;
  }

  function isValidMediaUrl(raw) {
    const s = String(raw || "").trim();
    if (!/^https?:\/\//i.test(s)) return false;
    const lower = s.toLowerCase();
    if (
      lower.indexOf("/wp-content/uploads/") >= 0 ||
      lower.indexOf("videopreview") >= 0 ||
      lower.indexOf("bsky.app/") >= 0 ||
      lower.indexOf("t.me/share") >= 0 ||
      lower.indexOf("reddit.com/submit") >= 0
    ) {
      return false;
    }
    const pathOnly = lower.split(/[?#]/)[0];
    if (/\.(?:jpg|jpeg|png|webp|gif|html?)$/.test(pathOnly)) return false;
    return /\.(?:mp4|m3u8)$/.test(pathOnly);
  }

  function pickStreamUrl(html) {
    const tagEls = Host.html.selectAll(html, "video source, source[src], meta[itemprop='contentURL']");
    for (var i = 0; i < tagEls.length; i++) {
      const attrs = tagEls[i] && tagEls[i].attrs;
      const cand = attrs && (attrs.src || attrs.content);
      if (cand && isValidMediaUrl(Host.text.htmlUnescape(cand))) {
        return abs(Host.text.htmlUnescape(cand));
      }
    }
    const norm = Host.text
      .htmlUnescape(String(html || ""))
      .replace(/\\\//g, "/")
      .replace(/\\u0026/g, "&");
    const re = /(https?:\/\/[^\s"'<>]+\.(?:mp4|m3u8)(?:\?[^\s"'<>]*)?)(?=["'\s<>]|$)/gi;
    let mm;
    while ((mm = re.exec(norm)) !== null) {
      if (isValidMediaUrl(mm[1])) return abs(mm[1]);
    }
    return "";
  }

  globalThis.KinovoxVod = {
    async home() {
      const html = await fetchHtml("/");
      return {
        categories: [{ id: "latest", name: "首页", filters: [] }],
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const items = parseCards(await fetchHtml(page > 1 ? "/page/" + page + "/" : "/"));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const items = parseCards(
        await fetchHtml("/page/" + page + "/?s=" + encodeURIComponent(kw))
      );
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async detail(payload) {
      const id = abs(payload && payload.vodId);
      const html = await fetchHtml(id);
      const title = clean(Host.html.text(html, "h1")) || id;
      const streamUrl = pickStreamUrl(html);
      const sources = streamUrl
        ? [
            {
              sourceId: "koreapornmovie",
              name: "KoreaPorn",
              episodes: [{ episodeId: "1", name: "正片", index: 0, playData: streamUrl }],
            },
          ]
        : [];
      return { vodId: id, title: title.slice(0, 120), sources: sources };
    },

    async play(payload) {
      const url = abs(payload && payload.playData);
      if (!url) Host.raise("NO_STREAM", "koreapornmovie empty stream");
      return {
        streams: [{ label: "直链", url: url, userAgent: UA, headers: { Referer: SITE + "/" } }],
      };
    },
  };
})();
