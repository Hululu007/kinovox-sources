// Kinovox script_js driver for 55影视 (www.55kpw.com)
(function () {
  const SITE = "https://www.55kpw.com";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASSES = [
    ["2", "电视剧"],
    ["1", "电影"],
    ["3", "综艺"],
    ["4", "动漫"],
    ["5", "短剧"],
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
      Host.raise("UPSTREAM_ERROR", "yingshi55 HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    let nodes = Host.html.selectAll(html, "a.stui-vodlist__thumb");
    if (!nodes || nodes.length === 0) {
      nodes = Host.html.selectAll(html, "a[href*='/vod/']");
    }
    for (var i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const href = (a.attrs && a.attrs.href) || "";
      if (!/\/vod\/\d+\.html/i.test(href) || seen[href]) continue;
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
      const tid = String((payload && payload.categoryId) || "2").trim();
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const items = parseCards(
        await fetchHtml("/show/" + encodeURIComponent(tid) + "--------" + page + "---.html")
      );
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
      const thumbImg = Host.html.select(html, ".stui-content__thumb img");
      const poster =
        thumbImg && thumbImg.attrs
          ? abs(thumbImg.attrs["data-original"] || thumbImg.attrs.src || "")
          : null;

      const uls = Host.html.selectAll(html, "ul.stui-content__playlist");
      const rawSources = [];
      for (var i = 0; i < uls.length; i++) {
        const links = Host.html.selectAll(uls[i].html || "", "a[href*='/play/']");
        const eps = [];
        const seenEp = Object.create(null);
        let lineNo = i + 1;
        for (var j = 0; j < links.length; j++) {
          const href = (links[j].attrs && links[j].attrs.href) || "";
          if (!href || seenEp[href]) continue;
          seenEp[href] = true;
          if (eps.length === 0) {
            const lm = /\/play\/\d+-(\d+)-/.exec(href);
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
            sourceId: "line-" + lineNo,
            name: "播放线路 " + lineNo,
            episodes: eps,
          });
        }
      }
      // Line 1 (vv.jisuzyv.com) is often dead; rank lines 2..N before line 1
      rawSources.sort(function (a, b) {
        const ra = a.lineNo === 1 ? 999 : a.lineNo;
        const rb = b.lineNo === 1 ? 999 : b.lineNo;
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
        Host.raise("NO_STREAM", "yingshi55: no playable stream found");
      }
      return {
        streams: [{ label: "直链", url: url, userAgent: UA }],
      };
    },
  };
})();
