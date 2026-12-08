// Kinovox script_js driver for rou.video (TanStack Router + roUd PNG HLS relay)
(function () {
  const SITE = "https://rou.video";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASSES = [
    ["t/國產AV", "國產AV"],
    ["t/探花", "探花"],
    ["t/自拍流出", "自拍流出"],
    ["t/OnlyFans", "OnlyFans"],
    ["t/日本", "日本"],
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

  function encodePath(tid) {
    return (
      "/" +
      String(tid || "t/國產AV")
        .split("/")
        .filter(Boolean)
        .map(encodeURIComponent)
        .join("/")
    );
  }

  async function fetchHtml(url) {
    const res = await Host.http.get(abs(url), {
      headers: {
        "User-Agent": UA,
        Referer: SITE + "/home",
        Cookie: "age_verified=1; adult=1",
      },
      timeout: 20,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "rou HTTP " + (res ? res.status : 0));
    }
    return res.bodyText || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const nodes = Host.html.selectAll(html, "a[href^='/v/']");
    for (var i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const href = (a.attrs && a.attrs.href) || "";
      if (!href || href.length < 5 || seen[href]) continue;
      const img = Host.html.select(a.html || "", "img");
      let title = clean(
        (img && img.attrs && img.attrs.alt) || (a.attrs && a.attrs.title) || a.text
      );
      title = title
        .replace(/^開始觀看\s*/, "")
        .replace(/\d+(?:\.\d+)?\s*[萬万千]?次觀看.*$/, "")
        .trim();
      if (title.length < 2) continue;
      seen[href] = true;
      const pic =
        img && img.attrs
          ? abs(img.attrs.src || img.attrs["data-src"] || "")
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

  function decodeEv(d, k) {
    const rawBytes = Host.crypto.base64DecodeBytes(d);
    let out = "";
    const shift = Number(k) || 0;
    for (var i = 0; i < rawBytes.length; i++) {
      out += String.fromCharCode((rawBytes[i] - shift + 256) & 0xff);
    }
    return JSON.parse(out);
  }

  function unwrapRouPng(bytes) {
    if (!Array.isArray(bytes) || bytes.length < 8) return bytes;
    const magic = [137, 80, 78, 71, 13, 10, 26, 10];
    for (var m = 0; m < 8; m++) {
      if (bytes[m] !== magic[m]) return bytes;
    }
    let r = 8;
    while (r + 8 <= bytes.length) {
      const len =
        ((bytes[r] * 16777216) >>> 0) +
        ((bytes[r + 1] << 16) | (bytes[r + 2] << 8) | bytes[r + 3]);
      const chunkType =
        ((bytes[r + 4] * 16777216) >>> 0) +
        ((bytes[r + 5] << 16) | (bytes[r + 6] << 8) | bytes[r + 7]);
      const x = r + 8;
      if (x + len > bytes.length) break;
      if (chunkType === 1919898980) {
        const flag = bytes[x];
        const payload = bytes.slice(x + 1, x + len);
        if ((flag & 1) !== 0) {
          return Host.codec.zlibDecompress(payload);
        }
        return payload;
      }
      r = x + len + 4;
    }
    return bytes;
  }

  globalThis.KinovoxVod = {
    async home() {
      const html = await fetchHtml(encodePath(CLASSES[0][0]));
      return {
        categories: CLASSES.map(function (c) {
          return { id: c[0], name: c[1], filters: [] };
        }),
        featured: parseCards(html),
      };
    },

    async category(payload) {
      const tid = String((payload && payload.categoryId) || CLASSES[0][0]).trim();
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const path = encodePath(tid) + (page > 1 ? "?order=createdAt&page=" + page : "");
      const items = parseCards(await fetchHtml(path));
      return { items: items, page: page, hasMore: items.length >= 16 };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const items = parseCards(
        await fetchHtml("/search?q=" + encodeURIComponent(kw) + "&t=&page=" + page)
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
      return {
        vodId: id,
        title: title.slice(0, 120),
        sources: [
          {
            sourceId: "rou",
            name: "肉视频",
            episodes: [{ episodeId: "1", name: "正片", index: 0, playData: id }],
          },
        ],
      };
    },

    async play(payload) {
      const playPage = abs(payload && payload.playData);
      const html = await fetchHtml(playPage);
      let videoUrl = "";
      const m =
        /ev:\$R\[\d+\]=\{d:"([^"]+)",k:(\d+)\}/.exec(html) ||
        /"ev":\{"d":"([^"]+)","k":(\d+)\}/.exec(html) ||
        /\{d:"([A-Za-z0-9+/=]{20,})",k:(\d+)\}/.exec(html);
      if (m && m[1]) {
        try {
          const obj = decodeEv(m[1], m[2]);
          if (obj && obj.videoUrl) videoUrl = abs(obj.videoUrl);
        } catch (_) {}
      }
      if (!videoUrl) {
        const vm = /\/v\/([A-Za-z0-9_-]+)/.exec(playPage);
        if (vm) videoUrl = SITE + "/api/hls/" + vm[1];
      }
      if (!/^https?:\/\//i.test(videoUrl)) {
        Host.raise("NO_STREAM", "rou: could not resolve /api/hls URL");
      }
      return {
        streams: [
          {
            label: "直链",
            url:
              "kinovox-proxy://hls.m3u8?u=" +
              encodeURIComponent(videoUrl) +
              "&ref=" +
              encodeURIComponent(playPage),
          },
        ],
      };
    },

    async proxy(payload) {
      const path = String((payload && payload.path) || "");
      const params = (payload && payload.params) || {};
      const ref = String(params.ref || SITE + "/");
      const u = String(params.u || "");
      if (path === "hls.m3u8") {
        const res = await Host.http.get(u, {
          headers: { "User-Agent": UA, Referer: ref },
          responseType: "bytes",
          timeout: 20,
        });
        if (!res || !res.ok) {
          return {
            status: res ? res.status : 502,
            contentType: "text/plain",
            body: "rou upstream manifest error",
          };
        }
        const rawBytes = Array.isArray(res.bytes)
          ? res.bytes
          : Host.crypto.base64DecodeBytes(res.bodyBase64 || "");
        const unwrapped = unwrapRouPng(rawBytes);
        const m3u8 = Host.codec.decodeText(unwrapped, "utf-8");
        const lines = m3u8.split(/\r?\n/).map(function (line) {
          const t = line.trim();
          if (!t) return line;
          if (t.charAt(0) === "#") {
            return line.replace(/URI="([^"]+)"/g, function (_, uri) {
              const absUri = /^https?:\/\//i.test(uri) ? uri : Host.text.resolveUrl(u, uri) || uri;
              return (
                'URI="kinovox-proxy://seg.ts?u=' +
                encodeURIComponent(absUri) +
                "&ref=" +
                encodeURIComponent(ref) +
                '"'
              );
            });
          }
          const absSeg = /^https?:\/\//i.test(t) ? t : Host.text.resolveUrl(u, t) || t;
          return (
            "kinovox-proxy://seg.ts?u=" +
            encodeURIComponent(absSeg) +
            "&ref=" +
            encodeURIComponent(ref)
          );
        });
        return {
          status: 200,
          contentType: "application/vnd.apple.mpegurl",
          body: lines.join("\n"),
        };
      }
      return {
        upstreamUrl: u,
        headers: { "User-Agent": UA, Referer: ref },
        stripImageHeader: true,
      };
    },
  };
})();
