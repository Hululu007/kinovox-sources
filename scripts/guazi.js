/// <reference path="../sdk/kinovox-sdk.d.ts" />
// Ported from wexfnw (guazi) -> Kinovox script_js (QuickJS Sandbox)

(function () {
  "use strict";

  const DEFAULT_HOSTS = [
    "https://api.anctjd.com",
    "https://api.nstpsw.com",
    "https://sdapi.wjwyms.com",
    "https://sdapi.r4u3kw.com",
    "https://sdapi.ug2wcj.com",
    "https://apinew.uozvr.com",
    "https://api.h27sq4f.com",
    "https://api.wbhxjjv.com",
    "https://sdapi.e2wu4ht.com",
    "https://sdapi.7wstgq6.com",
  ];

  const RSA_PUB_PEM = [
    "-----BEGIN PUBLIC KEY-----",
    "MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDUM5+/y8sPsWkd1/RQS64X259E",
    "UwxFXFE5HlA65MqrxnPs0JqoSRojSDy5QhwvROlaD6TwRQHKMY2OAZ6SnQeUJsCh",
    "TEFIR9qUkwrs3/MVUMxjsv6JS6Oe/juclyJGTgVmDhB55EafXsD0SQYVj/QXXsxR",
    "6ewR5E2kL52yAAD4yQIDAQAB",
    "-----END PUBLIC KEY-----",
  ].join("\n");

  const RSA_PRIV_PEM = [
    "-----BEGIN RSA PRIVATE KEY-----",
    "MIICdgIBADANBgkqhkiG9w0BAQEFAASCAmAwggJcAgEAAoGAe6hKrWLi1zQmjTT1",
    "ozbE4QdFeJGNxubxld6GrFGximxfMsMB6BpJhpcTouAqywAFppiKetUBBbXwYsYU",
    "1wNr648XVmPmCMCy4rY8vdliFnbMUj086DU6Z+/oXBdWU3/b1G0DN3E9wULRSwcK",
    "ZT3wj/cCI1vsCm3gj2R5SqkA9Y0CAwEAAQKBgAJH+4CxV0/zBVcLiBCHvSANm0l7",
    "HetybTh/j2p0Y1sTXro4ALwAaCTUeqdBjWiLSo9lNwDHFyq8zX90+gNxa7c5EqcW",
    "V9FmlVXr8VhfBzcZo1nXeNdXFT7tQ2yah/odtdcx+vRMSGJd1t/5k5bDd9wAvYdI",
    "DblMAg+wiKKZ5KcdAkEA1cCakEN4NexkF5tHPRrR6XOY/XHfkqXxEhMqmNbB9U34",
    "saTJnLWIHC8IXys6Qmzz30TtzCjuOqKRRy+FMM4TdwJBAJQZFPjsGC+RqcG5UvVM",
    "iMPhnwe/bXEehShK86yJK/g/UiKrO87h3aEu5gcJqBygTq3BBBoH2md3pr/W+hUM",
    "WBsCQQChfhTIrdDinKi6lRxrdBnn0Ohjg2cwuqK5zzU9p/N+S9x7Ck8wUI53DKm8",
    "jUJE8WAG7WLj/oCOWEh+ic6NIwTdAkEAj0X8nhx6AXsgCYRql1klbqtVmL8+95KZ",
    "K7PnLWG/IfjQUy3pPGoSaZ7fdquG8bq8oyf5+dzjE/oTXcByS+6XRQJAP/5ciy1b",
    "L3NhUhsaOVy55MHXnPjdcTX0FaLi+ybXZIfIQ2P4rb19mVq1feMbCXhz+L1rG8oa",
    "t5lYKFpe8k83ZA==",
    "-----END RSA PRIVATE KEY-----",
  ].join("\n");

  const OLD_KEY_FALLBACK = "aLFBMWpxBrIDAD1Si/KVvm41";
  const HMAC_OLD_KEY_SECRET = "d6fc3a4a06adbde89223bvefedc24fecde188aaa9161";
  const SIGN_SALT = "*&zvdvdvddbfikkkumtmdwqppp?|4Y!s!2br";
  const VER = "3.0.6.4";
  const VERSION = "2610029";
  const PKG = "com.k3167e0237.v4fabfaac9.r78b58fb0620261207";
  const CODE = "GZ0002";
  const IDENTITY_VERSION = 4;
  const STORAGE_KEY = "guazi:auth_v4";
  const PAGE_SIZE = 30;
  const TOKEN_TTL_SEC = 1800;
  const GUEST_RECOVERY_ATTEMPTS = 1;
  const URL_MIN_TTL_SEC = 120;
  const SHOW_ONE_ATTEMPTS = 5;
  const RESOLUTIONS = ["3840", "2160", "1080", "720", "480", "360", "240"];
  const PHONE_MODELS = [
    "xiaomi-25031",
    "xiaomi-2312DRA50C",
    "HUAWEI-ANA-AN00",
    "OPPO-PFZM10",
    "vivo-V2309A",
    "samsung-SM-S9180",
    "OnePlus-PJD110",
    "HONOR-MAG-AN00",
    "realme-RMX3708",
    "Redmi-2311DRK48C",
  ];

  const CATEGORIES = [
    { id: "1", name: "电影", sub: "动作片:5,悬疑片:29,喜剧片:6,爱情片:7,科幻片:8,恐怖片:9,剧情片:10,战争片:11,动画片:36,纪录片:20,灾难片:38,犯罪片:61" },
    { id: "2", name: "电视剧", sub: "国产剧:12,香港剧:13,台湾剧:14,欧美剧:15,日本剧:16,韩国剧:17,海外剧:18,泰国剧:19,新加坡剧:69" },
    { id: "3", name: "动漫", sub: "中国动漫:30,日本动漫:31,欧美动漫:33" },
    { id: "4", name: "综艺", sub: "大陆综艺:22,港台综艺:23,日韩综艺:24,欧美综艺:25" },
    { id: "64", name: "短剧" },
    { id: "72", name: "音乐" },
    { id: "74", name: "AI漫剧" },
    { id: "73", name: "电影解说" },
    { id: "71", name: "体育解说" },
    { id: "70", name: "电竞解说" },
  ];

  const state = {
    apiHosts: DEFAULT_HOSTS.slice(),
    siteUrl: DEFAULT_HOSTS[0],
    hostIndex: 0,
    auth: null,
    loaded: false,
    loadingPromise: null,
    registrationPromise: null,
    guestRecoveryPromise: null,
    playRefLoadedAt: 0,
    mediaVerifiedAt: 0,
    mediaVerifiedDeviceKey: "",
  };

  function nowSec() {
    return Math.floor(Date.now() / 1000);
  }

  function stripTrailingSlash(s) {
    return String(s || "").replace(/\/+$/, "");
  }

  function configureHosts(config) {
    const raw = config && (config.hosts || config.url);
    if (!raw) return;
    const list = (Array.isArray(raw) ? raw : String(raw).split(/[\s,，|]+/))
      .map(stripTrailingSlash)
      .filter(Boolean)
      .map(function (u) {
        return /^https?:\/\//i.test(u) ? u : "https://" + u;
      });
    const merged = [];
    const seen = Object.create(null);
    list.concat(DEFAULT_HOSTS).forEach(function (u) {
      if (!seen[u]) {
        seen[u] = true;
        merged.push(u);
      }
    });
    if (merged.length > 0) {
      state.apiHosts = merged;
      if (state.hostIndex >= merged.length) state.hostIndex = 0;
      state.siteUrl = merged[state.hostIndex];
    }
  }

  function rotateHost() {
    if (state.apiHosts.length < 2) return;
    state.hostIndex = (state.hostIndex + 1) % state.apiHosts.length;
    state.siteUrl = state.apiHosts[state.hostIndex];
  }

  function randomInt(max) {
    const bytes = Host.crypto.randomBytes(4, "bytes");
    const n = (((bytes[0] << 24) >>> 0) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
    return max > 0 ? n % max : 0;
  }

  function randomHexUpper(numBytes) {
    return String(Host.crypto.randomBytes(numBytes, "hex")).toUpperCase();
  }

  function randomPhoneModel() {
    return PHONE_MODELS[randomInt(PHONE_MODELS.length)].toLowerCase();
  }

  function javaHashCode(str) {
    let h = 0;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
    }
    return h;
  }

  function writeInt32BE(arr, offset, val) {
    const v = val | 0;
    arr[offset] = (v >>> 24) & 0xff;
    arr[offset + 1] = (v >>> 16) & 0xff;
    arr[offset + 2] = (v >>> 8) & 0xff;
    arr[offset + 3] = v & 0xff;
  }

  function generateOldKey() {
    const buf = new Array(18).fill(0);
    writeInt32BE(buf, 0, nowSec() | 0);
    const r4 = Host.crypto.randomBytes(4, "bytes");
    for (let i = 0; i < 4; i++) buf[4 + i] = r4[i] & 0xff;
    buf[8] = 3;
    buf[9] = 0;
    const randB64 = Host.crypto.base64Encode(Host.crypto.randomBytes(16, "bytes"));
    writeInt32BE(buf, 10, javaHashCode(randB64));
    const head14 = buf.slice(0, 14);
    const hmacHex = Host.crypto.hmac("sha1", HMAC_OLD_KEY_SECRET, head14);
    const hmacB64 = Host.crypto.base64Encode(Host.crypto.hexDecode(hmacHex, "bytes"));
    writeInt32BE(buf, 14, javaHashCode(hmacB64));
    return Host.crypto.base64Encode(buf);
  }

  function createDeviceIdentity() {
    const part1 = randomHexUpper(8).toLowerCase();
    const part2 = "unknown";
    const part3 = randomHexUpper(16);
    return {
      identity_version: IDENTITY_VERSION,
      old_key: generateOldKey(),
      device_key: String(Host.crypto.sha1(part1 + "|" + part2 + "|" + part3)).toUpperCase(),
      device_id: "",
      phone_model: randomPhoneModel(),
      token: "",
      token_id: "",
      token_refreshed_at: 0,
      play_ref: "",
      play_key: "",
    };
  }

  function loadStoredAuth() {
    if (state.loaded && state.auth) return;
    let saved = null;
    try {
      saved = Host.storage.get(STORAGE_KEY);
    } catch (_) {
      saved = null;
    }
    if (saved && typeof saved === "string") {
      try {
        saved = JSON.parse(saved);
      } catch (_) {
        saved = null;
      }
    }
    if (saved && typeof saved === "object" && saved.device_key) {
      let changed = false;
      if (saved.identity_version !== IDENTITY_VERSION) {
        saved.identity_version = IDENTITY_VERSION;
        changed = true;
      }
      if (!saved.old_key) {
        saved.old_key = OLD_KEY_FALLBACK;
        changed = true;
      }
      if (!saved.phone_model) {
        saved.phone_model = randomPhoneModel();
        changed = true;
      }
      state.auth = saved;
      if (changed) saveStoredAuth(saved);
    } else {
      state.auth = createDeviceIdentity();
      saveStoredAuth(state.auth);
    }
    state.loaded = true;
  }

  function saveStoredAuth(authObj) {
    try {
      Host.storage.set(STORAGE_KEY, authObj);
    } catch (_) {}
  }

  function aesEncryptHex(plain, key16, iv16) {
    return Host.crypto
      .aesEncrypt({
        data: String(plain),
        dataEncoding: "utf8",
        key: key16,
        keyEncoding: "utf8",
        iv: iv16,
        ivEncoding: "utf8",
        mode: "cbc",
        padding: "pkcs7",
        outputEncoding: "hex",
      })
      .toUpperCase();
  }

  function aesDecryptHex(hexCipher, key16, iv16) {
    return Host.crypto.aesDecrypt({
      data: String(hexCipher || ""),
      dataEncoding: "hex",
      key: key16,
      keyEncoding: "utf8",
      iv: iv16,
      ivEncoding: "utf8",
      mode: "cbc",
      padding: "pkcs7",
      outputEncoding: "utf8",
    });
  }

  function rsaEncrypt(plain) {
    return Host.crypto.rsaEncrypt({
      data: String(plain),
      dataEncoding: "utf8",
      publicKey: RSA_PUB_PEM,
      padding: "pkcs1",
      outputEncoding: "base64",
    });
  }

  function rsaDecrypt(b64Cipher) {
    return Host.crypto.rsaDecrypt({
      data: String(b64Cipher),
      dataEncoding: "base64",
      privateKey: RSA_PRIV_PEM,
      padding: "pkcs1",
      outputEncoding: "utf8",
    });
  }

  function md5Upper(s) {
    return String(Host.crypto.md5(String(s || ""))).toUpperCase();
  }

  function buildSignedForm(auth, token, payload) {
    const ts = String(nowSec());
    const key16 = String(Host.crypto.randomBytes(8, "hex"));
    const iv16 = String(Host.crypto.randomBytes(8, "hex"));
    const reqKey = aesEncryptHex(JSON.stringify(payload || {}), key16, iv16);
    const encKeys = rsaEncrypt(JSON.stringify({ key: key16, iv: iv16 }));
    const form = {
      token_id: "",
      token: String(token || ""),
      phone_type: "1",
      request_key: reqKey,
      app_id: "1",
      time: ts,
      keys: encKeys,
      phone_model: auth.phone_model,
      ad_version: "1",
    };
    const sigRaw =
      "token_id=" +
      (form.token_id || "") +
      ",token=" +
      (form.token || "") +
      ",phone_type=" +
      form.phone_type +
      ",request_key=" +
      form.request_key +
      ",app_id=" +
      form.app_id +
      ",time=" +
      form.time +
      ",keys=" +
      form.keys +
      SIGN_SALT;
    form.signature = md5Upper(sigRaw);
    return form;
  }

  function encodeForm(obj) {
    const parts = [];
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      parts.push(Host.codec.urlEncode(k) + "=" + Host.codec.urlEncode(String(obj[k] == null ? "" : obj[k])));
    }
    return parts.join("&");
  }

  function buildHeaders(ctx) {
    const h = {
      "User-Agent": "okhttp/3.12.0",
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      Ver: VER,
      Version: VERSION,
      "api-ver": VER,
      PackageName: PKG,
      code: CODE,
      lang: "zh_cn",
      "Cache-Control": "no-cache",
      Referer: ctx.siteUrl,
    };
    if (ctx.auth && ctx.auth.device_id) {
      h.deviceId = ctx.auth.device_id;
    }
    return h;
  }

  function isAccountError(err) {
    const msg = String((err && err.message) || err || "");
    return /登录状态已失效|token[\w.]*\s*不能为空|重新打开\s*App|重新.*登录|非官方渠道|账号.*(禁用|异常|封)/i.test(msg);
  }

  async function postEncrypted(ctx, path, formObj) {
    const res = await Host.http.post(ctx.siteUrl + path, encodeForm(formObj), {
      headers: buildHeaders(ctx),
      timeout: 15,
      insecureTls: true,
    });
    const txt = (res && (res.bodyText || res.body)) || "";
    let data;
    try {
      data = JSON.parse(txt);
    } catch (_) {
      throw new Error("瓜子接口响应解析失败 (" + (res ? res.status : 0) + ") " + path);
    }
    if (data && Object.prototype.hasOwnProperty.call(data, "code") && Number(data.code) !== 200) {
      throw new Error("瓜子接口失败 " + path + ": " + (data.msg || (res ? res.status : 0)));
    }
    const payload = data && data.data;
    if (!payload || !payload.keys || !payload.response_key) {
      throw new Error("瓜子接口无数据: " + path);
    }
    const kPair = JSON.parse(rsaDecrypt(payload.keys));
    return JSON.parse(aesDecryptHex(payload.response_key, kPair.key, kPair.iv));
  }

  function applyAuthToken(ctx, resp, persist) {
    if (!resp || !resp.token) {
      throw new Error("瓜子认证未返回 token");
    }
    ctx.auth.token = String(resp.token || "");
    ctx.auth.token_id = String(resp.app_user_id || ctx.auth.token_id || "");
    ctx.auth.token_refreshed_at = nowSec();
    if (persist) saveStoredAuth(ctx.auth);
    return true;
  }

  async function trySignInOrUp(ctx, persist) {
    try {
      const r = await postEncrypted(
        ctx,
        "/App/Authentication/Device/signIn",
        buildSignedForm(ctx.auth, "", { new_key: ctx.auth.device_key, old_key: ctx.auth.old_key })
      );
      return applyAuthToken(ctx, r, persist);
    } catch (_) {
      const r2 = await postEncrypted(
        ctx,
        "/App/Authentication/Device/signUp",
        buildSignedForm(ctx.auth, "", { new_key: ctx.auth.device_key, old_key: ctx.auth.old_key, code: "" })
      );
      return applyAuthToken(ctx, r2, persist);
    }
  }

  async function authenticateAllHosts(ctx, persist) {
    let lastErr = null;
    const startIdx = ctx.hostIndex || 0;
    for (let i = 0; i < ctx.apiHosts.length; i++) {
      ctx.hostIndex = (startIdx + i) % ctx.apiHosts.length;
      ctx.siteUrl = ctx.apiHosts[ctx.hostIndex];
      try {
        return await trySignInOrUp(ctx, persist);
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error("瓜子登录失败");
  }

  async function ensureAuth(ctx, force, persist) {
    if (ctx.registrationPromise) {
      await ctx.registrationPromise;
    }
    const now = nowSec();
    if (ctx.auth.token && !force && now - Number(ctx.auth.token_refreshed_at || 0) < TOKEN_TTL_SEC) {
      return true;
    }
    if (ctx.auth.token) {
      try {
        const r = await postEncrypted(
          ctx,
          "/App/Authentication/Authenticator/refresh",
          buildSignedForm(ctx.auth, ctx.auth.token || "", {})
        );
        return applyAuthToken(ctx, r, persist);
      } catch (_) {}
    }
    return authenticateAllHosts(ctx, persist);
  }

  async function registerFreshIdentity() {
    if (!state.registrationPromise) {
      const p = (async function () {
        const tempCtx = {
          apiHosts: state.apiHosts,
          siteUrl: state.apiHosts[0],
          hostIndex: 0,
          auth: createDeviceIdentity(),
          registrationPromise: null,
        };
        await ensureAuth(tempCtx, false, false);
        state.auth = tempCtx.auth;
        state.hostIndex = tempCtx.hostIndex;
        state.siteUrl = tempCtx.siteUrl;
        state.mediaVerifiedAt = 0;
        state.mediaVerifiedDeviceKey = "";
        saveStoredAuth(state.auth);
        return true;
      })();
      state.registrationPromise = p;
      p.finally(function () {
        if (state.registrationPromise === p) state.registrationPromise = null;
      }).catch(function () {});
    }
    return state.registrationPromise;
  }

  async function apiCall(ctx, path, payload, opts) {
    const o = opts || {};
    if (path.indexOf("/App/Authentication/") !== 0) {
      await ensureAuth(ctx, false, ctx === state);
    }
    let reqPayload = payload;
    const runOnce = async function () {
      let lastErr = null;
      const baseIdx = ctx.hostIndex || 0;
      for (let i = 0; i < ctx.apiHosts.length; i++) {
        ctx.hostIndex = (baseIdx + i) % ctx.apiHosts.length;
        ctx.siteUrl = ctx.apiHosts[ctx.hostIndex];
        try {
          return await postEncrypted(ctx, path, buildSignedForm(ctx.auth, ctx.auth.token || "", reqPayload));
        } catch (e) {
          if (isAccountError(e)) throw e;
          lastErr = e;
        }
      }
      throw new Error("瓜子接口请求失败: " + ((lastErr && lastErr.message) || path));
    };

    try {
      return await runOnce();
    } catch (err) {
      if (o.recover === false || !isAccountError(err) || ctx !== state) {
        throw err;
      }
      await registerFreshIdentity();
      if (path === "/App/IndexPlay/playInfo") {
        reqPayload = Object.assign({}, payload, {
          token_id: state.auth.token_id || "",
          token: state.auth.token || "",
          mobile_time: nowSec(),
        });
      }
      return await runOnce();
    }
  }

  function defaultSub(catId) {
    const id = String(catId || "");
    if (id === "1") return "5";
    if (id === "2") return "12";
    if (id === "3") return "30";
    if (id === "4") return "22";
    return "";
  }

  function kindForCategory(catId) {
    const id = String(catId || "");
    if (id === "1") return "movie";
    if (id === "2" || id === "64") return "series";
    if (id === "3" || id === "74") return "anime";
    if (id === "4") return "variety";
    return "other";
  }

  function normalizeVodItem(row, catId) {
    if (!row || !row.vod_id || !row.vod_name) return null;
    const remark = row.vod_scroe || row.vod_score || row.vod_continu || "";
    return {
      vodId: String(row.vod_id),
      title: String(row.vod_name).trim(),
      poster: row.vod_pic ? String(row.vod_pic).trim() : null,
      remark: remark ? String(remark).trim() : null,
      kind: catId ? kindForCategory(catId) : null,
    };
  }

  function mapVodList(list, catId) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const item = normalizeVodItem(list[i], catId);
      if (item) out.push(item);
    }
    return out;
  }

  function buildCategories() {
    return CATEGORIES.map(function (c) {
      const cat = { id: c.id, name: c.name };
      if (c.sub) {
        const opts = [{ value: "", label: "全部" }];
        c.sub.split(",").forEach(function (pair) {
          const idx = pair.indexOf(":");
          if (idx > 0) {
            opts.push({
              value: pair.slice(idx + 1).trim(),
              label: pair.slice(0, idx).trim(),
            });
          }
        });
        cat.filters = [{ key: "sub", name: "类型", options: opts, defaultValue: "" }];
      }
      return cat;
    });
  }

  function parsePlayParam(raw) {
    const out = {};
    const first = String(raw || "").split("||")[0];
    const parts = first.split("&");
    for (let i = 0; i < parts.length; i++) {
      const eq = parts[i].indexOf("=");
      if (eq > 0) {
        out[parts[i].slice(0, eq)] = parts[i].slice(eq + 1);
      }
    }
    return out;
  }

  function extractUrlTtlSec(url) {
    const seg = String(url || "").split("/")[4] || "";
    if (!/^\d{14}$/.test(seg)) return null;
    const iso =
      seg.slice(0, 4) +
      "-" +
      seg.slice(4, 6) +
      "-" +
      seg.slice(6, 8) +
      "T" +
      seg.slice(8, 10) +
      ":" +
      seg.slice(10, 12) +
      ":" +
      seg.slice(12, 14) +
      "+08:00";
    const ms = Date.parse(iso);
    return Number.isFinite(ms) ? Math.round((ms - Date.now()) / 1000) : null;
  }

  async function fetchPlayHeader(ctx) {
    if (ctx.auth.play_ref && nowSec() - Number(ctx.playRefLoadedAt || 0) < 300) {
      return { ref: ctx.auth.play_ref, key: ctx.auth.play_key || "" };
    }
    try {
      const info = await apiCall(ctx, "/App/UserInfo/getUserInfo", {});
      const ref = String((info && info.playRef) || "").trim();
      if (/^https?:\/\//i.test(ref)) ctx.auth.play_ref = ref;
      ctx.auth.play_key = String((info && info.playKey) || "");
      ctx.playRefLoadedAt = nowSec();
      if (ctx === state) saveStoredAuth(ctx.auth);
    } catch (_) {}
    return { ref: ctx.auth.play_ref || ctx.siteUrl, key: ctx.auth.play_key || "" };
  }

  async function probePlayUrlStatus(url, headers) {
    try {
      const probeHeaders = Object.assign({}, headers, { Range: "bytes=0-1023" });
      const res = await Host.http.get(url, {
        headers: probeHeaders,
        timeout: 10,
        maxRedirects: 5,
        insecureTls: true,
      });
      return Number((res && res.status) || 0);
    } catch (_) {
      return 0;
    }
  }

  async function resolveFromContext(ctx, playParams, resList) {
    const pk = await fetchPlayHeader(ctx);
    const ref = pk.ref || "http://WJiZxLXA2.com/";
    const headers = {
      "User-Agent": "Lavf/57.83.100",
      Referer: ref,
      Origin: stripTrailingSlash(ref),
    };
    let poisoned = false;
    let accountErr = false;

    for (let r = 0; r < resList.length; r++) {
      const resName = resList[r];
      for (let attempt = 0; attempt < SHOW_ONE_ATTEMPTS; attempt++) {
        try {
          const req = Object.assign({}, playParams, { resolution: resName });
          const one = await apiCall(ctx, "/App/Resource/VurlDetail/showOne", req, { recover: false });
          const rawUrl = String((one && (one.url || one.play_url || one.m3u8_url)) || "").trim();
          const finalUrl = rawUrl.slice(-10) === "index.m3u8" ? rawUrl + pk.key : rawUrl;
          if (!/^https?:\/\//i.test(finalUrl)) break;

          const ttl = extractUrlTtlSec(finalUrl);
          if (ttl !== null && ttl < URL_MIN_TTL_SEC) {
            poisoned = true;
          } else {
            const recentlyVerified =
              ctx.mediaVerifiedDeviceKey === ctx.auth.device_key && Date.now() - ctx.mediaVerifiedAt < 1800000;
            if (ttl !== null && recentlyVerified) {
              return { playable: { url: finalUrl, headers: headers, resolution: resName, verified: true }, poisoned: poisoned, accountError: accountErr };
            }
            const status = await probePlayUrlStatus(finalUrl, headers);
            if (status === 200 || status === 206) {
              ctx.mediaVerifiedAt = Date.now();
              ctx.mediaVerifiedDeviceKey = ctx.auth.device_key;
              return { playable: { url: finalUrl, headers: headers, resolution: resName, verified: true }, poisoned: poisoned, accountError: accountErr };
            }
            if (status === 0 && !poisoned) {
              return { playable: { url: finalUrl, headers: headers, resolution: resName, verified: false }, poisoned: poisoned, accountError: accountErr };
            }
            if (status === 401 || status === 403) {
              poisoned = true;
            }
          }
        } catch (err) {
          if (isAccountError(err)) {
            accountErr = true;
            break;
          }
        }
        rotateHost();
        if (ctx !== state) {
          ctx.hostIndex = (ctx.hostIndex + 1) % ctx.apiHosts.length;
          ctx.siteUrl = ctx.apiHosts[ctx.hostIndex];
        }
        Host.time.sleep(120 + attempt * 80);
      }
      if (accountErr) break;
    }

    return { playable: null, poisoned: poisoned, accountError: accountErr };
  }

  async function recoverAndResolve(playParams, resList, failedDeviceKey) {
    if (state.auth.device_key !== failedDeviceKey) {
      const retry = await resolveFromContext(state, playParams, resList);
      if (retry.playable) return retry.playable;
    }
    if (!state.guestRecoveryPromise) {
      const p = (async function () {
        for (let i = 0; i < GUEST_RECOVERY_ATTEMPTS; i++) {
          try {
            const tmp = {
              apiHosts: state.apiHosts,
              siteUrl: state.apiHosts[0],
              hostIndex: 0,
              auth: createDeviceIdentity(),
              registrationPromise: null,
              playRefLoadedAt: 0,
              mediaVerifiedAt: 0,
              mediaVerifiedDeviceKey: "",
            };
            await ensureAuth(tmp, false, false);
            const resolved = await resolveFromContext(tmp, playParams, resList);
            if (!resolved.playable) continue;
            if (resolved.playable.verified) {
              tmp.auth.last_media_ok_at = nowSec();
              state.auth = tmp.auth;
              state.hostIndex = tmp.hostIndex;
              state.siteUrl = tmp.siteUrl;
              state.mediaVerifiedAt = tmp.mediaVerifiedAt;
              state.mediaVerifiedDeviceKey = tmp.mediaVerifiedDeviceKey;
              saveStoredAuth(state.auth);
            }
            return { paramsKey: JSON.stringify(playParams), playable: resolved.playable };
          } catch (_) {}
        }
        return null;
      })();
      state.guestRecoveryPromise = p;
      p.finally(function () {
        if (state.guestRecoveryPromise === p) state.guestRecoveryPromise = null;
      }).catch(function () {});
    }
    const rec = await state.guestRecoveryPromise;
    if (!rec) return null;
    if (rec.paramsKey === JSON.stringify(playParams)) return rec.playable;
    const direct = await resolveFromContext(state, playParams, resList);
    return direct.playable;
  }

  globalThis.KinovoxVod = {
    async home(payload) {
      configureHosts(payload && payload.config);
      loadStoredAuth();
      await ensureAuth(state, false, true);
      const res = await apiCall(state, "/App/IndexList/index", { ns: "", nt: nowSec(), pid: "1" });
      const blocks = Array.isArray(res && res.list) ? res.list : [];
      const featured = [];
      const seen = Object.create(null);
      for (let i = 1; i < blocks.length; i++) {
        const items = mapVodList(blocks[i] && blocks[i].list, null);
        for (let j = 0; j < items.length; j++) {
          if (!seen[items[j].vodId]) {
            seen[items[j].vodId] = true;
            featured.push(items[j]);
          }
        }
      }
      return {
        categories: buildCategories(),
        featured: featured,
      };
    },

    async category(payload) {
      configureHosts(payload && payload.config);
      loadStoredAuth();
      await ensureAuth(state, false, true);
      const catId = String((payload && payload.categoryId) || "1");
      const pg = Math.max(1, parseInt(payload && payload.page, 10) || 1);
      const filters = (payload && payload.filters) || {};
      const req = {
        area: filters.area || "0",
        sub: String(filters.sub || filters.class || defaultSub(catId)),
        year: filters.year || "0",
        pageSize: String(PAGE_SIZE),
        sort: filters.sort || "d_id",
        page: String(pg),
        tid: catId,
      };
      const res = await apiCall(state, "/App/IndexList/indexList", req);
      const items = mapVodList(res && res.list, catId);
      return {
        items: items,
        page: pg,
        hasMore: items.length >= PAGE_SIZE,
      };
    },

    async search(payload) {
      configureHosts(payload && payload.config);
      loadStoredAuth();
      await ensureAuth(state, false, true);
      const kw = String((payload && payload.keyword) || "").trim();
      const pg = Math.max(1, parseInt(payload && payload.page, 10) || 1);
      if (!kw || pg > 1) return { items: [], page: pg, hasMore: false };
      const res = await apiCall(state, "/App/Index/findMoreVod", {
        keywords: kw,
        ns: "",
        nt: nowSec(),
        order_val: "1",
      });
      return {
        items: mapVodList(res && res.list, null),
        page: pg,
        hasMore: false,
      };
    },

    async detail(payload) {
      configureHosts(payload && payload.config);
      loadStoredAuth();
      await ensureAuth(state, false, true);
      const rawId = String((payload && payload.vodId) || "").split("|")[0].trim();
      if (!rawId) Host.raise("NOT_FOUND", "瓜子缺少影片 ID");

      const infoRes = await apiCall(state, "/App/IndexPlay/playInfo", {
        token_id: state.auth.token_id || "",
        vod_id: rawId,
        mobile_time: nowSec(),
        token: state.auth.token || "",
      });
      const vod = (infoRes && infoRes.vodInfo) || {};
      if (!vod.vod_name) Host.raise("NOT_FOUND", "瓜子详情获取失败");

      const vurlRes = await apiCall(state, "/App/Resource/Vurl/show", {
        vurl_cloud_id: "2",
        vod_d_id: rawId,
      });
      const episodes = [];
      const rows = Array.isArray(vurlRes && vurlRes.list) ? vurlRes.list : [];
      for (let i = 0; i < rows.length; i++) {
        const g = rows[i] || {};
        const playMap = g.play || {};
        const title = String(g.title || "").trim() || "第" + (i + 1) + "集";
        let firstParam = "";
        const availRes = [];
        for (let r = 0; r < RESOLUTIONS.length; r++) {
          const resKey = RESOLUTIONS[r];
          const entry = playMap[resKey];
          if (!entry || String(entry.show_type || "") === "2") continue;
          const param = String(entry.param || "").trim();
          if (param) {
            availRes.push(resKey);
            if (!firstParam) firstParam = param;
          }
        }
        if (!firstParam) continue;
        episodes.push({
          episodeId: "ep_" + (i + 1),
          name: title,
          index: episodes.length,
          playData: availRes.length > 0 ? firstParam + "||" + availRes.join("@") : firstParam,
        });
      }

      return {
        vodId: rawId,
        title: String(vod.vod_name || "").trim(),
        poster: vod.vod_pic ? String(vod.vod_pic).trim() : null,
        year: vod.vod_year ? parseInt(vod.vod_year, 10) || null : null,
        actors: vod.vod_actor ? String(vod.vod_actor).split(/[,，/\s]+/).filter(Boolean) : [],
        directors: vod.vod_director ? String(vod.vod_director).split(/[,，/\s]+/).filter(Boolean) : [],
        synopsis: vod.vod_use_content ? String(vod.vod_use_content).trim() : null,
        sources: episodes.length > 0 ? [{ sourceId: "guazi", name: "瓜子秒播", episodes: episodes }] : [],
      };
    },

    async play(payload) {
      configureHosts(payload && payload.config);
      loadStoredAuth();
      await ensureAuth(state, false, true);
      const rawPlayData = String((payload && payload.playData) || "").trim();
      const params = parsePlayParam(rawPlayData);
      if (!params.vod_d_id || !params.vurl_id) {
        Host.raise("PARSE_ERROR", "瓜子播放参数错误");
      }
      delete params._client_ts;
      params.vod_id = params.vod_d_id;
      delete params.vod_d_id;
      params.type = "play";

      const resHint = String(rawPlayData.split("||")[1] || "").split("@");
      const seen = Object.create(null);
      const resList = [];
      resHint.concat([params.resolution]).forEach(function (r) {
        const s = String(r || "").trim();
        if (s && !seen[s]) {
          seen[s] = true;
          resList.push(s);
        }
      });
      resList.sort(function (a, b) {
        return (Number(b.replace(/\D/g, "")) || 0) - (Number(a.replace(/\D/g, "")) || 0);
      });
      if (resList.length === 0) resList.push("1080", "720", "480");

      const devKey = state.auth.device_key;
      const result = await resolveFromContext(state, params, resList);
      let playable = result.playable;
      if (!playable && (result.poisoned || result.accountError)) {
        playable = await recoverAndResolve(params, resList, devKey);
      }
      if (!playable) {
        Host.raise(
          "NO_STREAM",
          result.poisoned ? "瓜子接口连续返回过期或被拒绝的播放地址" : "瓜子播放地址为空"
        );
      }

      if (playable.verified && nowSec() - Number(state.auth.last_media_ok_at || 0) >= 1800) {
        state.auth.last_media_ok_at = nowSec();
        saveStoredAuth(state.auth);
      }

      const qNum = parseInt(String(playable.resolution || "").replace(/\D/g, ""), 10);
      return {
        streams: [
          {
            label: qNum ? qNum + "P" : "默认线路",
            quality: Number.isFinite(qNum) ? qNum : null,
            url: playable.url,
            userAgent: playable.headers["User-Agent"],
            headers: playable.headers,
            relay: "auto",
          },
        ],
      };
    },
  };
})();
