// Kinovox script_js driver for hd.huaduys.org
(function () {
  const SITE = "https://hd.huaduys.org";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASSES = [
    ["zhongwenzimu", "中文字幕"],
    ["wuzimu", "无字幕"],
    ["guochan", "国产"],
    ["1", "推荐"],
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
      Host.raise("UPSTREAM_ERROR", "hdys HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, "a.stui-vodlist__thumb");
    for (var i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const href = (a.attrs && a.attrs.href) || "";
      if (!href || href.indexOf("/voddetail") < 0 || seen[href]) continue;
      const title = clean(a.attrs && a.attrs.title);
      if (title.length < 2) continue;
      seen[href] = true;
      const img = Host.html.select(a.html || "", "img");
      const pic =
        (a.attrs && a.attrs["data-original"]) ||
        (img && img.attrs && (img.attrs["data-original"] || img.attrs.src)) ||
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

  function listPath(tid, pg) {
    const t = String(tid || "zhongwenzimu");
    if (/^\d+$/.test(t)) {
      return "/vodshow/" + t + "--------" + pg + "---.html";
    }
    return pg > 1 ? "/vodtype/" + t + "-" + pg + ".html" : "/vodtype/" + t + ".html";
  }

  globalThis.KinovoxVod = {
    async home() {
      const html = await fetchHtml("/vodshow/1--------1---.html");
      return {
        categories: CLASSES.map(function (c) {
          return { id: c[0], name: c[1], filters: [] };
        }),
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const tid = String((payload && payload.categoryId) || "zhongwenzimu");
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const items = parseCards(await fetchHtml(listPath(tid, page)));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const items = parseCards(
        await fetchHtml("/vodsearch/" + encodeURIComponent(kw) + "----------" + page + "---.html")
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
      const playLinks = Host.html.selectAll(html, "a[href*='/vodplay']");
      const seen = Object.create(null);
      const eps = [];
      for (var i = 0; i < playLinks.length; i++) {
        const href = (playLinks[i].attrs && playLinks[i].attrs.href) || "";
        if (!href || seen[href]) continue;
        seen[href] = true;
        eps.push({
          episodeId: String(eps.length + 1),
          name: clean(playLinks[i].text) || "线路" + (eps.length + 1),
          index: eps.length,
          playData: abs(href),
        });
      }
      if (eps.length === 0) {
        eps.push({ episodeId: "1", name: "播放", index: 0, playData: id });
      }
      return {
        vodId: id,
        title: title.slice(0, 120),
        sources: [{ sourceId: "hdys", name: "花都影视", episodes: eps }],
      };
    },

    async play(payload) {
      const playPage = abs(payload && payload.playData);
      const html = await fetchHtml(playPage);
      let url = "";
      const marker = /player_(?:data|aaaa)\s*=\s*/i.exec(html);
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
        Host.raise("NO_STREAM", "hdys: no playable stream found");
      }
      return {
        streams: [{ label: "直链", url: url, userAgent: UA, headers: { Referer: SITE + "/" } }],
      };
    },
  };
})();
