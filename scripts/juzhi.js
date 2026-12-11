// Ported from juzhi -> Kinovox script_js (QuickJS Sandbox)
(function () {
  async function _jz_hostHttpRequest(input) {
    var inner = (input && input.request && typeof input.request === "object") ? input.request : (input || {});
    var flat = {
      url: String(inner.url || ""),
      method: inner.method || "GET",
      headers: inner.headers || {},
      timeout: Math.max(5, Math.ceil((inner.timeoutMs || 15000) / 1000)),
      insecureTls: true
    };
    if (inner.bodyBase64 !== undefined) flat.bodyBase64 = inner.bodyBase64;
    else if (inner.body !== undefined) flat.body = inner.body;
    var res = await Host.http.request(flat);
    if (res && typeof res === "object") {
      if (res.status === undefined && res.statusCode !== undefined) res.status = res.statusCode;
    }
    return res;
  }

"use strict";
/* 橘汁视频 (gdsaj.hzhcbkj.cn) — LiveParse / AngelLive 纯 JS 插件
 * 由 TVBox/AVBox Python 站源 (橘汁视频修复版) 移植。站方 App 协议:
 *   注册/登录拿 token -> /api/v5/find/app/zone 用一级 RSA 公钥换二级公钥 ->
 *   业务接口走 protobuf + AES-256-ECB(SAFECODE) 封装 (_secure_map),
 *   请求头 publicParams 带二级 RSA 签名 + AES(SAFE) 双段签名。
 * 宿主无 AES/RSA/protobuf, 全部纯 JS 内嵌实现 (AES 移植自站源纯 Python 版,
 * RSA 用 BigInt 模幂 + PKCS#1 v1.5 填充, DER 公钥解析同站源)。
 * 二进制请求/响应走 Host.http 的 bodyBase64 通道 (宿主桥原生支持)。
 * 播放: 详情按线路分组分集, 线路按站源规则排序 (自建4K -> JD4K -> 超高清
 * -> 蓝光 -> 其他); 短剧模式一集一条 quality, 点选时逐线路兜底解析
 * (直链直接用, 否则 /api/proto/v5/videoUsableUrl 换真实地址)。
 */
const PLUGIN_ID = "juzhi";
const PLUGIN_VERSION = "1.0.1";
const LIVE_TYPE = "64";
const HOST_BASE = "https://gdsaj.hzhcbkj.cn";
const UA = "okhttp/3.12.1";
const PKG = "com.exxammpea.a1";
const VC = "3026";
const PUB1_B64 = "MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCr8SzZhjYy+rsya1K09t8d2K50pWFoBkgUqMpKOiW+3IEVKd4eTdvg9RSOjQ82kypL6R9BnsmrS1V8s4PVDwjQbUtYhTPPC9Hz16qY7rpD6m0d2vr09/UpWQ5uOy9PR0QTrsioveZ+DIe9jc3C+zBCu/kZSY/R8stwJoiitki3gwIDAQAB";
const SAFE_STR = "OC1A06E197EF10CF3F6058CA7A803B5E";
const PW_SAFE_STR = "11GK2we32144LO&hilUITB)FMd1khdaF";
const CERT_STR = "6457E81AF1F6D3BC229E33ED60F248A5######8350E6AAEC7A4D8A174377892B4364CFA2066B85~~~~~~" + PKG + ">>>+++" + VC;
const FALLBACK_CATS = [
  { id: "21", title: "电影" },
  { id: "22", title: "剧集" },
  { id: "25", title: "动漫" },
  { id: "26", title: "综艺" },
  { id: "27", title: "短剧" },
  { id: "28", title: "漫剧" }
];
// 站方暂无内容的分类先隐藏 (2026-11-17 实测: 27 短剧 / 28 漫剧 接口回空)
const HIDDEN_CAT_IDS = { "27": true, "28": true };

// ---------------- 字节 / UTF-8 / base64 ----------------
function utf8Bytes(str) {
  const out = [];
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    let cp = s.charCodeAt(i);
    if (cp < 0x80) { out.push(cp); continue; }
    if (cp < 0x800) { out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f)); continue; }
    if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < s.length) {
      const lo = s.charCodeAt(i + 1);
      if (lo >= 0xdc00 && lo <= 0xdfff) {
        cp = 0x10000 + ((cp - 0xd800) << 10) + (lo - 0xdc00);
        i++;
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
        continue;
      }
    }
    out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
  }
  return out;
}
function utf8Decode(bytes) {
  let out = "";
  let i = 0;
  const n = bytes.length;
  while (i < n) {
    const b0 = bytes[i];
    if (b0 < 0x80) { out += String.fromCharCode(b0); i += 1; continue; }
    let cp = -1, len = 0;
    if ((b0 & 0xe0) === 0xc0) { cp = b0 & 0x1f; len = 2; }
    else if ((b0 & 0xf0) === 0xe0) { cp = b0 & 0x0f; len = 3; }
    else if ((b0 & 0xf8) === 0xf0) { cp = b0 & 0x07; len = 4; }
    if (cp < 0 || i + len > n) { out += "�"; i += 1; continue; }
    let ok = true;
    for (let j = 1; j < len; j++) {
      const bj = bytes[i + j];
      if ((bj & 0xc0) !== 0x80) { ok = false; break; }
      cp = (cp << 6) | (bj & 0x3f);
    }
    if (!ok) { out += "�"; i += 1; continue; }
    i += len;
    if (cp < 0x10000) { out += String.fromCharCode(cp); }
    else {
      cp -= 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
  }
  return out;
}
const B64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const B64_REV = {};
for (let bi = 0; bi < 64; bi++) B64_REV[B64_ALPHABET.charAt(bi)] = bi;
function b64Encode(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64_ALPHABET.charAt(b0 >> 2);
    out += B64_ALPHABET.charAt(((b0 & 3) << 4) | (b1 >> 4));
    out += i + 1 < bytes.length ? B64_ALPHABET.charAt(((b1 & 15) << 2) | (b2 >> 6)) : "=";
    out += i + 2 < bytes.length ? B64_ALPHABET.charAt(b2 & 63) : "=";
  }
  return out;
}
function b64Decode(str) {
  const s = String(str || "").replace(/[^A-Za-z0-9+/=]/g, "");
  const out = [];
  for (let i = 0; i + 3 < s.length + 1 && i < s.length; i += 4) {
    const c0 = B64_REV[s.charAt(i)] || 0;
    const c1 = B64_REV[s.charAt(i + 1)] || 0;
    const e2 = s.charAt(i + 2), e3 = s.charAt(i + 3);
    const c2 = e2 === "=" ? 0 : (B64_REV[e2] || 0);
    const c3 = e3 === "=" ? 0 : (B64_REV[e3] || 0);
    out.push(((c0 << 2) | (c1 >> 4)) & 0xff);
    if (e2 !== "=") out.push((((c1 & 15) << 4) | (c2 >> 2)) & 0xff);
    if (e3 !== "=") out.push((((c2 & 3) << 6) | c3) & 0xff);
    if (e2 === "=" || e3 === "=") break;
  }
  return out;
}
function bytesToHex(bytes) {
  let s = "";
  bytes.forEach(function (b) { s += (b < 16 ? "0" : "") + b.toString(16); });
  return s;
}
function concatBytes() {
  const out = [];
  for (let i = 0; i < arguments.length; i++) {
    const a = arguments[i];
    for (let j = 0; j < a.length; j++) out.push(a[j]);
  }
  return out;
}
function pkcs7Pad(bytes, block) {
  const bs = block || 16;
  const n = bs - (bytes.length % bs);
  const out = bytes.slice();
  for (let i = 0; i < n; i++) out.push(n);
  return out;
}
function rndStr(k) {
  // 站源 _rnd: 从字母数字表无放回抽 k-1 个字符 + '=' 结尾
  const CH = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const pool = CH.split("");
  let out = "";
  for (let i = 0; i < k - 1 && pool.length; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    out += pool.splice(idx, 1)[0];
  }
  return out + "=";
}

