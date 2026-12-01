// Ported from Bright Harbor xifan -> KinoDeck script_js (QuickJS Sandbox)
(function () {
  const API = "https://xifan-api-cn.youlishipin.com";
  const UA = "Mozilla/5.0";
  const GENRE_CACHE_KEY = "xifan:genres";

  function cleanText(raw) {
    return String(raw || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function cleanPoster(raw) {
    const s = String(raw || "").trim();
    if (!/^https?:\/\//i.test(s)) return null;
    return s.replace(/quality,Q_\d+/, "quality,Q_80");
  }

  async function requestApi(path, params) {
    const queryParams = Object.assign(
      { version: "2001001", androidVersionCode: "28" },
      params || {}
    );
    const resp = await Host.http.get(API + path, {
      params: queryParams,
      headers: {
        "User-Agent": UA,
        Accept: "application/json",
      },
      insecureTls: true,
      timeout: 15,
    });
    if (!resp || !resp.ok) {
      Host.raise("HTTP_ERROR", "xifan HTTP " + (resp ? resp.status : 0));
    }
    const data = resp.json();
    if (!data || data.ret !== 0 || !data.result) {
      Host.raise("API_ERROR", "xifan returned invalid payload");
    }
    return data.result;
  }

  function flattenContents(result) {
    const out = [];
    const els = Array.isArray(result && result.elements) ? result.elements : [];
    for (var i = 0; i < els.length; i++) {
      const contents = els[i] && Array.isArray(els[i].contents) ? els[i].contents : [];
      for (var j = 0; j < contents.length; j++) {
        if (contents[j]) out.push(contents[j]);
      }
    }
    return out;
  }

  async function loadGenres() {
    const cached = Host.cache.get(GENRE_CACHE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(String(cached));
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (_) {}
    }

    const result = await requestApi("/xifan/drama/portalPage", { reqType: "duanjuCategory" });
    const contents = flattenContents(result);
    const out = [];
    const seen = Object.create(null);

    for (var i = 0; i < contents.length; i++) {
      const cat = contents[i] && contents[i].categoryItemVo;
      if (!cat) continue;
      const list = Array.isArray(cat.subCategories) && cat.subCategories.length > 0
        ? cat.subCategories
        : [cat];
      for (var j = 0; j < list.length; j++) {
        const it = list[j];
        if (!it || !it.categoryId || !it.oppoCategory) continue;
        const name = cleanText(it.oppoCategory);
        const ver = parseInt(it.version || 1, 10) || 1;
        const id = String(it.categoryId) + ":" + ver + ":" + name;
        if (seen[id] || !name) continue;
        seen[id] = true;
        out.push({ id: id, name: name, filters: [] });
      }
    }

    if (out.length > 0) {
      Host.cache.set(GENRE_CACHE_KEY, JSON.stringify(out));
    }
    return out;
  }

  function mapDuanjuList(result) {
    const contents = flattenContents(result);
    const out = [];
    const seen = Object.create(null);
    for (var i = 0; i < contents.length; i++) {
      const vo = contents[i] && contents[i].duanjuVo;
      if (!vo || !vo.source || !vo.duanjuId || !vo.title) continue;
      const vodId = String(vo.source) + ":" + String(vo.duanjuId);
      if (seen[vodId]) continue;
      seen[vodId] = true;
      const total = parseInt(vo.total || 0, 10) || 0;
      out.push({
        vodId: vodId,
        title: cleanText(vo.title),
        poster: cleanPoster(vo.coverImageUrl),
        remark: total > 0 ? "共" + total + "集" : null,
        kind: "series",
      });
    }
    return out;
  }

  async function fetchDramaInfo(vodId) {
    const parts = String(vodId || "").split(":");
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      Host.raise("INVALID_ID", "xifan invalid vodId: " + vodId);
    }
    return requestApi("/xifan/drama/getDuanjuInfo", {
      source: parts[0],
      duanjuId: parts[1],
    });
  }

  globalThis.KinoDeckVod = {
    async home() {
      const genres = await loadGenres();
      let featured = [];
      if (genres.length > 0) {
        const parts = genres[0].id.split(":");
        const result = await requestApi("/xifan/drama/portalPage", {
          reqType: "aggregationPage",
          offset: "0",
          categoryId: parts[0],
          categoryVersion: parts[1] || "1",
          categoryNames: parts.slice(2).join(":"),
        });
        featured = mapDuanjuList(result);
      }
      return { categories: genres, featured: featured };
    },

    async category(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      let cid = String((payload && payload.categoryId) || "").trim();
      if (!cid) {
        const genres = await loadGenres();
        cid = genres[0] ? genres[0].id : "";
      }
      const parts = cid.split(":");
      const result = await requestApi("/xifan/drama/portalPage", {
        reqType: "aggregationPage",
        offset: String((page - 1) * 30),
        categoryId: parts[0],
        categoryVersion: parts[1] || "1",
        categoryNames: parts.slice(2).join(":"),
      });
      const items = mapDuanjuList(result);
      const hasMore = result.hasMore === true && items.length > 0;
      return {
        items: items,
        page: page,
        totalPages: hasMore ? page + 1 : page,
        hasMore: hasMore,
      };
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: 1, totalPages: 1, hasMore: false };
      const result = await requestApi("/xifan/search/getSearchList", {
        keyword: kw,
        pageIndex: String(page),
      });
      const items = mapDuanjuList(result);
      const hasMore = result.hasMore === true && items.length > 0;
      return {
        items: items,
        page: page,
        totalPages: hasMore ? page + 1 : page,
        hasMore: hasMore,
      };
    },

    async detail(payload) {
      const vid = String((payload && payload.vodId) || "").trim();
      const result = await fetchDramaInfo(vid);
      const list = (Array.isArray(result.episodeList) ? result.episodeList : [])
        .slice()
        .sort(function (a, b) {
          return (Number(a && a.index) || 0) - (Number(b && b.index) || 0);
        });

      const episodes = [];
      for (var i = 0; i < list.length; i++) {
        const ep = list[i];
        if (!ep || ep.unlock !== true || !/^https:\/\//i.test(String(ep.playUrl || ""))) {
          continue;
        }
        const eid = String(ep.episodeId || i + 1);
        const epNum = Number(ep.index) || i + 1;
        episodes.push({
          episodeId: eid,
          name: "第" + epNum + "集",
          index: episodes.length,
          playData: vid + "/" + eid,
        });
      }

      const actors = Array.isArray(result.actorList)
        ? result.actorList.map(function (a) { return cleanText(a && a.name); }).filter(Boolean)
        : [];
      const genres = Array.isArray(result.categories)
        ? result.categories.map(cleanText).filter(Boolean)
        : [];
      const total = parseInt(result.total || list.length || 0, 10) || 0;

      return {
        vodId: vid,
        title: cleanText(result.title || "短剧 " + vid),
        poster: cleanPoster(result.coverImageUrl),
        remark:
          episodes.length < list.length && total > 0
            ? "免费 " + episodes.length + "/" + total + "集"
            : total > 0
            ? "共" + total + "集"
            : null,
        year: null,
        region: null,
        genres: genres,
        actors: actors,
        directors: [],
        synopsis: cleanText(result.desc || "") || null,
        kind: "series",
        sources:
          episodes.length > 0
            ? [{ sourceId: "xifan", name: "西饭短剧", episodes: episodes }]
            : [],
      };
    },

    async play(payload) {
      const raw = String((payload && payload.playData) || "").trim();
      const slash = raw.indexOf("/");
      if (slash <= 0) Host.raise("NO_STREAM", "xifan invalid playData");
      const vid = raw.slice(0, slash);
      const eid = raw.slice(slash + 1);

      const info = await fetchDramaInfo(vid);
      const eps = Array.isArray(info.episodeList) ? info.episodeList : [];
      let found = null;
      for (var i = 0; i < eps.length; i++) {
        if (eps[i] && String(eps[i].episodeId) === eid) {
          found = eps[i];
          break;
        }
      }
      if (!found || found.unlock !== true || !/^https:\/\//i.test(String(found.playUrl || ""))) {
        Host.raise("NO_STREAM", "xifan episode is locked or unavailable");
      }
      return {
        streams: [
          {
            label: "默认线路",
            url: String(found.playUrl),
            userAgent: UA,
            headers: {},
          },
        ],
      };
    },
  };
})();
