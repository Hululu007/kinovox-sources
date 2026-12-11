// Ported from yysMWjb8m (ysp 2.0.2 央视频直播) -> Kinovox script_js (live)
/// <reference path="../sdk/kinovox-sdk.d.ts" />
/* ================= dx150-edge-v1 加密库 (纯 JS) ================= */
/* =====================================================================
   dx150-edge-v1 加密通道客户端 (纯 JS, 无 BigInt / 无 WebCrypto 依赖)
   与站点 edge-api-crypto.js 协议严格对齐:
   - 握手: POST {endpoint} {v:1,type:"hello",client_pub:base64url(未压缩点)}
     响应 {kid,sid,site,server_pub,salt,server_time,expires_at}
   - 密钥: ECDH P-256 shared -> HKDF-SHA256(salt, info=protocol\nscope\nsite\nkid\nsid\n<req|res>)
   - 调用: AES-256-GCM(key, nonce=12B(末4字节=seq大端), aad=info\ndir\nseq\nts)
           报文 JSON {request:{method,path,body:base64(二进制正文),content_type}}
           POST {v:1,type:"call",kid,sid,seq,ts,ciphertext:base64url(ct||tag)}
   - 响应: result.ciphertext 解密后 JSON {status, headers:{k:[v]}, body:base64}
   ===================================================================== */

// ---------- SHA-256 ----------
const _SHA256_K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
function _sha256(bytes) {
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const bitLenHi = Math.floor(bytes.length / 536870912), bitLenLo = (bytes.length * 8) >>> 0;
  const total = Math.ceil((bytes.length + 9) / 64) * 64;
  const msg = new Uint8Array(total);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const dv = new DataView(msg.buffer);
  dv.setUint32(total - 4, bitLenLo);
  dv.setUint32(total - 8, bitLenHi);
  const w = new Array(64);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15], y = w[i - 2];
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
      const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + _SHA256_K[i] + w[i]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) odv.setUint32(i * 4, H[i] >>> 0);
  return out;
}
function _hmacSha256(key, msg) {
  let k = key;
  if (k.length > 64) k = _sha256(k);
  const inner = new Uint8Array(64 + msg.length);
  const outerPad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    const b = i < k.length ? k[i] : 0;
    inner[i] = b ^ 0x36;
    outerPad[i] = b ^ 0x5c;
  }
  inner.set(msg, 64);
  const ih = _sha256(inner);
  const outer = new Uint8Array(64 + 32);
  outer.set(outerPad); outer.set(ih, 64);
  return _sha256(outer);
}
function _hkdfSha256(ikm, salt, info, len) {
  const prk = _hmacSha256(salt, ikm);
  const out = new Uint8Array(len);
  let t = new Uint8Array(0), pos = 0, counter = 1;
  while (pos < len) {
    const m = new Uint8Array(t.length + info.length + 1);
    m.set(t); m.set(info, t.length); m[m.length - 1] = counter++;
    t = _hmacSha256(prk, m);
    const take = Math.min(32, len - pos);
    out.set(t.subarray(0, take), pos);
    pos += take;
  }
  return out;
}

// ---------- AES (128/192/256, 加密方向) ----------
const _AES_SBOX = [99,124,119,123,242,107,111,197,48,1,103,43,254,215,171,118,202,130,201,125,250,89,71,240,173,212,162,175,156,164,114,192,183,253,147,38,54,63,247,204,52,165,229,241,113,216,49,21,4,199,35,195,24,150,5,154,7,18,128,226,235,39,178,117,9,131,44,26,27,110,90,160,82,59,214,179,41,227,47,132,83,209,0,237,32,252,177,91,106,203,190,57,74,76,88,207,208,239,170,251,67,77,51,133,69,249,2,127,80,60,159,168,81,163,64,143,146,157,56,245,188,182,218,33,16,255,243,210,205,12,19,236,95,151,68,23,196,167,126,61,100,93,25,115,96,129,79,220,34,42,144,136,70,238,184,20,222,94,11,219,224,50,58,10,73,6,36,92,194,211,172,98,145,149,228,121,231,200,55,109,141,213,78,169,108,86,244,234,101,122,174,8,186,120,37,46,28,166,180,198,232,221,116,31,75,189,139,138,112,62,181,102,72,3,246,14,97,53,87,185,134,193,29,158,225,248,152,17,105,217,142,148,155,30,135,233,206,85,40,223,140,161,137,13,191,230,66,104,65,153,45,15,176,84,187,22];
function _xtime(a) { return ((a << 1) & 0xff) ^ ((a & 0x80) ? 0x1b : 0); }
function _gmul(a, b) {
  let r = 0;
  while (b) { if (b & 1) r ^= a; a = _xtime(a); b >>>= 1; }
  return r;
}
function _aesExpandKey(key) {
  const Nk = key.length / 4, Nr = Nk + 6;
  const w = new Uint8Array(16 * (Nr + 1));
  w.set(key);
  let rcon = 1;
  const tmp = new Uint8Array(4);
  for (let i = Nk; i < 4 * (Nr + 1); i++) {
    tmp[0] = w[4 * (i - 1)]; tmp[1] = w[4 * (i - 1) + 1]; tmp[2] = w[4 * (i - 1) + 2]; tmp[3] = w[4 * (i - 1) + 3];
    if (i % Nk === 0) {
      const t = tmp[0];
      tmp[0] = _AES_SBOX[tmp[1]] ^ rcon; tmp[1] = _AES_SBOX[tmp[2]]; tmp[2] = _AES_SBOX[tmp[3]]; tmp[3] = _AES_SBOX[t];
      rcon = _xtime(rcon);
    } else if (Nk > 6 && i % Nk === 4) {
      for (let j = 0; j < 4; j++) tmp[j] = _AES_SBOX[tmp[j]];
    }
    for (let j = 0; j < 4; j++) w[4 * i + j] = w[4 * (i - Nk) + j] ^ tmp[j];
  }
  return { rk: w, Nr: Nr };
}
function _aesEncryptBlock(exp, input, inOff, output, outOff) {
  const s = new Uint8Array(16);
  for (let i = 0; i < 16; i++) s[i] = input[inOff + i] ^ exp.rk[i];
  const tmp = new Uint8Array(16);
  for (let round = 1; round <= exp.Nr; round++) {
    for (let i = 0; i < 16; i++) tmp[i] = _AES_SBOX[s[i]];
    // ShiftRows (column-major state: index = row + 4*col)
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++)
        s[r + 4 * c] = tmp[r + 4 * ((c + r) % 4)];
    if (round < exp.Nr) {
      for (let c = 0; c < 4; c++) {
        const a0 = s[4 * c], a1 = s[4 * c + 1], a2 = s[4 * c + 2], a3 = s[4 * c + 3];
        s[4 * c]     = _gmul(a0, 2) ^ _gmul(a1, 3) ^ a2 ^ a3;
        s[4 * c + 1] = a0 ^ _gmul(a1, 2) ^ _gmul(a2, 3) ^ a3;
        s[4 * c + 2] = a0 ^ a1 ^ _gmul(a2, 2) ^ _gmul(a3, 3);
        s[4 * c + 3] = _gmul(a0, 3) ^ a1 ^ a2 ^ _gmul(a3, 2);
      }
    }
    const base = 16 * round;
    for (let i = 0; i < 16; i++) s[i] ^= exp.rk[base + i];
  }
  for (let i = 0; i < 16; i++) output[outOff + i] = s[i];
}

