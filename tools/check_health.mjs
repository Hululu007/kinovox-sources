#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
let cheerio = null;
try {
  cheerio = require("cheerio");
} catch {
  // Optional: fallback without cheerio if unavailable locally
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const args = {
    manifest: path.join(ROOT, "manifest.json"),
    jsonOut: "",
    mdOut: "",
    concurrency: 6,
    timeoutMs: 15000,
    failOnBroken: false,
    classifyGeo: false,
    probeMedia: true,
    only: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--manifest" && argv[i + 1]) args.manifest = path.resolve(argv[++i]);
    else if (a === "--json-out" && argv[i + 1]) args.jsonOut = path.resolve(argv[++i]);
    else if (a === "--md-out" && argv[i + 1]) args.mdOut = path.resolve(argv[++i]);
    else if (a === "--concurrency" && argv[i + 1]) args.concurrency = Math.max(1, parseInt(argv[++i], 10) || 6);
    else if (a === "--timeout-ms" && argv[i + 1]) args.timeoutMs = Math.max(3000, parseInt(argv[++i], 10) || 15000);
    else if (a === "--fail-on-broken") args.failOnBroken = true;
    else if (a === "--classify-geo") args.classifyGeo = true;
    else if (a === "--no-probe-media") args.probeMedia = false;
    else if (a === "--only" && argv[i + 1]) {
      args.only = new Set(String(argv[++i]).split(",").map((s) => s.trim()).filter(Boolean));
    }
  }
  return args;
}

function toBuffer(input, enc = "utf8") {
  if (Buffer.isBuffer(input)) return input;
  if (input instanceof ArrayBuffer) return Buffer.from(input);
  if (ArrayBuffer.isView(input)) return Buffer.from(input.buffer, input.byteOffset, input.byteLength);
  if (Array.isArray(input)) return Buffer.from(input);
  const s = String(input ?? "");
  if (enc === "base64") return Buffer.from(s, "base64");
  if (enc === "base64url") return Buffer.from(s, "base64url");
  if (enc === "hex") return Buffer.from(s, "hex");
  return Buffer.from(s, "utf8");
}

function encodeOut(buf, enc = "utf8") {
  if (enc === "base64") return buf.toString("base64");
  if (enc === "base64url") return buf.toString("base64url");
  if (enc === "hex") return buf.toString("hex");
  if (enc === "bytes") return Array.from(buf);
  return buf.toString("utf8");
}

function htmlUnescape(str) {
  return String(str ?? "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
}

function extractBalancedJson(html, prefix) {
  const src = String(html ?? "");
  let start = 0;
  if (prefix) {
    const idx = src.indexOf(prefix);
    if (idx < 0) return null;
    start = idx + prefix.length;
  }
  while (start < src.length && src[start] !== "{" && src[start] !== "[") start++;
  if (start >= src.length) return null;
  const open = src[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inStr = false;
  let quote = "";
  let esc = false;
  for (let i = start; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === quote) inStr = false;
    } else {
      if (ch === '"' || ch === "'") {
        inStr = true;
        quote = ch;
      } else if (ch === open) depth++;
      else if (ch === close) {
        depth--;
        if (depth === 0) return src.slice(start, i + 1);
      }
    }
  }
  return null;
}

const aliDnsCache = new Map();

async function checkAliDns(hostname) {
  const host = String(hostname || "").trim().toLowerCase();
  if (!host) return { ok: false, ips: [], reason: "empty hostname" };
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    return { ok: true, ips: [host], reason: "ip-literal" };
  }
  if (aliDnsCache.has(host)) return aliDnsCache.get(host);
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(new Error("AliDNS timeout")), 5000);
  try {
    const resp = await fetch(`https://dns.alidns.com/resolve?name=${encodeURIComponent(host)}&type=A`, {
      headers: { Accept: "application/dns-json" },
      signal: ac.signal,
    });
    if (!resp.ok) {
      const res = { ok: false, ips: [], reason: `AliDNS HTTP ${resp.status}` };
      aliDnsCache.set(host, res);
      return res;
    }
    const data = await resp.json();
    const ips = Array.isArray(data?.Answer)
      ? data.Answer.filter((a) => a && a.type === 1 && a.data).map((a) => String(a.data))
      : [];
    const res = {
      ok: data?.Status === 0 && ips.length > 0,
      ips,
      reason: data?.Status === 0 ? (ips.length > 0 ? "ok" : "no A record") : `DNS Status ${data?.Status}`,
    };
    aliDnsCache.set(host, res);
    return res;
  } catch (err) {
    const res = { ok: false, ips: [], reason: (err && err.message ? err.message : String(err)).slice(0, 80) };
    aliDnsCache.set(host, res);
    return res;
  } finally {
    clearTimeout(timer);
  }
}

