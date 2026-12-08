// Kinovox script_js driver for kanav.ad
(function () {
  const SITE = "https://kanav.ad";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASSES = [
    ["1", "中文字幕"],
    ["2", "日韩有码"],
    ["3", "日韩无码"],
    ["4", "国产AV"],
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
      Host.raise("UPSTREAM_ERROR", "kanav HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, "a[href*='/vod/play/']");
    for (var i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const href = (a.attrs && a.attrs.href) || "";
      const img = Host.html.select(a.html || "", "img");
      const title = clean(
        (a.attrs && a.attrs.title) || (img && img.attrs && img.attrs.alt) || a.text
      );
      if (!href || title.length < 3 || seen[href]) continue;
      seen[href] = true;
      const pic =
        img && img.attrs
          ? abs(img.attrs["data-original"] || img.attrs["data-src"] || img.attrs.src || "")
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

  function decodePlayerUrl(rawUrl, encrypt) {
    let val = String(rawUrl || "").trim();
    if (!val) return "";
    if (Number(encrypt) === 2) {
      val = Host.crypto.base64Decode(val);
    }
    if (Number(encrypt) === 1 || Number(encrypt) === 2) {
      try {
        val = decodeURIComponent(val);
      } catch (_) {}
    }
    return val;
  }

  globalThis.KinovoxVod = {
    async home() {
      const html = await fetchHtml("/index.php/vod/type/id/1/page/1.html");
      return {
        categories: CLASSES.map(function (c) {
          return { id: c[0], name: c[1], filters: [] };
        }),
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const tid = String((payload && payload.categoryId) || "1");
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const html = await fetchHtml("/index.php/vod/type/id/" + tid + "/page/" + page + ".html");
      const items = parseCards(html);
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const html = await fetchHtml(
        "/index.php/vod/search/page/" + page + "/wd/" + encodeURIComponent(kw) + ".html"
      );
      const items = parseCards(html);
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
            sourceId: "kanav",
            name: "KanAV",
            episodes: [{ episodeId: "1", name: "正片", index: 0, playData: id }],
          },
        ],
      };
    },

    async play(payload) {
      const playPage = abs(payload && payload.playData);
      const html = await fetchHtml(playPage);
      let url = "";
      const marker = /player_aaaa\s*=\s*/i.exec(html);
      if (marker) {
        const rawJson = Host.text.extractJson(html.slice(marker.index), marker[0]);
        if (rawJson) {
          try {
            const obj = JSON.parse(rawJson);
            url = decodePlayerUrl(obj.url, obj.encrypt);
          } catch (_) {}
        }
      }
      if (!/^https?:\/\//i.test(url)) {
        const norm = html.replace(/\\\//g, "/").replace(/\\u0026/g, "&");
        const direct = /(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)[^\s"'<>]*)/i.exec(norm);
        if (direct) url = direct[1];
      }
      if (!/^https?:\/\//i.test(url)) {
        Host.raise("NO_STREAM", "kanav: could not decode stream URL");
      }
      return {
        streams: [{ label: "直链", url: url, userAgent: UA, headers: { Referer: SITE + "/" } }],
      };
    },
  };
})();
