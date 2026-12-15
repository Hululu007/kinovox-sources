// Kinovox script_js driver for hongkongdollvideo.com
(function () {
  const SITE = "https://hongkongdollvideo.com";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASSES = [
    ["", "最新"],
    ["latest", "最近更新"],
    ["most-viewed", "最多观看"],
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
      timeout: 20,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "hkdoll HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, ".video-item .thumb a");
    for (var i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const href = (a.attrs && a.attrs.href) || "";
      if (!href || href.indexOf("/video/") < 0 || seen[href]) continue;
      const img = Host.html.select(a.html || "", "img");
      const title = clean(
        (a.attrs && a.attrs.title) || (img && img.attrs && img.attrs.alt) || a.text
      );
      if (title.length < 2) continue;
      seen[href] = true;
      const pic =
        img && img.attrs
          ? abs(img.attrs["data-src"] || img.attrs.src || img.attrs["data-original"] || "")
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

  function xorDec(hexStr, key) {
    let out = "";
    const klen = key.length;
    for (var i = 0; i < hexStr.length; i += 2) {
      const byteVal = parseInt(hexStr.substr(i, 2), 16);
      out += String.fromCharCode(byteVal ^ key.charCodeAt((i / 2) % klen));
    }
    return out;
  }

  function parseCategories(html) {
    const links = Host.html.selectAll(html, ".scrollbar a");
    const seen = Object.create(null);
    const out = [];
    for (var i = 0; i < links.length; i++) {
      const a = links[i];
      const name = clean(a.text);
      const href = (a.attrs && a.attrs.href) || "";
      if (!name || !href || name.indexOf("亚洲成人视频") >= 0) continue;
      const url = abs(href);
      if (url.indexOf(SITE + "/") !== 0 || seen[url]) continue;
      seen[url] = true;
      out.push({ id: url, name: name, filters: [] });
    }
    if (out.length > 0) return out;
    return CLASSES.map(function (c) {
      return { id: abs(c[0] ? "/" + c[0] + "/" : "/"), name: c[1], filters: [] };
    });
  }

  globalThis.KinovoxVod = {
    async home() {
      const html = await fetchHtml("/");
      return {
        categories: parseCategories(html),
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const tid = String((payload && payload.categoryId) || "").trim();
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const base = abs(tid || "/");
      const url =
        page > 1
          ? base.replace(/\.html$/i, "").replace(/\/?$/, "/") + page + ".html"
          : base;
      const items = parseCards(await fetchHtml(url));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const items = parseCards(
        await fetchHtml("/search/" + encodeURIComponent(kw) + "/" + page + ".html")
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
      return {
        vodId: id,
        title: title.slice(0, 120),
        sources: [
          {
            sourceId: "hkdoll",
            name: "玩偶姐姐",
            episodes: [{ episodeId: "1", name: "正片", index: 0, playData: id }],
          },
        ],
      };
    },

    async play(payload) {
      const playPage = abs(payload && payload.playData);
      const html = await fetchHtml(playPage);
      let url = "";
      const pm = /var\s+__PAGE__PARAMS__\s*=\s*"([^"]+)"/.exec(html);
      if (pm && pm[1] && pm[1].length > 32) {
        try {
          const rawParam = pm[1];
          const cfg = JSON.parse(xorDec(rawParam.slice(0, -32), rawParam.slice(-32)));
          const embedUrl = cfg && cfg.player && cfg.player.embedUrl;
          if (embedUrl && embedUrl.indexOf("?token=") >= 0) {
            const token = embedUrl.split("?token=")[1];
            const key2 = Host.crypto
              .md5(token.slice(-10))
              .slice(8, 24)
              .split("")
              .reverse()
              .join("");
            const streamObj = JSON.parse(xorDec(token.slice(0, -10), key2));
            if (streamObj && streamObj.stream) {
              url = String(streamObj.stream).trim();
            }
          }
        } catch (_) {}
      }
      if (!/^https?:\/\//i.test(url)) {
        const norm = html.replace(/\\\//g, "/").replace(/\\u0026/g, "&");
        const direct = /(https?:\/\/[^\s"'<>]+\.(?:m3u8|mp4)[^\s"'<>]*)/i.exec(norm);
        if (direct) url = direct[1];
      }
      if (!/^https?:\/\//i.test(url)) {
        Host.raise("NO_STREAM", "hkdoll: could not decode stream URL");
      }
      const headers = { Referer: SITE + "/" };
      if (/^https:\/\/[^/]*cdn2020\.com\//i.test(url)) {
        return {
          streams: [
            {
              label: "直链 (HTTP)",
              url: url.replace(/^https:/i, "http:"),
              userAgent: UA,
              headers: headers,
            },
            { label: "直链 (HTTPS)", url: url, userAgent: UA, headers: headers },
          ],
        };
      }
      return {
        streams: [{ label: "直链", url: url, userAgent: UA, headers: headers }],
      };
    },
  };
})();
