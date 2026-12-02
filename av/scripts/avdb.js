// Ported from fangkuia/XPTV js/avdb.js -> Kinovox script_js
// Verified: https://avdbapi.com/api.php/provide/vod?ac=detail&pg=1 returns list[].episodes.server_data
(function () {
  const SITE = "https://avdbapi.com/api.php/provide/vod";
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

  function getJson(url) {
    const res = Host.http.get(url, { headers: { "User-Agent": UA }, timeoutMs: 15000 });
    if (!res || res.status >= 400) Host.raise("http " + (res && res.status));
    return JSON.parse(res.body || "{}");
  }
  function playUrl(e) {
    const ep = e && e.episodes;
    const data = ep && ep.server_data;
    if (!data) return "";
    const keys = Object.keys(data);
    for (let i = 0; i < keys.length; i++) {
      const link = data[keys[i]] && data[keys[i]].link_embed;
      if (link) return link;
    }
    return "";
  }
  function card(e) {
    const url = playUrl(e);
    if (!e || !e.id || !url) return null;
    return {
      vod_id: String(e.id),
      vod_name: e.name || e.origin_name || String(e.id),
      vod_pic: e.poster_url || e.thumb_url || "",
      vod_remarks: e.type_name || e.tag || "",
    };
  }
  function home() {
    const data = getJson(SITE + "?ac=detail&pg=1");
    const list = (data.list || []).map(card).filter(Boolean);
    return { class: [{ type_id: "1", type_name: "AV" }], list: list };
  }
  function category(tid, pg) {
    const page = Number(pg || 1);
    const data = getJson(SITE + "?ac=detail&pg=" + page);
    const list = (data.list || []).map(card).filter(Boolean);
    return { page: page, pagecount: Number(data.pagecount || page), limit: list.length, total: Number(data.total || 0), list: list };
  }
  function search(wd, quick, pg) {
    const page = Number(pg || 1);
    const data = getJson(SITE + "?ac=detail&wd=" + encodeURIComponent(wd || "") + "&pg=" + page);
    const list = (data.list || []).map(card).filter(Boolean);
    return { page: page, pagecount: Number(data.pagecount || page), list: list };
  }
  function detail(ids) {
    const id = String(Array.isArray(ids) ? ids[0] : ids);
    const data = getJson(SITE + "?ac=detail&ids=" + encodeURIComponent(id));
    const e = (data.list || [])[0] || {};
    const url = playUrl(e);
    return {
      list: [{
        vod_id: id,
        vod_name: e.name || id,
        vod_pic: e.poster_url || "",
        vod_play_from: "AVDB",
        vod_play_url: "播放$" + url,
      }],
    };
  }
  function play(flag, id) {
    return { parse: 1, url: id, header: { "User-Agent": UA, Referer: "https://avdbapi.com/" } };
  }
  globalThis.KinovoxVod = { home: home, category: category, detail: detail, search: search, play: play };
})();
