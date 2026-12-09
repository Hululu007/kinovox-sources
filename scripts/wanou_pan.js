/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  "use strict";

  const HOSTS = ["https://woggpan.888484.xyz", "https://www.wogg.net"];
  const MOBILE_UA =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1";

  const YEARS_LONG = [
    "", "2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018",
    "2017", "2016", "2015", "2014", "2013", "2012", "2011", "2010",
  ].map((y) => ({ label: y || "全部", value: y }));

  const YEARS_SHORT = ["", "2026", "2025", "2024", "2023", "2022", "2021"].map((y) => ({
    label: y || "全部",
    value: y,
  }));

  const AREAS = ["", "大陆", "香港", "台湾", "美国", "韩国", "日本", "英国", "法国", "德国", "泰国"].map((a) => ({
    label: a || "全部",
    value: a,
  }));

  const BY_FILTER = {
    key: "by",
    name: "排序",
    defaultValue: "time",
    options: [
      { label: "最新", value: "time" },
      { label: "最热", value: "hits" },
      { label: "评分", value: "score" },
    ],
  };

  function makeFilters(years) {
    return [
      { key: "area", name: "地区", defaultValue: "", options: AREAS },
      { key: "year", name: "年份", defaultValue: "", options: years },
      BY_FILTER,
    ];
  }

  const CATEGORIES = [
    { id: "1", name: "电影", filters: makeFilters(YEARS_LONG) },
    { id: "2", name: "剧集", filters: makeFilters(YEARS_LONG) },
    { id: "3", name: "动漫", filters: makeFilters(YEARS_LONG) },
    { id: "44", name: "臻彩", filters: makeFilters(YEARS_LONG) },
    { id: "4", name: "综艺", filters: makeFilters(YEARS_LONG) },
    { id: "46", name: "纪录", filters: makeFilters(YEARS_LONG) },
    { id: "6", name: "短剧", filters: makeFilters(YEARS_SHORT) },
    { id: "5", name: "音乐", filters: makeFilters(YEARS_LONG) },
  ];

  function normalizeBase(raw) {
    const s = String(raw || "").trim().replace(/\/+$/, "");
    return /^https?:\/\//i.test(s) ? s : "";
  }

  function candidateHosts(config) {
    const custom = normalizeBase(config && config.siteUrl);
    return custom ? [custom].concat(HOSTS.filter((h) => h !== custom)) : HOSTS;
  }

  async function fetchSite(pathOrUrl, config, timeoutSec) {
    const timeout = timeoutSec || 12;
    const hosts = candidateHosts(config);
    if (/^https?:\/\//i.test(pathOrUrl)) {
      const r = await Host.http.get(pathOrUrl, {
        headers: { "User-Agent": MOBILE_UA },
        insecureTls: true,
        timeout,
      });
      return { base: new URL(pathOrUrl).origin, html: (r && (r.bodyText || r.body)) || "" };
    }
    for (let i = 0; i < hosts.length; i++) {
      const base = hosts[i];
      try {
        const r = await Host.http.get(base + pathOrUrl, {
          headers: { "User-Agent": MOBILE_UA, Referer: base + "/" },
          insecureTls: true,
          timeout,
        });
        const html = (r && (r.bodyText || r.body)) || "";
        if (r && r.ok && html.length > 400 && !/Just a moment|cf-browser-verification/i.test(html)) {
          return { base, html };
        }
      } catch (_) {}
    }
    Host.raise("NETWORK_ERROR", "玩偶哥哥站点暂时无法连接");
  }

  function normalizePoster(base, raw) {
    let s = String(raw || "").trim();
    if (!s || s.includes("data:image/")) return undefined;
    const proxyMatch = /\/(?:img|db)\.php\?url=(.+)$/i.exec(s);
    if (proxyMatch) {
      s = proxyMatch[1] || "";
      try {
        s = decodeURIComponent(s);
      } catch (_) {}
    }
    if (!s) return undefined;
    return Host.text.resolveUrl(base + "/", s);
  }

  function extractVodId(href) {
    const m = /voddetail\/([^/.?#]+)\.html/i.exec(String(href || ""));
    return m ? m[1] : "";
  }

  function parseCards(base, html) {
    const items = [];
    const seen = Object.create(null);
    Host.html.selectAll(html, "div.module-items > div.module-item").forEach((card) => {
      const ch = card.html || "";
      const a = Host.html.select(ch, "div.video-name a[href]") || Host.html.select(ch, "a[href*='voddetail']");
      const href = a && a.attrs && a.attrs.href;
      const vodId = extractVodId(href);
      if (!vodId || seen[vodId]) return;
      seen[vodId] = true;
      const title = Host.text.htmlUnescape((a.attrs && a.attrs.title) || Host.html.text(ch, "div.video-name")).trim();
      if (!title) return;
      const rawPic =
        Host.html.attr(ch, "div.module-item-pic img", "data-src") ||
        Host.html.attr(ch, "div.module-item-pic img", "src") ||
        "";
      const remark = Host.html.text(ch, "div.module-item-text").trim() || undefined;
      items.push({ vodId, title, poster: normalizePoster(base, rawPic), remark });
    });
    return items;
  }

  function parseSearchCards(base, html) {
    const items = [];
    const seen = Object.create(null);
    Host.html.selectAll(html, "div.module-items > div.module-search-item").forEach((card) => {
      const ch = card.html || "";
      const a =
        Host.html.select(ch, "div.video-info-header h3 a[href]") || Host.html.select(ch, "a[href*='voddetail']");
      const href = a && a.attrs && a.attrs.href;
      const vodId = extractVodId(href);
      if (!vodId || seen[vodId]) return;
      seen[vodId] = true;
      const title = Host.text.htmlUnescape((a.attrs && a.attrs.title) || Host.html.text(ch, "h3")).trim();
      if (!title) return;
      const rawPic =
        Host.html.attr(ch, "div.module-item-pic img", "data-src") ||
        Host.html.attr(ch, "div.module-item-pic img", "src") ||
        "";
      const remark = Host.html.text(ch, "a.video-serial").trim() || undefined;
      items.push({ vodId, title, poster: normalizePoster(base, rawPic), remark });
    });
    return items.length > 0 ? items : parseCards(base, html);
  }

  globalThis.KinovoxVod = {
    async home({ config }) {
      let { base, html } = await fetchSite("/", config, 12);
      let featured = parseCards(base, html);
      if (featured.length < 6) {
        const res2 = await fetchSite("/index.php/vodshow/1-----------.html", config, 12);
        base = res2.base;
        featured = parseCards(base, res2.html);
      }
      return { categories: CATEGORIES, featured: featured.slice(0, 30) };
    },

    async category({ categoryId, page, filters, config }) {
      const pg = Math.max(1, Number(page || 1));
      const f = filters || {};
      const slots = [
        String(categoryId || "1"),
        f.area || "",
        f.by || "time",
        f.class || "",
        "",
        "",
        "",
        "",
        pg > 1 ? String(pg) : "",
        "",
        "",
        f.year || "",
      ];
      const { base, html } = await fetchSite(`/index.php/vodshow/${slots.map(encodeURIComponent).join("-")}.html`, config, 12);
      const items = parseCards(base, html);
      return { items, page: pg, hasMore: items.length >= 60 };
    },

    async search({ keyword, page, config }) {
      const pg = Math.max(1, Number(page || 1));
      if (pg > 1) return { items: [], page: pg, hasMore: false };
      const kw = encodeURIComponent(String(keyword || "").trim());
      if (!kw) return { items: [], page: 1, hasMore: false };
      const { base, html } = await fetchSite(`/index.php/vodsearch/-------------.html?wd=${kw}`, config, 5);
      const items = parseSearchCards(base, html);
      return { items, page: 1, hasMore: false };
    },

    async detail({ vodId, config }) {
      const id = String(vodId || "").trim();
      const path = /^https?:\/\//i.test(id) ? id : `/index.php/voddetail/${id}.html`;
      const { base, html } = await fetchSite(path, config, 12);
      const title = Host.text.htmlUnescape(Host.html.text(html, ".page-title") || Host.html.text(html, "h1") || "玩偶影片").trim();
      const rawPic =
        Host.html.attr(html, ".mobile-play .lazyload", "data-src") ||
        Host.html.attr(html, ".module-item-pic img", "data-src") ||
        Host.html.attr(html, ".module-item-pic img", "src") ||
        "";
      const synopsis =
        Host.html.text(html, "div.video-info-content p[style*='none']").trim() ||
        Host.html.text(html, "div.video-info-content").trim() ||
        undefined;
      const shareTexts = Host.html.selectTexts(html, "div.module-row-info p").join("\n");
      const sources = await Host.cloud.resolveShareSources(shareTexts || html);
      return {
        vodId,
        title,
        poster: normalizePoster(base, rawPic),
        synopsis,
        sources,
      };
    },

    async play({ playData }) {
      return await Host.cloud.playShare(playData);
    },
  };
})();