// ---------------- 纯 JS AES (ECB 加密; 移植自站源纯 Python 实现) ----------------
const AES_SBOX = [
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16
];
function aesXtime(a) { return (a & 0x80) ? (((a << 1) ^ 0x1b) & 0xff) : ((a << 1) & 0xff); }
function aesMul(a, b) {
  let r = 0;
  while (b) {
    if (b & 1) r ^= a;
    a = aesXtime(a);
    b >>= 1;
  }
  return r;
}
function aesKeyExpansion(key) {
  const nk = key.length / 4;
  const nr = nk + 6;
  const w = [];
  for (let i = 0; i < nk; i++) w.push([key[4 * i], key[4 * i + 1], key[4 * i + 2], key[4 * i + 3]]);
  let rcon = 1;
  for (let i = nk; i < 4 * (nr + 1); i++) {
    let t = w[i - 1].slice();
    if (i % nk === 0) {
      t = [t[1], t[2], t[3], t[0]];
      t = t.map(function (b) { return AES_SBOX[b]; });
      t[0] ^= rcon;
      rcon = aesXtime(rcon);
    } else if (nk > 6 && i % nk === 4) {
      t = t.map(function (b) { return AES_SBOX[b]; });
    }
    const prev = w[i - nk];
    w.push([prev[0] ^ t[0], prev[1] ^ t[1], prev[2] ^ t[2], prev[3] ^ t[3]]);
  }
  return { w: w, nr: nr };
}
function aesEncryptBlock(block, w, nr) {
  const state = block.slice(0, 16);
  function addRoundKey(rnd) {
    for (let c = 0; c < 4; c++) {
      const kw = w[4 * rnd + c];
      for (let r = 0; r < 4; r++) state[r + 4 * c] ^= kw[r];
    }
  }
  function subBytes() { for (let i = 0; i < 16; i++) state[i] = AES_SBOX[state[i]]; }
  function shiftRows() {
    for (let r = 1; r < 4; r++) {
      const row = [state[r], state[r + 4], state[r + 8], state[r + 12]];
      for (let c = 0; c < 4; c++) state[r + 4 * c] = row[(c + r) % 4];
    }
  }
  function mixColumns() {
    for (let c = 0; c < 4; c++) {
      const a0 = state[4 * c], a1 = state[4 * c + 1], a2 = state[4 * c + 2], a3 = state[4 * c + 3];
      state[4 * c] = aesMul(a0, 2) ^ aesMul(a1, 3) ^ a2 ^ a3;
      state[4 * c + 1] = a0 ^ aesMul(a1, 2) ^ aesMul(a2, 3) ^ a3;
      state[4 * c + 2] = a0 ^ a1 ^ aesMul(a2, 2) ^ aesMul(a3, 3);
      state[4 * c + 3] = aesMul(a0, 3) ^ a1 ^ a2 ^ aesMul(a3, 2);
    }
  }
  addRoundKey(0);
  for (let rnd = 1; rnd < nr; rnd++) { subBytes(); shiftRows(); mixColumns(); addRoundKey(rnd); }
  subBytes(); shiftRows(); addRoundKey(nr);
  return state;
}
function aesEcbEncrypt(keyBytes, dataBytes) {
  const exp = aesKeyExpansion(keyBytes);
  const out = [];
  for (let i = 0; i < dataBytes.length; i += 16) {
    const enc = aesEncryptBlock(dataBytes.slice(i, i + 16), exp.w, exp.nr);
    for (let j = 0; j < 16; j++) out.push(enc[j]);
  }
  return out;
}
let _safecodeBytes = null;
function safecodeKey() {
  if (_safecodeBytes) return _safecodeBytes;
  const e = b64Encode(aesEcbEncrypt(utf8Bytes(PW_SAFE_STR), pkcs7Pad(utf8Bytes(CERT_STR))));
  const e2 = b64Encode(utf8Bytes(e));
  const sc = (e2.slice(0, 16) + e2.slice(e2.length - 16)).toUpperCase();
  _safecodeBytes = utf8Bytes(sc);
  return _safecodeBytes;
}

