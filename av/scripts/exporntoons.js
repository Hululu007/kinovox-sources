// Kinovox script_js driver for exporntoons.net
(function () {
  const SITE = "https://exporntoons.net";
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
      Host.raise("UPSTREAM_ERROR", "exporntoons HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, ".item a.item_link");
    for (var i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const href = (a.attrs && a.attrs.href) || "";
      if (!href || href.indexOf("/watch/") < 0 || seen[href]) continue;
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
      const html = await fetchHtml("/recent");
      return {
        categories: [{ id: "recent", name: "最新", filters: [] }],
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const items = parseCards(await fetchHtml("/recent" + (page > 1 ? "?page=" + page : "")));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const items = parseCards(
        await fetchHtml(
          "/search/" + encodeURIComponent(kw) + "/" + (page > 1 ? "?page=" + page : "")
        )
      );
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async detail(payload) {
      const id = abs(payload && payload.vodId);
      const html = await fetchHtml(id);
      const title = clean(Host.html.text(html, "h1")) || id;
      const norm = html.replace(/\\\//g, "/").replace(/\\u0026/g, "&");
      const fileMatch = /["']?file["']?\s*:\s*["'](https?:\/\/[^"']+\.(?:m3u8|mp4)[^"']*)["']/i.exec(norm);
      let streamUrl = fileMatch ? fileMatch[1] : "";
      if (!streamUrl) {
        const re = /(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)[^\s"'<>]*)/gi;
        let mm;
        while ((mm = re.exec(norm)) !== null) {
          if (mm[1].indexOf("tr.pvvstream.pro") < 0 && mm[1].indexOf("thumb") < 0) {
            streamUrl = mm[1];
            break;
          }
        }
      }
      const sources = streamUrl
        ? [
            {
              sourceId: "exporntoons",
              name: "ExPornToons",
              episodes: [{ episodeId: "1", name: "正片", index: 0, playData: streamUrl }],
            },
          ]
        : [];
      return { vodId: id, title: title.slice(0, 120), sources: sources };
    },

    async play(payload) {
      const url = abs(payload && payload.playData);
      if (!url) Host.raise("NO_STREAM", "exporntoons empty stream");
      return {
        streams: [{ label: "直链", url: url, userAgent: UA, headers: { Referer: SITE + "/" } }],
      };
    },
  };
})();