// ---------- GHASH / AES-GCM ----------
function _ghashMul(x, y) {
  const z = new Uint8Array(16);
  const v = new Uint8Array(y);
  for (let i = 0; i < 16; i++) {
    let xb = x[i];
    for (let bit = 0; bit < 8; bit++) {
      if (xb & 0x80) { for (let j = 0; j < 16; j++) z[j] ^= v[j]; }
      const lsb = v[15] & 1;
      for (let j = 15; j > 0; j--) v[j] = (v[j] >>> 1) | ((v[j - 1] & 1) << 7);
      v[0] >>>= 1;
      if (lsb) v[0] ^= 0xe1;
      xb = (xb << 1) & 0xff;
    }
  }
  return z;
}
function _ghash(H, aad, ciphertext) {
  let y = new Uint8Array(16);
  function absorb(data) {
    for (let off = 0; off < data.length; off += 16) {
      const n = Math.min(16, data.length - off);
      for (let i = 0; i < n; i++) y[i] ^= data[off + i];
      y = _ghashMul(y, H);
    }
  }
  absorb(aad);
  absorb(ciphertext);
  const lenBlock = new Uint8Array(16);
  const dv = new DataView(lenBlock.buffer);
  dv.setUint32(4, aad.length * 8);
  dv.setUint32(12, ciphertext.length * 8);
  for (let i = 0; i < 16; i++) y[i] ^= lenBlock[i];
  y = _ghashMul(y, H);
  return y;
}
function _inc32(block) {
  const out = new Uint8Array(block);
  const dv = new DataView(out.buffer);
  dv.setUint32(12, (dv.getUint32(12) + 1) >>> 0);
  return out;
}
function _gctr(exp, icb, data) {
  const out = new Uint8Array(data.length);
  let cb = new Uint8Array(icb);
  const block = new Uint8Array(16);
  for (let off = 0; off < data.length; off += 16) {
    _aesEncryptBlock(exp, cb, 0, block, 0);
    const n = Math.min(16, data.length - off);
    for (let i = 0; i < n; i++) out[off + i] = data[off + i] ^ block[i];
    cb = _inc32(cb);
  }
  return out;
}
function _aesGcmEncrypt(key, nonce12, plaintext, aad) {
  const exp = _aesExpandKey(key);
  const H = new Uint8Array(16);
  _aesEncryptBlock(exp, new Uint8Array(16), 0, H, 0);
  const J0 = new Uint8Array(16);
  J0.set(nonce12); J0[15] = 1;
  const ct = _gctr(exp, _inc32(J0), plaintext);
  const S = _ghash(H, aad, ct);
  const tagFull = _gctr(exp, J0, S);
  const out = new Uint8Array(ct.length + 16);
  out.set(ct); out.set(tagFull, ct.length);
  return out;
}
function _aesGcmDecrypt(key, nonce12, data, aad) {
  if (data.length < 16) return null;
  const exp = _aesExpandKey(key);
  const H = new Uint8Array(16);
  _aesEncryptBlock(exp, new Uint8Array(16), 0, H, 0);
  const J0 = new Uint8Array(16);
  J0.set(nonce12); J0[15] = 1;
  const ct = data.subarray(0, data.length - 16);
  const tag = data.subarray(data.length - 16);
  const S = _ghash(H, aad, ct);
  const expect = _gctr(exp, J0, S);
  let diff = 0;
  for (let i = 0; i < 16; i++) diff |= expect[i] ^ tag[i];
  if (diff !== 0) return null;
  return _gctr(exp, _inc32(J0), ct);
}
var CHANNELS = [
  {slug:"cctv1",name:"CCTV-1 综合",sid:"2024078201",pid:"600001859",defn:"fhd",ys:"Live1717729995180256"},
  {slug:"cctv2",name:"CCTV-2 财经",sid:"2024075401",pid:"600001800",defn:"fhd",ys:"Live1718261577870260"},
  {slug:"cctv3",name:"CCTV-3 综艺",sid:"2024068501",pid:"600001801",defn:"fhd",ys:"Live1718261955077261"},
  {slug:"cctv4",name:"CCTV-4 中文国际",sid:"2029797101",pid:"600001814",defn:"fhd",ys:"Live1718276148119264"},
  {slug:"cctv5",name:"CCTV-5 体育",sid:"2024078401",pid:"600001818",defn:"fhd",ys:"Live1719474204987287"},
  {slug:"cctv5p",name:"CCTV-5+ 体育赛事",sid:"2024078001",pid:"600001817",defn:"fhd",ys:"Live1719473996025286"},
  {slug:"cctv6",name:"CCTV-6 电影",sid:"2013693901",pid:"600108442",defn:"fhd",ys:""},
  {slug:"cctv7",name:"CCTV-7 国防军事",sid:"2024072001",pid:"600004092",defn:"fhd",ys:"Live1718276412224269"},
  {slug:"cctv8",name:"CCTV-8 电视剧",sid:"2029793001",pid:"600001803",defn:"fhd",ys:"Live1718276458899270"},
  {slug:"cctv9",name:"CCTV-9 纪录",sid:"2024078601",pid:"600004078",defn:"fhd",ys:"Live1718276503187272"},
  {slug:"cctv10",name:"CCTV-10 科教",sid:"2024078701",pid:"600001805",defn:"fhd",ys:"Live1718276550002273"},
  {slug:"cctv11",name:"CCTV-11 戏曲",sid:"2027248701",pid:"600001806",defn:"fhd",ys:"Live1718276603690275"},
  {slug:"cctv12",name:"CCTV-12 社会与法",sid:"2027248801",pid:"600001807",defn:"fhd",ys:"Live1718276623932276"},
  {slug:"cctv13",name:"CCTV-13 新闻",sid:"2029797201",pid:"600001811",defn:"fhd",ys:"Live1718276575708274"},
  {slug:"cctv14",name:"CCTV-14 少儿",sid:"2027248901",pid:"600001809",defn:"fhd",ys:"Live1718276498748271"},
  {slug:"cctv15",name:"CCTV-15 音乐",sid:"2027249001",pid:"600001815",defn:"fhd",ys:"Live1718276319614267"},
  {slug:"cctv16",name:"CCTV-16 奥林匹克",sid:"2027249101",pid:"600098637",defn:"fhd",ys:"Live1718276256572265"},
  {slug:"cctv164k",name:"CCTV-16 4K",sid:"2027249301",pid:"600099502",defn:"fhd",ys:"Live1704966749996185"},
  {slug:"cctv17",name:"CCTV-17 农业农村",sid:"2027249401",pid:"600001810",defn:"fhd",ys:"Live1718276138318263"},
  {slug:"cctv4k",name:"CCTV-4K 超高清",sid:"2029810301",pid:"600002264",defn:"fhd",ys:"Live1767871224782105"},
  {slug:"cctv8k",name:"CCTV-8K 超高清",sid:"2026774101",pid:"600156816",defn:"fhd",ys:"Live1688400593818102"},
  {slug:"cgtn",name:"CGTN 英语",sid:"2024181701",pid:"600014550",defn:"fhd",ys:"Live1719392219423280"},
  {slug:"cgtnfr",name:"CGTN 法语",sid:"2024181801",pid:"600084704",defn:"fhd",ys:"Live1719392670442283"},
  {slug:"cgtnru",name:"CGTN 俄语",sid:"2024181901",pid:"600084758",defn:"fhd",ys:"Live1719392779653284"},
  {slug:"cgtnar",name:"CGTN 阿拉伯语",sid:"2024182001",pid:"600084782",defn:"fhd",ys:"Live1719392885692285"},
  {slug:"cgtnes",name:"CGTN 西班牙语",sid:"2024182101",pid:"600084744",defn:"fhd",ys:"Live1719392560433282"},
  {slug:"cgtndoc",name:"CGTN 纪录",sid:"2024182301",pid:"600084781",defn:"fhd",ys:"Live1719392360336281"},
  {slug:"cctvfyjc",name:"CCTV 风云剧场",sid:"2025637102",pid:"600099658",defn:"shd",ys:""},
  {slug:"cctvdyjc",name:"CCTV 第一剧场",sid:"2026874202",pid:"600099655",defn:"shd",ys:""},
  {slug:"cctvhjjc",name:"CCTV 怀旧剧场",sid:"2026874302",pid:"600099620",defn:"shd",ys:""},
  {slug:"bjws",name:"北京卫视",sid:"2024052703",pid:"600002309",defn:"fhd",ys:""},
  {slug:"jsws",name:"江苏卫视",sid:"2024171103",pid:"600002521",defn:"fhd",ys:""},
  {slug:"dfws",name:"东方卫视",sid:"2024054503",pid:"600002483",defn:"fhd",ys:""},
  {slug:"zjws",name:"浙江卫视",sid:"2024054703",pid:"600002520",defn:"fhd",ys:""},
  {slug:"hnws",name:"湖南卫视",sid:"2024054803",pid:"600002475",defn:"fhd",ys:""},
  {slug:"hbws",name:"湖北卫视",sid:"2024171203",pid:"600002508",defn:"fhd",ys:""},
  {slug:"gdws",name:"广东卫视",sid:"2024060903",pid:"600002485",defn:"fhd",ys:""},
  {slug:"gxws",name:"广西卫视",sid:"2024060703",pid:"600002509",defn:"fhd",ys:""},
  {slug:"hljws",name:"黑龙江卫视",sid:"2029797003",pid:"600002498",defn:"fhd",ys:""},
  {slug:"hainanws",name:"海南卫视",sid:"2024055603",pid:"600002506",defn:"fhd",ys:""},
  {slug:"cqws",name:"重庆卫视",sid:"2024061103",pid:"600002531",defn:"fhd",ys:""},
  {slug:"szws",name:"深圳卫视",sid:"2024061303",pid:"600002481",defn:"fhd",ys:""},
  {slug:"scws",name:"四川卫视",sid:"2024061403",pid:"600002516",defn:"fhd",ys:""},
  {slug:"henanws",name:"河南卫视",sid:"2029797303",pid:"600002525",defn:"fhd",ys:""},
  {slug:"dnws",name:"东南卫视",sid:"2024061503",pid:"600002484",defn:"fhd",ys:""},
  {slug:"gzws",name:"贵州卫视",sid:"2024061603",pid:"600002490",defn:"fhd",ys:""},
  {slug:"jxws",name:"江西卫视",sid:"2024061703",pid:"600002503",defn:"fhd",ys:""},
  {slug:"lnws",name:"辽宁卫视",sid:"2024171303",pid:"600002505",defn:"fhd",ys:""},
  {slug:"ahws",name:"安徽卫视",sid:"2024171403",pid:"600002532",defn:"fhd",ys:""},
  {slug:"hebws",name:"河北卫视",sid:"2024171503",pid:"600002493",defn:"fhd",ys:""},
  {slug:"sdws",name:"山东卫视",sid:"2029787903",pid:"600002513",defn:"fhd",ys:""},
  {slug:"tjws",name:"天津卫视",sid:"2019927003",pid:"600152137",defn:"fhd",ys:""},
  {slug:"jlws",name:"吉林卫视",sid:"2025561503",pid:"600190405",defn:"fhd",ys:""},
  {slug:"saxws",name:"陕西卫视",sid:"2029795103",pid:"600190400",defn:"fhd",ys:""},
  {slug:"nxws",name:"宁夏卫视",sid:"2025608503",pid:"600190737",defn:"fhd",ys:""},
  {slug:"nmgws",name:"内蒙古卫视",sid:"2025561203",pid:"600190401",defn:"fhd",ys:""},
  {slug:"ynws",name:"云南卫视",sid:"2025561303",pid:"600190402",defn:"fhd",ys:""},
  {slug:"shanxiws",name:"山西卫视",sid:"2025560803",pid:"600190407",defn:"fhd",ys:""},
  {slug:"gsws",name:"甘肃卫视",sid:"2025561703",pid:"600190408",defn:"fhd",ys:""},
  {slug:"qhws",name:"青海卫视",sid:"2025559103",pid:"600190406",defn:"fhd",ys:""},
  {slug:"xizangws",name:"西藏卫视",sid:"2025558003",pid:"600190403",defn:"fhd",ys:""},
  {slug:"xjws",name:"新疆卫视",sid:"2019927403",pid:"600152138",defn:"fhd",ys:""},
  {slug:"cetv1",name:"CETV-1",sid:"2022823801",pid:"600171827",defn:"fhd",ys:""},
  {slug:"guoxue",name:"国学频道",sid:"2029360403",pid:"600213139",defn:"fhd",ys:""},
];
var DEVICE_TEMPLATES = [
  {"brand": "Sony", "manufacturer": "Sony", "model": "XR-85Z9K", "report_model": "XR85Z9K", "hardware": "mt5895", "board": "mt5895", "version_id": "SONYTV.2022.XR_85Z9K", "screen_param": "7680-4320-280", "cast_model": "XR-85Z9K"},
  {"brand": "Sony", "manufacturer": "Sony", "model": "XR-75Z9K", "report_model": "XR75Z9K", "hardware": "mt5895", "board": "mt5895", "version_id": "SONYTV.2022.XR_75Z9K", "screen_param": "7680-4320-260", "cast_model": "XR-75Z9K"},
  {"brand": "Sony", "manufacturer": "Sony", "model": "XR-85Z9J", "report_model": "XR85Z9J", "hardware": "mt5895", "board": "mt5895", "version_id": "SONYTV.2021.XR_85Z9J", "screen_param": "7680-4320-280", "cast_model": "XR-85Z9J"},
  {"brand": "Sony", "manufacturer": "Sony", "model": "XR-75Z9J", "report_model": "XR75Z9J", "hardware": "mt5895", "board": "mt5895", "version_id": "SONYTV.2021.XR_75Z9J", "screen_param": "7680-4320-260", "cast_model": "XR-75Z9J"},
  {"brand": "Sony", "manufacturer": "Sony", "model": "KD-98ZG9", "report_model": "KD98ZG9", "hardware": "mt5893", "board": "mt5893", "version_id": "SONYTV.2019.KD_98ZG9", "screen_param": "7680-4320-320", "cast_model": "KD-98ZG9"},
  {"brand": "Sony", "manufacturer": "Sony", "model": "KD-85ZG9", "report_model": "KD85ZG9", "hardware": "mt5893", "board": "mt5893", "version_id": "SONYTV.2019.KD_85ZG9", "screen_param": "7680-4320-280", "cast_model": "KD-85ZG9"},
  {"brand": "Sony", "manufacturer": "Sony", "model": "KD-85ZH8", "report_model": "KD85ZH8", "hardware": "mt5893", "board": "mt5893", "version_id": "SONYTV.2020.KD_85ZH8", "screen_param": "7680-4320-280", "cast_model": "KD-85ZH8"},
  {"brand": "Sony", "manufacturer": "Sony", "model": "KD-75ZH8", "report_model": "KD75ZH8", "hardware": "mt5893", "board": "mt5893", "version_id": "SONYTV.2020.KD_75ZH8", "screen_param": "7680-4320-260", "cast_model": "KD-75ZH8"},
  {"brand": "Samsung", "manufacturer": "Samsung", "model": "QA85QN900A", "report_model": "QA85QN900A", "hardware": "s5e9925", "board": "neo8k", "version_id": "SAMSUNGTV.2021.QN900A", "screen_param": "7680-4320-280", "cast_model": "QA85QN900A"},
  {"brand": "Samsung", "manufacturer": "Samsung", "model": "QA75QN900A", "report_model": "QA75QN900A", "hardware": "s5e9925", "board": "neo8k", "version_id": "SAMSUNGTV.2021.QN900A", "screen_param": "7680-4320-260", "cast_model": "QA75QN900A"},
  {"brand": "Samsung", "manufacturer": "Samsung", "model": "QA85QN900B", "report_model": "QA85QN900B", "hardware": "s5e9925", "board": "neo8k", "version_id": "SAMSUNGTV.2022.QN900B", "screen_param": "7680-4320-280", "cast_model": "QA85QN900B"},
  {"brand": "Samsung", "manufacturer": "Samsung", "model": "QA75QN900B", "report_model": "QA75QN900B", "hardware": "s5e9925", "board": "neo8k", "version_id": "SAMSUNGTV.2022.QN900B", "screen_param": "7680-4320-260", "cast_model": "QA75QN900B"},
  {"brand": "Samsung", "manufacturer": "Samsung", "model": "QA85QN900C", "report_model": "QA85QN900C", "hardware": "s5e9935", "board": "neo8k", "version_id": "SAMSUNGTV.2023.QN900C", "screen_param": "7680-4320-280", "cast_model": "QA85QN900C"},
  {"brand": "Samsung", "manufacturer": "Samsung", "model": "QA75QN900C", "report_model": "QA75QN900C", "hardware": "s5e9935", "board": "neo8k", "version_id": "SAMSUNGTV.2023.QN900C", "screen_param": "7680-4320-260", "cast_model": "QA75QN900C"},
  {"brand": "Samsung", "manufacturer": "Samsung", "model": "QA85QN900D", "report_model": "QA85QN900D", "hardware": "s5e9945", "board": "neo8k", "version_id": "SAMSUNGTV.2024.QN900D", "screen_param": "7680-4320-280", "cast_model": "QA85QN900D"},
  {"brand": "Samsung", "manufacturer": "Samsung", "model": "QA98QN990C", "report_model": "QA98QN990C", "hardware": "s5e9935", "board": "neo8k", "version_id": "SAMSUNGTV.2023.QN990C", "screen_param": "7680-4320-320", "cast_model": "QA98QN990C"},
  {"brand": "Samsung", "manufacturer": "Samsung", "model": "QA85QN800C", "report_model": "QA85QN800C", "hardware": "s5e9935", "board": "neo8k", "version_id": "SAMSUNGTV.2023.QN800C", "screen_param": "7680-4320-280", "cast_model": "QA85QN800C"},
  {"brand": "Samsung", "manufacturer": "Samsung", "model": "QA75QN800D", "report_model": "QA75QN800D", "hardware": "s5e9945", "board": "neo8k", "version_id": "SAMSUNGTV.2024.QN800D", "screen_param": "7680-4320-260", "cast_model": "QA75QN800D"},
  {"brand": "LG", "manufacturer": "LGE", "model": "OLED88Z1PCA", "report_model": "OLED88Z1PCA", "hardware": "alpha9gen4", "board": "lg8k", "version_id": "LGTV.2021.OLED88Z1", "screen_param": "7680-4320-320", "cast_model": "OLED88Z1PCA"},
  {"brand": "LG", "manufacturer": "LGE", "model": "OLED77Z1PCA", "report_model": "OLED77Z1PCA", "hardware": "alpha9gen4", "board": "lg8k", "version_id": "LGTV.2021.OLED77Z1", "screen_param": "7680-4320-260", "cast_model": "OLED77Z1PCA"},
  {"brand": "LG", "manufacturer": "LGE", "model": "OLED88Z2PCA", "report_model": "OLED88Z2PCA", "hardware": "alpha9gen5", "board": "lg8k", "version_id": "LGTV.2022.OLED88Z2", "screen_param": "7680-4320-320", "cast_model": "OLED88Z2PCA"},
  {"brand": "LG", "manufacturer": "LGE", "model": "OLED77Z2PCA", "report_model": "OLED77Z2PCA", "hardware": "alpha9gen5", "board": "lg8k", "version_id": "LGTV.2022.OLED77Z2", "screen_param": "7680-4320-260", "cast_model": "OLED77Z2PCA"},
  {"brand": "LG", "manufacturer": "LGE", "model": "OLED88Z3PCA", "report_model": "OLED88Z3PCA", "hardware": "alpha9gen6", "board": "lg8k", "version_id": "LGTV.2023.OLED88Z3", "screen_param": "7680-4320-320", "cast_model": "OLED88Z3PCA"},
  {"brand": "LG", "manufacturer": "LGE", "model": "OLED77Z3PCA", "report_model": "OLED77Z3PCA", "hardware": "alpha9gen6", "board": "lg8k", "version_id": "LGTV.2023.OLED77Z3", "screen_param": "7680-4320-260", "cast_model": "OLED77Z3PCA"},
  {"brand": "LG", "manufacturer": "LGE", "model": "OLED88Z4PCA", "report_model": "OLED88Z4PCA", "hardware": "alpha9gen7", "board": "lg8k", "version_id": "LGTV.2024.OLED88Z4", "screen_param": "7680-4320-320", "cast_model": "OLED88Z4PCA"},
  {"brand": "LG", "manufacturer": "LGE", "model": "86QNED99", "report_model": "86QNED99", "hardware": "alpha9gen4", "board": "lg8k", "version_id": "LGTV.2021.86QNED99", "screen_param": "7680-4320-300", "cast_model": "86QNED99"},
  {"brand": "TCL", "manufacturer": "TCL", "model": "85X925 PRO", "report_model": "85X925PRO", "hardware": "mt9615", "board": "tcl8k", "version_id": "TCLTV.2021.X925PRO", "screen_param": "7680-4320-280", "cast_model": "85X925 PRO"},
  {"brand": "TCL", "manufacturer": "TCL", "model": "75X925 PRO", "report_model": "75X925PRO", "hardware": "mt9615", "board": "tcl8k", "version_id": "TCLTV.2021.X925PRO", "screen_param": "7680-4320-260", "cast_model": "75X925 PRO"},
];
/*
 * 央视频直播 (ysp) — LiveParse / AngelLive 插件
 * 由用户提供的 TVBox 站源 yspmerger.py (央视频双源统一版) 移植:
 *   源1 = 央视频原生 bk 接口 (bkliveinfo + cKey/TEA, 纯 JS 实现, 已实测)
 *   源2 = YSPTP (央视频电视投屏助手协议: 设备身份 + app/start AES-GCM 会话
 *         + live01/live02 + VDN 换址, 纯 JS 实现)
 * 原站源靠本地合流服务器把双源分片合并成一条流; 插件无本地服务,
 * 改为双源各自成线路 (CDN), 宿主内可切换。JCE 时移源是固定窗口分片
 * 馈送 (非独立直播流), 插件不采用, 源1 统一走 bk 直播地址。
 * 直播插件 (非短剧模式): 频道即房间, 播放地址在 getPlayback 现解析。
 */