// ---------------- RSA (DER 解析 + PKCS#1 v1.5 加密, BigInt 模幂) ----------------
function derRead(buf, i) {
  const tag = buf[i]; i += 1;
  let ln = buf[i]; i += 1;
  if (ln & 0x80) {
    const n = ln & 0x7f;
    ln = 0;
    for (let j = 0; j < n; j++) ln = ln * 256 + buf[i + j];
    i += n;
  }
  return { tag: tag, val: buf.slice(i, i + ln), next: i + ln };
}
function bytesToBigInt(bytes) {
  let v = 0n;
  for (let i = 0; i < bytes.length; i++) v = (v << 8n) | BigInt(bytes[i]);
  return v;
}
function bigIntToBytes(v, k) {
  const out = new Array(k).fill(0);
  let x = v;
  for (let i = k - 1; i >= 0 && x > 0n; i--) { out[i] = Number(x & 0xffn); x >>= 8n; }
  return out;
}
function rsaParsePub(der) {
  const top = derRead(der, 0);
  if (top.tag !== 0x30) throw new Error("bad rsa key");
  const seq = top.val;
  const first = derRead(seq, 0);
  const second = derRead(seq, first.next);
  let rs;
  if (second.tag === 0x03) {
    const inner = second.val.slice(1);
    rs = derRead(inner, 0).val;
  } else if (second.tag === 0x30) {
    rs = second.val;
  } else {
    throw new Error("bad rsa key");
  }
  const nRead = derRead(rs, 0);
  const eRead = derRead(rs, nRead.next);
  const n = bytesToBigInt(nRead.val);
  const e = bytesToBigInt(eRead.val);
  const k = (n.toString(16).length + 1) >> 1;
  return { n: n, e: e, k: Math.max(k, nRead.val.length - (nRead.val[0] === 0 ? 1 : 0)) };
}
function rsaEncrypt(key, msgBytes) {
  const k = key.k;
  if (msgBytes.length > k - 11) throw new Error("data too long for RSA");
  const psLen = k - msgBytes.length - 3;
  const em = [0, 2];
  for (let i = 0; i < psLen; i++) {
    let b = 0;
    while (b === 0) b = Math.floor(Math.random() * 256);
    em.push(b);
  }
  em.push(0);
  for (let i = 0; i < msgBytes.length; i++) em.push(msgBytes[i]);
  let m = bytesToBigInt(em);
  let c = 1n, base = m % key.n, exp = key.e;
  while (exp > 0n) {
    if (exp & 1n) c = (c * base) % key.n;
    base = (base * base) % key.n;
    exp >>= 1n;
  }
  return bigIntToBytes(c, k);
}
const RSA1 = rsaParsePub(b64Decode(PUB1_B64));

// ---------------- protobuf 编解码 ----------------
function varintBytes(n) {
  const out = [];
  let v = n;
  while (true) {
    const x = v % 128;
    v = Math.floor(v / 128);
    if (v) out.push(x | 0x80);
    else { out.push(x); return out; }
  }
}
function pbFieldVarint(num, v) { return concatBytes(varintBytes((num << 3) | 0), varintBytes(v)); }
function pbFieldBytes(num, bytes) { return concatBytes(varintBytes((num << 3) | 2), varintBytes(bytes.length), bytes); }
function parsePb(buf) {
  const out = [];
  let i = 0;
  const n = buf.length;
  function readVarint() {
    let v = 0, sh = 0;
    while (i < n) {
      const x = buf[i]; i += 1;
      v += (x & 0x7f) * Math.pow(2, sh); sh += 7;
      if (!(x & 0x80)) break;
    }
    return v;
  }
  while (i < n) {
    const tag = readVarint();
    const fn = Math.floor(tag / 8), wt = tag % 8;
    if (fn === 0) break;
    if (wt === 0) out.push({ fn: fn, wt: wt, v: readVarint() });
    else if (wt === 2) { const ln = readVarint(); out.push({ fn: fn, wt: wt, v: buf.slice(i, i + ln) }); i += ln; }
    else if (wt === 5) { out.push({ fn: fn, wt: wt, v: buf.slice(i, i + 4) }); i += 4; }
    else if (wt === 1) { out.push({ fn: fn, wt: wt, v: buf.slice(i, i + 8) }); i += 8; }
    else i += 1;
  }
  return out;
}
function pbFirst(fields, fn, wt) {
  for (let i = 0; i < fields.length; i++) if (fields[i].fn === fn && fields[i].wt === wt) return fields[i].v;
  return null;
}