function makeHostShim(defaultTimeoutMs, telemetry) {
  const cacheMap = new Map();
  const storageMap = new Map();
  const cookieMap = new Map();
  const jarMap = new Map();

  async function doHttp(options) {
    const opts = options || {};
    let urlStr = String(opts.url || "");
    if (opts.params && typeof opts.params === "object") {
      const u = new URL(urlStr);
      for (const [k, v] of Object.entries(opts.params)) {
        if (v !== undefined && v !== null) u.searchParams.set(k, String(v));
      }
      urlStr = u.toString();
    }
    let hostname = "";
    try {
      hostname = new URL(urlStr).hostname;
    } catch {}
    const method = String(opts.method || "GET").toUpperCase();
    const headers = { ...(opts.headers || {}) };
    if (!Object.keys(headers).some((k) => k.toLowerCase() === "user-agent")) {
      headers["User-Agent"] = "okhttp/4.12.0";
    }
    if (opts.cookieJar && hostname && !Object.keys(headers).some((k) => k.toLowerCase() === "cookie")) {
      const hostJar = jarMap.get(hostname);
      if (hostJar && hostJar.size > 0) {
        headers.Cookie = Array.from(hostJar.entries())
          .map(([k, v]) => `${k}=${v}`)
          .join("; ");
      }
    }
    let body = opts.body;
    if (opts.json !== undefined) {
      body = JSON.stringify(opts.json);
      if (!Object.keys(headers).some((k) => k.toLowerCase() === "content-type")) {
        headers["Content-Type"] = "application/json";
      }
    } else if (opts.form && typeof opts.form === "object") {
      body = new URLSearchParams(Object.entries(opts.form).map(([k, v]) => [k, String(v)])).toString();
      if (!Object.keys(headers).some((k) => k.toLowerCase() === "content-type")) {
        headers["Content-Type"] = "application/x-www-form-urlencoded";
      }
    } else if (opts.bodyBase64) {
      body = Buffer.from(String(opts.bodyBase64), "base64");
    }

    const timeoutMs = opts.timeout ? Number(opts.timeout) * 1000 : defaultTimeoutMs;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(new Error(`timeout after ${timeoutMs}ms`)), timeoutMs);
    try {
      let resp;
      try {
        resp = await fetch(urlStr, {
          method,
          headers,
          body: method === "GET" || method === "HEAD" ? undefined : body,
          redirect: opts.followRedirects === false ? "manual" : "follow",
          signal: ac.signal,
        });
      } catch (fetchErr) {
        const message = fetchErr && fetchErr.message ? fetchErr.message : String(fetchErr);
        if (telemetry) telemetry.lastErrorOr403 = { hostname, status: 0, error: message.slice(0, 160) };
        return {
          ok: false,
          status: 0,
          statusCode: 0,
          url: urlStr,
          finalUrl: urlStr,
          headers: {},
          setCookieHeaders: [],
          body: "",
          bodyText: "",
          text: "",
          buffer: Buffer.alloc(0),
          json: null,
          error: message.slice(0, 160),
        };
      }
      if (telemetry) {
        if (resp.status >= 200 && resp.status < 300) {
          telemetry.hadHttp200 = true;
        } else if (resp.status === 403) {
          telemetry.lastErrorOr403 = { hostname, status: 403, error: "HTTP 403" };
        }
      }
      const arrBuf = await resp.arrayBuffer();
      const buf = Buffer.from(arrBuf);
      const text = buf.toString("utf8");
      const respHeaders = {};
      resp.headers.forEach((v, k) => {
        respHeaders[k.toLowerCase()] = v;
      });
      const setCookies = typeof resp.headers.getSetCookie === "function" ? resp.headers.getSetCookie() : [];
      if (opts.cookieJar && hostname && setCookies.length > 0) {
        let hostJar = jarMap.get(hostname);
        if (!hostJar) {
          hostJar = new Map();
          jarMap.set(hostname, hostJar);
        }
        for (const sc of setCookies) {
          const pair = String(sc || "").split(";")[0];
          const eqIdx = pair.indexOf("=");
          if (eqIdx > 0) {
            hostJar.set(pair.slice(0, eqIdx).trim(), pair.slice(eqIdx + 1).trim());
          }
        }
      }
      return {
        ok: resp.ok,
        status: resp.status,
        statusCode: resp.status,
        url: urlStr,
        finalUrl: resp.url || urlStr,
        headers: respHeaders,
        setCookieHeaders: setCookies,
        body: text,
        bodyText: text,
        bodyBase64: buf.toString("base64"),
        bytes: opts.responseType === "bytes" ? Array.from(buf) : undefined,
        json() {
          return JSON.parse(text);
        },
        header(name) {
          return respHeaders[String(name || "").toLowerCase()] ?? null;
        },
      };
    } catch (err) {
      if (telemetry) {
        telemetry.lastErrorOr403 = {
          hostname,
          status: 0,
          error: (err && err.message ? err.message : String(err)).replace(/\s+/g, " ").slice(0, 120),
        };
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  function snapshot($, el) {
    if (!el || !el.length) return null;
    const node = el.get(0);
    return {
      tag: (node && node.tagName ? node.tagName : "").toLowerCase(),
      text: el.text() || "",
      html: $.html(el) || "",
      attrs: (node && node.attribs) || {},
    };
  }

  function ensureCheerio() {
    if (!cheerio) throw new Error("cheerio is required for Host.html.*");
    return cheerio;
  }

  const host = {
    capabilities: {
      loginTransaction: false,
      loginChallengeProtocol: 0,
      credentialExposure: false,
      http: true,
      multipart: false,
      brotli: true,
      html: Boolean(cheerio),
      xml: false,
      crypto: true,
      aesCfb: true,
      aesOfb: true,
      des: true,
      rsa: true,
      rsaOaep: true,
      rsaSign: true,
      pbkdf2: true,
      sm4: false,
      codec: true,
      text: true,
      cache: true,
      require: false,
      runtime: false,
      danmaku: false,
      resolvers: false,
      localProxy: false,
      streamingRelay: false,
      cloudSession: false,
    },
    http: {
      request: doHttp,
      get: (url, opts = {}) => doHttp({ ...opts, url, method: "GET" }),
      post: (url, body, opts = {}) => doHttp({ ...opts, url, method: "POST", body }),
      head: (url, opts = {}) => doHttp({ ...opts, url, method: "HEAD" }),
      put: (url, body, opts = {}) => doHttp({ ...opts, url, method: "PUT", body }),
      patch: (url, body, opts = {}) => doHttp({ ...opts, url, method: "PATCH", body }),
      delete: (url, opts = {}) => doHttp({ ...opts, url, method: "DELETE" }),
      async batch(requests, concurrency = 4) {
        const out = new Array(requests.length);
        let idx = 0;
        const workers = Array.from({ length: Math.min(concurrency, requests.length) }, async () => {
          while (idx < requests.length) {
            const cur = idx++;
            try {
              const r = await doHttp(requests[cur]);
              out[cur] = { ok: true, response: r };
            } catch (err) {
              out[cur] = { ok: false, error: String(err) };
            }
          }
        });
        await Promise.all(workers);
        return out;
      },
    },
    html: {
      parse(html) {
        return String(html ?? "");
      },
      select(node, selector) {
        const html = typeof node === "string" ? node : node && node.html;
        const $ = ensureCheerio().load(String(html ?? ""));
        return $(selector).toArray().map((el) => snapshot($, $(el)));
      },
      nodeAttr(node, name) {
        if (!node || typeof node !== "object") return "";
        return node.attrs && node.attrs[name] ? node.attrs[name] : "";
      },
      nodeText(node) {
        if (!node) return "";
        if (typeof node === "string") return ensureCheerio().load(node).root().text() || "";
        return node.text || "";
      },
      selectQuery(html, selector) {
        const $ = ensureCheerio().load(String(html ?? ""));
        return snapshot($, $(selector).first());
      },
      selectAll(html, selector) {
        const $ = ensureCheerio().load(String(html ?? ""));
        return $(selector).toArray().map((el) => snapshot($, $(el)));
      },
      selectTexts(html, selector) {
        const $ = ensureCheerio().load(String(html ?? ""));
        return $(selector).toArray().map((el) => $(el).text() || "");
      },
      selectAttrs(html, selector, attrName) {
        const $ = ensureCheerio().load(String(html ?? ""));
        return $(selector).toArray().map((el) => $(el).attr(attrName) || "");
      },
      text(html, selector) {
        const $ = ensureCheerio().load(String(html ?? ""));
        return $(selector).first().text() || "";
      },
      attr(html, selector, attrName) {
        const $ = ensureCheerio().load(String(html ?? ""));
        const v = $(selector).first().attr(attrName);
        return v === undefined ? null : v;
      },
      rawHtml(html, selector) {
        const $ = ensureCheerio().load(String(html ?? ""));
        const el = $(selector).first();
        return el.length ? $.html(el) || "" : "";
      },
      pdfa(html, rule) {
        const $ = ensureCheerio().load(String(html ?? ""));
        const sel = String(rule || "").split("&&")[0].trim();
        return $(sel).toArray().map((el) => $.html($(el)) || "");
      },
      pdfh(html, rule) {
        const $ = ensureCheerio().load(String(html ?? ""));
        const parts = String(rule || "").split("&&");
        const sel = parts[0].trim();
        const attr = parts[1] ? parts[1].trim() : "Text";
        const el = sel ? $(sel).first() : $.root();
        if (!el.length) return "";
        if (attr === "Text") return el.text() || "";
        if (attr === "Html") return el.html() || "";
        return el.attr(attr) || "";
      },
      pd(html, rule, baseUrl = "") {
        const raw = host.html.pdfh(html, rule);
        return baseUrl ? host.text.resolveUrl(baseUrl, raw) : raw;
      },
    },
    crypto: {
      md5: (input) => crypto.createHash("md5").update(toBuffer(input)).digest("hex"),
      sha1: (input) => crypto.createHash("sha1").update(toBuffer(input)).digest("hex"),
      sha256: (input) => crypto.createHash("sha256").update(toBuffer(input)).digest("hex"),
      sha512: (input) => crypto.createHash("sha512").update(toBuffer(input)).digest("hex"),
      hmac: (algo, key, data) => crypto.createHmac(algo, toBuffer(key)).update(toBuffer(data)).digest("hex"),
      randomBytes: (len, outEnc = "hex") => encodeOut(crypto.randomBytes(len), outEnc),
      uuid: () => crypto.randomUUID(),
      base64Encode: (input) => toBuffer(input).toString("base64"),
      base64Decode: (input) => Buffer.from(String(input ?? ""), "base64").toString("utf8"),
      base64DecodeBytes: (input) => Array.from(Buffer.from(String(input ?? ""), "base64")),
      base64UrlEncode: (input) => toBuffer(input).toString("base64url"),
      base64UrlDecode: (input, outEnc = "utf8") => encodeOut(Buffer.from(String(input ?? ""), "base64url"), outEnc),
      hexEncode: (input) => toBuffer(input).toString("hex"),
      hexDecode: (input, outEnc = "utf8") => encodeOut(Buffer.from(String(input ?? ""), "hex"), outEnc),
      aesDecrypt(opts) {
        const key = toBuffer(opts.key, opts.keyEncoding || "utf8");
        const iv = opts.iv ? toBuffer(opts.iv, opts.ivEncoding || "utf8") : Buffer.alloc(0);
        const mode = (opts.mode || "cbc").toLowerCase();
        const algo = `aes-${key.length * 8}-${mode}`;
        const decipher = crypto.createDecipheriv(algo, key, mode === "ecb" ? null : iv);
        if (opts.padding === "none" || opts.padding === "zero") decipher.setAutoPadding(false);
        const out = Buffer.concat([decipher.update(toBuffer(opts.data, opts.dataEncoding || "base64")), decipher.final()]);
        return encodeOut(out, opts.outputEncoding || "utf8");
      },
      aesEncrypt(opts) {
        const key = toBuffer(opts.key, opts.keyEncoding || "utf8");
        const iv = opts.iv ? toBuffer(opts.iv, opts.ivEncoding || "utf8") : Buffer.alloc(0);
        const mode = (opts.mode || "cbc").toLowerCase();
        const algo = `aes-${key.length * 8}-${mode}`;
        const cipher = crypto.createCipheriv(algo, key, mode === "ecb" ? null : iv);
        if (opts.padding === "none" || opts.padding === "zero") cipher.setAutoPadding(false);
        const out = Buffer.concat([cipher.update(toBuffer(opts.data, opts.dataEncoding || "utf8")), cipher.final()]);
        return encodeOut(out, opts.outputEncoding || "base64");
      },
      rsaPublicDecrypt(opts) {
        const pem = opts.publicKey || opts.key;
        const pad = opts.padding === "oaep" ? crypto.constants.RSA_PKCS1_OAEP_PADDING : crypto.constants.RSA_PKCS1_PADDING;
        const out = crypto.publicDecrypt({ key: pem, padding: pad }, toBuffer(opts.data, opts.dataEncoding || "base64"));
        return encodeOut(out, opts.outputEncoding || "utf8");
      },
      rsaDecrypt(opts) {
        const pem = opts.privateKey || opts.key;
        const pad = opts.padding === "oaep" ? crypto.constants.RSA_PKCS1_OAEP_PADDING : crypto.constants.RSA_PKCS1_PADDING;
        const out = crypto.privateDecrypt({ key: pem, padding: pad }, toBuffer(opts.data, opts.dataEncoding || "base64"));
        return encodeOut(out, opts.outputEncoding || "utf8");
      },
      rsaEncrypt(opts) {
        const pem = opts.publicKey || opts.key;
        const pad = opts.padding === "oaep" ? crypto.constants.RSA_PKCS1_OAEP_PADDING : crypto.constants.RSA_PKCS1_PADDING;
        const out = crypto.publicEncrypt({ key: pem, padding: pad }, toBuffer(opts.data, opts.dataEncoding || "utf8"));
        return encodeOut(out, opts.outputEncoding || "base64");
      },
    },
    codec: {
      urlEncode: (s) => encodeURIComponent(String(s ?? "")),
      urlDecode: (s) => {
        try {
          return decodeURIComponent(String(s ?? ""));
        } catch {
          return String(s ?? "");
        }
      },
      decodeText: (input) => toBuffer(input).toString("utf8"),
      encodeText: (text) => Array.from(Buffer.from(String(text ?? ""), "utf8")),
      gzipDecompress: (input) => Array.from(zlib.gunzipSync(toBuffer(input))),
      zlibDecompress: (input) => Array.from(zlib.inflateSync(toBuffer(input))),
      deflateDecompress: (input) => Array.from(zlib.inflateRawSync(toBuffer(input))),
    },
    text: {
      extractJson: extractBalancedJson,
      between(str, left, right) {
        const s = String(str ?? "");
        const i = s.indexOf(left);
        if (i < 0) return null;
        const j = s.indexOf(right, i + left.length);
        if (j < 0) return null;
        return s.slice(i + left.length, j);
      },
      resolveUrl(base, rel) {
        try {
          return new URL(String(rel ?? ""), String(base ?? "")).toString();
        } catch {
          return String(rel ?? "");
        }
      },
      htmlUnescape,
      stripHtml: (html) => htmlUnescape(String(html ?? "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim(),
    },
    cache: {
      get: (k) => (cacheMap.has(k) ? cacheMap.get(k) : null),
      set: (k, v) => cacheMap.set(k, v),
      del: (k) => cacheMap.delete(k),
    },
    storage: {
      get: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      set: (k, v) => storageMap.set(k, v),
      del: (k) => storageMap.delete(k),
      keys: () => Array.from(storageMap.keys()),
    },
    session: {
      getCookieHeader: (id = "default") => cookieMap.get(id) || "",
      setCookieHeader: (id, v) => cookieMap.set(id, String(v ?? "")),
      seedTransactionCookies: () => {},
    },
    time: {
      nowMillis: () => Date.now(),
      sleep: (ms) => {
        const waitMs = Math.min(Math.max(0, Math.trunc(Number(ms) || 0)), 3000);
        if (waitMs > 0) {
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, waitMs);
        }
      },
    },
    cloud: {
      TEMP_DIR_NAME: "kinovox_temp",
      isLoggedIn: () => false,
      extractShares: (text) => {
        const raw = String(text || "");
        const out = [];
        const seen = new Set();
        const patterns = [
          ["quark", /https?:\/\/pan\.quark\.cn\/s\/([A-Za-z0-9]+)/gi],
          ["uc", /https?:\/\/drive\.uc\.cn\/s\/([A-Za-z0-9]+)/gi],
        ];
        for (const [provider, re] of patterns) {
          let m;
          while ((m = re.exec(raw)) !== null) {
            if (!seen.has(m[0])) {
              seen.add(m[0]);
              out.push({ provider, pwdId: m[1], passcode: "", url: m[0] });
            }
          }
        }
        return out;
      },
      resolveShareSources: async () => [],
      playShare: async () => ({ streams: [] }),
    },
    makeError(code, message) {
      const err = new Error(`[${code}] ${message}`);
      err.code = code;
      return err;
    },
    raise(code, message) {
      throw host.makeError(code, message);
    },
  };
  return host;
}

async function maybeClassifyGeoBlocked(item, result, telemetry, classifyGeo, err) {
  if (!classifyGeo || result.status !== "broken") return result;
  if (item.meta?.geoHint !== "CN") return result;
  if (err instanceof ReferenceError) return result;
  if (telemetry.hadHttp200 || !telemetry.lastErrorOr403) return result;

  const { hostname, error } = telemetry.lastErrorOr403;
  const dns = await checkAliDns(hostname);
  if (dns.ok) {
    return {
      ...result,
      status: "geo_blocked",
      message: `海外机房受限 (${error} @ ${hostname}，阿里DNS解析正常: ${dns.ips.slice(0, 2).join(", ")})`,
    };
  }
  return {
    ...result,
    message: `${result.message} [阿里DNS(${hostname}): ${dns.reason}]`,
  };
}

function validateMediaPayload(contentType, buf, expectSegment) {
  if (!buf || buf.length === 0) return "returned 0 bytes";
  const ct = String(contentType || "").split(";")[0].trim().toLowerCase();
  if (ct === "text/html" || ct === "application/xhtml+xml") {
    return `expected media stream, got Content-Type ${ct}`;
  }
  if (ct === "application/json" || ct === "text/xml" || ct === "application/xml") {
    return `expected media stream, got Content-Type ${ct}`;
  }
  const trimmed = buf.subarray(0, Math.min(buf.length, 512)).toString("utf8").trimStart().toLowerCase();
  if (
    trimmed.startsWith("<!doctype") ||
    trimmed.startsWith("<html") ||
    trimmed.startsWith("<head") ||
    trimmed.startsWith("<body") ||
    trimmed.startsWith("<script")
  ) {
    return "response body is an HTML page instead of media data";
  }
  if (trimmed.startsWith("<?xml")) {
    return "response body is XML instead of media data";
  }
  if (trimmed.startsWith("{") && trimmed.slice(1).trimStart().startsWith('"')) {
    return "response body is JSON instead of media data";
  }
  if (expectSegment && trimmed.startsWith("#extm3u")) {
    return "HLS segment URL returned an M3U8 playlist instead of binary media";
  }
  return null;
}

function extractM3u8NextUri(text, baseUrl) {
  const lines = String(text || "").split(/\r?\n/).map((l) => l.trim());
  let expectVariant = false;
  for (const line of lines) {
    if (line.startsWith("#EXT-X-STREAM-INF")) {
      expectVariant = true;
      continue;
    }
    if (expectVariant && line && !line.startsWith("#")) {
      try {
        return { isVariant: true, url: new URL(line, baseUrl).toString() };
      } catch {
        expectVariant = false;
      }
    }
  }
  for (const line of lines) {
    if (line.startsWith("#EXT-X-MAP:")) {
      const m = /URI="([^"]+)"/i.exec(line);
      if (m) {
        try {
          return { isVariant: false, url: new URL(m[1], baseUrl).toString() };
        } catch {}
      }
    }
    if (line && !line.startsWith("#")) {
      try {
        return { isVariant: false, url: new URL(line, baseUrl).toString() };
      } catch {}
    }
  }
  return null;
}

async function fetchMediaBytesLimited(url, range, headers, userAgent, timeoutMs, maxBytes) {
  const reqHeaders = { ...(headers || {}) };
  if (!Object.keys(reqHeaders).some((k) => k.toLowerCase() === "user-agent")) {
    reqHeaders["User-Agent"] = userAgent || "okhttp/4.12.0";
  }
  for (const k of Object.keys(reqHeaders)) {
    if (k.toLowerCase() === "range") delete reqHeaders[k];
  }
  if (range) reqHeaders.Range = range;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(new Error(`timeout after ${timeoutMs}ms`)), timeoutMs);
  try {
    const resp = await fetch(url, { headers: reqHeaders, redirect: "follow", signal: ac.signal });
    const ct = resp.headers.get("content-type") || "";
    const reader = resp.body ? resp.body.getReader() : null;
    const chunks = [];
    let total = 0;
    if (reader) {
      while (total < maxBytes) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        const slice = value.byteLength > maxBytes - total ? value.subarray(0, maxBytes - total) : value;
        chunks.push(Buffer.from(slice));
        total += slice.byteLength;
        if (total >= maxBytes) {
          try { await reader.cancel(); } catch {}
          break;
        }
      }
    }
    return { status: resp.status, ct, buf: Buffer.concat(chunks), finalUrl: resp.url || url };
  } finally {
    clearTimeout(timer);
  }
}