"use strict";

const PLUGIN_ID = "ysp";
const PLUGIN_VERSION = "2.0.2";
const LIVE_TYPE = "62";
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const BK_UA = "qqlive";

// ---------------- 字节工具 ----------------
function utf8Bytes(s) {
  const str = String(s);
  const out = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) { out.push(0xc0 | (c >> 6)); out.push(0x80 | (c & 0x3f)); }
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
      const c2 = str.charCodeAt(i + 1);
      if (c2 >= 0xdc00 && c2 <= 0xdfff) {
        const cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00); i++;
        out.push(0xf0 | (cp >> 18)); out.push(0x80 | ((cp >> 12) & 0x3f));
        out.push(0x80 | ((cp >> 6) & 0x3f)); out.push(0x80 | (cp & 0x3f));
      } else { out.push(0xef, 0xbf, 0xbd); }
    } else { out.push(0xe0 | (c >> 12)); out.push(0x80 | ((c >> 6) & 0x3f)); out.push(0x80 | (c & 0x3f)); }
  }
  return new Uint8Array(out);
}
function utf8Decode(bytes) {
  let out = "", i = 0;
  while (i < bytes.length) {
    const b = bytes[i];
    if (b < 0x80) { out += String.fromCharCode(b); i += 1; }
    else if (b >= 0xc0 && b < 0xe0) { out += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i + 1] & 0x3f)); i += 2; }
    else if (b >= 0xe0 && b < 0xf0) { out += String.fromCharCode(((b & 0x0f) << 12) | ((bytes[i + 1] & 0x3f) << 6) | (bytes[i + 2] & 0x3f)); i += 3; }
    else {
      const cp = ((b & 0x07) << 18) | ((bytes[i + 1] & 0x3f) << 12) | ((bytes[i + 2] & 0x3f) << 6) | (bytes[i + 3] & 0x3f);
      const v = cp - 0x10000;
      out += String.fromCharCode(0xd800 + (v >> 10), 0xdc00 + (v & 0x3ff)); i += 4;
    }
  }
  return out;
}
function bytesToHex(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += ("0" + bytes[i].toString(16)).slice(-2);
  return s;
}
function hexToBytes(hex) {
  const out = new Uint8Array(Math.floor(hex.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}
const _B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function bytesToB64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], b = i + 1 < bytes.length ? bytes[i + 1] : 0, c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    s += _B64.charAt(a >> 2) + _B64.charAt(((a & 3) << 4) | (b >> 4));
    s += i + 1 < bytes.length ? _B64.charAt(((b & 15) << 2) | (c >> 6)) : "=";
    s += i + 2 < bytes.length ? _B64.charAt(c & 63) : "=";
  }
  return s;
}
function b64ToBytes(b64) {
  const clean = String(b64).replace(/[^A-Za-z0-9+/=]/g, "");
  const out = [];
  for (let i = 0; i < clean.length; i += 4) {
    const a = _B64.indexOf(clean.charAt(i)), b = _B64.indexOf(clean.charAt(i + 1));
    const c = clean.charAt(i + 2) === "=" ? 0 : _B64.indexOf(clean.charAt(i + 2));
    const d = clean.charAt(i + 3) === "=" ? 0 : _B64.indexOf(clean.charAt(i + 3));
    out.push((a << 2) | (b >> 4));
    if (clean.charAt(i + 2) !== "=") out.push(((b & 15) << 4) | (c >> 2));
    if (clean.charAt(i + 3) !== "=") out.push(((c & 3) << 6) | d);
  }
  return new Uint8Array(out);
}
function concatBytes() {
  let len = 0;
  for (let i = 0; i < arguments.length; i++) len += arguments[i].length;
  const out = new Uint8Array(len);
  let off = 0;
  for (let i = 0; i < arguments.length; i++) { out.set(arguments[i], off); off += arguments[i].length; }
  return out;
}
function u32be(v) {
  return new Uint8Array([(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]);
}
function u16be(v) { return new Uint8Array([(v >>> 8) & 255, v & 255]); }
function lpBytes(data) { return concatBytes(u16be(data.length), data); }
function lpStr(s) { return lpBytes(utf8Bytes(s)); }
function randBytes(n) {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256);
  return out;
}
function randHex(n) { return bytesToHex(randBytes(n)); }
function uuidV4() {
  const b = randBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = bytesToHex(b);
  return h.substr(0, 8) + "-" + h.substr(8, 4) + "-" + h.substr(12, 4) + "-" + h.substr(16, 4) + "-" + h.substr(20, 12);
}
function sha256HexStr(s) { return bytesToHex(_sha256(utf8Bytes(s))); }

