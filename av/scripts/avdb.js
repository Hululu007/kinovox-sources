// Kinovox script_js driver for avdbapi.com
(function () {
  const SITE = "https://avdbapi.com/api.php/provide/vod";
  const LANG = "zh";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
  const CLASS_NAME_ZH = {
    censored: "有码",
    uncensored: "无码",
    "uncensored leaked": "无码流出",
    amateur: "素人",
    "chinese av": "国产",
    hentai: "动漫",
    "english subtitle": "英文字幕",
  };

  function translateClassName(name) {
    const raw = String(name || "").trim();
    if (!raw) return "";
    const mapped = CLASS_NAME_ZH[raw.toLowerCase()];
    return mapped || raw;
  }

  async function getJson(url) {
    const res = await Host.http.get(url, {
      headers: { "User-Agent": UA },
      timeout: 20,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "avdb HTTP " + (res ? res.status : 0));
    }
    try {
      const parsed = res.json();
      if (parsed && typeof parsed === "object") return parsed;
    } catch (_) {}
    try {
      return JSON.parse(res.bodyText || res.body || "{}");
    } catch (_) {
      return {};
    }
  }

  function pickServerInfo(e) {
    const ep = e && e.episodes;
    const data = ep && ep.server_data;
    if (!data || typeof data !== "object") return null;
    if (data.Full && data.Full.link_embed) {
      return {
        serverName: ep.server_name || "AVDB",
        link: String(data.Full.link_embed).trim(),
      };
    }
    const keys = Object.keys(data);
    for (var i = 0; i < keys.length; i++) {
      const item = data[keys[i]];
      if (item && item.link_embed) {
        return {
          serverName: ep.server_name || keys[i] || "AVDB",
          link: String(item.link_embed).trim(),
        };
      }
    }
    return null;
  }

  function mapItems(list) {
    const out = [];
    if (!Array.isArray(list)) return out;
    for (var i = 0; i < list.length; i++) {
      const e = list[i];
      const info = pickServerInfo(e);
      if (!e || !e.id || !info || !info.link) continue;
      out.push({
        vodId: String(e.id),
        title: String(e.name || e.origin_name || e.id).slice(0, 120),
        poster: e.poster_url || e.thumb_url || null,
        remark: e.tag || e.type_name || null,
      });
    }
    return out;
  }

  function unescapeM3u8(raw) {
    return String(raw || "")
      .replace(/\\\//g, "/")
      .replace(/\\u([0-9a-fA-F]{4})/g, function (_, h) {
        return String.fromCharCode(parseInt(h, 16));
      })
      .trim();
  }

  function resolveAgainst(baseUrl, rel) {
    const s = Host.text.htmlUnescape(String(rel || "")).trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    return Host.text.resolveUrl(baseUrl, s) || s;
  }

  globalThis.KinovoxVod = {
    async home() {
      const [clsData, listData] = await Promise.all([
        getJson(SITE + "?lang=" + LANG),
        getJson(SITE + "?ac=detail&pg=1&lang=" + LANG),
      ]);
      const classes = Array.isArray(clsData.class) ? clsData.class : [];
      const categories =
        classes.length > 0
          ? classes.map(function (c) {
              return {
                id: String(c.type_id),
                name: translateClassName(c.type_name || c.type_id),
                filters: [],
              };
            })
          : [{ id: "1", name: "AV", filters: [] }];
      return {
        categories: categories,
        featured: mapItems(listData.list || []),
      };
    },

    async category(payload) {
      const tid = String((payload && payload.categoryId) || "").trim();
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const url =
        SITE +
        "?ac=detail&pg=" +
        page +
        (tid ? "&t=" + encodeURIComponent(tid) : "") +
        "&lang=" +
        LANG;
      const data = await getJson(url);
      const items = mapItems(data.list || []);
      const totalPages = parseInt(data.pagecount || page, 10) || page;
      return { items: items, page: page, totalPages: totalPages, hasMore: page < totalPages };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: page, hasMore: false };
      const data = await getJson(
        SITE + "?ac=detail&wd=" + encodeURIComponent(kw) + "&pg=" + page + "&lang=" + LANG
      );
      const items = mapItems(data.list || []);
      const totalPages = parseInt(data.pagecount || page, 10) || page;
      return { items: items, page: page, totalPages: totalPages, hasMore: page < totalPages };
    },

    async detail(payload) {
      const id = String((payload && payload.vodId) || "").trim();
      const data = await getJson(
        SITE + "?ac=detail&ids=" + encodeURIComponent(id) + "&lang=" + LANG
      );
      const e = (data.list || [])[0] || {};
      const info = pickServerInfo(e);
      if (!info || !info.link) {
        Host.raise("NO_STREAM", "avdb: missing link_embed for " + id);
      }
      return {
        vodId: id,
        title: String(e.name || e.origin_name || id).slice(0, 120),
        poster: e.poster_url || e.thumb_url || null,
        sources: [
          {
            sourceId: "avdb",
            name: info.serverName || "AVDB",
            episodes: [{ episodeId: "1", name: "正片", index: 0, playData: info.link }],
          },
        ],
      };
    },

    async play(payload) {
      const embedUrl = String((payload && payload.playData) || "").trim();
      if (!/^https?:\/\//i.test(embedUrl)) {
        Host.raise("NO_STREAM", "avdb: invalid embed URL");
      }
      const qm = /[?&](?:s|url|src)=([^&]+)/i.exec(embedUrl);
      if (qm && qm[1]) {
        try {
          const decoded = unescapeM3u8(decodeURIComponent(qm[1]));
          if (/^https?:\/\/.*\.m3u8/i.test(decoded)) {
            return {
              streams: [
                {
                  label: "直链",
                  url: decoded,
                  userAgent: UA,
                  headers: { Referer: embedUrl },
                },
              ],
            };
          }
        } catch (_) {}
      }
      const r1 = await Host.http.get(embedUrl, {
        headers: {
          "User-Agent": UA,
          Referer: "https://avdbapi.com/",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        },
        timeout: 20,
      });
      if (!r1 || !r1.ok) {
        Host.raise("UPSTREAM_ERROR", "avdb embed HTTP " + (r1 ? r1.status : 0));
      }
      const body1 = r1.bodyText || "";
      let refererForStream = embedUrl;
      const extractFromText = function (text) {
        const src = String(text || "");
        const patterns = [
          /"m3u8"\s*:\s*"([^"]+)"/i,
          /(?:file|source|src|url)\s*[:=]\s*["'](https?:\\?\/\\?\/[^"']+\.m3u8[^"']*)["']/i,
          /(https?:\\?\/\\?\/[^\s"'<>]+\.m3u8[^\s"'<>]*)/i,
        ];
        for (var i = 0; i < patterns.length; i++) {
          const hit = patterns[i].exec(src);
          if (hit && hit[1]) {
            const candidate = unescapeM3u8(hit[1]);
            if (/^https?:\/\//i.test(candidate)) return candidate;
          }
        }
        return "";
      };
      let m3u8Url = extractFromText(body1);
      if (!m3u8Url) {
        const im = /<iframe[^>]+src=["']([^"']+)["']/i.exec(body1);
        if (im && im[1]) {
          const iframeUrl = resolveAgainst(embedUrl, im[1]);
          refererForStream = iframeUrl;
          const r2 = await Host.http.get(iframeUrl, {
            headers: { "User-Agent": UA, Referer: embedUrl },
            timeout: 20,
          });
          if (r2 && r2.ok) {
            m3u8Url = extractFromText(r2.bodyText || "");
          }
        }
      }
      if (!/^https?:\/\//i.test(m3u8Url)) {
        Host.raise("NO_STREAM", "avdb: no m3u8 found");
      }
      return {
        streams: [
          {
            label: "直链",
            url: m3u8Url,
            userAgent: UA,
            headers: { Referer: refererForStream },
          },
        ],
      };
    },
  };
})();
