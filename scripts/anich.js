/// <reference path="../sdk/kinovox-sdk.d.ts" />

(function () {
  "use strict";

  const MIRRORS = [
    "https://anich.sends.eu.org",
    "https://eo.api.anich.sends.eu.org.cdn.cloudflare.net",
  ];
  const APP_UA = "app.anich Android 1.5.23";
  const CATEGORIES = [
    { id: "recommend", name: "推荐" },
    { id: "latest", name: "最近更新" },
    { id: "catalog", name: "最新收录" },
  ];

  function readVarint(bytes, pos) {
    let val = 0n;
    let shift = 0n;
    while (pos < bytes.length) {
      const b = BigInt(bytes[pos++]);
      val |= (b & 0x7fn) << shift;
      if ((b & 0x80n) === 0n) return { val: Number(val), pos };
      shift += 7n;
      if (shift > 63n) break;
    }
    return { val: Number(val), pos };
  }

  function decodeFields(bytes) {
    const out = Object.create(null);
    let pos = 0;
    while (pos < bytes.length) {
      const tagRes = readVarint(bytes, pos);
      pos = tagRes.pos;
      const fieldNo = tagRes.val >>> 3;
      const wireType = tagRes.val & 7;
      if (!fieldNo) break;

      let value;
      if (wireType === 0) {
        const v = readVarint(bytes, pos);
        pos = v.pos;
        value = v.val;
      } else if (wireType === 1) {
        pos += 8;
        continue;
      } else if (wireType === 2) {
        const lenRes = readVarint(bytes, pos);
        pos = lenRes.pos;
        const end = Math.min(bytes.length, pos + Math.max(0, lenRes.val));
        value = bytes.subarray(pos, end);
        pos = end;
      } else if (wireType === 5) {
        pos += 4;
        continue;
      } else {
        break;
      }

      if (!out[fieldNo]) out[fieldNo] = [];
      out[fieldNo].push(value);
    }
    return out;
  }

  function pbStr(fields, no) {
    const arr = fields[no];
    if (!arr || !arr.length) return "";
    const v = arr[0];
    return v instanceof Uint8Array ? Host.codec.decodeText(Array.from(v), "utf-8") : String(v);
  }

  function pbInt(fields, no) {
    const arr = fields[no];
    if (!arr || !arr.length) return 0;
    const v = arr[0];
    return typeof v === "number" ? v : 0;
  }

  async function requestAnich(path, responseType, timeoutSec) {
    let lastErr = "AniCh 请求失败";
    for (let i = 0; i < MIRRORS.length; i++) {
      const base = MIRRORS[i];
      try {
        const res = await Host.http.get(base + path, {
          headers: { "User-Agent": APP_UA },
          headersPreset: "raw",
          responseType: responseType || "text",
          insecureTls: true,
          timeout: timeoutSec || 12,
        });
        if (res && res.ok) return res;
        lastErr = "HTTP " + (res ? res.status : 0) + " for " + base + path;
      } catch (e) {
        lastErr = String(e && e.message ? e.message : e);
      }
    }
    Host.raise("NETWORK_ERROR", lastErr);
  }

  async function getCategoryPool(catId, timeoutSec) {
    const cacheKey = "anich:cat:" + catId;
    const cached = Host.cache.get(cacheKey);
    if (Array.isArray(cached)) return cached;

    const out = [];
    const seen = Object.create(null);
    if (catId === "recommend") {
      const res = await requestAnich("/bangumi/recommend?nsfw=false&res=true", "text", timeoutSec);
      const data = res.json();
      const blocks = Array.isArray(data && data.data) ? data.data : Array.isArray(data) ? data : [];
      blocks.forEach((blk) => {
        const list = Array.isArray(blk && blk.list) ? blk.list : Array.isArray(blk) ? blk : [];
        list.forEach((it) => {
          const vodId = it && it.id != null ? String(it.id) : "";
          if (!vodId || seen[vodId]) return;
          seen[vodId] = true;
          out.push({
            vodId,
            title: String(it.title || it.name || "").trim(),
            poster: it.image || it.cover || undefined,
            remark: it.tagline || undefined,
            kind: "anime",
          });
        });
      });
    } else if (catId === "latest") {
      const res = await requestAnich("/bangumi/latest?nsfw=false&res=true", "bytes", timeoutSec);
      const root = decodeFields(new Uint8Array(res.bytes || []));
      (root[1] || []).forEach((chunk) => {
        if (!(chunk instanceof Uint8Array)) return;
        const f = decodeFields(chunk);
        const idNum = pbInt(f, 2);
        const title = (pbStr(f, 7) || pbStr(f, 8)).trim();
        if (!idNum || !title || seen[idNum]) return;
        seen[idNum] = true;
        const epCount = pbInt(f, 3);
        out.push({
          vodId: String(idNum),
          title,
          poster: pbStr(f, 6) || undefined,
          remark: epCount > 0 ? "更新至" + epCount + "话" : undefined,
          kind: "anime",
        });
      });
    } else {
      const res = await requestAnich("/bangumi/list?skip=0&res=true", "bytes", timeoutSec);
      decodeCatalogBytes(new Uint8Array(res.bytes || []), out, seen);
    }

    if (out.length > 0) Host.cache.set(cacheKey, out, 60);
    return out;
  }

  function decodeCatalogBytes(bytes, out, seen) {
    const root = decodeFields(bytes);
    (root[1] || []).forEach((chunk) => {
      if (!(chunk instanceof Uint8Array)) return;
      const f = decodeFields(chunk);
      const idNum = pbInt(f, 1);
      const title = pbStr(f, 2).trim();
      if (!idNum || !title || seen[idNum]) return;
      seen[idNum] = true;
      const epTotal = pbInt(f, 4);
      const remark = pbStr(f, 8) || pbStr(f, 5) || (epTotal > 0 ? "全" + epTotal + "话" : "");
      out.push({
        vodId: String(idNum),
        title,
        poster: pbStr(f, 7) || undefined,
        remark: remark || undefined,
        kind: "anime",
      });
    });
  }

  function decodePlayRecords(byteArr) {
    const bytes = new Uint8Array(Array.isArray(byteArr) ? byteArr : []);
    const root = decodeFields(bytes);
    const records = [];
    (root[1] || []).forEach((chunk) => {
      if (!(chunk instanceof Uint8Array)) return;
      const f = decodeFields(chunk);
      const obf = pbStr(f, 1);
      const caption = pbStr(f, 4).trim();
      const slug = pbStr(f, 5).trim() || "default";
      if (!obf || obf.length < 5) return;
      const b64 = obf.slice(0, 3) + obf.slice(4);
      try {
        const url = String(Host.crypto.base64UrlDecode(b64, "utf8") || "").trim();
        if (/^https?:\/\//i.test(url)) {
          records.push({ url, caption: caption || slug, slug });
        }
      } catch (_) {}
    });
    return records;
  }

  globalThis.KinovoxVod = {
    async home() {
      const list = await getCategoryPool("recommend", 12);
      const featured = list.length > 0 ? list.slice(0, 30) : (await getCategoryPool("latest", 12)).slice(0, 30);
      return { categories: CATEGORIES, featured };
    },

    async category({ categoryId, page }) {
      const pg = Math.max(1, Number(page || 1));
      const pool = await getCategoryPool(String(categoryId || "recommend"), 12);
      const limit = 30;
      const start = (pg - 1) * limit;
      const items = pool.slice(start, start + limit);
      return { items, page: pg, hasMore: start + limit < pool.length };
    },

    async search({ keyword, page }) {
      const pg = Math.max(1, Number(page || 1));
      const kw = String(keyword || "").trim();
      if (!kw || pg > 1) return { items: [], page: pg, hasMore: false };
      const res = await requestAnich(
        `/bangumi/search?keyword=${encodeURIComponent(kw)}&skip=0&nsfw=false&res=true`,
        "bytes",
        5,
      );
      const out = [];
      decodeCatalogBytes(new Uint8Array(res.bytes || []), out, Object.create(null));
      return { items: out.slice(0, 40), page: 1, hasMore: false };
    },

    async detail({ vodId }) {
      const id = String(vodId || "").trim();
      const [detailRes, epRes] = await Promise.all([
        requestAnich(`/bangumi/detail/${encodeURIComponent(id)}`, "text", 12),
        requestAnich(`/bangumi/episodes/${encodeURIComponent(id)}`, "bytes", 12),
      ]);
      const meta = (detailRes.json() && detailRes.json().data) || detailRes.json() || {};
      const epRoot = decodeFields(new Uint8Array(epRes.bytes || []));
      const eps = [];
      const epSeen = Object.create(null);
      (epRoot[1] || []).forEach((chunk) => {
        if (!(chunk instanceof Uint8Array)) return;
        const f = decodeFields(chunk);
        const eid = pbInt(f, 1);
        const sort = pbInt(f, 2);
        if (!eid || !sort || epSeen[sort]) return;
        epSeen[sort] = true;
        const subTitle = pbStr(f, 8).replace(/[$#]/g, "").trim();
        eps.push({
          sort,
          name: subTitle ? `第${sort}集 ${subTitle}` : `第${sort}集`,
        });
      });
      eps.sort((a, b) => a.sort - b.sort);

      let slugs = [];
      if (eps.length > 0) {
        try {
          const vodRes = await requestAnich(`/vod/${encodeURIComponent(id)}/${eps[0].sort}`, "text", 12);
          const recs = decodePlayRecords(vodRes.json());
          const sSeen = Object.create(null);
          recs.forEach((r) => {
            if (!sSeen[r.slug]) {
              sSeen[r.slug] = true;
              slugs.push(r.slug);
            }
          });
        } catch (_) {}
      }
      if (slugs.length === 0) slugs = ["default"];

      const sources = slugs.map((slug, sIdx) => ({
        sourceId: slug || "line_" + (sIdx + 1),
        name: slug === "default" ? "默认线路" : slug,
        episodes: eps.map((ep, idx) => ({
          episodeId: `${slug}_${ep.sort}`,
          name: ep.name,
          index: idx,
          episodeNumber: ep.sort,
          playData: JSON.stringify({ id, sort: ep.sort, slug }),
        })),
      }));

      let year;
      if (meta.airdate) {
        const y = new Date(meta.airdate).getUTCFullYear();
        if (y > 1970 && y < 2100) year = y;
      }

      return {
        vodId: id,
        title: String(meta.title || meta.name || "AniCh 番剧").trim(),
        poster: meta.image || meta.cover || undefined,
        synopsis: meta.overview || undefined,
        year,
        region: Array.isArray(meta.region) ? meta.region.join(" / ") : undefined,
        genres: Array.isArray(meta.genres) ? meta.genres : [],
        remark: meta.episodes_total ? "全" + meta.episodes_total + "话" : undefined,
        kind: "anime",
        sources,
      };
    },

    async play({ playData }) {
      const p = JSON.parse(String(playData || "{}"));
      const res = await requestAnich(
        `/vod/${encodeURIComponent(p.id)}/${encodeURIComponent(p.sort)}`,
        "text",
        12,
      );
      const recs = decodePlayRecords(res.json());
      const matched = recs.filter((r) => !p.slug || p.slug === "default" || r.slug === p.slug);
      const list = matched.length > 0 ? matched : recs;
      const seen = Object.create(null);
      const streams = [];
      list.forEach((r) => {
        if (seen[r.url]) return;
        seen[r.url] = true;
        streams.push({
          label: r.caption || "线路" + (streams.length + 1),
          url: r.url,
          headers: { "User-Agent": APP_UA },
        });
      });
      if (streams.length === 0) Host.raise("PARSE_ERROR", "AniCh 未返回可用播放地址");
      return { streams };
    },
  };
})();