async function probeStreamMedia(url, headers, userAgent, timeoutMs) {
  try {
    const pathOnly = String(url || "").split(/[?#]/)[0].toLowerCase();
    const looksHls = /\.m3u8$/i.test(pathOnly) || (!/\.(ts|mp4|m4s|flv|mkv|webm|aac|mp3)$/i.test(pathOnly) && pathOnly.includes("m3u8"));
    let first = await fetchMediaBytesLimited(
      url,
      looksHls ? null : "bytes=0-65535",
      headers,
      userAgent,
      timeoutMs,
      looksHls ? 1024 * 1024 : 65536,
    );
    if (!looksHls && first.status === 416) {
      first = await fetchMediaBytesLimited(url, null, headers, userAgent, timeoutMs, 65536);
    }
    const textPrefix = first.buf.toString("utf8");
    if ((first.status === 200 || first.status === 206) && (looksHls || textPrefix.trimStart().startsWith("#EXTM3U"))) {
      let playlistUrl = first.finalUrl || url;
      let playlistBody = textPrefix;
      for (let hop = 0; hop < 2; hop++) {
        const next = extractM3u8NextUri(playlistBody, playlistUrl);
        if (!next) {
          return { ok: false, status: first.status, bytes: playlistBody.length, kind: "hls", error: "HLS playlist contains no segments" };
        }
        if (next.isVariant) {
          const variant = await fetchMediaBytesLimited(next.url, null, headers, userAgent, timeoutMs, 1024 * 1024);
          if (variant.status < 200 || variant.status >= 400) {
            return { ok: false, status: variant.status, bytes: 0, kind: "hls", error: `HLS variant HTTP ${variant.status}` };
          }
          playlistUrl = variant.finalUrl || next.url;
          playlistBody = variant.buf.toString("utf8");
        } else {
          const seg = await fetchMediaBytesLimited(next.url, "bytes=0-65535", headers, userAgent, timeoutMs, 65536);
          const payloadErr = seg.status < 200 || seg.status >= 300
            ? `segment HTTP ${seg.status}`
            : validateMediaPayload(seg.ct, seg.buf, true);
          return {
            ok: !payloadErr,
            status: seg.status,
            bytes: seg.buf.length,
            kind: "hls-segment",
            error: payloadErr,
          };
        }
      }
    }
    const payloadErr = first.status < 200 || first.status >= 300
      ? `media HTTP ${first.status}`
      : validateMediaPayload(first.ct, first.buf, false);
    return {
      ok: !payloadErr,
      status: first.status,
      bytes: first.buf.length,
      kind: looksHls ? "hls" : "media",
      error: payloadErr,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      bytes: 0,
      kind: "media",
      error: (err && err.message ? err.message : String(err)).slice(0, 140),
    };
  }
}

function isDirectMediaUrl(raw) {
  const pathOnly = String(raw || "").trim().split("#")[0].split("?")[0].toLowerCase();
  if (/\.(html?|php|asp|jsp)$/.test(pathOnly) || pathOnly.includes("/share/")) return false;
  return /\.(m3u8|mp4|flv|mkv|webm|ts|mov|m4s|mpd)$/.test(pathOnly) || pathOnly.includes("m3u8");
}

function pickCmsPlayUrl(videoItem) {
  const froms = String(videoItem?.vod_play_from || "").split("$$$");
  const groups = String(videoItem?.vod_play_url || "").split("$$$");
  const candidates = [];
  for (let i = 0; i < groups.length; i++) {
    const firstEp = String(groups[i] || "").split("#").map((s) => s.trim()).find(Boolean);
    if (!firstEp) continue;
    const dollarIdx = firstEp.indexOf("$");
    const u = (dollarIdx >= 0 ? firstEp.slice(dollarIdx + 1) : firstEp).trim();
    if (!/^https?:\/\//i.test(u)) continue;
    candidates.push({ from: (froms[i] || "").trim(), url: u });
  }
  const direct = candidates.find((c) => isDirectMediaUrl(c.url) || c.from.toLowerCase().includes("m3u8"));
  return (direct || candidates[0] || null)?.url || "";
}

async function probeItem(item, defaultTimeoutMs, classifyGeo = false, probeMedia = true) {
  const start = Date.now();
  const base = {
    id: item.id,
    name: item.name,
    driver: item.driver,
    geoHint: item.meta?.geoHint || "",
  };

  if (item.id === "quark-drive-js") {
    return { ...base, status: "skipped", durationMs: 0, categories: 0, featured: 0, message: "需要个人夸克 Cookie，跳过自动巡检" };
  }

  const telemetry = { hadHttp200: false, lastErrorOr403: null };

  try {
    if (item.driver === "cms" || item.driver === "t4") {
      let url = String(item.source?.url || "");
      if (!url) throw new Error("missing source.url");
      if (item.driver === "cms" && !url.includes("ac=")) {
        url += (url.includes("?") ? "&" : "?") + "ac=list";
      }
      let hostname = "";
      try {
        hostname = new URL(url).hostname;
      } catch {}
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(new Error(`timeout after ${defaultTimeoutMs}ms`)), defaultTimeoutMs);
      try {
        let resp;
        try {
          resp = await fetch(url, { headers: { "User-Agent": "okhttp/4.12.0" }, signal: ac.signal });
        } catch (fetchErr) {
          telemetry.lastErrorOr403 = {
            hostname,
            status: 0,
            error: (fetchErr && fetchErr.message ? fetchErr.message : String(fetchErr)).replace(/\s+/g, " ").slice(0, 120),
          };
          throw fetchErr;
        }
        if (resp.status >= 200 && resp.status < 300) {
          telemetry.hadHttp200 = true;
        } else if (resp.status === 403) {
          telemetry.lastErrorOr403 = { hostname, status: 403, error: "HTTP 403" };
        }
        const text = await resp.text();
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        let listCount = 0;
        let catCount = 0;
        if (text.trimStart().startsWith("{")) {
          const j = JSON.parse(text);
          listCount = Array.isArray(j.list) ? j.list.length : Array.isArray(j.data?.list) ? j.data.list.length : 0;
          catCount = Array.isArray(j.class) ? j.class.length : Array.isArray(j.filters) ? j.filters.length : 0;
        } else if (!text.includes("<rss")) {
          throw new Error("unexpected non-JSON/XML response");
        }
        if (listCount > 0 && probeMedia) {
          let detailUrl = String(item.source?.url || "");
          try {
            const du = new URL(detailUrl);
            du.searchParams.set("ac", "detail");
            du.searchParams.set("pg", "1");
            detailUrl = du.toString();
          } catch {}
          const dAc = new AbortController();
          const dTimer = setTimeout(() => dAc.abort(new Error(`timeout after ${defaultTimeoutMs}ms`)), defaultTimeoutMs);
          try {
            const dResp = await fetch(detailUrl, { headers: { "User-Agent": "okhttp/4.12.0" }, signal: dAc.signal });
            const dText = await dResp.text();
            let playUrl = "";
            if (dText.trimStart().startsWith("{")) {
              const dj = JSON.parse(dText);
              const firstVid = Array.isArray(dj.list) ? dj.list[0] : Array.isArray(dj.data?.list) ? dj.data.list[0] : null;
              playUrl = pickCmsPlayUrl(firstVid);
            }
            if (playUrl) {
              const probe = await probeStreamMedia(playUrl, item.network?.headers, item.network?.userAgent, defaultTimeoutMs);
              if (!probe.ok) {
                const brokenRes = {
                  ...base,
                  status: "broken",
                  durationMs: Date.now() - start,
                  categories: catCount,
                  featured: listCount,
                  message: `视频流探测失败 (${probe.kind}): ${probe.error}`,
                };
                return await maybeClassifyGeoBlocked(item, brokenRes, telemetry, classifyGeo, null);
              }
            }
          } finally {
            clearTimeout(dTimer);
          }
        }
        return {
          ...base,
          status: listCount > 0 || catCount > 0 ? "ok" : "warn",
          durationMs: Date.now() - start,
          categories: catCount,
          featured: listCount,
          message: listCount > 0 || catCount > 0 ? "OK" : "响应成功但列表为空",
        };
      } finally {
        clearTimeout(timer);
      }
    }

    if (item.driver === "script_js") {
      const url = String(item.source?.url || "");
      const prefix = "https://raw.githubusercontent.com/unifangg/kinovox-sources/main/";
      const rel = url.startsWith(prefix) ? url.slice(prefix.length) : `scripts/${item.id.replace(/-js$/, "")}.js`;
      const scriptPath = path.join(ROOT, rel);
      const code = fs.readFileSync(scriptPath, "utf8");

      const host = makeHostShim(defaultTimeoutMs, telemetry);
      const ctx = vm.createContext({
        Host: host,
        URL,
        URLSearchParams,
        TextEncoder,
        TextDecoder,
        atob: (s) => Buffer.from(String(s), "base64").toString("binary"),
        btoa: (s) => Buffer.from(String(s), "binary").toString("base64"),
        console: { log() {}, warn() {}, error() {} },
        setTimeout,
        clearTimeout,
      });
      ctx.globalThis = ctx;
      vm.runInContext(code, ctx, { filename: rel, timeout: 5000 });
      const isLiveCap = Array.isArray(item.capabilities) && item.capabilities.includes("live");
      if (isLiveCap && ctx.LiveParsePlugin) {
        const live = ctx.LiveParsePlugin;
        const cats = await live.getCategories({});
        const categories = Array.isArray(cats) ? cats.length : 0;
        const firstCat = cats && cats[0] ? String(cats[0].id || "") : "";
        const rooms = firstCat ? await live.getRooms({ categoryId: firstCat, id: firstCat, page: 1 }) : [];
        const featured = Array.isArray(rooms) ? rooms.length : 0;
        const firstRoom = Array.isArray(rooms) ? rooms[0] : null;
        let playback = "";
        let playHeaders = item.network?.headers;
        let playUa = item.network?.userAgent;
        if (firstRoom && typeof live.getPlayback === "function") {
          const cdns = await live.getPlayback({ roomId: firstRoom.roomId });
          const firstCdn = Array.isArray(cdns) ? cdns[0] : null;
          let qObj = firstCdn && Array.isArray(firstCdn.qualitys) ? firstCdn.qualitys[0] : null;
          if (qObj && !qObj.url && typeof live.refreshPlayback === "function") {
            qObj = await live.refreshPlayback({ roomId: firstRoom.roomId, quality: qObj });
          }
          playback = String(qObj?.url || "");
          if (qObj?.headers && typeof qObj.headers === "object") {
            playHeaders = { ...(playHeaders || {}), ...qObj.headers };
          }
          if (qObj?.userAgent) playUa = qObj.userAgent;
        }
        let mediaError = null;
        if (probeMedia && playback && /^https?:\/\//i.test(playback)) {
          const probe = await probeStreamMedia(playback, playHeaders, playUa, defaultTimeoutMs);
          if (!probe.ok) {
            mediaError = `视频流探测失败 (${probe.kind}): ${probe.error}`;
          }
        }
        const status = mediaError ? "broken" : (categories > 0 && featured > 0 && playback ? "ok" : "warn");
        const message = mediaError ? mediaError : (playback ? "OK" : "频道列表为空或未返回流地址");
        return { ...base, status, durationMs: Date.now() - start, categories, featured, message };
      }
      const driver = ctx.KinovoxVod;
      if (!driver || typeof driver.home !== "function") {
        throw new Error("KinovoxVod.home is missing");
      }
      const homeArg = Object.assign({}, item.config || {});
      const res = await driver.home(homeArg);
      const categories = Array.isArray(res?.categories) ? res.categories.length : 0;
      const featuredItems = Array.isArray(res?.featured) ? res.featured : [];
      const featured = featuredItems.length;
      if (featuredItems.some((item) => !item || typeof item.vodId !== "string" || typeof item.title !== "string")) {
        throw new Error("home.featured 必须是包含 vodId/title 的 Kinovox VodItem");
      }
      let playback = "";
      let playHeaders = item.network?.headers;
      let playUa = item.network?.userAgent;
      let authGatedPlay = false;
      const first = (Array.isArray(res?.featured) ? res.featured : Array.isArray(res?.list) ? res.list : [])[0];
      const vodId = first && (first.vodId || first.vod_id);
      if (vodId && typeof driver.detail === "function") {
        const detail = await driver.detail({ vodId, config: item.config || {} });
        const source = Array.isArray(detail?.sources) ? detail.sources[0] : null;
        const episode = source && Array.isArray(source.episodes) ? source.episodes[0] : null;
        const playData = String(episode?.playData || "");
        if (playData && typeof driver.play === "function") {
          let played = null;
          try {
            played = await driver.play({ vodId, sourceId: source.sourceId || "", episodeId: episode.episodeId || "", playData, config: item.config || {} });
          } catch (playErr) {
            const code = playErr && playErr.code ? String(playErr.code) : "";
            const msg = playErr && playErr.message ? String(playErr.message) : "";
            if ((code === "AUTH_REQUIRED" || msg.includes("[AUTH_REQUIRED]")) && item.auth?.loginUrl) {
              authGatedPlay = true;
            } else {
              throw playErr;
            }
          }
          const streamObj = Array.isArray(played?.streams) ? played.streams[0] : played;
          playback = String(streamObj?.url || "");
          if (streamObj?.headers && typeof streamObj.headers === "object") {
            playHeaders = { ...(playHeaders || {}), ...streamObj.headers };
          }
          if (streamObj?.userAgent) {
            playUa = streamObj.userAgent;
          }
          if (playback.startsWith("kinovox-proxy://") && typeof driver.proxy === "function") {
            const rest = playback.slice("kinovox-proxy://".length);
            const qPos = rest.indexOf("?");
            const proxyPath = qPos >= 0 ? rest.slice(0, qPos) : rest;
            const proxyQuery = qPos >= 0 ? rest.slice(qPos + 1) : "";
            const proxyParams = Object.fromEntries(new URLSearchParams(proxyQuery));
            const px = await driver.proxy({
              path: proxyPath,
              query: proxyQuery,
              params: proxyParams,
              headers: playHeaders || {},
              config: item.config || {},
            });
            if (px && px.status && Number(px.status) >= 400) {
              throw new Error(`proxy HTTP ${px.status}`);
            }
            if (px?.upstreamUrl) {
              playback = String(px.upstreamUrl);
              if (px.headers && typeof px.headers === "object") {
                playHeaders = { ...(playHeaders || {}), ...px.headers };
              }
            } else if (typeof px?.body === "string" && px.body.trimStart().startsWith("#EXTM3U")) {
              const next = extractM3u8NextUri(px.body, "http://127.0.0.1/");
              if (next?.url && /^https?:\/\//i.test(next.url)) {
                playback = next.url;
              }
            }
          }
        }
      }
      const playable = authGatedPlay || (/^https?:\/\//i.test(playback)
        && (/\.m3u8|\.mp4|\/provide\/vod|\/play|\/video|viewkey=|playlist/i.test(playback) || playback !== String(vodId)));
      const isCloudSource = Array.isArray(item.auth?.slots)
        && item.auth.slots.some((s) => String(s).toLowerCase().startsWith("cloud:"));
      const cloudDirectoryOk = isCloudSource && featured > 0 && !playback;
      let mediaError = null;
      if (!authGatedPlay && probeMedia && featured > 0 && playable && !isCloudSource && /^https?:\/\//i.test(playback)) {
        const probe = await probeStreamMedia(playback, playHeaders, playUa, defaultTimeoutMs);
        if (!probe.ok) {
          mediaError = `视频流探测失败 (${probe.kind}): ${probe.error}`;
        }
      }
      const status = mediaError
        ? "broken"
        : featured > 0 && (playable || cloudDirectoryOk)
          ? "ok"
          : categories > 0
            ? "warn"
            : "broken";
      const message = mediaError
        ? mediaError
        : authGatedPlay
          ? "OK (浏览/详情正常，播放需站点登录)"
          : cloudDirectoryOk
            ? "OK (网盘聚合目录正常，播放需个人网盘 Cookie)"
            : featured > 0 && playable
              ? "OK"
              : featured > 0
                ? "列表可解析，但详情没有可播放地址"
                : categories > 0
                  ? "仅返回分类，featured 为空"
                  : "categories 和 featured 均为空";
      const result = { ...base, status, durationMs: Date.now() - start, categories, featured, message };
      return await maybeClassifyGeoBlocked(item, result, telemetry, classifyGeo, null);
    }

    return { ...base, status: "skipped", durationMs: Date.now() - start, categories: 0, featured: 0, message: `unsupported driver: ${item.driver}` };
  } catch (err) {
    const result = {
      ...base,
      status: "broken",
      durationMs: Date.now() - start,
      categories: 0,
      featured: 0,
      message: (err && err.message ? err.message : String(err)).replace(/\s+/g, " ").slice(0, 220),
    };
    return await maybeClassifyGeoBlocked(item, result, telemetry, classifyGeo, err);
  }
}

function buildMarkdown(report) {
  const { summary, results, generatedAt } = report;
  const broken = results.filter((r) => r.status === "broken");
  const geoBlocked = results.filter((r) => r.status === "geo_blocked");
  const warned = results.filter((r) => r.status === "warn");
  const ok = results.filter((r) => r.status === "ok");
  const skipped = results.filter((r) => r.status === "skipped");

  const geoSummaryPart = summary.geoBlocked > 0 ? ` ｜ 海外机房受限: **${summary.geoBlocked}**` : "";
  const lines = [
    `# Kinovox 源健康巡检报告`,
    ``,
    `- 生成时间 (UTC): \`${generatedAt}\``,
    `- 总计: **${summary.total}** ｜ 正常: **${summary.ok}**${geoSummaryPart} ｜ 警告(空列表): **${summary.warn}** ｜ 失效: **${summary.broken}** ｜ 跳过: **${summary.skipped}**`,
    ``,
  ];

  if (broken.length > 0) {
    lines.push(`## ❌ 失效 / 异常源 (${broken.length})`, ``);
    lines.push(`| 名称 | ID | 驱动 | 地区提示 | 耗时 | 失败原因 |`);
    lines.push(`| :--- | :--- | :--- | :--- | ---: | :--- |`);
    for (const r of broken) {
      lines.push(`| ${r.name} | \`${r.id}\` | \`${r.driver}\` | ${r.geoHint || "-"} | ${r.durationMs}ms | ${r.message.replace(/\|/g, "/")} |`);
    }
    lines.push(``);
  }

  if (geoBlocked.length > 0) {
    lines.push(`## 🌐 海外机房受限 — 国内通常可用 (${geoBlocked.length})`, ``);
    lines.push(`> 以下源设置了 \`geoHint: CN\`，在海外机房返回 HTTP 403 或连接阻断，但经阿里 DNS (DoH) 验证域名解析正常；未计入失效报警，建议本地网络二次确认。`, ``);
    lines.push(`| 名称 | ID | 地区提示 | 耗时 | 检测详情 |`);
    lines.push(`| :--- | :--- | :--- | ---: | :--- |`);
    for (const r of geoBlocked) {
      lines.push(`| ${r.name} | \`${r.id}\` | ${r.geoHint || "-"} | ${r.durationMs}ms | ${r.message.replace(/\|/g, "/")} |`);
    }
    lines.push(``);
  }

  if (warned.length > 0) {
    lines.push(`## ⚠️ 警告：首页推荐为空 (${warned.length})`, ``);
    lines.push(`| 名称 | ID | 分类数 | 耗时 | 说明 |`);
    lines.push(`| :--- | :--- | ---: | ---: | :--- |`);
    for (const r of warned) {
      lines.push(`| ${r.name} | \`${r.id}\` | ${r.categories} | ${r.durationMs}ms | ${r.message.replace(/\|/g, "/")} |`);
    }
    lines.push(``);
  }

  if (skipped.length > 0) {
    lines.push(`## ⏭️ 跳过 (${skipped.length})`, ``);
    for (const r of skipped) {
      lines.push(`- **${r.name}** (\`${r.id}\`): ${r.message}`);
    }
    lines.push(``);
  }

  lines.push(`<details><summary>✅ 正常源 (${ok.length})</summary>`, ``);
  lines.push(`| 名称 | ID | 分类数 | 推荐数 | 耗时 |`);
  lines.push(`| :--- | :--- | ---: | ---: | ---: |`);
  for (const r of ok) {
    lines.push(`| ${r.name} | \`${r.id}\` | ${r.categories} | ${r.featured} | ${r.durationMs}ms |`);
  }
  lines.push(``, `</details>`);
  return lines.join("\n");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const manifest = JSON.parse(fs.readFileSync(args.manifest, "utf8"));
  const items = args.only
    ? (manifest.items || []).filter((it) => args.only.has(it.id))
    : manifest.items || [];
  const results = new Array(items.length);

  let next = 0;
  const workers = Array.from({ length: Math.min(args.concurrency, items.length) }, async () => {
    while (next < items.length) {
      const idx = next++;
      results[idx] = await probeItem(items[idx], args.timeoutMs, args.classifyGeo, args.probeMedia);
      const r = results[idx];
      const tag =
        r.status === "ok"
          ? "OK  "
          : r.status === "geo_blocked"
            ? "GEO "
            : r.status === "warn"
              ? "WARN"
              : r.status === "skipped"
                ? "SKIP"
                : "FAIL";
      console.log(`[${tag}] ${r.name} (${r.id}) cat=${r.categories} feat=${r.featured} ${r.durationMs}ms - ${r.message}`);
    }
  });
  await Promise.all(workers);

  const summary = {
    total: results.length,
    ok: results.filter((r) => r.status === "ok").length,
    geoBlocked: results.filter((r) => r.status === "geo_blocked").length,
    warn: results.filter((r) => r.status === "warn").length,
    broken: results.filter((r) => r.status === "broken").length,
    skipped: results.filter((r) => r.status === "skipped").length,
  };
  const report = { generatedAt: new Date().toISOString(), summary, results };
  const md = buildMarkdown(report);

  if (args.jsonOut) {
    fs.mkdirSync(path.dirname(args.jsonOut), { recursive: true });
    fs.writeFileSync(args.jsonOut, JSON.stringify(report, null, 2), "utf8");
  }
  if (args.mdOut) {
    fs.mkdirSync(path.dirname(args.mdOut), { recursive: true });
    fs.writeFileSync(args.mdOut, md, "utf8");
  }

  console.log(`\nSummary: total=${summary.total} ok=${summary.ok} geo_blocked=${summary.geoBlocked} warn=${summary.warn} broken=${summary.broken} skipped=${summary.skipped}`);
  if (args.failOnBroken && summary.broken > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
