/// <reference path="../sdk/kinovox-sdk.d.ts" />
// Rewritten from the 美剧迷 page rules used by TVBox/catvod sources.
// Direct-connect verified 2026-12: https://www.meijumi.net/usa/ and /{id}.html.

(function () {
  const SITE = "https://www.meijumi.net";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const CATEGORIES = [
    { id: "usa", name: "美剧" },
    { id: "korea", name: "韩剧" },
    { id: "japan", name: "日剧" },
    { id: "movie", name: "电影" },
    { id: "gengxin", name: "更新" },
  ];

  function abs(url) {
    const value = String(url || "").trim();
    if (!value) return "";
    if (/^https?:/i.test(value)) return value;
    if (value.startsWith("//")) return "https:" + value;
    return SITE + (value.startsWith("/") ? value : "/" + value);
  }

  async function fetchHtml(url) {
    const res = await Host.http.get(url, {
      headers: { "User-Agent": UA, Referer: SITE + "/", Accept: "text/html" },
      insecureTls: true,
      timeout: 15,
    });
    if (!res || !res.ok) Host.raise("UPSTREAM_ERROR", "美剧迷请求失败: HTTP " + (res ? res.status : 0));
    return res.bodyText || res.body || "";
  }

  function parseCards(html) {
    const seen = Object.create(null);
    const items = [];
    const cards = Host.html.selectAll(html, "article.archive-list");
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i].html || "";
      const href = abs(Host.html.attr(card, "h2.entry-title a", "href") || Host.html.attr(card, "a[rel='bookmark']", "href"));
      const id = (href.match(/\/(\d+)\.html/) || [])[1];
      const title = Host.text.htmlUnescape(Host.html.text(card, "h2.entry-title") || Host.html.attr(card, "a[rel='bookmark']", "title") || "").replace(/\s+/g, " ").trim();
      if (!id || !title || seen[id]) continue;
      seen[id] = true;
      items.push({
        vodId: "meijumi:" + id,
        title: title.replace(/迅雷下载|百度云|网盘下载/g, "").trim(),
        poster: abs(Host.html.attr(card, "img", "data-src") || Host.html.attr(card, "img", "src")),
        remark: "网盘",
      });
    }
    return items;
  }

  function collectShares(html) {
    const seen = Object.create(null);
    const shares = [];
    const add = (text) => {
      Host.cloud.extractShares(Host.text.htmlUnescape(text || "")).forEach((share) => {
        const key = share.provider + ":" + share.pwdId;
        if (seen[key]) return;
        seen[key] = true;
        shares.push(share);
      });
    };
    Host.html.selectAttrs(html, "a[href]", "href").forEach((href) => add(href));
    add(html);
    return shares;
  }

  globalThis.KinovoxVod = {
    async home() {
      return { categories: CATEGORIES, featured: parseCards(await fetchHtml(SITE + "/usa/")) };
    },
    async category({ categoryId, page }) {
      const pg = Math.max(1, Number(page || 1));
      const id = String(categoryId || "usa");
      const url = SITE + "/" + id + "/" + (pg > 1 ? "page/" + pg + "/" : "");
      const items = parseCards(await fetchHtml(url));
      return { items, page: pg, hasMore: items.length >= 8 };
    },
    async search({ keyword, page }) {
      const pg = Math.max(1, Number(page || 1));
      const url = SITE + "/" + (pg > 1 ? "page/" + pg + "/" : "") + "?s=" + Host.codec.urlEncode(String(keyword || "").trim());
      const items = parseCards(await fetchHtml(url));
      return { items, page: pg, hasMore: items.length >= 8 };
    },
    async detail({ vodId }) {
      const id = String(vodId || "").replace(/^meijumi:/, "");
      const html = await fetchHtml(SITE + "/" + id + ".html");
      const title = Host.text.htmlUnescape(Host.html.text(html, "h1.entry-title") || Host.html.text(html, "h1") || "美剧迷").replace(/\s+/g, " ").trim();
      const poster = abs(Host.html.attr(html, ".entry-content img", "data-src") || Host.html.attr(html, ".entry-content img", "src"));
      const sources = await Host.cloud.resolveShareSources(collectShares(html));
      return {
        vodId,
        title,
        poster: poster || undefined,
        sources,
      };
    },
    async play({ playData }) {
      return await Host.cloud.playShare(playData);
    },
  };
})();