// ---------------- 基础工具 / Host.http ----------------
function lpThrow(code, message, context) {
  if (globalThis.Host && typeof Host.raise === "function") Host.raise(code, message, context || {});
  throw new Error(String(message || "unknown error"));
}
function cleanText(s) {
  if (s == null) return "";
  return String(s).replace(/ /g, " ").replace(/\s+/g, " ").replace(/\$/g, " ").replace(/#/g, " ").trim();
}
function payloadObj(payload) {
  if (!payload) return {};
  if (typeof payload === "string") {
    const t = payload.trim();
    if (t.charAt(0) === "{") { try { return JSON.parse(t); } catch (e) { return { value: t }; } }
    return { value: t };
  }
  return payload;
}
function pickScalar(v) {
  if (typeof v === "string" && v.trim() !== "") return v.trim();
  if (typeof v === "number" && isFinite(v)) return String(v);
  return "";
}
function pickStr(obj, keys) {
  for (let i = 0; i < keys.length; i++) {
    const s = pickScalar(obj[keys[i]]);
    if (s) return s;
  }
  return "";
}
function pickPage(obj) {
  const n = parseInt(pickStr(obj, ["page", "pageIndex", "pageNumber", "pg", "pageNo"]), 10);
  return isNaN(n) || n < 1 ? 1 : n;
}
function roomIdOf(obj) {
  let s = pickStr(obj, ["roomId", "room_id", "vodId", "vod_id"]);
  if (s) return s;
  if (typeof obj.id === "string" || typeof obj.id === "number") return pickScalar(obj.id);
  return pickStr(obj, ["value"]);
}
function md5Hex(str) {
  if (globalThis.Host && Host.crypto && typeof Host.crypto.md5 === "function") {
    return String(Host.crypto.md5(String(str))).toLowerCase();
  }
  lpThrow("HOST_UNAVAILABLE", "Host.crypto.md5 is not available", {});
  return "";
}
async function httpRequest(reqObj) {
  if (!globalThis.Host || !Host.http || typeof Host.http.request !== "function") {
    lpThrow("HOST_UNAVAILABLE", "Host.http.request is not available", {});
  }
  try {
    const res = await _jz_hostHttpRequest({
      platformId: PLUGIN_ID,
      authMode: "none",
      request: reqObj
    });
    if (!res) return { status: 0, text: "", b64: "" };
    const status = typeof res.status === "number" ? res.status : 0;
    let text = "";
    if (typeof res.bodyText === "string" && res.bodyText) text = res.bodyText;
    else if (typeof res.body === "string") text = res.body;
    const b64 = typeof res.bodyBase64 === "string" ? res.bodyBase64 : "";
    return { status: status, text: text, b64: b64 };
  } catch (e) {
    return { status: 0, text: "", b64: "" };
  }
}

// ---------------- 会话: 注册/登录 + zone 换二级公钥 ----------------
const _sess = { udid: "", token: "", rsa2: null, ready: false, tried: false, lastTry: 0 };
function sessUdid() {
  if (!_sess.udid) _sess.udid = md5Hex(String(Date.now())).slice(0, 16).toUpperCase();
  return _sess.udid;
}
async function doLogin() {
  const udid = sessUdid();
  const body = JSON.stringify({
    username: "tv_" + udid.slice(0, 10).toLowerCase(),
    password: md5Hex("tv" + udid),
    udid: udid
  });
  const headers = { "User-Agent": UA, "Content-Type": "application/json" };
  await httpRequest({ url: HOST_BASE + "/api/ex/v3/user/register", method: "POST", headers: headers, body: body, timeoutMs: 15000 });
  const r = await httpRequest({ url: HOST_BASE + "/api/ex/v3/user/login", method: "POST", headers: headers, body: body, timeoutMs: 15000 });
  let token = "";
  if (r.text) {
    try {
      const j = JSON.parse(r.text);
      const d = (j && j.data) || {};
      token = d.token || (d.user && d.user.token) || "";
    } catch (e) { /* 无 token 也继续, zone 不依赖 token */ }
  }
  _sess.token = token || "";
}
async function doZone() {
  const ts = Date.now();
  const rnd = rndStr(16);
  const sign = b64Encode(rsaEncrypt(RSA1, utf8Bytes(String(ts) + rnd)));
  const body = concatBytes(
    pbFieldVarint(1, ts),
    pbFieldBytes(2, utf8Bytes(sign)),
    pbFieldBytes(3, utf8Bytes(rnd)),
    pbFieldBytes(4, utf8Bytes(rnd)),
    pbFieldBytes(5, utf8Bytes(rnd))
  );
  const P = {
    plat: "tv", vOs: "16", _vOsCode: "36", vApp: VC, vName: "3.0.2.6", pkg: PKG,
    appName: "%E6%A9%98%E6%B1%81", udid: sessUdid(), uuid: sessUdid(), chid: "10000",
    androidID: sessUdid(), net: "1", young: 0, tenantId: "*", v: 1, device: 0,
    lang: "zh", country: "CN", cpu: "arm64-v8a"
  };
  const r = await httpRequest({
    url: HOST_BASE + "/api/v5/find/app/zone", method: "POST",
    headers: {
      "User-Agent": UA, "Content-Type": "application/x-protobuf",
      "Accept": "application/x-protobuf", "Cache-Control": "no-cache",
      "publicParams": JSON.stringify(P)
    },
    bodyBase64: b64Encode(body), timeoutMs: 15000
  });
  if (!r.b64) return false;
  const top = parsePb(b64Decode(r.b64));
  const inner = pbFirst(top, 3, 2);
  if (!inner) return false;
  const strs = {};
  parsePb(inner).forEach(function (f) { if (f.wt === 2) strs[f.fn] = utf8Decode(f.v); });
  const derB64 = (strs[1] || "") + (strs[2] || "") + (strs[4] || "") + (strs[5] || "");
  if (!derB64) return false;
  _sess.rsa2 = rsaParsePub(b64Decode(derB64));
  return true;
}
async function ensureSession() {
  if (_sess.ready) return true;
  const now = Date.now();
  if (_sess.tried && now - _sess.lastTry < 60000) return false;
  _sess.tried = true;
  _sess.lastTry = now;
  for (let i = 0; i < 3; i++) {
    try {
      await doLogin();
      if (await doZone() && _sess.rsa2) { _sess.ready = true; break; }
    } catch (e) { /* 站源逻辑: 失败重试, 不抛给宿主 */ }
  }
  return _sess.ready;
}
function hdrParams() {
  const ts = Date.now();
  const rnd = rndStr(16);
  const sig = b64Encode(rsaEncrypt(_sess.rsa2, utf8Bytes(String(ts) + rnd + VC)));
  const ao = b64Encode(aesEcbEncrypt(utf8Bytes(SAFE_STR), pkcs7Pad(utf8Bytes(String(ts) + rnd))));
  const udid = sessUdid();
  const J = {
    country: "CN", vName: "3.0.2.6", cpuId: "", young: 0, facturer: "OnePlus",
    pkg: PKG, uuid: udid, resolution: "1080x2256", mac: "02%3A00%3A00%3A00%3A00",
    sig: sig, abid: "7470", model: "PJX110", plat: "tv", udid: udid, dpi: "480",
    net: "1", lang: "zh", random_str: rnd, brand: "OnePlus", timestamp: ts,
    density: "3.0", appName: "%E6%A9%98%E6%B1%81", cpu: "arm64-v8a", chid: "10000",
    carrier: "%E8%81%94%E9%80%9A", sig2: ao.slice(0, 8), v: 1, sig3: ao.slice(8),
    tenantId: "*", _vOsCode: "36", vOs: "16", vApp: VC, device: 0, androidID: udid
  };
  const h = {
    "User-Agent": UA, "Accept": "application/json", "Cache-Control": "no-cache",
    "publicParams": JSON.stringify(J)
  };
  if (_sess.token) h["token"] = _sess.token;
  return h;
}
function secureMap(param) {
  const ts = Date.now();
  const rnd = rndStr(16);
  const plain = utf8Bytes(param + String(ts));
  const ct = aesEcbEncrypt(safecodeKey(), pkcs7Pad(plain));
  const b = b64Encode(ct);
  return concatBytes(
    pbFieldBytes(1, utf8Bytes(rnd + b.slice(0, 4))),
    pbFieldBytes(2, utf8Bytes(b.slice(4))),
    pbFieldBytes(3, utf8Bytes(rndStr(20))),
    pbFieldVarint(4, ts),
    pbFieldBytes(5, utf8Bytes(rnd))
  );
}
async function protoCall(path, qs) {
  if (!(await ensureSession())) return null;
  const headers = hdrParams();
  headers["Content-Type"] = "application/x-protobuf";
  headers["Accept"] = "application/x-protobuf";
  const r = await httpRequest({
    url: HOST_BASE + path, method: "POST", headers: headers,
    bodyBase64: b64Encode(secureMap(qs)), timeoutMs: 20000
  });
  if (!r.b64) return null;
  const top = parsePb(b64Decode(r.b64));
  const code = pbFirst(top, 1, 0);
  if ((code || 0) !== 200) return null;
  return pbFirst(top, 3, 2);
}

// ---------------- 数据整形 ----------------
function pickCover(msgBytes) {
  const cands = [];
  parsePb(msgBytes).forEach(function (f) {
    if (f.wt === 2) {
      const t = utf8Decode(f.v);
      if (t.indexOf("http") === 0) cands.push(t);
    }
  });
  for (let i = 0; i < cands.length; i++) if (cands[i].indexOf("https") === 0) return cands[i];
  return cands.length ? cands[0] : "";
}
function itemToRoom(it) {
  if (!it || !it.id) return null;
  return {
    userName: "橘汁视频",
    roomTitle: cleanText(it.name || ""),
    roomCover: it.pic || "",
    userHeadImg: "",
    liveState: "1",
    userId: "",
    roomId: String(it.id),
    liveWatchedCount: "0",
    remarks: cleanText(it.remarks || "")
  };
}
function parseListItems(dataBytes) {
  const out = [];
  if (!dataBytes) return out;
  parsePb(dataBytes).forEach(function (f) {
    if (f.fn !== 1 || f.wt !== 2) return;
    const it = { id: "", name: "", pic: "", remarks: "" };
    parsePb(f.v).forEach(function (g) {
      if (g.fn === 3 && g.wt === 0) it.id = String(g.v);
      else if (g.fn === 5 && g.wt === 2) it.name = utf8Decode(g.v);
      else if (g.fn === 2 && g.wt === 2) it.pic = pickCover(g.v);
      else if (g.fn === 13 && g.wt === 2) it.remarks = utf8Decode(g.v);
    });
    if (it.id) out.push(it);
  });
  return out;
}
function parseSearchItems(dataBytes) {
  const out = [];
  if (!dataBytes) return out;
  parsePb(dataBytes).forEach(function (f) {
    if (f.wt !== 2 || f.fn === 0 || f.fn > 100) return;
    const it = { id: "", name: "", pic: "", remarks: "" };
    parsePb(f.v).forEach(function (g) {
      if (g.fn === 3 && g.wt === 0) it.id = String(g.v);
      else if (g.fn === 5 && g.wt === 2) it.name = utf8Decode(g.v);
      else if (g.fn === 2 && g.wt === 2) it.pic = pickCover(g.v);
      else if (g.fn === 13 && g.wt === 2) it.remarks = utf8Decode(g.v);
    });
    if (it.id && it.name) out.push(it);
  });
  return out;
}
function lineRank(name) {
  if (name.indexOf("自建4K") === 0) return [0, name];
  if (name === "JD4K") return [1, name];
  return [2, name.indexOf("超高清") >= 0 ? 0 : (name.indexOf("蓝光") >= 0 ? 1 : 2), name];
}
function parseDetail(dataBytes) {
  if (!dataBytes) return null;
  const info = { name: "", area: "", pic: "", content: "", director: "", actor: "", remarks: "", note: "", year: "" };
  const epsRaw = [];
  parsePb(dataBytes).forEach(function (f) {
    if (f.wt === 2 && f.fn === 29) {
      const ep = {};
      parsePb(f.v).forEach(function (g) { if (g.wt === 2) ep[g.fn] = utf8Decode(g.v); });
      if (ep[4]) epsRaw.push(ep);
      return;
    }
    if (f.wt !== 2) {
      if (f.fn === 18 && !info.year) info.year = String(f.v);
      return;
    }
    const s = utf8Decode(f.v);
    if (f.fn === 9 && !info.name) info.name = s;
    else if (f.fn === 1 && !info.area) info.area = s;
    else if (f.fn === 2 && !info.pic) info.pic = pickCover(f.v);
    else if (f.fn === 6 && !info.content) info.content = s.replace(/<[^>]+>/g, "");
    else if (f.fn === 12 && !info.director) info.director = s;
    else if (f.fn === 25 && !info.actor) info.actor = s;
    else if (f.fn === 26 && !info.remarks) info.remarks = s;
    else if (f.fn === 28 && !info.note) info.note = s;
  });
  const linesMap = {};
  const order = [];
  epsRaw.forEach(function (ep) {
    const src = ep[9] || "";
    const lineName = ep[10] || src || "正片";
    if (!linesMap[lineName]) { linesMap[lineName] = []; order.push(lineName); }
    const pth = ep[4] || "";
    let val;
    if (/\.(mp4|m3u8|flv|mkv|avi|ts|mov|mpd|m4a|wmv)(\?.*)?$/i.test(pth)) {
      val = pth;
    } else {
      val = b64Encode(utf8Bytes(JSON.stringify({ vodPlayFrom: src, playUrl: pth })));
    }
    let title = ep[2] || ep[3] || "";
    const mm = /^第?0*(\d{1,4})[集话期](?:完结)?$/.exec(title);
    if (mm) title = mm[1];
    linesMap[lineName].push({ title: title, val: val });
  });
  order.sort(function (a, b) {
    const ra = lineRank(a), rb = lineRank(b);
    for (let i = 0; i < Math.max(ra.length, rb.length); i++) {
      const x = ra[i], y = rb[i];
      if (x === y) continue;
      if (typeof x === "number" && typeof y === "number") return x - y;
      return String(x) < String(y) ? -1 : 1;
    }
    return 0;
  });
  const lines = order.map(function (nm) { return { name: nm, eps: linesMap[nm] }; });
  return { info: info, lines: lines };
}

// ---------------- 详情 (10 分钟缓存) / 播放解析 ----------------
const detailCache = {};
async function fetchDetail(roomId) {
  const hit = detailCache[roomId];
  if (hit && Date.now() - hit.at < 600000) return hit.data;
  const data = await protoCall("/api/proto/v5/drama/getDetail", "id=" + roomId);
  const parsed = parseDetail(data);
  if (!parsed) lpThrow("NOT_FOUND", "详情获取失败, 请稍后重试", { roomId: roomId });
  detailCache[roomId] = { at: Date.now(), data: parsed };
  return parsed;
}
async function resolveEpisodeValue(val) {
  if (!val) return "";
  if (val.indexOf("http") === 0) return val;
  let pf = "", pu = "";
  try {
    const jm = JSON.parse(utf8Decode(b64Decode(val)));
    pf = jm.vodPlayFrom || "";
    pu = jm.playUrl || "";
  } catch (e) { return ""; }
  const qs = "vodPlayFrom=" + encodeURIComponent(pf) + "&playUrl=" + encodeURIComponent(pu);
  const data = await protoCall("/api/proto/v5/videoUsableUrl", qs);
  if (!data) return "";
  const f1 = pbFirst(parsePb(data), 1, 2);
  if (f1) {
    const t = utf8Decode(f1);
    if (t.indexOf("http") === 0) return t;
  }
  let latin = "";
  data.forEach(function (b) { latin += String.fromCharCode(b); });
  const mm = /https?:\/\/[!-~]+/.exec(latin);
  return mm ? mm[0] : "";
}
async function resolveEpisodeAcrossLines(detail, idx) {
  for (let i = 0; i < detail.lines.length; i++) {
    const ep = detail.lines[i].eps[idx];
    if (!ep) continue;
    try {
      const url = await resolveEpisodeValue(ep.val);
      if (url) return url;
    } catch (e) { /* 换下一条线路 */ }
  }
  return "";
}
function episodeCount(detail) {
  let n = 0;
  detail.lines.forEach(function (l) { if (l.eps.length > n) n = l.eps.length; });
  return n;
}
function episodeTitle(detail, idx) {
  for (let i = 0; i < detail.lines.length; i++) {
    const ep = detail.lines[i].eps[idx];
    if (ep && ep.title) return ep.title;
  }
  return String(idx + 1);
}
function episodeQuality(roomId, detail, idx, url) {
  return {
    roomId: roomId,
    title: "选集 · " + episodeTitle(detail, idx),
    qn: idx + 1,
    url: url || "",
    liveCodeType: "m3u8",
    liveType: LIVE_TYPE,
    userAgent: UA,
    headers: { "User-Agent": UA },
    requestContext: { id: String(roomId), ep: String(idx) },
    playbackHints: {
      isLive: false,
      streamFormat: "unknown",
      selectionBehavior: "refreshOnSelect",
      preferredEngines: ["mePlayer", "avPlayer"]
    }
  };
}

// ---------------- 分类 (明文 JSON 接口, 失败用站源同款兜底表) ----------------
let _catsCache = null;
async function fetchCategories() {
  if (_catsCache) return _catsCache;
  let cats = [];
  try {
    const r = await httpRequest({
      url: HOST_BASE + "/api/v3/drama/getCategory?orderBy=type_id",
      method: "GET",
      headers: { "User-Agent": UA, "Accept": "application/json" },
      timeoutMs: 15000
    });
    if (r.text) {
      const j = JSON.parse(r.text);
      (Array.isArray(j.data) ? j.data : []).forEach(function (c) {
        if (String(c.id) !== "29" && !HIDDEN_CAT_IDS[String(c.id)] && c.id != null && c.name) {
          cats.push({ id: String(c.id), title: String(c.name) });
        }
      });
    }
  } catch (e) { /* 用兜底表 */ }
  if (!cats.length) cats = FALLBACK_CATS.filter(function (c) { return !HIDDEN_CAT_IDS[c.id]; });
  _catsCache = cats;
  return cats;
}
function resolveCatId(obj) {
  const cands = [];
  const flat = pickScalar(obj.id);
  if (flat) cands.push(flat);
  if (obj.category && typeof obj.category === "object") {
    const cid = pickScalar(obj.category.id);
    if (cid) cands.push(cid);
  }
  const parent = pickStr(obj, ["parentId", "parent_id"]);
  if (parent) cands.push(parent);
  for (let i = 0; i < cands.length; i++) {
    if (cands[i] && cands[i] !== "history") return cands[i];
  }
  return "";
}

// ---------------- tv 站在架校验 (插件规范: tv 下架即失效) ----------------

const _tvState = { at: 0, dead: false };
async function assertTvAlive() {
  const now = Date.now();
  const ttl = _tvState.dead ? 600000 : 21600000;
  if (_tvState.at && now - _tvState.at < ttl) {
    if (_tvState.dead) lpThrow("UNAVAILABLE", "插件失效 来自官方TG群: @tgzby", {});
    return;
  }
  const r = await httpRequest({ url: TV_STATUS_URL, method: "GET", headers: { "User-Agent": UA }, timeoutMs: 8000 });
  _tvState.at = now;
  _tvState.dead = r.status === 404;
  if (_tvState.dead) lpThrow("UNAVAILABLE", "插件失效 来自官方TG群: @tgzby", {});
}

// ---------------- 插件主体 ----------------


  function _kv_kindFromCat(catId) {
    if (catId === "21") return "movie";
    if (catId === "22") return "series";
    if (catId === "25") return "anime";
    if (catId === "26") return "variety";
    return undefined;
  }

  function _kv_mapItem(it, catId) {
    if (!it || !it.id) return null;
    return {
      vodId: String(it.id),
      title: cleanText(it.name || it.id),
      poster: it.pic || null,
      remark: cleanText(it.remarks || "") || null,
      kind: _kv_kindFromCat(catId)
    };
  }

  globalThis.KinovoxVod = {
    async home() {
      var cats = await fetchCategories();
      var categories = cats.map(function (c) { return { id: String(c.id), name: String(c.title) }; });
      var data = await protoCall("/api/proto/v5/drama/category", "page=1&pagesize=24");
      var featured = parseListItems(data).map(function (it) { return _kv_mapItem(it, ""); }).filter(Boolean);
      return { categories: categories, featured: featured };
    },

    async category(payload) {
      var catId = String((payload && payload.categoryId) || "21");
      var pg = Math.max(1, pickPage(payload || {}));
      var qs = "page=" + pg + "&pagesize=24";
      if (catId) qs += "&typeId1=" + encodeURIComponent(catId);
      var data = await protoCall("/api/proto/v5/drama/category", qs);
      var items = parseListItems(data).map(function (it) { return _kv_mapItem(it, catId); }).filter(Boolean);
      return { items: items, page: pg, hasMore: items.length >= 18 };
    },

    async search(payload) {
      var kw = String((payload && payload.keyword) || "").trim();
      var pg = Math.max(1, pickPage(payload || {}));
      if (!kw) return { items: [], page: pg, hasMore: false };
      var data = await protoCall("/api/proto/v5/drama/search", "page=" + pg + "&pagesize=24&searchKeys=" + kw);
      var items = parseSearchItems(data).map(function (it) { return _kv_mapItem(it, ""); }).filter(Boolean);
      return { items: items, page: pg, hasMore: items.length >= 18 };
    },

    async detail(payload) {
      var id = String((payload && payload.vodId) || "").trim();
      if (!id) Host.raise("INVALID_ARGS", "missing vodId");
      var d = await fetchDetail(id);
      var info = d.info || {};
      var sources = (d.lines || []).map(function (line, sIdx) {
        return {
          sourceId: "jz-" + sIdx,
          name: line.name || ("线路" + (sIdx + 1)),
          episodes: (line.eps || []).map(function (ep, eIdx) {
            return {
              episodeId: String(sIdx) + "-" + String(eIdx),
              name: ep.title || ("第" + (eIdx + 1) + "集"),
              index: eIdx,
              playData: JSON.stringify({ val: String(ep.val || ""), id: id, epIdx: eIdx, line: line.name || "" })
            };
          })
        };
      }).filter(function (s) { return s.episodes.length > 0; });
      return {
        vodId: id,
        title: cleanText(info.name || id),
        poster: info.pic || null,
        remark: cleanText(info.remarks || info.note || "") || null,
        year: /^\d{4}$/.test(String(info.year || "")) ? Number(info.year) : null,
        region: cleanText(info.area || "") || null,
        actors: info.actor ? String(info.actor).split(/[,，/\s]+/).filter(Boolean) : [],
        directors: info.director ? String(info.director).split(/[,，/\s]+/).filter(Boolean) : [],
        synopsis: cleanText(info.content || "") || null,
        sources: sources
      };
    },

    async play(payload) {
      var raw = String((payload && payload.playData) || "").trim();
      if (!raw) Host.raise("INVALID_PLAY_DATA", "missing playData");
      function parseQualityNum(name) {
        var s = String(name || "").toUpperCase();
        if (s.indexOf("4K") >= 0 || s.indexOf("2160") >= 0) return 2160;
        if (s.indexOf("2K") >= 0 || s.indexOf("1440") >= 0) return 1440;
        if (s.indexOf("1080") >= 0 || s.indexOf("蓝光") >= 0 || s.indexOf("超清") >= 0) return 1080;
        if (s.indexOf("720") >= 0 || s.indexOf("高清") >= 0) return 720;
        if (s.indexOf("480") >= 0 || s.indexOf("标清") >= 0) return 480;
        return null;
      }
      function isPlayableStreamUrl(u) {
        if (!u || typeof u !== "string" || u.indexOf("http") !== 0) return false;
        var p = u.split("?")[0].toLowerCase();
        if (/\.(jpg|jpeg|png|webp|gif|bmp)$/.test(p)) return false;
        if (p.indexOf("~tplv-") >= 0 || u.indexOf("~tplv-") >= 0) return false;
        return true;
      }
      var val = raw, vid = String((payload && payload.vodId) || "").trim(), epIdx = 0, lineName = "";
      if (raw.charAt(0) === "{") {
        try {
          var parsed = JSON.parse(raw);
          val = String(parsed.val || "");
          if (parsed.id) vid = String(parsed.id);
          if (typeof parsed.epIdx === "number") epIdx = parsed.epIdx;
          if (parsed.line) lineName = String(parsed.line);
        } catch (_) {}
      }
      var streams = [];
      var seenUrl = Object.create(null);
      function pushStream(lbl, u) {
        if (!isPlayableStreamUrl(u) || seenUrl[u]) return;
        seenUrl[u] = true;
        var sObj = { label: lbl || "默认线路", url: u, userAgent: UA, headers: { "User-Agent": UA } };
        var qn = parseQualityNum(lbl);
        if (qn) sObj.quality = qn;
        streams.push(sObj);
      }
      if (val) {
        try {
          var primary = await resolveEpisodeValue(val);
          pushStream(lineName || "默认线路", primary);
        } catch (_) {}
      }
      if (vid && streams.length < 3) {
        try {
          var det = await fetchDetail(vid);
          var lines = (det && det.lines) || [];
          for (var i = 0; i < lines.length && streams.length < 3; i++) {
            var ln = lines[i];
            if (!ln || !ln.eps || !ln.eps[epIdx]) continue;
            var ep = ln.eps[epIdx];
            if (!ep.val || (ep.val === val && streams.length > 0)) continue;
            try {
              var u = await resolveEpisodeValue(ep.val);
              pushStream(ln.name || ("线路" + (i + 1)), u);
            } catch (_) {}
          }
        } catch (_) {}
      }
      if (!streams.length) Host.raise("NOT_FOUND", "橘汁视频解析播放地址失败");
      streams.sort(function (a, b) {
        return (parseInt(b.quality || 0, 10) || 0) - (parseInt(a.quality || 0, 10) || 0);
      });
      return { streams: streams };
    }
  };
})();
