// Kinovox script_js driver for 枫林影视 (8maple.st)
(function () {
  const SITE = "https://8maple.st";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASSES = [
    ["tv", "電視劇"],
    ["movie", "電影"],
    ["show", "綜藝"],
    ["anime", "動漫"],
  ];
  const LINE_PRIORITY = [7, 2, 5, 8, 4, 3, 6, 1];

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
      Host.raise("UPSTREAM_ERROR", "fenglin HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    let nodes = Host.html.selectAll(html, "a.myui-vodlist__thumb");
    if (!nodes || nodes.length === 0) {
      nodes = Host.html.selectAll(html, "a[href*='/video/']");
    }
    for (var i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const href = (a.attrs && a.attrs.href) || "";
      if (!/\/video\/[A-Za-z0-9]+\.html/i.test(href) || seen[href]) continue;
      const img = Host.html.select(a.html || "", "img");
      const title = clean(
        (a.attrs && a.attrs.title) || (img && img.attrs && img.attrs.alt) || a.text
      );
      if (title.length < 1) continue;
      seen[href] = true;
      const pic =
        (a.attrs && a.attrs["data-original"]) ||
        (img && img.attrs && (img.attrs["data-original"] || img.attrs.src)) ||
        "";
      const remark = clean(Host.html.text(a.html || "", ".pic-text"));
      items.push({
        vodId: abs(href),
        title: title.slice(0, 120),
        poster: pic ? abs(pic) : null,
        remark: remark || null,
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
      const tid = String((payload && payload.categoryId) || "tv").trim();
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const path =
        page > 1
          ? "/type/" + encodeURIComponent(tid) + "-" + page + ".html"
          : "/type/" + encodeURIComponent(tid) + ".html";
      const items = parseCards(await fetchHtml(path));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const items = parseCards(
        await fetchHtml("/search/" + encodeURIComponent(kw) + "----------" + page + "---.html")
      );
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async detail(payload) {
      const id = abs(payload && payload.vodId);
      const html = await fetchHtml(id);
      const title =
        clean(Host.html.text(html, "h1")) ||
        clean(Host.html.text(html, "title")) ||
        id;
      const thumbImg = Host.html.select(html, ".myui-content__thumb img");
      const poster =
        thumbImg && thumbImg.attrs
          ? abs(thumbImg.attrs["data-original"] || thumbImg.attrs.src || "")
          : null;

      const tabNames = Object.create(null);
      const tabLinks = Host.html.selectAll(html, "ul.nav-tabs a[href^='#playlist']");
      for (var t = 0; t < tabLinks.length; t++) {
        const thref = (tabLinks[t].attrs && tabLinks[t].attrs.href) || "";
        const pid = thref.replace(/^#/, "");
        if (pid) tabNames[pid] = clean(tabLinks[t].text) || pid;
      }

      const panes = Host.html.selectAll(html, "div[id^='playlist']");
      const rawSources = [];
      for (var i = 0; i < panes.length; i++) {
        const pid = (panes[i].attrs && panes[i].attrs.id) || "playlist" + (i + 1);
        const links = Host.html.selectAll(panes[i].html || "", "a[href*='/play/']");
        const eps = [];
        const seenEp = Object.create(null);
        let lineNo = parseInt(pid.replace(/\D+/g, ""), 10) || i + 1;
        for (var j = 0; j < links.length; j++) {
          const href = (links[j].attrs && links[j].attrs.href) || "";
          if (!href || seenEp[href]) continue;
          seenEp[href] = true;
          if (eps.length === 0) {
            const lm = /\/play\/[^-]+-(\d+)-/.exec(href);
            if (lm) lineNo = parseInt(lm[1], 10) || lineNo;
          }
          eps.push({
            episodeId: lineNo + "-" + (eps.length + 1),
            name: clean(links[j].text) || "第" + (eps.length + 1) + "集",
            index: eps.length,
            playData: abs(href),
          });
        }
        if (eps.length > 0) {
          rawSources.push({
            lineNo: lineNo,
            sourceId: pid,
            name: tabNames[pid] || "線路" + lineNo,
            episodes: eps,
          });
        }
      }

      rawSources.sort(function (a, b) {
        const ia = LINE_PRIORITY.indexOf(a.lineNo);
        const ib = LINE_PRIORITY.indexOf(b.lineNo);
        const ra = ia >= 0 ? ia : 900 + a.lineNo;
        const rb = ib >= 0 ? ib : 900 + b.lineNo;
        return ra - rb;
      });

      const sources = rawSources.map(function (s) {
        return { sourceId: s.sourceId, name: s.name, episodes: s.episodes };
      });
      return {
        vodId: id,
        title: title.slice(0, 120),
        poster: poster || null,
        sources: sources,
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
            let val = String(obj.url || "").trim();
            if (Number(obj.encrypt) === 2) val = Host.crypto.base64Decode(val);
            if (Number(obj.encrypt) === 1 || Number(obj.encrypt) === 2) {
              try {
                val = decodeURIComponent(val);
              } catch (_) {}
            }
            url = val;
          } catch (_) {}
        }
      }
      if (!/^https?:\/\//i.test(url)) {
        const norm = html.replace(/\\\//g, "/").replace(/\\u0026/g, "&");
        const direct = /(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)[^\s"'<>]*)/i.exec(norm);
        if (direct) url = direct[1];
      }
      if (!/^https?:\/\//i.test(url)) {
        Host.raise("NO_STREAM", "fenglin: no playable stream found");
      }
      return {
        streams: [{ label: "直链", url: url, userAgent: UA }],
      };
    },
  };
})();
