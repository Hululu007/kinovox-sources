/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  "use strict";

  const BASE = "https://www.akianime.com";
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

  const CLASSES = ["校园", "恋爱", "异世界", "战斗", "日常", "治愈", "奇幻", "后宫", "冒险", "魔法", "原创"];

  function buildCategories() {
    const curYear = new Date().getFullYear();
    const years = [{ value: "", label: "全部" }];
    for (let y = curYear; y >= curYear - 9; y--) {
      years.push({ value: String(y), label: String(y) });
    }
    return [
      {
        id: "anime",
        name: "动漫",
        filters: [
          {
            key: "class",
            name: "类型",
            defaultValue: "",
            options: [{ value: "", label: "全部" }].concat(CLASSES.map((c) => ({ value: c, label: c }))),
          },
          { key: "year", name: "年份", defaultValue: "", options: years },
          {
            key: "by",
            name: "排序",
            defaultValue: "time",
            options: [
              { value: "time", label: "最新" },
              { value: "hits", label: "最热" },
              { value: "score", label: "评分" },
            ],
          },
        ],
      },
    ];
  }

  async function warmupCookies(force) {
    if (!force && Host.cache.get("akianime:warmed")) return;
    await Host.http.get(BASE + "/", {
      cookieJar: true,
      channel: "native",
      headers: { "User-Agent": UA, Referer: BASE + "/" },
      insecureTls: true,
      timeout: 10,
    });
    Host.cache.set("akianime:warmed", true, 600);
  }

  async function postVodApi(formObj, timeoutSec) {
    await warmupCookies(false);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await Host.http.post(BASE + "/index.php/ds_api/vod", undefined, {
          cookieJar: true,
          channel: "native",
          form: formObj,
          headers: {
            "User-Agent": UA,
            Referer: BASE + "/",
            "X-Requested-With": "XMLHttpRequest",
          },
          insecureTls: true,
          timeout: timeoutSec || 12,
        });
        if (res && res.ok) {
          const json = res.json();
          if (json && Number(json.code) === 1) return json;
        }
      } catch (_) {}
      Host.cache.del("akianime:warmed");
      await warmupCookies(true);
    }
    Host.raise("NETWORK_ERROR", "AkiAnime 接口请求失败");
  }

  function extractSlug(href) {
    const m = /\/bgmdetail\/([^/.]+)\.html/i.exec(String(href || ""));
    return m ? m[1] : "";
  }

  function mapApiItems(list) {
    return (Array.isArray(list) ? list : [])
      .map((it) => {
        const slug = extractSlug(it.url) || (it.vod_id != null ? String(it.vod_id) : "");
        const pic = String(it.vod_pic || "").trim();
        return {
          vodId: slug,
          title: Host.text.htmlUnescape(String(it.vod_name || "")).trim(),
          poster: pic ? Host.text.resolveUrl(BASE + "/", pic) : undefined,
          remark: it.vod_remarks ? Host.text.htmlUnescape(String(it.vod_remarks)).trim() : undefined,
          kind: "anime",
        };
      })
      .filter((it) => Boolean(it.vodId && it.title));
  }

  function parseSearchHtml(html) {
    const items = [];
    const seen = Object.create(null);
    Host.html
      .selectAll(html, ".search-list, .slide-info, .module-search-item, .public-list-box")
      .forEach((box) => {
        const bh = box.html || "";
        const a = Host.html.selectAll(bh, "a[href^='/bgmdetail/']")[0];
        if (!a || !a.attrs) return;
        const slug = extractSlug(a.attrs.href);
        if (!slug || seen[slug]) return;
        seen[slug] = true;
        const title = Host.text
          .htmlUnescape(Host.html.text(bh, "a[href^='/bgmdetail/'] h3") || a.attrs.title || a.text || "")
          .trim();
        if (!title) return;
        const rawPic = Host.html.attr(bh, "img", "data-src") || Host.html.attr(bh, "img", "src") || "";
        const remark = Host.html.text(bh, ".slide-info-remarks").trim() || undefined;
        items.push({
          vodId: slug,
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
      const data = await postVodApi({
        mid: "1",
        tid: "20",
        class: "",
        area: "",
        year: "",
        by: "time",
        page: "1",
      });
      return {
        categories: buildCategories(),
        featured: mapApiItems(data.list).slice(0, 30),
      };
    },

    async category({ page, filters }) {
      const pg = Math.max(1, Number(page || 1));
      const f = filters || {};
      const data = await postVodApi({
        mid: "1",
        tid: "20",
        class: f.class || "",
        area: "",
        year: f.year || "",
        by: f.by || "time",
        page: String(pg),
      });
      const items = mapApiItems(data.list);
      const totalPages = Number(data.pagecount || pg);
      return { items, page: pg, totalPages, hasMore: pg < totalPages };
    },

    async search({ keyword, page }) {
      const pg = Math.max(1, Number(page || 1));
      const kw = String(keyword || "").trim();
      if (!kw || pg > 1) return { items: [], page: pg, hasMore: false };
      await warmupCookies(false);
      const res = await Host.http.get(`${BASE}/bgmsearch/${encodeURIComponent(kw)}-------------.html`, {
        cookieJar: true,
        headers: { "User-Agent": UA, Referer: BASE + "/" },
        insecureTls: true,
        timeout: 5,
      });
      if (!res || !res.ok) Host.raise("NETWORK_ERROR", "AkiAnime 搜索失败: HTTP " + (res ? res.status : 0));
      return { items: parseSearchHtml(res.bodyText || res.body || ""), page: 1, hasMore: false };
    },

    async detail({ vodId }) {
      const id = String(vodId || "").trim();
      await warmupCookies(false);
      const res = await Host.http.get(`${BASE}/bgmdetail/${encodeURIComponent(id)}.html`, {
        cookieJar: true,
        headers: { "User-Agent": UA, Referer: BASE + "/" },
        insecureTls: true,
        timeout: 12,
      });
      if (!res || !res.ok) Host.raise("NETWORK_ERROR", "AkiAnime 详情失败: HTTP " + (res ? res.status : 0));
      const html = res.bodyText || res.body || "";

      const title = Host.text.htmlUnescape(Host.html.text(html, ".detail-info h3") || "AkiAnime").trim();
      const rawPic =
        Host.html.attr(html, "img[data-src^='/upload/']", "data-src") ||
        Host.html.attr(html, "meta[property='og:image']", "content") ||
        "";
      const synopsis = (Host.html.text(html, ".juqing") || Host.html.text(html, ".check") || "").trim() || undefined;
      const remark = Host.html.text(html, ".slide-info-remarks").trim() || undefined;

      const sourceNames = [];
      Host.html.selectAll(html, ".swiper-slide").forEach((s) => {
        const sh = s.html || "";
        if (Host.html.selectAll(sh, ".badge").length === 0) return;
        const cleaned = Host.text
          .htmlUnescape(
            Host.text.stripHtml(sh.replace(/<(span|i)\b[\s\S]*?<\/\1>/gi, " ")),
          )
          .replace(/[$#]/g, "")
          .replace(/(不要相信|请不要|广告|提示).*$/, "")
          .trim();
        if (cleaned) sourceNames.push(cleaned);
      });

      const grouped = Object.create(null);
      const epSeen = Object.create(null);
      const epRe = new RegExp(`^/bgmplay/${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-(\\d+)-(\\d+)\\.html$`, "i");
      Host.html.selectAll(html, "a[href^='/bgmplay/']").forEach((a) => {
        const href = String((a.attrs && a.attrs.href) || "").trim();
        if (!href || epSeen[href]) return;
        const m = epRe.exec(href);
        if (!m) return;
        epSeen[href] = true;
        const srcIdx = Number(m[1]);
        const epNum = Number(m[2]);
        if (!grouped[srcIdx]) grouped[srcIdx] = [];
        grouped[srcIdx].push({
          epNum,
          name: Host.text.htmlUnescape(a.text || `第${epNum}集`).trim() || `第${epNum}集`,
          href,
        });
      });

      const sourceWeight = (label) => {
        const lower = String(label || "").toLowerCase();
        if (lower.includes("中画2") || lower.includes("超高画") || lower.includes("bf") || lower.includes("暴风")) return 90;
        if (lower.includes("中画") || lower.includes("lz") || lower.includes("量子")) return 1;
        if (lower.includes("ff") || lower.includes("非凡")) return 2;
        if (lower.includes("kk") || lower.includes("kuaikan") || lower.includes("快看")) return 3;
        return 20;
      };

      const sources = Object.keys(grouped)
        .sort((a, b) => Number(a) - Number(b))
        .map((srcKey, i) => ({
          sourceId: "aki_" + srcKey,
          name: sourceNames[i] || `线路${Number(srcKey)}`,
          episodes: grouped[srcKey].map((ep, idx) => ({
            episodeId: `${srcKey}_${ep.epNum}`,
            name: ep.name,
            index: idx,
            episodeNumber: ep.epNum,
            playData: ep.href,
          })),
        }))
        .sort((a, b) => sourceWeight(a.name) - sourceWeight(b.name));

      return {
        vodId: id,
        title,
        poster: rawPic ? Host.text.resolveUrl(BASE + "/", rawPic) : undefined,
        synopsis,
        remark,
        kind: "anime",
        sources,
      };
    },

    async play({ playData }) {
      await warmupCookies(false);
      const playPath = String(playData || "").trim();
      const pageUrl = Host.text.resolveUrl(BASE + "/", playPath);
      const res = await Host.http.get(pageUrl, {
        cookieJar: true,
        headers: { "User-Agent": UA, Referer: BASE + "/" },
        insecureTls: true,
        timeout: 12,
      });
      if (!res || !res.ok) Host.raise("NETWORK_ERROR", "AkiAnime 播放页失败: HTTP " + (res ? res.status : 0));
      const html = res.bodyText || res.body || "";

      const paStr = Host.text.extractJson(html, "var player_aaaa=");
      if (!paStr) Host.raise("PARSE_ERROR", "未找到 player_aaaa 数据");
      const pa = JSON.parse(paStr);
      let rawUrl = String(pa.url || "");
      if (Number(pa.encrypt) === 1) {
        rawUrl = decodeURIComponent(rawUrl);
      } else if (Number(pa.encrypt) === 2) {
        rawUrl = decodeURIComponent(Host.crypto.base64Decode(rawUrl));
      }

      const DIRECT_RE = /^https?:\/\/.+\.(m3u8|mp4|flv|m4s)(?:[?#]|$)/i;
      if (DIRECT_RE.test(rawUrl)) {
        return {
          streams: [{ label: "直连线路", url: rawUrl, headers: { "User-Agent": UA, Referer: BASE + "/" } }],
        };
      }

      let pcStr = Host.cache.get("akianime:pc");
      if (!pcStr) {
        const pcRes = await Host.http.get(BASE + "/static/js/playerconfig.js", {
          cookieJar: true,
          headers: { "User-Agent": UA, Referer: BASE + "/" },
          insecureTls: true,
          timeout: 10,
        });
        pcStr = (pcRes && (pcRes.bodyText || pcRes.body)) || "";
        if (pcStr) Host.cache.set("akianime:pc", pcStr, 600);
      }

      const listMatch = /player_list\s*=\s*(\{[\s\S]*?\})\s*;/.exec(pcStr);
      const playerList = listMatch ? JSON.parse(listMatch[1]) : {};
      const playerCfg = playerList[pa.from];
      if (!playerCfg || !playerCfg.parse) {
        Host.raise("PARSE_ERROR", "未找到播放器解析配置: " + pa.from);
      }

      const parserUrl = Host.text.resolveUrl(BASE + "/", String(playerCfg.parse) + encodeURIComponent(rawUrl));
      const parserRes = await Host.http.get(parserUrl, {
        headers: { "User-Agent": UA, Referer: BASE + "/" },
        insecureTls: true,
        timeout: 10,
      });
      if (!parserRes || !parserRes.ok) Host.raise("NETWORK_ERROR", "解析页面失败: HTTP " + (parserRes ? parserRes.status : 0));
      const parserHtml = parserRes.bodyText || parserRes.body || "";

      const cfgStr = Host.text.extractJson(parserHtml, "var config =") || Host.text.extractJson(parserHtml, "var config=");
      if (!cfgStr) Host.raise("PARSE_ERROR", "未在解析页面找到 config");
      const cfg = JSON.parse(cfgStr);
      if (!cfg || !cfg.url) Host.raise("PARSE_ERROR", "解析 config.url 为空");

      const apiUrl = new URL("api_config.php", parserUrl).href;
      const apiRes = await Host.http.post(apiUrl, undefined, {
        form: {
          url: String(cfg.url),
          time: String(cfg.time || ""),
          key: String(cfg.key || ""),
          title: "",
        },
        headers: {
          "User-Agent": UA,
          Referer: parserUrl,
          "X-Requested-With": "XMLHttpRequest",
        },
        insecureTls: true,
        timeout: 10,
      });
      if (!apiRes || !apiRes.ok) Host.raise("NETWORK_ERROR", "api_config 请求失败: HTTP " + (apiRes ? apiRes.status : 0));
      const info = apiRes.json() || {};
      if (Number(info.code) !== 200 || !info.url) {
        Host.raise("PARSE_ERROR", "解析接口未返回直链 (code=" + info.code + ")");
      }

      return {
        streams: [{ label: "解析线路", url: String(info.url), headers: { "User-Agent": UA } }],
      };
    },
  };
})();
