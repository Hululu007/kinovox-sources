/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  "use strict";

  const DEFAULT_API = "https://so.111651.xyz";
  const CATEGORIES = [
    { id: "4K", name: "4K资源" },
    { id: "电影", name: "热门电影" },
    { id: "剧集", name: "热门剧集" },
    { id: "动漫", name: "动漫番剧" },
    { id: "纪录片", name: "纪录片" },
  ];

  const PAN_LABELS = {
    quark: "夸克网盘",
    uc: "UC网盘",
  };

  function getApiBase(config) {
    const raw = String((config && config.apiBase) || DEFAULT_API).trim().replace(/\/+$/, "");
    return /^https?:\/\//i.test(raw) ? raw : DEFAULT_API;
  }

  function cleanNote(note, fallback) {
    const s = Host.text.htmlUnescape(String(note || "")).replace(/^名称[：:]\s*/, "").trim();
    return s || fallback;
  }

  function flattenResults(mergedByType, fallbackKw) {
    const items = [];
    const byKey = Object.create(null);
    const merged = mergedByType && typeof mergedByType === "object" ? mergedByType : {};

    ["quark", "uc"].forEach((cloudKey) => {
      const arr = Array.isArray(merged[cloudKey]) ? merged[cloudKey] : [];
      arr.forEach((row) => {
        if (!row) return;
        const shareUrl = String(row.url || row.URL || "").trim();
        if (!shareUrl || !Host.cloud.extractShares(shareUrl).length) return;
        const poster = Array.isArray(row.images) && row.images[0] ? String(row.images[0]).trim() : "";
        const title = cleanNote(row.note, fallbackKw);
        const dedupKey = title + "::" + (poster || shareUrl);
        let entry = byKey[dedupKey];
        if (!entry) {
          entry = {
            title,
            poster: poster || undefined,
            links: [],
            pans: [],
            source: String(row.source || "").replace(/^(tg|plugin):/i, "").trim(),
          };
          byKey[dedupKey] = entry;
          items.push(entry);
        }
        if (entry.links.indexOf(shareUrl) < 0) entry.links.push(shareUrl);
        const label = PAN_LABELS[cloudKey] || cloudKey;
        if (entry.pans.indexOf(label) < 0) entry.pans.push(label);
      });
    });

    return items.slice(0, 60).map((it) => {
      const vodId = it.links.slice(0, 6).join("|");
      Host.cache.set("ps:" + vodId, { title: it.title, poster: it.poster }, 600);
      return {
        vodId,
        title: it.title,
        poster: it.poster,
        remark: it.source ? `${it.pans.join("/")} · ${it.source}` : it.pans.join("/"),
      };
    });
  }

  async function queryPanSou(keyword, config, timeoutSec) {
    const kw = String(keyword || "").trim();
    if (!kw) return [];
    const base = getApiBase(config);
    const res = await Host.http.post(base + "/api/search", JSON.stringify({ kw, cloud_types: ["quark", "uc"] }), {
      channel: "native",
      headers: { "Content-Type": "application/json" },
      insecureTls: true,
      timeout: timeoutSec || 18,
    });
    if (!res || !res.ok) Host.raise("NETWORK_ERROR", "PanSou HTTP " + (res ? res.status : 0));
    const json = res.json() || {};
    const merged = (json.data && json.data.merged_by_type) || json.merged_by_type || {};
    return flattenResults(merged, kw);
  }

  globalThis.KinovoxVod = {
    async home({ config }) {
      const featured = await queryPanSou("4K", config, 18);
      return { categories: CATEGORIES, featured: featured.slice(0, 30) };
    },

    async category({ categoryId, page, config }) {
      const pg = Math.max(1, Number(page || 1));
      if (pg > 1) return { items: [], page: pg, hasMore: false };
      const items = await queryPanSou(String(categoryId || "4K"), config, 18);
      return { items, page: 1, hasMore: false };
    },

    async search({ keyword, page, config }) {
      const pg = Math.max(1, Number(page || 1));
      if (pg > 1) return { items: [], page: pg, hasMore: false };
      const items = await queryPanSou(keyword, config, 15);
      return { items, page: 1, hasMore: false };
    },

    async detail({ vodId }) {
      const id = String(vodId || "");
      const cached = Host.cache.get("ps:" + id) || {};
      const urls = id
        .split("|")
        .map((s) => s.trim())
        .filter(Boolean);
      const sources = await Host.cloud.resolveShareSources(urls.join("\n"));
      return {
        vodId: id,
        title: cached.title || "网盘分享资源",
        poster: cached.poster,
        sources,
      };
    },

    async play({ playData }) {
      return await Host.cloud.playShare(playData);
    },
  };
})();