// ---------------- SHA-1 (纯 JS) ----------------
function sha1Bytes(msg) {
  const ml = msg.length;
  const bitLenHi = Math.floor(ml / 0x20000000), bitLenLo = (ml << 3) >>> 0;
  const padded = new Uint8Array((((ml + 9 + 63) >> 6) << 6));
  padded.set(msg); padded[ml] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 4, bitLenLo);
  dv.setUint32(padded.length - 8, bitLenHi);
  let h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0;
  const w = new Int32Array(80);
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getInt32(off + i * 4);
    for (let i = 16; i < 80; i++) { const x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (x << 1) | (x >>> 31); }
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      let f, k;
      if (i < 20) { f = (b & c) | ((~b) & d); k = 0x5A827999; }
      else if (i < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; }
      else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; }
      else { f = b ^ c ^ d; k = 0xCA62C1D6; }
      const tmp = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) | 0;
      e = d; d = c; c = (b << 30) | (b >>> 2); b = a; a = tmp;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0;
  }
  const out = new Uint8Array(20);
  const od = new DataView(out.buffer);
  od.setInt32(0, h0); od.setInt32(4, h1); od.setInt32(8, h2); od.setInt32(12, h3); od.setInt32(16, h4);
  return out;
}
function sha1HexStr(s) { return bytesToHex(sha1Bytes(utf8Bytes(s))); }

// ---------------- MD5 (纯 JS) ----------------
const _MD5_S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
const _MD5_K = [];
for (let i = 0; i < 64; i++) _MD5_K.push(Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296));
function md5Bytes(msg) {
  const ml = msg.length;
  const padded = new Uint8Array((((ml + 9 + 63) >> 6) << 6));
  padded.set(msg); padded[ml] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, (ml << 3) >>> 0, true);
  dv.setUint32(padded.length - 4, Math.floor(ml / 0x20000000), true);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const M = new Uint32Array(16);
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) M[i] = dv.getUint32(off + i * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + _MD5_K[i] + M[g]) | 0;
      A = D; D = C; C = B;
      B = (B + ((F << _MD5_S[i]) | (F >>> (32 - _MD5_S[i])))) | 0;
    }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
  }
  const out = new Uint8Array(16);
  const od = new DataView(out.buffer);
  od.setInt32(0, a0, true); od.setInt32(4, b0, true); od.setInt32(8, c0, true); od.setInt32(12, d0, true);
  return out;
}
function md5HexStr(s) { return bytesToHex(md5Bytes(utf8Bytes(s))); }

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
async function httpRequest(reqObj) {
  if (!globalThis.Host || !Host.http || typeof Host.http.request !== "function") {
    lpThrow("HOST_UNAVAILABLE", "Host.http.request is not available", {});
  }
  try {
    const timeoutMs = Number(reqObj && reqObj.timeoutMs) || 15000;
    const res = await Host.http.request({
      url: String((reqObj && reqObj.url) || ""),
      method: String((reqObj && reqObj.method) || "GET").toUpperCase(),
      headers: (reqObj && reqObj.headers) || {},
      body: reqObj && reqObj.body !== undefined ? reqObj.body : undefined,
      insecureTls: true,
      timeout: Math.max(5, Math.ceil(timeoutMs / 1000)),
    });
    if (!res) return { status: 0, text: "" };
    const status = typeof res.status === "number" ? res.status : 0;
    let text = "";
    if (typeof res.bodyText === "string" && res.bodyText) text = res.bodyText;
    else if (typeof res.body === "string") text = res.body;
    return { status: status, text: text };
  } catch (e) {
    return { status: 0, text: "" };
  }
}

async function httpJson(method, url, headers, bodyStr, timeoutMs) {
  const reqObj = { url: url, method: method, headers: headers || {}, timeoutMs: timeoutMs || 20000 };
  if (bodyStr !== undefined && bodyStr !== null) reqObj.body = bodyStr;
  const r = await httpRequest(reqObj);
  if (r.status >= 200 && r.status < 300 && r.text) {
    try { return JSON.parse(r.text); } catch (e) { return {}; }
  }
  const err = new Error("HTTP " + r.status + " " + url.split("?")[0]);
  err.status = r.status;
  throw err;
}
function formEncode(obj) {
  const parts = [];
  Object.keys(obj).forEach(function (k) { parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(obj[k])); });
  return parts.join("&");
}

// ---------------- TEA + cKey (央视频 bk 签名, 与站源逐字节一致) ----------------
const CK_PLATFORM = 4330403;
const CK_APPVER = "V8.22.1035.3031";
const CK_TEA = hexToBytes("59b2f7cf725ef43c34fdd7c123411ed3");
const CK_GTEA = hexToBytes("110DBEC10C23E7D2E56A1CAD6914EF1B");
const CK_XOR = [0x84, 0x2e, 0xed, 0x08, 0xf0, 0x66, 0xe6, 0xea, 0x48, 0xb4, 0xca, 0xa9, 0x91, 0xed, 0x6f, 0xf3];
const CK_GXOR = [0xb3, 0xc9, 0x53, 0xa0, 0x69, 0x13, 0xad, 0x4d];

