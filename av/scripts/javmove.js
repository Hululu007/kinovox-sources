// Kinovox script_js driver for javmove.com
(function () {
  const SITE = "https://javmove.com";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASSES = [
    ["release", "最新AV"],
    ["upcoming", "即将上映"],
  ];

  function abs(u) {
    const s = String(u || "").trim().split(" ")[0];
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
      timeout: 20,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "javmove HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, "article");
    for (var i = 0; i < nodes.length; i++) {
      const a =
        Host.html.select(nodes[i].html || "", "a[rel='bookmark']") ||
        Host.html.select(nodes[i].html || "", "a[href*='/movie/']") ||
        Host.html.select(nodes[i].html || "", "a");
      const href = (a && a.attrs && a.attrs.href) || "";
      if (!href || href.indexOf("/movie/") < 0 || seen[href]) continue;
      seen[href] = true;
      const h2 = Host.html.select(nodes[i].html || "", "h2");
      const img = Host.html.select(nodes[i].html || "", "img");
      let title = clean(
        (h2 && h2.attrs && h2.attrs.title) ||
          (img && img.attrs && img.attrs.alt) ||
          (a && a.attrs && a.attrs.title) ||
          (h2 && h2.text) ||
          ""
      );
      if (title.length < 2) {
        title = href.split("/").pop().replace(/-/g, " ").slice(0, 80);
      }
      const pic =
        img && img.attrs
          ? abs(img.attrs["data-srcset"] || img.attrs["data-src"] || img.attrs.src || "")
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

  function extractTokenId(html) {
    const m =
      /id=["']video-player["'][^>]*data-id=["']([^"']+)["']/i.exec(html) ||
      /data-id=["']([^"']+)["'][^>]*id=["']video-player["']/i.exec(html);
    return m ? String(m[1]).trim() : "";
  }

  globalThis.KinovoxVod = {
    async home() {
      const html = await fetchHtml("/release?page=1");
      return {
        categories: CLASSES.map(function (c) {
          return { id: c[0], name: c[1], filters: [] };
        }),
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const tid = String((payload && payload.categoryId) || "release").trim();
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const items = parseCards(await fetchHtml("/" + encodeURIComponent(tid) + "?page=" + page));
      return { items: items, page: page, hasMore: items.length >= 12 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const items = parseCards(
        await fetchHtml("/search?q=" + encodeURIComponent(kw) + "&page=" + page)
      );
      return { items: items, page: page, hasMore: items.length >= 12 };
    },

    async detail(payload) {
      const id = abs(payload && payload.vodId);
      const html = await fetchHtml(id);
      const title =
        clean(Host.html.text(html, "h1")) ||
        clean(Host.html.text(html, "title")) ||
        id;
      const dataId = extractTokenId(html);
      const playData = dataId ? "token:" + dataId : id;
      const partBtns = Host.html.selectAll(html, "a.video-source-btn");
      const eps = [];
      const seen = Object.create(null);
      for (var i = 0; i < partBtns.length; i++) {
        const href = (partBtns[i].attrs && partBtns[i].attrs.href) || "";
        const label =
          clean((partBtns[i].attrs && partBtns[i].attrs.title) || partBtns[i].text) ||
          "Part " + (eps.length + 1);
        const pd = !href || href.indexOf("#") >= 0 ? playData : abs(href);
        if (seen[pd]) continue;
        seen[pd] = true;
        eps.push({
          episodeId: String(eps.length + 1),
          name: label,
          index: eps.length,
          playData: pd,
        });
      }
      if (eps.length === 0) {
        eps.push({ episodeId: "1", name: "正片", index: 0, playData: playData });
      }
      return {
        vodId: id,
        title: title.slice(0, 120),
        sources: [{ sourceId: "javmove", name: "JavMove", episodes: eps }],
      };
    },

    async play(payload) {
      const raw = String((payload && payload.playData) || "").trim();
      let token = "";
      if (raw.indexOf("token:") === 0) {
        token = raw.slice(6).trim();
      } else if (raw) {
        token = extractTokenId(await fetchHtml(raw));
      }
      if (!token) {
        Host.raise("NO_STREAM", "javmove: missing video-player data-id");
      }
      const res = await Host.http.get(
        SITE + "/watch?token=" + encodeURIComponent(token) + "&mse=0",
        {
          headers: { "User-Agent": UA, Referer: SITE + "/" },
          timeout: 20,
        }
      );
      if (!res || !res.ok) {
        Host.raise("UPSTREAM_ERROR", "javmove watch HTTP " + (res ? res.status : 0));
      }
      const url = String(res.bodyText || "").trim();
      if (!/^https?:\/\//i.test(url)) {
        Host.raise("NO_STREAM", "javmove: expected direct URL from watch?mse=0");
      }
      return {
        streams: [{ label: "直链", url: url, userAgent: UA, headers: { Referer: SITE + "/" } }],
      };
    },
  };
})();
