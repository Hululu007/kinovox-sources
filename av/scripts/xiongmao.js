// Ported from 熊猫视频 (XPTV/isar export, site id vv99kk) -> MioVid script_js
(function () {
  const SITE = "https://spiderscloudcn2.51111666.com";
  const UA = "okhttp/4.12.0";
  const PAGE_SIZE = 20;

  // 官网 getDataInit.menu0ListMap 中的视频分类（typeMid=1）作为接口失败时的兜底
  const CATEGORIES = [
    { id: "6", name: "91传媒" },
    { id: "7", name: "精东传媒" },
    { id: "8", name: "麻豆传媒" },
    { id: "9", name: "麻豆映画" },
    { id: "10", name: "麻豆猫爪" },
    { id: "11", name: "蜜桃传媒" },
    { id: "12", name: "天美传媒" },
    { id: "13", name: "星空传媒" },
    { id: "14", name: "偷拍自拍" },
    { id: "15", name: "日韩视频" },
    { id: "16", name: "欧美性爱" },
    { id: "17", name: "智能换脸" },
    { id: "18", name: "经典三级" },
    { id: "19", name: "网红主播" },
    { id: "20", name: "台湾辣妹" },
    { id: "21", name: "onlyfans" },
    { id: "22", name: "中文字幕" },
    { id: "23", name: "经典素人" },
    { id: "24", name: "高清无码" },
    { id: "25", name: "美颜巨乳" },
    { id: "26", name: "丝袜制服" },
    { id: "27", name: "SM系列" },
    { id: "28", name: "欧美系列" },
    { id: "29", name: "H動畫" },
  ];

  function clean(s) {
    return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  }

  function absPic(u) {
    const s = clean(u);
    if (!s) return null;
    if (s.indexOf("//") === 0) return "https:" + s;
    if (/^https?:\/\//i.test(s)) return s;
    return SITE + (s.charAt(0) === "/" ? s : "/" + s);
  }

  function joinUrl(base, rel) {
    const b = clean(base).replace(/\/+$/, "");
    if (!b) return "";
    if (/^https?:\/\//i.test(rel)) return rel;
    if (String(rel || "").indexOf("//") === 0) return "https:" + rel;
    return b + (String(rel || "").charAt(0) === "/" ? "" : "/") + String(rel || "");
  }

  async function post(path, body) {
    const res = await Host.http.post(SITE + path, JSON.stringify(body), {
      headers: {
        "User-Agent": UA,
        "Content-Type": "application/json;charset=UTF-8",
        Accept: "application/json",
      },
      timeout: 15,
    });
    if (!res || !res.ok) {
      Host.raise("UPSTREAM_ERROR", "xiongmao HTTP " + (res ? res.status : 0) + " " + path);
    }
    let data;
    try {
      data = res.json();
    } catch (e) {
      Host.raise("PARSE_ERROR", "xiongmao invalid json from " + path);
    }
    if (!data || String(data.errorCode) !== "0") {
      Host.raise(
        "UPSTREAM_ERROR",
        "xiongmao api error: " + (clean(data && (data.message || data.errorCode)) || "unknown")
      );
    }
    return data.data || {};
  }

  function mapItem(item) {
    const id = clean(item && item.id);
    if (!id) return null;
    return {
      vodId: id,
      title: clean(item.vod_name) || id,
      poster: absPic(item.vod_pic),
      remark: clean(item.vod_class) || null,
    };
  }

  function mapList(data) {
    const rawList = data && Array.isArray(data.resultList) ? data.resultList : [];
    const items = [];
    for (let i = 0; i < rawList.length; i++) {
      const mapped = mapItem(rawList[i]);
      if (mapped) items.push(mapped);
    }
    const count = parseInt(data && data.count, 10) || 0;
    return { items: items, count: count };
  }

  function pagedResult(items, count, page) {
    const totalPages = count > 0 ? Math.ceil(count / PAGE_SIZE) : null;
    return {
      items: items,
      page: page,
      totalPages: totalPages,
      hasMore: totalPages !== null ? page < totalPages : items.length >= PAGE_SIZE,
    };
  }

  async function fetchList(body, page) {
    const data = await post("/forward", body);
    const mapped = mapList(data);
    return pagedResult(mapped.items, mapped.count, page);
  }

  async function fetchCategories() {
    const data = await post("/getDataInit", { age: 31, city: "New York", name: "John" });
    const menus = data && Array.isArray(data.menu0ListMap) ? data.menu0ListMap : [];
    const out = [];
    const seen = Object.create(null);
    for (let i = 0; i < menus.length; i++) {
      const group = menus[i];
      if (!group || Number(group.typeMid) !== 1 || !Array.isArray(group.menu2List)) continue;
      for (let j = 0; j < group.menu2List.length; j++) {
        const c = group.menu2List[j];
        if (!c || Number(c.typeMid2) !== 1) continue;
        const id = clean(c.typeId2);
        const name = clean(c.typeName2);
        if (!id || !name || seen[id]) continue;
        seen[id] = true;
        out.push({ id: id, name: name });
      }
    }
    return out;
  }

  globalThis.MioVidVod = {
    async home() {
      let cats = [];
      try {
        cats = await fetchCategories();
      } catch (e) {
        cats = [];
      }
      if (!cats.length) cats = CATEGORIES;
      const categories = cats.map(function (c) {
        return { id: c.id, name: c.name, filters: [] };
      });
      let featured = [];
      try {
        const first = await fetchList(
          {
            RecordsPage: PAGE_SIZE,
            command: "WEB_GET_INFO",
            content: "",
            languageType: "CN",
            pageNumber: 1,
            typeId: cats[0].id,
            typeMid: 1,
          },
          1
        );
        featured = first.items;
      } catch (e) {
        featured = [];
      }
      return { categories: categories, featured: featured };
    },

    async category(payload) {
      const categoryId = clean(payload && payload.categoryId) || CATEGORIES[0].id;
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      return await fetchList(
        {
          RecordsPage: PAGE_SIZE,
          command: "WEB_GET_INFO",
          content: "",
          languageType: "CN",
          pageNumber: page,
          typeId: categoryId,
          typeMid: 1,
        },
        page
      );
    },

    async search(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const keyword = clean(payload && payload.keyword);
      if (!keyword) return { items: [], page: page, totalPages: 0, hasMore: false };
      return await fetchList(
        {
          RecordsPage: PAGE_SIZE,
          command: "WEB_GET_INFO",
          content: keyword,
          languageType: "CN",
          pageNumber: page,
          type: 1,
          typeMid: 1,
          typeId: 0,
        },
        page
      );
    },

    async detail(payload) {
      const id = clean(payload && payload.vodId);
      if (!id) Host.raise("INVALID_INPUT", "xiongmao: missing vodId");
      const detailData = await post("/forward", {
        command: "WEB_GET_INFO_DETAIL",
        id: id,
        languageType: "CN",
        type_Mid: "1",
      });
      const info = detailData.result || {};
      const initData = await post("/getDataInit", { age: 31, city: "New York", name: "John" });
      const linkMap = initData.macVodLinkMap || {};
      const serverId = clean(info.vod_server_id);
      const entry = linkMap[serverId] || {};
      const vodUrl = clean(info.vod_url);
      let playUrl = "";
      const keys = ["LINK_1", "LINK_2", "LINK_3"];
      for (let i = 0; i < keys.length; i++) {
        const linkBase = clean(entry[keys[i]]);
        if (!linkBase || !vodUrl) continue;
        const full = joinUrl(linkBase, vodUrl);
        if (full) {
          playUrl = full;
          break;
        }
      }
      if (!playUrl) {
        Host.raise("NO_STREAM", "xiongmao: no playable link for " + id);
      }
      const episodes = [
        {
          episodeId: "1",
          name: "默认",
          index: 0,
          playData: JSON.stringify({ url: playUrl, referer: SITE + "/" }),
        },
      ];
      return {
        vodId: id,
        title: clean(info.vod_name) || id,
        poster: absPic(info.vod_pic),
        remark: clean(info.typeName) || null,
        sources: [
          {
            sourceId: "xiongmao",
            name: "熊猫视频",
            episodes: episodes,
          },
        ],
      };
    },

    async play(payload) {
      const raw = String((payload && payload.playData) || "");
      let target = "";
      let referer = SITE + "/";
      if (raw.charAt(0) === "{") {
        try {
          const parsed = JSON.parse(raw);
          target = clean(parsed.url);
          referer = clean(parsed.referer) || referer;
        } catch (e) {
          Host.raise("INVALID_INPUT", "xiongmao: invalid playData");
        }
      } else {
        target = clean(raw);
      }
      if (!target) Host.raise("NO_STREAM", "xiongmao: empty play url");
      if (target.indexOf("//") === 0) target = "https:" + target;
      if (!/^https?:\/\//i.test(target)) target = joinUrl(SITE, target);
      return {
        streams: [
          {
            label: "直链",
            url: target,
            userAgent: UA,
            headers: { Referer: referer },
          },
        ],
      };
    },
  };
})();
