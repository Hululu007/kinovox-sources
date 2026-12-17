// Ported from 西瓜短剧 (https://xiguaai.net, XPTV py spider v1.1.0) -> MioVid script_js
(function () {
  const SITE = "https://xiguaai.net";
  const UA = "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";
  const IMG_HOST = "https://pic.hfdqcn.cn";
  // Cover files on pic.hfdqcn.cn are AES-128-CBC encrypted; this worker acts as a
  // decrypting image relay so posters render in the client.
  const COVER_PROXY = "https://huangguo-parser.13681235735.workers.dev/media?url=";
  const PAGE_SIZE = 20;

  const CATEGORIES = [
    { id: "ai-duanju", name: "AI成人短剧" },
    { id: "ai-manju", name: "AI成人漫剧" },
    { id: "ai-mogai", name: "AI魔改" },
    { id: "ai-xiguayuanchuang", name: "西瓜原创" },
  ];

  function clean(s) {
    return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  }

  function apiHeaders() {
    return {
      "User-Agent": UA,
      "Accept": "application/json, text/plain, */*",
      "Referer": SITE + "/",
      "Origin": SITE,
    };
  }

  async function apiGet(path) {
    const res = await Host.http.get(SITE + path, {
      headers: apiHeaders(),
      timeout: 20,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "xigua HTTP " + (res ? res.status : 0) + " " + path);
    }
    let raw;
    try {
      raw = res.json();
    } catch (e) {
      Host.raise("PARSE_ERROR", "xigua invalid json: " + path);
    }
    if (raw && raw.status != null && Number(raw.status) === 0) {
      Host.raise("UPSTREAM_ERROR", "xigua api error: " + clean(raw.msg || "status 0"));
    }
    if (raw && raw.success === false) {
      Host.raise("UPSTREAM_ERROR", "xigua api error: " + clean(raw.message || path));
    }
    return (raw && raw.data) || {};
  }

  async function apiPost(path, body) {
    const res = await Host.http.post(SITE + path, JSON.stringify(body || {}), {
      headers: Object.assign(apiHeaders(), { "Content-Type": "application/json" }),
      timeout: 20,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "xigua HTTP " + (res ? res.status : 0) + " " + path);
    }
    let raw;
    try {
      raw = res.json();
    } catch (e) {
      Host.raise("PARSE_ERROR", "xigua invalid json: " + path);
    }
    if (raw && raw.status != null && Number(raw.status) === 0) {
      Host.raise("UPSTREAM_ERROR", "xigua api error: " + clean(raw.msg || "status 0"));
    }
    return (raw && raw.data) || {};
  }

  function posterUrl(raw) {
    let u = clean(raw);
    if (!u) return null;
    if (u.indexOf("//") === 0) u = "https:" + u;
    if (u.charAt(0) === "/") u = IMG_HOST + u;
    if (!/^https?:\/\//i.test(u)) return null;
    // Drop expiring auth_key; the proxy only needs the object path.
    u = u.split("?")[0].split("#")[0];
    return COVER_PROXY + encodeURIComponent(u);
  }

  function mapItem(v) {
    if (!v || typeof v !== "object") return null;
    const id = clean(v.id || v.video_id);
    const title = clean(v.title || v.name);
    if (!id || !title) return null;
    const coverRaw = v.cover || v.image || v.image_mobile || "";
    const count =
      parseInt(v.episode_count, 10) ||
      parseInt(v.total_episodes, 10) ||
      parseInt(v.total_episode_count, 10) ||
      0;
    const finished = v.is_finished === true || v.is_finished === 1 || v.status === "completed";
    let remark = "";
    if (count > 0) remark = finished ? "全" + count + "集" : "更新至" + count + "集";
    return {
      vodId: id,
      title: title,
      poster: posterUrl(coverRaw),
      remark: remark || null,
    };
  }

  function mapList(list) {
    const out = [];
    const seen = Object.create(null);
    if (!Array.isArray(list)) return out;
    for (let i = 0; i < list.length; i++) {
      const item = mapItem(list[i]);
      if (!item || seen[item.vodId]) continue;
      seen[item.vodId] = true;
      out.push(item);
    }
    return out;
  }

  globalThis.MioVidVod = {
    async home() {
      const categories = CATEGORIES.map(function (c) {
        return { id: c.id, name: c.name, filters: [] };
      });
      let featured = [];
      try {
        const data = await apiGet("/api/home");
        const groups = [data.featured, data.latest];
        for (let i = 0; i < groups.length; i++) {
          const mapped = mapList(groups[i]);
          for (let j = 0; j < mapped.length && featured.length < 20; j++) {
            if (!featured.some(function (x) { return x.vodId === mapped[j].vodId; })) {
              featured.push(mapped[j]);
            }
          }
        }
        const recs = Array.isArray(data.cate_rec) ? data.cate_rec : [];
        for (let i = 0; i < recs.length; i++) {
          const mapped = mapList(recs[i] && recs[i].videos);
          for (let j = 0; j < mapped.length && featured.length < 20; j++) {
            if (!featured.some(function (x) { return x.vodId === mapped[j].vodId; })) {
              featured.push(mapped[j]);
            }
          }
        }
      } catch (e) {
        featured = [];
      }
      return { categories: categories, featured: featured };
    },

    async category(payload) {
      const slug = clean(payload && payload.categoryId) || CATEGORIES[0].id;
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const data = await apiGet(
        "/api/videos/category/" + encodeURIComponent(slug) + "?page=" + page
      );
      const items = mapList(data.items);
      const pg = data.pagination || {};
      const pages = parseInt(pg.pages, 10) || 0;
      return {
        items: items,
        page: page,
        totalPages: pages || null,
        hasMore: pages ? page < pages : items.length >= PAGE_SIZE,
      };
    },

    async search(payload) {
      const keyword = clean(payload && payload.keyword);
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      if (!keyword) return { items: [], page: page, totalPages: 0, hasMore: false };
      const data = await apiGet(
        "/api/search?q=" + encodeURIComponent(keyword) + "&type=video&page=" + page
      );
      const items = mapList(data.items);
      const pg = data.pagination || {};
      const pages = parseInt(pg.pages, 10) || 0;
      return {
        items: items,
        page: page,
        totalPages: pages || null,
        hasMore: pages ? page < pages : items.length >= PAGE_SIZE,
      };
    },

    async detail(payload) {
      const id = clean(payload && payload.vodId);
      if (!id) Host.raise("INVALID_INPUT", "xigua: missing vodId");
      const data = await apiGet("/api/videos/" + encodeURIComponent(id));
      const epsRaw = Array.isArray(data.episodes) ? data.episodes.slice() : [];
      epsRaw.sort(function (a, b) {
        return (parseInt(a && a.ep_num, 10) || 0) - (parseInt(b && b.ep_num, 10) || 0);
      });
      if (!epsRaw.length) {
        Host.raise("NO_STREAM", "xigua: no episodes for " + id);
      }
      const episodes = epsRaw.map(function (ep, idx) {
        const num = parseInt(ep && ep.ep_num, 10) || idx + 1;
        const title = clean(ep && ep.title) || "第" + num + "集";
        return {
          episodeId: String(num),
          name: title,
          index: idx,
          playData: JSON.stringify({ id: id, ep: num }),
        };
      });
      const tags = Array.isArray(data.tags)
        ? data.tags
            .map(function (t) {
              return clean(typeof t === "string" ? t : t && t.name);
            })
            .filter(Boolean)
            .join(" / ")
        : "";
      return {
        vodId: id,
        title: clean(data.title) || id,
        poster: posterUrl(data.cover),
        remark: tags || null,
        synopsis: clean(data.description) || null,
        sources: [
          {
            sourceId: "xigua",
            name: "西瓜短剧",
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
          Host.raise("INVALID_INPUT", "xigua: invalid playData");
        }
      } else {
        id = clean(raw);
      }
      if (!id) Host.raise("NO_STREAM", "xigua: missing video id");
      const data = await apiPost(
        "/api/videos/" + encodeURIComponent(id) + "/episodes/" + ep + "/playback",
        {}
      );
      const streamsObj = data.streams || {};
      const streamUrl = clean(streamsObj.main || streamsObj.hevc || streamsObj.preview || data.video_url);
      if (!streamUrl || !/^https?:\/\//i.test(streamUrl)) {
        Host.raise("NO_STREAM", "xigua: no playable url for " + id + " ep" + ep);
      }
      const headers = {
        "Referer": SITE + "/",
        "Origin": SITE,
      };
      const cdn = data.cdn || {};
      if (cdn.authKey && cdn.authValue) {
        headers[String(cdn.authKey)] = String(cdn.authValue);
      }
      return {
        streams: [
          {
            label: "HLS",
            url: streamUrl,
            userAgent: UA,
            headers: headers,
          },
        ],
      };
    },
  };
})();
