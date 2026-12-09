// Ported from cycani.org web API -> Kinovox script_js (QuickJS Sandbox)
/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  "use strict";

  const DEFAULT_BASE = "https://www.cycani.org";
  const SLOT = "vod:ciyuancheng-js";
  const UA =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

  function baseOf(config) {
    const raw = String((config && config.baseUrl) || DEFAULT_BASE).trim().replace(/\/+$/, "");
    return /^https?:\/\//i.test(raw) ? raw : DEFAULT_BASE;
  }

  function formatBearer(rawToken) {
    const t = String(rawToken || "").trim();
    if (!t) return "";
    return /^Bearer\s+/i.test(t) ? t : "Bearer " + t;
  }

  function extractTokenFromValue(rawVal) {
    let val = String(rawVal || "").trim();
    if (!val) return "";
    if (/%[0-9A-Fa-f]{2}/.test(val)) {
      try {
        val = decodeURIComponent(val);
      } catch (_) {}
    }
    if (val.startsWith("{")) {
      try {
        const obj = JSON.parse(val);
        if (obj && typeof obj.token === "string" && obj.token.trim()) {
          return formatBearer(obj.token);
        }
      } catch (_) {}
    }
    return formatBearer(val);
  }

  function readSavedToken() {
    let header = "";
    try {
      header = String(Host.session.getCookieHeader(SLOT) || "").trim();
    } catch (_) {
      return "";
    }
    if (!header) return "";

    const map = Object.create(null);
    header.split(";").forEach((part) => {
      const idx = part.indexOf("=");
      if (idx <= 0) return;
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k && v) map[k] = v;
    });

    const priorityKeys = ["cycweb:auth:v2", "cycweb:auth:v1", "token", "Authorization", "authorization"];
    for (let i = 0; i < priorityKeys.length; i++) {
      const tok = extractTokenFromValue(map[priorityKeys[i]]);
      if (tok) return tok;
    }

    if (header.startsWith("{") || /^Bearer\s+/i.test(header)) {
      return extractTokenFromValue(header);
    }
    return "";
  }

  function makeHeaders(base, token) {
    const h = {
      "User-Agent": UA,
      Accept: "application/json",
      Referer: base + "/",
      "x-app-name": "cyc_web",
      "x-app-version": "cycweb",
      "x-time-zone": "Asia/Shanghai",
    };
    if (token) h.Authorization = token;
    return h;
  }

  async function apiGet(base, path, params, token, timeoutSec) {
    const res = await Host.http.get(`${base}/api${path}`, {
      params: params || {},
      headers: makeHeaders(base, token),
      followRedirects: token ? false : true,
      insecureTls: true,
      timeout: timeoutSec || 12,
    });
    if (!res) Host.raise("NETWORK_ERROR", "次元城网络无响应");
    if (res.status === 401) {
      Host.raise("AUTH_REQUIRED", "次元城登录已失效，请重新通过网页登录");
    }
    if (!res.ok) Host.raise("NETWORK_ERROR", "次元城 HTTP " + res.status);
    const json = res.json() || {};
    const code = Number(json.code);
    if (code === 401 || code === 1001 || code === 1002) {
      Host.raise("AUTH_REQUIRED", "次元城登录已失效，请重新通过网页登录");
    }
    if (code !== 0) Host.raise("PARSE_ERROR", "次元城接口返回异常 code=" + code);
    return json.data || {};
  }

  function mapVideoCard(base, item) {
    const id = item && (item.video_id != null ? item.video_id : item.id);
    if (id == null) return null;
    const title = Host.text.stripHtml(Host.text.htmlUnescape(String(item.title || ""))).trim();
    if (!title) return null;
    const pic = String(item.cover_url || "").trim();
    return {
      vodId: String(id),
      title,
      poster: pic ? Host.text.resolveUrl(base + "/", pic) : undefined,
      remark: item.remarks ? Host.text.stripHtml(String(item.remarks)).trim() : undefined,
      kind: "anime",
    };
  }

  function buildFilterOpts(arr) {
    const seen = Object.create(null);
    const opts = [{ value: "", label: "全部" }];
    (Array.isArray(arr) ? arr : []).forEach((raw) => {
      const v = String(raw || "").trim();
      if (!v || v === "全部" || v === "分类资源不代表全部资源" || seen[v]) return;
      seen[v] = true;
      opts.push({ value: v, label: v });
    });
    return opts.length > 1 ? opts : [];
  }

  function buildFilters(z) {
    const f = (z && z.filters) || {};
    const groups = [];
    const tagOpts = buildFilterOpts(f.categories);
    if (tagOpts.length) groups.push({ key: "tag", name: "题材", defaultValue: "", options: tagOpts });
    const areaOpts = buildFilterOpts(f.areas);
    if (areaOpts.length) groups.push({ key: "area", name: "地区", defaultValue: "", options: areaOpts });
    const langOpts = buildFilterOpts(f.languages);
    if (langOpts.length) groups.push({ key: "language", name: "语言", defaultValue: "", options: langOpts });
    const yearOpts = buildFilterOpts(f.years);
    if (yearOpts.length) groups.push({ key: "year", name: "年份", defaultValue: "", options: yearOpts });
    groups.push({
      key: "order_by",
      name: "排序",
      defaultValue: "update_time",
      options: [
        { value: "update_time", label: "更新时间" },
        { value: "hits", label: "热度" },
        { value: "score", label: "评分" },
      ],
    });
    return groups;
  }

  globalThis.KinovoxVod = {
    async home({ config }) {
      const base = baseOf(config);
      const [zonesData, recData] = await Promise.all([
        apiGet(base, "/video-zones", {}, null, 12),
        apiGet(base, "/index/recommend", {}, null, 12),
      ]);
      const categories = (Array.isArray(zonesData.list) ? zonesData.list : []).map((z) => ({
        id: String(z.id),
        name: String(z.name || z.id),
        filters: buildFilters(z),
      }));
      const seen = Object.create(null);
      const featured = [];
      (Array.isArray(recData.list) ? recData.list : []).forEach((grp) => {
        (Array.isArray(grp.videos) ? grp.videos : []).forEach((v) => {
          const card = mapVideoCard(base, v);
          if (!card || seen[card.vodId]) return;
          seen[card.vodId] = true;
          featured.push(card);
        });
      });
      return { categories, featured: featured.slice(0, 24) };
    },

    async category({ categoryId, page, filters, config }) {
      const base = baseOf(config);
      const pg = Math.max(1, Number(page || 1));
      const f = filters || {};
      const zoneMap = { "20": "1", "21": "2" };
      const zoneId = zoneMap[String(categoryId)] || String(categoryId || "1");
      const params = {
        page: String(pg),
        page_size: "24",
        zone_id: zoneId,
        order_by: f.order_by === "time" ? "update_time" : f.order_by || "update_time",
      };
      if (f.tag) params.tag = f.tag;
      if (f.area) params.area = f.area;
      if (f.language) params.language = f.language;
      if (f.year) params.year = f.year;

      const data = await apiGet(base, "/videos", params, null, 12);
      const items = (Array.isArray(data.list) ? data.list : []).map((v) => mapVideoCard(base, v)).filter(Boolean);
      const pager = data.pager || {};
      const totalPages = Math.max(1, Math.ceil(Number(pager.total || items.length) / Number(pager.page_size || 24)));
      return { items, page: pg, totalPages, hasMore: pg < totalPages };
    },

    async search({ keyword, page, config }) {
      const base = baseOf(config);
      const pg = Math.max(1, Number(page || 1));
      const kw = String(keyword || "").trim();
      if (!kw) return { items: [], page: pg, hasMore: false };
      const data = await apiGet(base, "/videos/search", { q: kw, page: String(pg), page_size: "24" }, null, 5);
      const items = (Array.isArray(data.list) ? data.list : []).map((v) => mapVideoCard(base, v)).filter(Boolean);
      const pager = data.pager || {};
      const totalPages = Math.max(1, Math.ceil(Number(pager.total || items.length) / Number(pager.page_size || 24)));
      return { items, page: pg, totalPages, hasMore: pg < totalPages };
    },

    async detail({ vodId, config }) {
      const base = baseOf(config);
      const id = String(vodId || "").trim();
      const d = await apiGet(base, `/videos/${encodeURIComponent(id)}`, {}, null, 12);
      const playFrom = Array.isArray(d.play_from) ? d.play_from : [];

      const sources = await Promise.all(
        playFrom.map(async (p, sIdx) => {
          const code = String(p.code || "");
          const episodes = [];
          const seenEp = Object.create(null);
          let page = 1;
          while (page <= 20) {
            const secData = await apiGet(
              base,
              `/videos/${encodeURIComponent(id)}/sections`,
              { player_code: code, page: String(page), page_size: "100" },
              null,
              12,
            );
            const list = Array.isArray(secData.list) ? secData.list : [];
            let added = 0;
            list.forEach((l) => {
              const sid = l && l.id != null ? String(l.id) : "";
              if (!sid || seenEp[sid]) return;
              seenEp[sid] = true;
              added++;
              const idx = episodes.length;
              episodes.push({
                episodeId: sid,
                name: String(l.title || "第" + (idx + 1) + "集").replace(/[$#]/g, "").trim(),
                index: idx,
                episodeNumber: idx + 1,
                playData: sid,
              });
            });
            const pager = secData.pager || {};
            if (added === 0 || list.length < 100 || page * 100 >= Number(pager.total || 0)) break;
            page++;
          }
          return {
            sourceId: code || "cyc_" + (sIdx + 1),
            name: String(p.title || "CYC_" + (sIdx + 1)).replace(/[$#]/g, "").trim(),
            episodes,
          };
        }),
      );

      return {
        vodId: id,
        title: Host.text.stripHtml(Host.text.htmlUnescape(String(d.title || "次元城动漫"))).trim(),
        poster: d.cover_url ? Host.text.resolveUrl(base + "/", String(d.cover_url)) : undefined,
        synopsis: d.description ? Host.text.stripHtml(String(d.description)).trim() : undefined,
        year: d.year ? Number(d.year) : undefined,
        region: d.area ? String(d.area) : undefined,
        genres: Array.isArray(d.categories) ? d.categories : [],
        actors: Array.isArray(d.actor) ? d.actor : [],
        directors: Array.isArray(d.director) ? d.director : [],
        remark: d.remarks ? String(d.remarks) : undefined,
        kind: "anime",
        sources,
      };
    },

    async play({ playData, config }) {
      const base = baseOf(config);
      const token = readSavedToken();
      if (!token) {
        Host.raise("AUTH_REQUIRED", "次元城动漫需先通过网页登录账号后方可播放");
      }

      const sectionId = String(playData || "").trim();
      const data = await apiGet(base, `/v2/sections/${encodeURIComponent(sectionId)}/play-url`, {}, token, 12);
      let url = String(data.url || "").trim();
      if (!/^https?:\/\//i.test(url)) Host.raise("PARSE_ERROR", "次元城未返回有效播放地址");
      url = url.replace(/^(https?:\/\/)[^/]+\.cycstream\.com(\/)/i, "$1nwo.cycstream.com$2");
      return {
        streams: [{ label: "默认线路", url, relay: "always", headers: { "User-Agent": UA, Referer: base + "/" } }],
      };
    },
  };
})();
