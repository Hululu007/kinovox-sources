// Ported from youtb (v1.0.3) -> Kinovox script_js (QuickJS Sandbox)
globalThis.KinovoxVod = (function () {
  var _yt_origHost = globalThis.Host;
  async function _yt_hostHttpRequest(input) {
    var inner = (input && input.request && typeof input.request === "object") ? input.request : (input || {});
    var flat = {
      url: String(inner.url || ""),
      method: inner.method || "GET",
      headers: inner.headers || {},
      timeout: Math.max(5, Math.ceil((inner.timeoutMs || (inner.timeout ? inner.timeout * 1000 : 15000)) / 1000)),
      insecureTls: true
    };
    if (inner.bodyBase64 !== undefined) flat.bodyBase64 = inner.bodyBase64;
    else if (inner.body !== undefined) flat.body = inner.body;
    var res = await _yt_origHost.http.request(flat);
    if (res && typeof res === "object") {
      if (res.status === undefined && res.statusCode !== undefined) res.status = res.statusCode;
      if (res.bodyText === undefined && typeof res.body === "string") res.bodyText = res.body;
    }
    return res;
  }
  var _ytRoot = {
    Host: {
      http: { request: _yt_hostHttpRequest },
      crypto: _yt_origHost.crypto,
      raise: _yt_origHost.raise,
      log: _yt_origHost.log
    }
  };

/* YouTube — AngelLive 插件 (tv 站专属)
 * 由 FongMi 蜘蛛 YouTube.py (Roman v1.0.5) 移植: Innertube 多客户端
 * (TVHTML5 浏览/搜索, VISIONOS/IOS/ANDROID_VR/ANDROID/TVHTML5 播放轮询),
 * visitorData + STS 匿名取流; HLS 主清单按高度拆画质, 无主清单时回退
 * 渐进 MP4。原蜘蛛的账号登录 (OAuth 设备码) 不移植, 仅匿名可用内容。
 * 传输走宿主信封 {platformId, authMode, request:{...}} (真机桥接契约),
 * 方法签名为单个 payload 对象, 返回形状按宿主严格解码契约。
 */
(function (root) {
  'use strict';

  var PLUGIN_ID = 'youtb';
  var DISPLAY_NAME = 'YOUTB';
  var LIVE_TYPE = '79';
  var VERSION = '1.0.3';
  var SITE = 'https://www.youtube.com';
  var HL = 'zh-CN';
  var GL = 'US';

  var TV_UA = 'Mozilla/5.0 (ChromiumStylePlatform) Cobalt/25.lts.30.1034943-gold (unlike Gecko), Unknown_TV_Unknown_0/Unknown (Unknown, Unknown)';
  var VIS_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
  var AND_UA = 'com.google.android.youtube/20.10.38 (Linux; U; Android 14; Pixel 8) gzip';
  var VR_UA = 'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12; Quest 3) gzip';
  var IOS_UA = 'com.google.ios.youtube/21.26.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)';
  var WEB_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

  var CATS = [
    { id: 'home', name: '首页推荐', mode: 'browse', browseId: 'FEwhat_to_watch', fallback: 'FEtopics_music' },
    { id: 'music', name: '音乐', mode: 'browse', browseId: 'FEtopics_music' },
    { id: 'gaming', name: '游戏', mode: 'browse', browseId: 'FEtopics_gaming' },
    { id: 'news', name: '新闻', mode: 'browse', browseId: 'FEtopics_news' },
    { id: 'hktw', name: '港台新闻', mode: 'search', kw: '香港新闻直播' },
    { id: 'sports', name: '体育', mode: 'browse', browseId: 'FEtopics_sports' },
    { id: 'live', name: '直播', mode: 'browse', browseId: 'FEtopics_live' },
    { id: 'movies', name: '电影', mode: 'search', kw: '电影', genres: ['全部', '动作', '喜剧', '爱情', '悬疑', '科幻', '战争', '剧情'] },
    { id: 'drama', name: '电视剧', mode: 'search', kw: '电视剧', genres: ['全部', '古装', '都市', '悬疑', '爱情', '家庭'] },
    { id: 'shortdrama', name: '短剧', mode: 'search', kw: '短剧', genres: ['全部', '霸总', '逆袭', '甜宠', '古装'] }
  ];
  var PLAYER_KINDS = ['VISIONOS', 'IOS', 'ANDROID_VR', 'ANDROID', 'TVHTML5'];
  var PROGRESSIVE_HEIGHTS = { '18': 360, '22': 720, '37': 1080, '38': 3072, '59': 480, '78': 480 };

  function err(code, msg) { var e = new Error(msg); e.code = code; return e; }
  function S(v) { return v == null ? '' : String(v); }
  function nowMs() { return Date.now(); }

  // ---------------- tv 站在架校验 (下架即失效, 规范 v1.0.2 §14) ----------------
  
  var _tvState = { at: 0, dead: false };
  function tvDeadError() {
    var e = new Error('插件失效 来自官方TG群: @tgzby');
    e.code = 'UNAVAILABLE';
    return e;
  }
  async function assertTvAlive() { return; }

  // ---------------- 宿主 HTTP (信封 + bodyText) ----------------
  function b64Decode(text) {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    var s = String(text || '').replace(/[^A-Za-z0-9+/=]/g, ''), out = [];
    var i = 0, e1, e2, e3, e4;
    while (i < s.length) {
      e1 = chars.indexOf(s.charAt(i++)); e2 = chars.indexOf(s.charAt(i++));
      e3 = chars.indexOf(s.charAt(i++)); e4 = chars.indexOf(s.charAt(i++));
      out.push((e1 << 2) | (e2 >> 4));
      if (e3 >= 0 && s.charAt(i - 2) !== '=') out.push(((e2 & 15) << 4) | (e3 >> 2));
      if (e4 >= 0 && s.charAt(i - 1) !== '=') out.push(((e3 & 3) << 6) | e4);
    }
    return out;
  }
  function utf8String(bytes) {
    var out = '', i = 0, c;
    while (i < bytes.length) {
      c = bytes[i++];
      if (c < 0x80) out += String.fromCharCode(c);
      else if (c < 0xE0) out += String.fromCharCode(((c & 0x1F) << 6) | (bytes[i++] & 0x3F));
      else if (c < 0xF0) out += String.fromCharCode(((c & 0x0F) << 12) | ((bytes[i++] & 0x3F) << 6) | (bytes[i++] & 0x3F));
      else {
        var cp = ((c & 0x07) << 18) | ((bytes[i++] & 0x3F) << 12) | ((bytes[i++] & 0x3F) << 6) | (bytes[i++] & 0x3F);
        cp -= 0x10000;
        out += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 0x3FF));
      }
    }
    return out;
  }

  async function httpRaw(method, url, headers, bodyText, timeoutSec) {
    if (!root.Host || !root.Host.http || typeof root.Host.http.request !== 'function') throw err('HOST_UNAVAILABLE', 'Host.http.request unavailable');
    var tsec = timeoutSec || 20;
    var req = { url: url, method: method, headers: headers || {}, timeout: tsec, timeoutMs: tsec * 1000 };
    if (method !== 'GET' && bodyText != null) req.body = String(bodyText);
    var result = await root.Host.http.request({ platformId: PLUGIN_ID, authMode: 'none', request: req });
    var status = result && (result.status != null ? result.status : result.statusCode);
    var text = '';
    if (result && typeof result.bodyText === 'string') text = result.bodyText;
    else if (result && typeof result.bodyBase64 === 'string' && result.bodyBase64) {
      try { text = utf8String(b64Decode(result.bodyBase64)); } catch (e) { text = ''; }
    }
    return { status: status == null ? 0 : Number(status), text: text };
  }

  // ---------------- visitorData / STS ----------------
  var _visitor = { value: '', at: 0 };
  async function getVisitor(force) {
    if (!force && _visitor.value && nowMs() - _visitor.at < 21600000) return _visitor.value;
    try {
      var r = await httpRaw('GET', SITE + '/', { 'User-Agent': WEB_UA, 'Accept-Language': 'zh-CN,zh;q=0.9' }, null, 12);
      var m = /"visitorData":"([^"]+)"/.exec(r.text || '');
      if (m) { _visitor.value = m[1]; _visitor.at = nowMs(); }
    } catch (e) { /* 保持旧值 */ }
    return _visitor.value;
  }

  var _sts = { value: 0, at: 0 };
  async function getSts() {
    if (_sts.value && nowMs() - _sts.at < 43200000) return _sts.value;
    var sts = 20786;
    try {
      var r1 = await httpRaw('GET', SITE + '/iframe_api', { 'User-Agent': WEB_UA }, null, 10);
      var m = /s\/player\/([A-Za-z0-9_-]+)/.exec(r1.text || '');
      if (m) {
        var r2 = await httpRaw('GET', SITE + '/s/player/' + m[1] + '/player_es6.vflset/en_US/base.js', { 'User-Agent': WEB_UA }, null, 15);
        var m2 = /signatureTimestamp:(\d+)/.exec(r2.text || '');
        if (m2) sts = parseInt(m2[1], 10) || sts;
      }
    } catch (e) { /* 用兜底值 */ }
    _sts.value = sts; _sts.at = nowMs();
    return sts;
  }

  // ---------------- Innertube 客户端 ----------------
  function clientUa(kind) {
    if (kind === 'VISIONOS') return VIS_UA;
    if (kind === 'ANDROID') return AND_UA;
    if (kind === 'ANDROID_VR') return VR_UA;
    if (kind === 'IOS') return IOS_UA;
    if (kind === 'WEB' || kind === 'WEBWATCH') return WEB_UA;
    return TV_UA;
  }
  function clientNv(kind) {
    var table = {
      TVHTML5: ['TVHTML5', '7.20260901.15.00'],
      VISIONOS: ['VISIONOS', '1.02'],
      ANDROID: ['ANDROID', '20.10.38'],
      ANDROID_VR: ['28', '1.60.19'],
      IOS: ['IOS', '21.26.4'],
      WEB: ['WEB', '2.20251201.00.00']
    };
    return table[kind] || table.TVHTML5;
  }
  function clientContext(kind, visitor) {
    var client;
    if (kind === 'VISIONOS') {
      client = { hl: HL, gl: GL, clientName: 'VISIONOS', clientVersion: '1.02', deviceMake: 'Apple', deviceModel: 'RealityDevice17,1', osName: 'visionOS', osVersion: '26.5.23O471' };
    } else if (kind === 'ANDROID') {
      client = { hl: HL, gl: GL, clientName: 'ANDROID', clientVersion: '20.10.38', deviceMake: 'Google', deviceModel: 'Pixel 8', osName: 'Android', osVersion: '14', androidSdkVersion: 34 };
    } else if (kind === 'ANDROID_VR') {
      client = { hl: HL, gl: GL, clientName: 'ANDROID_VR', clientVersion: '1.60.19', deviceMake: 'Oculus', deviceModel: 'Quest 3', osName: 'Android', osVersion: '12', androidSdkVersion: 32 };
    } else if (kind === 'IOS') {
      client = { hl: HL, gl: GL, clientName: 'IOS', clientVersion: '21.26.4', deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.3.2.22D82' };
    } else if (kind === 'WEB') {
      client = { hl: HL, gl: GL, clientName: 'WEB', clientVersion: '2.20251201.00.00', platform: 'DESKTOP', clientFormFactor: 'UNKNOWN_FORM_FACTOR', browserName: 'Chrome', browserVersion: '131.0.0.0', utcOffsetMinutes: 480, timeZone: 'Asia/Shanghai', originalUrl: SITE + '/' };
    } else {
      client = { hl: HL, gl: GL, clientName: 'TVHTML5', clientVersion: '7.20260901.15.00', tvAppInfo: { appQuality: 'TV_APP_QUALITY_FULL_ANIMATION', zylonLeftNav: true }, webpSupport: false, animatedWebpSupport: true };
    }
    if (visitor) client.visitorData = visitor;
    var context = { client: client };
    if (kind === 'WEB') {
      context.request = { useSsl: true, internalExperimentFlags: [], consistencyTokenJars: [] };
      context.user = { lockedSafetyMode: false };
    }
    return context;
  }

  async function innertube(endpoint, body, kind) {
    var visitor = await getVisitor(false);
    var retried = false;
    while (true) {
      var payload = {};
      for (var k in body) if (Object.prototype.hasOwnProperty.call(body, k)) payload[k] = body[k];
      payload.context = clientContext(kind, visitor);
      var nv = clientNv(kind);
      var headers = {
        'Content-Type': 'application/json',
        'User-Agent': clientUa(kind),
        'X-YouTube-Client-Name': nv[0],
        'X-YouTube-Client-Version': nv[1],
        'Origin': SITE,
        'Referer': SITE + '/'
      };
      if (visitor) headers['X-Goog-Visitor-Id'] = visitor;
      var r = await httpRaw('POST', SITE + '/youtubei/v1/' + endpoint + '?prettyPrint=false', headers, JSON.stringify(payload), 20);
      if ((r.status === 400 || r.status === 403) && !retried) {
        retried = true;
        var fresh = await getVisitor(true);
        if (fresh && fresh !== visitor) { visitor = fresh; continue; }
      }
      if (r.status < 200 || r.status >= 300) {
        var he = err('UPSTREAM', 'YouTube 接口 HTTP ' + r.status);
        he.httpStatus = r.status;
        throw he;
      }
      var data = null;
      try { data = JSON.parse(r.text || ''); } catch (e) { data = null; }
      if (!data || typeof data !== 'object') throw err('UPSTREAM', 'YouTube 接口响应解析失败');
      if (data.error && data.error.message) throw err('UPSTREAM', 'YouTube 接口错误：' + S(data.error.message));
      return data;
    }
  }

  // ---------------- Innertube 结果解析 ----------------
  function textOf(node) {
    if (node == null) return '';
    if (typeof node === 'string') return node;
    if (typeof node !== 'object') return '';
    if (typeof node.simpleText === 'string') return node.simpleText;
    if (typeof node.content === 'string') return node.content;
    if (Array.isArray(node.runs)) {
      return node.runs.map(function (r) { return S(r && r.text); }).join('');
    }
    if (node.accessibility && node.accessibility.accessibilityData && node.accessibility.accessibilityData.label) {
      return S(node.accessibility.accessibilityData.label);
    }
    return '';
  }
  function widestThumb(thumbs) {
    var best = '', bw = -1;
    var list = Array.isArray(thumbs) ? thumbs : [];
    for (var i = 0; i < list.length; i++) {
      var t = list[i] || {};
      var w = Number(t.width) || 0;
      if (t.url && w >= bw) { bw = w; best = S(t.url); }
    }
    return best;
  }
  function isLiveBadge(node) {
    var badges = (node && node.badges) || [];
    for (var i = 0; i < badges.length; i++) {
      var b = badges[i] && badges[i].metadataBadgeRenderer;
      if (b && /LIVE|直播/i.test(S(b.label) + ' ' + S(b.style))) return true;
    }
    return false;
  }

  function itemFromLockup(lk) {
    // 结构按原蜘蛛 _lockup_item: metadata 在 lk.metadata.lockupMetadataViewModel 下,
    // 时长/直播标记在 contentImage.thumbnailViewModel.overlays 的 badges 里。
    if (!lk || !lk.contentId) return null;
    var type = S(lk.contentType);
    if (type === 'LOCKUP_CONTENT_TYPE_SHOW') return null;
    var cid = S(lk.contentId);
    var ci = lk.contentImage || {};
    var thumbView = ci.thumbnailViewModel || {};
    var img = widestThumb(((thumbView.image || {}).sources) || []);
    if (!img && ci.thumbnail && ci.thumbnail.thumbnails) img = widestThumb(ci.thumbnail.thumbnails);
    var dur = '', live = false;
    var ovs = thumbView.overlays || [];
    for (var oi = 0; oi < ovs.length; oi++) {
      var badges = ((ovs[oi] || {}).thumbnailBottomOverlayViewModel || {}).badges || [];
      for (var bi = 0; bi < badges.length; bi++) {
        var badge = (badges[bi] || {}).thumbnailBadgeViewModel || {};
        if (!badge) continue;
        if (S(badge.badgeStyle) === 'THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE') live = true;
        if (badge.text) dur = S(badge.text);
      }
    }
    var lmeta = (lk.metadata || {}).lockupMetadataViewModel || {};
    var title = textOf(lmeta.title) || cid;
    var rows = [];
    var mrows = ((lmeta.metadata || {}).contentMetadataViewModel || {}).metadataRows || [];
    for (var i = 0; i < mrows.length; i++) {
      var parts = (mrows[i] && mrows[i].metadataParts) || [];
      var texts = [];
      for (var j = 0; j < parts.length; j++) texts.push(textOf(parts[j] && parts[j].text));
      var rowText = texts.filter(Boolean).join(' ');
      if (rowText) rows.push(rowText);
    }
    if (dur && !live) rows.push(dur);
    if (/watching|正在观看/.test(rows.join(' '))) live = true;
    if (type === 'LOCKUP_CONTENT_TYPE_PLAYLIST') return { kind: 'playlist', id: cid, title: title, cover: img, rows: rows };
    if (type === 'LOCKUP_CONTENT_TYPE_CHANNEL') {
      if (cid.indexOf('UC') !== 0) return null;
      return { kind: 'channel', id: cid, title: title, cover: img, rows: rows };
    }
    if (!/^[A-Za-z0-9_-]{11}$/.test(cid)) return null;
    if (type === 'LOCKUP_CONTENT_TYPE_SHORT') rows.push('Shorts');
    return { kind: 'video', id: cid, title: title, cover: img, rows: rows, live: live };
  }

  function itemFromTile(tile) {
    // TVHTML5 browse 主题页返回 tileRenderer (原蜘蛛 _tile_item)。
    if (!tile || typeof tile !== 'object') return null;
    var onTap = tile.onSelectCommand || {};
    var endpoint = onTap.watchEndpoint || onTap.browseEndpoint || {};
    var cid = S(tile.contentId || endpoint.videoId || endpoint.browseId || '');
    var ctype = S(tile.contentType || '');
    var header = tile.header || {};
    var tileHeader = header.tileHeaderRenderer || {};
    var thumbs = tileHeader.thumbnail || [];
    if (thumbs && !Array.isArray(thumbs)) thumbs = thumbs.thumbnails || [];
    var poster = widestThumb(thumbs);
    var dur = '', live = false;
    var ovs = tileHeader.thumbnailOverlays || [];
    for (var i = 0; i < ovs.length; i++) {
      var status = (ovs[i] || {}).thumbnailOverlayTimeStatusRenderer || {};
      if (status) {
        if (S(status.style) === 'LIVE') live = true;
        dur = textOf(status.text) || dur;
      }
    }
    var meta = (tile.metadata || {}).tileMetadataRenderer || {};
    var title = textOf(meta.title) || cid;
    var rows = [];
    var lines = meta.lines || [];
    for (var li = 0; li < lines.length && li < 2; li++) {
      var items = ((lines[li] || {}).lineRenderer || {}).items || [];
      if (items.length) {
        var t = textOf((items[0] || {}).lineItemRenderer && (items[0] || {}).lineItemRenderer.text);
        if (t) rows.push(t);
      }
    }
    if (dur && !live) rows.push(dur);
    if (ctype === 'TILE_CONTENT_TYPE_PLAYLIST' || ctype === 'PLAYLIST') {
      if (cid.indexOf('VL') === 0) cid = cid.slice(2);
      if (!cid) return null;
      return { kind: 'playlist', id: cid, title: title, cover: poster, rows: rows };
    }
    if (ctype === 'TILE_CONTENT_TYPE_CHANNEL' || ctype === 'CHANNEL') {
      if (cid.indexOf('UC') !== 0) return null;
      return { kind: 'channel', id: cid, title: title, cover: poster, rows: rows };
    }
    if (!/^[A-Za-z0-9_-]{11}$/.test(cid)) return null;
    return { kind: 'video', id: cid, title: title, cover: poster, rows: rows, live: live };
  }

  function itemFromVideoRenderer(vr, simple) {
    if (!vr || !vr.videoId) return null;
    var title = textOf(vr.title);
    var cover = widestThumb((vr.thumbnail && vr.thumbnail.thumbnails) || []);
    var rows = [];
    var channel = textOf(vr.shortBylineText) || textOf(vr.bylineText) || textOf(vr.ownerText);
    if (channel) rows.push(channel);
    var dur = textOf(vr.lengthText);
    if (dur) rows.push(dur);
    var views = textOf(vr.viewCountText) || textOf(vr.shortViewCountText);
    if (views) rows.push(views);
    var published = textOf(vr.publishedTimeText);
    if (published) rows.push(published);
    return { kind: 'video', id: S(vr.videoId), title: title, cover: cover, rows: rows, live: isLiveBadge(vr) || /watching|正在观看/i.test(views) };
  }
  function itemFromPlaylistRenderer(pr) {
    if (!pr || !pr.playlistId) return null;
    var cover = widestThumb((pr.thumbnails && pr.thumbnails[0] && pr.thumbnails[0].thumbnails) || pr.thumbnail && pr.thumbnail.thumbnails || []);
    var rows = [];
    var cnt = textOf(pr.videoCountText) || S(pr.videoCount || '');
    if (cnt) rows.push(cnt + ' 个视频');
    var byline = textOf(pr.shortBylineText);
    if (byline) rows.push(byline);
    return { kind: 'playlist', id: S(pr.playlistId), title: textOf(pr.title), cover: cover, rows: rows };
  }
  function itemFromChannelRenderer(cr) {
    if (!cr || !cr.channelId) return null;
    var rows = [];
    var subs = textOf(cr.subscriberCountText) || textOf(cr.videoCountText);
    if (subs) rows.push(subs);
    return { kind: 'channel', id: S(cr.channelId), title: textOf(cr.title), cover: widestThumb((cr.thumbnail && cr.thumbnail.thumbnails) || []), rows: rows };
  }
  function itemFromReel(rl) {
    if (!rl || !rl.videoId) return null;
    return { kind: 'video', id: S(rl.videoId), title: textOf(rl.headline), cover: widestThumb((rl.thumbnail && rl.thumbnail.thumbnails) || []), rows: ['Shorts'], live: false };
  }

  function collectItems(rootNode) {
    var out = [], seen = {};
    function push(it) {
      if (!it || !it.id || !it.title) return;
      var key = it.kind + ':' + it.id;
      // 同一视频可能出现两份: 一份 metadata 为空 (标题只能退回 id), 一份完整。
      // 已存的是残缺版而新来的是完整版时替换之。
      if (seen[key] != null) {
        var old = out[seen[key]];
        var oldBad = !old.cover || old.title === old.id;
        var newGood = it.title !== it.id && !!it.cover;
        if (oldBad && newGood) out[seen[key]] = it;
        return;
      }
      seen[key] = out.length;
      out.push(it);
    }
    function walk(node, depth) {
      if (!node || typeof node !== 'object' || depth > 16) return;
      if (Array.isArray(node)) { for (var i = 0; i < node.length; i++) walk(node[i], depth + 1); return; }
      if (node.lockupViewModel) push(itemFromLockup(node.lockupViewModel));
      if (node.tileRenderer) push(itemFromTile(node.tileRenderer));
      if (node.playlistPanelVideoRenderer) push(itemFromPanelVideo(node.playlistPanelVideoRenderer));
      if (node.videoRenderer) push(itemFromVideoRenderer(node.videoRenderer));
      if (node.gridVideoRenderer) push(itemFromVideoRenderer(node.gridVideoRenderer));
      if (node.compactVideoRenderer) push(itemFromVideoRenderer(node.compactVideoRenderer));
      if (node.playlistRenderer) push(itemFromPlaylistRenderer(node.playlistRenderer));
      if (node.gridPlaylistRenderer) push(itemFromPlaylistRenderer(node.gridPlaylistRenderer));
      if (node.channelRenderer) push(itemFromChannelRenderer(node.channelRenderer));
      if (node.gridChannelRenderer) push(itemFromChannelRenderer(node.gridChannelRenderer));
      if (node.reelItemRenderer) push(itemFromReel(node.reelItemRenderer));
      for (var k in node) {
        if (!Object.prototype.hasOwnProperty.call(node, k)) continue;
        if (k === 'lockupViewModel' || k === 'videoRenderer' || k === 'playlistRenderer' || k === 'channelRenderer') continue;
        walk(node[k], depth + 1);
      }
    }
    walk(rootNode, 0);
    return out;
  }

  function findContinuation(node, depth) {
    if (!node || typeof node !== 'object' || depth > 16) return '';
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) { var r = findContinuation(node[i], depth + 1); if (r) return r; }
      return '';
    }
    if (node.continuationItemRenderer) {
      var ce = node.continuationItemRenderer.continuationEndpoint || {};
      var tok = (ce.continuationCommand && ce.continuationCommand.token) || '';
      if (tok) return S(tok);
    }
    if (node.nextContinuationData && node.nextContinuationData.continuation) return S(node.nextContinuationData.continuation);
    for (var k in node) {
      if (!Object.prototype.hasOwnProperty.call(node, k)) continue;
      var v = findContinuation(node[k], depth + 1);
      if (v) return v;
    }
    return '';
  }

  // ---------------- 分页链 (browse / search, 内存续页) ----------------
  var _chains = {};
  function chainKeyOf(spec) {
    return spec.mode + '|' + (spec.browseId || '') + '|' + (spec.query || '');
  }
  async function chainPage(spec, page) {
    var key = chainKeyOf(spec);
    var chain = _chains[key];
    if (!chain) { chain = { pages: {}, done: false }; _chains[key] = chain; }
    var target = Math.max(1, page || 1);
    var n = 1;
    while (!chain.pages[target]) {
      if (chain.done && n > 1) break;
      var cur = chain.pages[n];
      if (!cur) {
        if (n === 1) {
          var body = spec.mode === 'browse' ? { browseId: spec.browseId } : { query: spec.query };
          if (spec.params) body.params = spec.params;
          var resp = await innertube(spec.mode === 'browse' ? 'browse' : 'search', body, 'TVHTML5');
          chain.pages[1] = { items: collectItems(resp), token: findContinuation(resp) };
          if (!chain.pages[1].token) chain.done = true;
          continue;
        }
        break;
      }
      if (!cur.token) { chain.done = true; break; }
      var resp2 = await innertube(spec.mode === 'browse' ? 'browse' : 'search', { continuation: cur.token }, 'TVHTML5');
      chain.pages[n + 1] = { items: collectItems(resp2), token: findContinuation(resp2) };
      if (!chain.pages[n + 1].token) chain.done = true;
      n++;
    }
    var got = chain.pages[target];
    return got ? got.items : [];
  }

  function itemToRoom(it) {
    var remarks = (it.rows || []).filter(Boolean).join(' · ');
    if (it.kind === 'playlist') {
      return { userName: '播放列表', roomTitle: it.title, roomCover: it.cover || '', userHeadImg: '', liveState: '1', userId: '', roomId: 'ytb_pl_' + it.id, liveWatchedCount: '0', remarks: remarks || '播放列表' };
    }
    if (it.kind === 'channel') {
      return { userName: it.title, roomTitle: it.title, roomCover: it.cover || '', userHeadImg: it.cover || '', liveState: '1', userId: '', roomId: 'ytb_ch_' + it.id, liveWatchedCount: '0', remarks: remarks || '频道' };
    }
    if (it.live) remarks = remarks ? '直播中 · ' + remarks : '直播中';
    return { userName: it.rows && it.rows[0] ? it.rows[0] : DISPLAY_NAME, roomTitle: it.title, roomCover: it.cover || '', userHeadImg: '', liveState: '1', userId: '', roomId: 'ytb_' + it.id, liveWatchedCount: '0', remarks: remarks };
  }
  function itemsToRooms(items) { return items.map(itemToRoom); }

  // ---------------- 播放取流 (多客户端轮询) ----------------
  function progressivePick(sd) {
    var best = null;
    var formats = (sd && sd.formats) || [];
    for (var i = 0; i < formats.length; i++) {
      var f = formats[i] || {};
      var h = PROGRESSIVE_HEIGHTS[S(f.itag)];
      if (!h || !f.url) continue;
      if (!best || h > best.height) best = { url: S(f.url), height: h, itag: f.itag };
    }
    return best;
  }
  function progressiveList(sd) {
    var byH = {};
    var formats = (sd && sd.formats) || [];
    for (var i = 0; i < formats.length; i++) {
      var f = formats[i] || {};
      var h = PROGRESSIVE_HEIGHTS[S(f.itag)];
      if (!h || !f.url) continue;
      if (!byH[h]) byH[h] = { itag: f.itag, url: S(f.url), height: h };
    }
    return Object.keys(byH).map(function (k) { return byH[k]; }).sort(function (a, b) { return b.height - a.height; });
  }
  function classifyPlayer(kind, resp) {
    var ps = (resp && resp.playabilityStatus) || {};
    var sd = (resp && resp.streamingData) || {};
    var master = S(sd.hlsManifestUrl || '');
    var prog = progressivePick(sd);
    var status = S(ps.status || '');
    return {
      kind: kind, status: status, reason: S(ps.reason || ''),
      master: master, progressive: prog, mp4s: progressiveList(sd),
      usable: status === 'OK' && !!(master || prog),
      isLive: !!((resp && resp.videoDetails) || {}).isLive,
      details: (resp && resp.videoDetails) || null
    };
  }
  async function playerCall(vid, kind, sts) {
    var body = {
      videoId: vid,
      playbackContext: { contentPlaybackContext: { signatureTimestamp: sts } },
      racyCheckOk: true,
      contentCheckOk: true
    };
    var resp = await innertube('player', body, kind);
    return classifyPlayer(kind, resp);
  }
  function extractBalancedJson(text, marker) {
    var i = text.indexOf(marker);
    if (i < 0) return null;
    var start = text.indexOf('{', i + marker.length);
    if (start < 0) return null;
    var depth = 0, inStr = false, esc = false;
    for (var j = start; j < text.length; j++) {
      var ch = text[j];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try { return JSON.parse(text.slice(start, j + 1)); } catch (e) { return null; }
        }
      }
    }
    return null;
  }
  // 观看页内嵌的 ytInitialPlayerResponse 作为额外候选 (参考插件的主力路径):
  // 与 API 客户端是不同的风控面, 某些出口下它能过而 API 全拦。
  async function watchInitialPlayer(vid) {
    var r = await httpRaw('GET', SITE + '/watch?v=' + vid, { 'User-Agent': WEB_UA, 'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8' }, null, 15);
    if (r.status < 200 || r.status >= 300 || !r.text) throw new Error('watch page HTTP ' + r.status);
    var data = extractBalancedJson(r.text, 'ytInitialPlayerResponse');
    if (!data) throw new Error('watch page: no ytInitialPlayerResponse');
    return classifyPlayer('WEBWATCH', data);
  }
  // 并发轮询 (Hamo v1.1.0 的并发轮): 全部客户端 + 观看页候选同时发,
  // 按优先级取第一个可用; 整轮被风控时换新 visitor 再来一轮。
  var _roundCache = {};
  async function playerRound(vid) {
    var cached = _roundCache[vid];
    if (cached && (Date.now() - cached.at) < 45000) return cached.round;
    var sts = await getSts();
    var results = [];
    for (var round = 0; round < 2; round++) {
      var jobs = PLAYER_KINDS.map(function (kind) {
        return playerCall(vid, kind, sts).catch(function (e) {
          return { kind: kind, status: '', reason: S(e && e.message), master: '', progressive: null, mp4s: [], usable: false, isLive: false, details: null };
        });
      });
      jobs.push(watchInitialPlayer(vid).catch(function (e) {
        return { kind: 'WEBWATCH', status: '', reason: S(e && e.message), master: '', progressive: null, mp4s: [], usable: false, isLive: false, details: null };
      }));
      results = await Promise.all(jobs);
      var best = null, sawLogin = false;
      for (var i = 0; i < results.length; i++) {
        if (results[i].usable && !best) best = results[i];
        if (results[i].status === 'LOGIN_REQUIRED') sawLogin = true;
      }
      if (best) {
        var outRound = { results: results, best: best };
        var rcKeys = Object.keys(_roundCache);
        if (rcKeys.length >= 16) delete _roundCache[rcKeys[0]];
        _roundCache[vid] = { at: Date.now(), round: outRound };
        return outRound;
      }
      if (sawLogin && round === 0) {
        await getVisitor(true);
        sts = await getSts();
        continue;
      }
      break;
    }
    return { results: results, best: null };
  }
  // 逐个候选实拉主清单验真 (Hamo 的 _master_heights 把关): 返回第一个能拉到
  // 真实变体清单的候选; 渐进 MP4 候选直接接受; 全军覆没返回 null (调用方兜底)。
  async function pickVerified(round) {
    for (var i = 0; i < round.results.length; i++) {
      var res = round.results[i];
      if (!res.usable) continue;
      if (res.master) {
        var info = null;
        try { info = await fetchMasterVariants(res.master, clientUa(res.kind)); } catch (e) { info = null; }
        if (info && info.variants.length) return { res: res, variants: info.variants, demuxed: info.demuxed };
        continue;
      }
      if (res.progressive) return { res: res, variants: null };
    }
    return null;
  }

  async function fetchMasterVariants(masterUrl, ua) {
    var r = await httpRaw('GET', masterUrl, { 'User-Agent': ua }, null, 15);
    if (r.status < 200 || r.status >= 300 || (r.text || '').indexOf('#EXTM3U') !== 0) return null;
    var lines = r.text.split('\n');
    var byHeight = {};
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (line.indexOf('#EXT-X-STREAM-INF') !== 0) continue;
      var rm = /RESOLUTION=\d+x(\d+)/.exec(line);
      if (!rm) continue;
      var h = parseInt(rm[1], 10);
      var bm = /BANDWIDTH=(\d+)/.exec(line);
      var bw = bm ? parseInt(bm[1], 10) : 0;
      var avc = /avc1/.test(line);
      var uri = '';
      for (var j = i + 1; j < lines.length; j++) {
        var u = lines[j].trim();
        if (u) { uri = u; break; }
      }
      if (!uri) continue;
      if (!/^https?:\/\//i.test(uri)) {
        var base = masterUrl.split('?')[0];
        base = base.slice(0, base.lastIndexOf('/') + 1);
        uri = base + uri.replace(/^\//, '');
      }
      var cur = byHeight[h];
      if (!cur || (avc && !cur.avc) || (avc === cur.avc && bw > cur.bw)) byHeight[h] = { url: uri, bw: bw, avc: avc };
    }
    var heights = Object.keys(byHeight).map(function (k) { return parseInt(k, 10); }).sort(function (a, b) { return b - a; });
    if (!heights.length) return null;
    var demuxed = /#EXT-X-MEDIA:[^\n]*TYPE=AUDIO/i.test(r.text);
    return { variants: heights.map(function (h) { return { height: h, url: byHeight[h].url }; }), demuxed: demuxed };
  }

  function roundMp4s(round) {
    var byH = {};
    for (var i = 0; i < round.results.length; i++) {
      var list = round.results[i].mp4s || [];
      for (var j = 0; j < list.length; j++) {
        if (!byH[list[j].height]) byH[list[j].height] = list[j];
      }
    }
    return Object.keys(byH).map(function (k) { return byH[k]; }).sort(function (a, b) { return b.height - a.height; });
  }

  // ---------------- 详情 ----------------
  var _epCache = {};
  async function fetchVideoMeta(vid) {
    var round = await playerRound(vid);
    for (var i = 0; i < round.results.length; i++) {
      var r = round.results[i];
      if (r.details && r.details.title) {
        var d = r.details;
        var cover = widestThumb((d.thumbnail && d.thumbnail.thumbnails) || []);
        var remarks = [];
        if (d.author) remarks.push(S(d.author));
        if (d.viewCount) remarks.push(S(d.viewCount) + ' 次观看');
        if (d.lengthSeconds) {
          var sec = parseInt(d.lengthSeconds, 10) || 0;
          remarks.push(Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2));
        }
        return { title: S(d.title), cover: cover, author: S(d.author || ''), remarks: remarks.join(' · '), isLive: !!d.isLive, desc: S(d.shortDescription || '') };
      }
    }
    try {
      var r2 = await httpRaw('GET', 'https://www.youtube.com/oembed?url=' + encodeURIComponent(SITE + '/watch?v=' + vid) + '&format=json', { 'User-Agent': WEB_UA }, null, 10);
      var oj = JSON.parse(r2.text || '{}');
      if (oj.title) return { title: S(oj.title), cover: S(oj.thumbnail_url || ''), author: S(oj.author_name || ''), remarks: S(oj.author_name || ''), isLive: false, desc: '' };
    } catch (e) { /* ignore */ }
    return { title: '', cover: '', author: '', remarks: '', isLive: false, desc: '' };
  }

  function itemFromPanelVideo(pv) {
    if (!pv || typeof pv !== 'object') return null;
    var vid = S(pv.videoId || (pv.navigationEndpoint && pv.navigationEndpoint.watchEndpoint && pv.navigationEndpoint.watchEndpoint.videoId) || '');
    if (!/^[A-Za-z0-9_-]{11}$/.test(vid)) return null;
    var rows = [];
    var lt = textOf(pv.lengthText);
    if (lt) rows.push(lt);
    var author = textOf(pv.shortBylineText);
    if (author) rows.unshift(author);
    return { kind: 'video', id: vid, title: textOf(pv.title) || vid, cover: widestThumb((pv.thumbnail && pv.thumbnail.thumbnails) || []), rows: rows, live: false };
  }
  async function watchListEpisodes(plid) {
    var r = await httpRaw('GET', SITE + '/watch?list=' + encodeURIComponent(plid), { 'User-Agent': WEB_UA, 'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8' }, null, 15);
    if (r.status < 200 || r.status >= 300 || !r.text) return [];
    var data = extractBalancedJson(r.text, 'var ytInitialData =');
    if (!data) return [];
    var items = collectItems(data);
    var eps = [];
    for (var i = 0; i < items.length; i++) if (items[i].kind === 'video') eps.push(items[i]);
    return eps;
  }
  async function fetchPlaylistEpisodes(plid) {
    if (_epCache['pl_' + plid]) return _epCache['pl_' + plid];
    var eps = [];
    var browseErr = null;
    try {
      var spec = { mode: 'browse', browseId: 'VL' + plid };
      for (var page = 1; page <= 4 && eps.length < 200; page++) {
        var items = await chainPage(spec, page);
        if (!items.length) break;
        for (var i = 0; i < items.length; i++) if (items[i].kind === 'video') eps.push(items[i]);
        if (items.length < 10) break;
      }
    } catch (e) { browseErr = e; eps = []; }
    // RD 合辑 (mix) 的 VL browse 会被站方 400, 普通列表也可能回空壳:
    // 兜底走观看页 ?list= 的播放面板解析。
    if (!eps.length) {
      var weps = [];
      try { weps = await watchListEpisodes(plid); } catch (e2) { weps = []; }
      if (weps.length) eps = weps;
      else if (browseErr) throw browseErr;
    }
    var out = { title: '', episodes: eps };
    _epCache['pl_' + plid] = out;
    return out;
  }
  async function fetchChannelEpisodes(chid) {
    if (_epCache['ch_' + chid]) return _epCache['ch_' + chid];
    var resp = await innertube('browse', { browseId: chid }, 'TVHTML5');
    var items = collectItems(resp);
    var eps = [];
    for (var i = 0; i < items.length; i++) if (items[i].kind === 'video') eps.push(items[i]);
    var out = { title: '', episodes: eps };
    _epCache['ch_' + chid] = out;
    return out;
  }

  function payloadId(payload) {
    var o = payload && typeof payload === 'object' ? payload : {};
    if (typeof o === 'string') return o;
    var cand = [o.roomId, o.id, (o.room && o.room.roomId), (o.category && o.category.id)];
    for (var i = 0; i < cand.length; i++) if (cand[i]) return S(cand[i]);
    return '';
  }
  function payloadPage(payload) {
    var o = payload && typeof payload === 'object' ? payload : {};
    var p = parseInt(o.page != null ? o.page : (o.pageNumber != null ? o.pageNumber : 1), 10);
    return isFinite(p) && p > 0 ? p : 1;
  }
  function catById(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i];
    return null;
  }
  function specFor(catId, genreIdx) {
    var cat = catById(catId);
    if (!cat) return null;
    if (cat.mode === 'browse') return { mode: 'browse', browseId: cat.browseId };
    var genre = '全部';
    if (cat.genres && genreIdx != null && isFinite(genreIdx) && genreIdx >= 0 && genreIdx < cat.genres.length) {
      genre = cat.genres[genreIdx];
    }
    var query = genre && genre !== '全部' ? cat.kw + ' ' + genre : cat.kw;
    return { mode: 'search', query: query };
  }
  // 宿主 getRooms 的 payload 是扁平的 {id, page}: 选中二级分类时 id 就是二级
  // 分类的 id。本插件二级 id 形如 "drama:1" (自带父级, 全局唯一), 一级 id
  // 即分类 id; 也兼容 category 对象带 parentId 的传法。
  function resolveCatSub(o) {
    var catObj = (o.category && typeof o.category === 'object') ? o.category : null;
    var selected = '';
    if (o.subCategoryId) selected = S(o.subCategoryId);
    else if (o.subId) selected = S(o.subId);
    else if (o.subCategory && o.subCategory.id) selected = S(o.subCategory.id);
    else if (catObj && catObj.parentId && catObj.parentId !== catObj.id) selected = S(catObj.id);
    if (!selected) selected = S(o.categoryId || (catObj && catObj.id) || o.id || 'home');
    var m = /^([a-z]+):(\d+)$/.exec(selected);
    if (m) return { catId: m[1], genreIdx: parseInt(m[2], 10) };
    if (catById(selected)) return { catId: selected, genreIdx: 0 };
    var n = parseInt(selected, 10);
    if (isFinite(n) && catObj && catObj.parentId && catById(S(catObj.parentId))) {
      return { catId: S(catObj.parentId), genreIdx: n };
    }
    return { catId: selected, genreIdx: 0 };
  }

  function qualityForVideo(vid, title, qn, kind, h, isLive, itag) {
    var ua = kind ? clientUa(kind) : TV_UA;
    return {
      roomId: 'ytb_' + vid, title: title, qn: qn, url: '', liveCodeType: 'm3u8', liveType: LIVE_TYPE,
      userAgent: ua, headers: { 'User-Agent': ua },
      requestContext: { vid: String(vid), h: String(h || 0), kind: String(kind || ''), itag: String(itag || 0) },
      playbackHints: { isLive: !!isLive, streamFormat: itag ? 'unknown' : 'hlsVod', selectionBehavior: 'refreshOnSelect', preferredEngines: ['mePlayer', 'avPlayer'] }
    };
  }

  var plugin = {
    apiVersion: 1,
    pluginId: PLUGIN_ID,
    version: VERSION,
    displayName: DISPLAY_NAME,
    liveTypes: [LIVE_TYPE],

    async getCategories() {
      
      return CATS.map(function (c) {
        var subs;
        if (c.genres) {
          subs = c.genres.map(function (g, i) {
            return { id: c.id + ':' + i, parentId: c.id, title: g, icon: '', biz: '' };
          });
        } else {
          subs = [{ id: c.id, parentId: c.id, title: '全部', icon: '', biz: '' }];
        }
        return { id: c.id, title: c.name, icon: '', biz: '', subList: subs };
      });
    },

    async getRooms(payload) {
      
      var o = payload && typeof payload === 'object' ? payload : {};
      var resolved = resolveCatSub(o);
      var catId = resolved.catId;
      var page = payloadPage(o);
      var spec = specFor(catId, resolved.genreIdx);
      if (!spec) throw err('INVALID_ARGS', '未知分类 ' + catId);
      var items = await chainPage(spec, page);
      if (!items.length && page === 1 && catId === 'home') {
        items = await chainPage({ mode: 'browse', browseId: 'FEtopics_music' }, 1);
      }
      return itemsToRooms(items);
    },

    async getHomeFeed() {
      
      var items = await chainPage({ mode: 'browse', browseId: 'FEwhat_to_watch' }, 1);
      if (!items.length) items = await chainPage({ mode: 'browse', browseId: 'FEtopics_music' }, 1);
      var rooms = itemsToRooms(items).slice(0, 20);
      return {
        schemaVersion: 1, revision: 'yt-' + new Date().toISOString().slice(0, 10), ttlSeconds: 300,
        banners: [],
        sections: [{
          id: 'home', kind: 'rooms', title: '首页推荐', personalized: false,
          items: rooms.map(function (r) { return { id: r.roomId, room: r }; }),
          seeAllTarget: { type: 'category', category: { id: 'home', parentId: '', title: '首页推荐', icon: '', biz: '' } }
        }]
      };
    },

    async search(payload) {
      
      var o = payload && typeof payload === 'object' ? payload : {};
      var key = S(o.keyword || o.key || o.query || '').trim();
      if (!key) return [];
      var page = payloadPage(o);
      var items = await chainPage({ mode: 'search', query: key }, page);
      return itemsToRooms(items);
    },

    async getRoomDetail(payload) {
      
      var rid = payloadId(payload);
      if (!rid) throw err('INVALID_ARGS', '缺少 roomId');
      if (rid.indexOf('ytb_pl_') === 0) {
        var plid = rid.slice(7);
        var pl = await fetchPlaylistEpisodes(plid);
        var first = pl.episodes[0];
        return { userName: '播放列表', roomTitle: first ? '播放列表 · ' + pl.episodes.length + ' 个视频' : '播放列表', roomCover: first ? first.cover : '', userHeadImg: '', liveState: '1', userId: '', roomId: rid, liveWatchedCount: '0', remarks: '共 ' + pl.episodes.length + ' 个视频' };
      }
      if (rid.indexOf('ytb_ch_') === 0) {
        var chid = rid.slice(7);
        var ch = await fetchChannelEpisodes(chid);
        var cfirst = ch.episodes[0];
        return { userName: cfirst && cfirst.rows[0] ? cfirst.rows[0] : '频道', roomTitle: cfirst && cfirst.rows[0] ? cfirst.rows[0] : '频道', roomCover: cfirst ? cfirst.cover : '', userHeadImg: '', liveState: '1', userId: '', roomId: rid, liveWatchedCount: '0', remarks: '频道 · ' + ch.episodes.length + ' 个视频' };
      }
      var vid = rid.replace(/^ytb_/, '');
      var meta = await fetchVideoMeta(vid);
      return { userName: meta.author || DISPLAY_NAME, roomTitle: meta.title || vid, roomCover: meta.cover, userHeadImg: '', liveState: '1', userId: '', roomId: 'ytb_' + vid, liveWatchedCount: '0', remarks: meta.remarks || meta.desc.slice(0, 60) };
    },

    async getPlayback(payload) {
      
      var rid = payloadId(payload);
      if (!rid) throw err('INVALID_ARGS', '缺少 roomId');
      if (rid.indexOf('ytb_pl_') === 0 || rid.indexOf('ytb_ch_') === 0) {
        var isPl = rid.indexOf('ytb_pl_') === 0;
        var coll = isPl ? await fetchPlaylistEpisodes(rid.slice(7)) : await fetchChannelEpisodes(rid.slice(7));
        if (!coll.episodes.length) throw err('NOT_FOUND', '暂无可播视频');
        return [{ cdn: '选集', qualitys: coll.episodes.map(function (ep) {
          return qualityForVideo(ep.id, ep.title, 1080, '', 0, ep.live);
        }) }];
      }
      var vid = rid.replace(/^ytb_/, '');
      var round = await playerRound(vid);
      if (!round.best) {
        var sawLogin = false, reason = '';
        for (var i = 0; i < round.results.length; i++) {
          if (round.results[i].status === 'LOGIN_REQUIRED') sawLogin = true;
          if (round.results[i].reason) reason = round.results[i].reason;
        }
        if (sawLogin) throw err('UNAVAILABLE', 'YouTube 风控拦截（LOGIN_REQUIRED），请稍后重试或更换网络');
        throw err('UPSTREAM', '播放解析失败' + (reason ? '：' + reason : ''));
      }
      var pick = await pickVerified(round);
      var best = pick ? pick.res : round.best;
      var qualitys = [];
      if (best.master) {
        var info = pick && pick.res === best ? pick : null;
        if (!info) {
          try { info = await fetchMasterVariants(best.master, clientUa(best.kind)); } catch (e) { info = null; }
        }
        var variants = info ? info.variants : null;
        var demuxed = !!(info && info.demuxed);
        if (variants && variants.length) {
          var topH = variants[0].height;
          qualitys.push(qualityForVideo(vid, '自动 · ' + topH + 'p', topH, best.kind, 0, best.isLive));
          if (demuxed) {
            // 分离型流 (画面/声音分开): 单清晰度清单只有画面没声音,
            // 手动档只给自带声音的 MP4 (itag 22/18 等), 不再给裸变体清单;
            // 胜出客户端常不带渐进格式, MP4 档从整轮候选里凑
            var mp4s = roundMp4s(round);
            for (var mi = 0; mi < mp4s.length; mi++) {
              qualitys.push(qualityForVideo(vid, mp4s[mi].height + 'p', mp4s[mi].height, best.kind, 0, best.isLive, mp4s[mi].itag));
            }
          } else {
            for (var vi = 0; vi < variants.length; vi++) {
              qualitys.push(qualityForVideo(vid, variants[vi].height + 'p', variants[vi].height, best.kind, variants[vi].height, best.isLive));
            }
          }
        } else {
          qualitys.push(qualityForVideo(vid, '自动', 1080, best.kind, 0, best.isLive));
        }
      } else if (roundMp4s(round).length) {
        var rmp4s = roundMp4s(round);
        for (var pi = 0; pi < rmp4s.length; pi++) {
          qualitys.push(qualityForVideo(vid, rmp4s[pi].height + 'p', rmp4s[pi].height, best.kind, 0, best.isLive, rmp4s[pi].itag));
        }
      } else if (best.progressive) {
        qualitys.push(qualityForVideo(vid, best.progressive.height + 'p', best.progressive.height, best.kind, 0, best.isLive, best.progressive.itag));
      }
      return [{ cdn: 'YouTube', qualitys: qualitys }];
    },

    async refreshPlayback(payload) {
      
      var o = payload && typeof payload === 'object' ? payload : {};
      var q = (o.quality && typeof o.quality === 'object') ? o.quality : o;
      var ctx = (q && q.requestContext) || {};
      if (typeof ctx === 'string') { try { ctx = JSON.parse(ctx); } catch (e) { ctx = {}; } }
      var vid = S(ctx.vid || '');
      if (!vid) {
        var rid2 = payloadId(payload).replace(/^ytb_/, '');
        if (/^[A-Za-z0-9_-]{11}$/.test(rid2)) vid = rid2;
      }
      if (!vid) throw err('INVALID_ARGS', '缺少播放上下文');
      var targetH = parseInt(ctx.h, 10) || 0;
      var round = await playerRound(vid);
      if (!round.best) {
        var sawLogin2 = false, reason2 = '';
        for (var i = 0; i < round.results.length; i++) {
          if (round.results[i].status === 'LOGIN_REQUIRED') sawLogin2 = true;
          if (round.results[i].reason) reason2 = round.results[i].reason;
        }
        if (sawLogin2) throw err('UNAVAILABLE', 'YouTube 风控拦截（LOGIN_REQUIRED），请稍后重试或更换网络');
        throw err('UPSTREAM', '播放解析失败' + (reason2 ? '：' + reason2 : ''));
      }
      var targetItag = parseInt(ctx.itag, 10) || 0;
      var url = '', qn = 1080, title = '自动', format = 'hlsVod';
      var best = null;
      if (targetItag > 0) {
        // MP4 档刷新: 在整轮候选里找同 itag 的新鲜地址 (自带声音)
        for (var ri = 0; ri < round.results.length; ri++) {
          var rr = round.results[ri];
          if (!rr.usable || !rr.mp4s) continue;
          for (var rj = 0; rj < rr.mp4s.length; rj++) {
            if (parseInt(rr.mp4s[rj].itag, 10) === targetItag) {
              url = rr.mp4s[rj].url; qn = rr.mp4s[rj].height; title = qn + 'p'; format = 'unknown'; best = rr;
              break;
            }
          }
          if (url) break;
        }
      }
      if (!url) {
        var pick2 = await pickVerified(round);
        best = pick2 ? pick2.res : round.best;
        if (best.master) {
          url = best.master;
          var info2 = pick2 && pick2.res === best ? pick2 : null;
          if (!info2) {
            try { info2 = await fetchMasterVariants(best.master, clientUa(best.kind)); } catch (e) { info2 = null; }
          }
          var variants2 = info2 ? info2.variants : null;
          var demuxed2 = !!(info2 && info2.demuxed);
          if (variants2 && variants2.length) {
            qn = variants2[0].height;
            title = '自动 · ' + qn + 'p';
            if (targetH > 0 && !demuxed2) {
              for (var vi = 0; vi < variants2.length; vi++) {
                if (variants2[vi].height === targetH) { url = variants2[vi].url; qn = targetH; title = targetH + 'p'; break; }
              }
            }
          }
        } else if (best.progressive) {
          url = best.progressive.url;
          qn = best.progressive.height;
          title = qn + 'p';
          format = 'unknown';
        }
      }
      var ua = clientUa(best.kind);
      if (!url) throw err('UPSTREAM', '播放解析失败：无可用流');
      return {
        roomId: 'ytb_' + vid, title: title, qn: qn, url: url, liveCodeType: 'm3u8', liveType: LIVE_TYPE,
        userAgent: ua, headers: { 'User-Agent': ua },
        requestContext: { vid: String(vid), h: String(targetH), kind: String(best.kind), itag: String(targetItag) },
        playbackHints: { isLive: !!best.isLive, streamFormat: format, selectionBehavior: 'refreshOnSelect', preferredEngines: ['mePlayer', 'avPlayer'] }
      };
    },

    async getLiveState() {
      return { liveState: '2' };
    },

    async getDanmaku() {
      return { args: {}, headers: null };
    },

    async resolveShare() {
      return {};
    },

    async resolveStreams(vid) {
      var round = await playerRound(vid);
      if (!round.best) {
        var sawLogin = false, reason = '';
        for (var i = 0; i < round.results.length; i++) {
          if (round.results[i].status === 'LOGIN_REQUIRED') sawLogin = true;
          if (round.results[i].reason) reason = round.results[i].reason;
        }
        if (sawLogin) throw err('UNAVAILABLE', 'YouTube 风控拦截（LOGIN_REQUIRED），请稍后重试或更换网络');
        throw err('UPSTREAM', 'YouTube 播放解析失败' + (reason ? '：' + reason : ''));
      }
      var pick = await pickVerified(round);
      var best = pick ? pick.res : round.best;
      var streams = [];
      var seenUrl = {};
      function addStream(label, quality, url, ua) {
        if (!url || seenUrl[url]) return;
        seenUrl[url] = true;
        streams.push({
          label: label,
          quality: quality || null,
          url: url,
          userAgent: ua,
          headers: ua ? { "User-Agent": ua } : {}
        });
      }
      var uaBest = clientUa(best.kind);
      if (best.master) {
        var info = pick && pick.res === best ? pick : null;
        if (!info) {
          try { info = await fetchMasterVariants(best.master, uaBest); } catch (_) { info = null; }
        }
        var variants = (info && info.variants) || [];
        var demuxed = !!(info && info.demuxed);
        var topH = variants.length ? variants[0].height : 1080;
        addStream(variants.length ? ("自动 · " + topH + "P") : "自动", topH || 1080, best.master, uaBest);
        if (!demuxed) {
          for (var vi = 0; vi < variants.length; vi++) {
            addStream(variants[vi].height + "P HLS", variants[vi].height, variants[vi].url, uaBest);
          }
        }
      }
      var mp4s = roundMp4s(round);
      for (var mi = 0; mi < mp4s.length; mi++) {
        var item = mp4s[mi];
        var uaMp4 = uaBest;
        for (var ri = 0; ri < round.results.length; ri++) {
          var rr = round.results[ri];
          if (rr.usable && rr.mp4s && rr.mp4s.some(function (m) { return m.url === item.url; })) {
            uaMp4 = clientUa(rr.kind);
            break;
          }
        }
        addStream(item.height + "P MP4", item.height, item.url, uaMp4);
      }
      if (!streams.length && best.progressive) {
        addStream(best.progressive.height + "P MP4", best.progressive.height, best.progressive.url, uaBest);
      }
      if (!streams.length) throw err("UNAVAILABLE", "YouTube 解析失败，请检查网络出口");
      streams.sort(function (a, b) {
        var qa = parseInt(a.quality || 0, 10) || 0;
        var qb = parseInt(b.quality || 0, 10) || 0;
        if (qb !== qa) return qb - qa;
        return (String(b.label || "").indexOf("自动") === 0 ? 1 : 0) - (String(a.label || "").indexOf("自动") === 0 ? 1 : 0);
      });
      return streams;
    }
  };

  root.LiveParsePlugin = plugin;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { plugin: plugin };
  }
})(_ytRoot);


  var plugin = _ytRoot.LiveParsePlugin;
  var _yt_playCache = {};
  async function _yt_getRound(vid) {
    var hit = _yt_playCache[vid];
    if (hit && Date.now() - hit.at < 45000) return hit.round;
    // Reuse getPlayback/playerRound indirectly by clearing expired entries
    var keys = Object.keys(_yt_playCache);
    if (keys.length >= 16) delete _yt_playCache[keys[0]];
    return null;
  }

  function _yt_mapRoom(r, kindHint) {
    if (!r || !r.roomId || !r.roomTitle) return null;
    return {
      vodId: String(r.roomId),
      title: String(r.roomTitle),
      poster: r.roomCover || null,
      remark: r.remarks || null,
      kind: kindHint
    };
  }

  function _yt_kindForCat(catId) {
    if (catId === "movies") return "movie";
    if (catId === "drama" || catId === "shortdrama") return "series";
    return undefined;
  }

  return {
    async home() {
      var rawCats = await plugin.getCategories({});
      var cats = (rawCats || []).map(function (c, i) {
        var meta = null;
        if (c.subs || (c.subList && c.subList.length > 1)) {
          meta = {
            key: "sub",
            name: "题材",
            defaultValue: String((c.subList && c.subList[0] && c.subList[0].id) || c.id),
            options: (c.subList || []).map(function (s) { return { value: String(s.id), label: String(s.title) }; })
          };
        }
        return {
          id: String(c.id),
          name: String(c.title),
          filters: meta ? [meta] : []
        };
      });
      var feed = await plugin.getHomeFeed({});
      var sec = (feed && feed.sections && feed.sections[0]) || { items: [] };
      var featured = (sec.items || []).map(function (it) {
        return _yt_mapRoom(it && it.room, undefined);
      }).filter(Boolean);
      return { categories: cats, featured: featured };
    },

    async category(payload) {
      var catId = String((payload && payload.categoryId) || "home");
      var f = (payload && payload.filters) || {};
      var targetId = String(f.sub || catId);
      var pg = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      var rooms = await plugin.getRooms({ id: targetId, parentId: catId, page: pg });
      var kh = _yt_kindForCat(catId);
      var items = (rooms || []).map(function (r) { return _yt_mapRoom(r, kh); }).filter(Boolean);
      return { items: items, page: pg, hasMore: items.length >= 10 };
    },

    async search(payload) {
      var kw = String((payload && payload.keyword) || "").trim();
      var pg = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      if (!kw) return { items: [], page: pg, hasMore: false };
      var rooms = await plugin.search({ keyword: kw, page: pg });
      var items = (rooms || []).map(function (r) { return _yt_mapRoom(r, undefined); }).filter(Boolean);
      return { items: items, page: pg, hasMore: items.length >= 10 };
    },

    async detail(payload) {
      var rid = String((payload && payload.vodId) || "").trim();
      if (!rid) _yt_origHost.raise("INVALID_ARGS", "missing vodId");
      if (rid.indexOf("ytb_pl_") === 0 || rid.indexOf("ytb_ch_") === 0) {
        var det = await plugin.getRoomDetail({ roomId: rid });
        var pb = await plugin.getPlayback({ roomId: rid });
        var qs = (Array.isArray(pb) && pb[0] && pb[0].qualitys) || [];
        var eps = qs.map(function (q, idx) {
          return {
            episodeId: String((q.requestContext && q.requestContext.vid) || q.roomId || idx),
            name: String(q.title || ("第" + (idx + 1) + "集")),
            index: idx,
            episodeNumber: idx + 1,
            playData: String((q.requestContext && q.requestContext.vid) || q.roomId || "").replace(/^ytb_/, "")
          };
        });
        return {
          vodId: rid,
          title: String((det && det.roomTitle) || rid),
          poster: (det && det.roomCover) || null,
          remark: (det && det.remarks) || null,
          sources: eps.length > 0 ? [{ sourceId: "ytb", name: "YouTube", episodes: eps }] : []
        };
      }
      var vid = rid.replace(/^ytb_/, "");
      var meta = await plugin.getRoomDetail({ roomId: "ytb_" + vid });
      var title = String((meta && meta.roomTitle) || vid);
      return {
        vodId: rid,
        title: title,
        poster: (meta && meta.roomCover) || null,
        remark: (meta && meta.remarks) || null,
        sources: [{
          sourceId: "ytb",
          name: "YouTube",
          episodes: [{
            episodeId: vid,
            name: title,
            index: 0,
            episodeNumber: 1,
            playData: vid
          }]
        }]
      };
    },

    async play(payload) {
      var vid = String((payload && payload.playData) || "").trim().replace(/^ytb_/, "");
      if (!vid) _yt_origHost.raise("INVALID_PLAY_DATA", "missing video id");
      var streams = await plugin.resolveStreams(vid);
      return { streams: streams };
    }
  };
})();