function teaBlock(yIn, zIn, k) {
  let y = yIn >>> 0, z = zIn >>> 0, s = 0;
  for (let i = 0; i < 16; i++) {
    s = (s + 0x9e3779b9) >>> 0;
    const a1 = (((z << 4) >>> 0) + k[0]) >>> 0;
    const a2 = (z + s) >>> 0;
    const a3 = ((z >>> 5) + k[1]) >>> 0;
    y = (y + (a1 ^ a2 ^ a3)) >>> 0;
    const b1 = (((y << 4) >>> 0) + k[2]) >>> 0;
    const b2 = (y + s) >>> 0;
    const b3 = ((y >>> 5) + k[3]) >>> 0;
    z = (z + (b1 ^ b2 ^ b3)) >>> 0;
  }
  return [y, z];
}
function readU32be(bytes, off) {
  return ((bytes[off] << 24) | (bytes[off + 1] << 16) | (bytes[off + 2] << 8) | bytes[off + 3]) >>> 0;
}
function teaPacket(data, keyBytes, randFn) {
  const k = [readU32be(keyBytes, 0), readU32be(keyBytes, 4), readU32be(keyBytes, 8), readU32be(keyBytes, 12)];
  const pad = (8 - ((data.length + 10) % 8)) % 8;
  const rnd = randFn || randBytes;
  const head = rnd(pad + 3);
  const plain = new Uint8Array(1 + pad + 2 + data.length + 7);
  plain[0] = (head[0] & 0xf8) | pad;
  for (let i = 0; i < pad; i++) plain[1 + i] = head[1 + i];
  plain[1 + pad] = head[1 + pad]; plain[2 + pad] = head[2 + pad];
  plain.set(data, 3 + pad);
  const out = new Uint8Array(plain.length);
  let pp = new Uint8Array(8), pc = new Uint8Array(8);
  for (let off = 0; off < plain.length; off += 8) {
    const mixed = new Uint8Array(8);
    for (let i = 0; i < 8; i++) mixed[i] = plain[off + i] ^ pc[i];
    const enc = teaBlock(readU32be(mixed, 0), readU32be(mixed, 4), k);
    const eb = concatBytes(u32be(enc[0]), u32be(enc[1]));
    const cipher = new Uint8Array(8);
    for (let i = 0; i < 8; i++) cipher[i] = eb[i] ^ pp[i];
    out.set(cipher, off);
    pp = mixed; pc = cipher;
  }
  return out;
}
function cksum(buf) {
  let v = 0;
  for (let i = 0; i < buf.length; i++) v = (0x83 * v + buf[i]) % 0x80000000;
  return v;
}
function ckGuard(ts, guid, randFn) {
  function tail(v) { const t = String(v); return t.length >= 5 ? t.slice(-5) : ""; }
  const body = concatBytes(
    u32be(ts), lpStr(tail(guid)), lpStr(tail("null")), lpStr(tail("null")), lpStr("-1"));
  const plain = lpBytes(body);
  let enc = concatBytes(teaPacket(plain, CK_GTEA, randFn), u32be(cksum(plain)));
  const out = new Uint8Array(enc.length);
  for (let i = 0; i < enc.length; i++) out[i] = enc[i] ^ CK_GXOR[i & 7];
  return bytesToHex(out).toUpperCase();
}
function makeCKey(channelId, opts) {
  opts = opts || {};
  const ts = opts.ts || Math.floor(Date.now() / 1000);
  const guid = opts.guid || randHex(16);
  const uid = opts.uid || bytesToHex(randBytes(4)).toUpperCase();
  const randFn = opts.randFn || null;
  const guard = ckGuard(ts, guid, randFn);
  const body = concatBytes(
    hexToBytes("0000004200000004000004d2"),
    u32be(CK_PLATFORM), u32be(0), u32be(ts),
    lpStr("dcgh"), lpStr("_zj1A5Gh6QYcxWjIUGos2w=="), lpStr(CK_APPVER),
    lpStr(String(channelId)), lpStr(guid),
    u32be(1), u32be(1), lpStr(uid), lpStr("nil"),
    lpStr("57eab0c4-2c58-44c6-8ae9-dd2757525dc5"), lpStr("nil"), lpStr("v0.1.000"),
    lpStr("com.cctv.yangshipin.app.iphone"), lpStr(String(CK_PLATFORM)),
    lpStr("ex_json_bus"), lpStr("ex_json_vs"), lpStr(guard));
  let pkt = concatBytes(u16be(body.length), body);
  const sum = cksum(pkt);
  pkt = concatBytes(pkt.subarray(0, 18), u32be(sum), pkt.subarray(22));
  let enc = concatBytes(teaPacket(pkt, CK_TEA, randFn), u32be(cksum(pkt)));
  const xored = new Uint8Array(enc.length);
  for (let i = 0; i < enc.length; i++) xored[i] = enc[i] ^ CK_XOR[i & 15];
  const b64 = bytesToB64(xored).replace(/\+/g, "_").replace(/\//g, "-").replace(/=+$/, "");
  return { cKey: "--01" + b64, guid: guid, ts: ts, flowId: uuidV4().replace(/-/g, "").toUpperCase() + "_" + CK_PLATFORM };
}

// ---------------- 源1: bk 直播地址 ----------------
const BK_H264 = bytesToB64(utf8Bytes("H(30:1080,60:1080|30:1080,60:1080)"));
const bkCache = {}; // slug -> {at, urls}
const BK_TTL_MS = 120000;

async function bkPlayurls(ch) {
  const t = makeCKey(ch.sid);
  const q = {
    atime: "120", livepid: ch.pid, cnlid: ch.sid,
    appVer: CK_APPVER, app_version: "300090", caplv: "1", cmd: "2",
    defn: ch.defn || "fhd", device: "iPhone", encryptVer: "4.2", getpreviewinfo: "0",
    hevclv: "0", lang: "zh-Hans_CN", livequeue: "0", logintype: "1",
    nettype: "1", newnettype: "1", newplatform: String(CK_PLATFORM),
    platform: String(CK_PLATFORM), sdtfrom: "v3021", spacode: "23",
    spaudio: "1", spdemuxer: "6", spdrm: "2", spdynamicrange: "1",
    spflv: "1", spflvaudio: "1", sphdrfps: "60", sphttps: "1",
    spvcode: BK_H264, spvideo: "4", stream: "1", system: "1",
    sysver: "ios18.2.1", uhd_flag: "0", cKey: t.cKey, guid: t.guid,
    fntick: String(t.ts), flowid: t.flowId, playbacktime: "0"
  };
  const url = "https://bkliveinfo.ysp.cctv.cn/?" + formEncode(q);
  const p = await httpJson("GET", url, { "User-Agent": BK_UA, "Accept": "application/json" }, null, 15000);
  if (!p || parseInt(p.iretcode, 10) !== 0) {
    throw new Error("bkliveinfo iretcode=" + (p && p.iretcode) + " " + ((p && p.errinfo) || ""));
  }
  let urls = [];
  if (p.playurl) urls.push(String(p.playurl));
  const bu = p.backurl_list || p.backurlList || p.backurl;
  if (Array.isArray(bu)) {
    bu.forEach(function (it) {
      if (typeof it === "string") urls.push(it);
      else if (it && typeof it === "object") urls.push(String(it.url || it.playurl || ""));
    });
  } else if (typeof bu === "string") {
    urls = urls.concat(bu.split(/[;,]/));
  }
  const seen = {};
  urls = urls.filter(function (u) {
    if (!u || u.indexOf(".cctv.") < 0 || seen[u]) return false;
    seen[u] = 1; return true;
  });
  urls.sort(function (a, b) {
    const sa = a.indexOf("bklive-") >= 0 ? 0 : 1, sb = b.indexOf("bklive-") >= 0 ? 0 : 1;
    if (sa !== sb) return sa - sb;
    return a < b ? -1 : (a > b ? 1 : 0);
  });
  if (!urls.length) throw new Error("bkliveinfo: no playurl");
  return urls;
}
async function bkResolve(ch, fresh) {
  const hit = bkCache[ch.slug];
  if (!fresh && hit && (Date.now() - hit.at) < BK_TTL_MS) return hit.urls;
  const urls = await bkPlayurls(ch);
  bkCache[ch.slug] = { at: Date.now(), urls: urls };
  return urls;
}

// ---------------- 源1: YSPTP v9.5 (央视频电视投屏助手, 随机电视身份 + 云端注册) ----------------
const AK = "9f5c54c4ed0e50109b800f7e28fec205";
const TP_VERSION = "1.4.1";
const TP_CHANNEL = "dangbei";
const TP_UA = "cctv_app_tv";
const TP_APP_NAME = "央视频电视投屏助手";
const REPORT_APP_KEY = "1178c84d-4818-44ff-b415-02106e87e144";
const DEFAULT_LIVE_USER_ID = "BAEBFF2B-C516-4F34-ABC0-A824A6461CBD";
const APP_START_URL = "https://ytpaddr.cctv.cn/gsnw/api/app/start/v1/01";
const CLOUD_GET_URL = "https://ytpcloudws.cctv.cn/cloudps/wssapi/device/v2/get";
const CLOUD_REGISTER_URL = "https://ytpcloudws.cctv.cn/cloudps/wssapi/device/v2/register";
const REPORT_SINGLE_URL = "https://ytpdata.cctv.cn/das/app/data/message/single";
const LIVE01_URL = "https://ytpaddr.cctv.cn/gsnw/api/live/v1/01";
const LIVE02_URL = "https://ytpaddr.cctv.cn/gsnw/api/live/v1/02";
const VDN_URL = "https://ytpvdn.cctv.cn/cctvmobileinf/rest/cctv/videoliveUrl/getstream";
const RSA_N_HEX = "90a78bcb8cb058b4a7064c11caa6201771cc223d39579bae8791e3c84b193969eed4d1eede33d0bf7b2bdf6c3040d62fe6a6a9b0d5e63602d40c7b601d9c6a3d00185e5b63491734aa1703dbceadeb6c0e20721df335d2decd49cb8ae0538aa3416cc8f6ba7fd6c134a4cb26c136896b8cee2798b3f15c05f00bf9a09d64f87c58fbf1cb9e33655b586658ba6e0d89a4658b80a131dad5519e1d087d144288f1970bdc64d0a614a15280be2a0dcfd61194553b4261aa66ccf4b996401dc1e6eecf0bd309f1a24c4ad86429cf05449e57b0559608ed2d8222dbd2af1746bc147b0931f7bf51d1dcc96fd18a1b0860eb4341c451a45197c8f5db56bcc526c7b6e1";
const RSA_E = 65537;
const RSA_K = 256;

function javaHashCode(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
function gcmKey(keyStr) {
  const raw = utf8Bytes(String(keyStr || ""));
  const out = new Uint8Array(32);
  for (let i = 0; i < Math.min(raw.length, 32); i++) out[i] = raw[i];
  return out;
}
function aesGcmDecryptB64(b64, keyStr) {
  const raw = b64ToBytes(String(b64 || "").replace(/\s+/g, ""));
  if (raw.length <= 12) throw new Error("AES-GCM payload too short");
  const nonce = raw.slice(0, 12), rest = raw.slice(12);
  const pt = _aesGcmDecrypt(gcmKey(keyStr), nonce, rest, new Uint8Array(0));
  return utf8Decode(pt);
}
function aesGcmEncryptB64(text, keyStr) {
  const nonce = randBytes(12);
  const ct = _aesGcmEncrypt(gcmKey(keyStr), nonce, utf8Bytes(String(text || "")), new Uint8Array(0));
  return bytesToB64(concatBytes(nonce, ct));
}
// RSA-OAEP-SHA256 (设备注册 device_id 加密; 需 BigInt, 无 BigInt 时跳过注册)
function _mgf1Sha256(seed, len) {
  const out = [];
  let done = 0, ctr = 0;
  while (done < len) {
    const h = _sha256(concatBytes(seed, u32be(ctr)));
    for (let i = 0; i < h.length && done < len; i++, done++) out.push(h[i]);
    ctr++;
  }
  return new Uint8Array(out);
}
function _bytesToBigInt(bytes) {
  let v = 0n;
  for (let i = 0; i < bytes.length; i++) v = (v << 8n) | BigInt(bytes[i]);
  return v;
}
function _bigIntToBytes(v, k) {
  const out = new Uint8Array(k);
  for (let i = k - 1; i >= 0; i--) { out[i] = Number(v & 255n); v >>= 8n; }
  return out;
}
function rsaOaepEncryptBlock(msgBytes, seed) {
  const lHash = _sha256(new Uint8Array(0));
  const psLen = RSA_K - msgBytes.length - 2 * 32 - 2;
  if (psLen < 0) throw new Error("RSA message too long");
  const db = new Uint8Array(RSA_K - 32 - 1);
  db.set(lHash, 0);
  db[32 + psLen] = 1;
  db.set(msgBytes, 32 + psLen + 1);
  const dbMask = _mgf1Sha256(seed, db.length);
  const maskedDb = new Uint8Array(db.length);
  for (let i = 0; i < db.length; i++) maskedDb[i] = db[i] ^ dbMask[i];
  const seedMask = _mgf1Sha256(maskedDb, 32);
  const maskedSeed = new Uint8Array(32);
  for (let i = 0; i < 32; i++) maskedSeed[i] = seed[i] ^ seedMask[i];
  const em = new Uint8Array(RSA_K);
  em.set(maskedSeed, 1);
  em.set(maskedDb, 33);
  const n = _bytesToBigInt(hexToBytes(RSA_N_HEX));
  let m = _bytesToBigInt(em), e = BigInt(RSA_E), c = 1n, base = m % n, exp = e;
  while (exp > 0n) { if (exp & 1n) c = (c * base) % n; base = (base * base) % n; exp >>= 1n; }
  return _bigIntToBytes(c, RSA_K);
}
function rsaEncryptDeviceId(text) {
  const data = utf8Bytes(String(text));
  const chunk = RSA_K - 2 * 32 - 2;
  const blocks = [];
  for (let i = 0; i < data.length; i += chunk) {
    blocks.push(rsaOaepEncryptBlock(data.slice(i, i + chunk), randBytes(32)));
  }
  return bytesToB64(concatBytes.apply(null, blocks));
}
// 设备身份 (随机 8K 电视模板 + 随机 android_id/mac, 与 v9.5 一致)
function sanitizeId(v) {
  let out = "", lastUs = false;
  const s = String(v || "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (/[A-Za-z0-9]/.test(ch)) { out += ch.toLowerCase(); lastUs = false; }
    else if (!lastUs) { out += "_"; lastUs = true; }
  }
  return out.replace(/^_+|_+$/g, "");
}
function randHexStr(n) {
  const hex = "0123456789abcdef";
  let s = "";
  for (let i = 0; i < n; i++) s += hex[Math.floor(Math.random() * 16)];
  return s;
}
function randMac() {
  const b = randBytes(6);
  b[0] = (b[0] | 2) & 254;
  return Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(":");
}
function profileFromTemplate(t, androidId, mac) {
  const brandId = sanitizeId(t.brand), modelId = sanitizeId(t.model);
  const device = brandId + "_" + modelId, product = device;
  const parts = String(t.screen_param).split("-");
  const resolution = (parts.length >= 2 && parts[0] && parts[1]) ? (parts[0] + "*" + parts[1]) : "3840*2160";
  return {
    android_id: androidId, mac: mac, hardware: t.hardware, board: t.board, brand: t.brand,
    device: device, manufacturer: t.manufacturer, model: t.model, product: product,
    tags: "release-keys", build_type: "user", user: "build", resolution: resolution,
    display: t.model + "-user 13 " + t.version_id + " 2024 release-keys",
    version_id: t.version_id, host: brandId + "-tv-build",
    fingerprint: t.manufacturer + "/" + product + "/" + device + ":13/" + t.version_id + "/2024:user/release-keys",
    report_model: t.report_model, screen_param: t.screen_param, cast_model: t.cast_model
  };
}
function newDeviceProfile() {
  const t = DEVICE_TEMPLATES[Math.floor(Math.random() * DEVICE_TEMPLATES.length)];
  return profileFromTemplate(t, randHexStr(16), randMac());
}
function xuidV95(p) {
  const buildStr = "1698" + p.hardware + p.board + p.brand + p.device + p.manufacturer + p.model +
    p.product + p.tags + p.build_type + p.user + p.resolution + p.mac;
  const msb = BigInt.asUintN(64, BigInt(javaHashCode(buildStr)));
  const lsb = BigInt.asUintN(64, BigInt(javaHashCode(p.model)));
  const uuidPart = ((msb << 64n) | lsb).toString(16).padStart(32, "0");
  return sha1HexStr(p.android_id + "|" + uuidPart).toUpperCase();
}
function fingerprintV95(xuid, ms) {
  const day0 = 86400000 * Math.floor((Math.floor(ms / 1000) + 28800) / 86400) - 28800000;
  return sha256HexStr(sha256HexStr(AK + xuid + String(ms) + String(day0)));
}
function identityV95(p) {
  const xu = xuidV95(p);
  const fp = fingerprintV95(xu, Date.now());
  return {
    p: p, x_uid: xu, x_fingerprint: fp,
    headers: {
      "Accept": "application/json", "Accept-Language": "zh-CN,zh;q=0.8", "Referer": "api.cctv.cn",
      "User-Agent": TP_UA, "UID": p.android_id, "appChannel": TP_CHANNEL, "X-Uid": xu,
      "X-Fingerprint": fp, "X-Version": TP_VERSION, "Content-Type": "application/json; charset=utf-8",
      "Connection": "Keep-Alive", "Accept-Encoding": "gzip", "Cache-Control": "no-cache"
    }
  };
}
function freshHeadersV95(template, ctype, accept, forceTs) {
  const h = {};
  if (accept !== null && accept !== undefined) h["Accept"] = accept;
  h["X-Timestamp"] = String(forceTs !== null && forceTs !== undefined ? forceTs : Date.now());
  h["X-Nonce"] = uuidV4();
  const copy1 = ["Accept-Language", "Referer", "User-Agent", "UID", "appChannel", "X-Uid", "X-Fingerprint", "X-Version"];
  copy1.forEach(function (k) { if (template[k] !== undefined) h[k] = template[k]; });
  if (ctype) h["Content-Type"] = ctype;
  const copy2 = ["Connection", "Accept-Encoding", "Cache-Control"];
  copy2.forEach(function (k) { if (template[k] !== undefined) h[k] = template[k]; });
  return h;
}
function fld(v, limit) { const s = String(v === null || v === undefined ? "" : v); return limit >= 0 ? s.slice(0, limit) : s; }
function inferOsVersion(p) {
  const fp = String(p.fingerprint || "");
  const idx = fp.indexOf(":");
  if (idx >= 0) {
    const tail = fp.slice(idx + 1);
    const slash = tail.indexOf("/");
    if (slash >= 0) return tail.slice(0, slash);
  }
  return "";
}
function reportCommonV95(p, xuid, version, sdkVersion, dataTimeMs) {
  const v = {};
  v.android_id = fld(p.android_id, 64);
  v.app_channel = fld(TP_CHANNEL, 50);
  v.app_key = fld(REPORT_APP_KEY, 64);
  v.app_language = "CHINESE";
  v.app_version = fld(version, 30);
  v.cctv_id = fld(xuid, 64);
  v.data_time = fld(dataTimeMs, 13);
  v.device_board = fld(p.board, 64);
  v.device_brand = fld(p.brand, 64);
  v.device_builder_type = fld(p.build_type, 64);
  v.device_display = fld(p.display, 64);
  v.device_fingerprint = fld(p.fingerprint, 128);
  v.device_hardware = fld(p.hardware, 64);
  v.device_host = fld(p.host, 128);
  v.device_id = fld(p.android_id, 64);
  v.device_manufacturer = fld(p.manufacturer, 64);
  v.device_model = fld(p.report_model || p.model, 50);
  v.device_params = fld(p.device, 64);
  v.device_product = fld(p.product, 64);
  v.device_resolution = fld(p.resolution, 20);
  v.device_tags = fld(p.tags, 64);
  v.device_type = "TV";
  v.device_user = fld(p.user, 30);
  v.device_version_id = fld(p.version_id, 64);
  v.idfa = "";
  v.idfv = "";
  v.imei = "";
  v.mac = fld(p.mac, 64);
  v.os_version = fld(inferOsVersion(p), 20);
  v.sdk_version = fld(sdkVersion, 30);
  v.system_type = "Android";
  v.user_id = "";
  return v;
}
function compactJsonEscaped(obj) {
  return JSON.stringify(obj).replace(/\//g, "\\/");
}
function parseResultCode(value) {
  if (!value || typeof value !== "object") return null;
  const keys = ["result", "code", "errCode", "errcode", "ret"];
  for (let i = 0; i < keys.length; i++) {
    const raw = value[keys[i]];
    if (typeof raw === "number") return raw;
    if (typeof raw === "string" && /^-?\d+$/.test(raw)) return parseInt(raw, 10);
  }
  const subs = ["data", "error", "response"];
  for (let i = 0; i < subs.length; i++) {
    if (value[subs[i]] && typeof value[subs[i]] === "object") {
      const f = parseResultCode(value[subs[i]]);
      if (f !== null) return f;
    }
  }
  return null;
}
function extractGuid(value) {
  if (value && typeof value === "object" && value.data && typeof value.data === "object" &&
      typeof value.data.guid === "string") return value.data.guid;
  return "";
}
// 会话: app/start -> 云端注册 -> 心跳 (与 v9.5 bootstrap 同序)
let TP_PROFILE = null, TP_SES = null, TP_SES_AT = 0;
const TP_SES_TTL_MS = 20 * 60 * 1000;
async function tpAppStart(ident) {
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const tokenMs = Date.now();
    const xfp = fingerprintV95(ident.x_uid, tokenMs);
    ident.x_fingerprint = xfp;
    ident.headers["X-Fingerprint"] = xfp;
    const body = { key: "app_start_d1", value: reportCommonV95(ident.p, ident.x_uid, TP_VERSION, "", Date.now()) };
    const headers = freshHeadersV95(ident.headers, "application/json", "application/json", tokenMs);
    headers["UID"] = "";
    try {
      const value = await httpJson("POST", APP_START_URL, headers, compactJsonEscaped(body), 20000);
      let enc = "";
      const data = value && value.data;
      if (data && typeof data === "object") { const kv = data.key !== undefined ? data.key : data; if (typeof kv === "string") enc = kv; }
      else if (typeof data === "string") enc = data;
      if (enc) return aesGcmDecryptB64(enc, xfp.slice(0, 32));
      lastErr = new Error("app/start: empty key");
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error("app/start failed");
}
async function tpCloudRegister(ident) {
  if (typeof BigInt !== "function") return "";
  const bodyStr = JSON.stringify({ device_name: TP_APP_NAME, device_id: rsaEncryptDeviceId(ident.x_uid) });
  async function call(url) {
    return httpJson("POST", url, freshHeadersV95(ident.headers, "application/json", "application/json", null), bodyStr, 20000);
  }
  let value = await call(CLOUD_GET_URL);
  let result = parseResultCode(value);
  let guid = extractGuid(value);
  if (guid || (result !== 601 && result !== 2)) return guid;
  let lastResult = null;
  for (let i = 0; i < 2; i++) {
    value = await call(CLOUD_REGISTER_URL);
    lastResult = parseResultCode(value);
    guid = extractGuid(value);
    if (guid || lastResult !== 695) break;
  }
  if (guid) return guid;
  if (lastResult === 0 || lastResult === 694 || lastResult === 2) {
    value = await call(CLOUD_GET_URL);
    return extractGuid(value);
  }
  return "";
}
async function tpHeartbeat(ident, guid) {
  const value = reportCommonV95(ident.p, ident.x_uid, TP_VERSION, "", Date.now());
  value.network_type = "WiFi";
  value.guid = guid;
  value.other = "";
  await httpJson("POST", REPORT_SINGLE_URL, freshHeadersV95(ident.headers, "application/json", "application/json", null),
    JSON.stringify({ key: "app_heartbeat", value: value }), 15000);
}
async function tpBootstrap(rotate) {
  if (rotate || !TP_PROFILE) TP_PROFILE = newDeviceProfile();
  const ident = identityV95(TP_PROFILE);
  const sessionKey = await tpAppStart(ident);
  let guid = "";
  try { guid = await tpCloudRegister(ident); } catch (e) { guid = ""; }
  if (guid) { try { await tpHeartbeat(ident, guid); } catch (e) {} }
  TP_SES = { ident: ident, sessionKey: sessionKey, guid: guid };
  TP_SES_AT = Date.now();
  return TP_SES;
}
async function tpSession(rotate) {
  if (!rotate && TP_SES && (Date.now() - TP_SES_AT) < TP_SES_TTL_MS) return TP_SES;
  return tpBootstrap(rotate);
}
async function tpLive01(ses, liveId) {
  const body = {
    screenParam: ses.ident.p.screen_param, rate: "", systemType: "ios", model: ses.ident.p.cast_model,
    id: liveId, userId: DEFAULT_LIVE_USER_ID, clientSign: "cctvVideo",
    deviceId: { serial: "", imei: "", android_id: "" }
  };
  const value = await httpJson("POST", LIVE01_URL, freshHeadersV95(ses.ident.headers, "application/json", "application/json", null),
    JSON.stringify(body), 20000);
  const data = value && value.data;
  const videos = data && (data.videoList || data.videos);
  if (!Array.isArray(videos)) throw new Error("live/v1/01 missing videos");
  let video = null, fallback = null;
  for (let i = 0; i < videos.length; i++) {
    const item = videos[i];
    if (!item || typeof item.url !== "string" || !item.url) continue;
    if (!fallback) fallback = item;
    if (item.rate === "36p") { video = item; break; }
  }
  video = video || fallback;
  if (!video) throw new Error("live/v1/01 no usable URL");
  let liveUrl = video.url;
  if (liveUrl.indexOf("http://") !== 0 && liveUrl.indexOf("https://") !== 0) {
    liveUrl = aesGcmDecryptB64(liveUrl, ses.sessionKey);
  }
  return { liveUrl: liveUrl, rate: typeof video.rate === "string" ? video.rate : "", rateName: typeof video.rateName === "string" ? video.rateName : "" };
}
async function tpLive02(ses) {
  const encGuid = aesGcmEncryptB64("", ses.sessionKey);
  const value = await httpJson("POST", LIVE02_URL, freshHeadersV95(ses.ident.headers, "application/json", "application/json", null),
    JSON.stringify({ guid: encGuid }), 20000);
  const data = value && value.data;
  let enc = null;
  if (data && typeof data === "object") {
    if (typeof data.appSecret === "string") enc = data.appSecret;
    else if (typeof data.app_secret === "string") enc = data.app_secret;
  } else if (typeof data === "string") enc = data;
  if (!enc) throw new Error("live/v1/02 missing appSecret");
  return aesGcmDecryptB64(enc, ses.sessionKey);
}
function tpRandomStr() {
  function h(n, w) { return ("00000000" + Math.floor(Math.random() * n).toString(16)).slice(-w); }
  return h(4294967296, 8) + "-0000-" + h(65536, 4) + "-0000-00000000" + h(65536, 4);
}
async function tpVdn(ses, liveUrl, secret) {
  const rnd = tpRandomStr();
  const sign = md5HexStr(AK + secret + rnd);
  const headers = freshHeadersV95(ses.ident.headers, "application/x-www-form-urlencoded", null, null);
  headers["APPID"] = AK;
  headers["APPSIGN"] = sign;
  headers["APPRANDOMSTR"] = rnd;
  const appcommon = JSON.stringify({ adid: "", an: TP_APP_NAME, ap: TP_UA, av: TP_VERSION });
  const value = await httpJson("POST", VDN_URL, headers, formEncode({ appcommon: appcommon, url: liveUrl }), 20000);
  let ok = false, url = "";
  if (value && typeof value === "object") {
    const s = value.succeed;
    const ss = typeof s === "string" ? s.replace(/"/g, "") : (s === null || s === undefined ? "" : String(s));
    if (ss === "1" && typeof value.url === "string") { ok = true; url = value.url; }
  }
  if (!ok) throw new Error("VDN did not return final URL");
  return { url: url, sign: sign, rnd: rnd };
}
const tpCache = {}; // slug -> {at, entry}
const TP_TTL_MS = 240000;
function tpSessionInvalidating(e) {
  if (!e) return false;
  if (e.status === 400 || e.status === 401 || e.status === 403) return true;
  const msg = String(e.message || "");
  return /decrypt|session|missing videos|no usable URL|missing appSecret|did not return/i.test(msg);
}
async function tpResolveOnce(ch) {
  const ses = await tpSession(false);
  const l1 = await tpLive01(ses, ch.ys);
  const secret = await tpLive02(ses);
  const vdn = await tpVdn(ses, l1.liveUrl, secret);
  const headers = {
    "UID": ses.ident.p.android_id, "APPID": AK, "Referer": "api.cctv.cn",
    "User-Agent": TP_UA, "APPRANDOMSTR": vdn.rnd, "APPSIGN": vdn.sign
  };
  let rateName = l1.rateName || "高码率";
  if (TRUE_4K[ch.slug]) { if (/8K/.test(rateName)) rateName = "4K超高清"; }
  else if (/^(8K|4K)(高清|超高清)$/.test(rateName)) rateName = "高码率";
  return { url: vdn.url, rate: l1.rate, rateName: rateName, headers: headers, ua: TP_UA };
}
async function tpResolve(ch, fresh) {
  const now = Date.now();
  const hit = tpCache[ch.slug];
  if (!fresh && hit && (now - hit.at) < TP_TTL_MS) return hit.entry;
  let entry;
  try {
    entry = await tpResolveOnce(ch);
  } catch (e) {
    if (!tpSessionInvalidating(e)) throw e;
    TP_SES = null;
    await tpBootstrap(true); // 换新设备身份重试一次 (v9.5 rotate-on-400)
    entry = await tpResolveOnce(ch);
  }
  tpCache[ch.slug] = { at: now, entry: entry };
  return entry;
}

// ---------------- 频道目录 ----------------
const TRUE_4K = { cctv4k: 1, cctv8k: 1, cctv164k: 1 };
const LOGO_OVERRIDE = {
  cctv5p: "CCTV5+.png", cctv4k: "CCTV4K.png", cctv8k: "CCTV8K.png",
  cctv164k: "CCTV16.png",
  cgtn: "CGTN.png",
  cgtnfr: "CGTN法语.png", cgtnru: "CGTN俄语.png", cgtnar: "CGTN阿语.png",
  cgtnes: "CGTN西语.png", cgtndoc: "CGTN纪录.png",
  cctvfyjc: "风云剧场.png", cctvdyjc: "第一剧场.png", cctvhjjc: "怀旧剧场.png",
  cetv1: "CETV1.png", guoxue: "国学.png"
};
const LOGO_BASE = "https://cdn.jsdelivr.net/gh/fanmingming/live@main/tv/";
function logoUrl(ch) {
  let f = LOGO_OVERRIDE[ch.slug] || "";
  if (!f) {
    const m = /^cctv(\d+)$/.exec(ch.slug);
    if (m) f = "CCTV" + m[1] + ".png";
    else if (/ws$/.test(ch.slug)) f = ch.name + ".png";
  }
  return f ? LOGO_BASE + encodeURIComponent(f) : "";
}
function classify(slug) {
  const cats = [];
  if ((/^cctv\d+$/.test(slug) || slug === "cctv5p") && !TRUE_4K[slug]) cats.push("cctv");
  if (TRUE_4K[slug]) cats.push("4k");
  if (slug === "cctvfyjc" || slug === "cctvdyjc" || slug === "cctvhjjc") cats.push("premium");
  if (/ws$/.test(slug) || slug === "cetv1") cats.push("satellite");
  if (slug.indexOf("cgtn") === 0) cats.push("cgtn");
  if (slug === "guoxue") cats.push("other");
  return cats;
}
const CATEGORIES = [
  { id: "cctv", title: "央视频道" },
  { id: "satellite", title: "卫视频道" },
  { id: "cgtn", title: "CGTN" },
  { id: "4k", title: "4K超清" },
  { id: "premium", title: "付费剧场" },
  { id: "other", title: "其他" }
];
const CH_BY_SLUG = {};
CHANNELS.forEach(function (c) { CH_BY_SLUG[c.slug] = c; });
function roomModel(ch) {
  const logo = logoUrl(ch);
  let remarks = "央视频";
  if (TRUE_4K[ch.slug]) remarks = "央视频 | 真4K";
  return {
    userName: ch.name,
    roomTitle: ch.name,
    roomCover: logo,
    userHeadImg: logo,
    liveState: "1",
    userId: "",
    roomId: ch.slug,
    liveWatchedCount: "0",
    remarks: remarks
  };
}
function roomsForCategory(catId) {
  const out = [];
  CHANNELS.forEach(function (c) {
    if (classify(c.slug).indexOf(catId) >= 0) out.push(roomModel(c));
  });
  return out;
}
function categoryIdOf(obj) {
  let s = "";
  if (typeof obj.id === "string" || typeof obj.id === "number") s = pickScalar(obj.id);
  if (!s && obj.category && (typeof obj.category.id === "string" || typeof obj.category.id === "number")) {
    s = pickScalar(obj.category.id);
  }
  if (!s) s = pickStr(obj, ["categoryId", "parentId", "tid", "typeId"]);
  return s;
}
function bkQuality(ch, url, idx) {
  return {
    roomId: ch.slug,
    title: "超清",
    qn: 1,
    url: url,
    liveCodeType: "m3u8",
    liveType: LIVE_TYPE,
    userAgent: UA,
    headers: { "User-Agent": UA, "Referer": "https://live.cctv.cn/" },
    requestContext: { src: "bk", slug: ch.slug, idx: String(idx) },
    playbackHints: { streamFormat: "hlsLive", isLive: true }
  };
}
function tpQuality(ch, entry) {
  return {
    roomId: ch.slug,
    title: entry.rateName ? ("超清 " + entry.rateName) : "超清",
    qn: 1,
    url: entry.url,
    liveCodeType: "m3u8",
    liveType: LIVE_TYPE,
    userAgent: entry.ua || TP_UA,
    headers: entry.headers,
    requestContext: { src: "tp", slug: ch.slug },
    playbackHints: { streamFormat: "hlsLive", isLive: true }
  };
}
function skeletonQuality(ch, src, cdnName) {
  return {
    roomId: ch.slug,
    title: "超清",
    qn: 1,
    url: "",
    liveCodeType: "m3u8",
    liveType: LIVE_TYPE,
    userAgent: src === "tp" ? TP_UA : UA,
    headers: src === "tp" ? { "User-Agent": TP_UA } : { "User-Agent": UA, "Referer": "https://live.cctv.cn/" },
    requestContext: { src: src, slug: ch.slug },
    playbackHints: { streamFormat: "hlsLive", isLive: true, selectionBehavior: "refreshOnSelect" }
  };
}
function cdnSkeleton(ch) {
  const cdns = [];
  if (ch.ys) cdns.push({ cdn: "投屏源", qualitys: [skeletonQuality(ch, "tp", "投屏源")] });
  if (ch.sid && ch.pid) cdns.push({ cdn: "直连源", qualitys: [skeletonQuality(ch, "bk", "直连源")] });
  return cdns;
}
async function resolveCdns(ch, fresh) {
  const cdns = [];
  let tpErr = null, bkErr = null;
  if (ch.ys) {
    try {
      const entry = await tpResolve(ch, fresh);
      cdns.push({ cdn: "投屏源", qualitys: [tpQuality(ch, entry)] });
    } catch (e) { tpErr = e; }
  }
  if (ch.sid && ch.pid) {
    try {
      const urls = await bkResolve(ch, fresh);
      urls.forEach(function (u, i) {
        cdns.push({ cdn: i === 0 ? "直连源" : ("直连源·备线" + i), qualitys: [bkQuality(ch, u, i)] });
      });
    } catch (e) { bkErr = e; }
  }
  if (!cdns.length) {
    const err = tpErr || bkErr;
    throw new Error("取流失败: " + (err ? err.message : "无可用源"));
  }
  return cdns;
}

// ---------------- 插件接口 ----------------
globalThis.LiveParsePlugin = {
  apiVersion: 1,

  async getCategories(payload) {
    return CATEGORIES.map(function (c) {
      return {
        id: c.id, title: c.title, icon: "", biz: "",
        subList: [{ id: c.id, parentId: c.id, title: "全部", icon: "", biz: "" }]
      };
    });
  },

  async getRooms(payload) {
    const obj = payloadObj(payload);
    const catId = categoryIdOf(obj) || "cctv";
    if (pickPage(obj) > 1) return [];
    return roomsForCategory(catId);
  },

  async search(payload) {
    const obj = payloadObj(payload);
    const kw = pickStr(obj, ["keyword", "keywords", "key", "query", "wd", "value"]);
    if (!kw || pickPage(obj) > 1) return [];
    const needle = kw.toLowerCase();
    const out = [];
    CHANNELS.forEach(function (c) {
      if (c.name.toLowerCase().indexOf(needle) >= 0 || c.slug.indexOf(needle) >= 0) out.push(roomModel(c));
    });
    return out.slice(0, 50);
  },

  async getRoomDetail(payload) {
    const obj = payloadObj(payload);
    const rid = roomIdOf(obj);
    const ch = CH_BY_SLUG[rid];
    if (!ch) lpThrow("INVALID_ARGS", "getRoomDetail: unknown room " + rid, {});
    const model = roomModel(ch);
    model.cdns = cdnSkeleton(ch);
    return model;
  },

  async getPlayback(payload) {
    const obj = payloadObj(payload);
    const rid = roomIdOf(obj);
    const ch = CH_BY_SLUG[rid];
    if (!ch) lpThrow("INVALID_ARGS", "getPlayback: unknown room " + rid, {});
    return resolveCdns(ch, false);
  },

  async refreshPlayback(payload) {
    const obj = payloadObj(payload);
    let quality = obj.quality || obj.selectedQuality || obj.currentQuality || null;
    if (!quality && obj.cdn && Array.isArray(obj.cdn.qualitys)) quality = obj.cdn.qualitys[0];
    if (!quality && Array.isArray(obj.qualitys)) quality = obj.qualitys[0];
    const ctx = (quality && quality.requestContext) || obj.requestContext || {};
    const slug = pickStr(ctx, ["slug"]) || roomIdOf(obj);
    const ch = CH_BY_SLUG[slug];
    if (!ch) lpThrow("INVALID_ARGS", "refreshPlayback: unknown room " + slug, {});
    const src = pickStr(ctx, ["src"]);
    if (src === "tp" && ch.ys) {
      const entry = await tpResolve(ch, true);
      const q = tpQuality(ch, entry);
      q.playbackHints.selectionBehavior = "direct";
      return q;
    }
    if ((src === "bk" || !src) && ch.sid && ch.pid) {
      const urls = await bkResolve(ch, true);
      let idx = parseInt(ctx.idx, 10);
      if (!(idx >= 0)) idx = 0;
      if (idx >= urls.length) idx = urls.length - 1;
      const q = bkQuality(ch, urls[idx], idx);
      q.playbackHints.selectionBehavior = "direct";
      return q;
    }
    lpThrow("PLAYBACK_UNAVAILABLE", "该频道暂无可用源", {});
  },

  async getLiveState(payload) {
    const obj = payloadObj(payload);
    const rid = roomIdOf(obj);
    const ch = CH_BY_SLUG[rid];
    if (!ch) return { liveState: "3" };
    try {
      if (ch.ys) { await tpResolve(ch, false); return { liveState: "1" }; }
      if (ch.sid && ch.pid) { await bkResolve(ch, false); return { liveState: "1" }; }
    } catch (e) {}
    return { liveState: "3" };
  },

  async getHomeFeed(payload) {
    const sections = [];
    ["cctv", "satellite", "4k"].forEach(function (catId) {
      const cat = null;
      let title = catId;
      CATEGORIES.forEach(function (c) { if (c.id === catId) title = c.title; });
      const rooms = roomsForCategory(catId).slice(0, 12);
      if (!rooms.length) return;
      sections.push({
        id: catId, kind: "rooms", title: title, personalized: false,
        items: rooms.map(function (mv) { return { id: mv.roomId, room: mv }; }),
        seeAllTarget: { type: "category", category: { id: catId, parentId: "", title: title, icon: "", biz: "" } }
      });
    });
    return { schemaVersion: 1, revision: PLUGIN_VERSION, ttlSeconds: 300, banners: [], sections: sections };
  },

  async getDanmaku(payload) { return []; },
  async resolveShare(payload) { return null; }
};
