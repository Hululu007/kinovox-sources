/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  "use strict";

  const BASE = "https://dmbus.cc";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

  const SORT_LABELS = { time: "最新", hits: "最热", score: "评分" };
  const BASE_TYPES = [
    { id: "1", name: "国漫" },
    { id: "2", name: "日漫" },
    { id: "3", name: "欧美" },
    { id: "4", name: "电影" },
  ];

  async function fetchHtml(pathOrUrl, referer, timeoutSec) {
    const url = Host.text.resolveUrl(BASE + "/", pathOrUrl);
    const res = await Host.http.get(url, {
      cookieJar: true,
      headers: {
        "User-Agent": UA,
        Referer: referer || BASE + "/",
      },
      insecureTls: true,
      timeout: timeoutSec || 12,
    });
    if (!res || !res.ok) Host.raise("NETWORK_ERROR", "动漫巴士 HTTP " + (res ? res.status : 0) + " for " + url);
    return res.bodyText || res.body || "";
  }

  function parseFiltersFromListHtml(typeId, html) {
    const sortMap = Object.create(null);
    const classMap = Object.create(null);
    const yearMap = Object.create(null);
    const prefix = `/show-${typeId}-`;

    Host.html.selectAll(html, `a[href^='${prefix}']`).forEach((a) => {
      const href = String((a.attrs && a.attrs.href) || "").trim();
      const rawBody = href.slice("/show-".length).replace(/\.html$/i, "");
      const parts = rawBody.split("-");
      const sortVal = parts[2] || "";
      const clsVal = decodeSafe(parts[3] || "");
      const yrVal = decodeSafe(parts[5] || "");
      if (sortVal && !sortMap[sortVal]) sortMap[sortVal] = SORT_LABELS[sortVal] || sortVal;
      if (clsVal && !classMap[clsVal]) classMap[clsVal] = clsVal;
      if (yrVal && !yearMap[yrVal]) yearMap[yrVal] = yrVal;
    });

    const groups = [];
    const sortKeys = Object.keys(sortMap);
    if (sortKeys.length > 1) {
      groups.push({
        key: "sort",
        name: "排序",
        defaultValue: sortMap.time ? "time" : sortKeys[0],
        options: sortKeys.map((k) => ({ value: k, label: sortMap[k] })),
      });
    }
    const clsKeys = Object.keys(classMap);
    if (clsKeys.length > 0) {
      groups.push({
        key: "class",
        name: "类型",
        defaultValue: "",
        options: [{ value: "", label: "全部" }].concat(clsKeys.map((k) => ({ value: k, label: k }))),
      });
    }
    const yrKeys = Object.keys(yearMap).sort((a, b) => Number(b) - Number(a));
    if (yrKeys.length > 0) {
      groups.push({
        key: "year",
        name: "年份",
        defaultValue: "",
        options: [{ value: "", label: "全部" }].concat(yrKeys.map((k) => ({ value: k, label: k }))),
      });
    }
    return groups;
  }

  function decodeSafe(v) {
    try {
      return decodeURIComponent(v);
    } catch (_) {
      return v;
    }
  }

  function parseCards(html) {
    const items = [];
    const seen = Object.create(null);
    Host.html.selectAll(html, ".v_list li").forEach((li) => {
      const ch = li.html || "";
      const a = Host.html.select(ch, "a.title") || Host.html.select(ch, "a[href^='/v/']");
      const href = String((a && a.attrs && a.attrs.href) || "").trim();
      const m = /^\/v\/(\d+)\.html$/i.exec(href);
      if (!m) return;
      const vodId = m[1];
      if (seen[vodId]) return;
      seen[vodId] = true;

      const title = Host.text.htmlUnescape((a && a.attrs && a.attrs.title) || (a && a.text) || "").trim();
      if (!title) return;
      const rawPic = Host.html.attr(ch, ".cover", "data-bg") || Host.html.attr(ch, "img", "src") || "";
      const remark = Host.html.text(ch, ".desc").trim() || undefined;
      items.push({
        vodId,
        title,
        poster: rawPic ? Host.text.resolveUrl(BASE + "/", rawPic) : undefined,
        remark,
        kind: "anime",
      });
    });
    return items;
  }

  globalThis.KinovoxVod = {
    async home() {
      const cached = Host.cache.get("dmbus:home");
      if (cached) return cached;

      const htmlList = await Promise.all(BASE_TYPES.map((t) => fetchHtml(`/list-${t.id}.html`, BASE + "/", 12)));
      const categories = BASE_TYPES.map((t, idx) => ({
        id: t.id,
        name: t.name,
        filters: parseFiltersFromListHtml(t.id, htmlList[idx]),
      }));
      const featured = parseCards(htmlList[1] || htmlList[0] || "").slice(0, 30);
      const out = { categories, featured };
      if (featured.length > 0) Host.cache.set("dmbus:home", out, 300);
      return out;
    },

    async category({ categoryId, page, filters }) {
      const id = /^[1-4]$/.test(String(categoryId || "")) ? String(categoryId) : "1";
      const pg = Math.max(1, Number(page || 1));
      const f = filters || {};
      const sort = f.sort || "";
      const cls = f.class || "";
      const year = f.year || "";

      const path =
        sort || cls || year
          ? `/show-${id}--${encodeURIComponent(sort)}-${encodeURIComponent(cls)}--${encodeURIComponent(year)}-${pg > 1 ? pg : ""}.html`
          : `/list-${id}${pg > 1 ? "-" + pg : ""}.html`;

      const html = await fetchHtml(path, BASE + "/", 12);
      const items = parseCards(html);
      return { items, page: pg, hasMore: items.length >= 36 || html.includes("下一页") };
    },

    async search({ keyword, page }) {
      const pg = Math.max(1, Number(page || 1));
      const kw = String(keyword || "").trim();
      if (!kw) return { items: [], page: pg, hasMore: false };
      let path = `/s----------.html?wd=${Host.codec.urlEncode(kw)}`;
      if (pg > 1) path += `&page=${pg}`;
      const html = await fetchHtml(path, BASE + "/", 5);
      const items = parseCards(html);
      return { items, page: pg, hasMore: items.length >= 36 || html.includes("下一页") };
    },

    async detail({ vodId }) {
      const id = String(vodId || "").trim();
      const html = await fetchHtml(`/v/${encodeURIComponent(id)}.html`, BASE + "/", 12);
      const title = Host.text
        .htmlUnescape(Host.html.text(html, ".v_title a") || Host.html.text(html, "h1") || "动漫巴士")
        .trim();
      const rawPic = Host.html.attr(html, "meta[property='og:image']", "content") || "";
      const synopsis =
        Host.html.text(html, "#intro p").trim() ||
        Host.html.attr(html, "meta[property='og:description']", "content") ||
        undefined;
      const remark = Host.html.text(html, ".v_desc .desc").trim() || undefined;
      const rawYear = Host.html.attr(html, "meta[property='og:video:release_date']", "content") || "";
      const yearMatch = /^(\d{4})/.exec(rawYear.trim());

      const sourceNames = Host.html
        .selectTexts(html, ".play_from li")
        .map((s) => s.replace(/[$#]/g, "").trim())
        .filter(Boolean);

      const grouped = Object.create(null);
      const seenHref = Object.create(null);
      const epRegex = new RegExp(`^/p/${id}-(\\d+)-(\\d+)\\.html$`, "i");
      Host.html.selectAll(html, "a[href^='/p/']").forEach((a) => {
        const href = String((a.attrs && a.attrs.href) || "").trim();
        if (!href || seenHref[href]) return;
        const m = epRegex.exec(href);
        if (!m) return;
        seenHref[href] = true;
        const srcIdx = Number(m[1]);
        const epNum = Number(m[2]);
        if (!grouped[srcIdx]) grouped[srcIdx] = [];
        grouped[srcIdx].push({
          epNum,
          name: Host.text.htmlUnescape(a.text || `第${epNum}集`).trim() || `第${epNum}集`,
          href,
        });
      });

      const sources = Object.keys(grouped)
        .sort((a, b) => Number(a) - Number(b))
        .map((srcKey, i) => {
          const eps = grouped[srcKey].sort((a, b) => a.epNum - b.epNum);
          const srcLabel = sourceNames[i] || `线路${Number(srcKey)}`;
          return {
            sourceId: "dmbus_" + srcKey,
            name: srcLabel,
            episodes: eps.map((ep, idx) => ({
              episodeId: `${srcKey}_${ep.epNum}`,
              name: ep.name,
              index: idx,
              episodeNumber: ep.epNum,
              playData: ep.href,
            })),
          };
        });

      return {
        vodId: id,
        title,
        poster: rawPic ? Host.text.resolveUrl(BASE + "/", rawPic) : undefined,
        synopsis: synopsis ? Host.text.htmlUnescape(synopsis).trim() : undefined,
        remark,
        year: yearMatch ? Number(yearMatch[1]) : undefined,
        kind: "anime",
        sources,
      };
    },

    async play({ playData }) {
      const epPath = String(playData || "").trim();
      const pageUrl = Host.text.resolveUrl(BASE + "/", epPath);
      const pageHtml = await fetchHtml(epPath, BASE + "/", 12);

      const iframeSrc = Host.html.attr(pageHtml, "iframe[src]", "src") || "";
      if (!iframeSrc) Host.raise("PARSE_ERROR", "未在播放页找到播放器 iframe");

      const iframeUrl = Host.text.resolveUrl(pageUrl, iframeSrc);
      const iframeRes = await Host.http.get(iframeUrl, {
        headers: { "User-Agent": UA, Referer: BASE + "/" },
        insecureTls: true,
        timeout: 10,
      });
      if (!iframeRes || !iframeRes.ok) {
        Host.raise("NETWORK_ERROR", "播放器页面请求失败: HTTP " + (iframeRes ? iframeRes.status : 0));
      }
      const iframeHtml = iframeRes.bodyText || iframeRes.body || "";

      const bootJsonStr = Host.text.extractJson(iframeHtml, "window.__HHJX_BOOTSTRAP__=");
      let boot;
      if (bootJsonStr) {
        boot = JSON.parse(bootJsonStr);
      } else {
        const bm = /window\.__HHJX_BOOTSTRAP__\s*=\s*(\{[\s\S]*?\});?\s*<\/script>/i.exec(iframeHtml);
        if (bm) boot = JSON.parse(bm[1]);
      }
      if (!boot || !boot.url) Host.raise("PARSE_ERROR", "未解析到播放器引导配置");

      const parseApiUrl = new URL("/api/parse", iframeUrl).href;
      const payload = {
        url: boot.url,
        t: boot.t,
        key: boot.key,
        client_fallback: false,
      };
      if (boot.act === 99) payload.act = 99;

      const parseRes = await Host.http.post(parseApiUrl, undefined, {
        json: payload,
        headers: {
          "User-Agent": UA,
          Referer: iframeUrl,
          Origin: new URL(iframeUrl).origin,
          "Content-Type": "application/json",
        },
        insecureTls: true,
        timeout: 10,
      });
      if (!parseRes || !parseRes.ok) {
        Host.raise("NETWORK_ERROR", "解析接口失败: HTTP " + (parseRes ? parseRes.status : 0));
      }
      const m = parseRes.json() || {};
      if (Number(m.code) !== 200 || !m.url) {
        Host.raise("PARSE_ERROR", "解析接口未返回播放地址 (code=" + m.code + ")");
      }

      const streamUrl = Host.text.resolveUrl(iframeUrl, String(m.url));
      const headers = { "User-Agent": UA };
      if (m.referer && m.referer !== "never") {
        headers.Referer = String(m.referer);
      }

      return {
        streams: [{ label: "默认线路", url: streamUrl, headers }],
      };
    },
  };
})();
