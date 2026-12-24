// Ported from 橙果短剧 (https://chengguodj.com) -> MioVid script_js
(function () {
  const SITE = "https://chengguodj.com";
  const API_BASES = [
    "https://api.chengguodj.com",
    "https://api2.chengguodj.com",
  ];
  let activeApiBase = API_BASES[0];
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const API_KEY = "2acf7e91e9864673";
  const API_IV = "1c29882d3ddfcfd6";

  const FALLBACK_CHANNELS = [
    { id: "yuanchuang", name: "橙果原创" },
    { id: "aiduanju", name: "AI短剧" },
    { id: "manju", name: "AI漫剧" },
    { id: "mogai", name: "AI魔改" },
  ];

  function clean(s) {
    return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  }

  function headerObj() {
    return {
      "User-Agent": UA,
      "Content-Type": "application/json",
      "Accept": "application/json, text/plain, */*",
      "Origin": SITE,
      "Referer": SITE + "/",
    };
  }

  function candidateBases() {
    const out = [activeApiBase];
    for (let i = 0; i < API_BASES.length; i++) {
      if (API_BASES[i] !== activeApiBase) out.push(API_BASES[i]);
    }
    return out;
  }

  function isBusinessError(err) {
    return !!(err && err.__chengguoBusinessError);
  }

  function unwrapInner(parsed, path) {
    if (parsed && typeof parsed.success === "boolean") {
      if (!parsed.success) {
        const err = parsed.error || {};
        const e = new Error("chengguo api error: " + clean(err.message || parsed.message || path));
        e.__chengguoBusinessError = true;
        throw e;
      }
      return parsed.data || {};
    }
    if (parsed && parsed.errcode != null && Number(parsed.errcode) !== 0) {
      const e = new Error("chengguo api error: " + clean(parsed.message || parsed.msg || parsed.errcode));
      e.__chengguoBusinessError = true;
      throw e;
    }
    return parsed || {};
  }

  function decryptEnvelope(dataText, path) {
    let plain;
    try {
      plain = Host.crypto.aesDecrypt({
        data: String(dataText),
        dataEncoding: "base64",
        key: API_KEY,
        keyEncoding: "utf8",
        iv: API_IV,
        ivEncoding: "utf8",
        mode: "cbc",
        padding: "pkcs7",
        outputEncoding: "utf8",
      });
    } catch (e) {
      throw new Error("chengguo decrypt failed: " + path);
    }
    let parsed;
    try {
      parsed = JSON.parse(plain);
    } catch (e) {
      throw new Error("chengguo invalid decrypted json: " + path);
    }
    return unwrapInner(parsed, path);
  }

  async function apiPost(path, body) {
    const bases = candidateBases();
    const payload = JSON.stringify(body || {});
    let lastErr = null;
    for (let i = 0; i < bases.length; i++) {
      const base = bases[i];
      try {
        const res = await Host.http.post(base + path, payload, {
          headers: headerObj(),
          timeout: 8,
        });
        if (!res || !res.ok) {
          const status = res ? res.status : 0;
          if (status === 422) {
            let msg = "HTTP 422 " + path;
            try {
              const raw422 = res.json();
              if (raw422 && typeof raw422.data === "string") {
                decryptEnvelope(raw422.data, path);
              } else if (raw422) {
                unwrapInner(raw422, path);
              }
            } catch (bizErr) {
              if (isBusinessError(bizErr)) throw bizErr;
              if (bizErr && bizErr.message) msg = bizErr.message;
            }
            const err422 = new Error("chengguo " + msg);
            err422.__chengguoBusinessError = true;
            throw err422;
          }
          throw new Error("chengguo HTTP " + status + " " + path);
        }
        let raw;
        try {
          raw = res.json();
        } catch (e) {
          throw new Error("chengguo invalid json: " + path);
        }
        const data =
          raw && typeof raw.data === "string"
            ? decryptEnvelope(raw.data, path)
            : unwrapInner(raw, path);
        activeApiBase = base;
        return data;
      } catch (err) {
        if (isBusinessError(err)) {
          Host.raise("UPSTREAM_ERROR", err.message);
        }
        lastErr = err;
      }
    }
    const msg = lastErr && lastErr.message ? lastErr.message : "request failed: " + path;
    Host.raise(msg.indexOf("decrypt") >= 0 || msg.indexOf("json") >= 0 ? "PARSE_ERROR" : "UPSTREAM_ERROR", msg);
  }

  function coverUrl(cover) {
    let url = "";
    let encrypted = true;
    if (typeof cover === "string") {
      url = cover;
    } else if (cover && typeof cover === "object") {
      url = cover.url || cover.cover || "";
      if (cover.encrypted === false) encrypted = false;
    }
    url = clean(url);
    if (!url) return null;
    if (url.indexOf("//") === 0) url = "https:" + url;
    if (!/^https?:\/\//i.test(url)) return url;
    if (!encrypted) return url;
    const pathPart = url.split("?")[0].split("#")[0];
    const m = /\.([a-zA-Z0-9]+)$/.exec(pathPart);
    let ext = m ? m[1].toLowerCase() : "jpg";
    if (ext === "jpeg") ext = "jpg";
    try {
      const b64 = Host.crypto.base64UrlEncode(url);
      return SITE + "/_img/" + b64 + "." + ext;
    } catch (e) {
      return url;
    }
  }

  function mapDrama(d) {
    if (!d || typeof d !== "object") return null;
    const id = clean(d.slug) || clean(d.id);
    if (!id) return null;
    const title = clean(d.title) || clean(d.name) || id;
    const count =
      parseInt(d.published_episode_count, 10) ||
      parseInt(d.latest_episode_number, 10) ||
      parseInt(d.total_episodes, 10) ||
      parseInt(d.total_episode_count, 10) ||
      0;
    const status = clean(d.serial_status || d.status);
    let remark = "";
    if (count > 0) {
      remark = status === "completed" ? "全" + count + "集" : "更新至" + count + "集";
    } else if (Array.isArray(d.tags) && d.tags.length) {
      remark = d.tags
        .map(function (t) {
          return clean(typeof t === "string" ? t : t && t.name);
        })
        .filter(Boolean)
        .join(" / ");
    }
    return {
      vodId: id,
      title: title,
      poster: coverUrl(d.cover),
      remark: remark || null,
    };
  }

  function mapList(list) {
    const out = [];
    const seen = Object.create(null);
    if (!Array.isArray(list)) return out;
    for (let i = 0; i < list.length; i++) {
      const item = mapDrama(list[i]);
      if (!item || seen[item.vodId]) continue;
      seen[item.vodId] = true;
      out.push(item);
    }
    return out;
  }

  async function fetchChannels() {
    const data = await apiPost("/api/v1/bootstrap", {});
    const chs = data && Array.isArray(data.channels) ? data.channels : [];
    const out = [];
    const seen = Object.create(null);
    for (let i = 0; i < chs.length; i++) {
      const c = chs[i];
      if (!c) continue;
      const id = clean(c.code);
      const name = clean(c.name);
      if (!id || !name || seen[id]) continue;
      seen[id] = true;
      out.push({ id: id, name: name });
    }
    return out;
  }

  globalThis.MioVidVod = {
    async home() {
      let chErr = null;
      let homeErr = null;
      const results = await Promise.all([
        fetchChannels().catch(function (e) {
          chErr = e;
          return [];
        }),
        apiPost("/api/v1/home", {}).catch(function (e) {
          homeErr = e;
          return null;
        }),
      ]);
      let chs = results[0];
      const data = results[1];
      if (chErr && homeErr) {
        throw homeErr;
      }
      if (!chs || !chs.length) chs = FALLBACK_CHANNELS;
      const categories = chs.map(function (c) {
        return { id: c.id, name: c.name, filters: [] };
      });
      const featured = [];
      if (data) {
        const groups = [data.featured, data.hot, data.freshest];
        for (let i = 0; i < groups.length && featured.length < 20; i++) {
          const g = groups[i];
          const items = g && Array.isArray(g.items) ? g.items : Array.isArray(g) ? g : [];
          const mapped = mapList(items);
          for (let j = 0; j < mapped.length && featured.length < 20; j++) {
            if (!featured.some(function (x) { return x.vodId === mapped[j].vodId; })) {
              featured.push(mapped[j]);
            }
          }
        }
      }
      return { categories: categories, featured: featured };
    },

    async category(payload) {
      let channel = clean(payload && payload.categoryId) || FALLBACK_CHANNELS[0].id;
      if (channel === "zhenren") channel = "aiduanju";
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const data = await apiPost("/api/v1/channels/" + encodeURIComponent(channel) + "?page=" + page, {});
      const list = (data && (data.items || data.dramas || data.list)) || [];
      const items = mapList(list);
      const pg = (data && data.pagination) || {};
      const totalPages = parseInt(pg.total_pages, 10) || 0;
      return {
        items: items,
        page: page,
        totalPages: totalPages || null,
        hasMore: totalPages ? page < totalPages : items.length >= 30,
      };
    },

    async search(payload) {
      const keyword = clean(payload && payload.keyword);
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      if (!keyword) return { items: [], page: page, totalPages: 0, hasMore: false };
      const data = await apiPost("/api/v1/search?q=" + encodeURIComponent(keyword) + "&page=" + page, {});
      const rawDramas =
        data && Array.isArray(data.dramas)
          ? data.dramas
          : data && data.dramas && Array.isArray(data.dramas.items)
            ? data.dramas.items
            : (data && (data.items || data.list)) || [];
      const items = mapList(rawDramas);
      const pg = (data && data.pagination) || {};
      return {
        items: items,
        page: page,
        totalPages: null,
        hasMore: !!(pg.dramas_has_more || pg.has_more),
      };
    },

    async detail(payload) {
      const id = clean(payload && payload.vodId);
      if (!id) Host.raise("INVALID_INPUT", "chengguo: missing vodId");
      const data = await apiPost("/api/v1/dramas/" + encodeURIComponent(id), {});
      const episodesRaw = Array.isArray(data.episodes) ? data.episodes.slice() : [];
      episodesRaw.sort(function (a, b) {
        return (parseInt(a && a.number, 10) || 0) - (parseInt(b && b.number, 10) || 0);
      });
      if (!episodesRaw.length) {
        Host.raise("NO_STREAM", "chengguo: no episodes for " + id);
      }
      const dramaId = clean(data.slug) || id;
      const episodes = episodesRaw.map(function (ep, idx) {
        const num = parseInt(ep && ep.number, 10) || idx + 1;
        const title = clean(ep && ep.title) || "第" + num + "集";
        return {
          episodeId: String(num),
          name: title,
          index: idx,
          playData: JSON.stringify({ id: dramaId, ep: num }),
        };
      });
      const tagText = Array.isArray(data.tags)
        ? data.tags
            .map(function (t) {
              return clean(typeof t === "string" ? t : t && t.name);
            })
            .filter(Boolean)
            .join(" / ")
        : "";
      return {
        vodId: dramaId,
        title: clean(data.title) || dramaId,
        poster: coverUrl(data.cover),
        remark: tagText || (clean(data.channel && data.channel.name) || null),
        synopsis: clean(data.intro) || null,
        sources: [
          {
            sourceId: "chengguo",
            name: "橙果短剧",
            episodes: episodes,
          },
        ],
      };
    },

    async play(payload) {
      let id = "";
      let ep = 1;
      const raw = String((payload && payload.playData) || "");
      if (raw.charAt(0) === "{") {
        try {
          const parsed = JSON.parse(raw);
          id = clean(parsed.id);
          ep = parseInt(parsed.ep, 10) || 1;
        } catch (e) {
          Host.raise("INVALID_INPUT", "chengguo: invalid playData");
        }
      } else {
        id = clean(raw);
      }
      if (!id) Host.raise("NO_STREAM", "chengguo: missing drama id");
      const data = await apiPost(
        "/api/v1/dramas/" + encodeURIComponent(id) + "/episodes/" + ep,
        {}
      );
      const media = (data && data.media) || {};
      const primaryUrl = clean(media.source_url);
      const h265Url = clean(media.h265_url);
      const headers = {
        "Referer": SITE + "/",
        "Origin": SITE,
      };
      const streams = [];
      if (primaryUrl && /^https?:\/\//i.test(primaryUrl)) {
        streams.push({
          label: "HLS",
          url: primaryUrl,
          userAgent: UA,
          headers: headers,
        });
      }
      if (h265Url && /^https?:\/\//i.test(h265Url) && h265Url !== primaryUrl) {
        streams.push({
          label: "H265",
          url: h265Url,
          userAgent: UA,
          headers: headers,
        });
      }
      if (!streams.length) {
        Host.raise("NO_STREAM", "chengguo: no playable url for " + id + " ep" + ep);
      }
      return { streams: streams };
    },
  };
})();
