// Ported from hongguojuhe -> Kinovox script_js (QuickJS Sandbox)
(function () {
  var _kvHongguoCookies = {};

  function _hg_loginIsAuthenticated() { return false; }
  async function _hg_loginAccess() { return false; }

  function _hg_absorbSetCookies(resp) {
    if (!resp) return [];
    var list = [];
    if (Array.isArray(resp.setCookieHeaders)) {
      for (var i = 0; i < resp.setCookieHeaders.length; i++) list.push(String(resp.setCookieHeaders[i] || ""));
    }
    var hdrs = resp.headers || {};
    var ks = Object.keys(hdrs);
    for (var j = 0; j < ks.length; j++) {
      if (ks[j].toLowerCase() === "set-cookie") {
        var val = hdrs[ks[j]];
        if (Array.isArray(val)) { for (var x = 0; x < val.length; x++) list.push(String(val[x])); }
        else if (val) list.push(String(val));
      }
    }
    for (var m = 0; m < list.length; m++) {
      var seg = String(list[m] || "").split(";")[0];
      var eq = seg.indexOf("=");
      if (eq > 0) {
        var ck = seg.slice(0, eq).trim();
        var cv = seg.slice(eq + 1).trim();
        if (ck) _kvHongguoCookies[ck] = cv;
      }
    }
    return list;
  }

  async function _hg_hostHttpRequest(input) {
    var inner = (input && input.request && typeof input.request === "object") ? input.request : (input || {});
    var reqUrl = String(inner.url || "");
    var hdrs = Object.assign({}, inner.headers || {});
    if (reqUrl.indexOf("hongguoduanju.com") >= 0 && !Object.keys(hdrs).some(function (k) { return k.toLowerCase() === "cookie"; })) {
      var pairs = Object.keys(_kvHongguoCookies).map(function (k) { return k + "=" + _kvHongguoCookies[k]; });
      if (pairs.length > 0) hdrs["Cookie"] = pairs.join("; ");
    }
    var flat = {
      url: reqUrl,
      method: inner.method || "GET",
      headers: hdrs,
      timeout: inner.timeout || 15,
      followRedirects: (input && input.followRedirects !== undefined) ? input.followRedirects : (inner.followRedirects !== undefined ? inner.followRedirects : true),
      insecureTls: true
    };
    if (inner.bodyBase64 !== undefined) flat.bodyBase64 = inner.bodyBase64;
    else if (inner.body !== undefined) flat.body = inner.body;
    if (inner.responseType !== undefined) flat.responseType = inner.responseType;
    var resp = await Host.http.request(flat);
    if (resp && typeof resp === "object") {
      if (resp.status === undefined && resp.statusCode !== undefined) resp.status = resp.statusCode;
      if (resp.statusCode === undefined && resp.status !== undefined) resp.statusCode = resp.status;
      var sc = _hg_absorbSetCookies(resp);
      if (!Array.isArray(resp.setCookies)) resp.setCookies = sc;
    }
    return resp;
  }

(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __commonJS = (cb, mod) => function __require2() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/base64-js/index.js
  var require_base64_js = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/base64-js/index.js"(exports) {
      "use strict";
      exports.byteLength = byteLength;
      exports.toByteArray = toByteArray;
      exports.fromByteArray = fromByteArray;
      var lookup = [];
      var revLookup = [];
      var Arr = typeof Uint8Array !== "undefined" ? Uint8Array : Array;
      var code = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
      for (i = 0, len = code.length; i < len; ++i) {
        lookup[i] = code[i];
        revLookup[code.charCodeAt(i)] = i;
      }
      var i;
      var len;
      revLookup["-".charCodeAt(0)] = 62;
      revLookup["_".charCodeAt(0)] = 63;
      function getLens(b64) {
        var len2 = b64.length;
        if (len2 % 4 > 0) {
          throw new Error("Invalid string. Length must be a multiple of 4");
        }
        var validLen = b64.indexOf("=");
        if (validLen === -1) validLen = len2;
        var placeHoldersLen = validLen === len2 ? 0 : 4 - validLen % 4;
        return [validLen, placeHoldersLen];
      }
      function byteLength(b64) {
        var lens = getLens(b64);
        var validLen = lens[0];
        var placeHoldersLen = lens[1];
        return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
      }
      function _byteLength(b64, validLen, placeHoldersLen) {
        return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
      }
      function toByteArray(b64) {
        var tmp;
        var lens = getLens(b64);
        var validLen = lens[0];
        var placeHoldersLen = lens[1];
        var arr = new Arr(_byteLength(b64, validLen, placeHoldersLen));
        var curByte = 0;
        var len2 = placeHoldersLen > 0 ? validLen - 4 : validLen;
        var i2;
        for (i2 = 0; i2 < len2; i2 += 4) {
          tmp = revLookup[b64.charCodeAt(i2)] << 18 | revLookup[b64.charCodeAt(i2 + 1)] << 12 | revLookup[b64.charCodeAt(i2 + 2)] << 6 | revLookup[b64.charCodeAt(i2 + 3)];
          arr[curByte++] = tmp >> 16 & 255;
          arr[curByte++] = tmp >> 8 & 255;
          arr[curByte++] = tmp & 255;
        }
        if (placeHoldersLen === 2) {
          tmp = revLookup[b64.charCodeAt(i2)] << 2 | revLookup[b64.charCodeAt(i2 + 1)] >> 4;
          arr[curByte++] = tmp & 255;
        }
        if (placeHoldersLen === 1) {
          tmp = revLookup[b64.charCodeAt(i2)] << 10 | revLookup[b64.charCodeAt(i2 + 1)] << 4 | revLookup[b64.charCodeAt(i2 + 2)] >> 2;
          arr[curByte++] = tmp >> 8 & 255;
          arr[curByte++] = tmp & 255;
        }
        return arr;
      }
      function tripletToBase64(num) {
        return lookup[num >> 18 & 63] + lookup[num >> 12 & 63] + lookup[num >> 6 & 63] + lookup[num & 63];
      }
      function encodeChunk(uint8, start, end) {
        var tmp;
        var output = [];
        for (var i2 = start; i2 < end; i2 += 3) {
          tmp = (uint8[i2] << 16 & 16711680) + (uint8[i2 + 1] << 8 & 65280) + (uint8[i2 + 2] & 255);
          output.push(tripletToBase64(tmp));
        }
        return output.join("");
      }
      function fromByteArray(uint8) {
        var tmp;
        var len2 = uint8.length;
        var extraBytes = len2 % 3;
        var parts = [];
        var maxChunkLength = 16383;
        for (var i2 = 0, len22 = len2 - extraBytes; i2 < len22; i2 += maxChunkLength) {
          parts.push(encodeChunk(uint8, i2, i2 + maxChunkLength > len22 ? len22 : i2 + maxChunkLength));
        }
        if (extraBytes === 1) {
          tmp = uint8[len2 - 1];
          parts.push(
            lookup[tmp >> 2] + lookup[tmp << 4 & 63] + "=="
          );
        } else if (extraBytes === 2) {
          tmp = (uint8[len2 - 2] << 8) + uint8[len2 - 1];
          parts.push(
            lookup[tmp >> 10] + lookup[tmp >> 4 & 63] + lookup[tmp << 2 & 63] + "="
          );
        }
        return parts.join("");
      }
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/ieee754/index.js
  var require_ieee754 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/ieee754/index.js"(exports) {
      /*! ieee754. BSD-3-Clause License. Feross Aboukhadijeh <https://feross.org/opensource> */
      exports.read = function(buffer, offset, isLE, mLen, nBytes) {
        var e, m;
        var eLen = nBytes * 8 - mLen - 1;
        var eMax = (1 << eLen) - 1;
        var eBias = eMax >> 1;
        var nBits = -7;
        var i = isLE ? nBytes - 1 : 0;
        var d = isLE ? -1 : 1;
        var s = buffer[offset + i];
        i += d;
        e = s & (1 << -nBits) - 1;
        s >>= -nBits;
        nBits += eLen;
        for (; nBits > 0; e = e * 256 + buffer[offset + i], i += d, nBits -= 8) {
        }
        m = e & (1 << -nBits) - 1;
        e >>= -nBits;
        nBits += mLen;
        for (; nBits > 0; m = m * 256 + buffer[offset + i], i += d, nBits -= 8) {
        }
        if (e === 0) {
          e = 1 - eBias;
        } else if (e === eMax) {
          return m ? NaN : (s ? -1 : 1) * Infinity;
        } else {
          m = m + Math.pow(2, mLen);
          e = e - eBias;
        }
        return (s ? -1 : 1) * m * Math.pow(2, e - mLen);
      };
      exports.write = function(buffer, value, offset, isLE, mLen, nBytes) {
        var e, m, c;
        var eLen = nBytes * 8 - mLen - 1;
        var eMax = (1 << eLen) - 1;
        var eBias = eMax >> 1;
        var rt = mLen === 23 ? Math.pow(2, -24) - Math.pow(2, -77) : 0;
        var i = isLE ? 0 : nBytes - 1;
        var d = isLE ? 1 : -1;
        var s = value < 0 || value === 0 && 1 / value < 0 ? 1 : 0;
        value = Math.abs(value);
        if (isNaN(value) || value === Infinity) {
          m = isNaN(value) ? 1 : 0;
          e = eMax;
        } else {
          e = Math.floor(Math.log(value) / Math.LN2);
          if (value * (c = Math.pow(2, -e)) < 1) {
            e--;
            c *= 2;
          }
          if (e + eBias >= 1) {
            value += rt / c;
          } else {
            value += rt * Math.pow(2, 1 - eBias);
          }
          if (value * c >= 2) {
            e++;
            c /= 2;
          }
          if (e + eBias >= eMax) {
            m = 0;
            e = eMax;
          } else if (e + eBias >= 1) {
            m = (value * c - 1) * Math.pow(2, mLen);
            e = e + eBias;
          } else {
            m = value * Math.pow(2, eBias - 1) * Math.pow(2, mLen);
            e = 0;
          }
        }
        for (; mLen >= 8; buffer[offset + i] = m & 255, i += d, m /= 256, mLen -= 8) {
        }
        e = e << mLen | m;
        eLen += mLen;
        for (; eLen > 0; buffer[offset + i] = e & 255, i += d, e /= 256, eLen -= 8) {
        }
        buffer[offset + i - d] |= s * 128;
      };
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/buffer/index.js
  var require_buffer = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/buffer/index.js"(exports) {
      "use strict";
      /*!
       * The buffer module from node.js, for the browser.
       *
       * @author   Feross Aboukhadijeh <https://feross.org>
       * @license  MIT
       */
      var base64 = require_base64_js();
      var ieee754 = require_ieee754();
      var customInspectSymbol = typeof Symbol === "function" && typeof Symbol["for"] === "function" ? Symbol["for"]("nodejs.util.inspect.custom") : null;
      exports.Buffer = Buffer2;
      exports.SlowBuffer = SlowBuffer;
      exports.INSPECT_MAX_BYTES = 50;
      var K_MAX_LENGTH = 2147483647;
      exports.kMaxLength = K_MAX_LENGTH;
      Buffer2.TYPED_ARRAY_SUPPORT = typedArraySupport();
      if (!Buffer2.TYPED_ARRAY_SUPPORT && typeof console !== "undefined" && typeof console.error === "function") {
        console.error(
          "This browser lacks typed array (Uint8Array) support which is required by `buffer` v5.x. Use `buffer` v4.x if you require old browser support."
        );
      }
      function typedArraySupport() {
        try {
          const arr = new Uint8Array(1);
          const proto = { foo: function() {
            return 42;
          } };
          Object.setPrototypeOf(proto, Uint8Array.prototype);
          Object.setPrototypeOf(arr, proto);
          return arr.foo() === 42;
        } catch (e) {
          return false;
        }
      }
      Object.defineProperty(Buffer2.prototype, "parent", {
        enumerable: true,
        get: function() {
          if (!Buffer2.isBuffer(this)) return void 0;
          return this.buffer;
        }
      });
      Object.defineProperty(Buffer2.prototype, "offset", {
        enumerable: true,
        get: function() {
          if (!Buffer2.isBuffer(this)) return void 0;
          return this.byteOffset;
        }
      });
      function createBuffer(length) {
        if (length > K_MAX_LENGTH) {
          throw new RangeError('The value "' + length + '" is invalid for option "size"');
        }
        const buf = new Uint8Array(length);
        Object.setPrototypeOf(buf, Buffer2.prototype);
        return buf;
      }
      function Buffer2(arg, encodingOrOffset, length) {
        if (typeof arg === "number") {
          if (typeof encodingOrOffset === "string") {
            throw new TypeError(
              'The "string" argument must be of type string. Received type number'
            );
          }
          return allocUnsafe(arg);
        }
        return from(arg, encodingOrOffset, length);
      }
      Buffer2.poolSize = 8192;
      function from(value, encodingOrOffset, length) {
        if (typeof value === "string") {
          return fromString(value, encodingOrOffset);
        }
        if (ArrayBuffer.isView(value)) {
          return fromArrayView(value);
        }
        if (value == null) {
          throw new TypeError(
            "The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value
          );
        }
        if (isInstance(value, ArrayBuffer) || value && isInstance(value.buffer, ArrayBuffer)) {
          return fromArrayBuffer(value, encodingOrOffset, length);
        }
        if (typeof SharedArrayBuffer !== "undefined" && (isInstance(value, SharedArrayBuffer) || value && isInstance(value.buffer, SharedArrayBuffer))) {
          return fromArrayBuffer(value, encodingOrOffset, length);
        }
        if (typeof value === "number") {
          throw new TypeError(
            'The "value" argument must not be of type number. Received type number'
          );
        }
        const valueOf = value.valueOf && value.valueOf();
        if (valueOf != null && valueOf !== value) {
          return Buffer2.from(valueOf, encodingOrOffset, length);
        }
        const b = fromObject(value);
        if (b) return b;
        if (typeof Symbol !== "undefined" && Symbol.toPrimitive != null && typeof value[Symbol.toPrimitive] === "function") {
          return Buffer2.from(value[Symbol.toPrimitive]("string"), encodingOrOffset, length);
        }
        throw new TypeError(
          "The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value
        );
      }
      Buffer2.from = function(value, encodingOrOffset, length) {
        return from(value, encodingOrOffset, length);
      };
      Object.setPrototypeOf(Buffer2.prototype, Uint8Array.prototype);
      Object.setPrototypeOf(Buffer2, Uint8Array);
      function assertSize(size) {
        if (typeof size !== "number") {
          throw new TypeError('"size" argument must be of type number');
        } else if (size < 0) {
          throw new RangeError('The value "' + size + '" is invalid for option "size"');
        }
      }
      function alloc(size, fill, encoding) {
        assertSize(size);
        if (size <= 0) {
          return createBuffer(size);
        }
        if (fill !== void 0) {
          return typeof encoding === "string" ? createBuffer(size).fill(fill, encoding) : createBuffer(size).fill(fill);
        }
        return createBuffer(size);
      }
      Buffer2.alloc = function(size, fill, encoding) {
        return alloc(size, fill, encoding);
      };
      function allocUnsafe(size) {
        assertSize(size);
        return createBuffer(size < 0 ? 0 : checked(size) | 0);
      }
      Buffer2.allocUnsafe = function(size) {
        return allocUnsafe(size);
      };
      Buffer2.allocUnsafeSlow = function(size) {
        return allocUnsafe(size);
      };
      function fromString(string, encoding) {
        if (typeof encoding !== "string" || encoding === "") {
          encoding = "utf8";
        }
        if (!Buffer2.isEncoding(encoding)) {
          throw new TypeError("Unknown encoding: " + encoding);
        }
        const length = byteLength(string, encoding) | 0;
        let buf = createBuffer(length);
        const actual = buf.write(string, encoding);
        if (actual !== length) {
          buf = buf.slice(0, actual);
        }
        return buf;
      }
      function fromArrayLike(array) {
        const length = array.length < 0 ? 0 : checked(array.length) | 0;
        const buf = createBuffer(length);
        for (let i = 0; i < length; i += 1) {
          buf[i] = array[i] & 255;
        }
        return buf;
      }
      function fromArrayView(arrayView) {
        if (isInstance(arrayView, Uint8Array)) {
          const copy = new Uint8Array(arrayView);
          return fromArrayBuffer(copy.buffer, copy.byteOffset, copy.byteLength);
        }
        return fromArrayLike(arrayView);
      }
      function fromArrayBuffer(array, byteOffset, length) {
        if (byteOffset < 0 || array.byteLength < byteOffset) {
          throw new RangeError('"offset" is outside of buffer bounds');
        }
        if (array.byteLength < byteOffset + (length || 0)) {
          throw new RangeError('"length" is outside of buffer bounds');
        }
        let buf;
        if (byteOffset === void 0 && length === void 0) {
          buf = new Uint8Array(array);
        } else if (length === void 0) {
          buf = new Uint8Array(array, byteOffset);
        } else {
          buf = new Uint8Array(array, byteOffset, length);
        }
        Object.setPrototypeOf(buf, Buffer2.prototype);
        return buf;
      }
      function fromObject(obj) {
        if (Buffer2.isBuffer(obj)) {
          const len = checked(obj.length) | 0;
          const buf = createBuffer(len);
          if (buf.length === 0) {
            return buf;
          }
          obj.copy(buf, 0, 0, len);
          return buf;
        }
        if (obj.length !== void 0) {
          if (typeof obj.length !== "number" || numberIsNaN(obj.length)) {
            return createBuffer(0);
          }
          return fromArrayLike(obj);
        }
        if (obj.type === "Buffer" && Array.isArray(obj.data)) {
          return fromArrayLike(obj.data);
        }
      }
      function checked(length) {
        if (length >= K_MAX_LENGTH) {
          throw new RangeError("Attempt to allocate Buffer larger than maximum size: 0x" + K_MAX_LENGTH.toString(16) + " bytes");
        }
        return length | 0;
      }
      function SlowBuffer(length) {
        if (+length != length) {
          length = 0;
        }
        return Buffer2.alloc(+length);
      }
      Buffer2.isBuffer = function isBuffer(b) {
        return b != null && b._isBuffer === true && b !== Buffer2.prototype;
      };
      Buffer2.compare = function compare(a, b) {
        if (isInstance(a, Uint8Array)) a = Buffer2.from(a, a.offset, a.byteLength);
        if (isInstance(b, Uint8Array)) b = Buffer2.from(b, b.offset, b.byteLength);
        if (!Buffer2.isBuffer(a) || !Buffer2.isBuffer(b)) {
          throw new TypeError(
            'The "buf1", "buf2" arguments must be one of type Buffer or Uint8Array'
          );
        }
        if (a === b) return 0;
        let x = a.length;
        let y = b.length;
        for (let i = 0, len = Math.min(x, y); i < len; ++i) {
          if (a[i] !== b[i]) {
            x = a[i];
            y = b[i];
            break;
          }
        }
        if (x < y) return -1;
        if (y < x) return 1;
        return 0;
      };
      Buffer2.isEncoding = function isEncoding(encoding) {
        switch (String(encoding).toLowerCase()) {
          case "hex":
          case "utf8":
          case "utf-8":
          case "ascii":
          case "latin1":
          case "binary":
          case "base64":
          case "ucs2":
          case "ucs-2":
          case "utf16le":
          case "utf-16le":
            return true;
          default:
            return false;
        }
      };
      Buffer2.concat = function concat(list, length) {
        if (!Array.isArray(list)) {
          throw new TypeError('"list" argument must be an Array of Buffers');
        }
        if (list.length === 0) {
          return Buffer2.alloc(0);
        }
        let i;
        if (length === void 0) {
          length = 0;
          for (i = 0; i < list.length; ++i) {
            length += list[i].length;
          }
        }
        const buffer = Buffer2.allocUnsafe(length);
        let pos = 0;
        for (i = 0; i < list.length; ++i) {
          let buf = list[i];
          if (isInstance(buf, Uint8Array)) {
            if (pos + buf.length > buffer.length) {
              if (!Buffer2.isBuffer(buf)) buf = Buffer2.from(buf);
              buf.copy(buffer, pos);
            } else {
              Uint8Array.prototype.set.call(
                buffer,
                buf,
                pos
              );
            }
          } else if (!Buffer2.isBuffer(buf)) {
            throw new TypeError('"list" argument must be an Array of Buffers');
          } else {
            buf.copy(buffer, pos);
          }
          pos += buf.length;
        }
        return buffer;
      };
      function byteLength(string, encoding) {
        if (Buffer2.isBuffer(string)) {
          return string.length;
        }
        if (ArrayBuffer.isView(string) || isInstance(string, ArrayBuffer)) {
          return string.byteLength;
        }
        if (typeof string !== "string") {
          throw new TypeError(
            'The "string" argument must be one of type string, Buffer, or ArrayBuffer. Received type ' + typeof string
          );
        }
        const len = string.length;
        const mustMatch = arguments.length > 2 && arguments[2] === true;
        if (!mustMatch && len === 0) return 0;
        let loweredCase = false;
        for (; ; ) {
          switch (encoding) {
            case "ascii":
            case "latin1":
            case "binary":
              return len;
            case "utf8":
            case "utf-8":
              return utf8ToBytes(string).length;
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return len * 2;
            case "hex":
              return len >>> 1;
            case "base64":
              return base64ToBytes(string).length;
            default:
              if (loweredCase) {
                return mustMatch ? -1 : utf8ToBytes(string).length;
              }
              encoding = ("" + encoding).toLowerCase();
              loweredCase = true;
          }
        }
      }
      Buffer2.byteLength = byteLength;
      function slowToString(encoding, start, end) {
        let loweredCase = false;
        if (start === void 0 || start < 0) {
          start = 0;
        }
        if (start > this.length) {
          return "";
        }
        if (end === void 0 || end > this.length) {
          end = this.length;
        }
        if (end <= 0) {
          return "";
        }
        end >>>= 0;
        start >>>= 0;
        if (end <= start) {
          return "";
        }
        if (!encoding) encoding = "utf8";
        while (true) {
          switch (encoding) {
            case "hex":
              return hexSlice(this, start, end);
            case "utf8":
            case "utf-8":
              return utf8Slice(this, start, end);
            case "ascii":
              return asciiSlice(this, start, end);
            case "latin1":
            case "binary":
              return latin1Slice(this, start, end);
            case "base64":
              return base64Slice(this, start, end);
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return utf16leSlice(this, start, end);
            default:
              if (loweredCase) throw new TypeError("Unknown encoding: " + encoding);
              encoding = (encoding + "").toLowerCase();
              loweredCase = true;
          }
        }
      }
      Buffer2.prototype._isBuffer = true;
      function swap(b, n, m) {
        const i = b[n];
        b[n] = b[m];
        b[m] = i;
      }
      Buffer2.prototype.swap16 = function swap16() {
        const len = this.length;
        if (len % 2 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 16-bits");
        }
        for (let i = 0; i < len; i += 2) {
          swap(this, i, i + 1);
        }
        return this;
      };
      Buffer2.prototype.swap32 = function swap32() {
        const len = this.length;
        if (len % 4 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 32-bits");
        }
        for (let i = 0; i < len; i += 4) {
          swap(this, i, i + 3);
          swap(this, i + 1, i + 2);
        }
        return this;
      };
      Buffer2.prototype.swap64 = function swap64() {
        const len = this.length;
        if (len % 8 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 64-bits");
        }
        for (let i = 0; i < len; i += 8) {
          swap(this, i, i + 7);
          swap(this, i + 1, i + 6);
          swap(this, i + 2, i + 5);
          swap(this, i + 3, i + 4);
        }
        return this;
      };
      Buffer2.prototype.toString = function toString() {
        const length = this.length;
        if (length === 0) return "";
        if (arguments.length === 0) return utf8Slice(this, 0, length);
        return slowToString.apply(this, arguments);
      };
      Buffer2.prototype.toLocaleString = Buffer2.prototype.toString;
      Buffer2.prototype.equals = function equals(b) {
        if (!Buffer2.isBuffer(b)) throw new TypeError("Argument must be a Buffer");
        if (this === b) return true;
        return Buffer2.compare(this, b) === 0;
      };
      Buffer2.prototype.inspect = function inspect() {
        let str = "";
        const max = exports.INSPECT_MAX_BYTES;
        str = this.toString("hex", 0, max).replace(/(.{2})/g, "$1 ").trim();
        if (this.length > max) str += " ... ";
        return "<Buffer " + str + ">";
      };
      if (customInspectSymbol) {
        Buffer2.prototype[customInspectSymbol] = Buffer2.prototype.inspect;
      }
      Buffer2.prototype.compare = function compare(target, start, end, thisStart, thisEnd) {
        if (isInstance(target, Uint8Array)) {
          target = Buffer2.from(target, target.offset, target.byteLength);
        }
        if (!Buffer2.isBuffer(target)) {
          throw new TypeError(
            'The "target" argument must be one of type Buffer or Uint8Array. Received type ' + typeof target
          );
        }
        if (start === void 0) {
          start = 0;
        }
        if (end === void 0) {
          end = target ? target.length : 0;
        }
        if (thisStart === void 0) {
          thisStart = 0;
        }
        if (thisEnd === void 0) {
          thisEnd = this.length;
        }
        if (start < 0 || end > target.length || thisStart < 0 || thisEnd > this.length) {
          throw new RangeError("out of range index");
        }
        if (thisStart >= thisEnd && start >= end) {
          return 0;
        }
        if (thisStart >= thisEnd) {
          return -1;
        }
        if (start >= end) {
          return 1;
        }
        start >>>= 0;
        end >>>= 0;
        thisStart >>>= 0;
        thisEnd >>>= 0;
        if (this === target) return 0;
        let x = thisEnd - thisStart;
        let y = end - start;
        const len = Math.min(x, y);
        const thisCopy = this.slice(thisStart, thisEnd);
        const targetCopy = target.slice(start, end);
        for (let i = 0; i < len; ++i) {
          if (thisCopy[i] !== targetCopy[i]) {
            x = thisCopy[i];
            y = targetCopy[i];
            break;
          }
        }
        if (x < y) return -1;
        if (y < x) return 1;
        return 0;
      };
      function bidirectionalIndexOf(buffer, val, byteOffset, encoding, dir) {
        if (buffer.length === 0) return -1;
        if (typeof byteOffset === "string") {
          encoding = byteOffset;
          byteOffset = 0;
        } else if (byteOffset > 2147483647) {
          byteOffset = 2147483647;
        } else if (byteOffset < -2147483648) {
          byteOffset = -2147483648;
        }
        byteOffset = +byteOffset;
        if (numberIsNaN(byteOffset)) {
          byteOffset = dir ? 0 : buffer.length - 1;
        }
        if (byteOffset < 0) byteOffset = buffer.length + byteOffset;
        if (byteOffset >= buffer.length) {
          if (dir) return -1;
          else byteOffset = buffer.length - 1;
        } else if (byteOffset < 0) {
          if (dir) byteOffset = 0;
          else return -1;
        }
        if (typeof val === "string") {
          val = Buffer2.from(val, encoding);
        }
        if (Buffer2.isBuffer(val)) {
          if (val.length === 0) {
            return -1;
          }
          return arrayIndexOf(buffer, val, byteOffset, encoding, dir);
        } else if (typeof val === "number") {
          val = val & 255;
          if (typeof Uint8Array.prototype.indexOf === "function") {
            if (dir) {
              return Uint8Array.prototype.indexOf.call(buffer, val, byteOffset);
            } else {
              return Uint8Array.prototype.lastIndexOf.call(buffer, val, byteOffset);
            }
          }
          return arrayIndexOf(buffer, [val], byteOffset, encoding, dir);
        }
        throw new TypeError("val must be string, number or Buffer");
      }
      function arrayIndexOf(arr, val, byteOffset, encoding, dir) {
        let indexSize = 1;
        let arrLength = arr.length;
        let valLength = val.length;
        if (encoding !== void 0) {
          encoding = String(encoding).toLowerCase();
          if (encoding === "ucs2" || encoding === "ucs-2" || encoding === "utf16le" || encoding === "utf-16le") {
            if (arr.length < 2 || val.length < 2) {
              return -1;
            }
            indexSize = 2;
            arrLength /= 2;
            valLength /= 2;
            byteOffset /= 2;
          }
        }
        function read(buf, i2) {
          if (indexSize === 1) {
            return buf[i2];
          } else {
            return buf.readUInt16BE(i2 * indexSize);
          }
        }
        let i;
        if (dir) {
          let foundIndex = -1;
          for (i = byteOffset; i < arrLength; i++) {
            if (read(arr, i) === read(val, foundIndex === -1 ? 0 : i - foundIndex)) {
              if (foundIndex === -1) foundIndex = i;
              if (i - foundIndex + 1 === valLength) return foundIndex * indexSize;
            } else {
              if (foundIndex !== -1) i -= i - foundIndex;
              foundIndex = -1;
            }
          }
        } else {
          if (byteOffset + valLength > arrLength) byteOffset = arrLength - valLength;
          for (i = byteOffset; i >= 0; i--) {
            let found = true;
            for (let j = 0; j < valLength; j++) {
              if (read(arr, i + j) !== read(val, j)) {
                found = false;
                break;
              }
            }
            if (found) return i;
          }
        }
        return -1;
      }
      Buffer2.prototype.includes = function includes(val, byteOffset, encoding) {
        return this.indexOf(val, byteOffset, encoding) !== -1;
      };
      Buffer2.prototype.indexOf = function indexOf(val, byteOffset, encoding) {
        return bidirectionalIndexOf(this, val, byteOffset, encoding, true);
      };
      Buffer2.prototype.lastIndexOf = function lastIndexOf(val, byteOffset, encoding) {
        return bidirectionalIndexOf(this, val, byteOffset, encoding, false);
      };
      function hexWrite(buf, string, offset, length) {
        offset = Number(offset) || 0;
        const remaining = buf.length - offset;
        if (!length) {
          length = remaining;
        } else {
          length = Number(length);
          if (length > remaining) {
            length = remaining;
          }
        }
        const strLen = string.length;
        if (length > strLen / 2) {
          length = strLen / 2;
        }
        let i;
        for (i = 0; i < length; ++i) {
          const parsed = parseInt(string.substr(i * 2, 2), 16);
          if (numberIsNaN(parsed)) return i;
          buf[offset + i] = parsed;
        }
        return i;
      }
      function utf8Write(buf, string, offset, length) {
        return blitBuffer(utf8ToBytes(string, buf.length - offset), buf, offset, length);
      }
      function asciiWrite(buf, string, offset, length) {
        return blitBuffer(asciiToBytes(string), buf, offset, length);
      }
      function base64Write(buf, string, offset, length) {
        return blitBuffer(base64ToBytes(string), buf, offset, length);
      }
      function ucs2Write(buf, string, offset, length) {
        return blitBuffer(utf16leToBytes(string, buf.length - offset), buf, offset, length);
      }
      Buffer2.prototype.write = function write(string, offset, length, encoding) {
        if (offset === void 0) {
          encoding = "utf8";
          length = this.length;
          offset = 0;
        } else if (length === void 0 && typeof offset === "string") {
          encoding = offset;
          length = this.length;
          offset = 0;
        } else if (isFinite(offset)) {
          offset = offset >>> 0;
          if (isFinite(length)) {
            length = length >>> 0;
            if (encoding === void 0) encoding = "utf8";
          } else {
            encoding = length;
            length = void 0;
          }
        } else {
          throw new Error(
            "Buffer.write(string, encoding, offset[, length]) is no longer supported"
          );
        }
        const remaining = this.length - offset;
        if (length === void 0 || length > remaining) length = remaining;
        if (string.length > 0 && (length < 0 || offset < 0) || offset > this.length) {
          throw new RangeError("Attempt to write outside buffer bounds");
        }
        if (!encoding) encoding = "utf8";
        let loweredCase = false;
        for (; ; ) {
          switch (encoding) {
            case "hex":
              return hexWrite(this, string, offset, length);
            case "utf8":
            case "utf-8":
              return utf8Write(this, string, offset, length);
            case "ascii":
            case "latin1":
            case "binary":
              return asciiWrite(this, string, offset, length);
            case "base64":
              return base64Write(this, string, offset, length);
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return ucs2Write(this, string, offset, length);
            default:
              if (loweredCase) throw new TypeError("Unknown encoding: " + encoding);
              encoding = ("" + encoding).toLowerCase();
              loweredCase = true;
          }
        }
      };
      Buffer2.prototype.toJSON = function toJSON() {
        return {
          type: "Buffer",
          data: Array.prototype.slice.call(this._arr || this, 0)
        };
      };
      function base64Slice(buf, start, end) {
        if (start === 0 && end === buf.length) {
          return base64.fromByteArray(buf);
        } else {
          return base64.fromByteArray(buf.slice(start, end));
        }
      }
      function utf8Slice(buf, start, end) {
        end = Math.min(buf.length, end);
        const res = [];
        let i = start;
        while (i < end) {
          const firstByte = buf[i];
          let codePoint = null;
          let bytesPerSequence = firstByte > 239 ? 4 : firstByte > 223 ? 3 : firstByte > 191 ? 2 : 1;
          if (i + bytesPerSequence <= end) {
            let secondByte, thirdByte, fourthByte, tempCodePoint;
            switch (bytesPerSequence) {
              case 1:
                if (firstByte < 128) {
                  codePoint = firstByte;
                }
                break;
              case 2:
                secondByte = buf[i + 1];
                if ((secondByte & 192) === 128) {
                  tempCodePoint = (firstByte & 31) << 6 | secondByte & 63;
                  if (tempCodePoint > 127) {
                    codePoint = tempCodePoint;
                  }
                }
                break;
              case 3:
                secondByte = buf[i + 1];
                thirdByte = buf[i + 2];
                if ((secondByte & 192) === 128 && (thirdByte & 192) === 128) {
                  tempCodePoint = (firstByte & 15) << 12 | (secondByte & 63) << 6 | thirdByte & 63;
                  if (tempCodePoint > 2047 && (tempCodePoint < 55296 || tempCodePoint > 57343)) {
                    codePoint = tempCodePoint;
                  }
                }
                break;
              case 4:
                secondByte = buf[i + 1];
                thirdByte = buf[i + 2];
                fourthByte = buf[i + 3];
                if ((secondByte & 192) === 128 && (thirdByte & 192) === 128 && (fourthByte & 192) === 128) {
                  tempCodePoint = (firstByte & 15) << 18 | (secondByte & 63) << 12 | (thirdByte & 63) << 6 | fourthByte & 63;
                  if (tempCodePoint > 65535 && tempCodePoint < 1114112) {
                    codePoint = tempCodePoint;
                  }
                }
            }
          }
          if (codePoint === null) {
            codePoint = 65533;
            bytesPerSequence = 1;
          } else if (codePoint > 65535) {
            codePoint -= 65536;
            res.push(codePoint >>> 10 & 1023 | 55296);
            codePoint = 56320 | codePoint & 1023;
          }
          res.push(codePoint);
          i += bytesPerSequence;
        }
        return decodeCodePointsArray(res);
      }
      var MAX_ARGUMENTS_LENGTH = 4096;
      function decodeCodePointsArray(codePoints) {
        const len = codePoints.length;
        if (len <= MAX_ARGUMENTS_LENGTH) {
          return String.fromCharCode.apply(String, codePoints);
        }
        let res = "";
        let i = 0;
        while (i < len) {
          res += String.fromCharCode.apply(
            String,
            codePoints.slice(i, i += MAX_ARGUMENTS_LENGTH)
          );
        }
        return res;
      }
      function asciiSlice(buf, start, end) {
        let ret = "";
        end = Math.min(buf.length, end);
        for (let i = start; i < end; ++i) {
          ret += String.fromCharCode(buf[i] & 127);
        }
        return ret;
      }
      function latin1Slice(buf, start, end) {
        let ret = "";
        end = Math.min(buf.length, end);
        for (let i = start; i < end; ++i) {
          ret += String.fromCharCode(buf[i]);
        }
        return ret;
      }
      function hexSlice(buf, start, end) {
        const len = buf.length;
        if (!start || start < 0) start = 0;
        if (!end || end < 0 || end > len) end = len;
        let out = "";
        for (let i = start; i < end; ++i) {
          out += hexSliceLookupTable[buf[i]];
        }
        return out;
      }
      function utf16leSlice(buf, start, end) {
        const bytes = buf.slice(start, end);
        let res = "";
        for (let i = 0; i < bytes.length - 1; i += 2) {
          res += String.fromCharCode(bytes[i] + bytes[i + 1] * 256);
        }
        return res;
      }
      Buffer2.prototype.slice = function slice(start, end) {
        const len = this.length;
        start = ~~start;
        end = end === void 0 ? len : ~~end;
        if (start < 0) {
          start += len;
          if (start < 0) start = 0;
        } else if (start > len) {
          start = len;
        }
        if (end < 0) {
          end += len;
          if (end < 0) end = 0;
        } else if (end > len) {
          end = len;
        }
        if (end < start) end = start;
        const newBuf = this.subarray(start, end);
        Object.setPrototypeOf(newBuf, Buffer2.prototype);
        return newBuf;
      };
      function checkOffset(offset, ext, length) {
        if (offset % 1 !== 0 || offset < 0) throw new RangeError("offset is not uint");
        if (offset + ext > length) throw new RangeError("Trying to access beyond buffer length");
      }
      Buffer2.prototype.readUintLE = Buffer2.prototype.readUIntLE = function readUIntLE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let val = this[offset];
        let mul = 1;
        let i = 0;
        while (++i < byteLength2 && (mul *= 256)) {
          val += this[offset + i] * mul;
        }
        return val;
      };
      Buffer2.prototype.readUintBE = Buffer2.prototype.readUIntBE = function readUIntBE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          checkOffset(offset, byteLength2, this.length);
        }
        let val = this[offset + --byteLength2];
        let mul = 1;
        while (byteLength2 > 0 && (mul *= 256)) {
          val += this[offset + --byteLength2] * mul;
        }
        return val;
      };
      Buffer2.prototype.readUint8 = Buffer2.prototype.readUInt8 = function readUInt8(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 1, this.length);
        return this[offset];
      };
      Buffer2.prototype.readUint16LE = Buffer2.prototype.readUInt16LE = function readUInt16LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        return this[offset] | this[offset + 1] << 8;
      };
      Buffer2.prototype.readUint16BE = Buffer2.prototype.readUInt16BE = function readUInt16BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        return this[offset] << 8 | this[offset + 1];
      };
      Buffer2.prototype.readUint32LE = Buffer2.prototype.readUInt32LE = function readUInt32LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return (this[offset] | this[offset + 1] << 8 | this[offset + 2] << 16) + this[offset + 3] * 16777216;
      };
      Buffer2.prototype.readUint32BE = Buffer2.prototype.readUInt32BE = function readUInt32BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] * 16777216 + (this[offset + 1] << 16 | this[offset + 2] << 8 | this[offset + 3]);
      };
      Buffer2.prototype.readBigUInt64LE = defineBigIntMethod(function readBigUInt64LE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const lo = first + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 24;
        const hi = this[++offset] + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + last * 2 ** 24;
        return BigInt(lo) + (BigInt(hi) << BigInt(32));
      });
      Buffer2.prototype.readBigUInt64BE = defineBigIntMethod(function readBigUInt64BE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const hi = first * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + this[++offset];
        const lo = this[++offset] * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + last;
        return (BigInt(hi) << BigInt(32)) + BigInt(lo);
      });
      Buffer2.prototype.readIntLE = function readIntLE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let val = this[offset];
        let mul = 1;
        let i = 0;
        while (++i < byteLength2 && (mul *= 256)) {
          val += this[offset + i] * mul;
        }
        mul *= 128;
        if (val >= mul) val -= Math.pow(2, 8 * byteLength2);
        return val;
      };
      Buffer2.prototype.readIntBE = function readIntBE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let i = byteLength2;
        let mul = 1;
        let val = this[offset + --i];
        while (i > 0 && (mul *= 256)) {
          val += this[offset + --i] * mul;
        }
        mul *= 128;
        if (val >= mul) val -= Math.pow(2, 8 * byteLength2);
        return val;
      };
      Buffer2.prototype.readInt8 = function readInt8(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 1, this.length);
        if (!(this[offset] & 128)) return this[offset];
        return (255 - this[offset] + 1) * -1;
      };
      Buffer2.prototype.readInt16LE = function readInt16LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        const val = this[offset] | this[offset + 1] << 8;
        return val & 32768 ? val | 4294901760 : val;
      };
      Buffer2.prototype.readInt16BE = function readInt16BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        const val = this[offset + 1] | this[offset] << 8;
        return val & 32768 ? val | 4294901760 : val;
      };
      Buffer2.prototype.readInt32LE = function readInt32LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] | this[offset + 1] << 8 | this[offset + 2] << 16 | this[offset + 3] << 24;
      };
      Buffer2.prototype.readInt32BE = function readInt32BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] << 24 | this[offset + 1] << 16 | this[offset + 2] << 8 | this[offset + 3];
      };
      Buffer2.prototype.readBigInt64LE = defineBigIntMethod(function readBigInt64LE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const val = this[offset + 4] + this[offset + 5] * 2 ** 8 + this[offset + 6] * 2 ** 16 + (last << 24);
        return (BigInt(val) << BigInt(32)) + BigInt(first + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 24);
      });
      Buffer2.prototype.readBigInt64BE = defineBigIntMethod(function readBigInt64BE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const val = (first << 24) + // Overflow
        this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + this[++offset];
        return (BigInt(val) << BigInt(32)) + BigInt(this[++offset] * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + last);
      });
      Buffer2.prototype.readFloatLE = function readFloatLE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return ieee754.read(this, offset, true, 23, 4);
      };
      Buffer2.prototype.readFloatBE = function readFloatBE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return ieee754.read(this, offset, false, 23, 4);
      };
      Buffer2.prototype.readDoubleLE = function readDoubleLE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 8, this.length);
        return ieee754.read(this, offset, true, 52, 8);
      };
      Buffer2.prototype.readDoubleBE = function readDoubleBE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 8, this.length);
        return ieee754.read(this, offset, false, 52, 8);
      };
      function checkInt(buf, value, offset, ext, max, min) {
        if (!Buffer2.isBuffer(buf)) throw new TypeError('"buffer" argument must be a Buffer instance');
        if (value > max || value < min) throw new RangeError('"value" argument is out of bounds');
        if (offset + ext > buf.length) throw new RangeError("Index out of range");
      }
      Buffer2.prototype.writeUintLE = Buffer2.prototype.writeUIntLE = function writeUIntLE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          const maxBytes = Math.pow(2, 8 * byteLength2) - 1;
          checkInt(this, value, offset, byteLength2, maxBytes, 0);
        }
        let mul = 1;
        let i = 0;
        this[offset] = value & 255;
        while (++i < byteLength2 && (mul *= 256)) {
          this[offset + i] = value / mul & 255;
        }
        return offset + byteLength2;
      };
      Buffer2.prototype.writeUintBE = Buffer2.prototype.writeUIntBE = function writeUIntBE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          const maxBytes = Math.pow(2, 8 * byteLength2) - 1;
          checkInt(this, value, offset, byteLength2, maxBytes, 0);
        }
        let i = byteLength2 - 1;
        let mul = 1;
        this[offset + i] = value & 255;
        while (--i >= 0 && (mul *= 256)) {
          this[offset + i] = value / mul & 255;
        }
        return offset + byteLength2;
      };
      Buffer2.prototype.writeUint8 = Buffer2.prototype.writeUInt8 = function writeUInt8(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 1, 255, 0);
        this[offset] = value & 255;
        return offset + 1;
      };
      Buffer2.prototype.writeUint16LE = Buffer2.prototype.writeUInt16LE = function writeUInt16LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 65535, 0);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        return offset + 2;
      };
      Buffer2.prototype.writeUint16BE = Buffer2.prototype.writeUInt16BE = function writeUInt16BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 65535, 0);
        this[offset] = value >>> 8;
        this[offset + 1] = value & 255;
        return offset + 2;
      };
      Buffer2.prototype.writeUint32LE = Buffer2.prototype.writeUInt32LE = function writeUInt32LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 4294967295, 0);
        this[offset + 3] = value >>> 24;
        this[offset + 2] = value >>> 16;
        this[offset + 1] = value >>> 8;
        this[offset] = value & 255;
        return offset + 4;
      };
      Buffer2.prototype.writeUint32BE = Buffer2.prototype.writeUInt32BE = function writeUInt32BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 4294967295, 0);
        this[offset] = value >>> 24;
        this[offset + 1] = value >>> 16;
        this[offset + 2] = value >>> 8;
        this[offset + 3] = value & 255;
        return offset + 4;
      };
      function wrtBigUInt64LE(buf, value, offset, min, max) {
        checkIntBI(value, min, max, buf, offset, 7);
        let lo = Number(value & BigInt(4294967295));
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        let hi = Number(value >> BigInt(32) & BigInt(4294967295));
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        return offset;
      }
      function wrtBigUInt64BE(buf, value, offset, min, max) {
        checkIntBI(value, min, max, buf, offset, 7);
        let lo = Number(value & BigInt(4294967295));
        buf[offset + 7] = lo;
        lo = lo >> 8;
        buf[offset + 6] = lo;
        lo = lo >> 8;
        buf[offset + 5] = lo;
        lo = lo >> 8;
        buf[offset + 4] = lo;
        let hi = Number(value >> BigInt(32) & BigInt(4294967295));
        buf[offset + 3] = hi;
        hi = hi >> 8;
        buf[offset + 2] = hi;
        hi = hi >> 8;
        buf[offset + 1] = hi;
        hi = hi >> 8;
        buf[offset] = hi;
        return offset + 8;
      }
      Buffer2.prototype.writeBigUInt64LE = defineBigIntMethod(function writeBigUInt64LE(value, offset = 0) {
        return wrtBigUInt64LE(this, value, offset, BigInt(0), BigInt("0xffffffffffffffff"));
      });
      Buffer2.prototype.writeBigUInt64BE = defineBigIntMethod(function writeBigUInt64BE(value, offset = 0) {
        return wrtBigUInt64BE(this, value, offset, BigInt(0), BigInt("0xffffffffffffffff"));
      });
      Buffer2.prototype.writeIntLE = function writeIntLE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          const limit = Math.pow(2, 8 * byteLength2 - 1);
          checkInt(this, value, offset, byteLength2, limit - 1, -limit);
        }
        let i = 0;
        let mul = 1;
        let sub = 0;
        this[offset] = value & 255;
        while (++i < byteLength2 && (mul *= 256)) {
          if (value < 0 && sub === 0 && this[offset + i - 1] !== 0) {
            sub = 1;
          }
          this[offset + i] = (value / mul >> 0) - sub & 255;
        }
        return offset + byteLength2;
      };
      Buffer2.prototype.writeIntBE = function writeIntBE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          const limit = Math.pow(2, 8 * byteLength2 - 1);
          checkInt(this, value, offset, byteLength2, limit - 1, -limit);
        }
        let i = byteLength2 - 1;
        let mul = 1;
        let sub = 0;
        this[offset + i] = value & 255;
        while (--i >= 0 && (mul *= 256)) {
          if (value < 0 && sub === 0 && this[offset + i + 1] !== 0) {
            sub = 1;
          }
          this[offset + i] = (value / mul >> 0) - sub & 255;
        }
        return offset + byteLength2;
      };
      Buffer2.prototype.writeInt8 = function writeInt8(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 1, 127, -128);
        if (value < 0) value = 255 + value + 1;
        this[offset] = value & 255;
        return offset + 1;
      };
      Buffer2.prototype.writeInt16LE = function writeInt16LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 32767, -32768);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        return offset + 2;
      };
      Buffer2.prototype.writeInt16BE = function writeInt16BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 32767, -32768);
        this[offset] = value >>> 8;
        this[offset + 1] = value & 255;
        return offset + 2;
      };
      Buffer2.prototype.writeInt32LE = function writeInt32LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 2147483647, -2147483648);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        this[offset + 2] = value >>> 16;
        this[offset + 3] = value >>> 24;
        return offset + 4;
      };
      Buffer2.prototype.writeInt32BE = function writeInt32BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 2147483647, -2147483648);
        if (value < 0) value = 4294967295 + value + 1;
        this[offset] = value >>> 24;
        this[offset + 1] = value >>> 16;
        this[offset + 2] = value >>> 8;
        this[offset + 3] = value & 255;
        return offset + 4;
      };
      Buffer2.prototype.writeBigInt64LE = defineBigIntMethod(function writeBigInt64LE(value, offset = 0) {
        return wrtBigUInt64LE(this, value, offset, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
      });
      Buffer2.prototype.writeBigInt64BE = defineBigIntMethod(function writeBigInt64BE(value, offset = 0) {
        return wrtBigUInt64BE(this, value, offset, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
      });
      function checkIEEE754(buf, value, offset, ext, max, min) {
        if (offset + ext > buf.length) throw new RangeError("Index out of range");
        if (offset < 0) throw new RangeError("Index out of range");
      }
      function writeFloat(buf, value, offset, littleEndian, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          checkIEEE754(buf, value, offset, 4, 34028234663852886e22, -34028234663852886e22);
        }
        ieee754.write(buf, value, offset, littleEndian, 23, 4);
        return offset + 4;
      }
      Buffer2.prototype.writeFloatLE = function writeFloatLE(value, offset, noAssert) {
        return writeFloat(this, value, offset, true, noAssert);
      };
      Buffer2.prototype.writeFloatBE = function writeFloatBE(value, offset, noAssert) {
        return writeFloat(this, value, offset, false, noAssert);
      };
      function writeDouble(buf, value, offset, littleEndian, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          checkIEEE754(buf, value, offset, 8, 17976931348623157e292, -17976931348623157e292);
        }
        ieee754.write(buf, value, offset, littleEndian, 52, 8);
        return offset + 8;
      }
      Buffer2.prototype.writeDoubleLE = function writeDoubleLE(value, offset, noAssert) {
        return writeDouble(this, value, offset, true, noAssert);
      };
      Buffer2.prototype.writeDoubleBE = function writeDoubleBE(value, offset, noAssert) {
        return writeDouble(this, value, offset, false, noAssert);
      };
      Buffer2.prototype.copy = function copy(target, targetStart, start, end) {
        if (!Buffer2.isBuffer(target)) throw new TypeError("argument should be a Buffer");
        if (!start) start = 0;
        if (!end && end !== 0) end = this.length;
        if (targetStart >= target.length) targetStart = target.length;
        if (!targetStart) targetStart = 0;
        if (end > 0 && end < start) end = start;
        if (end === start) return 0;
        if (target.length === 0 || this.length === 0) return 0;
        if (targetStart < 0) {
          throw new RangeError("targetStart out of bounds");
        }
        if (start < 0 || start >= this.length) throw new RangeError("Index out of range");
        if (end < 0) throw new RangeError("sourceEnd out of bounds");
        if (end > this.length) end = this.length;
        if (target.length - targetStart < end - start) {
          end = target.length - targetStart + start;
        }
        const len = end - start;
        if (this === target && typeof Uint8Array.prototype.copyWithin === "function") {
          this.copyWithin(targetStart, start, end);
        } else {
          Uint8Array.prototype.set.call(
            target,
            this.subarray(start, end),
            targetStart
          );
        }
        return len;
      };
      Buffer2.prototype.fill = function fill(val, start, end, encoding) {
        if (typeof val === "string") {
          if (typeof start === "string") {
            encoding = start;
            start = 0;
            end = this.length;
          } else if (typeof end === "string") {
            encoding = end;
            end = this.length;
          }
          if (encoding !== void 0 && typeof encoding !== "string") {
            throw new TypeError("encoding must be a string");
          }
          if (typeof encoding === "string" && !Buffer2.isEncoding(encoding)) {
            throw new TypeError("Unknown encoding: " + encoding);
          }
          if (val.length === 1) {
            const code = val.charCodeAt(0);
            if (encoding === "utf8" && code < 128 || encoding === "latin1") {
              val = code;
            }
          }
        } else if (typeof val === "number") {
          val = val & 255;
        } else if (typeof val === "boolean") {
          val = Number(val);
        }
        if (start < 0 || this.length < start || this.length < end) {
          throw new RangeError("Out of range index");
        }
        if (end <= start) {
          return this;
        }
        start = start >>> 0;
        end = end === void 0 ? this.length : end >>> 0;
        if (!val) val = 0;
        let i;
        if (typeof val === "number") {
          for (i = start; i < end; ++i) {
            this[i] = val;
          }
        } else {
          const bytes = Buffer2.isBuffer(val) ? val : Buffer2.from(val, encoding);
          const len = bytes.length;
          if (len === 0) {
            throw new TypeError('The value "' + val + '" is invalid for argument "value"');
          }
          for (i = 0; i < end - start; ++i) {
            this[i + start] = bytes[i % len];
          }
        }
        return this;
      };
      var errors = {};
      function E(sym, getMessage, Base) {
        errors[sym] = class NodeError extends Base {
          constructor() {
            super();
            Object.defineProperty(this, "message", {
              value: getMessage.apply(this, arguments),
              writable: true,
              configurable: true
            });
            this.name = `${this.name} [${sym}]`;
            this.stack;
            delete this.name;
          }
          get code() {
            return sym;
          }
          set code(value) {
            Object.defineProperty(this, "code", {
              configurable: true,
              enumerable: true,
              value,
              writable: true
            });
          }
          toString() {
            return `${this.name} [${sym}]: ${this.message}`;
          }
        };
      }
      E(
        "ERR_BUFFER_OUT_OF_BOUNDS",
        function(name) {
          if (name) {
            return `${name} is outside of buffer bounds`;
          }
          return "Attempt to access memory outside buffer bounds";
        },
        RangeError
      );
      E(
        "ERR_INVALID_ARG_TYPE",
        function(name, actual) {
          return `The "${name}" argument must be of type number. Received type ${typeof actual}`;
        },
        TypeError
      );
      E(
        "ERR_OUT_OF_RANGE",
        function(str, range, input) {
          let msg = `The value of "${str}" is out of range.`;
          let received = input;
          if (Number.isInteger(input) && Math.abs(input) > 2 ** 32) {
            received = addNumericalSeparator(String(input));
          } else if (typeof input === "bigint") {
            received = String(input);
            if (input > BigInt(2) ** BigInt(32) || input < -(BigInt(2) ** BigInt(32))) {
              received = addNumericalSeparator(received);
            }
            received += "n";
          }
          msg += ` It must be ${range}. Received ${received}`;
          return msg;
        },
        RangeError
      );
      function addNumericalSeparator(val) {
        let res = "";
        let i = val.length;
        const start = val[0] === "-" ? 1 : 0;
        for (; i >= start + 4; i -= 3) {
          res = `_${val.slice(i - 3, i)}${res}`;
        }
        return `${val.slice(0, i)}${res}`;
      }
      function checkBounds(buf, offset, byteLength2) {
        validateNumber(offset, "offset");
        if (buf[offset] === void 0 || buf[offset + byteLength2] === void 0) {
          boundsError(offset, buf.length - (byteLength2 + 1));
        }
      }
      function checkIntBI(value, min, max, buf, offset, byteLength2) {
        if (value > max || value < min) {
          const n = typeof min === "bigint" ? "n" : "";
          let range;
          if (byteLength2 > 3) {
            if (min === 0 || min === BigInt(0)) {
              range = `>= 0${n} and < 2${n} ** ${(byteLength2 + 1) * 8}${n}`;
            } else {
              range = `>= -(2${n} ** ${(byteLength2 + 1) * 8 - 1}${n}) and < 2 ** ${(byteLength2 + 1) * 8 - 1}${n}`;
            }
          } else {
            range = `>= ${min}${n} and <= ${max}${n}`;
          }
          throw new errors.ERR_OUT_OF_RANGE("value", range, value);
        }
        checkBounds(buf, offset, byteLength2);
      }
      function validateNumber(value, name) {
        if (typeof value !== "number") {
          throw new errors.ERR_INVALID_ARG_TYPE(name, "number", value);
        }
      }
      function boundsError(value, length, type) {
        if (Math.floor(value) !== value) {
          validateNumber(value, type);
          throw new errors.ERR_OUT_OF_RANGE(type || "offset", "an integer", value);
        }
        if (length < 0) {
          throw new errors.ERR_BUFFER_OUT_OF_BOUNDS();
        }
        throw new errors.ERR_OUT_OF_RANGE(
          type || "offset",
          `>= ${type ? 1 : 0} and <= ${length}`,
          value
        );
      }
      var INVALID_BASE64_RE = /[^+/0-9A-Za-z-_]/g;
      function base64clean(str) {
        str = str.split("=")[0];
        str = str.trim().replace(INVALID_BASE64_RE, "");
        if (str.length < 2) return "";
        while (str.length % 4 !== 0) {
          str = str + "=";
        }
        return str;
      }
      function utf8ToBytes(string, units) {
        units = units || Infinity;
        let codePoint;
        const length = string.length;
        let leadSurrogate = null;
        const bytes = [];
        for (let i = 0; i < length; ++i) {
          codePoint = string.charCodeAt(i);
          if (codePoint > 55295 && codePoint < 57344) {
            if (!leadSurrogate) {
              if (codePoint > 56319) {
                if ((units -= 3) > -1) bytes.push(239, 191, 189);
                continue;
              } else if (i + 1 === length) {
                if ((units -= 3) > -1) bytes.push(239, 191, 189);
                continue;
              }
              leadSurrogate = codePoint;
              continue;
            }
            if (codePoint < 56320) {
              if ((units -= 3) > -1) bytes.push(239, 191, 189);
              leadSurrogate = codePoint;
              continue;
            }
            codePoint = (leadSurrogate - 55296 << 10 | codePoint - 56320) + 65536;
          } else if (leadSurrogate) {
            if ((units -= 3) > -1) bytes.push(239, 191, 189);
          }
          leadSurrogate = null;
          if (codePoint < 128) {
            if ((units -= 1) < 0) break;
            bytes.push(codePoint);
          } else if (codePoint < 2048) {
            if ((units -= 2) < 0) break;
            bytes.push(
              codePoint >> 6 | 192,
              codePoint & 63 | 128
            );
          } else if (codePoint < 65536) {
            if ((units -= 3) < 0) break;
            bytes.push(
              codePoint >> 12 | 224,
              codePoint >> 6 & 63 | 128,
              codePoint & 63 | 128
            );
          } else if (codePoint < 1114112) {
            if ((units -= 4) < 0) break;
            bytes.push(
              codePoint >> 18 | 240,
              codePoint >> 12 & 63 | 128,
              codePoint >> 6 & 63 | 128,
              codePoint & 63 | 128
            );
          } else {
            throw new Error("Invalid code point");
          }
        }
        return bytes;
      }
      function asciiToBytes(str) {
        const byteArray = [];
        for (let i = 0; i < str.length; ++i) {
          byteArray.push(str.charCodeAt(i) & 255);
        }
        return byteArray;
      }
      function utf16leToBytes(str, units) {
        let c, hi, lo;
        const byteArray = [];
        for (let i = 0; i < str.length; ++i) {
          if ((units -= 2) < 0) break;
          c = str.charCodeAt(i);
          hi = c >> 8;
          lo = c % 256;
          byteArray.push(lo);
          byteArray.push(hi);
        }
        return byteArray;
      }
      function base64ToBytes(str) {
        return base64.toByteArray(base64clean(str));
      }
      function blitBuffer(src, dst, offset, length) {
        let i;
        for (i = 0; i < length; ++i) {
          if (i + offset >= dst.length || i >= src.length) break;
          dst[i + offset] = src[i];
        }
        return i;
      }
      function isInstance(obj, type) {
        return obj instanceof type || obj != null && obj.constructor != null && obj.constructor.name != null && obj.constructor.name === type.name;
      }
      function numberIsNaN(obj) {
        return obj !== obj;
      }
      var hexSliceLookupTable = (function() {
        const alphabet = "0123456789abcdef";
        const table = new Array(256);
        for (let i = 0; i < 16; ++i) {
          const i16 = i * 16;
          for (let j = 0; j < 16; ++j) {
            table[i16 + j] = alphabet[i] + alphabet[j];
          }
        }
        return table;
      })();
      function defineBigIntMethod(fn) {
        return typeof BigInt === "undefined" ? BufferBigIntNotDefined : fn;
      }
      function BufferBigIntNotDefined() {
        throw new Error("BigInt not supported");
      }
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/core.js
  var require_core = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/core.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = exports = factory();
        } else if (typeof define === "function" && define.amd) {
          define([], factory);
        } else {
          root.CryptoJS = factory();
        }
      })(exports, function() {
        var CryptoJS = CryptoJS || (function(Math2, undefined2) {
          var crypto;
          if (typeof window !== "undefined" && window.crypto) {
            crypto = window.crypto;
          }
          if (typeof self !== "undefined" && self.crypto) {
            crypto = self.crypto;
          }
          if (typeof globalThis !== "undefined" && globalThis.crypto) {
            crypto = globalThis.crypto;
          }
          if (!crypto && typeof window !== "undefined" && window.msCrypto) {
            crypto = window.msCrypto;
          }
          if (!crypto && typeof global !== "undefined" && global.crypto) {
            crypto = global.crypto;
          }
          if (!crypto && typeof __require === "function") {
            try {
              crypto = __require("crypto");
            } catch (err) {
            }
          }
          var cryptoSecureRandomInt = function() {
            if (crypto) {
              if (typeof crypto.getRandomValues === "function") {
                try {
                  return crypto.getRandomValues(new Uint32Array(1))[0];
                } catch (err) {
                }
              }
              if (typeof crypto.randomBytes === "function") {
                try {
                  return crypto.randomBytes(4).readInt32LE();
                } catch (err) {
                }
              }
            }
            throw new Error("Native crypto module could not be used to get secure random number.");
          };
          var create = Object.create || /* @__PURE__ */ (function() {
            function F() {
            }
            return function(obj) {
              var subtype;
              F.prototype = obj;
              subtype = new F();
              F.prototype = null;
              return subtype;
            };
          })();
          var C = {};
          var C_lib = C.lib = {};
          var Base = C_lib.Base = /* @__PURE__ */ (function() {
            return {
              /**
               * Creates a new object that inherits from this object.
               *
               * @param {Object} overrides Properties to copy into the new object.
               *
               * @return {Object} The new object.
               *
               * @static
               *
               * @example
               *
               *     var MyType = CryptoJS.lib.Base.extend({
               *         field: 'value',
               *
               *         method: function () {
               *         }
               *     });
               */
              extend: function(overrides) {
                var subtype = create(this);
                if (overrides) {
                  subtype.mixIn(overrides);
                }
                if (!subtype.hasOwnProperty("init") || this.init === subtype.init) {
                  subtype.init = function() {
                    subtype.$super.init.apply(this, arguments);
                  };
                }
                subtype.init.prototype = subtype;
                subtype.$super = this;
                return subtype;
              },
              /**
               * Extends this object and runs the init method.
               * Arguments to create() will be passed to init().
               *
               * @return {Object} The new object.
               *
               * @static
               *
               * @example
               *
               *     var instance = MyType.create();
               */
              create: function() {
                var instance = this.extend();
                instance.init.apply(instance, arguments);
                return instance;
              },
              /**
               * Initializes a newly created object.
               * Override this method to add some logic when your objects are created.
               *
               * @example
               *
               *     var MyType = CryptoJS.lib.Base.extend({
               *         init: function () {
               *             // ...
               *         }
               *     });
               */
              init: function() {
              },
              /**
               * Copies properties into this object.
               *
               * @param {Object} properties The properties to mix in.
               *
               * @example
               *
               *     MyType.mixIn({
               *         field: 'value'
               *     });
               */
              mixIn: function(properties) {
                for (var propertyName in properties) {
                  if (properties.hasOwnProperty(propertyName)) {
                    this[propertyName] = properties[propertyName];
                  }
                }
                if (properties.hasOwnProperty("toString")) {
                  this.toString = properties.toString;
                }
              },
              /**
               * Creates a copy of this object.
               *
               * @return {Object} The clone.
               *
               * @example
               *
               *     var clone = instance.clone();
               */
              clone: function() {
                return this.init.prototype.extend(this);
              }
            };
          })();
          var WordArray = C_lib.WordArray = Base.extend({
            /**
             * Initializes a newly created word array.
             *
             * @param {Array} words (Optional) An array of 32-bit words.
             * @param {number} sigBytes (Optional) The number of significant bytes in the words.
             *
             * @example
             *
             *     var wordArray = CryptoJS.lib.WordArray.create();
             *     var wordArray = CryptoJS.lib.WordArray.create([0x00010203, 0x04050607]);
             *     var wordArray = CryptoJS.lib.WordArray.create([0x00010203, 0x04050607], 6);
             */
            init: function(words, sigBytes) {
              words = this.words = words || [];
              if (sigBytes != undefined2) {
                this.sigBytes = sigBytes;
              } else {
                this.sigBytes = words.length * 4;
              }
            },
            /**
             * Converts this word array to a string.
             *
             * @param {Encoder} encoder (Optional) The encoding strategy to use. Default: CryptoJS.enc.Hex
             *
             * @return {string} The stringified word array.
             *
             * @example
             *
             *     var string = wordArray + '';
             *     var string = wordArray.toString();
             *     var string = wordArray.toString(CryptoJS.enc.Utf8);
             */
            toString: function(encoder) {
              return (encoder || Hex).stringify(this);
            },
            /**
             * Concatenates a word array to this word array.
             *
             * @param {WordArray} wordArray The word array to append.
             *
             * @return {WordArray} This word array.
             *
             * @example
             *
             *     wordArray1.concat(wordArray2);
             */
            concat: function(wordArray) {
              var thisWords = this.words;
              var thatWords = wordArray.words;
              var thisSigBytes = this.sigBytes;
              var thatSigBytes = wordArray.sigBytes;
              this.clamp();
              if (thisSigBytes % 4) {
                for (var i = 0; i < thatSigBytes; i++) {
                  var thatByte = thatWords[i >>> 2] >>> 24 - i % 4 * 8 & 255;
                  thisWords[thisSigBytes + i >>> 2] |= thatByte << 24 - (thisSigBytes + i) % 4 * 8;
                }
              } else {
                for (var j = 0; j < thatSigBytes; j += 4) {
                  thisWords[thisSigBytes + j >>> 2] = thatWords[j >>> 2];
                }
              }
              this.sigBytes += thatSigBytes;
              return this;
            },
            /**
             * Removes insignificant bits.
             *
             * @example
             *
             *     wordArray.clamp();
             */
            clamp: function() {
              var words = this.words;
              var sigBytes = this.sigBytes;
              words[sigBytes >>> 2] &= 4294967295 << 32 - sigBytes % 4 * 8;
              words.length = Math2.ceil(sigBytes / 4);
            },
            /**
             * Creates a copy of this word array.
             *
             * @return {WordArray} The clone.
             *
             * @example
             *
             *     var clone = wordArray.clone();
             */
            clone: function() {
              var clone = Base.clone.call(this);
              clone.words = this.words.slice(0);
              return clone;
            },
            /**
             * Creates a word array filled with random bytes.
             *
             * @param {number} nBytes The number of random bytes to generate.
             *
             * @return {WordArray} The random word array.
             *
             * @static
             *
             * @example
             *
             *     var wordArray = CryptoJS.lib.WordArray.random(16);
             */
            random: function(nBytes) {
              var words = [];
              for (var i = 0; i < nBytes; i += 4) {
                words.push(cryptoSecureRandomInt());
              }
              return new WordArray.init(words, nBytes);
            }
          });
          var C_enc = C.enc = {};
          var Hex = C_enc.Hex = {
            /**
             * Converts a word array to a hex string.
             *
             * @param {WordArray} wordArray The word array.
             *
             * @return {string} The hex string.
             *
             * @static
             *
             * @example
             *
             *     var hexString = CryptoJS.enc.Hex.stringify(wordArray);
             */
            stringify: function(wordArray) {
              var words = wordArray.words;
              var sigBytes = wordArray.sigBytes;
              var hexChars = [];
              for (var i = 0; i < sigBytes; i++) {
                var bite = words[i >>> 2] >>> 24 - i % 4 * 8 & 255;
                hexChars.push((bite >>> 4).toString(16));
                hexChars.push((bite & 15).toString(16));
              }
              return hexChars.join("");
            },
            /**
             * Converts a hex string to a word array.
             *
             * @param {string} hexStr The hex string.
             *
             * @return {WordArray} The word array.
             *
             * @static
             *
             * @example
             *
             *     var wordArray = CryptoJS.enc.Hex.parse(hexString);
             */
            parse: function(hexStr) {
              var hexStrLength = hexStr.length;
              var words = [];
              for (var i = 0; i < hexStrLength; i += 2) {
                words[i >>> 3] |= parseInt(hexStr.substr(i, 2), 16) << 24 - i % 8 * 4;
              }
              return new WordArray.init(words, hexStrLength / 2);
            }
          };
          var Latin1 = C_enc.Latin1 = {
            /**
             * Converts a word array to a Latin1 string.
             *
             * @param {WordArray} wordArray The word array.
             *
             * @return {string} The Latin1 string.
             *
             * @static
             *
             * @example
             *
             *     var latin1String = CryptoJS.enc.Latin1.stringify(wordArray);
             */
            stringify: function(wordArray) {
              var words = wordArray.words;
              var sigBytes = wordArray.sigBytes;
              var latin1Chars = [];
              for (var i = 0; i < sigBytes; i++) {
                var bite = words[i >>> 2] >>> 24 - i % 4 * 8 & 255;
                latin1Chars.push(String.fromCharCode(bite));
              }
              return latin1Chars.join("");
            },
            /**
             * Converts a Latin1 string to a word array.
             *
             * @param {string} latin1Str The Latin1 string.
             *
             * @return {WordArray} The word array.
             *
             * @static
             *
             * @example
             *
             *     var wordArray = CryptoJS.enc.Latin1.parse(latin1String);
             */
            parse: function(latin1Str) {
              var latin1StrLength = latin1Str.length;
              var words = [];
              for (var i = 0; i < latin1StrLength; i++) {
                words[i >>> 2] |= (latin1Str.charCodeAt(i) & 255) << 24 - i % 4 * 8;
              }
              return new WordArray.init(words, latin1StrLength);
            }
          };
          var Utf8 = C_enc.Utf8 = {
            /**
             * Converts a word array to a UTF-8 string.
             *
             * @param {WordArray} wordArray The word array.
             *
             * @return {string} The UTF-8 string.
             *
             * @static
             *
             * @example
             *
             *     var utf8String = CryptoJS.enc.Utf8.stringify(wordArray);
             */
            stringify: function(wordArray) {
              try {
                return decodeURIComponent(escape(Latin1.stringify(wordArray)));
              } catch (e) {
                throw new Error("Malformed UTF-8 data");
              }
            },
            /**
             * Converts a UTF-8 string to a word array.
             *
             * @param {string} utf8Str The UTF-8 string.
             *
             * @return {WordArray} The word array.
             *
             * @static
             *
             * @example
             *
             *     var wordArray = CryptoJS.enc.Utf8.parse(utf8String);
             */
            parse: function(utf8Str) {
              return Latin1.parse(unescape(encodeURIComponent(utf8Str)));
            }
          };
          var BufferedBlockAlgorithm = C_lib.BufferedBlockAlgorithm = Base.extend({
            /**
             * Resets this block algorithm's data buffer to its initial state.
             *
             * @example
             *
             *     bufferedBlockAlgorithm.reset();
             */
            reset: function() {
              this._data = new WordArray.init();
              this._nDataBytes = 0;
            },
            /**
             * Adds new data to this block algorithm's buffer.
             *
             * @param {WordArray|string} data The data to append. Strings are converted to a WordArray using UTF-8.
             *
             * @example
             *
             *     bufferedBlockAlgorithm._append('data');
             *     bufferedBlockAlgorithm._append(wordArray);
             */
            _append: function(data) {
              if (typeof data == "string") {
                data = Utf8.parse(data);
              }
              this._data.concat(data);
              this._nDataBytes += data.sigBytes;
            },
            /**
             * Processes available data blocks.
             *
             * This method invokes _doProcessBlock(offset), which must be implemented by a concrete subtype.
             *
             * @param {boolean} doFlush Whether all blocks and partial blocks should be processed.
             *
             * @return {WordArray} The processed data.
             *
             * @example
             *
             *     var processedData = bufferedBlockAlgorithm._process();
             *     var processedData = bufferedBlockAlgorithm._process(!!'flush');
             */
            _process: function(doFlush) {
              var processedWords;
              var data = this._data;
              var dataWords = data.words;
              var dataSigBytes = data.sigBytes;
              var blockSize = this.blockSize;
              var blockSizeBytes = blockSize * 4;
              var nBlocksReady = dataSigBytes / blockSizeBytes;
              if (doFlush) {
                nBlocksReady = Math2.ceil(nBlocksReady);
              } else {
                nBlocksReady = Math2.max((nBlocksReady | 0) - this._minBufferSize, 0);
              }
              var nWordsReady = nBlocksReady * blockSize;
              var nBytesReady = Math2.min(nWordsReady * 4, dataSigBytes);
              if (nWordsReady) {
                for (var offset = 0; offset < nWordsReady; offset += blockSize) {
                  this._doProcessBlock(dataWords, offset);
                }
                processedWords = dataWords.splice(0, nWordsReady);
                data.sigBytes -= nBytesReady;
              }
              return new WordArray.init(processedWords, nBytesReady);
            },
            /**
             * Creates a copy of this object.
             *
             * @return {Object} The clone.
             *
             * @example
             *
             *     var clone = bufferedBlockAlgorithm.clone();
             */
            clone: function() {
              var clone = Base.clone.call(this);
              clone._data = this._data.clone();
              return clone;
            },
            _minBufferSize: 0
          });
          var Hasher = C_lib.Hasher = BufferedBlockAlgorithm.extend({
            /**
             * Configuration options.
             */
            cfg: Base.extend(),
            /**
             * Initializes a newly created hasher.
             *
             * @param {Object} cfg (Optional) The configuration options to use for this hash computation.
             *
             * @example
             *
             *     var hasher = CryptoJS.algo.SHA256.create();
             */
            init: function(cfg) {
              this.cfg = this.cfg.extend(cfg);
              this.reset();
            },
            /**
             * Resets this hasher to its initial state.
             *
             * @example
             *
             *     hasher.reset();
             */
            reset: function() {
              BufferedBlockAlgorithm.reset.call(this);
              this._doReset();
            },
            /**
             * Updates this hasher with a message.
             *
             * @param {WordArray|string} messageUpdate The message to append.
             *
             * @return {Hasher} This hasher.
             *
             * @example
             *
             *     hasher.update('message');
             *     hasher.update(wordArray);
             */
            update: function(messageUpdate) {
              this._append(messageUpdate);
              this._process();
              return this;
            },
            /**
             * Finalizes the hash computation.
             * Note that the finalize operation is effectively a destructive, read-once operation.
             *
             * @param {WordArray|string} messageUpdate (Optional) A final message update.
             *
             * @return {WordArray} The hash.
             *
             * @example
             *
             *     var hash = hasher.finalize();
             *     var hash = hasher.finalize('message');
             *     var hash = hasher.finalize(wordArray);
             */
            finalize: function(messageUpdate) {
              if (messageUpdate) {
                this._append(messageUpdate);
              }
              var hash = this._doFinalize();
              return hash;
            },
            blockSize: 512 / 32,
            /**
             * Creates a shortcut function to a hasher's object interface.
             *
             * @param {Hasher} hasher The hasher to create a helper for.
             *
             * @return {Function} The shortcut function.
             *
             * @static
             *
             * @example
             *
             *     var SHA256 = CryptoJS.lib.Hasher._createHelper(CryptoJS.algo.SHA256);
             */
            _createHelper: function(hasher) {
              return function(message, cfg) {
                return new hasher.init(cfg).finalize(message);
              };
            },
            /**
             * Creates a shortcut function to the HMAC's object interface.
             *
             * @param {Hasher} hasher The hasher to use in this HMAC helper.
             *
             * @return {Function} The shortcut function.
             *
             * @static
             *
             * @example
             *
             *     var HmacSHA256 = CryptoJS.lib.Hasher._createHmacHelper(CryptoJS.algo.SHA256);
             */
            _createHmacHelper: function(hasher) {
              return function(message, key) {
                return new C_algo.HMAC.init(hasher, key).finalize(message);
              };
            }
          });
          var C_algo = C.algo = {};
          return C;
        })(Math);
        return CryptoJS;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/x64-core.js
  var require_x64_core = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/x64-core.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function(undefined2) {
          var C = CryptoJS;
          var C_lib = C.lib;
          var Base = C_lib.Base;
          var X32WordArray = C_lib.WordArray;
          var C_x64 = C.x64 = {};
          var X64Word = C_x64.Word = Base.extend({
            /**
             * Initializes a newly created 64-bit word.
             *
             * @param {number} high The high 32 bits.
             * @param {number} low The low 32 bits.
             *
             * @example
             *
             *     var x64Word = CryptoJS.x64.Word.create(0x00010203, 0x04050607);
             */
            init: function(high, low) {
              this.high = high;
              this.low = low;
            }
            /**
             * Bitwise NOTs this word.
             *
             * @return {X64Word} A new x64-Word object after negating.
             *
             * @example
             *
             *     var negated = x64Word.not();
             */
            // not: function () {
            // var high = ~this.high;
            // var low = ~this.low;
            // return X64Word.create(high, low);
            // },
            /**
             * Bitwise ANDs this word with the passed word.
             *
             * @param {X64Word} word The x64-Word to AND with this word.
             *
             * @return {X64Word} A new x64-Word object after ANDing.
             *
             * @example
             *
             *     var anded = x64Word.and(anotherX64Word);
             */
            // and: function (word) {
            // var high = this.high & word.high;
            // var low = this.low & word.low;
            // return X64Word.create(high, low);
            // },
            /**
             * Bitwise ORs this word with the passed word.
             *
             * @param {X64Word} word The x64-Word to OR with this word.
             *
             * @return {X64Word} A new x64-Word object after ORing.
             *
             * @example
             *
             *     var ored = x64Word.or(anotherX64Word);
             */
            // or: function (word) {
            // var high = this.high | word.high;
            // var low = this.low | word.low;
            // return X64Word.create(high, low);
            // },
            /**
             * Bitwise XORs this word with the passed word.
             *
             * @param {X64Word} word The x64-Word to XOR with this word.
             *
             * @return {X64Word} A new x64-Word object after XORing.
             *
             * @example
             *
             *     var xored = x64Word.xor(anotherX64Word);
             */
            // xor: function (word) {
            // var high = this.high ^ word.high;
            // var low = this.low ^ word.low;
            // return X64Word.create(high, low);
            // },
            /**
             * Shifts this word n bits to the left.
             *
             * @param {number} n The number of bits to shift.
             *
             * @return {X64Word} A new x64-Word object after shifting.
             *
             * @example
             *
             *     var shifted = x64Word.shiftL(25);
             */
            // shiftL: function (n) {
            // if (n < 32) {
            // var high = (this.high << n) | (this.low >>> (32 - n));
            // var low = this.low << n;
            // } else {
            // var high = this.low << (n - 32);
            // var low = 0;
            // }
            // return X64Word.create(high, low);
            // },
            /**
             * Shifts this word n bits to the right.
             *
             * @param {number} n The number of bits to shift.
             *
             * @return {X64Word} A new x64-Word object after shifting.
             *
             * @example
             *
             *     var shifted = x64Word.shiftR(7);
             */
            // shiftR: function (n) {
            // if (n < 32) {
            // var low = (this.low >>> n) | (this.high << (32 - n));
            // var high = this.high >>> n;
            // } else {
            // var low = this.high >>> (n - 32);
            // var high = 0;
            // }
            // return X64Word.create(high, low);
            // },
            /**
             * Rotates this word n bits to the left.
             *
             * @param {number} n The number of bits to rotate.
             *
             * @return {X64Word} A new x64-Word object after rotating.
             *
             * @example
             *
             *     var rotated = x64Word.rotL(25);
             */
            // rotL: function (n) {
            // return this.shiftL(n).or(this.shiftR(64 - n));
            // },
            /**
             * Rotates this word n bits to the right.
             *
             * @param {number} n The number of bits to rotate.
             *
             * @return {X64Word} A new x64-Word object after rotating.
             *
             * @example
             *
             *     var rotated = x64Word.rotR(7);
             */
            // rotR: function (n) {
            // return this.shiftR(n).or(this.shiftL(64 - n));
            // },
            /**
             * Adds this word with the passed word.
             *
             * @param {X64Word} word The x64-Word to add with this word.
             *
             * @return {X64Word} A new x64-Word object after adding.
             *
             * @example
             *
             *     var added = x64Word.add(anotherX64Word);
             */
            // add: function (word) {
            // var low = (this.low + word.low) | 0;
            // var carry = (low >>> 0) < (this.low >>> 0) ? 1 : 0;
            // var high = (this.high + word.high + carry) | 0;
            // return X64Word.create(high, low);
            // }
          });
          var X64WordArray = C_x64.WordArray = Base.extend({
            /**
             * Initializes a newly created word array.
             *
             * @param {Array} words (Optional) An array of CryptoJS.x64.Word objects.
             * @param {number} sigBytes (Optional) The number of significant bytes in the words.
             *
             * @example
             *
             *     var wordArray = CryptoJS.x64.WordArray.create();
             *
             *     var wordArray = CryptoJS.x64.WordArray.create([
             *         CryptoJS.x64.Word.create(0x00010203, 0x04050607),
             *         CryptoJS.x64.Word.create(0x18191a1b, 0x1c1d1e1f)
             *     ]);
             *
             *     var wordArray = CryptoJS.x64.WordArray.create([
             *         CryptoJS.x64.Word.create(0x00010203, 0x04050607),
             *         CryptoJS.x64.Word.create(0x18191a1b, 0x1c1d1e1f)
             *     ], 10);
             */
            init: function(words, sigBytes) {
              words = this.words = words || [];
              if (sigBytes != undefined2) {
                this.sigBytes = sigBytes;
              } else {
                this.sigBytes = words.length * 8;
              }
            },
            /**
             * Converts this 64-bit word array to a 32-bit word array.
             *
             * @return {CryptoJS.lib.WordArray} This word array's data as a 32-bit word array.
             *
             * @example
             *
             *     var x32WordArray = x64WordArray.toX32();
             */
            toX32: function() {
              var x64Words = this.words;
              var x64WordsLength = x64Words.length;
              var x32Words = [];
              for (var i = 0; i < x64WordsLength; i++) {
                var x64Word = x64Words[i];
                x32Words.push(x64Word.high);
                x32Words.push(x64Word.low);
              }
              return X32WordArray.create(x32Words, this.sigBytes);
            },
            /**
             * Creates a copy of this word array.
             *
             * @return {X64WordArray} The clone.
             *
             * @example
             *
             *     var clone = x64WordArray.clone();
             */
            clone: function() {
              var clone = Base.clone.call(this);
              var words = clone.words = this.words.slice(0);
              var wordsLength = words.length;
              for (var i = 0; i < wordsLength; i++) {
                words[i] = words[i].clone();
              }
              return clone;
            }
          });
        })();
        return CryptoJS;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/lib-typedarrays.js
  var require_lib_typedarrays = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/lib-typedarrays.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          if (typeof ArrayBuffer != "function") {
            return;
          }
          var C = CryptoJS;
          var C_lib = C.lib;
          var WordArray = C_lib.WordArray;
          var superInit = WordArray.init;
          var subInit = WordArray.init = function(typedArray) {
            if (typedArray instanceof ArrayBuffer) {
              typedArray = new Uint8Array(typedArray);
            }
            if (typedArray instanceof Int8Array || typeof Uint8ClampedArray !== "undefined" && typedArray instanceof Uint8ClampedArray || typedArray instanceof Int16Array || typedArray instanceof Uint16Array || typedArray instanceof Int32Array || typedArray instanceof Uint32Array || typedArray instanceof Float32Array || typedArray instanceof Float64Array) {
              typedArray = new Uint8Array(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
            }
            if (typedArray instanceof Uint8Array) {
              var typedArrayByteLength = typedArray.byteLength;
              var words = [];
              for (var i = 0; i < typedArrayByteLength; i++) {
                words[i >>> 2] |= typedArray[i] << 24 - i % 4 * 8;
              }
              superInit.call(this, words, typedArrayByteLength);
            } else {
              superInit.apply(this, arguments);
            }
          };
          subInit.prototype = WordArray;
        })();
        return CryptoJS.lib.WordArray;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/enc-utf16.js
  var require_enc_utf16 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/enc-utf16.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var WordArray = C_lib.WordArray;
          var C_enc = C.enc;
          var Utf16BE = C_enc.Utf16 = C_enc.Utf16BE = {
            /**
             * Converts a word array to a UTF-16 BE string.
             *
             * @param {WordArray} wordArray The word array.
             *
             * @return {string} The UTF-16 BE string.
             *
             * @static
             *
             * @example
             *
             *     var utf16String = CryptoJS.enc.Utf16.stringify(wordArray);
             */
            stringify: function(wordArray) {
              var words = wordArray.words;
              var sigBytes = wordArray.sigBytes;
              var utf16Chars = [];
              for (var i = 0; i < sigBytes; i += 2) {
                var codePoint = words[i >>> 2] >>> 16 - i % 4 * 8 & 65535;
                utf16Chars.push(String.fromCharCode(codePoint));
              }
              return utf16Chars.join("");
            },
            /**
             * Converts a UTF-16 BE string to a word array.
             *
             * @param {string} utf16Str The UTF-16 BE string.
             *
             * @return {WordArray} The word array.
             *
             * @static
             *
             * @example
             *
             *     var wordArray = CryptoJS.enc.Utf16.parse(utf16String);
             */
            parse: function(utf16Str) {
              var utf16StrLength = utf16Str.length;
              var words = [];
              for (var i = 0; i < utf16StrLength; i++) {
                words[i >>> 1] |= utf16Str.charCodeAt(i) << 16 - i % 2 * 16;
              }
              return WordArray.create(words, utf16StrLength * 2);
            }
          };
          C_enc.Utf16LE = {
            /**
             * Converts a word array to a UTF-16 LE string.
             *
             * @param {WordArray} wordArray The word array.
             *
             * @return {string} The UTF-16 LE string.
             *
             * @static
             *
             * @example
             *
             *     var utf16Str = CryptoJS.enc.Utf16LE.stringify(wordArray);
             */
            stringify: function(wordArray) {
              var words = wordArray.words;
              var sigBytes = wordArray.sigBytes;
              var utf16Chars = [];
              for (var i = 0; i < sigBytes; i += 2) {
                var codePoint = swapEndian(words[i >>> 2] >>> 16 - i % 4 * 8 & 65535);
                utf16Chars.push(String.fromCharCode(codePoint));
              }
              return utf16Chars.join("");
            },
            /**
             * Converts a UTF-16 LE string to a word array.
             *
             * @param {string} utf16Str The UTF-16 LE string.
             *
             * @return {WordArray} The word array.
             *
             * @static
             *
             * @example
             *
             *     var wordArray = CryptoJS.enc.Utf16LE.parse(utf16Str);
             */
            parse: function(utf16Str) {
              var utf16StrLength = utf16Str.length;
              var words = [];
              for (var i = 0; i < utf16StrLength; i++) {
                words[i >>> 1] |= swapEndian(utf16Str.charCodeAt(i) << 16 - i % 2 * 16);
              }
              return WordArray.create(words, utf16StrLength * 2);
            }
          };
          function swapEndian(word) {
            return word << 8 & 4278255360 | word >>> 8 & 16711935;
          }
        })();
        return CryptoJS.enc.Utf16;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/enc-base64.js
  var require_enc_base64 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/enc-base64.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var WordArray = C_lib.WordArray;
          var C_enc = C.enc;
          var Base64 = C_enc.Base64 = {
            /**
             * Converts a word array to a Base64 string.
             *
             * @param {WordArray} wordArray The word array.
             *
             * @return {string} The Base64 string.
             *
             * @static
             *
             * @example
             *
             *     var base64String = CryptoJS.enc.Base64.stringify(wordArray);
             */
            stringify: function(wordArray) {
              var words = wordArray.words;
              var sigBytes = wordArray.sigBytes;
              var map = this._map;
              wordArray.clamp();
              var base64Chars = [];
              for (var i = 0; i < sigBytes; i += 3) {
                var byte1 = words[i >>> 2] >>> 24 - i % 4 * 8 & 255;
                var byte2 = words[i + 1 >>> 2] >>> 24 - (i + 1) % 4 * 8 & 255;
                var byte3 = words[i + 2 >>> 2] >>> 24 - (i + 2) % 4 * 8 & 255;
                var triplet = byte1 << 16 | byte2 << 8 | byte3;
                for (var j = 0; j < 4 && i + j * 0.75 < sigBytes; j++) {
                  base64Chars.push(map.charAt(triplet >>> 6 * (3 - j) & 63));
                }
              }
              var paddingChar = map.charAt(64);
              if (paddingChar) {
                while (base64Chars.length % 4) {
                  base64Chars.push(paddingChar);
                }
              }
              return base64Chars.join("");
            },
            /**
             * Converts a Base64 string to a word array.
             *
             * @param {string} base64Str The Base64 string.
             *
             * @return {WordArray} The word array.
             *
             * @static
             *
             * @example
             *
             *     var wordArray = CryptoJS.enc.Base64.parse(base64String);
             */
            parse: function(base64Str) {
              var base64StrLength = base64Str.length;
              var map = this._map;
              var reverseMap = this._reverseMap;
              if (!reverseMap) {
                reverseMap = this._reverseMap = [];
                for (var j = 0; j < map.length; j++) {
                  reverseMap[map.charCodeAt(j)] = j;
                }
              }
              var paddingChar = map.charAt(64);
              if (paddingChar) {
                var paddingIndex = base64Str.indexOf(paddingChar);
                if (paddingIndex !== -1) {
                  base64StrLength = paddingIndex;
                }
              }
              return parseLoop(base64Str, base64StrLength, reverseMap);
            },
            _map: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/="
          };
          function parseLoop(base64Str, base64StrLength, reverseMap) {
            var words = [];
            var nBytes = 0;
            for (var i = 0; i < base64StrLength; i++) {
              if (i % 4) {
                var bits1 = reverseMap[base64Str.charCodeAt(i - 1)] << i % 4 * 2;
                var bits2 = reverseMap[base64Str.charCodeAt(i)] >>> 6 - i % 4 * 2;
                var bitsCombined = bits1 | bits2;
                words[nBytes >>> 2] |= bitsCombined << 24 - nBytes % 4 * 8;
                nBytes++;
              }
            }
            return WordArray.create(words, nBytes);
          }
        })();
        return CryptoJS.enc.Base64;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/enc-base64url.js
  var require_enc_base64url = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/enc-base64url.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var WordArray = C_lib.WordArray;
          var C_enc = C.enc;
          var Base64url = C_enc.Base64url = {
            /**
             * Converts a word array to a Base64url string.
             *
             * @param {WordArray} wordArray The word array.
             *
             * @param {boolean} urlSafe Whether to use url safe
             *
             * @return {string} The Base64url string.
             *
             * @static
             *
             * @example
             *
             *     var base64String = CryptoJS.enc.Base64url.stringify(wordArray);
             */
            stringify: function(wordArray, urlSafe) {
              if (urlSafe === void 0) {
                urlSafe = true;
              }
              var words = wordArray.words;
              var sigBytes = wordArray.sigBytes;
              var map = urlSafe ? this._safe_map : this._map;
              wordArray.clamp();
              var base64Chars = [];
              for (var i = 0; i < sigBytes; i += 3) {
                var byte1 = words[i >>> 2] >>> 24 - i % 4 * 8 & 255;
                var byte2 = words[i + 1 >>> 2] >>> 24 - (i + 1) % 4 * 8 & 255;
                var byte3 = words[i + 2 >>> 2] >>> 24 - (i + 2) % 4 * 8 & 255;
                var triplet = byte1 << 16 | byte2 << 8 | byte3;
                for (var j = 0; j < 4 && i + j * 0.75 < sigBytes; j++) {
                  base64Chars.push(map.charAt(triplet >>> 6 * (3 - j) & 63));
                }
              }
              var paddingChar = map.charAt(64);
              if (paddingChar) {
                while (base64Chars.length % 4) {
                  base64Chars.push(paddingChar);
                }
              }
              return base64Chars.join("");
            },
            /**
             * Converts a Base64url string to a word array.
             *
             * @param {string} base64Str The Base64url string.
             *
             * @param {boolean} urlSafe Whether to use url safe
             *
             * @return {WordArray} The word array.
             *
             * @static
             *
             * @example
             *
             *     var wordArray = CryptoJS.enc.Base64url.parse(base64String);
             */
            parse: function(base64Str, urlSafe) {
              if (urlSafe === void 0) {
                urlSafe = true;
              }
              var base64StrLength = base64Str.length;
              var map = urlSafe ? this._safe_map : this._map;
              var reverseMap = this._reverseMap;
              if (!reverseMap) {
                reverseMap = this._reverseMap = [];
                for (var j = 0; j < map.length; j++) {
                  reverseMap[map.charCodeAt(j)] = j;
                }
              }
              var paddingChar = map.charAt(64);
              if (paddingChar) {
                var paddingIndex = base64Str.indexOf(paddingChar);
                if (paddingIndex !== -1) {
                  base64StrLength = paddingIndex;
                }
              }
              return parseLoop(base64Str, base64StrLength, reverseMap);
            },
            _map: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=",
            _safe_map: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
          };
          function parseLoop(base64Str, base64StrLength, reverseMap) {
            var words = [];
            var nBytes = 0;
            for (var i = 0; i < base64StrLength; i++) {
              if (i % 4) {
                var bits1 = reverseMap[base64Str.charCodeAt(i - 1)] << i % 4 * 2;
                var bits2 = reverseMap[base64Str.charCodeAt(i)] >>> 6 - i % 4 * 2;
                var bitsCombined = bits1 | bits2;
                words[nBytes >>> 2] |= bitsCombined << 24 - nBytes % 4 * 8;
                nBytes++;
              }
            }
            return WordArray.create(words, nBytes);
          }
        })();
        return CryptoJS.enc.Base64url;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/md5.js
  var require_md5 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/md5.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function(Math2) {
          var C = CryptoJS;
          var C_lib = C.lib;
          var WordArray = C_lib.WordArray;
          var Hasher = C_lib.Hasher;
          var C_algo = C.algo;
          var T = [];
          (function() {
            for (var i = 0; i < 64; i++) {
              T[i] = Math2.abs(Math2.sin(i + 1)) * 4294967296 | 0;
            }
          })();
          var MD5 = C_algo.MD5 = Hasher.extend({
            _doReset: function() {
              this._hash = new WordArray.init([
                1732584193,
                4023233417,
                2562383102,
                271733878
              ]);
            },
            _doProcessBlock: function(M, offset) {
              for (var i = 0; i < 16; i++) {
                var offset_i = offset + i;
                var M_offset_i = M[offset_i];
                M[offset_i] = (M_offset_i << 8 | M_offset_i >>> 24) & 16711935 | (M_offset_i << 24 | M_offset_i >>> 8) & 4278255360;
              }
              var H = this._hash.words;
              var M_offset_0 = M[offset + 0];
              var M_offset_1 = M[offset + 1];
              var M_offset_2 = M[offset + 2];
              var M_offset_3 = M[offset + 3];
              var M_offset_4 = M[offset + 4];
              var M_offset_5 = M[offset + 5];
              var M_offset_6 = M[offset + 6];
              var M_offset_7 = M[offset + 7];
              var M_offset_8 = M[offset + 8];
              var M_offset_9 = M[offset + 9];
              var M_offset_10 = M[offset + 10];
              var M_offset_11 = M[offset + 11];
              var M_offset_12 = M[offset + 12];
              var M_offset_13 = M[offset + 13];
              var M_offset_14 = M[offset + 14];
              var M_offset_15 = M[offset + 15];
              var a = H[0];
              var b = H[1];
              var c = H[2];
              var d = H[3];
              a = FF(a, b, c, d, M_offset_0, 7, T[0]);
              d = FF(d, a, b, c, M_offset_1, 12, T[1]);
              c = FF(c, d, a, b, M_offset_2, 17, T[2]);
              b = FF(b, c, d, a, M_offset_3, 22, T[3]);
              a = FF(a, b, c, d, M_offset_4, 7, T[4]);
              d = FF(d, a, b, c, M_offset_5, 12, T[5]);
              c = FF(c, d, a, b, M_offset_6, 17, T[6]);
              b = FF(b, c, d, a, M_offset_7, 22, T[7]);
              a = FF(a, b, c, d, M_offset_8, 7, T[8]);
              d = FF(d, a, b, c, M_offset_9, 12, T[9]);
              c = FF(c, d, a, b, M_offset_10, 17, T[10]);
              b = FF(b, c, d, a, M_offset_11, 22, T[11]);
              a = FF(a, b, c, d, M_offset_12, 7, T[12]);
              d = FF(d, a, b, c, M_offset_13, 12, T[13]);
              c = FF(c, d, a, b, M_offset_14, 17, T[14]);
              b = FF(b, c, d, a, M_offset_15, 22, T[15]);
              a = GG(a, b, c, d, M_offset_1, 5, T[16]);
              d = GG(d, a, b, c, M_offset_6, 9, T[17]);
              c = GG(c, d, a, b, M_offset_11, 14, T[18]);
              b = GG(b, c, d, a, M_offset_0, 20, T[19]);
              a = GG(a, b, c, d, M_offset_5, 5, T[20]);
              d = GG(d, a, b, c, M_offset_10, 9, T[21]);
              c = GG(c, d, a, b, M_offset_15, 14, T[22]);
              b = GG(b, c, d, a, M_offset_4, 20, T[23]);
              a = GG(a, b, c, d, M_offset_9, 5, T[24]);
              d = GG(d, a, b, c, M_offset_14, 9, T[25]);
              c = GG(c, d, a, b, M_offset_3, 14, T[26]);
              b = GG(b, c, d, a, M_offset_8, 20, T[27]);
              a = GG(a, b, c, d, M_offset_13, 5, T[28]);
              d = GG(d, a, b, c, M_offset_2, 9, T[29]);
              c = GG(c, d, a, b, M_offset_7, 14, T[30]);
              b = GG(b, c, d, a, M_offset_12, 20, T[31]);
              a = HH(a, b, c, d, M_offset_5, 4, T[32]);
              d = HH(d, a, b, c, M_offset_8, 11, T[33]);
              c = HH(c, d, a, b, M_offset_11, 16, T[34]);
              b = HH(b, c, d, a, M_offset_14, 23, T[35]);
              a = HH(a, b, c, d, M_offset_1, 4, T[36]);
              d = HH(d, a, b, c, M_offset_4, 11, T[37]);
              c = HH(c, d, a, b, M_offset_7, 16, T[38]);
              b = HH(b, c, d, a, M_offset_10, 23, T[39]);
              a = HH(a, b, c, d, M_offset_13, 4, T[40]);
              d = HH(d, a, b, c, M_offset_0, 11, T[41]);
              c = HH(c, d, a, b, M_offset_3, 16, T[42]);
              b = HH(b, c, d, a, M_offset_6, 23, T[43]);
              a = HH(a, b, c, d, M_offset_9, 4, T[44]);
              d = HH(d, a, b, c, M_offset_12, 11, T[45]);
              c = HH(c, d, a, b, M_offset_15, 16, T[46]);
              b = HH(b, c, d, a, M_offset_2, 23, T[47]);
              a = II(a, b, c, d, M_offset_0, 6, T[48]);
              d = II(d, a, b, c, M_offset_7, 10, T[49]);
              c = II(c, d, a, b, M_offset_14, 15, T[50]);
              b = II(b, c, d, a, M_offset_5, 21, T[51]);
              a = II(a, b, c, d, M_offset_12, 6, T[52]);
              d = II(d, a, b, c, M_offset_3, 10, T[53]);
              c = II(c, d, a, b, M_offset_10, 15, T[54]);
              b = II(b, c, d, a, M_offset_1, 21, T[55]);
              a = II(a, b, c, d, M_offset_8, 6, T[56]);
              d = II(d, a, b, c, M_offset_15, 10, T[57]);
              c = II(c, d, a, b, M_offset_6, 15, T[58]);
              b = II(b, c, d, a, M_offset_13, 21, T[59]);
              a = II(a, b, c, d, M_offset_4, 6, T[60]);
              d = II(d, a, b, c, M_offset_11, 10, T[61]);
              c = II(c, d, a, b, M_offset_2, 15, T[62]);
              b = II(b, c, d, a, M_offset_9, 21, T[63]);
              H[0] = H[0] + a | 0;
              H[1] = H[1] + b | 0;
              H[2] = H[2] + c | 0;
              H[3] = H[3] + d | 0;
            },
            _doFinalize: function() {
              var data = this._data;
              var dataWords = data.words;
              var nBitsTotal = this._nDataBytes * 8;
              var nBitsLeft = data.sigBytes * 8;
              dataWords[nBitsLeft >>> 5] |= 128 << 24 - nBitsLeft % 32;
              var nBitsTotalH = Math2.floor(nBitsTotal / 4294967296);
              var nBitsTotalL = nBitsTotal;
              dataWords[(nBitsLeft + 64 >>> 9 << 4) + 15] = (nBitsTotalH << 8 | nBitsTotalH >>> 24) & 16711935 | (nBitsTotalH << 24 | nBitsTotalH >>> 8) & 4278255360;
              dataWords[(nBitsLeft + 64 >>> 9 << 4) + 14] = (nBitsTotalL << 8 | nBitsTotalL >>> 24) & 16711935 | (nBitsTotalL << 24 | nBitsTotalL >>> 8) & 4278255360;
              data.sigBytes = (dataWords.length + 1) * 4;
              this._process();
              var hash = this._hash;
              var H = hash.words;
              for (var i = 0; i < 4; i++) {
                var H_i = H[i];
                H[i] = (H_i << 8 | H_i >>> 24) & 16711935 | (H_i << 24 | H_i >>> 8) & 4278255360;
              }
              return hash;
            },
            clone: function() {
              var clone = Hasher.clone.call(this);
              clone._hash = this._hash.clone();
              return clone;
            }
          });
          function FF(a, b, c, d, x, s, t) {
            var n = a + (b & c | ~b & d) + x + t;
            return (n << s | n >>> 32 - s) + b;
          }
          function GG(a, b, c, d, x, s, t) {
            var n = a + (b & d | c & ~d) + x + t;
            return (n << s | n >>> 32 - s) + b;
          }
          function HH(a, b, c, d, x, s, t) {
            var n = a + (b ^ c ^ d) + x + t;
            return (n << s | n >>> 32 - s) + b;
          }
          function II(a, b, c, d, x, s, t) {
            var n = a + (c ^ (b | ~d)) + x + t;
            return (n << s | n >>> 32 - s) + b;
          }
          C.MD5 = Hasher._createHelper(MD5);
          C.HmacMD5 = Hasher._createHmacHelper(MD5);
        })(Math);
        return CryptoJS.MD5;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha1.js
  var require_sha1 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha1.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var WordArray = C_lib.WordArray;
          var Hasher = C_lib.Hasher;
          var C_algo = C.algo;
          var W = [];
          var SHA1 = C_algo.SHA1 = Hasher.extend({
            _doReset: function() {
              this._hash = new WordArray.init([
                1732584193,
                4023233417,
                2562383102,
                271733878,
                3285377520
              ]);
            },
            _doProcessBlock: function(M, offset) {
              var H = this._hash.words;
              var a = H[0];
              var b = H[1];
              var c = H[2];
              var d = H[3];
              var e = H[4];
              for (var i = 0; i < 80; i++) {
                if (i < 16) {
                  W[i] = M[offset + i] | 0;
                } else {
                  var n = W[i - 3] ^ W[i - 8] ^ W[i - 14] ^ W[i - 16];
                  W[i] = n << 1 | n >>> 31;
                }
                var t = (a << 5 | a >>> 27) + e + W[i];
                if (i < 20) {
                  t += (b & c | ~b & d) + 1518500249;
                } else if (i < 40) {
                  t += (b ^ c ^ d) + 1859775393;
                } else if (i < 60) {
                  t += (b & c | b & d | c & d) - 1894007588;
                } else {
                  t += (b ^ c ^ d) - 899497514;
                }
                e = d;
                d = c;
                c = b << 30 | b >>> 2;
                b = a;
                a = t;
              }
              H[0] = H[0] + a | 0;
              H[1] = H[1] + b | 0;
              H[2] = H[2] + c | 0;
              H[3] = H[3] + d | 0;
              H[4] = H[4] + e | 0;
            },
            _doFinalize: function() {
              var data = this._data;
              var dataWords = data.words;
              var nBitsTotal = this._nDataBytes * 8;
              var nBitsLeft = data.sigBytes * 8;
              dataWords[nBitsLeft >>> 5] |= 128 << 24 - nBitsLeft % 32;
              dataWords[(nBitsLeft + 64 >>> 9 << 4) + 14] = Math.floor(nBitsTotal / 4294967296);
              dataWords[(nBitsLeft + 64 >>> 9 << 4) + 15] = nBitsTotal;
              data.sigBytes = dataWords.length * 4;
              this._process();
              return this._hash;
            },
            clone: function() {
              var clone = Hasher.clone.call(this);
              clone._hash = this._hash.clone();
              return clone;
            }
          });
          C.SHA1 = Hasher._createHelper(SHA1);
          C.HmacSHA1 = Hasher._createHmacHelper(SHA1);
        })();
        return CryptoJS.SHA1;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha256.js
  var require_sha256 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha256.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function(Math2) {
          var C = CryptoJS;
          var C_lib = C.lib;
          var WordArray = C_lib.WordArray;
          var Hasher = C_lib.Hasher;
          var C_algo = C.algo;
          var H = [];
          var K = [];
          (function() {
            function isPrime(n2) {
              var sqrtN = Math2.sqrt(n2);
              for (var factor = 2; factor <= sqrtN; factor++) {
                if (!(n2 % factor)) {
                  return false;
                }
              }
              return true;
            }
            function getFractionalBits(n2) {
              return (n2 - (n2 | 0)) * 4294967296 | 0;
            }
            var n = 2;
            var nPrime = 0;
            while (nPrime < 64) {
              if (isPrime(n)) {
                if (nPrime < 8) {
                  H[nPrime] = getFractionalBits(Math2.pow(n, 1 / 2));
                }
                K[nPrime] = getFractionalBits(Math2.pow(n, 1 / 3));
                nPrime++;
              }
              n++;
            }
          })();
          var W = [];
          var SHA256 = C_algo.SHA256 = Hasher.extend({
            _doReset: function() {
              this._hash = new WordArray.init(H.slice(0));
            },
            _doProcessBlock: function(M, offset) {
              var H2 = this._hash.words;
              var a = H2[0];
              var b = H2[1];
              var c = H2[2];
              var d = H2[3];
              var e = H2[4];
              var f = H2[5];
              var g = H2[6];
              var h = H2[7];
              for (var i = 0; i < 64; i++) {
                if (i < 16) {
                  W[i] = M[offset + i] | 0;
                } else {
                  var gamma0x = W[i - 15];
                  var gamma0 = (gamma0x << 25 | gamma0x >>> 7) ^ (gamma0x << 14 | gamma0x >>> 18) ^ gamma0x >>> 3;
                  var gamma1x = W[i - 2];
                  var gamma1 = (gamma1x << 15 | gamma1x >>> 17) ^ (gamma1x << 13 | gamma1x >>> 19) ^ gamma1x >>> 10;
                  W[i] = gamma0 + W[i - 7] + gamma1 + W[i - 16];
                }
                var ch = e & f ^ ~e & g;
                var maj = a & b ^ a & c ^ b & c;
                var sigma0 = (a << 30 | a >>> 2) ^ (a << 19 | a >>> 13) ^ (a << 10 | a >>> 22);
                var sigma1 = (e << 26 | e >>> 6) ^ (e << 21 | e >>> 11) ^ (e << 7 | e >>> 25);
                var t1 = h + sigma1 + ch + K[i] + W[i];
                var t2 = sigma0 + maj;
                h = g;
                g = f;
                f = e;
                e = d + t1 | 0;
                d = c;
                c = b;
                b = a;
                a = t1 + t2 | 0;
              }
              H2[0] = H2[0] + a | 0;
              H2[1] = H2[1] + b | 0;
              H2[2] = H2[2] + c | 0;
              H2[3] = H2[3] + d | 0;
              H2[4] = H2[4] + e | 0;
              H2[5] = H2[5] + f | 0;
              H2[6] = H2[6] + g | 0;
              H2[7] = H2[7] + h | 0;
            },
            _doFinalize: function() {
              var data = this._data;
              var dataWords = data.words;
              var nBitsTotal = this._nDataBytes * 8;
              var nBitsLeft = data.sigBytes * 8;
              dataWords[nBitsLeft >>> 5] |= 128 << 24 - nBitsLeft % 32;
              dataWords[(nBitsLeft + 64 >>> 9 << 4) + 14] = Math2.floor(nBitsTotal / 4294967296);
              dataWords[(nBitsLeft + 64 >>> 9 << 4) + 15] = nBitsTotal;
              data.sigBytes = dataWords.length * 4;
              this._process();
              return this._hash;
            },
            clone: function() {
              var clone = Hasher.clone.call(this);
              clone._hash = this._hash.clone();
              return clone;
            }
          });
          C.SHA256 = Hasher._createHelper(SHA256);
          C.HmacSHA256 = Hasher._createHmacHelper(SHA256);
        })(Math);
        return CryptoJS.SHA256;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha224.js
  var require_sha224 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha224.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_sha256());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./sha256"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var WordArray = C_lib.WordArray;
          var C_algo = C.algo;
          var SHA256 = C_algo.SHA256;
          var SHA224 = C_algo.SHA224 = SHA256.extend({
            _doReset: function() {
              this._hash = new WordArray.init([
                3238371032,
                914150663,
                812702999,
                4144912697,
                4290775857,
                1750603025,
                1694076839,
                3204075428
              ]);
            },
            _doFinalize: function() {
              var hash = SHA256._doFinalize.call(this);
              hash.sigBytes -= 4;
              return hash;
            }
          });
          C.SHA224 = SHA256._createHelper(SHA224);
          C.HmacSHA224 = SHA256._createHmacHelper(SHA224);
        })();
        return CryptoJS.SHA224;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha512.js
  var require_sha512 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha512.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_x64_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./x64-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var Hasher = C_lib.Hasher;
          var C_x64 = C.x64;
          var X64Word = C_x64.Word;
          var X64WordArray = C_x64.WordArray;
          var C_algo = C.algo;
          function X64Word_create() {
            return X64Word.create.apply(X64Word, arguments);
          }
          var K = [
            X64Word_create(1116352408, 3609767458),
            X64Word_create(1899447441, 602891725),
            X64Word_create(3049323471, 3964484399),
            X64Word_create(3921009573, 2173295548),
            X64Word_create(961987163, 4081628472),
            X64Word_create(1508970993, 3053834265),
            X64Word_create(2453635748, 2937671579),
            X64Word_create(2870763221, 3664609560),
            X64Word_create(3624381080, 2734883394),
            X64Word_create(310598401, 1164996542),
            X64Word_create(607225278, 1323610764),
            X64Word_create(1426881987, 3590304994),
            X64Word_create(1925078388, 4068182383),
            X64Word_create(2162078206, 991336113),
            X64Word_create(2614888103, 633803317),
            X64Word_create(3248222580, 3479774868),
            X64Word_create(3835390401, 2666613458),
            X64Word_create(4022224774, 944711139),
            X64Word_create(264347078, 2341262773),
            X64Word_create(604807628, 2007800933),
            X64Word_create(770255983, 1495990901),
            X64Word_create(1249150122, 1856431235),
            X64Word_create(1555081692, 3175218132),
            X64Word_create(1996064986, 2198950837),
            X64Word_create(2554220882, 3999719339),
            X64Word_create(2821834349, 766784016),
            X64Word_create(2952996808, 2566594879),
            X64Word_create(3210313671, 3203337956),
            X64Word_create(3336571891, 1034457026),
            X64Word_create(3584528711, 2466948901),
            X64Word_create(113926993, 3758326383),
            X64Word_create(338241895, 168717936),
            X64Word_create(666307205, 1188179964),
            X64Word_create(773529912, 1546045734),
            X64Word_create(1294757372, 1522805485),
            X64Word_create(1396182291, 2643833823),
            X64Word_create(1695183700, 2343527390),
            X64Word_create(1986661051, 1014477480),
            X64Word_create(2177026350, 1206759142),
            X64Word_create(2456956037, 344077627),
            X64Word_create(2730485921, 1290863460),
            X64Word_create(2820302411, 3158454273),
            X64Word_create(3259730800, 3505952657),
            X64Word_create(3345764771, 106217008),
            X64Word_create(3516065817, 3606008344),
            X64Word_create(3600352804, 1432725776),
            X64Word_create(4094571909, 1467031594),
            X64Word_create(275423344, 851169720),
            X64Word_create(430227734, 3100823752),
            X64Word_create(506948616, 1363258195),
            X64Word_create(659060556, 3750685593),
            X64Word_create(883997877, 3785050280),
            X64Word_create(958139571, 3318307427),
            X64Word_create(1322822218, 3812723403),
            X64Word_create(1537002063, 2003034995),
            X64Word_create(1747873779, 3602036899),
            X64Word_create(1955562222, 1575990012),
            X64Word_create(2024104815, 1125592928),
            X64Word_create(2227730452, 2716904306),
            X64Word_create(2361852424, 442776044),
            X64Word_create(2428436474, 593698344),
            X64Word_create(2756734187, 3733110249),
            X64Word_create(3204031479, 2999351573),
            X64Word_create(3329325298, 3815920427),
            X64Word_create(3391569614, 3928383900),
            X64Word_create(3515267271, 566280711),
            X64Word_create(3940187606, 3454069534),
            X64Word_create(4118630271, 4000239992),
            X64Word_create(116418474, 1914138554),
            X64Word_create(174292421, 2731055270),
            X64Word_create(289380356, 3203993006),
            X64Word_create(460393269, 320620315),
            X64Word_create(685471733, 587496836),
            X64Word_create(852142971, 1086792851),
            X64Word_create(1017036298, 365543100),
            X64Word_create(1126000580, 2618297676),
            X64Word_create(1288033470, 3409855158),
            X64Word_create(1501505948, 4234509866),
            X64Word_create(1607167915, 987167468),
            X64Word_create(1816402316, 1246189591)
          ];
          var W = [];
          (function() {
            for (var i = 0; i < 80; i++) {
              W[i] = X64Word_create();
            }
          })();
          var SHA512 = C_algo.SHA512 = Hasher.extend({
            _doReset: function() {
              this._hash = new X64WordArray.init([
                new X64Word.init(1779033703, 4089235720),
                new X64Word.init(3144134277, 2227873595),
                new X64Word.init(1013904242, 4271175723),
                new X64Word.init(2773480762, 1595750129),
                new X64Word.init(1359893119, 2917565137),
                new X64Word.init(2600822924, 725511199),
                new X64Word.init(528734635, 4215389547),
                new X64Word.init(1541459225, 327033209)
              ]);
            },
            _doProcessBlock: function(M, offset) {
              var H = this._hash.words;
              var H0 = H[0];
              var H1 = H[1];
              var H2 = H[2];
              var H3 = H[3];
              var H4 = H[4];
              var H5 = H[5];
              var H6 = H[6];
              var H7 = H[7];
              var H0h = H0.high;
              var H0l = H0.low;
              var H1h = H1.high;
              var H1l = H1.low;
              var H2h = H2.high;
              var H2l = H2.low;
              var H3h = H3.high;
              var H3l = H3.low;
              var H4h = H4.high;
              var H4l = H4.low;
              var H5h = H5.high;
              var H5l = H5.low;
              var H6h = H6.high;
              var H6l = H6.low;
              var H7h = H7.high;
              var H7l = H7.low;
              var ah = H0h;
              var al = H0l;
              var bh = H1h;
              var bl = H1l;
              var ch = H2h;
              var cl = H2l;
              var dh = H3h;
              var dl = H3l;
              var eh = H4h;
              var el = H4l;
              var fh = H5h;
              var fl = H5l;
              var gh = H6h;
              var gl = H6l;
              var hh = H7h;
              var hl = H7l;
              for (var i = 0; i < 80; i++) {
                var Wil;
                var Wih;
                var Wi = W[i];
                if (i < 16) {
                  Wih = Wi.high = M[offset + i * 2] | 0;
                  Wil = Wi.low = M[offset + i * 2 + 1] | 0;
                } else {
                  var gamma0x = W[i - 15];
                  var gamma0xh = gamma0x.high;
                  var gamma0xl = gamma0x.low;
                  var gamma0h = (gamma0xh >>> 1 | gamma0xl << 31) ^ (gamma0xh >>> 8 | gamma0xl << 24) ^ gamma0xh >>> 7;
                  var gamma0l = (gamma0xl >>> 1 | gamma0xh << 31) ^ (gamma0xl >>> 8 | gamma0xh << 24) ^ (gamma0xl >>> 7 | gamma0xh << 25);
                  var gamma1x = W[i - 2];
                  var gamma1xh = gamma1x.high;
                  var gamma1xl = gamma1x.low;
                  var gamma1h = (gamma1xh >>> 19 | gamma1xl << 13) ^ (gamma1xh << 3 | gamma1xl >>> 29) ^ gamma1xh >>> 6;
                  var gamma1l = (gamma1xl >>> 19 | gamma1xh << 13) ^ (gamma1xl << 3 | gamma1xh >>> 29) ^ (gamma1xl >>> 6 | gamma1xh << 26);
                  var Wi7 = W[i - 7];
                  var Wi7h = Wi7.high;
                  var Wi7l = Wi7.low;
                  var Wi16 = W[i - 16];
                  var Wi16h = Wi16.high;
                  var Wi16l = Wi16.low;
                  Wil = gamma0l + Wi7l;
                  Wih = gamma0h + Wi7h + (Wil >>> 0 < gamma0l >>> 0 ? 1 : 0);
                  Wil = Wil + gamma1l;
                  Wih = Wih + gamma1h + (Wil >>> 0 < gamma1l >>> 0 ? 1 : 0);
                  Wil = Wil + Wi16l;
                  Wih = Wih + Wi16h + (Wil >>> 0 < Wi16l >>> 0 ? 1 : 0);
                  Wi.high = Wih;
                  Wi.low = Wil;
                }
                var chh = eh & fh ^ ~eh & gh;
                var chl = el & fl ^ ~el & gl;
                var majh = ah & bh ^ ah & ch ^ bh & ch;
                var majl = al & bl ^ al & cl ^ bl & cl;
                var sigma0h = (ah >>> 28 | al << 4) ^ (ah << 30 | al >>> 2) ^ (ah << 25 | al >>> 7);
                var sigma0l = (al >>> 28 | ah << 4) ^ (al << 30 | ah >>> 2) ^ (al << 25 | ah >>> 7);
                var sigma1h = (eh >>> 14 | el << 18) ^ (eh >>> 18 | el << 14) ^ (eh << 23 | el >>> 9);
                var sigma1l = (el >>> 14 | eh << 18) ^ (el >>> 18 | eh << 14) ^ (el << 23 | eh >>> 9);
                var Ki = K[i];
                var Kih = Ki.high;
                var Kil = Ki.low;
                var t1l = hl + sigma1l;
                var t1h = hh + sigma1h + (t1l >>> 0 < hl >>> 0 ? 1 : 0);
                var t1l = t1l + chl;
                var t1h = t1h + chh + (t1l >>> 0 < chl >>> 0 ? 1 : 0);
                var t1l = t1l + Kil;
                var t1h = t1h + Kih + (t1l >>> 0 < Kil >>> 0 ? 1 : 0);
                var t1l = t1l + Wil;
                var t1h = t1h + Wih + (t1l >>> 0 < Wil >>> 0 ? 1 : 0);
                var t2l = sigma0l + majl;
                var t2h = sigma0h + majh + (t2l >>> 0 < sigma0l >>> 0 ? 1 : 0);
                hh = gh;
                hl = gl;
                gh = fh;
                gl = fl;
                fh = eh;
                fl = el;
                el = dl + t1l | 0;
                eh = dh + t1h + (el >>> 0 < dl >>> 0 ? 1 : 0) | 0;
                dh = ch;
                dl = cl;
                ch = bh;
                cl = bl;
                bh = ah;
                bl = al;
                al = t1l + t2l | 0;
                ah = t1h + t2h + (al >>> 0 < t1l >>> 0 ? 1 : 0) | 0;
              }
              H0l = H0.low = H0l + al;
              H0.high = H0h + ah + (H0l >>> 0 < al >>> 0 ? 1 : 0);
              H1l = H1.low = H1l + bl;
              H1.high = H1h + bh + (H1l >>> 0 < bl >>> 0 ? 1 : 0);
              H2l = H2.low = H2l + cl;
              H2.high = H2h + ch + (H2l >>> 0 < cl >>> 0 ? 1 : 0);
              H3l = H3.low = H3l + dl;
              H3.high = H3h + dh + (H3l >>> 0 < dl >>> 0 ? 1 : 0);
              H4l = H4.low = H4l + el;
              H4.high = H4h + eh + (H4l >>> 0 < el >>> 0 ? 1 : 0);
              H5l = H5.low = H5l + fl;
              H5.high = H5h + fh + (H5l >>> 0 < fl >>> 0 ? 1 : 0);
              H6l = H6.low = H6l + gl;
              H6.high = H6h + gh + (H6l >>> 0 < gl >>> 0 ? 1 : 0);
              H7l = H7.low = H7l + hl;
              H7.high = H7h + hh + (H7l >>> 0 < hl >>> 0 ? 1 : 0);
            },
            _doFinalize: function() {
              var data = this._data;
              var dataWords = data.words;
              var nBitsTotal = this._nDataBytes * 8;
              var nBitsLeft = data.sigBytes * 8;
              dataWords[nBitsLeft >>> 5] |= 128 << 24 - nBitsLeft % 32;
              dataWords[(nBitsLeft + 128 >>> 10 << 5) + 30] = Math.floor(nBitsTotal / 4294967296);
              dataWords[(nBitsLeft + 128 >>> 10 << 5) + 31] = nBitsTotal;
              data.sigBytes = dataWords.length * 4;
              this._process();
              var hash = this._hash.toX32();
              return hash;
            },
            clone: function() {
              var clone = Hasher.clone.call(this);
              clone._hash = this._hash.clone();
              return clone;
            },
            blockSize: 1024 / 32
          });
          C.SHA512 = Hasher._createHelper(SHA512);
          C.HmacSHA512 = Hasher._createHmacHelper(SHA512);
        })();
        return CryptoJS.SHA512;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha384.js
  var require_sha384 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha384.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_x64_core(), require_sha512());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./x64-core", "./sha512"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_x64 = C.x64;
          var X64Word = C_x64.Word;
          var X64WordArray = C_x64.WordArray;
          var C_algo = C.algo;
          var SHA512 = C_algo.SHA512;
          var SHA384 = C_algo.SHA384 = SHA512.extend({
            _doReset: function() {
              this._hash = new X64WordArray.init([
                new X64Word.init(3418070365, 3238371032),
                new X64Word.init(1654270250, 914150663),
                new X64Word.init(2438529370, 812702999),
                new X64Word.init(355462360, 4144912697),
                new X64Word.init(1731405415, 4290775857),
                new X64Word.init(2394180231, 1750603025),
                new X64Word.init(3675008525, 1694076839),
                new X64Word.init(1203062813, 3204075428)
              ]);
            },
            _doFinalize: function() {
              var hash = SHA512._doFinalize.call(this);
              hash.sigBytes -= 16;
              return hash;
            }
          });
          C.SHA384 = SHA512._createHelper(SHA384);
          C.HmacSHA384 = SHA512._createHmacHelper(SHA384);
        })();
        return CryptoJS.SHA384;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha3.js
  var require_sha3 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/sha3.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_x64_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./x64-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function(Math2) {
          var C = CryptoJS;
          var C_lib = C.lib;
          var WordArray = C_lib.WordArray;
          var Hasher = C_lib.Hasher;
          var C_x64 = C.x64;
          var X64Word = C_x64.Word;
          var C_algo = C.algo;
          var RHO_OFFSETS = [];
          var PI_INDEXES = [];
          var ROUND_CONSTANTS = [];
          (function() {
            var x = 1, y = 0;
            for (var t = 0; t < 24; t++) {
              RHO_OFFSETS[x + 5 * y] = (t + 1) * (t + 2) / 2 % 64;
              var newX = y % 5;
              var newY = (2 * x + 3 * y) % 5;
              x = newX;
              y = newY;
            }
            for (var x = 0; x < 5; x++) {
              for (var y = 0; y < 5; y++) {
                PI_INDEXES[x + 5 * y] = y + (2 * x + 3 * y) % 5 * 5;
              }
            }
            var LFSR = 1;
            for (var i = 0; i < 24; i++) {
              var roundConstantMsw = 0;
              var roundConstantLsw = 0;
              for (var j = 0; j < 7; j++) {
                if (LFSR & 1) {
                  var bitPosition = (1 << j) - 1;
                  if (bitPosition < 32) {
                    roundConstantLsw ^= 1 << bitPosition;
                  } else {
                    roundConstantMsw ^= 1 << bitPosition - 32;
                  }
                }
                if (LFSR & 128) {
                  LFSR = LFSR << 1 ^ 113;
                } else {
                  LFSR <<= 1;
                }
              }
              ROUND_CONSTANTS[i] = X64Word.create(roundConstantMsw, roundConstantLsw);
            }
          })();
          var T = [];
          (function() {
            for (var i = 0; i < 25; i++) {
              T[i] = X64Word.create();
            }
          })();
          var SHA3 = C_algo.SHA3 = Hasher.extend({
            /**
             * Configuration options.
             *
             * @property {number} outputLength
             *   The desired number of bits in the output hash.
             *   Only values permitted are: 224, 256, 384, 512.
             *   Default: 512
             */
            cfg: Hasher.cfg.extend({
              outputLength: 512
            }),
            _doReset: function() {
              var state = this._state = [];
              for (var i = 0; i < 25; i++) {
                state[i] = new X64Word.init();
              }
              this.blockSize = (1600 - 2 * this.cfg.outputLength) / 32;
            },
            _doProcessBlock: function(M, offset) {
              var state = this._state;
              var nBlockSizeLanes = this.blockSize / 2;
              for (var i = 0; i < nBlockSizeLanes; i++) {
                var M2i = M[offset + 2 * i];
                var M2i1 = M[offset + 2 * i + 1];
                M2i = (M2i << 8 | M2i >>> 24) & 16711935 | (M2i << 24 | M2i >>> 8) & 4278255360;
                M2i1 = (M2i1 << 8 | M2i1 >>> 24) & 16711935 | (M2i1 << 24 | M2i1 >>> 8) & 4278255360;
                var lane = state[i];
                lane.high ^= M2i1;
                lane.low ^= M2i;
              }
              for (var round = 0; round < 24; round++) {
                for (var x = 0; x < 5; x++) {
                  var tMsw = 0, tLsw = 0;
                  for (var y = 0; y < 5; y++) {
                    var lane = state[x + 5 * y];
                    tMsw ^= lane.high;
                    tLsw ^= lane.low;
                  }
                  var Tx = T[x];
                  Tx.high = tMsw;
                  Tx.low = tLsw;
                }
                for (var x = 0; x < 5; x++) {
                  var Tx4 = T[(x + 4) % 5];
                  var Tx1 = T[(x + 1) % 5];
                  var Tx1Msw = Tx1.high;
                  var Tx1Lsw = Tx1.low;
                  var tMsw = Tx4.high ^ (Tx1Msw << 1 | Tx1Lsw >>> 31);
                  var tLsw = Tx4.low ^ (Tx1Lsw << 1 | Tx1Msw >>> 31);
                  for (var y = 0; y < 5; y++) {
                    var lane = state[x + 5 * y];
                    lane.high ^= tMsw;
                    lane.low ^= tLsw;
                  }
                }
                for (var laneIndex = 1; laneIndex < 25; laneIndex++) {
                  var tMsw;
                  var tLsw;
                  var lane = state[laneIndex];
                  var laneMsw = lane.high;
                  var laneLsw = lane.low;
                  var rhoOffset = RHO_OFFSETS[laneIndex];
                  if (rhoOffset < 32) {
                    tMsw = laneMsw << rhoOffset | laneLsw >>> 32 - rhoOffset;
                    tLsw = laneLsw << rhoOffset | laneMsw >>> 32 - rhoOffset;
                  } else {
                    tMsw = laneLsw << rhoOffset - 32 | laneMsw >>> 64 - rhoOffset;
                    tLsw = laneMsw << rhoOffset - 32 | laneLsw >>> 64 - rhoOffset;
                  }
                  var TPiLane = T[PI_INDEXES[laneIndex]];
                  TPiLane.high = tMsw;
                  TPiLane.low = tLsw;
                }
                var T0 = T[0];
                var state0 = state[0];
                T0.high = state0.high;
                T0.low = state0.low;
                for (var x = 0; x < 5; x++) {
                  for (var y = 0; y < 5; y++) {
                    var laneIndex = x + 5 * y;
                    var lane = state[laneIndex];
                    var TLane = T[laneIndex];
                    var Tx1Lane = T[(x + 1) % 5 + 5 * y];
                    var Tx2Lane = T[(x + 2) % 5 + 5 * y];
                    lane.high = TLane.high ^ ~Tx1Lane.high & Tx2Lane.high;
                    lane.low = TLane.low ^ ~Tx1Lane.low & Tx2Lane.low;
                  }
                }
                var lane = state[0];
                var roundConstant = ROUND_CONSTANTS[round];
                lane.high ^= roundConstant.high;
                lane.low ^= roundConstant.low;
              }
            },
            _doFinalize: function() {
              var data = this._data;
              var dataWords = data.words;
              var nBitsTotal = this._nDataBytes * 8;
              var nBitsLeft = data.sigBytes * 8;
              var blockSizeBits = this.blockSize * 32;
              dataWords[nBitsLeft >>> 5] |= 1 << 24 - nBitsLeft % 32;
              dataWords[(Math2.ceil((nBitsLeft + 1) / blockSizeBits) * blockSizeBits >>> 5) - 1] |= 128;
              data.sigBytes = dataWords.length * 4;
              this._process();
              var state = this._state;
              var outputLengthBytes = this.cfg.outputLength / 8;
              var outputLengthLanes = outputLengthBytes / 8;
              var hashWords = [];
              for (var i = 0; i < outputLengthLanes; i++) {
                var lane = state[i];
                var laneMsw = lane.high;
                var laneLsw = lane.low;
                laneMsw = (laneMsw << 8 | laneMsw >>> 24) & 16711935 | (laneMsw << 24 | laneMsw >>> 8) & 4278255360;
                laneLsw = (laneLsw << 8 | laneLsw >>> 24) & 16711935 | (laneLsw << 24 | laneLsw >>> 8) & 4278255360;
                hashWords.push(laneLsw);
                hashWords.push(laneMsw);
              }
              return new WordArray.init(hashWords, outputLengthBytes);
            },
            clone: function() {
              var clone = Hasher.clone.call(this);
              var state = clone._state = this._state.slice(0);
              for (var i = 0; i < 25; i++) {
                state[i] = state[i].clone();
              }
              return clone;
            }
          });
          C.SHA3 = Hasher._createHelper(SHA3);
          C.HmacSHA3 = Hasher._createHmacHelper(SHA3);
        })(Math);
        return CryptoJS.SHA3;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/ripemd160.js
  var require_ripemd160 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/ripemd160.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        /** @preserve
        	(c) 2012 by Cédric Mesnil. All rights reserved.
        
        	Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:
        
        	    - Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
        	    - Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
        
        	THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
        	*/
        (function(Math2) {
          var C = CryptoJS;
          var C_lib = C.lib;
          var WordArray = C_lib.WordArray;
          var Hasher = C_lib.Hasher;
          var C_algo = C.algo;
          var _zl = WordArray.create([
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            7,
            4,
            13,
            1,
            10,
            6,
            15,
            3,
            12,
            0,
            9,
            5,
            2,
            14,
            11,
            8,
            3,
            10,
            14,
            4,
            9,
            15,
            8,
            1,
            2,
            7,
            0,
            6,
            13,
            11,
            5,
            12,
            1,
            9,
            11,
            10,
            0,
            8,
            12,
            4,
            13,
            3,
            7,
            15,
            14,
            5,
            6,
            2,
            4,
            0,
            5,
            9,
            7,
            12,
            2,
            10,
            14,
            1,
            3,
            8,
            11,
            6,
            15,
            13
          ]);
          var _zr = WordArray.create([
            5,
            14,
            7,
            0,
            9,
            2,
            11,
            4,
            13,
            6,
            15,
            8,
            1,
            10,
            3,
            12,
            6,
            11,
            3,
            7,
            0,
            13,
            5,
            10,
            14,
            15,
            8,
            12,
            4,
            9,
            1,
            2,
            15,
            5,
            1,
            3,
            7,
            14,
            6,
            9,
            11,
            8,
            12,
            2,
            10,
            0,
            4,
            13,
            8,
            6,
            4,
            1,
            3,
            11,
            15,
            0,
            5,
            12,
            2,
            13,
            9,
            7,
            10,
            14,
            12,
            15,
            10,
            4,
            1,
            5,
            8,
            7,
            6,
            2,
            13,
            14,
            0,
            3,
            9,
            11
          ]);
          var _sl = WordArray.create([
            11,
            14,
            15,
            12,
            5,
            8,
            7,
            9,
            11,
            13,
            14,
            15,
            6,
            7,
            9,
            8,
            7,
            6,
            8,
            13,
            11,
            9,
            7,
            15,
            7,
            12,
            15,
            9,
            11,
            7,
            13,
            12,
            11,
            13,
            6,
            7,
            14,
            9,
            13,
            15,
            14,
            8,
            13,
            6,
            5,
            12,
            7,
            5,
            11,
            12,
            14,
            15,
            14,
            15,
            9,
            8,
            9,
            14,
            5,
            6,
            8,
            6,
            5,
            12,
            9,
            15,
            5,
            11,
            6,
            8,
            13,
            12,
            5,
            12,
            13,
            14,
            11,
            8,
            5,
            6
          ]);
          var _sr = WordArray.create([
            8,
            9,
            9,
            11,
            13,
            15,
            15,
            5,
            7,
            7,
            8,
            11,
            14,
            14,
            12,
            6,
            9,
            13,
            15,
            7,
            12,
            8,
            9,
            11,
            7,
            7,
            12,
            7,
            6,
            15,
            13,
            11,
            9,
            7,
            15,
            11,
            8,
            6,
            6,
            14,
            12,
            13,
            5,
            14,
            13,
            13,
            7,
            5,
            15,
            5,
            8,
            11,
            14,
            14,
            6,
            14,
            6,
            9,
            12,
            9,
            12,
            5,
            15,
            8,
            8,
            5,
            12,
            9,
            12,
            5,
            14,
            6,
            8,
            13,
            6,
            5,
            15,
            13,
            11,
            11
          ]);
          var _hl = WordArray.create([0, 1518500249, 1859775393, 2400959708, 2840853838]);
          var _hr = WordArray.create([1352829926, 1548603684, 1836072691, 2053994217, 0]);
          var RIPEMD160 = C_algo.RIPEMD160 = Hasher.extend({
            _doReset: function() {
              this._hash = WordArray.create([1732584193, 4023233417, 2562383102, 271733878, 3285377520]);
            },
            _doProcessBlock: function(M, offset) {
              for (var i = 0; i < 16; i++) {
                var offset_i = offset + i;
                var M_offset_i = M[offset_i];
                M[offset_i] = (M_offset_i << 8 | M_offset_i >>> 24) & 16711935 | (M_offset_i << 24 | M_offset_i >>> 8) & 4278255360;
              }
              var H = this._hash.words;
              var hl = _hl.words;
              var hr = _hr.words;
              var zl = _zl.words;
              var zr = _zr.words;
              var sl = _sl.words;
              var sr = _sr.words;
              var al, bl, cl, dl, el;
              var ar, br, cr, dr, er;
              ar = al = H[0];
              br = bl = H[1];
              cr = cl = H[2];
              dr = dl = H[3];
              er = el = H[4];
              var t;
              for (var i = 0; i < 80; i += 1) {
                t = al + M[offset + zl[i]] | 0;
                if (i < 16) {
                  t += f1(bl, cl, dl) + hl[0];
                } else if (i < 32) {
                  t += f2(bl, cl, dl) + hl[1];
                } else if (i < 48) {
                  t += f3(bl, cl, dl) + hl[2];
                } else if (i < 64) {
                  t += f4(bl, cl, dl) + hl[3];
                } else {
                  t += f5(bl, cl, dl) + hl[4];
                }
                t = t | 0;
                t = rotl(t, sl[i]);
                t = t + el | 0;
                al = el;
                el = dl;
                dl = rotl(cl, 10);
                cl = bl;
                bl = t;
                t = ar + M[offset + zr[i]] | 0;
                if (i < 16) {
                  t += f5(br, cr, dr) + hr[0];
                } else if (i < 32) {
                  t += f4(br, cr, dr) + hr[1];
                } else if (i < 48) {
                  t += f3(br, cr, dr) + hr[2];
                } else if (i < 64) {
                  t += f2(br, cr, dr) + hr[3];
                } else {
                  t += f1(br, cr, dr) + hr[4];
                }
                t = t | 0;
                t = rotl(t, sr[i]);
                t = t + er | 0;
                ar = er;
                er = dr;
                dr = rotl(cr, 10);
                cr = br;
                br = t;
              }
              t = H[1] + cl + dr | 0;
              H[1] = H[2] + dl + er | 0;
              H[2] = H[3] + el + ar | 0;
              H[3] = H[4] + al + br | 0;
              H[4] = H[0] + bl + cr | 0;
              H[0] = t;
            },
            _doFinalize: function() {
              var data = this._data;
              var dataWords = data.words;
              var nBitsTotal = this._nDataBytes * 8;
              var nBitsLeft = data.sigBytes * 8;
              dataWords[nBitsLeft >>> 5] |= 128 << 24 - nBitsLeft % 32;
              dataWords[(nBitsLeft + 64 >>> 9 << 4) + 14] = (nBitsTotal << 8 | nBitsTotal >>> 24) & 16711935 | (nBitsTotal << 24 | nBitsTotal >>> 8) & 4278255360;
              data.sigBytes = (dataWords.length + 1) * 4;
              this._process();
              var hash = this._hash;
              var H = hash.words;
              for (var i = 0; i < 5; i++) {
                var H_i = H[i];
                H[i] = (H_i << 8 | H_i >>> 24) & 16711935 | (H_i << 24 | H_i >>> 8) & 4278255360;
              }
              return hash;
            },
            clone: function() {
              var clone = Hasher.clone.call(this);
              clone._hash = this._hash.clone();
              return clone;
            }
          });
          function f1(x, y, z) {
            return x ^ y ^ z;
          }
          function f2(x, y, z) {
            return x & y | ~x & z;
          }
          function f3(x, y, z) {
            return (x | ~y) ^ z;
          }
          function f4(x, y, z) {
            return x & z | y & ~z;
          }
          function f5(x, y, z) {
            return x ^ (y | ~z);
          }
          function rotl(x, n) {
            return x << n | x >>> 32 - n;
          }
          C.RIPEMD160 = Hasher._createHelper(RIPEMD160);
          C.HmacRIPEMD160 = Hasher._createHmacHelper(RIPEMD160);
        })(Math);
        return CryptoJS.RIPEMD160;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/hmac.js
  var require_hmac = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/hmac.js"(exports, module) {
      (function(root, factory) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var Base = C_lib.Base;
          var C_enc = C.enc;
          var Utf8 = C_enc.Utf8;
          var C_algo = C.algo;
          var HMAC = C_algo.HMAC = Base.extend({
            /**
             * Initializes a newly created HMAC.
             *
             * @param {Hasher} hasher The hash algorithm to use.
             * @param {WordArray|string} key The secret key.
             *
             * @example
             *
             *     var hmacHasher = CryptoJS.algo.HMAC.create(CryptoJS.algo.SHA256, key);
             */
            init: function(hasher, key) {
              hasher = this._hasher = new hasher.init();
              if (typeof key == "string") {
                key = Utf8.parse(key);
              }
              var hasherBlockSize = hasher.blockSize;
              var hasherBlockSizeBytes = hasherBlockSize * 4;
              if (key.sigBytes > hasherBlockSizeBytes) {
                key = hasher.finalize(key);
              }
              key.clamp();
              var oKey = this._oKey = key.clone();
              var iKey = this._iKey = key.clone();
              var oKeyWords = oKey.words;
              var iKeyWords = iKey.words;
              for (var i = 0; i < hasherBlockSize; i++) {
                oKeyWords[i] ^= 1549556828;
                iKeyWords[i] ^= 909522486;
              }
              oKey.sigBytes = iKey.sigBytes = hasherBlockSizeBytes;
              this.reset();
            },
            /**
             * Resets this HMAC to its initial state.
             *
             * @example
             *
             *     hmacHasher.reset();
             */
            reset: function() {
              var hasher = this._hasher;
              hasher.reset();
              hasher.update(this._iKey);
            },
            /**
             * Updates this HMAC with a message.
             *
             * @param {WordArray|string} messageUpdate The message to append.
             *
             * @return {HMAC} This HMAC instance.
             *
             * @example
             *
             *     hmacHasher.update('message');
             *     hmacHasher.update(wordArray);
             */
            update: function(messageUpdate) {
              this._hasher.update(messageUpdate);
              return this;
            },
            /**
             * Finalizes the HMAC computation.
             * Note that the finalize operation is effectively a destructive, read-once operation.
             *
             * @param {WordArray|string} messageUpdate (Optional) A final message update.
             *
             * @return {WordArray} The HMAC.
             *
             * @example
             *
             *     var hmac = hmacHasher.finalize();
             *     var hmac = hmacHasher.finalize('message');
             *     var hmac = hmacHasher.finalize(wordArray);
             */
            finalize: function(messageUpdate) {
              var hasher = this._hasher;
              var innerHash = hasher.finalize(messageUpdate);
              hasher.reset();
              var hmac = hasher.finalize(this._oKey.clone().concat(innerHash));
              return hmac;
            }
          });
        })();
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pbkdf2.js
  var require_pbkdf2 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pbkdf2.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_sha256(), require_hmac());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./sha256", "./hmac"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var Base = C_lib.Base;
          var WordArray = C_lib.WordArray;
          var C_algo = C.algo;
          var SHA256 = C_algo.SHA256;
          var HMAC = C_algo.HMAC;
          var PBKDF2 = C_algo.PBKDF2 = Base.extend({
            /**
             * Configuration options.
             *
             * @property {number} keySize The key size in words to generate. Default: 4 (128 bits)
             * @property {Hasher} hasher The hasher to use. Default: SHA256
             * @property {number} iterations The number of iterations to perform. Default: 250000
             */
            cfg: Base.extend({
              keySize: 128 / 32,
              hasher: SHA256,
              iterations: 25e4
            }),
            /**
             * Initializes a newly created key derivation function.
             *
             * @param {Object} cfg (Optional) The configuration options to use for the derivation.
             *
             * @example
             *
             *     var kdf = CryptoJS.algo.PBKDF2.create();
             *     var kdf = CryptoJS.algo.PBKDF2.create({ keySize: 8 });
             *     var kdf = CryptoJS.algo.PBKDF2.create({ keySize: 8, iterations: 1000 });
             */
            init: function(cfg) {
              this.cfg = this.cfg.extend(cfg);
            },
            /**
             * Computes the Password-Based Key Derivation Function 2.
             *
             * @param {WordArray|string} password The password.
             * @param {WordArray|string} salt A salt.
             *
             * @return {WordArray} The derived key.
             *
             * @example
             *
             *     var key = kdf.compute(password, salt);
             */
            compute: function(password, salt) {
              var cfg = this.cfg;
              var hmac = HMAC.create(cfg.hasher, password);
              var derivedKey = WordArray.create();
              var blockIndex = WordArray.create([1]);
              var derivedKeyWords = derivedKey.words;
              var blockIndexWords = blockIndex.words;
              var keySize = cfg.keySize;
              var iterations = cfg.iterations;
              while (derivedKeyWords.length < keySize) {
                var block = hmac.update(salt).finalize(blockIndex);
                hmac.reset();
                var blockWords = block.words;
                var blockWordsLength = blockWords.length;
                var intermediate = block;
                for (var i = 1; i < iterations; i++) {
                  intermediate = hmac.finalize(intermediate);
                  hmac.reset();
                  var intermediateWords = intermediate.words;
                  for (var j = 0; j < blockWordsLength; j++) {
                    blockWords[j] ^= intermediateWords[j];
                  }
                }
                derivedKey.concat(block);
                blockIndexWords[0]++;
              }
              derivedKey.sigBytes = keySize * 4;
              return derivedKey;
            }
          });
          C.PBKDF2 = function(password, salt, cfg) {
            return PBKDF2.create(cfg).compute(password, salt);
          };
        })();
        return CryptoJS.PBKDF2;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/evpkdf.js
  var require_evpkdf = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/evpkdf.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_sha1(), require_hmac());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./sha1", "./hmac"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var Base = C_lib.Base;
          var WordArray = C_lib.WordArray;
          var C_algo = C.algo;
          var MD5 = C_algo.MD5;
          var EvpKDF = C_algo.EvpKDF = Base.extend({
            /**
             * Configuration options.
             *
             * @property {number} keySize The key size in words to generate. Default: 4 (128 bits)
             * @property {Hasher} hasher The hash algorithm to use. Default: MD5
             * @property {number} iterations The number of iterations to perform. Default: 1
             */
            cfg: Base.extend({
              keySize: 128 / 32,
              hasher: MD5,
              iterations: 1
            }),
            /**
             * Initializes a newly created key derivation function.
             *
             * @param {Object} cfg (Optional) The configuration options to use for the derivation.
             *
             * @example
             *
             *     var kdf = CryptoJS.algo.EvpKDF.create();
             *     var kdf = CryptoJS.algo.EvpKDF.create({ keySize: 8 });
             *     var kdf = CryptoJS.algo.EvpKDF.create({ keySize: 8, iterations: 1000 });
             */
            init: function(cfg) {
              this.cfg = this.cfg.extend(cfg);
            },
            /**
             * Derives a key from a password.
             *
             * @param {WordArray|string} password The password.
             * @param {WordArray|string} salt A salt.
             *
             * @return {WordArray} The derived key.
             *
             * @example
             *
             *     var key = kdf.compute(password, salt);
             */
            compute: function(password, salt) {
              var block;
              var cfg = this.cfg;
              var hasher = cfg.hasher.create();
              var derivedKey = WordArray.create();
              var derivedKeyWords = derivedKey.words;
              var keySize = cfg.keySize;
              var iterations = cfg.iterations;
              while (derivedKeyWords.length < keySize) {
                if (block) {
                  hasher.update(block);
                }
                block = hasher.update(password).finalize(salt);
                hasher.reset();
                for (var i = 1; i < iterations; i++) {
                  block = hasher.finalize(block);
                  hasher.reset();
                }
                derivedKey.concat(block);
              }
              derivedKey.sigBytes = keySize * 4;
              return derivedKey;
            }
          });
          C.EvpKDF = function(password, salt, cfg) {
            return EvpKDF.create(cfg).compute(password, salt);
          };
        })();
        return CryptoJS.EvpKDF;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/cipher-core.js
  var require_cipher_core = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/cipher-core.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_evpkdf());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./evpkdf"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        CryptoJS.lib.Cipher || (function(undefined2) {
          var C = CryptoJS;
          var C_lib = C.lib;
          var Base = C_lib.Base;
          var WordArray = C_lib.WordArray;
          var BufferedBlockAlgorithm = C_lib.BufferedBlockAlgorithm;
          var C_enc = C.enc;
          var Utf8 = C_enc.Utf8;
          var Base64 = C_enc.Base64;
          var C_algo = C.algo;
          var EvpKDF = C_algo.EvpKDF;
          var Cipher = C_lib.Cipher = BufferedBlockAlgorithm.extend({
            /**
             * Configuration options.
             *
             * @property {WordArray} iv The IV to use for this operation.
             */
            cfg: Base.extend(),
            /**
             * Creates this cipher in encryption mode.
             *
             * @param {WordArray} key The key.
             * @param {Object} cfg (Optional) The configuration options to use for this operation.
             *
             * @return {Cipher} A cipher instance.
             *
             * @static
             *
             * @example
             *
             *     var cipher = CryptoJS.algo.AES.createEncryptor(keyWordArray, { iv: ivWordArray });
             */
            createEncryptor: function(key, cfg) {
              return this.create(this._ENC_XFORM_MODE, key, cfg);
            },
            /**
             * Creates this cipher in decryption mode.
             *
             * @param {WordArray} key The key.
             * @param {Object} cfg (Optional) The configuration options to use for this operation.
             *
             * @return {Cipher} A cipher instance.
             *
             * @static
             *
             * @example
             *
             *     var cipher = CryptoJS.algo.AES.createDecryptor(keyWordArray, { iv: ivWordArray });
             */
            createDecryptor: function(key, cfg) {
              return this.create(this._DEC_XFORM_MODE, key, cfg);
            },
            /**
             * Initializes a newly created cipher.
             *
             * @param {number} xformMode Either the encryption or decryption transormation mode constant.
             * @param {WordArray} key The key.
             * @param {Object} cfg (Optional) The configuration options to use for this operation.
             *
             * @example
             *
             *     var cipher = CryptoJS.algo.AES.create(CryptoJS.algo.AES._ENC_XFORM_MODE, keyWordArray, { iv: ivWordArray });
             */
            init: function(xformMode, key, cfg) {
              this.cfg = this.cfg.extend(cfg);
              this._xformMode = xformMode;
              this._key = key;
              this.reset();
            },
            /**
             * Resets this cipher to its initial state.
             *
             * @example
             *
             *     cipher.reset();
             */
            reset: function() {
              BufferedBlockAlgorithm.reset.call(this);
              this._doReset();
            },
            /**
             * Adds data to be encrypted or decrypted.
             *
             * @param {WordArray|string} dataUpdate The data to encrypt or decrypt.
             *
             * @return {WordArray} The data after processing.
             *
             * @example
             *
             *     var encrypted = cipher.process('data');
             *     var encrypted = cipher.process(wordArray);
             */
            process: function(dataUpdate) {
              this._append(dataUpdate);
              return this._process();
            },
            /**
             * Finalizes the encryption or decryption process.
             * Note that the finalize operation is effectively a destructive, read-once operation.
             *
             * @param {WordArray|string} dataUpdate The final data to encrypt or decrypt.
             *
             * @return {WordArray} The data after final processing.
             *
             * @example
             *
             *     var encrypted = cipher.finalize();
             *     var encrypted = cipher.finalize('data');
             *     var encrypted = cipher.finalize(wordArray);
             */
            finalize: function(dataUpdate) {
              if (dataUpdate) {
                this._append(dataUpdate);
              }
              var finalProcessedData = this._doFinalize();
              return finalProcessedData;
            },
            keySize: 128 / 32,
            ivSize: 128 / 32,
            _ENC_XFORM_MODE: 1,
            _DEC_XFORM_MODE: 2,
            /**
             * Creates shortcut functions to a cipher's object interface.
             *
             * @param {Cipher} cipher The cipher to create a helper for.
             *
             * @return {Object} An object with encrypt and decrypt shortcut functions.
             *
             * @static
             *
             * @example
             *
             *     var AES = CryptoJS.lib.Cipher._createHelper(CryptoJS.algo.AES);
             */
            _createHelper: /* @__PURE__ */ (function() {
              function selectCipherStrategy(key) {
                if (typeof key == "string") {
                  return PasswordBasedCipher;
                } else {
                  return SerializableCipher;
                }
              }
              return function(cipher) {
                return {
                  encrypt: function(message, key, cfg) {
                    return selectCipherStrategy(key).encrypt(cipher, message, key, cfg);
                  },
                  decrypt: function(ciphertext, key, cfg) {
                    return selectCipherStrategy(key).decrypt(cipher, ciphertext, key, cfg);
                  }
                };
              };
            })()
          });
          var StreamCipher = C_lib.StreamCipher = Cipher.extend({
            _doFinalize: function() {
              var finalProcessedBlocks = this._process(true);
              return finalProcessedBlocks;
            },
            blockSize: 1
          });
          var C_mode = C.mode = {};
          var BlockCipherMode = C_lib.BlockCipherMode = Base.extend({
            /**
             * Creates this mode for encryption.
             *
             * @param {Cipher} cipher A block cipher instance.
             * @param {Array} iv The IV words.
             *
             * @static
             *
             * @example
             *
             *     var mode = CryptoJS.mode.CBC.createEncryptor(cipher, iv.words);
             */
            createEncryptor: function(cipher, iv) {
              return this.Encryptor.create(cipher, iv);
            },
            /**
             * Creates this mode for decryption.
             *
             * @param {Cipher} cipher A block cipher instance.
             * @param {Array} iv The IV words.
             *
             * @static
             *
             * @example
             *
             *     var mode = CryptoJS.mode.CBC.createDecryptor(cipher, iv.words);
             */
            createDecryptor: function(cipher, iv) {
              return this.Decryptor.create(cipher, iv);
            },
            /**
             * Initializes a newly created mode.
             *
             * @param {Cipher} cipher A block cipher instance.
             * @param {Array} iv The IV words.
             *
             * @example
             *
             *     var mode = CryptoJS.mode.CBC.Encryptor.create(cipher, iv.words);
             */
            init: function(cipher, iv) {
              this._cipher = cipher;
              this._iv = iv;
            }
          });
          var CBC = C_mode.CBC = (function() {
            var CBC2 = BlockCipherMode.extend();
            CBC2.Encryptor = CBC2.extend({
              /**
               * Processes the data block at offset.
               *
               * @param {Array} words The data words to operate on.
               * @param {number} offset The offset where the block starts.
               *
               * @example
               *
               *     mode.processBlock(data.words, offset);
               */
              processBlock: function(words, offset) {
                var cipher = this._cipher;
                var blockSize = cipher.blockSize;
                xorBlock.call(this, words, offset, blockSize);
                cipher.encryptBlock(words, offset);
                this._prevBlock = words.slice(offset, offset + blockSize);
              }
            });
            CBC2.Decryptor = CBC2.extend({
              /**
               * Processes the data block at offset.
               *
               * @param {Array} words The data words to operate on.
               * @param {number} offset The offset where the block starts.
               *
               * @example
               *
               *     mode.processBlock(data.words, offset);
               */
              processBlock: function(words, offset) {
                var cipher = this._cipher;
                var blockSize = cipher.blockSize;
                var thisBlock = words.slice(offset, offset + blockSize);
                cipher.decryptBlock(words, offset);
                xorBlock.call(this, words, offset, blockSize);
                this._prevBlock = thisBlock;
              }
            });
            function xorBlock(words, offset, blockSize) {
              var block;
              var iv = this._iv;
              if (iv) {
                block = iv;
                this._iv = undefined2;
              } else {
                block = this._prevBlock;
              }
              for (var i = 0; i < blockSize; i++) {
                words[offset + i] ^= block[i];
              }
            }
            return CBC2;
          })();
          var C_pad = C.pad = {};
          var Pkcs7 = C_pad.Pkcs7 = {
            /**
             * Pads data using the algorithm defined in PKCS #5/7.
             *
             * @param {WordArray} data The data to pad.
             * @param {number} blockSize The multiple that the data should be padded to.
             *
             * @static
             *
             * @example
             *
             *     CryptoJS.pad.Pkcs7.pad(wordArray, 4);
             */
            pad: function(data, blockSize) {
              var blockSizeBytes = blockSize * 4;
              var nPaddingBytes = blockSizeBytes - data.sigBytes % blockSizeBytes;
              var paddingWord = nPaddingBytes << 24 | nPaddingBytes << 16 | nPaddingBytes << 8 | nPaddingBytes;
              var paddingWords = [];
              for (var i = 0; i < nPaddingBytes; i += 4) {
                paddingWords.push(paddingWord);
              }
              var padding = WordArray.create(paddingWords, nPaddingBytes);
              data.concat(padding);
            },
            /**
             * Unpads data that had been padded using the algorithm defined in PKCS #5/7.
             *
             * @param {WordArray} data The data to unpad.
             *
             * @static
             *
             * @example
             *
             *     CryptoJS.pad.Pkcs7.unpad(wordArray);
             */
            unpad: function(data) {
              var nPaddingBytes = data.words[data.sigBytes - 1 >>> 2] & 255;
              data.sigBytes -= nPaddingBytes;
            }
          };
          var BlockCipher = C_lib.BlockCipher = Cipher.extend({
            /**
             * Configuration options.
             *
             * @property {Mode} mode The block mode to use. Default: CBC
             * @property {Padding} padding The padding strategy to use. Default: Pkcs7
             */
            cfg: Cipher.cfg.extend({
              mode: CBC,
              padding: Pkcs7
            }),
            reset: function() {
              var modeCreator;
              Cipher.reset.call(this);
              var cfg = this.cfg;
              var iv = cfg.iv;
              var mode = cfg.mode;
              if (this._xformMode == this._ENC_XFORM_MODE) {
                modeCreator = mode.createEncryptor;
              } else {
                modeCreator = mode.createDecryptor;
                this._minBufferSize = 1;
              }
              if (this._mode && this._mode.__creator == modeCreator) {
                this._mode.init(this, iv && iv.words);
              } else {
                this._mode = modeCreator.call(mode, this, iv && iv.words);
                this._mode.__creator = modeCreator;
              }
            },
            _doProcessBlock: function(words, offset) {
              this._mode.processBlock(words, offset);
            },
            _doFinalize: function() {
              var finalProcessedBlocks;
              var padding = this.cfg.padding;
              if (this._xformMode == this._ENC_XFORM_MODE) {
                padding.pad(this._data, this.blockSize);
                finalProcessedBlocks = this._process(true);
              } else {
                finalProcessedBlocks = this._process(true);
                padding.unpad(finalProcessedBlocks);
              }
              return finalProcessedBlocks;
            },
            blockSize: 128 / 32
          });
          var CipherParams = C_lib.CipherParams = Base.extend({
            /**
             * Initializes a newly created cipher params object.
             *
             * @param {Object} cipherParams An object with any of the possible cipher parameters.
             *
             * @example
             *
             *     var cipherParams = CryptoJS.lib.CipherParams.create({
             *         ciphertext: ciphertextWordArray,
             *         key: keyWordArray,
             *         iv: ivWordArray,
             *         salt: saltWordArray,
             *         algorithm: CryptoJS.algo.AES,
             *         mode: CryptoJS.mode.CBC,
             *         padding: CryptoJS.pad.PKCS7,
             *         blockSize: 4,
             *         formatter: CryptoJS.format.OpenSSL
             *     });
             */
            init: function(cipherParams) {
              this.mixIn(cipherParams);
            },
            /**
             * Converts this cipher params object to a string.
             *
             * @param {Format} formatter (Optional) The formatting strategy to use.
             *
             * @return {string} The stringified cipher params.
             *
             * @throws Error If neither the formatter nor the default formatter is set.
             *
             * @example
             *
             *     var string = cipherParams + '';
             *     var string = cipherParams.toString();
             *     var string = cipherParams.toString(CryptoJS.format.OpenSSL);
             */
            toString: function(formatter) {
              return (formatter || this.formatter).stringify(this);
            }
          });
          var C_format = C.format = {};
          var OpenSSLFormatter = C_format.OpenSSL = {
            /**
             * Converts a cipher params object to an OpenSSL-compatible string.
             *
             * @param {CipherParams} cipherParams The cipher params object.
             *
             * @return {string} The OpenSSL-compatible string.
             *
             * @static
             *
             * @example
             *
             *     var openSSLString = CryptoJS.format.OpenSSL.stringify(cipherParams);
             */
            stringify: function(cipherParams) {
              var wordArray;
              var ciphertext = cipherParams.ciphertext;
              var salt = cipherParams.salt;
              if (salt) {
                wordArray = WordArray.create([1398893684, 1701076831]).concat(salt).concat(ciphertext);
              } else {
                wordArray = ciphertext;
              }
              return wordArray.toString(Base64);
            },
            /**
             * Converts an OpenSSL-compatible string to a cipher params object.
             *
             * @param {string} openSSLStr The OpenSSL-compatible string.
             *
             * @return {CipherParams} The cipher params object.
             *
             * @static
             *
             * @example
             *
             *     var cipherParams = CryptoJS.format.OpenSSL.parse(openSSLString);
             */
            parse: function(openSSLStr) {
              var salt;
              var ciphertext = Base64.parse(openSSLStr);
              var ciphertextWords = ciphertext.words;
              if (ciphertextWords[0] == 1398893684 && ciphertextWords[1] == 1701076831) {
                salt = WordArray.create(ciphertextWords.slice(2, 4));
                ciphertextWords.splice(0, 4);
                ciphertext.sigBytes -= 16;
              }
              return CipherParams.create({ ciphertext, salt });
            }
          };
          var SerializableCipher = C_lib.SerializableCipher = Base.extend({
            /**
             * Configuration options.
             *
             * @property {Formatter} format The formatting strategy to convert cipher param objects to and from a string. Default: OpenSSL
             */
            cfg: Base.extend({
              format: OpenSSLFormatter
            }),
            /**
             * Encrypts a message.
             *
             * @param {Cipher} cipher The cipher algorithm to use.
             * @param {WordArray|string} message The message to encrypt.
             * @param {WordArray} key The key.
             * @param {Object} cfg (Optional) The configuration options to use for this operation.
             *
             * @return {CipherParams} A cipher params object.
             *
             * @static
             *
             * @example
             *
             *     var ciphertextParams = CryptoJS.lib.SerializableCipher.encrypt(CryptoJS.algo.AES, message, key);
             *     var ciphertextParams = CryptoJS.lib.SerializableCipher.encrypt(CryptoJS.algo.AES, message, key, { iv: iv });
             *     var ciphertextParams = CryptoJS.lib.SerializableCipher.encrypt(CryptoJS.algo.AES, message, key, { iv: iv, format: CryptoJS.format.OpenSSL });
             */
            encrypt: function(cipher, message, key, cfg) {
              cfg = this.cfg.extend(cfg);
              var encryptor = cipher.createEncryptor(key, cfg);
              var ciphertext = encryptor.finalize(message);
              var cipherCfg = encryptor.cfg;
              return CipherParams.create({
                ciphertext,
                key,
                iv: cipherCfg.iv,
                algorithm: cipher,
                mode: cipherCfg.mode,
                padding: cipherCfg.padding,
                blockSize: cipher.blockSize,
                formatter: cfg.format
              });
            },
            /**
             * Decrypts serialized ciphertext.
             *
             * @param {Cipher} cipher The cipher algorithm to use.
             * @param {CipherParams|string} ciphertext The ciphertext to decrypt.
             * @param {WordArray} key The key.
             * @param {Object} cfg (Optional) The configuration options to use for this operation.
             *
             * @return {WordArray} The plaintext.
             *
             * @static
             *
             * @example
             *
             *     var plaintext = CryptoJS.lib.SerializableCipher.decrypt(CryptoJS.algo.AES, formattedCiphertext, key, { iv: iv, format: CryptoJS.format.OpenSSL });
             *     var plaintext = CryptoJS.lib.SerializableCipher.decrypt(CryptoJS.algo.AES, ciphertextParams, key, { iv: iv, format: CryptoJS.format.OpenSSL });
             */
            decrypt: function(cipher, ciphertext, key, cfg) {
              cfg = this.cfg.extend(cfg);
              ciphertext = this._parse(ciphertext, cfg.format);
              var plaintext = cipher.createDecryptor(key, cfg).finalize(ciphertext.ciphertext);
              return plaintext;
            },
            /**
             * Converts serialized ciphertext to CipherParams,
             * else assumed CipherParams already and returns ciphertext unchanged.
             *
             * @param {CipherParams|string} ciphertext The ciphertext.
             * @param {Formatter} format The formatting strategy to use to parse serialized ciphertext.
             *
             * @return {CipherParams} The unserialized ciphertext.
             *
             * @static
             *
             * @example
             *
             *     var ciphertextParams = CryptoJS.lib.SerializableCipher._parse(ciphertextStringOrParams, format);
             */
            _parse: function(ciphertext, format) {
              if (typeof ciphertext == "string") {
                return format.parse(ciphertext, this);
              } else {
                return ciphertext;
              }
            }
          });
          var C_kdf = C.kdf = {};
          var OpenSSLKdf = C_kdf.OpenSSL = {
            /**
             * Derives a key and IV from a password.
             *
             * @param {string} password The password to derive from.
             * @param {number} keySize The size in words of the key to generate.
             * @param {number} ivSize The size in words of the IV to generate.
             * @param {WordArray|string} salt (Optional) A 64-bit salt to use. If omitted, a salt will be generated randomly.
             *
             * @return {CipherParams} A cipher params object with the key, IV, and salt.
             *
             * @static
             *
             * @example
             *
             *     var derivedParams = CryptoJS.kdf.OpenSSL.execute('Password', 256/32, 128/32);
             *     var derivedParams = CryptoJS.kdf.OpenSSL.execute('Password', 256/32, 128/32, 'saltsalt');
             */
            execute: function(password, keySize, ivSize, salt, hasher) {
              if (!salt) {
                salt = WordArray.random(64 / 8);
              }
              if (!hasher) {
                var key = EvpKDF.create({ keySize: keySize + ivSize }).compute(password, salt);
              } else {
                var key = EvpKDF.create({ keySize: keySize + ivSize, hasher }).compute(password, salt);
              }
              var iv = WordArray.create(key.words.slice(keySize), ivSize * 4);
              key.sigBytes = keySize * 4;
              return CipherParams.create({ key, iv, salt });
            }
          };
          var PasswordBasedCipher = C_lib.PasswordBasedCipher = SerializableCipher.extend({
            /**
             * Configuration options.
             *
             * @property {KDF} kdf The key derivation function to use to generate a key and IV from a password. Default: OpenSSL
             */
            cfg: SerializableCipher.cfg.extend({
              kdf: OpenSSLKdf
            }),
            /**
             * Encrypts a message using a password.
             *
             * @param {Cipher} cipher The cipher algorithm to use.
             * @param {WordArray|string} message The message to encrypt.
             * @param {string} password The password.
             * @param {Object} cfg (Optional) The configuration options to use for this operation.
             *
             * @return {CipherParams} A cipher params object.
             *
             * @static
             *
             * @example
             *
             *     var ciphertextParams = CryptoJS.lib.PasswordBasedCipher.encrypt(CryptoJS.algo.AES, message, 'password');
             *     var ciphertextParams = CryptoJS.lib.PasswordBasedCipher.encrypt(CryptoJS.algo.AES, message, 'password', { format: CryptoJS.format.OpenSSL });
             */
            encrypt: function(cipher, message, password, cfg) {
              cfg = this.cfg.extend(cfg);
              var derivedParams = cfg.kdf.execute(password, cipher.keySize, cipher.ivSize, cfg.salt, cfg.hasher);
              cfg.iv = derivedParams.iv;
              var ciphertext = SerializableCipher.encrypt.call(this, cipher, message, derivedParams.key, cfg);
              ciphertext.mixIn(derivedParams);
              return ciphertext;
            },
            /**
             * Decrypts serialized ciphertext using a password.
             *
             * @param {Cipher} cipher The cipher algorithm to use.
             * @param {CipherParams|string} ciphertext The ciphertext to decrypt.
             * @param {string} password The password.
             * @param {Object} cfg (Optional) The configuration options to use for this operation.
             *
             * @return {WordArray} The plaintext.
             *
             * @static
             *
             * @example
             *
             *     var plaintext = CryptoJS.lib.PasswordBasedCipher.decrypt(CryptoJS.algo.AES, formattedCiphertext, 'password', { format: CryptoJS.format.OpenSSL });
             *     var plaintext = CryptoJS.lib.PasswordBasedCipher.decrypt(CryptoJS.algo.AES, ciphertextParams, 'password', { format: CryptoJS.format.OpenSSL });
             */
            decrypt: function(cipher, ciphertext, password, cfg) {
              cfg = this.cfg.extend(cfg);
              ciphertext = this._parse(ciphertext, cfg.format);
              var derivedParams = cfg.kdf.execute(password, cipher.keySize, cipher.ivSize, ciphertext.salt, cfg.hasher);
              cfg.iv = derivedParams.iv;
              var plaintext = SerializableCipher.decrypt.call(this, cipher, ciphertext, derivedParams.key, cfg);
              return plaintext;
            }
          });
        })();
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/mode-cfb.js
  var require_mode_cfb = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/mode-cfb.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        CryptoJS.mode.CFB = (function() {
          var CFB = CryptoJS.lib.BlockCipherMode.extend();
          CFB.Encryptor = CFB.extend({
            processBlock: function(words, offset) {
              var cipher = this._cipher;
              var blockSize = cipher.blockSize;
              generateKeystreamAndEncrypt.call(this, words, offset, blockSize, cipher);
              this._prevBlock = words.slice(offset, offset + blockSize);
            }
          });
          CFB.Decryptor = CFB.extend({
            processBlock: function(words, offset) {
              var cipher = this._cipher;
              var blockSize = cipher.blockSize;
              var thisBlock = words.slice(offset, offset + blockSize);
              generateKeystreamAndEncrypt.call(this, words, offset, blockSize, cipher);
              this._prevBlock = thisBlock;
            }
          });
          function generateKeystreamAndEncrypt(words, offset, blockSize, cipher) {
            var keystream;
            var iv = this._iv;
            if (iv) {
              keystream = iv.slice(0);
              this._iv = void 0;
            } else {
              keystream = this._prevBlock;
            }
            cipher.encryptBlock(keystream, 0);
            for (var i = 0; i < blockSize; i++) {
              words[offset + i] ^= keystream[i];
            }
          }
          return CFB;
        })();
        return CryptoJS.mode.CFB;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/mode-ctr.js
  var require_mode_ctr = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/mode-ctr.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        CryptoJS.mode.CTR = (function() {
          var CTR = CryptoJS.lib.BlockCipherMode.extend();
          var Encryptor = CTR.Encryptor = CTR.extend({
            processBlock: function(words, offset) {
              var cipher = this._cipher;
              var blockSize = cipher.blockSize;
              var iv = this._iv;
              var counter = this._counter;
              if (iv) {
                counter = this._counter = iv.slice(0);
                this._iv = void 0;
              }
              var keystream = counter.slice(0);
              cipher.encryptBlock(keystream, 0);
              counter[blockSize - 1] = counter[blockSize - 1] + 1 | 0;
              for (var i = 0; i < blockSize; i++) {
                words[offset + i] ^= keystream[i];
              }
            }
          });
          CTR.Decryptor = Encryptor;
          return CTR;
        })();
        return CryptoJS.mode.CTR;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/mode-ctr-gladman.js
  var require_mode_ctr_gladman = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/mode-ctr-gladman.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        /** @preserve
         * Counter block mode compatible with  Dr Brian Gladman fileenc.c
         * derived from CryptoJS.mode.CTR
         * Jan Hruby jhruby.web@gmail.com
         */
        CryptoJS.mode.CTRGladman = (function() {
          var CTRGladman = CryptoJS.lib.BlockCipherMode.extend();
          function incWord(word) {
            if ((word >> 24 & 255) === 255) {
              var b1 = word >> 16 & 255;
              var b2 = word >> 8 & 255;
              var b3 = word & 255;
              if (b1 === 255) {
                b1 = 0;
                if (b2 === 255) {
                  b2 = 0;
                  if (b3 === 255) {
                    b3 = 0;
                  } else {
                    ++b3;
                  }
                } else {
                  ++b2;
                }
              } else {
                ++b1;
              }
              word = 0;
              word += b1 << 16;
              word += b2 << 8;
              word += b3;
            } else {
              word += 1 << 24;
            }
            return word;
          }
          function incCounter(counter) {
            if ((counter[0] = incWord(counter[0])) === 0) {
              counter[1] = incWord(counter[1]);
            }
            return counter;
          }
          var Encryptor = CTRGladman.Encryptor = CTRGladman.extend({
            processBlock: function(words, offset) {
              var cipher = this._cipher;
              var blockSize = cipher.blockSize;
              var iv = this._iv;
              var counter = this._counter;
              if (iv) {
                counter = this._counter = iv.slice(0);
                this._iv = void 0;
              }
              incCounter(counter);
              var keystream = counter.slice(0);
              cipher.encryptBlock(keystream, 0);
              for (var i = 0; i < blockSize; i++) {
                words[offset + i] ^= keystream[i];
              }
            }
          });
          CTRGladman.Decryptor = Encryptor;
          return CTRGladman;
        })();
        return CryptoJS.mode.CTRGladman;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/mode-ofb.js
  var require_mode_ofb = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/mode-ofb.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        CryptoJS.mode.OFB = (function() {
          var OFB = CryptoJS.lib.BlockCipherMode.extend();
          var Encryptor = OFB.Encryptor = OFB.extend({
            processBlock: function(words, offset) {
              var cipher = this._cipher;
              var blockSize = cipher.blockSize;
              var iv = this._iv;
              var keystream = this._keystream;
              if (iv) {
                keystream = this._keystream = iv.slice(0);
                this._iv = void 0;
              }
              cipher.encryptBlock(keystream, 0);
              for (var i = 0; i < blockSize; i++) {
                words[offset + i] ^= keystream[i];
              }
            }
          });
          OFB.Decryptor = Encryptor;
          return OFB;
        })();
        return CryptoJS.mode.OFB;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/mode-ecb.js
  var require_mode_ecb = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/mode-ecb.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        CryptoJS.mode.ECB = (function() {
          var ECB = CryptoJS.lib.BlockCipherMode.extend();
          ECB.Encryptor = ECB.extend({
            processBlock: function(words, offset) {
              this._cipher.encryptBlock(words, offset);
            }
          });
          ECB.Decryptor = ECB.extend({
            processBlock: function(words, offset) {
              this._cipher.decryptBlock(words, offset);
            }
          });
          return ECB;
        })();
        return CryptoJS.mode.ECB;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pad-ansix923.js
  var require_pad_ansix923 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pad-ansix923.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        CryptoJS.pad.AnsiX923 = {
          pad: function(data, blockSize) {
            var dataSigBytes = data.sigBytes;
            var blockSizeBytes = blockSize * 4;
            var nPaddingBytes = blockSizeBytes - dataSigBytes % blockSizeBytes;
            var lastBytePos = dataSigBytes + nPaddingBytes - 1;
            data.clamp();
            data.words[lastBytePos >>> 2] |= nPaddingBytes << 24 - lastBytePos % 4 * 8;
            data.sigBytes += nPaddingBytes;
          },
          unpad: function(data) {
            var nPaddingBytes = data.words[data.sigBytes - 1 >>> 2] & 255;
            data.sigBytes -= nPaddingBytes;
          }
        };
        return CryptoJS.pad.Ansix923;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pad-iso10126.js
  var require_pad_iso10126 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pad-iso10126.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        CryptoJS.pad.Iso10126 = {
          pad: function(data, blockSize) {
            var blockSizeBytes = blockSize * 4;
            var nPaddingBytes = blockSizeBytes - data.sigBytes % blockSizeBytes;
            data.concat(CryptoJS.lib.WordArray.random(nPaddingBytes - 1)).concat(CryptoJS.lib.WordArray.create([nPaddingBytes << 24], 1));
          },
          unpad: function(data) {
            var nPaddingBytes = data.words[data.sigBytes - 1 >>> 2] & 255;
            data.sigBytes -= nPaddingBytes;
          }
        };
        return CryptoJS.pad.Iso10126;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pad-iso97971.js
  var require_pad_iso97971 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pad-iso97971.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        CryptoJS.pad.Iso97971 = {
          pad: function(data, blockSize) {
            data.concat(CryptoJS.lib.WordArray.create([2147483648], 1));
            CryptoJS.pad.ZeroPadding.pad(data, blockSize);
          },
          unpad: function(data) {
            CryptoJS.pad.ZeroPadding.unpad(data);
            data.sigBytes--;
          }
        };
        return CryptoJS.pad.Iso97971;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pad-zeropadding.js
  var require_pad_zeropadding = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pad-zeropadding.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        CryptoJS.pad.ZeroPadding = {
          pad: function(data, blockSize) {
            var blockSizeBytes = blockSize * 4;
            data.clamp();
            data.sigBytes += blockSizeBytes - (data.sigBytes % blockSizeBytes || blockSizeBytes);
          },
          unpad: function(data) {
            var dataWords = data.words;
            var i = data.sigBytes - 1;
            for (var i = data.sigBytes - 1; i >= 0; i--) {
              if (dataWords[i >>> 2] >>> 24 - i % 4 * 8 & 255) {
                data.sigBytes = i + 1;
                break;
              }
            }
          }
        };
        return CryptoJS.pad.ZeroPadding;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pad-nopadding.js
  var require_pad_nopadding = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/pad-nopadding.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        CryptoJS.pad.NoPadding = {
          pad: function() {
          },
          unpad: function() {
          }
        };
        return CryptoJS.pad.NoPadding;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/format-hex.js
  var require_format_hex = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/format-hex.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function(undefined2) {
          var C = CryptoJS;
          var C_lib = C.lib;
          var CipherParams = C_lib.CipherParams;
          var C_enc = C.enc;
          var Hex = C_enc.Hex;
          var C_format = C.format;
          var HexFormatter = C_format.Hex = {
            /**
             * Converts the ciphertext of a cipher params object to a hexadecimally encoded string.
             *
             * @param {CipherParams} cipherParams The cipher params object.
             *
             * @return {string} The hexadecimally encoded string.
             *
             * @static
             *
             * @example
             *
             *     var hexString = CryptoJS.format.Hex.stringify(cipherParams);
             */
            stringify: function(cipherParams) {
              return cipherParams.ciphertext.toString(Hex);
            },
            /**
             * Converts a hexadecimally encoded ciphertext string to a cipher params object.
             *
             * @param {string} input The hexadecimally encoded string.
             *
             * @return {CipherParams} The cipher params object.
             *
             * @static
             *
             * @example
             *
             *     var cipherParams = CryptoJS.format.Hex.parse(hexString);
             */
            parse: function(input) {
              var ciphertext = Hex.parse(input);
              return CipherParams.create({ ciphertext });
            }
          };
        })();
        return CryptoJS.format.Hex;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/aes.js
  var require_aes = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/aes.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_enc_base64(), require_md5(), require_evpkdf(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./enc-base64", "./md5", "./evpkdf", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var BlockCipher = C_lib.BlockCipher;
          var C_algo = C.algo;
          var SBOX = [];
          var INV_SBOX = [];
          var SUB_MIX_0 = [];
          var SUB_MIX_1 = [];
          var SUB_MIX_2 = [];
          var SUB_MIX_3 = [];
          var INV_SUB_MIX_0 = [];
          var INV_SUB_MIX_1 = [];
          var INV_SUB_MIX_2 = [];
          var INV_SUB_MIX_3 = [];
          (function() {
            var d = [];
            for (var i = 0; i < 256; i++) {
              if (i < 128) {
                d[i] = i << 1;
              } else {
                d[i] = i << 1 ^ 283;
              }
            }
            var x = 0;
            var xi = 0;
            for (var i = 0; i < 256; i++) {
              var sx = xi ^ xi << 1 ^ xi << 2 ^ xi << 3 ^ xi << 4;
              sx = sx >>> 8 ^ sx & 255 ^ 99;
              SBOX[x] = sx;
              INV_SBOX[sx] = x;
              var x2 = d[x];
              var x4 = d[x2];
              var x8 = d[x4];
              var t = d[sx] * 257 ^ sx * 16843008;
              SUB_MIX_0[x] = t << 24 | t >>> 8;
              SUB_MIX_1[x] = t << 16 | t >>> 16;
              SUB_MIX_2[x] = t << 8 | t >>> 24;
              SUB_MIX_3[x] = t;
              var t = x8 * 16843009 ^ x4 * 65537 ^ x2 * 257 ^ x * 16843008;
              INV_SUB_MIX_0[sx] = t << 24 | t >>> 8;
              INV_SUB_MIX_1[sx] = t << 16 | t >>> 16;
              INV_SUB_MIX_2[sx] = t << 8 | t >>> 24;
              INV_SUB_MIX_3[sx] = t;
              if (!x) {
                x = xi = 1;
              } else {
                x = x2 ^ d[d[d[x8 ^ x2]]];
                xi ^= d[d[xi]];
              }
            }
          })();
          var RCON = [0, 1, 2, 4, 8, 16, 32, 64, 128, 27, 54];
          var AES = C_algo.AES = BlockCipher.extend({
            _doReset: function() {
              var t;
              if (this._nRounds && this._keyPriorReset === this._key) {
                return;
              }
              var key = this._keyPriorReset = this._key;
              var keyWords = key.words;
              var keySize = key.sigBytes / 4;
              var nRounds = this._nRounds = keySize + 6;
              var ksRows = (nRounds + 1) * 4;
              var keySchedule = this._keySchedule = [];
              for (var ksRow = 0; ksRow < ksRows; ksRow++) {
                if (ksRow < keySize) {
                  keySchedule[ksRow] = keyWords[ksRow];
                } else {
                  t = keySchedule[ksRow - 1];
                  if (!(ksRow % keySize)) {
                    t = t << 8 | t >>> 24;
                    t = SBOX[t >>> 24] << 24 | SBOX[t >>> 16 & 255] << 16 | SBOX[t >>> 8 & 255] << 8 | SBOX[t & 255];
                    t ^= RCON[ksRow / keySize | 0] << 24;
                  } else if (keySize > 6 && ksRow % keySize == 4) {
                    t = SBOX[t >>> 24] << 24 | SBOX[t >>> 16 & 255] << 16 | SBOX[t >>> 8 & 255] << 8 | SBOX[t & 255];
                  }
                  keySchedule[ksRow] = keySchedule[ksRow - keySize] ^ t;
                }
              }
              var invKeySchedule = this._invKeySchedule = [];
              for (var invKsRow = 0; invKsRow < ksRows; invKsRow++) {
                var ksRow = ksRows - invKsRow;
                if (invKsRow % 4) {
                  var t = keySchedule[ksRow];
                } else {
                  var t = keySchedule[ksRow - 4];
                }
                if (invKsRow < 4 || ksRow <= 4) {
                  invKeySchedule[invKsRow] = t;
                } else {
                  invKeySchedule[invKsRow] = INV_SUB_MIX_0[SBOX[t >>> 24]] ^ INV_SUB_MIX_1[SBOX[t >>> 16 & 255]] ^ INV_SUB_MIX_2[SBOX[t >>> 8 & 255]] ^ INV_SUB_MIX_3[SBOX[t & 255]];
                }
              }
            },
            encryptBlock: function(M, offset) {
              this._doCryptBlock(M, offset, this._keySchedule, SUB_MIX_0, SUB_MIX_1, SUB_MIX_2, SUB_MIX_3, SBOX);
            },
            decryptBlock: function(M, offset) {
              var t = M[offset + 1];
              M[offset + 1] = M[offset + 3];
              M[offset + 3] = t;
              this._doCryptBlock(M, offset, this._invKeySchedule, INV_SUB_MIX_0, INV_SUB_MIX_1, INV_SUB_MIX_2, INV_SUB_MIX_3, INV_SBOX);
              var t = M[offset + 1];
              M[offset + 1] = M[offset + 3];
              M[offset + 3] = t;
            },
            _doCryptBlock: function(M, offset, keySchedule, SUB_MIX_02, SUB_MIX_12, SUB_MIX_22, SUB_MIX_32, SBOX2) {
              var nRounds = this._nRounds;
              var s0 = M[offset] ^ keySchedule[0];
              var s1 = M[offset + 1] ^ keySchedule[1];
              var s2 = M[offset + 2] ^ keySchedule[2];
              var s3 = M[offset + 3] ^ keySchedule[3];
              var ksRow = 4;
              for (var round = 1; round < nRounds; round++) {
                var t0 = SUB_MIX_02[s0 >>> 24] ^ SUB_MIX_12[s1 >>> 16 & 255] ^ SUB_MIX_22[s2 >>> 8 & 255] ^ SUB_MIX_32[s3 & 255] ^ keySchedule[ksRow++];
                var t1 = SUB_MIX_02[s1 >>> 24] ^ SUB_MIX_12[s2 >>> 16 & 255] ^ SUB_MIX_22[s3 >>> 8 & 255] ^ SUB_MIX_32[s0 & 255] ^ keySchedule[ksRow++];
                var t2 = SUB_MIX_02[s2 >>> 24] ^ SUB_MIX_12[s3 >>> 16 & 255] ^ SUB_MIX_22[s0 >>> 8 & 255] ^ SUB_MIX_32[s1 & 255] ^ keySchedule[ksRow++];
                var t3 = SUB_MIX_02[s3 >>> 24] ^ SUB_MIX_12[s0 >>> 16 & 255] ^ SUB_MIX_22[s1 >>> 8 & 255] ^ SUB_MIX_32[s2 & 255] ^ keySchedule[ksRow++];
                s0 = t0;
                s1 = t1;
                s2 = t2;
                s3 = t3;
              }
              var t0 = (SBOX2[s0 >>> 24] << 24 | SBOX2[s1 >>> 16 & 255] << 16 | SBOX2[s2 >>> 8 & 255] << 8 | SBOX2[s3 & 255]) ^ keySchedule[ksRow++];
              var t1 = (SBOX2[s1 >>> 24] << 24 | SBOX2[s2 >>> 16 & 255] << 16 | SBOX2[s3 >>> 8 & 255] << 8 | SBOX2[s0 & 255]) ^ keySchedule[ksRow++];
              var t2 = (SBOX2[s2 >>> 24] << 24 | SBOX2[s3 >>> 16 & 255] << 16 | SBOX2[s0 >>> 8 & 255] << 8 | SBOX2[s1 & 255]) ^ keySchedule[ksRow++];
              var t3 = (SBOX2[s3 >>> 24] << 24 | SBOX2[s0 >>> 16 & 255] << 16 | SBOX2[s1 >>> 8 & 255] << 8 | SBOX2[s2 & 255]) ^ keySchedule[ksRow++];
              M[offset] = t0;
              M[offset + 1] = t1;
              M[offset + 2] = t2;
              M[offset + 3] = t3;
            },
            keySize: 256 / 32
          });
          C.AES = BlockCipher._createHelper(AES);
        })();
        return CryptoJS.AES;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/tripledes.js
  var require_tripledes = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/tripledes.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_enc_base64(), require_md5(), require_evpkdf(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./enc-base64", "./md5", "./evpkdf", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var WordArray = C_lib.WordArray;
          var BlockCipher = C_lib.BlockCipher;
          var C_algo = C.algo;
          var PC1 = [
            57,
            49,
            41,
            33,
            25,
            17,
            9,
            1,
            58,
            50,
            42,
            34,
            26,
            18,
            10,
            2,
            59,
            51,
            43,
            35,
            27,
            19,
            11,
            3,
            60,
            52,
            44,
            36,
            63,
            55,
            47,
            39,
            31,
            23,
            15,
            7,
            62,
            54,
            46,
            38,
            30,
            22,
            14,
            6,
            61,
            53,
            45,
            37,
            29,
            21,
            13,
            5,
            28,
            20,
            12,
            4
          ];
          var PC2 = [
            14,
            17,
            11,
            24,
            1,
            5,
            3,
            28,
            15,
            6,
            21,
            10,
            23,
            19,
            12,
            4,
            26,
            8,
            16,
            7,
            27,
            20,
            13,
            2,
            41,
            52,
            31,
            37,
            47,
            55,
            30,
            40,
            51,
            45,
            33,
            48,
            44,
            49,
            39,
            56,
            34,
            53,
            46,
            42,
            50,
            36,
            29,
            32
          ];
          var BIT_SHIFTS = [1, 2, 4, 6, 8, 10, 12, 14, 15, 17, 19, 21, 23, 25, 27, 28];
          var SBOX_P = [
            {
              0: 8421888,
              268435456: 32768,
              536870912: 8421378,
              805306368: 2,
              1073741824: 512,
              1342177280: 8421890,
              1610612736: 8389122,
              1879048192: 8388608,
              2147483648: 514,
              2415919104: 8389120,
              2684354560: 33280,
              2952790016: 8421376,
              3221225472: 32770,
              3489660928: 8388610,
              3758096384: 0,
              4026531840: 33282,
              134217728: 0,
              402653184: 8421890,
              671088640: 33282,
              939524096: 32768,
              1207959552: 8421888,
              1476395008: 512,
              1744830464: 8421378,
              2013265920: 2,
              2281701376: 8389120,
              2550136832: 33280,
              2818572288: 8421376,
              3087007744: 8389122,
              3355443200: 8388610,
              3623878656: 32770,
              3892314112: 514,
              4160749568: 8388608,
              1: 32768,
              268435457: 2,
              536870913: 8421888,
              805306369: 8388608,
              1073741825: 8421378,
              1342177281: 33280,
              1610612737: 512,
              1879048193: 8389122,
              2147483649: 8421890,
              2415919105: 8421376,
              2684354561: 8388610,
              2952790017: 33282,
              3221225473: 514,
              3489660929: 8389120,
              3758096385: 32770,
              4026531841: 0,
              134217729: 8421890,
              402653185: 8421376,
              671088641: 8388608,
              939524097: 512,
              1207959553: 32768,
              1476395009: 8388610,
              1744830465: 2,
              2013265921: 33282,
              2281701377: 32770,
              2550136833: 8389122,
              2818572289: 514,
              3087007745: 8421888,
              3355443201: 8389120,
              3623878657: 0,
              3892314113: 33280,
              4160749569: 8421378
            },
            {
              0: 1074282512,
              16777216: 16384,
              33554432: 524288,
              50331648: 1074266128,
              67108864: 1073741840,
              83886080: 1074282496,
              100663296: 1073758208,
              117440512: 16,
              134217728: 540672,
              150994944: 1073758224,
              167772160: 1073741824,
              184549376: 540688,
              201326592: 524304,
              218103808: 0,
              234881024: 16400,
              251658240: 1074266112,
              8388608: 1073758208,
              25165824: 540688,
              41943040: 16,
              58720256: 1073758224,
              75497472: 1074282512,
              92274688: 1073741824,
              109051904: 524288,
              125829120: 1074266128,
              142606336: 524304,
              159383552: 0,
              176160768: 16384,
              192937984: 1074266112,
              209715200: 1073741840,
              226492416: 540672,
              243269632: 1074282496,
              260046848: 16400,
              268435456: 0,
              285212672: 1074266128,
              301989888: 1073758224,
              318767104: 1074282496,
              335544320: 1074266112,
              352321536: 16,
              369098752: 540688,
              385875968: 16384,
              402653184: 16400,
              419430400: 524288,
              436207616: 524304,
              452984832: 1073741840,
              469762048: 540672,
              486539264: 1073758208,
              503316480: 1073741824,
              520093696: 1074282512,
              276824064: 540688,
              293601280: 524288,
              310378496: 1074266112,
              327155712: 16384,
              343932928: 1073758208,
              360710144: 1074282512,
              377487360: 16,
              394264576: 1073741824,
              411041792: 1074282496,
              427819008: 1073741840,
              444596224: 1073758224,
              461373440: 524304,
              478150656: 0,
              494927872: 16400,
              511705088: 1074266128,
              528482304: 540672
            },
            {
              0: 260,
              1048576: 0,
              2097152: 67109120,
              3145728: 65796,
              4194304: 65540,
              5242880: 67108868,
              6291456: 67174660,
              7340032: 67174400,
              8388608: 67108864,
              9437184: 67174656,
              10485760: 65792,
              11534336: 67174404,
              12582912: 67109124,
              13631488: 65536,
              14680064: 4,
              15728640: 256,
              524288: 67174656,
              1572864: 67174404,
              2621440: 0,
              3670016: 67109120,
              4718592: 67108868,
              5767168: 65536,
              6815744: 65540,
              7864320: 260,
              8912896: 4,
              9961472: 256,
              11010048: 67174400,
              12058624: 65796,
              13107200: 65792,
              14155776: 67109124,
              15204352: 67174660,
              16252928: 67108864,
              16777216: 67174656,
              17825792: 65540,
              18874368: 65536,
              19922944: 67109120,
              20971520: 256,
              22020096: 67174660,
              23068672: 67108868,
              24117248: 0,
              25165824: 67109124,
              26214400: 67108864,
              27262976: 4,
              28311552: 65792,
              29360128: 67174400,
              30408704: 260,
              31457280: 65796,
              32505856: 67174404,
              17301504: 67108864,
              18350080: 260,
              19398656: 67174656,
              20447232: 0,
              21495808: 65540,
              22544384: 67109120,
              23592960: 256,
              24641536: 67174404,
              25690112: 65536,
              26738688: 67174660,
              27787264: 65796,
              28835840: 67108868,
              29884416: 67109124,
              30932992: 67174400,
              31981568: 4,
              33030144: 65792
            },
            {
              0: 2151682048,
              65536: 2147487808,
              131072: 4198464,
              196608: 2151677952,
              262144: 0,
              327680: 4198400,
              393216: 2147483712,
              458752: 4194368,
              524288: 2147483648,
              589824: 4194304,
              655360: 64,
              720896: 2147487744,
              786432: 2151678016,
              851968: 4160,
              917504: 4096,
              983040: 2151682112,
              32768: 2147487808,
              98304: 64,
              163840: 2151678016,
              229376: 2147487744,
              294912: 4198400,
              360448: 2151682112,
              425984: 0,
              491520: 2151677952,
              557056: 4096,
              622592: 2151682048,
              688128: 4194304,
              753664: 4160,
              819200: 2147483648,
              884736: 4194368,
              950272: 4198464,
              1015808: 2147483712,
              1048576: 4194368,
              1114112: 4198400,
              1179648: 2147483712,
              1245184: 0,
              1310720: 4160,
              1376256: 2151678016,
              1441792: 2151682048,
              1507328: 2147487808,
              1572864: 2151682112,
              1638400: 2147483648,
              1703936: 2151677952,
              1769472: 4198464,
              1835008: 2147487744,
              1900544: 4194304,
              1966080: 64,
              2031616: 4096,
              1081344: 2151677952,
              1146880: 2151682112,
              1212416: 0,
              1277952: 4198400,
              1343488: 4194368,
              1409024: 2147483648,
              1474560: 2147487808,
              1540096: 64,
              1605632: 2147483712,
              1671168: 4096,
              1736704: 2147487744,
              1802240: 2151678016,
              1867776: 4160,
              1933312: 2151682048,
              1998848: 4194304,
              2064384: 4198464
            },
            {
              0: 128,
              4096: 17039360,
              8192: 262144,
              12288: 536870912,
              16384: 537133184,
              20480: 16777344,
              24576: 553648256,
              28672: 262272,
              32768: 16777216,
              36864: 537133056,
              40960: 536871040,
              45056: 553910400,
              49152: 553910272,
              53248: 0,
              57344: 17039488,
              61440: 553648128,
              2048: 17039488,
              6144: 553648256,
              10240: 128,
              14336: 17039360,
              18432: 262144,
              22528: 537133184,
              26624: 553910272,
              30720: 536870912,
              34816: 537133056,
              38912: 0,
              43008: 553910400,
              47104: 16777344,
              51200: 536871040,
              55296: 553648128,
              59392: 16777216,
              63488: 262272,
              65536: 262144,
              69632: 128,
              73728: 536870912,
              77824: 553648256,
              81920: 16777344,
              86016: 553910272,
              90112: 537133184,
              94208: 16777216,
              98304: 553910400,
              102400: 553648128,
              106496: 17039360,
              110592: 537133056,
              114688: 262272,
              118784: 536871040,
              122880: 0,
              126976: 17039488,
              67584: 553648256,
              71680: 16777216,
              75776: 17039360,
              79872: 537133184,
              83968: 536870912,
              88064: 17039488,
              92160: 128,
              96256: 553910272,
              100352: 262272,
              104448: 553910400,
              108544: 0,
              112640: 553648128,
              116736: 16777344,
              120832: 262144,
              124928: 537133056,
              129024: 536871040
            },
            {
              0: 268435464,
              256: 8192,
              512: 270532608,
              768: 270540808,
              1024: 268443648,
              1280: 2097152,
              1536: 2097160,
              1792: 268435456,
              2048: 0,
              2304: 268443656,
              2560: 2105344,
              2816: 8,
              3072: 270532616,
              3328: 2105352,
              3584: 8200,
              3840: 270540800,
              128: 270532608,
              384: 270540808,
              640: 8,
              896: 2097152,
              1152: 2105352,
              1408: 268435464,
              1664: 268443648,
              1920: 8200,
              2176: 2097160,
              2432: 8192,
              2688: 268443656,
              2944: 270532616,
              3200: 0,
              3456: 270540800,
              3712: 2105344,
              3968: 268435456,
              4096: 268443648,
              4352: 270532616,
              4608: 270540808,
              4864: 8200,
              5120: 2097152,
              5376: 268435456,
              5632: 268435464,
              5888: 2105344,
              6144: 2105352,
              6400: 0,
              6656: 8,
              6912: 270532608,
              7168: 8192,
              7424: 268443656,
              7680: 270540800,
              7936: 2097160,
              4224: 8,
              4480: 2105344,
              4736: 2097152,
              4992: 268435464,
              5248: 268443648,
              5504: 8200,
              5760: 270540808,
              6016: 270532608,
              6272: 270540800,
              6528: 270532616,
              6784: 8192,
              7040: 2105352,
              7296: 2097160,
              7552: 0,
              7808: 268435456,
              8064: 268443656
            },
            {
              0: 1048576,
              16: 33555457,
              32: 1024,
              48: 1049601,
              64: 34604033,
              80: 0,
              96: 1,
              112: 34603009,
              128: 33555456,
              144: 1048577,
              160: 33554433,
              176: 34604032,
              192: 34603008,
              208: 1025,
              224: 1049600,
              240: 33554432,
              8: 34603009,
              24: 0,
              40: 33555457,
              56: 34604032,
              72: 1048576,
              88: 33554433,
              104: 33554432,
              120: 1025,
              136: 1049601,
              152: 33555456,
              168: 34603008,
              184: 1048577,
              200: 1024,
              216: 34604033,
              232: 1,
              248: 1049600,
              256: 33554432,
              272: 1048576,
              288: 33555457,
              304: 34603009,
              320: 1048577,
              336: 33555456,
              352: 34604032,
              368: 1049601,
              384: 1025,
              400: 34604033,
              416: 1049600,
              432: 1,
              448: 0,
              464: 34603008,
              480: 33554433,
              496: 1024,
              264: 1049600,
              280: 33555457,
              296: 34603009,
              312: 1,
              328: 33554432,
              344: 1048576,
              360: 1025,
              376: 34604032,
              392: 33554433,
              408: 34603008,
              424: 0,
              440: 34604033,
              456: 1049601,
              472: 1024,
              488: 33555456,
              504: 1048577
            },
            {
              0: 134219808,
              1: 131072,
              2: 134217728,
              3: 32,
              4: 131104,
              5: 134350880,
              6: 134350848,
              7: 2048,
              8: 134348800,
              9: 134219776,
              10: 133120,
              11: 134348832,
              12: 2080,
              13: 0,
              14: 134217760,
              15: 133152,
              2147483648: 2048,
              2147483649: 134350880,
              2147483650: 134219808,
              2147483651: 134217728,
              2147483652: 134348800,
              2147483653: 133120,
              2147483654: 133152,
              2147483655: 32,
              2147483656: 134217760,
              2147483657: 2080,
              2147483658: 131104,
              2147483659: 134350848,
              2147483660: 0,
              2147483661: 134348832,
              2147483662: 134219776,
              2147483663: 131072,
              16: 133152,
              17: 134350848,
              18: 32,
              19: 2048,
              20: 134219776,
              21: 134217760,
              22: 134348832,
              23: 131072,
              24: 0,
              25: 131104,
              26: 134348800,
              27: 134219808,
              28: 134350880,
              29: 133120,
              30: 2080,
              31: 134217728,
              2147483664: 131072,
              2147483665: 2048,
              2147483666: 134348832,
              2147483667: 133152,
              2147483668: 32,
              2147483669: 134348800,
              2147483670: 134217728,
              2147483671: 134219808,
              2147483672: 134350880,
              2147483673: 134217760,
              2147483674: 134219776,
              2147483675: 0,
              2147483676: 133120,
              2147483677: 2080,
              2147483678: 131104,
              2147483679: 134350848
            }
          ];
          var SBOX_MASK = [
            4160749569,
            528482304,
            33030144,
            2064384,
            129024,
            8064,
            504,
            2147483679
          ];
          var DES = C_algo.DES = BlockCipher.extend({
            _doReset: function() {
              var key = this._key;
              var keyWords = key.words;
              var keyBits = [];
              for (var i = 0; i < 56; i++) {
                var keyBitPos = PC1[i] - 1;
                keyBits[i] = keyWords[keyBitPos >>> 5] >>> 31 - keyBitPos % 32 & 1;
              }
              var subKeys = this._subKeys = [];
              for (var nSubKey = 0; nSubKey < 16; nSubKey++) {
                var subKey = subKeys[nSubKey] = [];
                var bitShift = BIT_SHIFTS[nSubKey];
                for (var i = 0; i < 24; i++) {
                  subKey[i / 6 | 0] |= keyBits[(PC2[i] - 1 + bitShift) % 28] << 31 - i % 6;
                  subKey[4 + (i / 6 | 0)] |= keyBits[28 + (PC2[i + 24] - 1 + bitShift) % 28] << 31 - i % 6;
                }
                subKey[0] = subKey[0] << 1 | subKey[0] >>> 31;
                for (var i = 1; i < 7; i++) {
                  subKey[i] = subKey[i] >>> (i - 1) * 4 + 3;
                }
                subKey[7] = subKey[7] << 5 | subKey[7] >>> 27;
              }
              var invSubKeys = this._invSubKeys = [];
              for (var i = 0; i < 16; i++) {
                invSubKeys[i] = subKeys[15 - i];
              }
            },
            encryptBlock: function(M, offset) {
              this._doCryptBlock(M, offset, this._subKeys);
            },
            decryptBlock: function(M, offset) {
              this._doCryptBlock(M, offset, this._invSubKeys);
            },
            _doCryptBlock: function(M, offset, subKeys) {
              this._lBlock = M[offset];
              this._rBlock = M[offset + 1];
              exchangeLR.call(this, 4, 252645135);
              exchangeLR.call(this, 16, 65535);
              exchangeRL.call(this, 2, 858993459);
              exchangeRL.call(this, 8, 16711935);
              exchangeLR.call(this, 1, 1431655765);
              for (var round = 0; round < 16; round++) {
                var subKey = subKeys[round];
                var lBlock = this._lBlock;
                var rBlock = this._rBlock;
                var f = 0;
                for (var i = 0; i < 8; i++) {
                  f |= SBOX_P[i][((rBlock ^ subKey[i]) & SBOX_MASK[i]) >>> 0];
                }
                this._lBlock = rBlock;
                this._rBlock = lBlock ^ f;
              }
              var t = this._lBlock;
              this._lBlock = this._rBlock;
              this._rBlock = t;
              exchangeLR.call(this, 1, 1431655765);
              exchangeRL.call(this, 8, 16711935);
              exchangeRL.call(this, 2, 858993459);
              exchangeLR.call(this, 16, 65535);
              exchangeLR.call(this, 4, 252645135);
              M[offset] = this._lBlock;
              M[offset + 1] = this._rBlock;
            },
            keySize: 64 / 32,
            ivSize: 64 / 32,
            blockSize: 64 / 32
          });
          function exchangeLR(offset, mask) {
            var t = (this._lBlock >>> offset ^ this._rBlock) & mask;
            this._rBlock ^= t;
            this._lBlock ^= t << offset;
          }
          function exchangeRL(offset, mask) {
            var t = (this._rBlock >>> offset ^ this._lBlock) & mask;
            this._lBlock ^= t;
            this._rBlock ^= t << offset;
          }
          C.DES = BlockCipher._createHelper(DES);
          var TripleDES = C_algo.TripleDES = BlockCipher.extend({
            _doReset: function() {
              var key = this._key;
              var keyWords = key.words;
              if (keyWords.length !== 2 && keyWords.length !== 4 && keyWords.length < 6) {
                throw new Error("Invalid key length - 3DES requires the key length to be 64, 128, 192 or >192.");
              }
              var key1 = keyWords.slice(0, 2);
              var key2 = keyWords.length < 4 ? keyWords.slice(0, 2) : keyWords.slice(2, 4);
              var key3 = keyWords.length < 6 ? keyWords.slice(0, 2) : keyWords.slice(4, 6);
              this._des1 = DES.createEncryptor(WordArray.create(key1));
              this._des2 = DES.createEncryptor(WordArray.create(key2));
              this._des3 = DES.createEncryptor(WordArray.create(key3));
            },
            encryptBlock: function(M, offset) {
              this._des1.encryptBlock(M, offset);
              this._des2.decryptBlock(M, offset);
              this._des3.encryptBlock(M, offset);
            },
            decryptBlock: function(M, offset) {
              this._des3.decryptBlock(M, offset);
              this._des2.encryptBlock(M, offset);
              this._des1.decryptBlock(M, offset);
            },
            keySize: 192 / 32,
            ivSize: 64 / 32,
            blockSize: 64 / 32
          });
          C.TripleDES = BlockCipher._createHelper(TripleDES);
        })();
        return CryptoJS.TripleDES;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/rc4.js
  var require_rc4 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/rc4.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_enc_base64(), require_md5(), require_evpkdf(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./enc-base64", "./md5", "./evpkdf", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var StreamCipher = C_lib.StreamCipher;
          var C_algo = C.algo;
          var RC4 = C_algo.RC4 = StreamCipher.extend({
            _doReset: function() {
              var key = this._key;
              var keyWords = key.words;
              var keySigBytes = key.sigBytes;
              var S = this._S = [];
              for (var i = 0; i < 256; i++) {
                S[i] = i;
              }
              for (var i = 0, j = 0; i < 256; i++) {
                var keyByteIndex = i % keySigBytes;
                var keyByte = keyWords[keyByteIndex >>> 2] >>> 24 - keyByteIndex % 4 * 8 & 255;
                j = (j + S[i] + keyByte) % 256;
                var t = S[i];
                S[i] = S[j];
                S[j] = t;
              }
              this._i = this._j = 0;
            },
            _doProcessBlock: function(M, offset) {
              M[offset] ^= generateKeystreamWord.call(this);
            },
            keySize: 256 / 32,
            ivSize: 0
          });
          function generateKeystreamWord() {
            var S = this._S;
            var i = this._i;
            var j = this._j;
            var keystreamWord = 0;
            for (var n = 0; n < 4; n++) {
              i = (i + 1) % 256;
              j = (j + S[i]) % 256;
              var t = S[i];
              S[i] = S[j];
              S[j] = t;
              keystreamWord |= S[(S[i] + S[j]) % 256] << 24 - n * 8;
            }
            this._i = i;
            this._j = j;
            return keystreamWord;
          }
          C.RC4 = StreamCipher._createHelper(RC4);
          var RC4Drop = C_algo.RC4Drop = RC4.extend({
            /**
             * Configuration options.
             *
             * @property {number} drop The number of keystream words to drop. Default 192
             */
            cfg: RC4.cfg.extend({
              drop: 192
            }),
            _doReset: function() {
              RC4._doReset.call(this);
              for (var i = this.cfg.drop; i > 0; i--) {
                generateKeystreamWord.call(this);
              }
            }
          });
          C.RC4Drop = StreamCipher._createHelper(RC4Drop);
        })();
        return CryptoJS.RC4;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/rabbit.js
  var require_rabbit = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/rabbit.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_enc_base64(), require_md5(), require_evpkdf(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./enc-base64", "./md5", "./evpkdf", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var StreamCipher = C_lib.StreamCipher;
          var C_algo = C.algo;
          var S = [];
          var C_ = [];
          var G = [];
          var Rabbit = C_algo.Rabbit = StreamCipher.extend({
            _doReset: function() {
              var K = this._key.words;
              var iv = this.cfg.iv;
              for (var i = 0; i < 4; i++) {
                K[i] = (K[i] << 8 | K[i] >>> 24) & 16711935 | (K[i] << 24 | K[i] >>> 8) & 4278255360;
              }
              var X = this._X = [
                K[0],
                K[3] << 16 | K[2] >>> 16,
                K[1],
                K[0] << 16 | K[3] >>> 16,
                K[2],
                K[1] << 16 | K[0] >>> 16,
                K[3],
                K[2] << 16 | K[1] >>> 16
              ];
              var C2 = this._C = [
                K[2] << 16 | K[2] >>> 16,
                K[0] & 4294901760 | K[1] & 65535,
                K[3] << 16 | K[3] >>> 16,
                K[1] & 4294901760 | K[2] & 65535,
                K[0] << 16 | K[0] >>> 16,
                K[2] & 4294901760 | K[3] & 65535,
                K[1] << 16 | K[1] >>> 16,
                K[3] & 4294901760 | K[0] & 65535
              ];
              this._b = 0;
              for (var i = 0; i < 4; i++) {
                nextState.call(this);
              }
              for (var i = 0; i < 8; i++) {
                C2[i] ^= X[i + 4 & 7];
              }
              if (iv) {
                var IV = iv.words;
                var IV_0 = IV[0];
                var IV_1 = IV[1];
                var i0 = (IV_0 << 8 | IV_0 >>> 24) & 16711935 | (IV_0 << 24 | IV_0 >>> 8) & 4278255360;
                var i2 = (IV_1 << 8 | IV_1 >>> 24) & 16711935 | (IV_1 << 24 | IV_1 >>> 8) & 4278255360;
                var i1 = i0 >>> 16 | i2 & 4294901760;
                var i3 = i2 << 16 | i0 & 65535;
                C2[0] ^= i0;
                C2[1] ^= i1;
                C2[2] ^= i2;
                C2[3] ^= i3;
                C2[4] ^= i0;
                C2[5] ^= i1;
                C2[6] ^= i2;
                C2[7] ^= i3;
                for (var i = 0; i < 4; i++) {
                  nextState.call(this);
                }
              }
            },
            _doProcessBlock: function(M, offset) {
              var X = this._X;
              nextState.call(this);
              S[0] = X[0] ^ X[5] >>> 16 ^ X[3] << 16;
              S[1] = X[2] ^ X[7] >>> 16 ^ X[5] << 16;
              S[2] = X[4] ^ X[1] >>> 16 ^ X[7] << 16;
              S[3] = X[6] ^ X[3] >>> 16 ^ X[1] << 16;
              for (var i = 0; i < 4; i++) {
                S[i] = (S[i] << 8 | S[i] >>> 24) & 16711935 | (S[i] << 24 | S[i] >>> 8) & 4278255360;
                M[offset + i] ^= S[i];
              }
            },
            blockSize: 128 / 32,
            ivSize: 64 / 32
          });
          function nextState() {
            var X = this._X;
            var C2 = this._C;
            for (var i = 0; i < 8; i++) {
              C_[i] = C2[i];
            }
            C2[0] = C2[0] + 1295307597 + this._b | 0;
            C2[1] = C2[1] + 3545052371 + (C2[0] >>> 0 < C_[0] >>> 0 ? 1 : 0) | 0;
            C2[2] = C2[2] + 886263092 + (C2[1] >>> 0 < C_[1] >>> 0 ? 1 : 0) | 0;
            C2[3] = C2[3] + 1295307597 + (C2[2] >>> 0 < C_[2] >>> 0 ? 1 : 0) | 0;
            C2[4] = C2[4] + 3545052371 + (C2[3] >>> 0 < C_[3] >>> 0 ? 1 : 0) | 0;
            C2[5] = C2[5] + 886263092 + (C2[4] >>> 0 < C_[4] >>> 0 ? 1 : 0) | 0;
            C2[6] = C2[6] + 1295307597 + (C2[5] >>> 0 < C_[5] >>> 0 ? 1 : 0) | 0;
            C2[7] = C2[7] + 3545052371 + (C2[6] >>> 0 < C_[6] >>> 0 ? 1 : 0) | 0;
            this._b = C2[7] >>> 0 < C_[7] >>> 0 ? 1 : 0;
            for (var i = 0; i < 8; i++) {
              var gx = X[i] + C2[i];
              var ga = gx & 65535;
              var gb = gx >>> 16;
              var gh = ((ga * ga >>> 17) + ga * gb >>> 15) + gb * gb;
              var gl = ((gx & 4294901760) * gx | 0) + ((gx & 65535) * gx | 0);
              G[i] = gh ^ gl;
            }
            X[0] = G[0] + (G[7] << 16 | G[7] >>> 16) + (G[6] << 16 | G[6] >>> 16) | 0;
            X[1] = G[1] + (G[0] << 8 | G[0] >>> 24) + G[7] | 0;
            X[2] = G[2] + (G[1] << 16 | G[1] >>> 16) + (G[0] << 16 | G[0] >>> 16) | 0;
            X[3] = G[3] + (G[2] << 8 | G[2] >>> 24) + G[1] | 0;
            X[4] = G[4] + (G[3] << 16 | G[3] >>> 16) + (G[2] << 16 | G[2] >>> 16) | 0;
            X[5] = G[5] + (G[4] << 8 | G[4] >>> 24) + G[3] | 0;
            X[6] = G[6] + (G[5] << 16 | G[5] >>> 16) + (G[4] << 16 | G[4] >>> 16) | 0;
            X[7] = G[7] + (G[6] << 8 | G[6] >>> 24) + G[5] | 0;
          }
          C.Rabbit = StreamCipher._createHelper(Rabbit);
        })();
        return CryptoJS.Rabbit;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/rabbit-legacy.js
  var require_rabbit_legacy = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/rabbit-legacy.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_enc_base64(), require_md5(), require_evpkdf(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./enc-base64", "./md5", "./evpkdf", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var StreamCipher = C_lib.StreamCipher;
          var C_algo = C.algo;
          var S = [];
          var C_ = [];
          var G = [];
          var RabbitLegacy = C_algo.RabbitLegacy = StreamCipher.extend({
            _doReset: function() {
              var K = this._key.words;
              var iv = this.cfg.iv;
              var X = this._X = [
                K[0],
                K[3] << 16 | K[2] >>> 16,
                K[1],
                K[0] << 16 | K[3] >>> 16,
                K[2],
                K[1] << 16 | K[0] >>> 16,
                K[3],
                K[2] << 16 | K[1] >>> 16
              ];
              var C2 = this._C = [
                K[2] << 16 | K[2] >>> 16,
                K[0] & 4294901760 | K[1] & 65535,
                K[3] << 16 | K[3] >>> 16,
                K[1] & 4294901760 | K[2] & 65535,
                K[0] << 16 | K[0] >>> 16,
                K[2] & 4294901760 | K[3] & 65535,
                K[1] << 16 | K[1] >>> 16,
                K[3] & 4294901760 | K[0] & 65535
              ];
              this._b = 0;
              for (var i = 0; i < 4; i++) {
                nextState.call(this);
              }
              for (var i = 0; i < 8; i++) {
                C2[i] ^= X[i + 4 & 7];
              }
              if (iv) {
                var IV = iv.words;
                var IV_0 = IV[0];
                var IV_1 = IV[1];
                var i0 = (IV_0 << 8 | IV_0 >>> 24) & 16711935 | (IV_0 << 24 | IV_0 >>> 8) & 4278255360;
                var i2 = (IV_1 << 8 | IV_1 >>> 24) & 16711935 | (IV_1 << 24 | IV_1 >>> 8) & 4278255360;
                var i1 = i0 >>> 16 | i2 & 4294901760;
                var i3 = i2 << 16 | i0 & 65535;
                C2[0] ^= i0;
                C2[1] ^= i1;
                C2[2] ^= i2;
                C2[3] ^= i3;
                C2[4] ^= i0;
                C2[5] ^= i1;
                C2[6] ^= i2;
                C2[7] ^= i3;
                for (var i = 0; i < 4; i++) {
                  nextState.call(this);
                }
              }
            },
            _doProcessBlock: function(M, offset) {
              var X = this._X;
              nextState.call(this);
              S[0] = X[0] ^ X[5] >>> 16 ^ X[3] << 16;
              S[1] = X[2] ^ X[7] >>> 16 ^ X[5] << 16;
              S[2] = X[4] ^ X[1] >>> 16 ^ X[7] << 16;
              S[3] = X[6] ^ X[3] >>> 16 ^ X[1] << 16;
              for (var i = 0; i < 4; i++) {
                S[i] = (S[i] << 8 | S[i] >>> 24) & 16711935 | (S[i] << 24 | S[i] >>> 8) & 4278255360;
                M[offset + i] ^= S[i];
              }
            },
            blockSize: 128 / 32,
            ivSize: 64 / 32
          });
          function nextState() {
            var X = this._X;
            var C2 = this._C;
            for (var i = 0; i < 8; i++) {
              C_[i] = C2[i];
            }
            C2[0] = C2[0] + 1295307597 + this._b | 0;
            C2[1] = C2[1] + 3545052371 + (C2[0] >>> 0 < C_[0] >>> 0 ? 1 : 0) | 0;
            C2[2] = C2[2] + 886263092 + (C2[1] >>> 0 < C_[1] >>> 0 ? 1 : 0) | 0;
            C2[3] = C2[3] + 1295307597 + (C2[2] >>> 0 < C_[2] >>> 0 ? 1 : 0) | 0;
            C2[4] = C2[4] + 3545052371 + (C2[3] >>> 0 < C_[3] >>> 0 ? 1 : 0) | 0;
            C2[5] = C2[5] + 886263092 + (C2[4] >>> 0 < C_[4] >>> 0 ? 1 : 0) | 0;
            C2[6] = C2[6] + 1295307597 + (C2[5] >>> 0 < C_[5] >>> 0 ? 1 : 0) | 0;
            C2[7] = C2[7] + 3545052371 + (C2[6] >>> 0 < C_[6] >>> 0 ? 1 : 0) | 0;
            this._b = C2[7] >>> 0 < C_[7] >>> 0 ? 1 : 0;
            for (var i = 0; i < 8; i++) {
              var gx = X[i] + C2[i];
              var ga = gx & 65535;
              var gb = gx >>> 16;
              var gh = ((ga * ga >>> 17) + ga * gb >>> 15) + gb * gb;
              var gl = ((gx & 4294901760) * gx | 0) + ((gx & 65535) * gx | 0);
              G[i] = gh ^ gl;
            }
            X[0] = G[0] + (G[7] << 16 | G[7] >>> 16) + (G[6] << 16 | G[6] >>> 16) | 0;
            X[1] = G[1] + (G[0] << 8 | G[0] >>> 24) + G[7] | 0;
            X[2] = G[2] + (G[1] << 16 | G[1] >>> 16) + (G[0] << 16 | G[0] >>> 16) | 0;
            X[3] = G[3] + (G[2] << 8 | G[2] >>> 24) + G[1] | 0;
            X[4] = G[4] + (G[3] << 16 | G[3] >>> 16) + (G[2] << 16 | G[2] >>> 16) | 0;
            X[5] = G[5] + (G[4] << 8 | G[4] >>> 24) + G[3] | 0;
            X[6] = G[6] + (G[5] << 16 | G[5] >>> 16) + (G[4] << 16 | G[4] >>> 16) | 0;
            X[7] = G[7] + (G[6] << 8 | G[6] >>> 24) + G[5] | 0;
          }
          C.RabbitLegacy = StreamCipher._createHelper(RabbitLegacy);
        })();
        return CryptoJS.RabbitLegacy;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/blowfish.js
  var require_blowfish = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/blowfish.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_enc_base64(), require_md5(), require_evpkdf(), require_cipher_core());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./enc-base64", "./md5", "./evpkdf", "./cipher-core"], factory);
        } else {
          factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        (function() {
          var C = CryptoJS;
          var C_lib = C.lib;
          var BlockCipher = C_lib.BlockCipher;
          var C_algo = C.algo;
          const N = 16;
          const ORIG_P = [
            608135816,
            2242054355,
            320440878,
            57701188,
            2752067618,
            698298832,
            137296536,
            3964562569,
            1160258022,
            953160567,
            3193202383,
            887688300,
            3232508343,
            3380367581,
            1065670069,
            3041331479,
            2450970073,
            2306472731
          ];
          const ORIG_S = [
            [
              3509652390,
              2564797868,
              805139163,
              3491422135,
              3101798381,
              1780907670,
              3128725573,
              4046225305,
              614570311,
              3012652279,
              134345442,
              2240740374,
              1667834072,
              1901547113,
              2757295779,
              4103290238,
              227898511,
              1921955416,
              1904987480,
              2182433518,
              2069144605,
              3260701109,
              2620446009,
              720527379,
              3318853667,
              677414384,
              3393288472,
              3101374703,
              2390351024,
              1614419982,
              1822297739,
              2954791486,
              3608508353,
              3174124327,
              2024746970,
              1432378464,
              3864339955,
              2857741204,
              1464375394,
              1676153920,
              1439316330,
              715854006,
              3033291828,
              289532110,
              2706671279,
              2087905683,
              3018724369,
              1668267050,
              732546397,
              1947742710,
              3462151702,
              2609353502,
              2950085171,
              1814351708,
              2050118529,
              680887927,
              999245976,
              1800124847,
              3300911131,
              1713906067,
              1641548236,
              4213287313,
              1216130144,
              1575780402,
              4018429277,
              3917837745,
              3693486850,
              3949271944,
              596196993,
              3549867205,
              258830323,
              2213823033,
              772490370,
              2760122372,
              1774776394,
              2652871518,
              566650946,
              4142492826,
              1728879713,
              2882767088,
              1783734482,
              3629395816,
              2517608232,
              2874225571,
              1861159788,
              326777828,
              3124490320,
              2130389656,
              2716951837,
              967770486,
              1724537150,
              2185432712,
              2364442137,
              1164943284,
              2105845187,
              998989502,
              3765401048,
              2244026483,
              1075463327,
              1455516326,
              1322494562,
              910128902,
              469688178,
              1117454909,
              936433444,
              3490320968,
              3675253459,
              1240580251,
              122909385,
              2157517691,
              634681816,
              4142456567,
              3825094682,
              3061402683,
              2540495037,
              79693498,
              3249098678,
              1084186820,
              1583128258,
              426386531,
              1761308591,
              1047286709,
              322548459,
              995290223,
              1845252383,
              2603652396,
              3431023940,
              2942221577,
              3202600964,
              3727903485,
              1712269319,
              422464435,
              3234572375,
              1170764815,
              3523960633,
              3117677531,
              1434042557,
              442511882,
              3600875718,
              1076654713,
              1738483198,
              4213154764,
              2393238008,
              3677496056,
              1014306527,
              4251020053,
              793779912,
              2902807211,
              842905082,
              4246964064,
              1395751752,
              1040244610,
              2656851899,
              3396308128,
              445077038,
              3742853595,
              3577915638,
              679411651,
              2892444358,
              2354009459,
              1767581616,
              3150600392,
              3791627101,
              3102740896,
              284835224,
              4246832056,
              1258075500,
              768725851,
              2589189241,
              3069724005,
              3532540348,
              1274779536,
              3789419226,
              2764799539,
              1660621633,
              3471099624,
              4011903706,
              913787905,
              3497959166,
              737222580,
              2514213453,
              2928710040,
              3937242737,
              1804850592,
              3499020752,
              2949064160,
              2386320175,
              2390070455,
              2415321851,
              4061277028,
              2290661394,
              2416832540,
              1336762016,
              1754252060,
              3520065937,
              3014181293,
              791618072,
              3188594551,
              3933548030,
              2332172193,
              3852520463,
              3043980520,
              413987798,
              3465142937,
              3030929376,
              4245938359,
              2093235073,
              3534596313,
              375366246,
              2157278981,
              2479649556,
              555357303,
              3870105701,
              2008414854,
              3344188149,
              4221384143,
              3956125452,
              2067696032,
              3594591187,
              2921233993,
              2428461,
              544322398,
              577241275,
              1471733935,
              610547355,
              4027169054,
              1432588573,
              1507829418,
              2025931657,
              3646575487,
              545086370,
              48609733,
              2200306550,
              1653985193,
              298326376,
              1316178497,
              3007786442,
              2064951626,
              458293330,
              2589141269,
              3591329599,
              3164325604,
              727753846,
              2179363840,
              146436021,
              1461446943,
              4069977195,
              705550613,
              3059967265,
              3887724982,
              4281599278,
              3313849956,
              1404054877,
              2845806497,
              146425753,
              1854211946
            ],
            [
              1266315497,
              3048417604,
              3681880366,
              3289982499,
              290971e4,
              1235738493,
              2632868024,
              2414719590,
              3970600049,
              1771706367,
              1449415276,
              3266420449,
              422970021,
              1963543593,
              2690192192,
              3826793022,
              1062508698,
              1531092325,
              1804592342,
              2583117782,
              2714934279,
              4024971509,
              1294809318,
              4028980673,
              1289560198,
              2221992742,
              1669523910,
              35572830,
              157838143,
              1052438473,
              1016535060,
              1802137761,
              1753167236,
              1386275462,
              3080475397,
              2857371447,
              1040679964,
              2145300060,
              2390574316,
              1461121720,
              2956646967,
              4031777805,
              4028374788,
              33600511,
              2920084762,
              1018524850,
              629373528,
              3691585981,
              3515945977,
              2091462646,
              2486323059,
              586499841,
              988145025,
              935516892,
              3367335476,
              2599673255,
              2839830854,
              265290510,
              3972581182,
              2759138881,
              3795373465,
              1005194799,
              847297441,
              406762289,
              1314163512,
              1332590856,
              1866599683,
              4127851711,
              750260880,
              613907577,
              1450815602,
              3165620655,
              3734664991,
              3650291728,
              3012275730,
              3704569646,
              1427272223,
              778793252,
              1343938022,
              2676280711,
              2052605720,
              1946737175,
              3164576444,
              3914038668,
              3967478842,
              3682934266,
              1661551462,
              3294938066,
              4011595847,
              840292616,
              3712170807,
              616741398,
              312560963,
              711312465,
              1351876610,
              322626781,
              1910503582,
              271666773,
              2175563734,
              1594956187,
              70604529,
              3617834859,
              1007753275,
              1495573769,
              4069517037,
              2549218298,
              2663038764,
              504708206,
              2263041392,
              3941167025,
              2249088522,
              1514023603,
              1998579484,
              1312622330,
              694541497,
              2582060303,
              2151582166,
              1382467621,
              776784248,
              2618340202,
              3323268794,
              2497899128,
              2784771155,
              503983604,
              4076293799,
              907881277,
              423175695,
              432175456,
              1378068232,
              4145222326,
              3954048622,
              3938656102,
              3820766613,
              2793130115,
              2977904593,
              26017576,
              3274890735,
              3194772133,
              1700274565,
              1756076034,
              4006520079,
              3677328699,
              720338349,
              1533947780,
              354530856,
              688349552,
              3973924725,
              1637815568,
              332179504,
              3949051286,
              53804574,
              2852348879,
              3044236432,
              1282449977,
              3583942155,
              3416972820,
              4006381244,
              1617046695,
              2628476075,
              3002303598,
              1686838959,
              431878346,
              2686675385,
              1700445008,
              1080580658,
              1009431731,
              832498133,
              3223435511,
              2605976345,
              2271191193,
              2516031870,
              1648197032,
              4164389018,
              2548247927,
              300782431,
              375919233,
              238389289,
              3353747414,
              2531188641,
              2019080857,
              1475708069,
              455242339,
              2609103871,
              448939670,
              3451063019,
              1395535956,
              2413381860,
              1841049896,
              1491858159,
              885456874,
              4264095073,
              4001119347,
              1565136089,
              3898914787,
              1108368660,
              540939232,
              1173283510,
              2745871338,
              3681308437,
              4207628240,
              3343053890,
              4016749493,
              1699691293,
              1103962373,
              3625875870,
              2256883143,
              3830138730,
              1031889488,
              3479347698,
              1535977030,
              4236805024,
              3251091107,
              2132092099,
              1774941330,
              1199868427,
              1452454533,
              157007616,
              2904115357,
              342012276,
              595725824,
              1480756522,
              206960106,
              497939518,
              591360097,
              863170706,
              2375253569,
              3596610801,
              1814182875,
              2094937945,
              3421402208,
              1082520231,
              3463918190,
              2785509508,
              435703966,
              3908032597,
              1641649973,
              2842273706,
              3305899714,
              1510255612,
              2148256476,
              2655287854,
              3276092548,
              4258621189,
              236887753,
              3681803219,
              274041037,
              1734335097,
              3815195456,
              3317970021,
              1899903192,
              1026095262,
              4050517792,
              356393447,
              2410691914,
              3873677099,
              3682840055
            ],
            [
              3913112168,
              2491498743,
              4132185628,
              2489919796,
              1091903735,
              1979897079,
              3170134830,
              3567386728,
              3557303409,
              857797738,
              1136121015,
              1342202287,
              507115054,
              2535736646,
              337727348,
              3213592640,
              1301675037,
              2528481711,
              1895095763,
              1721773893,
              3216771564,
              62756741,
              2142006736,
              835421444,
              2531993523,
              1442658625,
              3659876326,
              2882144922,
              676362277,
              1392781812,
              170690266,
              3921047035,
              1759253602,
              3611846912,
              1745797284,
              664899054,
              1329594018,
              3901205900,
              3045908486,
              2062866102,
              2865634940,
              3543621612,
              3464012697,
              1080764994,
              553557557,
              3656615353,
              3996768171,
              991055499,
              499776247,
              1265440854,
              648242737,
              3940784050,
              980351604,
              3713745714,
              1749149687,
              3396870395,
              4211799374,
              3640570775,
              1161844396,
              3125318951,
              1431517754,
              545492359,
              4268468663,
              3499529547,
              1437099964,
              2702547544,
              3433638243,
              2581715763,
              2787789398,
              1060185593,
              1593081372,
              2418618748,
              4260947970,
              69676912,
              2159744348,
              86519011,
              2512459080,
              3838209314,
              1220612927,
              3339683548,
              133810670,
              1090789135,
              1078426020,
              1569222167,
              845107691,
              3583754449,
              4072456591,
              1091646820,
              628848692,
              1613405280,
              3757631651,
              526609435,
              236106946,
              48312990,
              2942717905,
              3402727701,
              1797494240,
              859738849,
              992217954,
              4005476642,
              2243076622,
              3870952857,
              3732016268,
              765654824,
              3490871365,
              2511836413,
              1685915746,
              3888969200,
              1414112111,
              2273134842,
              3281911079,
              4080962846,
              172450625,
              2569994100,
              980381355,
              4109958455,
              2819808352,
              2716589560,
              2568741196,
              3681446669,
              3329971472,
              1835478071,
              660984891,
              3704678404,
              4045999559,
              3422617507,
              3040415634,
              1762651403,
              1719377915,
              3470491036,
              2693910283,
              3642056355,
              3138596744,
              1364962596,
              2073328063,
              1983633131,
              926494387,
              3423689081,
              2150032023,
              4096667949,
              1749200295,
              3328846651,
              309677260,
              2016342300,
              1779581495,
              3079819751,
              111262694,
              1274766160,
              443224088,
              298511866,
              1025883608,
              3806446537,
              1145181785,
              168956806,
              3641502830,
              3584813610,
              1689216846,
              3666258015,
              3200248200,
              1692713982,
              2646376535,
              4042768518,
              1618508792,
              1610833997,
              3523052358,
              4130873264,
              2001055236,
              3610705100,
              2202168115,
              4028541809,
              2961195399,
              1006657119,
              2006996926,
              3186142756,
              1430667929,
              3210227297,
              1314452623,
              4074634658,
              4101304120,
              2273951170,
              1399257539,
              3367210612,
              3027628629,
              1190975929,
              2062231137,
              2333990788,
              2221543033,
              2438960610,
              1181637006,
              548689776,
              2362791313,
              3372408396,
              3104550113,
              3145860560,
              296247880,
              1970579870,
              3078560182,
              3769228297,
              1714227617,
              3291629107,
              3898220290,
              166772364,
              1251581989,
              493813264,
              448347421,
              195405023,
              2709975567,
              677966185,
              3703036547,
              1463355134,
              2715995803,
              1338867538,
              1343315457,
              2802222074,
              2684532164,
              233230375,
              2599980071,
              2000651841,
              3277868038,
              1638401717,
              4028070440,
              3237316320,
              6314154,
              819756386,
              300326615,
              590932579,
              1405279636,
              3267499572,
              3150704214,
              2428286686,
              3959192993,
              3461946742,
              1862657033,
              1266418056,
              963775037,
              2089974820,
              2263052895,
              1917689273,
              448879540,
              3550394620,
              3981727096,
              150775221,
              3627908307,
              1303187396,
              508620638,
              2975983352,
              2726630617,
              1817252668,
              1876281319,
              1457606340,
              908771278,
              3720792119,
              3617206836,
              2455994898,
              1729034894,
              1080033504
            ],
            [
              976866871,
              3556439503,
              2881648439,
              1522871579,
              1555064734,
              1336096578,
              3548522304,
              2579274686,
              3574697629,
              3205460757,
              3593280638,
              3338716283,
              3079412587,
              564236357,
              2993598910,
              1781952180,
              1464380207,
              3163844217,
              3332601554,
              1699332808,
              1393555694,
              1183702653,
              3581086237,
              1288719814,
              691649499,
              2847557200,
              2895455976,
              3193889540,
              2717570544,
              1781354906,
              1676643554,
              2592534050,
              3230253752,
              1126444790,
              2770207658,
              2633158820,
              2210423226,
              2615765581,
              2414155088,
              3127139286,
              673620729,
              2805611233,
              1269405062,
              4015350505,
              3341807571,
              4149409754,
              1057255273,
              2012875353,
              2162469141,
              2276492801,
              2601117357,
              993977747,
              3918593370,
              2654263191,
              753973209,
              36408145,
              2530585658,
              25011837,
              3520020182,
              2088578344,
              530523599,
              2918365339,
              1524020338,
              1518925132,
              3760827505,
              3759777254,
              1202760957,
              3985898139,
              3906192525,
              674977740,
              4174734889,
              2031300136,
              2019492241,
              3983892565,
              4153806404,
              3822280332,
              352677332,
              2297720250,
              60907813,
              90501309,
              3286998549,
              1016092578,
              2535922412,
              2839152426,
              457141659,
              509813237,
              4120667899,
              652014361,
              1966332200,
              2975202805,
              55981186,
              2327461051,
              676427537,
              3255491064,
              2882294119,
              3433927263,
              1307055953,
              942726286,
              933058658,
              2468411793,
              3933900994,
              4215176142,
              1361170020,
              2001714738,
              2830558078,
              3274259782,
              1222529897,
              1679025792,
              2729314320,
              3714953764,
              1770335741,
              151462246,
              3013232138,
              1682292957,
              1483529935,
              471910574,
              1539241949,
              458788160,
              3436315007,
              1807016891,
              3718408830,
              978976581,
              1043663428,
              3165965781,
              1927990952,
              4200891579,
              2372276910,
              3208408903,
              3533431907,
              1412390302,
              2931980059,
              4132332400,
              1947078029,
              3881505623,
              4168226417,
              2941484381,
              1077988104,
              1320477388,
              886195818,
              18198404,
              3786409e3,
              2509781533,
              112762804,
              3463356488,
              1866414978,
              891333506,
              18488651,
              661792760,
              1628790961,
              3885187036,
              3141171499,
              876946877,
              2693282273,
              1372485963,
              791857591,
              2686433993,
              3759982718,
              3167212022,
              3472953795,
              2716379847,
              445679433,
              3561995674,
              3504004811,
              3574258232,
              54117162,
              3331405415,
              2381918588,
              3769707343,
              4154350007,
              1140177722,
              4074052095,
              668550556,
              3214352940,
              367459370,
              261225585,
              2610173221,
              4209349473,
              3468074219,
              3265815641,
              314222801,
              3066103646,
              3808782860,
              282218597,
              3406013506,
              3773591054,
              379116347,
              1285071038,
              846784868,
              2669647154,
              3771962079,
              3550491691,
              2305946142,
              453669953,
              1268987020,
              3317592352,
              3279303384,
              3744833421,
              2610507566,
              3859509063,
              266596637,
              3847019092,
              517658769,
              3462560207,
              3443424879,
              370717030,
              4247526661,
              2224018117,
              4143653529,
              4112773975,
              2788324899,
              2477274417,
              1456262402,
              2901442914,
              1517677493,
              1846949527,
              2295493580,
              3734397586,
              2176403920,
              1280348187,
              1908823572,
              3871786941,
              846861322,
              1172426758,
              3287448474,
              3383383037,
              1655181056,
              3139813346,
              901632758,
              1897031941,
              2986607138,
              3066810236,
              3447102507,
              1393639104,
              373351379,
              950779232,
              625454576,
              3124240540,
              4148612726,
              2007998917,
              544563296,
              2244738638,
              2330496472,
              2058025392,
              1291430526,
              424198748,
              50039436,
              29584100,
              3605783033,
              2429876329,
              2791104160,
              1057563949,
              3255363231,
              3075367218,
              3463963227,
              1469046755,
              985887462
            ]
          ];
          var BLOWFISH_CTX = {
            pbox: [],
            sbox: []
          };
          function F(ctx, x) {
            let a = x >> 24 & 255;
            let b = x >> 16 & 255;
            let c = x >> 8 & 255;
            let d = x & 255;
            let y = ctx.sbox[0][a] + ctx.sbox[1][b];
            y = y ^ ctx.sbox[2][c];
            y = y + ctx.sbox[3][d];
            return y;
          }
          function BlowFish_Encrypt(ctx, left, right) {
            let Xl = left;
            let Xr = right;
            let temp;
            for (let i = 0; i < N; ++i) {
              Xl = Xl ^ ctx.pbox[i];
              Xr = F(ctx, Xl) ^ Xr;
              temp = Xl;
              Xl = Xr;
              Xr = temp;
            }
            temp = Xl;
            Xl = Xr;
            Xr = temp;
            Xr = Xr ^ ctx.pbox[N];
            Xl = Xl ^ ctx.pbox[N + 1];
            return { left: Xl, right: Xr };
          }
          function BlowFish_Decrypt(ctx, left, right) {
            let Xl = left;
            let Xr = right;
            let temp;
            for (let i = N + 1; i > 1; --i) {
              Xl = Xl ^ ctx.pbox[i];
              Xr = F(ctx, Xl) ^ Xr;
              temp = Xl;
              Xl = Xr;
              Xr = temp;
            }
            temp = Xl;
            Xl = Xr;
            Xr = temp;
            Xr = Xr ^ ctx.pbox[1];
            Xl = Xl ^ ctx.pbox[0];
            return { left: Xl, right: Xr };
          }
          function BlowFishInit(ctx, key, keysize) {
            for (let Row = 0; Row < 4; Row++) {
              ctx.sbox[Row] = [];
              for (let Col = 0; Col < 256; Col++) {
                ctx.sbox[Row][Col] = ORIG_S[Row][Col];
              }
            }
            let keyIndex = 0;
            for (let index = 0; index < N + 2; index++) {
              ctx.pbox[index] = ORIG_P[index] ^ key[keyIndex];
              keyIndex++;
              if (keyIndex >= keysize) {
                keyIndex = 0;
              }
            }
            let Data1 = 0;
            let Data2 = 0;
            let res = 0;
            for (let i = 0; i < N + 2; i += 2) {
              res = BlowFish_Encrypt(ctx, Data1, Data2);
              Data1 = res.left;
              Data2 = res.right;
              ctx.pbox[i] = Data1;
              ctx.pbox[i + 1] = Data2;
            }
            for (let i = 0; i < 4; i++) {
              for (let j = 0; j < 256; j += 2) {
                res = BlowFish_Encrypt(ctx, Data1, Data2);
                Data1 = res.left;
                Data2 = res.right;
                ctx.sbox[i][j] = Data1;
                ctx.sbox[i][j + 1] = Data2;
              }
            }
            return true;
          }
          var Blowfish = C_algo.Blowfish = BlockCipher.extend({
            _doReset: function() {
              if (this._keyPriorReset === this._key) {
                return;
              }
              var key = this._keyPriorReset = this._key;
              var keyWords = key.words;
              var keySize = key.sigBytes / 4;
              BlowFishInit(BLOWFISH_CTX, keyWords, keySize);
            },
            encryptBlock: function(M, offset) {
              var res = BlowFish_Encrypt(BLOWFISH_CTX, M[offset], M[offset + 1]);
              M[offset] = res.left;
              M[offset + 1] = res.right;
            },
            decryptBlock: function(M, offset) {
              var res = BlowFish_Decrypt(BLOWFISH_CTX, M[offset], M[offset + 1]);
              M[offset] = res.left;
              M[offset + 1] = res.right;
            },
            blockSize: 64 / 32,
            keySize: 128 / 32,
            ivSize: 64 / 32
          });
          C.Blowfish = BlockCipher._createHelper(Blowfish);
        })();
        return CryptoJS.Blowfish;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/index.js
  var require_crypto_js = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/node_modules/crypto-js/index.js"(exports, module) {
      (function(root, factory, undef) {
        if (typeof exports === "object") {
          module.exports = exports = factory(require_core(), require_x64_core(), require_lib_typedarrays(), require_enc_utf16(), require_enc_base64(), require_enc_base64url(), require_md5(), require_sha1(), require_sha256(), require_sha224(), require_sha512(), require_sha384(), require_sha3(), require_ripemd160(), require_hmac(), require_pbkdf2(), require_evpkdf(), require_cipher_core(), require_mode_cfb(), require_mode_ctr(), require_mode_ctr_gladman(), require_mode_ofb(), require_mode_ecb(), require_pad_ansix923(), require_pad_iso10126(), require_pad_iso97971(), require_pad_zeropadding(), require_pad_nopadding(), require_format_hex(), require_aes(), require_tripledes(), require_rc4(), require_rabbit(), require_rabbit_legacy(), require_blowfish());
        } else if (typeof define === "function" && define.amd) {
          define(["./core", "./x64-core", "./lib-typedarrays", "./enc-utf16", "./enc-base64", "./enc-base64url", "./md5", "./sha1", "./sha256", "./sha224", "./sha512", "./sha384", "./sha3", "./ripemd160", "./hmac", "./pbkdf2", "./evpkdf", "./cipher-core", "./mode-cfb", "./mode-ctr", "./mode-ctr-gladman", "./mode-ofb", "./mode-ecb", "./pad-ansix923", "./pad-iso10126", "./pad-iso97971", "./pad-zeropadding", "./pad-nopadding", "./format-hex", "./aes", "./tripledes", "./rc4", "./rabbit", "./rabbit-legacy", "./blowfish"], factory);
        } else {
          root.CryptoJS = factory(root.CryptoJS);
        }
      })(exports, function(CryptoJS) {
        return CryptoJS;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/crypto.cjs
  var require_crypto = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/crypto.cjs"(exports, module) {
      var { Buffer: Buffer2 } = require_buffer();
      var C = require_crypto_js();
      function words(bytes2) {
        return C.lib.WordArray.create(new Uint8Array(bytes2));
      }
      function bytes(value) {
        return Buffer2.from(value.toString(C.enc.Hex), "hex");
      }
      function hash(name, input) {
        return bytes((name === "md5" ? C.MD5 : C.SHA512)(words(Buffer2.from(input))));
      }
      function randomBytes(n) {
        const b = Buffer2.alloc(n);
        for (let i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256);
        return b;
      }
      function aes(input, key, iv, decrypt = false) {
        const opts = { iv: words(iv), mode: C.mode.CBC, padding: C.pad.NoPadding };
        if (decrypt) return bytes(C.AES.decrypt({ ciphertext: words(input) }, words(key), opts));
        return bytes(C.AES.encrypt(words(input), words(key), opts).ciphertext);
      }
      module.exports = { Buffer: Buffer2, hash, randomBytes, aes, createHash(name) {
        let chunks = [];
        return { update(v) {
          chunks.push(Buffer2.from(v));
          return this;
        }, digest(encoding) {
          const b = hash(name, Buffer2.concat(chunks));
          return encoding ? b.toString(encoding) : b;
        } };
      } };
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/fflate.js
  var require_fflate = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/fflate.js"(exports, module) {
      !(function(f) {
        typeof module != "undefined" && typeof exports == "object" ? module.exports = f() : typeof define != "undefined" && define.amd ? define(f) : (typeof self != "undefined" ? self : this).fflate = f();
      })(function() {
        var _e = {};
        "use strict";
        var t = (typeof module != "undefined" && typeof exports == "object" ? function(_f) {
          "use strict";
          var e2, t2 = ";var __w=require('worker_threads');__w.parentPort.on('message',function(m){onmessage({data:m})}),postMessage=function(m,t){__w.parentPort.postMessage(m,t)},close=process.exit;self=global";
          try {
            e2 = __require("worker_threads").Worker;
          } catch (e3) {
          }
          exports.default = e2 ? function(r2, n2, o2, a2, s2) {
            var u2 = false, i2 = new e2(r2 + t2, { eval: true }).on("error", (function(e3) {
              return s2(e3, null);
            })).on("message", (function(e3) {
              return s2(null, e3);
            })).on("exit", (function(e3) {
              e3 && !u2 && s2(Error("exited with code " + e3), null);
            }));
            return i2.postMessage(o2, a2), i2.terminate = function() {
              return u2 = true, e2.prototype.terminate.call(i2);
            }, i2;
          } : function(e3, t3, r2, n2, o2) {
            setImmediate((function() {
              return o2(Error("async operations unsupported - update to Node 12+ (or Node 10-11 with the --experimental-worker CLI flag)"), null);
            }));
            var a2 = function() {
            };
            return { terminate: a2, postMessage: a2 };
          };
          return _f;
        } : function(_f) {
          "use strict";
          var e2 = {};
          _f.default = function(r2, t2, s2, a2, n2) {
            var o2 = new Worker(e2[t2] || (e2[t2] = URL.createObjectURL(new Blob([r2 + ';addEventListener("error",function(e){e=e.error;postMessage({$e$:[e.message,e.code,e.stack]})})'], { type: "text/javascript" }))));
            return o2.onmessage = function(e3) {
              var r3 = e3.data, t3 = r3.$e$;
              if (t3) {
                var s3 = Error(t3[0]);
                s3.code = t3[1], s3.stack = t3[2], n2(s3, null);
              } else n2(null, r3);
            }, o2.postMessage(s2, a2), o2;
          };
          return _f;
        })({}), n = Uint8Array, r = Uint16Array, e = Int32Array, i = new n([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0]), o = new n([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0, 0]), s = new n([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]), a = function(t2, n2) {
          for (var i2 = new r(31), o2 = 0; o2 < 31; ++o2) i2[o2] = n2 += 1 << t2[o2 - 1];
          var s2 = new e(i2[30]);
          for (o2 = 1; o2 < 30; ++o2) for (var a2 = i2[o2]; a2 < i2[o2 + 1]; ++a2) s2[a2] = a2 - i2[o2] << 5 | o2;
          return { b: i2, r: s2 };
        }, u = a(i, 2), h = u.b, f = u.r;
        h[28] = 258, f[258] = 28;
        for (var l = a(o, 0), c = l.b, p = l.r, v = new r(32768), d = 0; d < 32768; ++d) {
          var g = (43690 & d) >> 1 | (21845 & d) << 1;
          v[d] = ((65280 & (g = (61680 & (g = (52428 & g) >> 2 | (13107 & g) << 2)) >> 4 | (3855 & g) << 4)) >> 8 | (255 & g) << 8) >> 1;
        }
        var y = function(t2, n2, e2) {
          for (var i2 = t2.length, o2 = 0, s2 = new r(n2); o2 < i2; ++o2) t2[o2] && ++s2[t2[o2] - 1];
          var a2, u2 = new r(n2);
          for (o2 = 1; o2 < n2; ++o2) u2[o2] = u2[o2 - 1] + s2[o2 - 1] << 1;
          if (e2) {
            a2 = new r(1 << n2);
            var h2 = 15 - n2;
            for (o2 = 0; o2 < i2; ++o2) if (t2[o2]) for (var f2 = o2 << 4 | t2[o2], l2 = n2 - t2[o2], c2 = u2[t2[o2] - 1]++ << l2, p2 = c2 | (1 << l2) - 1; c2 <= p2; ++c2) a2[v[c2] >> h2] = f2;
          } else for (a2 = new r(i2), o2 = 0; o2 < i2; ++o2) t2[o2] && (a2[o2] = v[u2[t2[o2] - 1]++] >> 15 - t2[o2]);
          return a2;
        }, m = new n(288);
        for (d = 0; d < 144; ++d) m[d] = 8;
        for (d = 144; d < 256; ++d) m[d] = 9;
        for (d = 256; d < 280; ++d) m[d] = 7;
        for (d = 280; d < 288; ++d) m[d] = 8;
        var b = new n(32);
        for (d = 0; d < 32; ++d) b[d] = 5;
        var w = y(m, 9, 0), x = y(m, 9, 1), z = y(b, 5, 0), k = y(b, 5, 1), M = function(t2) {
          for (var n2 = t2[0], r2 = 1; r2 < t2.length; ++r2) t2[r2] > n2 && (n2 = t2[r2]);
          return n2;
        }, S = function(t2, n2, r2) {
          var e2 = n2 / 8 | 0;
          return (t2[e2] | t2[e2 + 1] << 8) >> (7 & n2) & r2;
        }, A = function(t2, n2) {
          var r2 = n2 / 8 | 0;
          return (t2[r2] | t2[r2 + 1] << 8 | t2[r2 + 2] << 16) >> (7 & n2);
        }, T = function(t2) {
          return (t2 + 7) / 8 | 0;
        }, D = function(t2, r2, e2) {
          return (null == r2 || r2 < 0) && (r2 = 0), (null == e2 || e2 > t2.length) && (e2 = t2.length), new n(t2.subarray(r2, e2));
        };
        _e.FlateErrorCode = { UnexpectedEOF: 0, InvalidBlockType: 1, InvalidLengthLiteral: 2, InvalidDistance: 3, StreamFinished: 4, NoStreamHandler: 5, InvalidHeader: 6, NoCallback: 7, InvalidUTF8: 8, ExtraFieldTooLong: 9, InvalidDate: 10, FilenameTooLong: 11, StreamFinishing: 12, InvalidZipData: 13, UnknownCompressionMethod: 14 };
        var C = ["unexpected EOF", "invalid block type", "invalid length/literal", "invalid distance", "stream finished", "no stream handler", , "no callback", "invalid UTF-8 data", "extra field too long", "date not in range 1980-2099", "filename too long", "stream finishing", "invalid zip data"], I = function(t2, n2, r2) {
          var e2 = Error(n2 || C[t2]);
          if (e2.code = t2, Error.captureStackTrace && Error.captureStackTrace(e2, I), !r2) throw e2;
          return e2;
        }, U = function(t2, r2, e2, a2) {
          var u2 = t2.length, f2 = a2 ? a2.length : 0;
          if (!u2 || r2.f && !r2.l) return e2 || new n(0);
          var l2 = !e2, p2 = l2 || 2 != r2.i, v2 = r2.i;
          l2 && (e2 = new n(3 * u2));
          var d2 = function(t3) {
            var r3 = e2.length;
            if (t3 > r3) {
              var i2 = new n(Math.max(2 * r3, t3));
              i2.set(e2), e2 = i2;
            }
          }, g2 = r2.f || 0, m2 = r2.p || 0, b2 = r2.b || 0, w2 = r2.l, z2 = r2.d, C2 = r2.m, U2 = r2.n, F2 = 8 * u2;
          do {
            if (!w2) {
              g2 = S(t2, m2, 1);
              var E2 = S(t2, m2 + 1, 3);
              if (m2 += 3, !E2) {
                var Z2 = t2[(J2 = T(m2) + 4) - 4] | t2[J2 - 3] << 8, q2 = J2 + Z2;
                if (q2 > u2) {
                  v2 && I(0);
                  break;
                }
                p2 && d2(b2 + Z2), e2.set(t2.subarray(J2, q2), b2), r2.b = b2 += Z2, r2.p = m2 = 8 * q2, r2.f = g2;
                continue;
              }
              if (1 == E2) w2 = x, z2 = k, C2 = 9, U2 = 5;
              else if (2 == E2) {
                var O2 = S(t2, m2, 31) + 257, G2 = S(t2, m2 + 10, 15) + 4, L2 = O2 + S(t2, m2 + 5, 31) + 1;
                m2 += 14;
                for (var H2 = new n(L2), j2 = new n(19), N2 = 0; N2 < G2; ++N2) j2[s[N2]] = S(t2, m2 + 3 * N2, 7);
                m2 += 3 * G2;
                var P2 = M(j2), B2 = (1 << P2) - 1, Y2 = y(j2, P2, 1);
                for (N2 = 0; N2 < L2; ) {
                  var J2, K2 = Y2[S(t2, m2, B2)];
                  if (m2 += 15 & K2, (J2 = K2 >> 4) < 16) H2[N2++] = J2;
                  else {
                    var Q2 = 0, R2 = 0;
                    for (16 == J2 ? (R2 = 3 + S(t2, m2, 3), m2 += 2, Q2 = H2[N2 - 1]) : 17 == J2 ? (R2 = 3 + S(t2, m2, 7), m2 += 3) : 18 == J2 && (R2 = 11 + S(t2, m2, 127), m2 += 7); R2--; ) H2[N2++] = Q2;
                  }
                }
                var V2 = H2.subarray(0, O2), W2 = H2.subarray(O2);
                C2 = M(V2), U2 = M(W2), w2 = y(V2, C2, 1), z2 = y(W2, U2, 1);
              } else I(1);
              if (m2 > F2) {
                v2 && I(0);
                break;
              }
            }
            p2 && d2(b2 + 131072);
            for (var X2 = (1 << C2) - 1, $2 = (1 << U2) - 1, _2 = m2; ; _2 = m2) {
              var tt2 = (Q2 = w2[A(t2, m2) & X2]) >> 4;
              if ((m2 += 15 & Q2) > F2) {
                v2 && I(0);
                break;
              }
              if (Q2 || I(2), tt2 < 256) e2[b2++] = tt2;
              else {
                if (256 == tt2) {
                  _2 = m2, w2 = null;
                  break;
                }
                var nt2 = tt2 - 254;
                tt2 > 264 && (nt2 = S(t2, m2, (1 << (it2 = i[N2 = tt2 - 257])) - 1) + h[N2], m2 += it2);
                var rt2 = z2[A(t2, m2) & $2], et2 = rt2 >> 4;
                if (rt2 || I(3), m2 += 15 & rt2, W2 = c[et2], et2 > 3) {
                  var it2 = o[et2];
                  W2 += A(t2, m2) & (1 << it2) - 1, m2 += it2;
                }
                if (m2 > F2) {
                  v2 && I(0);
                  break;
                }
                p2 && d2(b2 + 131072);
                var ot2 = b2 + nt2;
                if (b2 < W2) {
                  var st2 = f2 - W2, at2 = Math.min(W2, ot2);
                  for (st2 + b2 < 0 && I(3); b2 < at2; ++b2) e2[b2] = a2[st2 + b2];
                }
                for (; b2 < ot2; ++b2) e2[b2] = e2[b2 - W2];
              }
            }
            r2.l = w2, r2.p = _2, r2.b = b2, r2.f = g2, w2 && (g2 = 1, r2.m = C2, r2.d = z2, r2.n = U2);
          } while (!g2);
          return b2 != e2.length && l2 ? D(e2, 0, b2) : e2.subarray(0, b2);
        }, F = function(t2, n2, r2) {
          var e2 = n2 / 8 | 0;
          t2[e2] |= r2 <<= 7 & n2, t2[e2 + 1] |= r2 >> 8;
        }, E = function(t2, n2, r2) {
          var e2 = n2 / 8 | 0;
          t2[e2] |= r2 <<= 7 & n2, t2[e2 + 1] |= r2 >> 8, t2[e2 + 2] |= r2 >> 16;
        }, Z = function(t2, e2) {
          for (var i2 = [], o2 = 0; o2 < t2.length; ++o2) t2[o2] && i2.push({ s: o2, f: t2[o2] });
          var s2 = i2.length, a2 = i2.slice();
          if (!s2) return { t: N, l: 0 };
          if (1 == s2) {
            var u2 = new n(i2[0].s + 1);
            return u2[i2[0].s] = 1, { t: u2, l: 1 };
          }
          i2.sort((function(t3, n2) {
            return t3.f - n2.f;
          })), i2.push({ s: -1, f: 25001 });
          var h2 = i2[0], f2 = i2[1], l2 = 0, c2 = 1, p2 = 2;
          for (i2[0] = { s: -1, f: h2.f + f2.f, l: h2, r: f2 }; c2 != s2 - 1; ) h2 = i2[i2[l2].f < i2[p2].f ? l2++ : p2++], f2 = i2[l2 != c2 && i2[l2].f < i2[p2].f ? l2++ : p2++], i2[c2++] = { s: -1, f: h2.f + f2.f, l: h2, r: f2 };
          var v2 = a2[0].s;
          for (o2 = 1; o2 < s2; ++o2) a2[o2].s > v2 && (v2 = a2[o2].s);
          var d2 = new r(v2 + 1), g2 = q(i2[c2 - 1], d2, 0);
          if (g2 > e2) {
            o2 = 0;
            var y2 = 0, m2 = g2 - e2, b2 = 1 << m2;
            for (a2.sort((function(t3, n2) {
              return d2[n2.s] - d2[t3.s] || t3.f - n2.f;
            })); o2 < s2; ++o2) {
              var w2 = a2[o2].s;
              if (!(d2[w2] > e2)) break;
              y2 += b2 - (1 << g2 - d2[w2]), d2[w2] = e2;
            }
            for (y2 >>= m2; y2 > 0; ) {
              var x2 = a2[o2].s;
              d2[x2] < e2 ? y2 -= 1 << e2 - d2[x2]++ - 1 : ++o2;
            }
            for (; o2 >= 0 && y2; --o2) {
              var z2 = a2[o2].s;
              d2[z2] == e2 && (--d2[z2], ++y2);
            }
            g2 = e2;
          }
          return { t: new n(d2), l: g2 };
        }, q = function(t2, n2, r2) {
          return -1 == t2.s ? Math.max(q(t2.l, n2, r2 + 1), q(t2.r, n2, r2 + 1)) : n2[t2.s] = r2;
        }, O = function(t2) {
          for (var n2 = t2.length; n2 && !t2[--n2]; ) ;
          for (var e2 = new r(++n2), i2 = 0, o2 = t2[0], s2 = 1, a2 = function(t3) {
            e2[i2++] = t3;
          }, u2 = 1; u2 <= n2; ++u2) if (t2[u2] == o2 && u2 != n2) ++s2;
          else {
            if (!o2 && s2 > 2) {
              for (; s2 > 138; s2 -= 138) a2(32754);
              s2 > 2 && (a2(s2 > 10 ? s2 - 11 << 5 | 28690 : s2 - 3 << 5 | 12305), s2 = 0);
            } else if (s2 > 3) {
              for (a2(o2), --s2; s2 > 6; s2 -= 6) a2(8304);
              s2 > 2 && (a2(s2 - 3 << 5 | 8208), s2 = 0);
            }
            for (; s2--; ) a2(o2);
            s2 = 1, o2 = t2[u2];
          }
          return { c: e2.subarray(0, i2), n: n2 };
        }, G = function(t2, n2) {
          for (var r2 = 0, e2 = 0; e2 < n2.length; ++e2) r2 += t2[e2] * n2[e2];
          return r2;
        }, L = function(t2, n2, r2) {
          var e2 = r2.length, i2 = T(n2 + 2);
          t2[i2] = 255 & e2, t2[i2 + 1] = e2 >> 8, t2[i2 + 2] = 255 ^ t2[i2], t2[i2 + 3] = 255 ^ t2[i2 + 1];
          for (var o2 = 0; o2 < e2; ++o2) t2[i2 + o2 + 4] = r2[o2];
          return 8 * (i2 + 4 + e2);
        }, H = function(t2, n2, e2, a2, u2, h2, f2, l2, c2, p2, v2) {
          F(n2, v2++, e2), ++u2[256];
          for (var d2 = Z(u2, 15), g2 = d2.t, x2 = d2.l, k2 = Z(h2, 15), M2 = k2.t, S2 = k2.l, A2 = O(g2), T2 = A2.c, D2 = A2.n, C2 = O(M2), I2 = C2.c, U2 = C2.n, q2 = new r(19), H2 = 0; H2 < T2.length; ++H2) ++q2[31 & T2[H2]];
          for (H2 = 0; H2 < I2.length; ++H2) ++q2[31 & I2[H2]];
          for (var j2 = Z(q2, 7), N2 = j2.t, P2 = j2.l, B2 = 19; B2 > 4 && !N2[s[B2 - 1]]; --B2) ;
          var Y2, J2, K2, Q2, R2 = p2 + 5 << 3, V2 = G(u2, m) + G(h2, b) + f2, W2 = G(u2, g2) + G(h2, M2) + f2 + 14 + 3 * B2 + G(q2, N2) + 2 * q2[16] + 3 * q2[17] + 7 * q2[18];
          if (c2 >= 0 && R2 <= V2 && R2 <= W2) return L(n2, v2, t2.subarray(c2, c2 + p2));
          if (F(n2, v2, 1 + (W2 < V2)), v2 += 2, W2 < V2) {
            Y2 = y(g2, x2, 0), J2 = g2, K2 = y(M2, S2, 0), Q2 = M2;
            var X2 = y(N2, P2, 0);
            for (F(n2, v2, D2 - 257), F(n2, v2 + 5, U2 - 1), F(n2, v2 + 10, B2 - 4), v2 += 14, H2 = 0; H2 < B2; ++H2) F(n2, v2 + 3 * H2, N2[s[H2]]);
            v2 += 3 * B2;
            for (var $2 = [T2, I2], _2 = 0; _2 < 2; ++_2) {
              var tt2 = $2[_2];
              for (H2 = 0; H2 < tt2.length; ++H2) F(n2, v2, X2[rt2 = 31 & tt2[H2]]), v2 += N2[rt2], rt2 > 15 && (F(n2, v2, tt2[H2] >> 5 & 127), v2 += tt2[H2] >> 12);
            }
          } else Y2 = w, J2 = m, K2 = z, Q2 = b;
          for (H2 = 0; H2 < l2; ++H2) {
            var nt2 = a2[H2];
            if (nt2 > 255) {
              var rt2;
              E(n2, v2, Y2[257 + (rt2 = nt2 >> 18 & 31)]), v2 += J2[rt2 + 257], rt2 > 7 && (F(n2, v2, nt2 >> 23 & 31), v2 += i[rt2]);
              var et2 = 31 & nt2;
              E(n2, v2, K2[et2]), v2 += Q2[et2], et2 > 3 && (E(n2, v2, nt2 >> 5 & 8191), v2 += o[et2]);
            } else E(n2, v2, Y2[nt2]), v2 += J2[nt2];
          }
          return E(n2, v2, Y2[256]), v2 + J2[256];
        }, j = new e([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]), N = new n(0), P = function(t2, s2, a2, u2, h2, l2) {
          var c2 = l2.z || t2.length, v2 = new n(u2 + c2 + 5 * (1 + Math.ceil(c2 / 7e3)) + h2), d2 = v2.subarray(u2, v2.length - h2), g2 = l2.l, y2 = 7 & (l2.r || 0);
          if (s2) {
            y2 && (d2[0] = l2.r >> 3);
            for (var m2 = j[s2 - 1], b2 = m2 >> 13, w2 = 8191 & m2, x2 = (1 << a2) - 1, z2 = l2.p || new r(32768), k2 = l2.h || new r(x2 + 1), M2 = Math.ceil(a2 / 3), S2 = 2 * M2, A2 = function(n2) {
              return (t2[n2] ^ t2[n2 + 1] << M2 ^ t2[n2 + 2] << S2) & x2;
            }, C2 = new e(25e3), I2 = new r(288), U2 = new r(32), F2 = 0, E2 = 0, Z2 = l2.i || 0, q2 = 0, O2 = l2.w || 0, G2 = 0; Z2 + 2 < c2; ++Z2) {
              var N2 = A2(Z2), P2 = 32767 & Z2, B2 = k2[N2];
              if (z2[P2] = B2, k2[N2] = P2, O2 <= Z2) {
                var Y2 = c2 - Z2;
                if ((F2 > 7e3 || q2 > 24576) && (Y2 > 423 || !g2)) {
                  y2 = H(t2, d2, 0, C2, I2, U2, E2, q2, G2, Z2 - G2, y2), q2 = F2 = E2 = 0, G2 = Z2;
                  for (var J2 = 0; J2 < 286; ++J2) I2[J2] = 0;
                  for (J2 = 0; J2 < 30; ++J2) U2[J2] = 0;
                }
                var K2 = 2, Q2 = 0, R2 = w2, V2 = P2 - B2 & 32767;
                if (Y2 > 2 && N2 == A2(Z2 - V2)) for (var W2 = Math.min(b2, Y2) - 1, X2 = Math.min(32767, Z2), $2 = Math.min(258, Y2); V2 <= X2 && --R2 && P2 != B2; ) {
                  if (t2[Z2 + K2] == t2[Z2 + K2 - V2]) {
                    for (var _2 = 0; _2 < $2 && t2[Z2 + _2] == t2[Z2 + _2 - V2]; ++_2) ;
                    if (_2 > K2) {
                      if (K2 = _2, Q2 = V2, _2 > W2) break;
                      var tt2 = Math.min(V2, _2 - 2), nt2 = 0;
                      for (J2 = 0; J2 < tt2; ++J2) {
                        var rt2 = Z2 - V2 + J2 & 32767, et2 = rt2 - z2[rt2] & 32767;
                        et2 > nt2 && (nt2 = et2, B2 = rt2);
                      }
                    }
                  }
                  V2 += (P2 = B2) - (B2 = z2[P2]) & 32767;
                }
                if (Q2) {
                  C2[q2++] = 268435456 | f[K2] << 18 | p[Q2];
                  var it2 = 31 & f[K2], ot2 = 31 & p[Q2];
                  E2 += i[it2] + o[ot2], ++I2[257 + it2], ++U2[ot2], O2 = Z2 + K2, ++F2;
                } else C2[q2++] = t2[Z2], ++I2[t2[Z2]];
              }
            }
            for (Z2 = Math.max(Z2, O2); Z2 < c2; ++Z2) C2[q2++] = t2[Z2], ++I2[t2[Z2]];
            y2 = H(t2, d2, g2, C2, I2, U2, E2, q2, G2, Z2 - G2, y2), g2 || (l2.r = 7 & y2 | d2[y2 / 8 | 0] << 3, y2 -= 7, l2.h = k2, l2.p = z2, l2.i = Z2, l2.w = O2);
          } else {
            for (Z2 = l2.w || 0; Z2 < c2 + g2; Z2 += 65535) {
              var st2 = Z2 + 65535;
              st2 >= c2 && (d2[y2 / 8 | 0] = g2, st2 = c2), y2 = L(d2, y2 + 1, t2.subarray(Z2, st2));
            }
            l2.i = c2;
          }
          return D(v2, 0, u2 + T(y2) + h2);
        }, B = (function() {
          for (var t2 = new Int32Array(256), n2 = 0; n2 < 256; ++n2) {
            for (var r2 = n2, e2 = 9; --e2; ) r2 = (1 & r2 && -306674912) ^ r2 >>> 1;
            t2[n2] = r2;
          }
          return t2;
        })(), Y = function() {
          var t2 = -1;
          return { p: function(n2) {
            for (var r2 = t2, e2 = 0; e2 < n2.length; ++e2) r2 = B[255 & r2 ^ n2[e2]] ^ r2 >>> 8;
            t2 = r2;
          }, d: function() {
            return ~t2;
          } };
        }, J = function() {
          var t2 = 1, n2 = 0;
          return { p: function(r2) {
            for (var e2 = t2, i2 = n2, o2 = 0 | r2.length, s2 = 0; s2 != o2; ) {
              for (var a2 = Math.min(s2 + 2655, o2); s2 < a2; ++s2) i2 += e2 += r2[s2];
              e2 = (65535 & e2) + 15 * (e2 >> 16), i2 = (65535 & i2) + 15 * (i2 >> 16);
            }
            t2 = e2, n2 = i2;
          }, d: function() {
            return (255 & (t2 %= 65521)) << 24 | (65280 & t2) << 8 | (255 & (n2 %= 65521)) << 8 | n2 >> 8;
          } };
        }, K = function(t2, r2, e2, i2, o2) {
          if (!o2 && (o2 = { l: 1 }, r2.dictionary)) {
            var s2 = r2.dictionary.subarray(-32768), a2 = new n(s2.length + t2.length);
            a2.set(s2), a2.set(t2, s2.length), t2 = a2, o2.w = s2.length;
          }
          return P(t2, null == r2.level ? 6 : r2.level, null == r2.mem ? o2.l ? Math.ceil(1.5 * Math.max(8, Math.min(13, Math.log(t2.length)))) : 20 : 12 + r2.mem, e2, i2, o2);
        }, Q = function(t2, n2) {
          var r2 = {};
          for (var e2 in t2) r2[e2] = t2[e2];
          for (var e2 in n2) r2[e2] = n2[e2];
          return r2;
        }, R = function(t2, n2, r2) {
          for (var e2 = t2(), i2 = "" + t2, o2 = i2.slice(i2.indexOf("[") + 1, i2.lastIndexOf("]")).replace(/\s+/g, "").split(","), s2 = 0; s2 < e2.length; ++s2) {
            var a2 = e2[s2], u2 = o2[s2];
            if ("function" == typeof a2) {
              n2 += ";" + u2 + "=";
              var h2 = "" + a2;
              if (a2.prototype) if (-1 != h2.indexOf("[native code]")) {
                var f2 = h2.indexOf(" ", 8) + 1;
                n2 += h2.slice(f2, h2.indexOf("(", f2));
              } else for (var l2 in n2 += h2, a2.prototype) n2 += ";" + u2 + ".prototype." + l2 + "=" + a2.prototype[l2];
              else n2 += h2;
            } else r2[u2] = a2;
          }
          return n2;
        }, V = [], W = function(t2) {
          var n2 = [];
          for (var r2 in t2) t2[r2].buffer && n2.push((t2[r2] = new t2[r2].constructor(t2[r2])).buffer);
          return n2;
        }, X = function(n2, r2, e2, i2) {
          if (!V[e2]) {
            for (var o2 = "", s2 = {}, a2 = n2.length - 1, u2 = 0; u2 < a2; ++u2) o2 = R(n2[u2], o2, s2);
            V[e2] = { c: R(n2[a2], o2, s2), e: s2 };
          }
          var h2 = Q({}, V[e2].e);
          return (0, t.default)(V[e2].c + ";onmessage=function(e){for(var k in e.data)self[k]=e.data[k];onmessage=" + r2 + "}", e2, h2, W(h2), i2);
        }, $ = function() {
          return [n, r, e, i, o, s, h, c, x, k, v, C, y, M, S, A, T, D, I, U, Tt, it, ot];
        }, _ = function() {
          return [n, r, e, i, o, s, f, p, w, m, z, b, v, j, N, y, F, E, Z, q, O, G, L, H, T, D, P, K, kt, it];
        }, tt = function() {
          return [pt, gt, ct, Y, B];
        }, nt = function() {
          return [vt, dt];
        }, rt = function() {
          return [yt, ct, J];
        }, et = function() {
          return [mt];
        }, it = function(t2) {
          return postMessage(t2, [t2.buffer]);
        }, ot = function(t2) {
          return t2 && { out: t2.size && new n(t2.size), dictionary: t2.dictionary };
        }, st = function(t2, n2, r2, e2, i2, o2) {
          var s2 = X(r2, e2, i2, (function(t3, n3) {
            s2.terminate(), o2(t3, n3);
          }));
          return s2.postMessage([t2, n2], n2.consume ? [t2.buffer] : []), function() {
            s2.terminate();
          };
        }, at = function(t2) {
          return t2.ondata = function(t3, n2) {
            return postMessage([t3, n2], [t3.buffer]);
          }, function(n2) {
            n2.data.length ? (t2.push(n2.data[0], n2.data[1]), postMessage([n2.data[0].length])) : t2.flush();
          };
        }, ut = function(t2, n2, r2, e2, i2, o2, s2) {
          var a2, u2 = X(t2, e2, i2, (function(t3, r3) {
            t3 ? (u2.terminate(), n2.ondata.call(n2, t3)) : Array.isArray(r3) ? 1 == r3.length ? (n2.queuedSize -= r3[0], n2.ondrain && n2.ondrain(r3[0])) : (r3[1] && u2.terminate(), n2.ondata.call(n2, t3, r3[0], r3[1])) : s2(r3);
          }));
          u2.postMessage(r2), n2.queuedSize = 0, n2.push = function(t3, r3) {
            n2.ondata || I(5), a2 && n2.ondata(I(4, 0, 1), null, !!r3), n2.queuedSize += t3.length, u2.postMessage([t3, a2 = r3], [t3.buffer]);
          }, n2.terminate = function() {
            u2.terminate();
          }, o2 && (n2.flush = function() {
            u2.postMessage([]);
          });
        }, ht = function(t2, n2) {
          return t2[n2] | t2[n2 + 1] << 8;
        }, ft = function(t2, n2) {
          return (t2[n2] | t2[n2 + 1] << 8 | t2[n2 + 2] << 16 | t2[n2 + 3] << 24) >>> 0;
        }, lt = function(t2, n2) {
          return ft(t2, n2) + 4294967296 * ft(t2, n2 + 4);
        }, ct = function(t2, n2, r2) {
          for (; r2; ++n2) t2[n2] = r2, r2 >>>= 8;
        }, pt = function(t2, n2) {
          var r2 = n2.filename;
          if (t2[0] = 31, t2[1] = 139, t2[2] = 8, t2[8] = n2.level < 2 ? 4 : 9 == n2.level ? 2 : 0, t2[9] = 3, 0 != n2.mtime && ct(t2, 4, Math.floor(new Date(n2.mtime || Date.now()) / 1e3)), r2) {
            t2[3] = 8;
            for (var e2 = 0; e2 <= r2.length; ++e2) t2[e2 + 10] = r2.charCodeAt(e2);
          }
        }, vt = function(t2) {
          31 == t2[0] && 139 == t2[1] && 8 == t2[2] || I(6, "invalid gzip data");
          var n2 = t2[3], r2 = 10;
          4 & n2 && (r2 += 2 + (t2[10] | t2[11] << 8));
          for (var e2 = (n2 >> 3 & 1) + (n2 >> 4 & 1); e2 > 0; e2 -= !t2[r2++]) ;
          return r2 + (2 & n2);
        }, dt = function(t2) {
          var n2 = t2.length;
          return (t2[n2 - 4] | t2[n2 - 3] << 8 | t2[n2 - 2] << 16 | t2[n2 - 1] << 24) >>> 0;
        }, gt = function(t2) {
          return 10 + (t2.filename ? t2.filename.length + 1 : 0);
        }, yt = function(t2, n2) {
          var r2 = n2.level, e2 = 0 == r2 ? 0 : r2 < 6 ? 1 : 9 == r2 ? 3 : 2;
          if (t2[0] = 120, t2[1] = e2 << 6 | (n2.dictionary && 32), t2[1] |= 31 - (t2[0] << 8 | t2[1]) % 31, n2.dictionary) {
            var i2 = J();
            i2.p(n2.dictionary), ct(t2, 2, i2.d());
          }
        }, mt = function(t2, n2) {
          return (8 != (15 & t2[0]) || t2[0] >> 4 > 7 || (t2[0] << 8 | t2[1]) % 31) && I(6, "invalid zlib data"), (t2[1] >> 5 & 1) == +!n2 && I(6, "invalid zlib data: " + (32 & t2[1] ? "need" : "unexpected") + " dictionary"), 2 + (t2[1] >> 3 & 4);
        };
        function bt(t2, n2) {
          return "function" == typeof t2 && (n2 = t2, t2 = {}), this.ondata = n2, t2;
        }
        var wt = (function() {
          function t2(t3, r2) {
            if ("function" == typeof t3 && (r2 = t3, t3 = {}), this.ondata = r2, this.o = t3 || {}, this.s = { l: 0, i: 32768, w: 32768, z: 32768 }, this.b = new n(98304), this.o.dictionary) {
              var e2 = this.o.dictionary.subarray(-32768);
              this.b.set(e2, 32768 - e2.length), this.s.i = 32768 - e2.length;
            }
          }
          return t2.prototype.p = function(t3, n2) {
            this.ondata(K(t3, this.o, 0, 0, this.s), n2);
          }, t2.prototype.push = function(t3, r2) {
            this.ondata || I(5), this.s.l && I(4);
            var e2 = t3.length + this.s.z;
            if (e2 > this.b.length) {
              if (e2 > 2 * this.b.length - 32768) {
                var i2 = new n(-32768 & e2);
                i2.set(this.b.subarray(0, this.s.z)), this.b = i2;
              }
              var o2 = this.b.length - this.s.z;
              this.b.set(t3.subarray(0, o2), this.s.z), this.s.z = this.b.length, this.p(this.b, false), this.b.set(this.b.subarray(-32768)), this.b.set(t3.subarray(o2), 32768), this.s.z = t3.length - o2 + 32768, this.s.i = 32766, this.s.w = 32768;
            } else this.b.set(t3, this.s.z), this.s.z += t3.length;
            this.s.l = 1 & r2, (this.s.z > this.s.w + 8191 || r2) && (this.p(this.b, r2 || false), this.s.w = this.s.i, this.s.i -= 2);
          }, t2.prototype.flush = function() {
            this.ondata || I(5), this.s.l && I(4), this.p(this.b, false), this.s.w = this.s.i, this.s.i -= 2;
          }, t2;
        })();
        _e.Deflate = wt;
        var xt = /* @__PURE__ */ (function() {
          return function(t2, n2) {
            ut([_, function() {
              return [at, wt];
            }], this, bt.call(this, t2, n2), (function(t3) {
              var n3 = new wt(t3.data);
              onmessage = at(n3);
            }), 6, 1);
          };
        })();
        function zt(t2, n2, r2) {
          return r2 || (r2 = n2, n2 = {}), "function" != typeof r2 && I(7), st(t2, n2, [_], (function(t3) {
            return it(kt(t3.data[0], t3.data[1]));
          }), 0, r2);
        }
        function kt(t2, n2) {
          return K(t2, n2 || {}, 0, 0);
        }
        _e.AsyncDeflate = xt, _e.deflate = zt, _e.deflateSync = kt;
        var Mt = (function() {
          function t2(t3, r2) {
            "function" == typeof t3 && (r2 = t3, t3 = {}), this.ondata = r2;
            var e2 = t3 && t3.dictionary && t3.dictionary.subarray(-32768);
            this.s = { i: 0, b: e2 ? e2.length : 0 }, this.o = new n(32768), this.p = new n(0), e2 && this.o.set(e2);
          }
          return t2.prototype.e = function(t3) {
            if (this.ondata || I(5), this.d && I(4), this.p.length) {
              if (t3.length) {
                var r2 = new n(this.p.length + t3.length);
                r2.set(this.p), r2.set(t3, this.p.length), this.p = r2;
              }
            } else this.p = t3;
          }, t2.prototype.c = function(t3) {
            this.s.i = +(this.d = t3 || false);
            var n2 = this.s.b, r2 = U(this.p, this.s, this.o);
            this.ondata(D(r2, n2, this.s.b), this.d), this.o = D(r2, this.s.b - 32768), this.s.b = this.o.length, this.p = D(this.p, this.s.p / 8 | 0), this.s.p &= 7;
          }, t2.prototype.push = function(t3, n2) {
            this.e(t3), this.c(n2);
          }, t2;
        })();
        _e.Inflate = Mt;
        var St = /* @__PURE__ */ (function() {
          return function(t2, n2) {
            ut([$, function() {
              return [at, Mt];
            }], this, bt.call(this, t2, n2), (function(t3) {
              var n3 = new Mt(t3.data);
              onmessage = at(n3);
            }), 7, 0);
          };
        })();
        function At(t2, n2, r2) {
          return r2 || (r2 = n2, n2 = {}), "function" != typeof r2 && I(7), st(t2, n2, [$], (function(t3) {
            return it(Tt(t3.data[0], ot(t3.data[1])));
          }), 1, r2);
        }
        function Tt(t2, n2) {
          return U(t2, { i: 2 }, n2 && n2.out, n2 && n2.dictionary);
        }
        _e.AsyncInflate = St, _e.inflate = At, _e.inflateSync = Tt;
        var Dt = (function() {
          function t2(t3, n2) {
            this.c = Y(), this.l = 0, this.v = 1, wt.call(this, t3, n2);
          }
          return t2.prototype.push = function(t3, n2) {
            this.c.p(t3), this.l += t3.length, wt.prototype.push.call(this, t3, n2);
          }, t2.prototype.p = function(t3, n2) {
            var r2 = K(t3, this.o, this.v && gt(this.o), n2 && 8, this.s);
            this.v && (pt(r2, this.o), this.v = 0), n2 && (ct(r2, r2.length - 8, this.c.d()), ct(r2, r2.length - 4, this.l)), this.ondata(r2, n2);
          }, t2.prototype.flush = function() {
            wt.prototype.flush.call(this);
          }, t2;
        })();
        _e.Gzip = Dt, _e.Compress = Dt;
        var Ct = /* @__PURE__ */ (function() {
          return function(t2, n2) {
            ut([_, tt, function() {
              return [at, wt, Dt];
            }], this, bt.call(this, t2, n2), (function(t3) {
              var n3 = new Dt(t3.data);
              onmessage = at(n3);
            }), 8, 1);
          };
        })();
        function It(t2, n2, r2) {
          return r2 || (r2 = n2, n2 = {}), "function" != typeof r2 && I(7), st(t2, n2, [_, tt, function() {
            return [Ut];
          }], (function(t3) {
            return it(Ut(t3.data[0], t3.data[1]));
          }), 2, r2);
        }
        function Ut(t2, n2) {
          n2 || (n2 = {});
          var r2 = Y(), e2 = t2.length;
          r2.p(t2);
          var i2 = K(t2, n2, gt(n2), 8), o2 = i2.length;
          return pt(i2, n2), ct(i2, o2 - 8, r2.d()), ct(i2, o2 - 4, e2), i2;
        }
        _e.AsyncGzip = Ct, _e.AsyncCompress = Ct, _e.gzip = It, _e.compress = It, _e.gzipSync = Ut, _e.compressSync = Ut;
        var Ft = (function() {
          function t2(t3, n2) {
            this.v = 1, this.r = 0, Mt.call(this, t3, n2);
          }
          return t2.prototype.push = function(t3, r2) {
            if (Mt.prototype.e.call(this, t3), this.r += t3.length, this.v) {
              var e2 = this.p.subarray(this.v - 1), i2 = e2.length > 3 ? vt(e2) : 4;
              if (i2 > e2.length) {
                if (!r2) return;
              } else this.v > 1 && this.onmember && this.onmember(this.r - e2.length);
              this.p = e2.subarray(i2), this.v = 0;
            }
            Mt.prototype.c.call(this, r2), !this.s.f || this.s.l || r2 || (this.v = T(this.s.p) + 9, this.s = { i: 0 }, this.o = new n(0), this.push(new n(0), r2));
          }, t2;
        })();
        _e.Gunzip = Ft;
        var Et = /* @__PURE__ */ (function() {
          return function(t2, n2) {
            var r2 = this;
            ut([$, nt, function() {
              return [at, Mt, Ft];
            }], this, bt.call(this, t2, n2), (function(t3) {
              var n3 = new Ft(t3.data);
              n3.onmember = function(t4) {
                return postMessage(t4);
              }, onmessage = at(n3);
            }), 9, 0, (function(t3) {
              return r2.onmember && r2.onmember(t3);
            }));
          };
        })();
        function Zt(t2, n2, r2) {
          return r2 || (r2 = n2, n2 = {}), "function" != typeof r2 && I(7), st(t2, n2, [$, nt, function() {
            return [qt];
          }], (function(t3) {
            return it(qt(t3.data[0], t3.data[1]));
          }), 3, r2);
        }
        function qt(t2, r2) {
          var e2 = vt(t2);
          return e2 + 8 > t2.length && I(6, "invalid gzip data"), U(t2.subarray(e2, -8), { i: 2 }, r2 && r2.out || new n(dt(t2)), r2 && r2.dictionary);
        }
        _e.AsyncGunzip = Et, _e.gunzip = Zt, _e.gunzipSync = qt;
        var Ot = (function() {
          function t2(t3, n2) {
            this.c = J(), this.v = 1, wt.call(this, t3, n2);
          }
          return t2.prototype.push = function(t3, n2) {
            this.c.p(t3), wt.prototype.push.call(this, t3, n2);
          }, t2.prototype.p = function(t3, n2) {
            var r2 = K(t3, this.o, this.v && (this.o.dictionary ? 6 : 2), n2 && 4, this.s);
            this.v && (yt(r2, this.o), this.v = 0), n2 && ct(r2, r2.length - 4, this.c.d()), this.ondata(r2, n2);
          }, t2.prototype.flush = function() {
            wt.prototype.flush.call(this);
          }, t2;
        })();
        _e.Zlib = Ot;
        var Gt = /* @__PURE__ */ (function() {
          return function(t2, n2) {
            ut([_, rt, function() {
              return [at, wt, Ot];
            }], this, bt.call(this, t2, n2), (function(t3) {
              var n3 = new Ot(t3.data);
              onmessage = at(n3);
            }), 10, 1);
          };
        })();
        function Lt(t2, n2, r2) {
          return r2 || (r2 = n2, n2 = {}), "function" != typeof r2 && I(7), st(t2, n2, [_, rt, function() {
            return [Ht];
          }], (function(t3) {
            return it(Ht(t3.data[0], t3.data[1]));
          }), 4, r2);
        }
        function Ht(t2, n2) {
          n2 || (n2 = {});
          var r2 = J();
          r2.p(t2);
          var e2 = K(t2, n2, n2.dictionary ? 6 : 2, 4);
          return yt(e2, n2), ct(e2, e2.length - 4, r2.d()), e2;
        }
        _e.AsyncZlib = Gt, _e.zlib = Lt, _e.zlibSync = Ht;
        var jt = (function() {
          function t2(t3, n2) {
            Mt.call(this, t3, n2), this.v = t3 && t3.dictionary ? 2 : 1;
          }
          return t2.prototype.push = function(t3, n2) {
            if (Mt.prototype.e.call(this, t3), this.v) {
              if (this.p.length < 6 && !n2) return;
              this.p = this.p.subarray(mt(this.p, this.v - 1)), this.v = 0;
            }
            n2 && (this.p.length < 4 && I(6, "invalid zlib data"), this.p = this.p.subarray(0, -4)), Mt.prototype.c.call(this, n2);
          }, t2;
        })();
        _e.Unzlib = jt;
        var Nt = /* @__PURE__ */ (function() {
          return function(t2, n2) {
            ut([$, et, function() {
              return [at, Mt, jt];
            }], this, bt.call(this, t2, n2), (function(t3) {
              var n3 = new jt(t3.data);
              onmessage = at(n3);
            }), 11, 0);
          };
        })();
        function Pt(t2, n2, r2) {
          return r2 || (r2 = n2, n2 = {}), "function" != typeof r2 && I(7), st(t2, n2, [$, et, function() {
            return [Bt];
          }], (function(t3) {
            return it(Bt(t3.data[0], ot(t3.data[1])));
          }), 5, r2);
        }
        function Bt(t2, n2) {
          return U(t2.subarray(mt(t2, n2 && n2.dictionary), -4), { i: 2 }, n2 && n2.out, n2 && n2.dictionary);
        }
        _e.AsyncUnzlib = Nt, _e.unzlib = Pt, _e.unzlibSync = Bt;
        var Yt = (function() {
          function t2(t3, n2) {
            this.o = bt.call(this, t3, n2) || {}, this.G = Ft, this.I = Mt, this.Z = jt;
          }
          return t2.prototype.i = function() {
            var t3 = this;
            this.s.ondata = function(n2, r2) {
              t3.ondata(n2, r2);
            };
          }, t2.prototype.push = function(t3, r2) {
            if (this.ondata || I(5), this.s) this.s.push(t3, r2);
            else {
              if (this.p && this.p.length) {
                var e2 = new n(this.p.length + t3.length);
                e2.set(this.p), e2.set(t3, this.p.length);
              } else this.p = t3;
              this.p.length > 2 && (this.s = 31 == this.p[0] && 139 == this.p[1] && 8 == this.p[2] ? new this.G(this.o) : 8 != (15 & this.p[0]) || this.p[0] >> 4 > 7 || (this.p[0] << 8 | this.p[1]) % 31 ? new this.I(this.o) : new this.Z(this.o), this.i(), this.s.push(this.p, r2), this.p = null);
            }
          }, t2;
        })();
        _e.Decompress = Yt;
        var Jt = (function() {
          function t2(t3, n2) {
            Yt.call(this, t3, n2), this.queuedSize = 0, this.G = Et, this.I = St, this.Z = Nt;
          }
          return t2.prototype.i = function() {
            var t3 = this;
            this.s.ondata = function(n2, r2, e2) {
              t3.ondata(n2, r2, e2);
            }, this.s.ondrain = function(n2) {
              t3.queuedSize -= n2, t3.ondrain && t3.ondrain(n2);
            };
          }, t2.prototype.push = function(t3, n2) {
            this.queuedSize += t3.length, Yt.prototype.push.call(this, t3, n2);
          }, t2;
        })();
        function Kt(t2, n2, r2) {
          return r2 || (r2 = n2, n2 = {}), "function" != typeof r2 && I(7), 31 == t2[0] && 139 == t2[1] && 8 == t2[2] ? Zt(t2, n2, r2) : 8 != (15 & t2[0]) || t2[0] >> 4 > 7 || (t2[0] << 8 | t2[1]) % 31 ? At(t2, n2, r2) : Pt(t2, n2, r2);
        }
        function Qt(t2, n2) {
          return 31 == t2[0] && 139 == t2[1] && 8 == t2[2] ? qt(t2, n2) : 8 != (15 & t2[0]) || t2[0] >> 4 > 7 || (t2[0] << 8 | t2[1]) % 31 ? Tt(t2, n2) : Bt(t2, n2);
        }
        _e.AsyncDecompress = Jt, _e.decompress = Kt, _e.decompressSync = Qt;
        var Rt = function(t2, r2, e2, i2) {
          for (var o2 in t2) {
            var s2 = t2[o2], a2 = r2 + o2, u2 = i2;
            Array.isArray(s2) && (u2 = Q(i2, s2[1]), s2 = s2[0]), s2 instanceof n ? e2[a2] = [s2, u2] : (e2[a2 += "/"] = [new n(0), u2], Rt(s2, a2, e2, i2));
          }
        }, Vt = "undefined" != typeof TextEncoder && new TextEncoder(), Wt = "undefined" != typeof TextDecoder && new TextDecoder(), Xt = 0;
        try {
          Wt.decode(N, { stream: true }), Xt = 1;
        } catch (t2) {
        }
        var $t = function(t2) {
          for (var n2 = "", r2 = 0; ; ) {
            var e2 = t2[r2++], i2 = (e2 > 127) + (e2 > 223) + (e2 > 239);
            if (r2 + i2 > t2.length) return { s: n2, r: D(t2, r2 - 1) };
            i2 ? 3 == i2 ? (e2 = ((15 & e2) << 18 | (63 & t2[r2++]) << 12 | (63 & t2[r2++]) << 6 | 63 & t2[r2++]) - 65536, n2 += String.fromCharCode(55296 | e2 >> 10, 56320 | 1023 & e2)) : n2 += String.fromCharCode(1 & i2 ? (31 & e2) << 6 | 63 & t2[r2++] : (15 & e2) << 12 | (63 & t2[r2++]) << 6 | 63 & t2[r2++]) : n2 += String.fromCharCode(e2);
          }
        }, _t = (function() {
          function t2(t3) {
            this.ondata = t3, Xt ? this.t = new TextDecoder() : this.p = N;
          }
          return t2.prototype.push = function(t3, r2) {
            if (this.ondata || I(5), r2 = !!r2, this.t) return this.ondata(this.t.decode(t3, { stream: true }), r2), void (r2 && (this.t.decode().length && I(8), this.t = null));
            this.p || I(4);
            var e2 = new n(this.p.length + t3.length);
            e2.set(this.p), e2.set(t3, this.p.length);
            var i2 = $t(e2), o2 = i2.s, s2 = i2.r;
            r2 ? (s2.length && I(8), this.p = null) : this.p = s2, this.ondata(o2, r2);
          }, t2;
        })();
        _e.DecodeUTF8 = _t;
        var tn = (function() {
          function t2(t3) {
            this.ondata = t3;
          }
          return t2.prototype.push = function(t3, n2) {
            this.ondata || I(5), this.d && I(4), this.ondata(nn(t3), this.d = n2 || false);
          }, t2;
        })();
        function nn(t2, r2) {
          if (r2) {
            for (var e2 = new n(t2.length), i2 = 0; i2 < t2.length; ++i2) e2[i2] = t2.charCodeAt(i2);
            return e2;
          }
          if (Vt) return Vt.encode(t2);
          var o2 = t2.length, s2 = new n(t2.length + (t2.length >> 1)), a2 = 0, u2 = function(t3) {
            s2[a2++] = t3;
          };
          for (i2 = 0; i2 < o2; ++i2) {
            if (a2 + 5 > s2.length) {
              var h2 = new n(a2 + 8 + (o2 - i2 << 1));
              h2.set(s2), s2 = h2;
            }
            var f2 = t2.charCodeAt(i2);
            f2 < 128 || r2 ? u2(f2) : f2 < 2048 ? (u2(192 | f2 >> 6), u2(128 | 63 & f2)) : f2 > 55295 && f2 < 57344 ? (u2(240 | (f2 = 65536 + (1047552 & f2) | 1023 & t2.charCodeAt(++i2)) >> 18), u2(128 | f2 >> 12 & 63), u2(128 | f2 >> 6 & 63), u2(128 | 63 & f2)) : (u2(224 | f2 >> 12), u2(128 | f2 >> 6 & 63), u2(128 | 63 & f2));
          }
          return D(s2, 0, a2);
        }
        function rn(t2, n2) {
          if (n2) {
            for (var r2 = "", e2 = 0; e2 < t2.length; e2 += 16384) r2 += String.fromCharCode.apply(null, t2.subarray(e2, e2 + 16384));
            return r2;
          }
          if (Wt) return Wt.decode(t2);
          var i2 = $t(t2), o2 = i2.s;
          return (r2 = i2.r).length && I(8), o2;
        }
        _e.EncodeUTF8 = tn, _e.strToU8 = nn, _e.strFromU8 = rn;
        var en = function(t2) {
          return 1 == t2 ? 3 : t2 < 6 ? 2 : 9 == t2 ? 1 : 0;
        }, on = function(t2, n2) {
          return n2 + 30 + ht(t2, n2 + 26) + ht(t2, n2 + 28);
        }, sn = function(t2, n2, r2) {
          var e2 = ht(t2, n2 + 28), i2 = rn(t2.subarray(n2 + 46, n2 + 46 + e2), !(2048 & ht(t2, n2 + 8))), o2 = n2 + 46 + e2, s2 = ft(t2, n2 + 20), a2 = r2 && 4294967295 == s2 ? an(t2, o2) : [s2, ft(t2, n2 + 24), ft(t2, n2 + 42)], u2 = a2[0], h2 = a2[1], f2 = a2[2];
          return [ht(t2, n2 + 10), u2, h2, i2, o2 + ht(t2, n2 + 30) + ht(t2, n2 + 32), f2];
        }, an = function(t2, n2) {
          for (; 1 != ht(t2, n2); n2 += 4 + ht(t2, n2 + 2)) ;
          return [lt(t2, n2 + 12), lt(t2, n2 + 4), lt(t2, n2 + 20)];
        }, un = function(t2) {
          var n2 = 0;
          if (t2) for (var r2 in t2) {
            var e2 = t2[r2].length;
            e2 > 65535 && I(9), n2 += e2 + 4;
          }
          return n2;
        }, hn = function(t2, n2, r2, e2, i2, o2, s2, a2) {
          var u2 = e2.length, h2 = r2.extra, f2 = a2 && a2.length, l2 = un(h2);
          ct(t2, n2, null != s2 ? 33639248 : 67324752), n2 += 4, null != s2 && (t2[n2++] = 20, t2[n2++] = r2.os), t2[n2] = 20, n2 += 2, t2[n2++] = r2.flag << 1 | (o2 < 0 && 8), t2[n2++] = i2 && 8, t2[n2++] = 255 & r2.compression, t2[n2++] = r2.compression >> 8;
          var c2 = new Date(null == r2.mtime ? Date.now() : r2.mtime), p2 = c2.getFullYear() - 1980;
          if ((p2 < 0 || p2 > 119) && I(10), ct(t2, n2, p2 << 25 | c2.getMonth() + 1 << 21 | c2.getDate() << 16 | c2.getHours() << 11 | c2.getMinutes() << 5 | c2.getSeconds() >> 1), n2 += 4, -1 != o2 && (ct(t2, n2, r2.crc), ct(t2, n2 + 4, o2 < 0 ? -o2 - 2 : o2), ct(t2, n2 + 8, r2.size)), ct(t2, n2 + 12, u2), ct(t2, n2 + 14, l2), n2 += 16, null != s2 && (ct(t2, n2, f2), ct(t2, n2 + 6, r2.attrs), ct(t2, n2 + 10, s2), n2 += 14), t2.set(e2, n2), n2 += u2, l2) for (var v2 in h2) {
            var d2 = h2[v2], g2 = d2.length;
            ct(t2, n2, +v2), ct(t2, n2 + 2, g2), t2.set(d2, n2 + 4), n2 += 4 + g2;
          }
          return f2 && (t2.set(a2, n2), n2 += f2), n2;
        }, fn = function(t2, n2, r2, e2, i2) {
          ct(t2, n2, 101010256), ct(t2, n2 + 8, r2), ct(t2, n2 + 10, r2), ct(t2, n2 + 12, e2), ct(t2, n2 + 16, i2);
        }, ln = (function() {
          function t2(t3) {
            this.filename = t3, this.c = Y(), this.size = 0, this.compression = 0;
          }
          return t2.prototype.process = function(t3, n2) {
            this.ondata(null, t3, n2);
          }, t2.prototype.push = function(t3, n2) {
            this.ondata || I(5), this.c.p(t3), this.size += t3.length, n2 && (this.crc = this.c.d()), this.process(t3, n2 || false);
          }, t2;
        })();
        _e.ZipPassThrough = ln;
        var cn = (function() {
          function t2(t3, n2) {
            var r2 = this;
            n2 || (n2 = {}), ln.call(this, t3), this.d = new wt(n2, (function(t4, n3) {
              r2.ondata(null, t4, n3);
            })), this.compression = 8, this.flag = en(n2.level);
          }
          return t2.prototype.process = function(t3, n2) {
            try {
              this.d.push(t3, n2);
            } catch (t4) {
              this.ondata(t4, null, n2);
            }
          }, t2.prototype.push = function(t3, n2) {
            ln.prototype.push.call(this, t3, n2);
          }, t2;
        })();
        _e.ZipDeflate = cn;
        var pn = (function() {
          function t2(t3, n2) {
            var r2 = this;
            n2 || (n2 = {}), ln.call(this, t3), this.d = new xt(n2, (function(t4, n3, e2) {
              r2.ondata(t4, n3, e2);
            })), this.compression = 8, this.flag = en(n2.level), this.terminate = this.d.terminate;
          }
          return t2.prototype.process = function(t3, n2) {
            this.d.push(t3, n2);
          }, t2.prototype.push = function(t3, n2) {
            ln.prototype.push.call(this, t3, n2);
          }, t2;
        })();
        _e.AsyncZipDeflate = pn;
        var vn = (function() {
          function t2(t3) {
            this.ondata = t3, this.u = [], this.d = 1;
          }
          return t2.prototype.add = function(t3) {
            var r2 = this;
            if (this.ondata || I(5), 2 & this.d) this.ondata(I(4 + 8 * (1 & this.d), 0, 1), null, false);
            else {
              var e2 = nn(t3.filename), i2 = e2.length, o2 = t3.comment, s2 = o2 && nn(o2), a2 = i2 != t3.filename.length || s2 && o2.length != s2.length, u2 = i2 + un(t3.extra) + 30;
              i2 > 65535 && this.ondata(I(11, 0, 1), null, false);
              var h2 = new n(u2);
              hn(h2, 0, t3, e2, a2, -1);
              var f2 = [h2], l2 = function() {
                for (var t4 = 0, n2 = f2; t4 < n2.length; t4++) r2.ondata(null, n2[t4], false);
                f2 = [];
              }, c2 = this.d;
              this.d = 0;
              var p2 = this.u.length, v2 = Q(t3, { f: e2, u: a2, o: s2, t: function() {
                t3.terminate && t3.terminate();
              }, r: function() {
                if (l2(), c2) {
                  var t4 = r2.u[p2 + 1];
                  t4 ? t4.r() : r2.d = 1;
                }
                c2 = 1;
              } }), d2 = 0;
              t3.ondata = function(e3, i3, o3) {
                if (e3) r2.ondata(e3, i3, o3), r2.terminate();
                else if (d2 += i3.length, f2.push(i3), o3) {
                  var s3 = new n(16);
                  ct(s3, 0, 134695760), ct(s3, 4, t3.crc), ct(s3, 8, d2), ct(s3, 12, t3.size), f2.push(s3), v2.c = d2, v2.b = u2 + d2 + 16, v2.crc = t3.crc, v2.size = t3.size, c2 && v2.r(), c2 = 1;
                } else c2 && l2();
              }, this.u.push(v2);
            }
          }, t2.prototype.end = function() {
            var t3 = this;
            2 & this.d ? this.ondata(I(4 + 8 * (1 & this.d), 0, 1), null, true) : (this.d ? this.e() : this.u.push({ r: function() {
              1 & t3.d && (t3.u.splice(-1, 1), t3.e());
            }, t: function() {
            } }), this.d = 3);
          }, t2.prototype.e = function() {
            for (var t3 = 0, r2 = 0, e2 = 0, i2 = 0, o2 = this.u; i2 < o2.length; i2++) e2 += 46 + (h2 = o2[i2]).f.length + un(h2.extra) + (h2.o ? h2.o.length : 0);
            for (var s2 = new n(e2 + 22), a2 = 0, u2 = this.u; a2 < u2.length; a2++) {
              var h2;
              hn(s2, t3, h2 = u2[a2], h2.f, h2.u, -h2.c - 2, r2, h2.o), t3 += 46 + h2.f.length + un(h2.extra) + (h2.o ? h2.o.length : 0), r2 += h2.b;
            }
            fn(s2, t3, this.u.length, e2, r2), this.ondata(null, s2, true), this.d = 2;
          }, t2.prototype.terminate = function() {
            for (var t3 = 0, n2 = this.u; t3 < n2.length; t3++) n2[t3].t();
            this.d = 2;
          }, t2;
        })();
        function dn(t2, r2, e2) {
          e2 || (e2 = r2, r2 = {}), "function" != typeof e2 && I(7);
          var i2 = {};
          Rt(t2, "", i2, r2);
          var o2 = Object.keys(i2), s2 = o2.length, a2 = 0, u2 = 0, h2 = s2, f2 = Array(s2), l2 = [], c2 = function() {
            for (var t3 = 0; t3 < l2.length; ++t3) l2[t3]();
          }, p2 = function(t3, n2) {
            xn((function() {
              e2(t3, n2);
            }));
          };
          xn((function() {
            p2 = e2;
          }));
          var v2 = function() {
            var t3 = new n(u2 + 22), r3 = a2, e3 = u2 - a2;
            u2 = 0;
            for (var i3 = 0; i3 < h2; ++i3) {
              var o3 = f2[i3];
              try {
                var s3 = o3.c.length;
                hn(t3, u2, o3, o3.f, o3.u, s3);
                var l3 = 30 + o3.f.length + un(o3.extra), c3 = u2 + l3;
                t3.set(o3.c, c3), hn(t3, a2, o3, o3.f, o3.u, s3, u2, o3.m), a2 += 16 + l3 + (o3.m ? o3.m.length : 0), u2 = c3 + s3;
              } catch (t4) {
                return p2(t4, null);
              }
            }
            fn(t3, a2, f2.length, e3, r3), p2(null, t3);
          };
          s2 || v2();
          for (var d2 = function(t3) {
            var n2 = o2[t3], r3 = i2[n2], e3 = r3[0], h3 = r3[1], d3 = Y(), g3 = e3.length;
            d3.p(e3);
            var y2 = nn(n2), m2 = y2.length, b2 = h3.comment, w2 = b2 && nn(b2), x2 = w2 && w2.length, z2 = un(h3.extra), k2 = 0 == h3.level ? 0 : 8, M2 = function(r4, e4) {
              if (r4) c2(), p2(r4, null);
              else {
                var i3 = e4.length;
                f2[t3] = Q(h3, { size: g3, crc: d3.d(), c: e4, f: y2, m: w2, u: m2 != n2.length || w2 && b2.length != x2, compression: k2 }), a2 += 30 + m2 + z2 + i3, u2 += 76 + 2 * (m2 + z2) + (x2 || 0) + i3, --s2 || v2();
              }
            };
            if (m2 > 65535 && M2(I(11, 0, 1), null), k2) if (g3 < 16e4) try {
              M2(null, kt(e3, h3));
            } catch (t4) {
              M2(t4, null);
            }
            else l2.push(zt(e3, h3, M2));
            else M2(null, e3);
          }, g2 = 0; g2 < h2; ++g2) d2(g2);
          return c2;
        }
        function gn(t2, r2) {
          r2 || (r2 = {});
          var e2 = {}, i2 = [];
          Rt(t2, "", e2, r2);
          var o2 = 0, s2 = 0;
          for (var a2 in e2) {
            var u2 = e2[a2], h2 = u2[0], f2 = u2[1], l2 = 0 == f2.level ? 0 : 8, c2 = (M2 = nn(a2)).length, p2 = f2.comment, v2 = p2 && nn(p2), d2 = v2 && v2.length, g2 = un(f2.extra);
            c2 > 65535 && I(11);
            var y2 = l2 ? kt(h2, f2) : h2, m2 = y2.length, b2 = Y();
            b2.p(h2), i2.push(Q(f2, { size: h2.length, crc: b2.d(), c: y2, f: M2, m: v2, u: c2 != a2.length || v2 && p2.length != d2, o: o2, compression: l2 })), o2 += 30 + c2 + g2 + m2, s2 += 76 + 2 * (c2 + g2) + (d2 || 0) + m2;
          }
          for (var w2 = new n(s2 + 22), x2 = o2, z2 = s2 - o2, k2 = 0; k2 < i2.length; ++k2) {
            var M2;
            hn(w2, (M2 = i2[k2]).o, M2, M2.f, M2.u, M2.c.length);
            var S2 = 30 + M2.f.length + un(M2.extra);
            w2.set(M2.c, M2.o + S2), hn(w2, o2, M2, M2.f, M2.u, M2.c.length, M2.o, M2.m), o2 += 16 + S2 + (M2.m ? M2.m.length : 0);
          }
          return fn(w2, o2, i2.length, z2, x2), w2;
        }
        _e.Zip = vn, _e.zip = dn, _e.zipSync = gn;
        var yn = (function() {
          function t2() {
          }
          return t2.prototype.push = function(t3, n2) {
            this.ondata(null, t3, n2);
          }, t2.compression = 0, t2;
        })();
        _e.UnzipPassThrough = yn;
        var mn = (function() {
          function t2() {
            var t3 = this;
            this.i = new Mt((function(n2, r2) {
              t3.ondata(null, n2, r2);
            }));
          }
          return t2.prototype.push = function(t3, n2) {
            try {
              this.i.push(t3, n2);
            } catch (t4) {
              this.ondata(t4, null, n2);
            }
          }, t2.compression = 8, t2;
        })();
        _e.UnzipInflate = mn;
        var bn = (function() {
          function t2(t3, n2) {
            var r2 = this;
            n2 < 32e4 ? this.i = new Mt((function(t4, n3) {
              r2.ondata(null, t4, n3);
            })) : (this.i = new St((function(t4, n3, e2) {
              r2.ondata(t4, n3, e2);
            })), this.terminate = this.i.terminate);
          }
          return t2.prototype.push = function(t3, n2) {
            this.i.terminate && (t3 = D(t3, 0)), this.i.push(t3, n2);
          }, t2.compression = 8, t2;
        })();
        _e.AsyncUnzipInflate = bn;
        var wn = (function() {
          function t2(t3) {
            this.onfile = t3, this.k = [], this.o = { 0: yn }, this.p = N;
          }
          return t2.prototype.push = function(t3, r2) {
            var e2 = this;
            if (this.onfile || I(5), this.p || I(4), this.c > 0) {
              var i2 = Math.min(this.c, t3.length), o2 = t3.subarray(0, i2);
              if (this.c -= i2, this.d ? this.d.push(o2, !this.c) : this.k[0].push(o2), (t3 = t3.subarray(i2)).length) return this.push(t3, r2);
            } else {
              var s2 = 0, a2 = 0, u2 = void 0, h2 = void 0;
              this.p.length ? t3.length ? ((h2 = new n(this.p.length + t3.length)).set(this.p), h2.set(t3, this.p.length)) : h2 = this.p : h2 = t3;
              for (var f2 = h2.length, l2 = this.c, c2 = l2 && this.d, p2 = function() {
                var t4, n2 = ft(h2, a2);
                if (67324752 == n2) {
                  s2 = 1, u2 = a2, v2.d = null, v2.c = 0;
                  var r3 = ht(h2, a2 + 6), i3 = ht(h2, a2 + 8), o3 = 2048 & r3, c3 = 8 & r3, p3 = ht(h2, a2 + 26), d3 = ht(h2, a2 + 28);
                  if (f2 > a2 + 30 + p3 + d3) {
                    var g2 = [];
                    v2.k.unshift(g2), s2 = 2;
                    var y2, m2 = ft(h2, a2 + 18), b2 = ft(h2, a2 + 22), w2 = rn(h2.subarray(a2 + 30, a2 += 30 + p3), !o3);
                    4294967295 == m2 ? (t4 = c3 ? [-2] : an(h2, a2), m2 = t4[0], b2 = t4[1]) : c3 && (m2 = -1), a2 += d3, v2.c = m2;
                    var x2 = { name: w2, compression: i3, start: function() {
                      if (x2.ondata || I(5), m2) {
                        var t5 = e2.o[i3];
                        t5 || x2.ondata(I(14, "unknown compression type " + i3, 1), null, false), (y2 = m2 < 0 ? new t5(w2) : new t5(w2, m2, b2)).ondata = function(t6, n4, r5) {
                          x2.ondata(t6, n4, r5);
                        };
                        for (var n3 = 0, r4 = g2; n3 < r4.length; n3++) y2.push(r4[n3], false);
                        e2.k[0] == g2 && e2.c ? e2.d = y2 : y2.push(N, true);
                      } else x2.ondata(null, N, true);
                    }, terminate: function() {
                      y2 && y2.terminate && y2.terminate();
                    } };
                    m2 >= 0 && (x2.size = m2, x2.originalSize = b2), v2.onfile(x2);
                  }
                  return "break";
                }
                if (l2) {
                  if (134695760 == n2) return u2 = a2 += 12 + (-2 == l2 && 8), s2 = 3, v2.c = 0, "break";
                  if (33639248 == n2) return u2 = a2 -= 4, s2 = 3, v2.c = 0, "break";
                }
              }, v2 = this; a2 < f2 - 4 && "break" !== p2(); ++a2) ;
              if (this.p = N, l2 < 0) {
                var d2 = h2.subarray(0, s2 ? u2 - 12 - (-2 == l2 && 8) - (134695760 == ft(h2, u2 - 16) && 4) : a2);
                c2 ? c2.push(d2, !!s2) : this.k[+(2 == s2)].push(d2);
              }
              if (2 & s2) return this.push(h2.subarray(a2), r2);
              this.p = h2.subarray(a2);
            }
            r2 && (this.c && I(13), this.p = null);
          }, t2.prototype.register = function(t3) {
            this.o[t3.compression] = t3;
          }, t2;
        })();
        _e.Unzip = wn;
        var xn = "function" == typeof queueMicrotask ? queueMicrotask : "function" == typeof setTimeout ? setTimeout : function(t2) {
          t2();
        };
        function zn(t2, r2, e2) {
          e2 || (e2 = r2, r2 = {}), "function" != typeof e2 && I(7);
          var i2 = [], o2 = function() {
            for (var t3 = 0; t3 < i2.length; ++t3) i2[t3]();
          }, s2 = {}, a2 = function(t3, n2) {
            xn((function() {
              e2(t3, n2);
            }));
          };
          xn((function() {
            a2 = e2;
          }));
          for (var u2 = t2.length - 22; 101010256 != ft(t2, u2); --u2) if (!u2 || t2.length - u2 > 65558) return a2(I(13, 0, 1), null), o2;
          var h2 = ht(t2, u2 + 8);
          if (h2) {
            var f2 = h2, l2 = ft(t2, u2 + 16), c2 = 4294967295 == l2 || 65535 == f2;
            if (c2) {
              var p2 = ft(t2, u2 - 12);
              (c2 = 101075792 == ft(t2, p2)) && (f2 = h2 = ft(t2, p2 + 32), l2 = ft(t2, p2 + 48));
            }
            for (var v2 = r2 && r2.filter, d2 = function(r3) {
              var e3 = sn(t2, l2, c2), u3 = e3[0], f3 = e3[1], p3 = e3[2], d3 = e3[3], g3 = e3[4], y2 = on(t2, e3[5]);
              l2 = g3;
              var m2 = function(t3, n2) {
                t3 ? (o2(), a2(t3, null)) : (n2 && (s2[d3] = n2), --h2 || a2(null, s2));
              };
              if (!v2 || v2({ name: d3, size: f3, originalSize: p3, compression: u3 })) if (u3) if (8 == u3) {
                var b2 = t2.subarray(y2, y2 + f3);
                if (p3 < 524288 || f3 > 0.8 * p3) try {
                  m2(null, Tt(b2, { out: new n(p3) }));
                } catch (t3) {
                  m2(t3, null);
                }
                else i2.push(At(b2, { size: p3 }, m2));
              } else m2(I(14, "unknown compression type " + u3, 1), null);
              else m2(null, D(t2, y2, y2 + f3));
              else m2(null, null);
            }, g2 = 0; g2 < f2; ++g2) d2();
          } else a2(null, {});
          return o2;
        }
        function kn(t2, r2) {
          for (var e2 = {}, i2 = t2.length - 22; 101010256 != ft(t2, i2); --i2) (!i2 || t2.length - i2 > 65558) && I(13);
          var o2 = ht(t2, i2 + 8);
          if (!o2) return {};
          var s2 = ft(t2, i2 + 16), a2 = 4294967295 == s2 || 65535 == o2;
          if (a2) {
            var u2 = ft(t2, i2 - 12);
            (a2 = 101075792 == ft(t2, u2)) && (o2 = ft(t2, u2 + 32), s2 = ft(t2, u2 + 48));
          }
          for (var h2 = r2 && r2.filter, f2 = 0; f2 < o2; ++f2) {
            var l2 = sn(t2, s2, a2), c2 = l2[0], p2 = l2[1], v2 = l2[2], d2 = l2[3], g2 = l2[4], y2 = on(t2, l2[5]);
            s2 = g2, h2 && !h2({ name: d2, size: p2, originalSize: v2, compression: c2 }) || (c2 ? 8 == c2 ? e2[d2] = Tt(t2.subarray(y2, y2 + p2), { out: new n(v2) }) : I(14, "unknown compression type " + c2) : e2[d2] = D(t2, y2, y2 + p2));
          }
          return e2;
        }
        _e.unzip = zn, _e.unzipSync = kn;
        return _e;
      });
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/sm3.cjs
  var require_sm3 = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/sm3.cjs"(exports, module) {
      var { Buffer: Buffer2 } = require_buffer();
      module.exports = function sm3(input) {
        const source = Buffer2.isBuffer(input) ? input : Buffer2.from(input);
        const data = Buffer2.alloc(Math.ceil((source.length + 9) / 64) * 64);
        source.copy(data);
        data[source.length] = 128;
        data.writeBigUInt64BE(BigInt(source.length) * 8n, data.length - 8);
        const state = new Uint32Array([1937774191, 1226093241, 388252375, 3666478592, 2842636476, 372324522, 3817729613, 2969243214]);
        const words = new Uint32Array(68);
        const rotate = (x, n) => (x << (n & 31) | x >>> (32 - n & 31)) >>> 0;
        for (let offset = 0; offset < data.length; offset += 64) {
          for (let i = 0; i < 16; i++) words[i] = data.readUInt32BE(offset + i * 4);
          for (let i = 16; i < 68; i++) {
            const x = words[i - 16] ^ words[i - 9] ^ rotate(words[i - 3], 15);
            words[i] = x ^ rotate(x, 15) ^ rotate(x, 23) ^ rotate(words[i - 13], 7) ^ words[i - 6];
          }
          let [a, b, c, d, e, f, g, h] = state;
          for (let i = 0; i < 64; i++) {
            const a12 = rotate(a, 12);
            const s1 = rotate(a12 + e + rotate(i < 16 ? 2043430169 : 2055708042, i) >>> 0, 7);
            const s2 = s1 ^ a12;
            const ff = i < 16 ? a ^ b ^ c : a & b | a & c | b & c;
            const gg = i < 16 ? e ^ f ^ g : e & f | ~e & g;
            const t1 = ff + d + s2 + (words[i] ^ words[i + 4]) >>> 0;
            const t2 = gg + h + s1 + words[i] >>> 0;
            d = c;
            c = rotate(b, 9);
            b = a;
            a = t1;
            h = g;
            g = rotate(f, 19);
            f = e;
            e = (t2 ^ rotate(t2, 9) ^ rotate(t2, 17)) >>> 0;
          }
          const next = [a, b, c, d, e, f, g, h];
          for (let i = 0; i < 8; i++) state[i] ^= next[i];
        }
        const digest = Buffer2.alloc(32);
        for (let i = 0; i < 8; i++) digest.writeUInt32BE(state[i], i * 4);
        return digest;
      };
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/signer.cjs
  var require_signer = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/signer.cjs"(exports, module) {
      var { Buffer: Buffer2 } = require_buffer();
      var crypto = require_crypto();
      var sm3 = require_sm3();
      var PROCESS_STARTED = Date.now();
      var PROCESS_NONCE = crypto.randomBytes(18).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      function pythonUrlEncode(values) {
        return Object.entries(values).map(([key, value]) => {
          const encode = (item) => encodeURIComponent(String(item == null ? "" : item)).replace(/[!'()]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
          return `${encode(key)}=${encode(value)}`;
        }).join("&");
      }
      function md5(value) {
        return crypto.createHash("md5").update(value).digest("hex").toUpperCase();
      }
      function u32(value) {
        return Number(value) >>> 0;
      }
      function rol32(value, count) {
        const n = count & 31;
        const x = u32(value);
        return u32(x << n | x >>> 32 - n);
      }
      function ror32(value, count) {
        const n = count & 31;
        const x = u32(value);
        return u32(x >>> n | x << 32 - n);
      }
      function ror64(value, count) {
        const n = BigInt(count) & 63n;
        const x = BigInt.asUintN(64, BigInt(value));
        return BigInt.asUintN(64, x >> n | x << 64n - n);
      }
      function le32(value) {
        const b = Buffer2.alloc(4);
        b.writeUInt32LE(u32(value));
        return b;
      }
      function be32(value) {
        const b = Buffer2.alloc(4);
        b.writeUInt32BE(u32(value));
        return b;
      }
      function zigzag(value) {
        const n = BigInt(value);
        return n < 0n ? -n * 2n - 1n : n * 2n;
      }
      function varint(value) {
        let n = BigInt(value);
        const out = [];
        while (n > 127n) {
          out.push(Number(n & 127n | 128n));
          n >>= 7n;
        }
        out.push(Number(n));
        return Buffer2.from(out);
      }
      function protoField(tag, value, type = "string") {
        if (value === void 0 || value === null || value === "") return Buffer2.alloc(0);
        if (type === "bytes" || type === "string" || type === "message") {
          const body = type === "bytes" ? Buffer2.from(value) : type === "message" ? value : Buffer2.from(String(value));
          return Buffer2.concat([varint(BigInt(tag) << 3n | 2n), varint(body.length), body]);
        }
        if (type === "float") {
          const body = Buffer2.alloc(4);
          body.writeFloatLE(Number(value));
          return Buffer2.concat([varint(BigInt(tag) << 3n | 5n), body]);
        }
        return Buffer2.concat([varint(BigInt(tag) << 3n), varint(type === "sint" ? zigzag(value) : value)]);
      }
      function proto(fields) {
        return Buffer2.concat(fields.map(([tag, value, type]) => protoField(tag, value, type)));
      }
      function getIv(iv, data) {
        let value = u32(iv);
        for (let i = 0; i < data.length; i += 1) {
          if ((i & 1) === 0) value = u32(value >>> 4 ^ value ^ value << 6 ^ data[i]);
          else value = u32(~(value >>> 7 ^ value ^ (data[i] | value << 12)));
        }
        return value;
      }
      function sumMd5(data) {
        let check = 539100192;
        for (let i = 0; i < 12; i += 1) {
          const temp = (i & 1) === 0 ? check >>> 3 ^ check : check >>> 5 ^ check;
          check = (i & 1) === 0 ? data[i] ^ check << 7 : data[i] | check << 11;
          if ((i & 1) !== 0) check = ~check;
          check = u32(check ^ temp);
        }
        return u32((check | 4) ^ 16777216);
      }
      var BRANCH2_SV = [2813263392, 1900671446, 1206176263, 3920990055, 2478384350, 3323252981, 951050479, 2998644083, 3796124867, 2637884571, 3749394404, 3635506496, 4172034488, 1991878923, 836252654, 2503986788, 892704164, 1175044411, 915558408, 2355956005, 1576386935, 486274347, 2320476144, 290235230, 2173958532, 2054850355, 829076693, 1008783305, 2799191123, 974671884, 2039399546, 2544331560, 1724186518, 1366385731, 231930939, 3043585447, 3152755397, 1548997124, 3542485198, 1920580076, 4095250127, 4158100443, 858571921, 2876681749, 2615928615, 413143940, 1542060199, 1603315540, 968254400, 912735363, 2090005780, 2642253015, 3806910890, 1602133673, 2059224401, 1453196762, 1084380722, 1039509925, 3132325248, 1161987804, 1063079544, 64468829, 2986232567, 2779457187];
      var BRANCH2_ORDERS = Buffer2.from("0f0704000908030a060b050d0e010c020f05080c0009020103070e060b0a0d04060500070c000a04080f010b0d09020e060b02050403080101070a000d0c090e0d070e0f0b0208030c0509010004060a0d0902060f0b0a040807000c0503010e0c090f07060f030e020d0405010b0a000c050a090e0802040407030f01060b000b0f0408020a0700090d06010e03050c0b060a0508020c03070f0e090d0001040906080f050800040a0b030d01020c0e090d0c0604070a03030f00080105020e01000d0f090a0b0e0402080703060c0501080a0c0f0905060b000304020e070d04080f000c0f0e0d0a01060207090503040205080d0b0a0606000e0f070c09030a08040f000b01060d0c0709030e05020a070b050f00020e0108030d0c0609040d070f08050f06040b0a0e0c090002030d0c020704010b0e0e08060f09050003", "hex");
      function md5V3Step(kind, a, b, c, d, m, shift, constant) {
        let f;
        if (kind === 0) f = b & c | ~b & d;
        else if (kind === 1) f = b & d | c & ~d;
        else if (kind === 2) f = b ^ c ^ d;
        else f = c ^ (b | ~d);
        return u32(b + rol32(u32(a + f + m + constant), shift));
      }
      function md5SumV3(message, countV2, orders, countV1) {
        const sv = BRANCH2_SV.map((value) => ror32(value, countV1));
        const start = [ror32(2044785403, countV2), ror32(3367314800, countV2), ror32(3955423437, countV2), ror32(2081443219, countV2)];
        const endCount = countV2 + 6 & 255;
        const end = [ror32(431900774, endCount), ror32(3898181300, endCount), ror32(3785044590, endCount), ror32(1909577684, endCount)];
        const m = [];
        for (let i = 0; i < 16; i += 1) m.push(message.readUInt32LE(i * 4));
        let [a, b, c, d] = start;
        const run = (kind, order, shifts, offset) => {
          for (let i = 0; i < 16; i += 1) {
            const phase = i & 3;
            const next = phase === 0 ? md5V3Step(kind, a, b, c, d, m[orders[offset + i]], shifts[i], sv[offset + i]) : phase === 1 ? md5V3Step(kind, d, a, b, c, m[orders[offset + i]], shifts[i], sv[offset + i]) : phase === 2 ? md5V3Step(kind, c, d, a, b, m[orders[offset + i]], shifts[i], sv[offset + i]) : md5V3Step(kind, b, c, d, a, m[orders[offset + i]], shifts[i], sv[offset + i]);
            if (phase === 0) a = next;
            else if (phase === 1) d = next;
            else if (phase === 2) c = next;
            else b = next;
          }
        };
        run(0, orders, [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22], 0);
        run(1, orders, [5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20], 16);
        run(2, orders, [4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23], 32);
        run(3, orders, [6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21], 48);
        const ret = Buffer2.alloc(16);
        ret.writeUInt32LE(u32(start[0] + a ^ end[0]), 0);
        ret.writeUInt32LE(u32(start[1] + b ^ end[1]), 4);
        ret.writeUInt32LE(u32(start[2] + c ^ end[2]), 8);
        ret.writeUInt32LE(u32(start[3] + d ^ end[3]), 12);
        return Buffer2.concat([ret, le32(sumMd5(ret))]);
      }
      function branch2F13(iv, querySm3, bodyMd5, tsBytes, khronos) {
        const v = (iv & 13) * 86;
        const ivV0 = (v >>> 15 & 255) + (v >>> 8 & 255);
        const n1 = [2306929307, 3948190847, 2961647323, 3557602790, 3908393444][ivV0];
        const countV1 = n1 + khronos + 1 & 255;
        const countV2 = u32(n1 + khronos);
        const shift = countV2 + 5 & 7;
        const seed = [132, 150, 119, 157, 212, 21, 11, 248];
        const pad = Buffer2.from(seed.map((value) => (value | value << 8) >> shift & 255));
        const input = Buffer2.concat([querySm3, bodyMd5, tsBytes, pad, Buffer2.from("a0010000", "hex")]);
        return md5SumV3(input, countV2, BRANCH2_ORDERS.subarray(ivV0 << 6, ivV0 + 1 << 6), countV1);
      }
      function bxor(a, b) {
        const out = Buffer2.alloc(Math.min(a.length, b.length));
        for (let i = 0; i < out.length; i += 1) out[i] = a[i] ^ b[i];
        return out;
      }
      function hashF13(querySm3, bodyMd5, tsBytes, khronos) {
        const iv = getIv(getIv(getIv(539167016, querySm3), bodyMd5), tsBytes);
        const low = iv & 15;
        const ivV0 = low * 171 >> 9;
        const branch = low - ivV0 * 3;
        if (branch === 2) return branch2F13(iv, querySm3, bodyMd5, tsBytes, khronos);
        if (branch !== 0) return Buffer2.concat([querySm3.subarray(0, 16), bodyMd5, le32(sumMd5(Buffer2.concat([querySm3, bodyMd5])))]);
        const ivV1List = [3299313024, 3015769401, 3314308742, 3383376807, 4121406962, 2520526545];
        const ivV1 = ivV1List[ivV0];
        const countV1 = ivV1 + khronos + 1 & 255;
        const countV2 = u32(ivV1 + khronos);
        const tt02 = [3954593711, 128638146, 3476129727, 3759225087, 1829502207, 1513137086, 3021657656, 873991864, 4063488879, 2980414668, 3435335111, 1204935505, 3579204574, 1890078625, 1464286226, 4151247496, 738688778, 3658336976, 4223168364, 4257533696, 1753874957, 3866543782, 2362848139, 440175886, 3437801579, 1792077067, 2689738519, 3698437251, 579197809, 3585400230, 1936688720, 1700802668, 1635574438, 3827515774, 172024131, 1414414386, 2296380202, 1902910176, 1279687304, 95566771, 3788552294, 3131301048, 2922607827, 3275233872, 386070363, 4268598120, 4038381384, 1309670328, 1923797261, 650459709, 4072464630, 3025499521, 1243971549, 2352054946, 2869640070, 1029569300, 1326462516, 3548074711, 1146027798, 3943314385, 1822977902, 2640807, 137919738, 1605596550];
        const tt = tt02.map((value) => ror32(value, countV1));
        const n0 = countV2 + 2 & 7;
        const seed = [250, 69, 97, 215];
        const pad = Buffer2.from(seed.map((value) => (value | value << 8) >> n0 & 255));
        const data = Buffer2.concat([querySm3, bodyMd5, tsBytes, pad, Buffer2.from("00000000000001a0", "hex")]);
        const di = [];
        for (let i = 0; i < data.length; i += 4) di.push(data.readUInt32BE(i));
        let di0 = di[0];
        for (let i = 0; i < 112; i += 1) {
          const di1 = di[i + 1];
          const di14 = di[i + 14];
          const r1 = rol32(di1, 14) ^ rol32(di1, 25) ^ di1 >>> 3;
          const r2 = rol32(di14, 13) ^ rol32(di14, 15) ^ di14 >>> 10;
          di.push(u32(di0 + di[i + 9] + r1 + r2));
          di0 = di1;
        }
        const init = [2059030472, 1729520903, 1677982208, 873419055, 984304912, 3005047866, 2874125293, 2152413264].map((v) => ror32(v, countV2 & 31));
        const chosen = [[101, 5, 7, 6, 3, 2, 1, 0, 5, 4, 3], [96, 0, 6, 7, 5, 3, 2, 1, 5, 4, 4], [96, 7, 6, 2, 1, 4, 0, 5, 4, 3, 5], [99, 3, 6, 2, 4, 5, 1, 0, 0, 7, 6], [96, 0, 5, 6, 7, 3, 1, 2, 5, 4, 4], [100, 2, 0, 3, 5, 4, 6, 7, 2, 1, 5]][ivV0];
        let d = init.slice();
        for (let i = 0; i < chosen[0]; i += 1) {
          const base = ivV1 + i;
          const n0v = di[base & 127];
          const n1 = (d[chosen[3]] ^ d[chosen[4]]) & d[chosen[1]] ^ d[chosen[3]];
          const n2 = rol32(d[chosen[1]], 26) ^ rol32(d[chosen[1]], 21) ^ rol32(d[chosen[1]], 7);
          const n4 = u32(n0v + n1 + n2 + tt[base & 63] + d[chosen[5]]);
          const n5 = rol32(d[chosen[2]], 30) ^ rol32(d[chosen[2]], 19) ^ rol32(d[chosen[2]], 10);
          const n6 = d[chosen[2]] & d[chosen[6]] | (d[chosen[2]] | d[chosen[6]]) & d[chosen[7]];
          const n7 = u32(n5 + n6);
          const old = d[chosen[9]];
          d.unshift(d.pop());
          d[chosen[10]] = u32(n7 + n4);
          d[chosen[8]] = u32(old + n4);
        }
        const ret = Buffer2.alloc(32);
        for (let i = 0; i < 8; i += 1) ret.writeUInt32BE(u32(d[i] + init[i]), i * 4);
        const folded = bxor(ret.subarray(0, 16), ret.subarray(16));
        folded.copy(ret, 0);
        return Buffer2.concat([ret.subarray(0, 16), le32(sumMd5(ret.subarray(0, 16)))]);
      }
      function reverseBits(value) {
        let result = 0;
        for (let i = 0; i < 8; i += 1) result = result << 1 | value >> i & 1;
        return result;
      }
      function rc4Gorgon(data, key) {
        const s = Array.from({ length: 256 }, (_v, i2) => i2);
        let j = 0;
        for (let i2 = 0; i2 < 256; i2 += 1) {
          j = j + s[i2] + key[i2 % key.length] & 255;
          s[i2] = s[j];
        }
        let i = 0;
        j = 0;
        return Buffer2.from(data.map((value) => {
          i += 1;
          const x = s[i];
          j += x;
          const y = s[j & 255];
          s[i] = y;
          return value ^ s[y + y & 255];
        }));
      }
      function xGorgon(query, body, timestamp, random) {
        const sdk = Buffer2.alloc(4);
        sdk.writeUInt32LE(67503104);
        const input = Buffer2.concat([crypto.createHash("md5").update(query).digest().subarray(0, 4), body ? crypto.createHash("md5").update(body).digest().subarray(0, 4) : Buffer2.alloc(4), Buffer2.alloc(4), sdk, be32(timestamp)]);
        const key = [74, 64, 22, random >> 8 & 255, 71, 108, 1, random & 255];
        const out = rc4Gorgon([...input], key);
        for (let i = 0; i < out.length; i += 1) {
          let value = out[i];
          value = (value >> 4 | value << 4) & 255;
          const next = i + 1 < out.length ? out[i + 1] : out[0];
          out[i] = ~(reverseBits((next ^ value) & 255) ^ 20) & 255;
        }
        return Buffer2.concat([Buffer2.from("8404", "hex"), Buffer2.from([random & 255, random >> 8 & 255, 64, 1]), out]).toString("hex");
      }
      function deviceProto(deviceId) {
        return proto([[1, 1, "sint"], [2, 2, "sint"], [3, "8662"], [4, deviceId], [5, PROCESS_NONCE], [6, "!noperm!"], [7, -888888, "sint"], [8, -888888, "sint"], [9, 3, "sint"], [10, -888888, "sint"], [11, "!notset!"], [12, "Asia/Shanghai,8"], [13, "zh_CN"], [14, 4, "sint"], [16, 0, "float"], [17, 0, "float"], [18, 0, "float"], [19, 0, "float"], [20, 0, "float"], [21, 0, "float"], [22, "16"], [23, 41, "sint"], [24, 36, "sint"], [25, PROCESS_STARTED, "sint"], [26, PROCESS_STARTED, "sint"], [27, PROCESS_STARTED, "sint"], [28, PROCESS_STARTED, "sint"], [29, -1, "sint"], [30, "25053RT47C"], [31, "Redmi"], [32, "25053RT47C"], [33, "25053RT47C"], [34, "Xiaomi"], [35, "Redmi"], [36, "Redmi"], [38, 31, "sint"]]);
      }
      var SBOX = Buffer2.from("+n0Ia5xZs0sEXznQOEqRmQBnpiCf9U2Ccybu3xhmgzOAAxn72f6uqqmwUsYL83klTni0NqxdGieeiNu9PGPsSRXBMB/cuFbUbM3KCUPINaPvHvSW0vwOcnuUhNHqRVpiAj/TEoE0K91+5ijypUYTATsh9mE3KSoN7Yyvv51cuyR2D3XkU4nhmI2xmmVwT1RMWKtub4sjxAcRDLrPoKSO2AU9FLLadMPX577Wf95IFj6FkKFVt3dCIsmGUC4X+WQxLJvxbRxEaOPpqJOXyzJX6+Vxaq3AzMfF/WAdoi1Hp+JRaV56zgpBtpWP97mH4DoGEIq1+FvV8LyS/3wvwugbQOwb2r26mJEMsiuDQTRn+wrYdrVGBVlhI3WQhyrjUBVMrLF5667llUcEaPCGPVGLD8qO5LlO8hKCvA7V9+8oJc9bXelqVQLhM76T5/WtnT45JKji+hdX0HoNCDDWuKON/QeaxB5uImSX0h2wv0VmP2zd2yeApxHcpsVS+MC2yFwAc2B7oBkTqsk1SEvTpM2fmfMQREBUfin0Bh+iq6EvPPavhWI2IX9e3yAas7Tm/3KEj2UmlFp36kN4x0rMLBRrxuh0U/zUHM4xcAMYjJY4MonxOl/X+alpt2M3WMI7w3HLnpIBigtNiJu7T21v4P6lSd5WFgntnMEt7oF92XzRLkJbTcGmXepE/UVOG6E/0YnhfS+q26utWcuxzpooyeD2cDlK1/8w9d28VzsRjbLuALbmGlp8+d7EzS6Au7lMpZ+ECMZvQmzwJ+eLOpxR+2chdUExp8ogQyq3v9l68rX4jCwjg0+PYKAEEzcU4wHFY2ZcdIHfWL1okD3SszT0GZMyKdZJrg1L2AeerB4tC0C4crp2EHGo5FYdSP7lwkeR2ocmnR+Ia8CYviUJlzOjhRZef9xuVOn3qcjow3fQgivsAmKKkg4+sA8F8/GWeDiGNhg8JM8KtFPMYWWkx5TVFX5t73kiNRJqjlIGVXtGZFCV4gzt0xcDopuZ6xz8r9Rzafpf9ywev8jh8592gHFIqpStZPuJxmDDMrNN0uBE3V+oscdoIzTJbRJ/t+sVvqnReJOgDJKk10fjisJwqyZBmnmn2BSFj8BvVtCMEbkuPOKdzw7eA11GPs04Qw8zWtkaZWwiO/wwpojqN6K0jY5RnNZA7vn4hPSul+nKCkVnVwQvg1zVxcSCtqORmB9KrJaBbssbCQivGJVJfVTt+hYxOtq4ZvWl8f4QAQZ0zGPffCgl9s6yT4vlvIdpu4YhBwA25wtQWZsc6GJYGWHyvSdeuh3mmUI9DSq13Fsp8C1MU3tqc04/df9LoTUXVXI5INOw/e8C7Hd+5CvbkMEFnnrUUmskEw==", "base64");
      function xorBytes(a, b) {
        const out = Buffer2.from(a);
        for (let i = 0; i < out.length; i += 1) out[i] ^= b[i % b.length];
        return out;
      }
      function matrix(bytes) {
        return Array.from({ length: 4 }, (_v, i) => Array.from(bytes.subarray(i * 4, i * 4 + 4)));
      }
      function flat(rows) {
        return Buffer2.from(rows.flat());
      }
      function aesMix(rows) {
        for (let i = 0; i < 4; i += 1) {
          const t = rows[0][i] ^ rows[1][i] ^ rows[2][i] ^ rows[3][i];
          const u = rows[0][i];
          const xt = (x) => (x << 1 ^ (x & 128 ? 27 : 0)) & 255;
          rows[0][i] ^= t ^ xt(rows[0][i] ^ rows[1][i]);
          rows[1][i] ^= t ^ xt(rows[1][i] ^ rows[2][i]);
          rows[2][i] ^= t ^ xt(rows[2][i] ^ rows[3][i]);
          rows[3][i] ^= t ^ xt(rows[3][i] ^ u);
        }
      }
      var AesV3 = class {
        constructor(key, khronos) {
          this.wordSize = khronos & 3;
          this.box = SBOX.subarray(this.wordSize * 256, (this.wordSize + 1) * 256);
          this.con = [[1, 0, 2, 3], [1, 3, 0, 2], [0, 1, 3, 2], [1, 0, 2, 3]][this.wordSize];
          this.con2 = [[1, 0, 2, 3], [2, 0, 3, 1], [0, 1, 3, 2], [1, 0, 2, 3]][this.wordSize];
          this.order = [[0, 9, 14, 11, 4, 13, 2, 7, 8, 1, 6, 15, 12, 5, 10, 3], [0, 9, 14, 15, 4, 13, 2, 7, 8, 1, 6, 3, 12, 5, 10, 11], [0, 9, 14, 7, 4, 13, 2, 11, 8, 1, 6, 3, 12, 5, 10, 15], [0, 9, 14, 11, 4, 13, 2, 7, 8, 1, 6, 15, 12, 5, 10, 3]][this.wordSize];
          const init = [3389152732, 2185086278, 3376547203, 3264750175][this.wordSize];
          const initial = Buffer2.alloc(16);
          for (let i = 0; i < 4; i += 1) initial.writeUInt32LE(init, i * 4);
          const mk = xorBytes(initial, key);
          const expanded = Buffer2.concat([mk, Buffer2.alloc(32)]);
          let rounds = 8;
          for (let i = 4; i < 12; i += 1) {
            let at = 4 * (i - 1);
            let a = expanded[at], b = expanded[at + 1], c = expanded[at + 2], d = expanded[at + 3];
            if ((i & 3) === 0) {
              const t = (u32(init >> (rounds & 24)) ^ this.box[b]) & 255;
              b = this.box[c];
              c = this.box[d];
              d = this.box[a];
              a = t;
            }
            rounds += 2;
            expanded[at + 4] = a ^ expanded[at - 12];
            expanded[at + 5] = b ^ expanded[at - 11];
            expanded[at + 6] = c ^ expanded[at - 10];
            expanded[at + 7] = d ^ expanded[at - 9];
          }
          this.keys = Array.from({ length: 12 }, (_v, i) => Array.from(expanded.subarray(i * 4, i * 4 + 4)));
        }
        add(rows, key) {
          for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) rows[i][j] ^= key[i][j];
        }
        addCon(rows, keys) {
          for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) rows[i][j] ^= keys[i][this.con2[j]];
        }
        sub(rows) {
          for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) rows[i][j] = this.box[rows[i][j]];
          const old = rows.map((x) => x.slice());
          for (let i = 0; i < 4; i += 1) rows[i] = old[this.con2[i]];
        }
        shift(rows) {
          const b = flat(rows);
          for (let i = 0; i < 16; i += 1) rows[Math.floor(i / 4)][i % 4] = b[this.order[i]];
        }
        shiftCon(rows) {
          const old = rows.map((x) => x.slice());
          for (let i = 0; i < 4; i += 1) rows[i] = this.con2.map((x) => old[i][x]);
        }
        block(value) {
          const rows = matrix(value);
          this.addCon(rows, this.keys.slice(0, 4));
          for (let i = 1; i < 3; i += 1) {
            this.sub(rows);
            this.shift(rows);
            if (i === 1) {
              this.shiftCon(rows);
              aesMix(rows);
            }
            this.addCon(rows, this.keys.slice(i * 4));
          }
          this.add(rows, this.keys.slice(4));
          return flat(rows);
        }
        encrypt(data, iv) {
          const source = Buffer2.from(data);
          const plaintext = Buffer2.alloc(32);
          for (let i = 0; i < 31; i += 1) {
            const at = i * 8;
            const n0 = source[at] >> 4 & 2;
            const n1 = n0 | source[at + 1] & 64;
            const n2 = n1 | source[at + 2] >> 2 & 1;
            const n3 = n2 | source[at + 3] << 3 & 128;
            const n4 = n3 | source[at + 4] >> 1 & 4;
            const n5 = n4 | source[at + 5] << 3 & 16;
            const n6 = n5 | source[at + 6] << 5 & 32;
            plaintext[i] = n6 | source[at + 7] >> 4 & 8;
          }
          plaintext[31] = 1;
          const blocks = [];
          let previous = Buffer2.from(iv);
          for (let i = 0; i < plaintext.length; i += 16) {
            const value = this.block(xorBytes(plaintext.subarray(i, i + 16), previous));
            blocks.push(value);
            previous = value;
          }
          const key = Buffer2.concat(blocks);
          const out = Buffer2.from(source);
          for (let i = 0; i < 31; i += 1) {
            const at = i * 8;
            const k = key[i];
            out[at] &= 223;
            out[at] |= k << 4 & 32;
            out[at + 1] &= 191;
            out[at + 1] |= k & 64;
            out[at + 2] &= 251;
            out[at + 2] |= k << 2 & 4;
            out[at + 3] &= 239;
            out[at + 3] |= k >> 3 & 16;
            out[at + 4] &= 247;
            out[at + 4] |= k + k & 8;
            out[at + 5] &= 253;
            out[at + 5] |= k >> 3 & 2;
            out[at + 6] &= 254;
            out[at + 6] |= k >> 5 & 1;
            out[at + 7] &= 127;
            out[at + 7] |= k << 4 & 128;
          }
          return Buffer2.concat([key.subarray(-1), out]);
        }
      };
      function xmxor(data, key) {
        const encoded = Buffer2.alloc(data.length);
        for (let i = 0; i < data.length; i += 1) {
          const at = i * 4 & 28;
          const d0 = key[at], d1 = key[at + 1];
          let d2 = ((data[i] << 4 | data[i] >>> 4) & 255) + d0;
          d2 = ~d2 ^ d1;
          d2 = ((d2 & 255) << 3 | (d2 & 255) >>> 5) & 255;
          d2 = d2 + d1 & 255;
          d2 = (d2 ^ d0) & 255;
          encoded[data.length - i - 1] = ~d2 & 255;
        }
        let last = encoded[encoded.length - 1] ^ encoded[encoded.length - 2];
        const first = encoded[0];
        encoded[0] = ~last + first & 255;
        encoded[1] = (encoded[0] ^ encoded[encoded.length - 1] ^ 254) + encoded[1] & 255;
        encoded[2] = encoded[2] + (last - first ^ (encoded[1] << 3 | encoded[1] >>> 5) & 255 ^ 2) & 255;
        for (let i = 0; i < encoded.length - 4; i += 1) {
          const temp = (encoded[i + 2] << 3 | encoded[i + 2] >>> 5) & 255 ^ encoded[i + 1] ^ i + 3;
          encoded[i + 3] = ~temp + encoded[i + 3] & 255;
        }
        encoded[encoded.length - 1] ^= encoded[encoded.length - 2];
        let sum = 0;
        for (let i = 0; i < encoded.length - 1; i += 1) sum += encoded[i + 1];
        encoded[0] = (encoded[0] ^ encoded[1]) + sum & 255;
        return encoded;
      }
      function keyHash(signKey, random) {
        const input = Buffer2.concat([signKey, le32(random), signKey]);
        const hash = sm3(input);
        const d1 = random >> 16 & 255;
        let d2 = (d1 << 11 | random >>> 24) ^ d1 >> 5 ^ d1;
        d2 = ~d2 >>> 0;
        return [hash, le32(d2)];
      }
      function buildMedusa(url, body, khronos, device) {
        const bodyMd5 = body ? crypto.createHash("md5").update(body).digest() : Buffer2.alloc(16);
        const querySm3 = sm3(url.split("?")[1]);
        const ts = le32(khronos);
        const queryBodyTs = hashF13(querySm3, bodyMd5, ts, khronos);
        const nested = proto([[1, 111, "sint"], [2, 10, "sint"], [3, 694367, "sint"], [5, 586952199, "sint"]]);
        const messageRand = Math.floor(Math.random() * 4294967296);
        const envLaunch = Math.floor(Math.random() * 21) + 100;
        const envPid = Math.floor(Math.random() * 2e3) + 10001;
        const env = proto([[1, envLaunch, "sint"], [2, 146331399, "sint"], [3, 146331396, "sint"], [5, 7, "sint"], [6, "v04.06.04.03-bugfix"], [7, envPid, "sint"], [12, deviceProto(device.device_id), "message"], [13, proto([[1, Math.floor(Date.now() / 1e3), "sint"], [2, -2, "sint"], [4, 200, "sint"]]), "message"], [14, device.version_name]]);
        const queryHash = sm3(Buffer2.concat([Buffer2.from(url.split("?")[1]), bodyMd5, Buffer2.from("none")]));
        const message = proto([[1, Buffer2.from("f7e85ffad7d7dc3bd62ac87057cf6118", "hex"), "bytes"], [2, 3, "sint"], [3, messageRand, "sint"], [4, "8662"], [5, device.device_id], [6, "1588093228"], [7, device.version_name], [8, "v04.06.04-ml-android"], [9, 67503104, "sint"], [10, Buffer2.from("0000000000000000", "hex"), "bytes"], [12, khronos, "sint"], [13, queryBodyTs, "bytes"], [14, querySm3.subarray(0, 6), "bytes"], [15, nested, "message"], [16, PROCESS_NONCE], [17, khronos, "sint"], [19, queryHash, "bytes"], [20, "none"], [21, 369, "sint"], [23, env, "message"], [24, '{"cmr":16777216,"cmr2":16777216,"un_h":1879194040,"vpn":0,"kd":0,"fkd":3672518972,"pd":-1872573247,"dyn":"","do":0,"tk":true}']]);
        const random = Math.floor(Math.random() * 4294967296);
        const [hash, seed] = keyHash(Buffer2.from("8ebdfa3806ecc5cee79423e6029ed82540bc2218bb7eae f71cb691f7aa8aa2f5".replace(/ /g, ""), "hex"), random);
        let transformed = xmxor(message, hash);
        transformed = Buffer2.concat([Buffer2.from("0000000000000000", "hex"), transformed]).reverse();
        for (let i = 0; i < transformed.length; i += 1) transformed[i] ^= seed[~i & 3];
        const check = (querySm3[0] & 63) << 14 | 402653185 | (queryBodyTs[0] & 63) << 8;
        const xmRand = Math.floor(Math.random() * 4294967296);
        const packed = Buffer2.concat([Buffer2.from([53]), le32(xmRand), le32(check), transformed, Buffer2.from([random >> 16, random >> 24])]);
        const encrypted = new AesV3(Buffer2.from("f1593376766ea98d34f31b057a9d5be4", "hex"), khronos).encrypt(packed, Buffer2.from("1fe109a4125283f418de9e051a969e12", "hex"));
        const version = Buffer2.from("03000000f7e85ffad7d7dc3bd62ac87057cf6118", "hex");
        const prefix = Buffer2.alloc(20);
        for (let i = 0; i < 20; i += 4) prefix.writeUInt32LE(u32(version.readUInt32LE(i) ^ khronos), i);
        return Buffer2.concat([prefix, Buffer2.from([random & 255, random >> 8 & 255, 0, 1]), encrypted]).toString("base64");
      }
      function helios(khronos) {
        const random = Math.floor(Math.random() * 4294967296);
        const data = Buffer2.concat([le32(random), Buffer2.from("8662")]);
        const digest = crypto.createHash("md5").update(data).digest();
        const ascii = Buffer2.from(digest.toString("hex"), "ascii");
        const words = [];
        for (let i = 0; i < 4; i += 1) words.push(ascii.readBigUInt64LE(i * 8));
        const table = [words[0]];
        let b0 = words[0];
        let b8 = words[1];
        words.splice(0, 2);
        for (let i = 0; i < 34; i += 1) {
          let x8 = BigInt.asUintN(64, ror64(b8, 8) + b0);
          x8 = BigInt.asUintN(64, x8 ^ BigInt(i));
          words.push(x8);
          x8 = BigInt.asUintN(64, x8 ^ ror64(b0, 61));
          table.push(x8);
          b0 = x8;
          b8 = words.shift();
        }
        const text = Buffer2.from(`${khronos}-1588093228-8662`);
        const pad = Buffer2.alloc(Math.ceil((text.length + 1) / 16) * 16, 16 - text.length % 16);
        text.copy(pad);
        const output = [];
        for (let at = 0; at < pad.length; at += 16) {
          let a = pad.readBigUInt64LE(at);
          let b = pad.readBigUInt64LE(at + 8);
          for (let i = 0; i < 34; i += 1) {
            b = BigInt.asUintN(64, table[i] ^ a + ror64(b, 8));
            a = BigInt.asUintN(64, b ^ ror64(a, 61));
          }
          const block = Buffer2.alloc(16);
          block.writeBigUInt64LE(a);
          block.writeBigUInt64LE(b, 8);
          output.push(block);
        }
        return Buffer2.concat([le32(random), ...output]).toString("base64");
      }
      function branchOf(url, body, khronos) {
        const bodyMd5 = body ? crypto.createHash("md5").update(body).digest() : Buffer2.alloc(16);
        const q = sm3(url.split("?")[1]);
        const iv = getIv(getIv(getIv(539167016, q), bodyMd5), le32(khronos));
        const low = iv & 15;
        return low - (low * 171 >> 9) * 3;
      }
      function sign(values, body, stamp = Date.now()) {
        const ts = Math.floor(stamp / 1e3);
        let query, url, ticket;
        for (let n = 0; n < 256; n++) {
          ticket = stamp + n;
          query = pythonUrlEncode({ ...values, ts: String(ts), _rticket: String(ticket) });
          url = "https://api5-normal-sinfonlinea.fqnovel.com/novel/player/multi_video_model/player/v1?" + query;
          if (branchOf(url, body, ts) === 0) break;
          if (n === 255) throw new Error("signature branch unavailable");
        }
        return { query, headers: { "X-Khronos": String(ts), "X-SS-Req-Ticket": String(ticket), "X-Gorgon": xGorgon(query, body, ts, crypto.randomBytes(2).readUInt16LE(0)), "X-Helios": helios(ts), "X-Medusa": buildMedusa(url, body, ts, values), "X-SS-STUB": md5(body), "X-Argus": le32(ts).toString("base64"), "X-Ladon": be32(ts).toString("base64") } };
      }
      module.exports = { sign, gorgon: xGorgon, sm3 };
    }
  });

  // ../../../../../../private/tmp/hongguo-jsport-20261111/build/entry.cjs
  var require_entry = __commonJS({
    "../../../../../../private/tmp/hongguo-jsport-20261111/build/entry.cjs"() {
      var c = require_crypto();
      var f = require_fflate();
      globalThis.__hgAppRuntime = { ...c, gzip(b) {
        return c.Buffer.from(f.gzipSync(b, { level: 6, mtime: 0 }));
      }, gunzip(b) {
        return c.Buffer.from(f.gunzipSync(b));
      }, ...require_signer() };
    }
  });
  require_entry();
})();

// App registration follows openhongguo@42b73f2 (Apache-2.0); signatures are
// adapted from hongguo-open-player@43b5e7a (GPL-3.0). See assets/NOTICE.txt.
// Account values, anonymous tickets, model URLs and content keys stay in memory.
const _hg_appBaseURL = "https://api5-normal-sinfonlinea.fqnovel.com";
const _hg_appUserAgent = "com.phoenix.read/74332 (Linux; U; Android 14; zh_CN; 23127PN0CC; Build/UKQ1.230804.001; Cronet/TTNetVersion:8d40f833 2026-03-03 QuicVersion:21ac1950 2025-11-18)";
const _hg_appCatalogs = new Map();
const _hg_appCache = new Map();
const _hg_appPending = new Map();
let _hg_appTail = Promise.resolve();
let _hg_appEpoch = 0;
let _hg_appNextRegistration = 0;
let _hg_appBlockedUntil = 0;
let _hg_appModelBlockedUntil = 0;
let _hg_appRegistrationFailures = 0;
let _hg_appRegistrationFailure = { kind: "unavailable", status: 0 };
let _hg_appAccountDevice = null;
let _hg_appAccountRetryAt = 0;
let _hg_appGuestDevice = null;
let _hg_appGuestPending = null;

function _hg_appInvalidate() {
  _hg_appEpoch += 1;
  _hg_appCache.clear();
  _hg_appModelBlockedUntil = 0;
  _hg_appAccountDevice = null;
  _hg_appAccountRetryAt = 0;
  _hg_appGuestDevice = null;
}

function _hg_appQuery(d) {
  return {
    iid: d.installID || "", device_id: d.deviceID || "", ac: "wifi", channel: "xiaomi_8662_64",
    aid: "8662", app_name: "novelread", cdid: d.cdid, version_code: "74332", version_name: "7.4.3.32",
    device_platform: "android", os: "android", ssmix: "a", device_type: "23127PN0CC", device_brand: "Xiaomi",
    language: "zh", os_api: "34", os_version: "14", manifest_version_code: "74332", resolution: "1200*2670",
    dpi: "460", update_version_code: "74332", host_abi: "arm64-v8a", dragon_device_type: "phone",
    pv_player: "74332", compliance_status: "0", need_personal_recommend: "1", player_so_load: "1",
    is_android_pad_screen: "0", openudid: d.openudid
  };
}

function _hg_appQueryString(values) {
  return Object.keys(values).sort().map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(String(values[k]))).join("&");
}

function _hg_appUUID() {
  const bytes = __hgAppRuntime.randomBytes(16);
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return bytes.toString("hex").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

function _hg_appRegistrationBody(d, now) {
  const r = __hgAppRuntime, B = r.Buffer;
  const header = {
    display_name: "红果免费短剧", update_version_code: 74332, manifest_version_code: 74332,
    app_version_minor: "7.4.3.32", aid: 8662, channel: "xiaomi_8662_64", package: "com.phoenix.read",
    app_version: "7.4.3.32", version_code: 74332, os: "Android", os_version: "14", os_api: 34,
    device_model: "23127PN0CC", device_brand: "Xiaomi", device_manufacturer: "Xiaomi", cpu_abi: "arm64-v8a",
    language: "zh", timezone: 8, access: "wifi", region: "CN", tz_name: "Asia/Shanghai", tz_offset: 28800,
    cdid: d.cdid, openudid: d.openudid, clientudid: d.clientudid, ipv6_list: [], sim_serial_number: [],
    oaid: { req_id: d.cdid, hw_id_version_code: "0", take_ms: "6", is_track_limited: "false", query_times: "1", id: d.cdid, time: String(now - 200) },
    oaid_may_support: true, req_id: d.clientudid, device_platform: "android", guest_mode: 0,
    is_system_app: 0, sdk_flavor: "china", device_id: "0", install_id: "0",
    sdk_version: "3.7.2", sdk_target_version: 29, density_dpi: 460, display_density: "xxxhdpi",
    resolution: "2670x1200", apk_first_install_time: now, not_request_sender: 0,
    custom: { is_android_fold: 0, filter_warn: 0, web_ua: "", is_android_pad: 0, client_ipv4: "" }
  };
  const zipped = r.gzip(B.from(JSON.stringify({ magic_tag: "ss_app_log", header, _gen_time: now })));
  // AppLog's envelope fixes the gzip header before hashing it.
  B.from([31, 139, 8, 0, 0, 0, 0, 0, 0, 0]).copy(zipped);
  const seed = r.randomBytes(32);
  const salt = B.from("4dd4c2e6b83162090e52b3c7a6733ba41cb2462b829ab58a196b39db57177524f49baf7f08e8d68d26a72e37c1a95a2f1f05a51892aef2949732b62a38aadd58", "hex");
  const key = r.hash("sha512", B.concat([r.hash("sha512", seed), salt]));
  let plain = B.concat([r.hash("sha512", zipped), zipped]);
  const pad = 16 - plain.length % 16;
  plain = B.concat([plain, B.alloc(pad, pad)]);
  return B.concat([B.from([116, 99, 5, 16, 0, 0]), seed, r.aes(plain, key.slice(0, 16), key.slice(16, 32))]);
}

function _hg_appResponseBytes(response) {
  const r = __hgAppRuntime, B = r.Buffer;
  let bytes = response && response.bodyBase64
    ? B.from(response.bodyBase64, "base64") : B.from(_hg_str(response && response.bodyText));
  if (bytes.length > 2 * 1024 * 1024) throw new Error("response too large");
  if (bytes[0] === 116 && bytes[1] === 99 && bytes[2] === 5 && bytes[3] === 16) {
    if (bytes.length < 118 || (bytes.length - 38) % 16) throw new Error("invalid envelope");
    const salt = B.from("4dd4c2e6b83162090e52b3c7a6733ba41cb2462b829ab58a196b39db57177524f49baf7f08e8d68d26a72e37c1a95a2f1f05a51892aef2949732b62a38aadd58", "hex");
    const key = r.hash("sha512", B.concat([r.hash("sha512", bytes.slice(6, 38)), salt]));
    let plain = r.aes(bytes.slice(38), key.slice(0, 16), key.slice(16, 32), true);
    const pad = plain[plain.length - 1];
    if (pad < 1 || pad > 16 || !plain.slice(-pad).every((b) => b === pad)) throw new Error("invalid padding");
    plain = plain.slice(0, -pad);
    if (plain.length < 64 || !r.hash("sha512", plain.slice(64)).equals(plain.slice(0, 64))) throw new Error("invalid digest");
    bytes = plain.slice(64);
  }
  if (bytes[0] === 31 && bytes[1] === 139) bytes = r.gunzip(bytes);
  if (bytes.length > 2 * 1024 * 1024) throw new Error("response too large");
  return bytes;
}

function _hg_appHeader(response, name) {
  const headers = response && response.headers || {};
  const k = Object.keys(headers).find((key) => key.toLowerCase() === name.toLowerCase());
  return k ? _hg_str(headers[k]) : "";
}

function _hg_appRetryAfter(response) {
  const value = _hg_appHeader(response, "retry-after").trim();
  if (!value) return 0;
  const ms = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - Date.now();
  return Number.isFinite(ms) ? Math.max(0, ms) : 0;
}

function _hg_appRetryAdvice(until) {
  const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
  const wait = seconds >= 60 ? `等待约${Math.ceil(seconds / 60)}分钟后重试` : seconds > 0 ? `等待约${seconds}秒后重试` : "稍后重试";
  return _hg_loginIsAuthenticated() ? `请${wait}。` : `请${wait}，或登录账号后观看。`;
}

function _hg_appLoginHint() {
  return globalThis.Host && Host.capabilities && Host.capabilities.loginTransaction === true && !_hg_loginIsAuthenticated()
    ? { loginMayHelp: "true" } : {};
}

function _hg_appUnavailable() {
  const failure = _hg_appRegistrationFailure;
  const reasons = {
    timeout: "连接超时", network: "网络连接失败", rate_limited: "注册请求暂时受限",
    service: "注册服务暂不可用", http: "注册服务未接受请求", invalid_response: "注册响应格式异常",
    invalid_identity: "未返回有效设备身份", missing_ticket: "未返回游客凭据", unavailable: "注册服务暂不可用"
  };
  return _hg_makeError("BLOCKED", `红果匿名设备注册失败（${reasons[failure.kind] || reasons.unavailable}）。` + _hg_appRetryAdvice(_hg_appBlockedUntil), {
    stage: "device_register", reason: "anonymous_registration_failed", registrationReason: failure.kind, ..._hg_appLoginHint(),
    status: failure.status, retryAfterMs: String(Math.max(0, _hg_appBlockedUntil - Date.now()))
  });
}

function _hg_appEpisodeName(seriesId, vid) {
  const catalog = _hg_appCatalogs.get(seriesId);
  const index = catalog ? catalog.vids.indexOf(vid) : -1;
  return index >= 0 ? `第${index + 1}集` : "所选集";
}

function _hg_appModelUnavailable(seriesId, vid) {
  return _hg_makeError("BLOCKED", `红果匿名播放暂时受限，未能获取${_hg_appEpisodeName(seriesId, vid)}的播放地址。` + _hg_appRetryAdvice(_hg_appModelBlockedUntil), {
    stage: "appPlayback", reason: "anonymous_playback_limited", ..._hg_appLoginHint(),
    retryAfterMs: String(Math.max(0, _hg_appModelBlockedUntil - Date.now()))
  });
}

function _hg_appPlaybackFailure(kind, seriesId, vid, attempts, status) {
  const reasons = {
    timeout: "请求超时", network: "网络连接失败", empty_response: "接口未返回播放数据",
    missing_model: "接口未返回所选集的播放地址", invalid_response: "播放数据格式异常",
    http: "播放服务暂不可用", content_key: "媒体解密信息无效"
  };
  const reason = reasons[kind] || reasons.invalid_response;
  const retried = attempts > 1 ? "已自动重试一次，仍未成功。" : "";
  const code = kind === "timeout" ? "TIMEOUT" : kind === "network" ? "NETWORK" : "UPSTREAM";
  return _hg_makeError(code, `红果匿名播放${_hg_appEpisodeName(seriesId, vid)}失败（${reason}）。${retried}` + _hg_appRetryAdvice(0), {
    stage: "appPlayback", reason: kind, attempts: String(attempts), ...(status ? { status } : {})
  });
}

function _hg_appTimeout(deadline) {
  const left = deadline - Date.now();
  if (left < 200) _hg_throw("TIMEOUT", "红果匿名播放等待超时。" + _hg_appRetryAdvice(0), { stage: "appPlayback" });
  return Math.min(6, left / 1000);
}

async function _hg_registerAppDevice(deadline) {
  if (Date.now() < _hg_appBlockedUntil) throw _hg_appUnavailable();
  const wait = Math.max(0, _hg_appNextRegistration - Date.now());
  if (wait) {
    if (Date.now() + wait + 200 >= deadline) _hg_appTimeout(Date.now());
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  if (Date.now() < _hg_appBlockedUntil) throw _hg_appUnavailable();
  // Delay BEFORE creating the body and signature. The interval is a client policy,
  // not a measured service quota. A single queue also serializes recovery probes.
  _hg_appNextRegistration = Date.now() + 3000;
  let response;
  let failureKind = "network";
  try {
    const r = __hgAppRuntime, now = Date.now(), ts = Math.floor(now / 1000);
    const d = { cdid: _hg_appUUID(), clientudid: _hg_appUUID(), openudid: r.randomBytes(8).toString("hex") };
    const values = _hg_appQuery(d);
    delete values.device_id; delete values.iid;
    Object.assign(values, { tt_data: "a", ts: String(ts), _rticket: String(now), package: "com.phoenix.read" });
    const query = _hg_appQueryString(values), body = _hg_appRegistrationBody(d, now);
    const le = r.Buffer.alloc(4); le.writeUInt32LE(ts, 0);
    response = await _hg_hostHttpRequest({
      authMode: "none", followRedirects: false,
      request: {
        url: "https://log5-applog-lq.fqnovel.com/service/2/device_register/?" + query,
        method: "POST", bodyBase64: body.toString("base64"), timeout: _hg_appTimeout(deadline),
        headers: {
          "User-Agent": _hg_appUserAgent, "Content-Type": "application/octet-stream;tt-data=a",
          Accept: "application/json; charset=utf-8,application/x-protobuf", "Content-Encoding": "gzip",
          "X-Tt-Request-Tag": "t=0;n=1", "Log-Encode-Type": "gzip", Lc: "102", "Sdk-Version": "2",
          "Passport-Sdk-Version": "60755", "Passport-Sdk-Settings": "device_transfer_s_0,device_transfer_ab_1",
          "X-SS-DP": "8662", "X-Vc-Bdturing-Sdk-Version": "4.0.3.cn", "X-Tt-Store-Region": "cn",
          "X-Tt-Store-Region-Src": "did", "X-Khronos": String(ts), "X-Argus": le.toString("base64"),
          "X-SS-Req-Ticket": String(now), "X-SS-STUB": r.hash("md5", body).toString("hex"),
          "X-Gorgon": r.gorgon(query, body, ts, r.randomBytes(2).readUInt16LE(0))
        }
      }
    });
    const status = Number(response && response.status);
    if (status !== 200) {
      failureKind = status === 429 || status === 403 ? "rate_limited" : status >= 500 ? "service" : "http";
      throw new Error("registration HTTP");
    }
    failureKind = "invalid_response";
    const data = JSON.parse(_hg_appResponseBytes(response).toString("utf8"));
    // Prefer string IDs; never round a 19-digit identity through a JS number.
    const identity = (s, n) => typeof s === "string" ? s : Number.isSafeInteger(n) && n > 0 ? String(n) : "";
    d.deviceID = identity(data.device_id_str, data.device_id);
    d.installID = identity(data.install_id_str, data.install_id);
    failureKind = "invalid_identity";
    if (!/^[1-9]\d{0,29}$/.test(d.deviceID) || !/^[1-9]\d{0,29}$/.test(d.installID)) throw new Error("zero or invalid identity");
    const lines = Array.isArray(response.setCookies) ? response.setCookies.slice() : [];
    const header = _hg_appHeader(response, "set-cookie");
    if (header) lines.push(...header.split(/,(?=\s*[\w-]+=)/));
    d.cookies = { install_id: d.installID };
    for (const line of lines) {
      const m = /^\s*([\w-]+)=([^;\r\n]*)/.exec(String(line));
      if (m && ["ttreq", "store-region", "store-region-src"].includes(m[1]) && m[2]) d.cookies[m[1]] = m[2];
    }
    failureKind = "missing_ticket";
    if (!d.cookies.ttreq) throw new Error("guest ticket missing");
    _hg_appRegistrationFailures = 0;
    _hg_appBlockedUntil = 0;
    return d;
  } catch (error) {
    const code = _hg_errorDetails(error).code;
    if (code === "TIMEOUT" || error && (error.name === "TimeoutError" || error.name === "AbortError")) failureKind = "timeout";
    _hg_appRegistrationFailure = { kind: failureKind, status: Number(response && response.status) || 0 };
    _hg_appRegistrationFailures += 1;
    _hg_appBlockedUntil = Date.now() + Math.max(_hg_appRetryAfter(response), Math.min(300000, 60000 * 2 ** (_hg_appRegistrationFailures - 1)));
    throw _hg_appUnavailable();
  }
}

function _hg_hasValidGuestDevice(d) {
  return !!(d && d.deviceID && d.installID && d.cookies && d.cookies.ttreq);
}

async function _hg_getAppDevice(deadline) {
  if (_hg_hasValidGuestDevice(_hg_appGuestDevice)) return _hg_appGuestDevice;
  if (_hg_appGuestPending) return await _hg_appGuestPending;
  const task = _hg_registerAppDevice(deadline).then((d) => {
    _hg_appGuestDevice = d;
    return d;
  });
  _hg_appGuestPending = task;
  task.then(() => { _hg_appGuestPending = null; }, () => { _hg_appGuestPending = null; });
  return await task;
}

function _hg_appRememberCatalog(seriesId, vids, contentType) {
  const type = Number(contentType);
  const old = _hg_appCatalogs.get(seriesId);
  const nextIsNumeric = Array.isArray(vids) && vids.length > 0 && /^\d+$/.test(vids[0]);
  const oldIsNumeric = old && Array.isArray(old.vids) && old.vids.length > 0 && /^\d+$/.test(old.vids[0]);
  const finalVids = oldIsNumeric && !nextIsNumeric ? old.vids : vids;
  _hg_appCatalogs.set(seriesId, { vids: finalVids, type: Number.isInteger(type) && type > 0 ? type : old && old.type || null });
  while (_hg_appCatalogs.size > 16) _hg_appCatalogs.delete(_hg_appCatalogs.keys().next().value);
}

function _hg_appBatch(seriesId, vid) {
  const catalog = _hg_appCatalogs.get(seriesId);
  if (!catalog) _hg_throw("UPSTREAM", "红果未提供本剧内容类型，请刷新剧集详情", { stage: "appCatalog" });
  const i = catalog.vids.indexOf(vid);
  if (i < 0) _hg_throw("NOT_FOUND", "所选集不属于该剧", { stage: "appCatalog" });
  return { type: catalog.type, vids: catalog.vids.slice(i, i + 4) };
}

async function _hg_fetchAppVideoDetail(seriesId, device, deadline, authenticated) {
  const r = __hgAppRuntime;
  const body = r.Buffer.from(JSON.stringify({ series_id: seriesId, biz_param: {
    caller_scene: "single_col", detail_page_version: 0, from_video_id: "", need_all_video_definition: false,
    need_mp4_align: false, source: 4, video_id_type: 1
  } }));
  const signed = r.sign(_hg_appQuery(device), body, Date.now());
  const headers = Object.assign({}, signed.headers, {
    "User-Agent": _hg_appUserAgent, Accept: "application/json", "Content-Type": "application/json; charset=UTF-8",
    "X-SS-DP": "8662", "Sdk-Version": "2", "Passport-Sdk-Version": "50561", Lc: "101"
  });
  if (!authenticated) headers.Cookie = Object.keys(device.cookies).sort().map((k) => k + "=" + device.cookies[k]).join("; ");
  const response = await _hg_hostHttpRequest({
    authMode: authenticated ? "platform_cookie" : "none", followRedirects: false,
    request: {
      url: _hg_appBaseURL + "/novel/player/video_detail/v1/?" + signed.query,
      method: "POST", headers, bodyBase64: body.toString("base64"), timeout: _hg_appTimeout(deadline)
    }
  });
  if (Number(response && response.status) !== 200) throw new Error("detail HTTP");
  const p = JSON.parse(_hg_appResponseBytes(response).toString("utf8"));
  const data = p && p.data && p.data.video_data;
  const raw = data && (data.common || data);
  const type = Number(raw && raw.content_type);
  const returnedID = raw && (raw.series_id_str || (raw.series_id !== undefined ? String(raw.series_id) : ""));
  if (String(p.code) !== "0" || !Number.isInteger(type) || type <= 0 || (returnedID && returnedID !== seriesId)) {
    throw new Error("content type missing or mismatched");
  }
  const vids = (Array.isArray(data && data.video_list) ? data.video_list : [])
    .map((item) => _hg_str(item && (item.vid || item.video_id || item.item_id)).trim())
    .filter((id) => _hg_isVidId(id));
  if (vids.length) {
    _hg_appRememberCatalog(seriesId, vids, type);
  } else {
    const old = _hg_appCatalogs.get(seriesId);
    if (old) _hg_appRememberCatalog(seriesId, old.vids, type);
  }
  const epCnt = _hg_str((raw && raw.episode_cnt) || (data && data.episode_cnt)).trim();
  const epRight = _hg_str((raw && raw.episode_right_text) || (data && data.episode_right_text)).trim();
  return {
    contentType: type,
    groupId: "",
    seriesId,
    name: _hg_str((raw && (raw.series_title || raw.series_name)) || (data && (data.series_title || data.series_name)) || seriesId),
    cover: _hg_httpsURL((raw && raw.series_cover) || (data && data.series_cover)),
    intro: _hg_str((raw && raw.series_intro) || (data && data.series_intro)).trim(),
    episodeText: epRight || (epCnt ? `共${epCnt}集` : (vids.length ? `共${vids.length}集` : "")),
    vids,
    accessibleCount: vids.length || null
  };
}

async function _hg_fetchAppSeriesDetail(seriesId) {
  const deadline = Date.now() + 18000;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const device = await _hg_getAppDevice(deadline);
    try {
      const detail = await _hg_fetchAppVideoDetail(seriesId, device, deadline, false);
      if (detail.vids.length) return detail;
      throw new Error("empty app video list");
    } catch (_) {
      _hg_appGuestDevice = null;
      if (attempt === 1) break;
    }
  }
  _hg_throw("UPSTREAM", "红果官方接口未返回分集目录", { stage: "appCatalog", seriesId });
}

async function _hg_appContentType(seriesId, device, deadline, authenticated) {
  const catalog = _hg_appCatalogs.get(seriesId);
  if (catalog && catalog.type) return catalog.type;
  try {
    const detail = await _hg_fetchAppVideoDetail(seriesId, device, deadline, authenticated);
    return detail.contentType;
  } catch (_) {
    _hg_throw("UPSTREAM", "红果匿名播放获取剧集信息失败。" + _hg_appRetryAdvice(0), { stage: "appCatalog", reason: "catalog_unavailable" });
  }
}

function _hg_appCacheUntil(entry, model, url) {
  const times = [entry && entry.expire_time, entry && entry.expires_at, model.expire_time, model.expires_at, model.url_expire];
  const match = /[?&](?:expire|expires|expires_at|url_expire|x-expires)=(\d{10,13})(?:&|$)/i.exec(url);
  if (match) times.push(match[1]);
  const valid = times.map(Number).filter((n) => Number.isFinite(n) && n >= 1e9).map((n) => n < 1e12 ? n * 1000 : n);
  const until = valid.length ? Math.min(...valid, Date.now() + 300000) : 0;
  return until > Date.now() + 10000 ? until : 0;
}

function _hg_appCached(vid) {
  const hit = _hg_appCache.get(vid);
  if (hit && hit.until > Date.now() + 5000) return hit.media;
  _hg_appCache.delete(vid);
  return null;
}

async function _hg_appResolveBatch(seriesId, vid, epoch, deadline, accountAvailable) {
  const cached = _hg_appCached(vid);
  if (cached) return cached;
  const tryAccount = accountAvailable && Date.now() >= _hg_appAccountRetryAt;
  if (!tryAccount && Date.now() < _hg_appModelBlockedUntil) throw _hg_appModelUnavailable(seriesId, vid);
  const batch = _hg_appBatch(seriesId, vid), r = __hgAppRuntime;
  let lastKind = "invalid_response", attempts = 0, lastStatus = 0;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const authenticated = tryAccount && attempt === 0;
    if (!authenticated && Date.now() < _hg_appModelBlockedUntil) throw _hg_appModelUnavailable(seriesId, vid);
    if (epoch !== _hg_appEpoch) _hg_throw("UPSTREAM", "红果登录状态已变化，请重试", { stage: "appPlayback" });
    const device = authenticated && _hg_appAccountDevice ? _hg_appAccountDevice : await _hg_getAppDevice(deadline);
    if (authenticated) _hg_appAccountDevice = device;
    try {
      batch.type = await _hg_appContentType(seriesId, device, deadline, authenticated);
    } catch (error) {
      if (!authenticated) {
        _hg_appGuestDevice = null;
        throw error;
      }
      _hg_appAccountRetryAt = Date.now() + 60000;
      continue;
    }
    const body = r.gzip(r.Buffer.from(JSON.stringify({
      biz_param: { detail_page_version: 0, device_level: 1, disable_digg_stat: false, disable_video_relate_book: false,
        need_all_video_definition: true, need_mp4_align: false, use_os_player: false, use_server_dns: false,
        use_server_dns_scene: "cold_start_stage", video_platform: 1024 },
      dr_scene: "player", mixed_video_id_map: { [String(batch.type)]: batch.vids }
    })));
    const signed = r.sign(_hg_appQuery(device), body, Date.now());
    const headers = Object.assign({}, signed.headers, {
      "User-Agent": _hg_appUserAgent, Accept: "application/json; charset=utf-8,application/x-protobuf",
      "Content-Type": "application/json; charset=UTF-8", "Content-Encoding": "gzip", "Passport-Sdk-Version": "50561",
      "X-Vc-Bdturing-Sdk-Version": "3.7.2.cn", "X-Tt-Request-Tag": "t=0;n=0", "X-SS-DP": "8662", Lc: "101",
      "Sdk-Version": "2", "X-Xs-From-Web": "0", "X-Tt-Store-Region": "cn", "X-Tt-Store-Region-Src": "did"
    });
    if (!authenticated) headers.Cookie = Object.keys(device.cookies).sort().map((k) => k + "=" + device.cookies[k]).join("; ");
    try {
      attempts += 1;
      lastKind = "network";
      const response = await _hg_hostHttpRequest({
        authMode: authenticated ? "platform_cookie" : "none", followRedirects: false,
        request: {
          url: _hg_appBaseURL + "/novel/player/multi_video_model/player/v1?" + signed.query,
          method: "POST", headers, bodyBase64: body.toString("base64"), timeout: _hg_appTimeout(deadline)
        }
      });
      const status = Number(response && response.status);
      lastStatus = status;
      if (status === 429 || status === 403) {
        if (authenticated) {
          _hg_appAccountRetryAt = Date.now() + Math.max(60000, _hg_appRetryAfter(response));
          lastKind = "http";
          continue;
        }
        _hg_appModelBlockedUntil = Date.now() + Math.max(60000, _hg_appRetryAfter(response));
        throw _hg_appModelUnavailable(seriesId, vid);
      }
      lastKind = "http";
      if (status !== 200) throw new Error("model HTTP");
      lastKind = "invalid_response";
      const bytes = _hg_appResponseBytes(response);
      if (!bytes.length) { lastKind = "empty_response"; throw new Error("empty model response"); }
      const envelope = JSON.parse(bytes.toString("utf8"));
      if ((envelope.code !== undefined && String(envelope.code) !== "0") || !envelope.data) throw new Error("model response rejected");
      if (epoch !== _hg_appEpoch) _hg_throw("UPSTREAM", "红果登录状态已变化，请重试", { stage: "appPlayback" });
      let selected, targetError;
      for (const id of batch.vids) {
        const entry = envelope.data[id];
        try {
          const model = typeof (entry && entry.video_model) === "string" ? JSON.parse(entry.video_model) : entry && entry.video_model;
          if (!model || typeof model !== "object") continue;
          const streams = _hg_selectAppMediaList(model);
          const until = _hg_appCacheUntil(entry, model, streams[0].url);
          if (until) _hg_appCache.set(id, { media: streams, until });
          if (id === vid) selected = streams;
        } catch (error) { if (id === vid) targetError = error; }
      }
      while (_hg_appCache.size > 64) _hg_appCache.delete(_hg_appCache.keys().next().value);
      if (selected) return selected;
      if (targetError && _hg_errorDetails(targetError).context && _hg_errorDetails(targetError).context.stage === "contentKey") lastKind = "content_key";
      else lastKind = "missing_model";
      throw new Error("exact target model missing");
    } catch (error) {
      const code = _hg_errorDetails(error).code;
      if (authenticated) _hg_appAccountRetryAt = Date.now() + 60000;
      else _hg_appGuestDevice = null;
      if (code === "BLOCKED") throw error;
      if (code === "TIMEOUT" || error && (error.name === "TimeoutError" || error.name === "AbortError")) lastKind = "timeout";
      if (code === "NETWORK") lastKind = "network";
      if (lastKind === "timeout" || attempt === 1) break;
      // At most one fresh anonymous identity is used for recovery.
    }
  }
  throw _hg_appPlaybackFailure(lastKind, seriesId, vid, attempts, lastStatus);
}

async function _hg_fetchAppEpisodeMedia(vid, seriesId) {
  const accountAvailable = await _hg_loginAccess();
  const hit = _hg_appCached(vid);
  if (hit) return hit;
  const epoch = _hg_appEpoch, key = epoch + ":" + vid;
  if (_hg_appPending.has(key)) return _hg_appPending.get(key);
  const deadline = Date.now() + 18000;
  const task = _hg_appTail.catch(() => {}).then(() => _hg_appResolveBatch(seriesId, vid, epoch, deadline, accountAvailable));
  _hg_appTail = task.catch(() => {});
  _hg_appPending.set(key, task);
  task.then(() => _hg_appPending.delete(key), () => _hg_appPending.delete(key));
  return task;
}
// JSCore's Host.crypto.base64Decode only returns UTF-8 strings; spade_a is binary.
function _hg_base64Bytes(value) {
  const text = _hg_str(value).trim();
  if (!text || !/^[A-Za-z0-9+/]*={0,2}$/.test(text)) return null;
  const raw = text.replace(/=+$/, "");
  if (raw.length % 4 === 1 || (raw.length !== text.length && text.length % 4 !== 0)) return null;
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = [];
  let bits = 0;
  let buffer = 0;
  for (let i = 0; i < raw.length; i += 1) {
    buffer = (buffer << 6) | alphabet.indexOf(raw[i]);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >>> bits) & 255);
    }
  }
  if (bits && (buffer & ((1 << bits) - 1))) return null;
  return bytes;
}

function _hg_contentKey(spade) {
  const fail = () => _hg_throw("UPSTREAM", "红果媒体密钥不可用，请重试或更新插件", { stage: "contentKey" });
  if (typeof spade !== "string" || spade.length > 1024) return fail();
  const bytes = _hg_base64Bytes(spade.replace(/-/g, "+").replace(/_/g, "/"));
  if (!bytes || bytes.length < 34) return fail();
  const length = Math.min(bytes.length - (bytes[0] ^ bytes[1] ^ bytes[2]) + 47, bytes.length - 1);
  if (length < 33) return fail();
  const previous = [246, 85];
  let decoded = "";
  for (let i = 0; i < length; i += 1) {
    let popcount = 0;
    for (let n = i; n; n >>>= 1) popcount += n & 1;
    const byte = bytes[i + 1];
    decoded += String.fromCharCode(((previous[i % 2] ^ byte) - 21 - popcount) & 255);
    previous[i % 2] = byte;
  }
  const key = decoded.slice(1, 33);
  if (!/^[0-9a-f]{32}$/i.test(key)) return fail();
  return key.toLowerCase();
}

function _hg_appDecryptURL(value, seed) {
  const r = __hgAppRuntime, B = r.Buffer;
  if (!seed || /^https?:\/\//i.test(value)) return value;
  const raw = B.from(value, "base64");
  if (raw.length < 20 || raw[0] !== 168 || raw[2] !== 1 || raw[3] !== 0) return value;
  const salt = B.from("4dd4c2e6b83162090e52b3c7a6733ba41cb2462b829ab58a196b39db57177524f49baf7f08e8d68d26a72e37c1a95a2f1f05a51892aef2949732b62a38aadd58", "hex");
  const key = r.hash("sha512", B.concat([r.hash("sha512", B.from(seed, "base64")), salt]));
  let plain = r.aes(raw.slice(4, 4 + Math.floor((raw.length - 4) / 16) * 16), key.slice(0, 16), key.slice(16, 32), true);
  const pad = plain[plain.length - 1];
  if (pad >= 1 && pad <= 16 && plain.slice(-pad).every((b) => b === pad)) plain = plain.slice(0, -pad);
  return plain.toString("utf8").replace(/\0+$/, "");
}

function _hg_mediaURLs(info, keySeed) {
  const urls = [];
  function add(value) {
    if (Array.isArray(value)) { value.forEach(add); return; }
    if (typeof value !== "string" || value.length > 8192) return;
    let url = _hg_appDecryptURL(value.trim(), keySeed);
    if (!/^https?:\/\//i.test(url) && !url.startsWith("//")) {
      const bytes = _hg_base64Bytes(url);
      if (!bytes) return;
      url = bytes.map((byte) => String.fromCharCode(byte)).join("").trim();
    }
    if (url.startsWith("//")) url = "https:" + url;
    if (/^https?:\/\/[^\s/?#]+(?:[/?#]|$)/i.test(url) && !urls.includes(url)) urls.push(url);
  }
  for (const field of ["main_url", "backup_url", "backup_url_1", "backup_url_2", "backup_urls", "url_list"]) add(info && info[field]);
  return urls;
}

function _hg_appQualityMeta(meta) {
  const defText = _hg_str(meta && meta.definition).trim().toLowerCase();
  const match4k = /4k|2160/.test(defText);
  const defNum = defText.match(/\d+/);
  const width = Math.max(0, _hg_int(meta && meta.vwidth, 0));
  const height = Math.max(0, _hg_int(meta && meta.vheight, 0));
  const rawQuality = match4k
    ? 2160
    : defNum
      ? Number(defNum[0])
      : width && height
        ? Math.min(width, height)
        : width || height;
  const quality = rawQuality > 0 ? rawQuality : 0;
  const label = quality >= 2160
    ? "4K"
    : quality > 0
      ? `${quality}P`
      : (defText ? defText.toUpperCase() : "App高清");
  return { quality, label };
}

function _hg_selectAppMediaList(model) {
  const list = model && model.video_list;
  const variants = Array.isArray(list) ? list : list && typeof list === "object" ? Object.keys(list).sort().map((key) => list[key]) : [];
  const byQuality = new Map();
  let keyError;
  for (const variant of variants) {
    if (!variant || typeof variant !== "object") continue;
    const meta = variant.video_meta || variant;
    const codec = _hg_str(meta.codec_type).toLowerCase();
    if (codec === "bytevc2" || /bytevc2/i.test(_hg_str(variant.gear_des_key))) continue;
    const urls = _hg_mediaURLs(variant, model.key_seed).filter((url) => /^https:\/\/(?:[a-z0-9-]+\.)*(?:qznovelvod|fqnovelvod|douyinvod)\.com(?::443)?[/?]/i.test(url));
    if (!urls.length) continue;
    const encryption = variant.encrypt_info || {};
    const method = _hg_str(encryption.encryption_method).trim().toLowerCase();
    const spade = encryption.spade_a || variant.spade_a;
    const encrypted = !!spade || encryption.encrypt === true || String(encryption.encrypt) === "1" || !!method;
    const qMeta = _hg_appQualityMeta(meta);
    const media = {
      label: qMeta.label,
      quality: qMeta.quality || undefined,
      codec: codec || undefined,
      url: urls[0],
      source: "app",
      userAgent: _hg_appUserAgent,
      headers: { "Referer": "https://novel.snssdk.com/" }
    };
    if (encrypted) {
      try {
        if (method && method !== "cenc-aes-ctr") {
          _hg_throw("UNSUPPORTED", "红果返回了暂不支持的加密方式", { stage: "contentKey" });
        }
        media.decryption = { method: "cenc", key: _hg_contentKey(spade) };
      } catch (error) { keyError = error; continue; }
    }
    const bitrate = Math.max(0, _hg_int(meta.bitrate, 0));
    const score = qMeta.quality * 100000000 + (codec === "h264" || codec === "avc1" ? 10000000 : 0) + bitrate;
    const tierKey = qMeta.quality > 0 ? String(qMeta.quality) : qMeta.label;
    const prev = byQuality.get(tierKey);
    if (!prev || score > prev.score) {
      byQuality.set(tierKey, { media, score });
    }
  }
  const choices = Array.from(byQuality.values()).sort((a, b) => b.score - a.score).map((item) => item.media);
  if (choices.length) return choices;
  if (keyError) throw keyError;
  _hg_throw("NOT_FOUND", "红果官方接口没有返回兼容的播放地址", { stage: "appPlayback" });
}

function _hg_selectAppMedia(model) {
  return _hg_selectAppMediaList(model)[0];
}


const _hg_liveType = "59";
const _hg_baseURL = "https://hongguoduanju.com";
const _hg_webUserAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const _hg_defaultUserName = "红果聚合";
const _hg_categoryCache = new Map();
const _hg_categoryFreshMs = 60 * 1000;
const _hg_categoryFallbackMs = 15 * 60 * 1000;

// 分类与二级题材取自红果短剧网页版导航（hongguoduanju.com），路由仅允许小写字母/数字/连字符。
const _hg_categories = [
  {
    route: "real-drama",
    title: "真人剧",
    subs: [
      ["romance", "爱情"], ["period", "年代"], ["comeback", "逆袭"], ["legend", "传奇"],
      ["growth", "成长"], ["family", "家庭"], ["clan", "家族"], ["cute-kids", "萌宝"],
      ["suspense", "悬疑"], ["thriller", "惊悚"], ["horror", "恐怖"], ["supernatural", "志怪"],
      ["costume", "古装"], ["fantasy", "玄幻"], ["wonder", "奇幻"], ["urban", "都市"],
      ["youth", "青春"], ["comedy", "喜剧"], ["sci-fi", "科幻"], ["disaster", "灾难"],
      ["action-adventure", "动作冒险"], ["war", "战争"], ["variety", "综艺"], ["drama", "剧情"]
    ]
  },
  {
    route: "comic-drama",
    title: "漫剧",
    subs: [
      ["adventure", "冒险"], ["apocalypse", "末世"], ["creative", "脑洞"], ["drama", "剧情"],
      ["fantasy", "玄幻"], ["sci-fi", "科幻"], ["wealthy-family", "豪门"], ["wonder", "奇幻"]
    ]
  },
  {
    route: "ai-drama",
    title: "AI剧",
    subs: [
      ["adventure", "冒险"], ["apocalypse", "末世"], ["creative", "脑洞"], ["drama", "剧情"],
      ["fantasy", "玄幻"], ["sci-fi", "科幻"], ["wealthy-family", "豪门"], ["wonder", "奇幻"]
    ]
  },
  {
    route: "comic",
    title: "漫画",
    subs: []
  }
];

function _hg_makeError(code, message, context) {
  if (globalThis.Host && typeof Host.makeError === "function") {
    return Host.makeError(code || "UNKNOWN", message || "", context || {});
  }
  return new Error(`LP_PLUGIN_ERROR:${JSON.stringify({
    code: String(code || "UNKNOWN"),
    message: String(message || ""),
    context: context || {}
  })}`);
}

function _hg_throw(code, message, context) {
  if (globalThis.Host && typeof Host.raise === "function") {
    Host.raise(code, message, context || {});
  }
  if (globalThis.Host && typeof Host.makeError === "function") {
    throw Host.makeError(code || "UNKNOWN", message || "", context || {});
  }
  throw new Error(`LP_PLUGIN_ERROR:${JSON.stringify({
    code: String(code || "UNKNOWN"),
    message: String(message || ""),
    context: context || {}
  })}`);
}

function _hg_str(value) {
  return value === undefined || value === null ? "" : String(value);
}

function _hg_int(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.floor(number) : fallback;
}

function _hg_isNumericId(value) {
  const text = _hg_str(value).trim();
  return /^\d{1,32}$/.test(text);
}

// 分集 vid: 站方 2026-11 改版后不再是纯数字, 改为 v1_ 开头的不透明串
// (如 v1_DAXB00RUmonq8nIUKv6k6iiI_WY); 数字格式继续兼容。
function _hg_isVidId(value) {
  const text = _hg_str(value).trim();
  return /^[A-Za-z0-9_-]{1,64}$/.test(text);
}

function _hg_isValidRoute(value) {
  return /^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(_hg_str(value).trim());
}

function _hg_httpsURL(value) {
  const url = _hg_str(value).trim();
  if (url.startsWith("//")) return "https:" + url;
  if (url.startsWith("http://")) return "https://" + url.slice(7);
  return url;
}

function _hg_errorDetails(error) {
  if (error && typeof error.code === "string") return error;
  const message = String(error && error.message ? error.message : error);
  const marker = "LP_PLUGIN_ERROR:";
  const start = message.indexOf(marker);
  if (start >= 0) {
    try {
      return JSON.parse(message.slice(start + marker.length));
    } catch (_) {}
  }
  return {};
}

function _hg_isNetworkError(error) {
  const code = _hg_errorDetails(error).code;
  return code === "TIMEOUT" || code === "NETWORK";
}

async function _hg_request(url) {
  let response;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await _hg_hostHttpRequest({
        url,
        method: "GET",
        headers: {
          "User-Agent": _hg_webUserAgent,
          "Referer": _hg_baseURL + "/"
        },
        timeout: 12
      });
      break;
    } catch (error) {
      if (!_hg_isNetworkError(error)) throw error;
      if (attempt === 0) continue;
      const details = _hg_errorDetails(error);
      _hg_throw(details.code, "红果官网连接失败，重试后仍无法访问，请检查网络或代理后再试", Object.assign({}, details.context, {
        attempts: "2"
      }));
    }
  }
  const status = Number(response && (response.status !== undefined ? response.status : response.statusCode));
  if (status === 404) {
    _hg_throw("NOT_FOUND", "该剧集未向网页端开放或已下架", { status });
  }
  if (status >= 400) {
    _hg_throw("UPSTREAM", "红果页面暂时无法访问，请稍后重试", { status });
  }
  return response;
}

// tv 站在架校验 (插件规范: tv 下架即失效): 插件在 tv 站的独立订阅文件
// 存在 = 在架; 下架删除后该地址返回 404 才判定失效; 断网/超时/服务器
// 异常一律放行, 避免误杀。在架缓存 6 小时, 失效缓存 10 分钟 (重新
// 上架可自动恢复)。
// tv check removed for Kinovox native source
const _hg_tvState = { at: 0, dead: false };
async function _hg_assertTvAlive() {
  const now = Date.now();
  const ttl = _hg_tvState.dead ? 600000 : 21600000;
  if (_hg_tvState.at && now - _hg_tvState.at < ttl) {
    if (_hg_tvState.dead) _hg_throw("UNAVAILABLE", "插件失效 来自官方TG群: @tgzby", {});
    return;
  }
  let status = 0;
  try {
    const response = await _hg_hostHttpRequest({
      url: _hg_tvStatusURL,
      method: "GET",
      headers: { "User-Agent": _hg_webUserAgent },
      timeout: 8
    });
    status = Number(response && (response.status !== undefined ? response.status : response.statusCode)) || 0;
  } catch (error) { status = 0; }
  _hg_tvState.at = now;
  _hg_tvState.dead = status === 404;
  if (_hg_tvState.dead) _hg_throw("UNAVAILABLE", "插件失效 来自官方TG群: @tgzby", {});
}

// 网页版各页面把数据内嵌在 window._ROUTER_DATA = {...} 的 JSON 里；
// 用括号配对扫描截取完整 JSON，避免整页 JSON.parse。
function _hg_extractRouterData(html, context) {
  const text = String(html || "");
  const marker = text.match(/(?:window\.)?_ROUTER_DATA\s*=\s*/);
  if (!marker) {
    _hg_throw("UPSTREAM", "红果页面缺少路由数据，页面结构可能已变化", Object.assign({ reason: "no _ROUTER_DATA" }, context || {}));
  }
  const start = marker.index + marker[0].length;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const ch = text.charAt(index);
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === "\"") inString = false;
      continue;
    }
    if (ch === "\"") inString = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, index + 1));
        } catch (error) {
          _hg_throw("UPSTREAM", "红果路由数据解析失败", Object.assign({
            reason: String(error && error.message ? error.message : error)
          }, context || {}));
        }
      }
    }
  }
  _hg_throw("UPSTREAM", "红果路由数据不完整", Object.assign({ reason: "unbalanced braces" }, context || {}));
}

// loaderData 的键名随路由变化（如 player_(series_id)/(vid)/page），按数据特征定位页面数据。
function _hg_loaderPage(routerData, predicate) {
  const loader = routerData && routerData.loaderData;
  if (!loader || typeof loader !== "object") return null;
  const keys = Object.keys(loader);
  for (const key of keys) {
    if (!/_page|\$$|\(/.test(key)) continue;
    const value = loader[key];
    if (value && typeof value === "object" && !Array.isArray(value) && predicate(value)) return value;
  }
  for (const key of keys) {
    const value = loader[key];
    if (value && typeof value === "object" && !Array.isArray(value) && predicate(value)) return value;
  }
  return null;
}

function _hg_dramaToRoom(item, categoryTitle) {
  const data = item && item.video_data && typeof item.video_data === "object" ? item.video_data : item;
  const seriesId = _hg_str(data && data.series_id).trim();
  if (!_hg_isNumericId(seriesId)) return null;
  const cover = _hg_httpsURL(data && data.series_cover);
  const count = _hg_str(data && data.episode_cnt).trim();
  const episodeText = _hg_str(data && data.episode_right_text).trim() || (count ? `共${count}集` : "");
  return {
    userName: _hg_str(categoryTitle).trim() || _hg_defaultUserName,
    roomTitle: _hg_str(data && (data.series_name || data.series_title) || seriesId),
    roomCover: cover,
    userHeadImg: cover,
    liveType: _hg_liveType,
    liveState: "2",
    userId: seriesId,
    roomId: seriesId,
    liveWatchedCount: episodeText
  };
}

function _hg_requireSeriesId(payload) {
  const roomId = _hg_str(payload && payload.roomId).trim();
  if (!_hg_isNumericId(roomId)) {
    _hg_throw("INVALID_ARGS", "a numeric roomId (红果 series_id) is required", { field: "roomId" });
  }
  return roomId;
}

async function _hg_fetchCategoryPage(route, page) {
  const cacheKey = route + ":" + page;
  const cached = _hg_categoryCache.get(cacheKey);
  if (cached && Date.now() - cached.time < _hg_categoryFreshMs) return cached.value;
  const pageURL = page >= 2
    ? `${_hg_baseURL}/category/${route}?page=${encodeURIComponent(String(page))}`
    : `${_hg_baseURL}/category/${route}`;
  let response;
  try {
    response = await _hg_request(pageURL);
  } catch (error) {
    if (cached && _hg_isNetworkError(error) && Date.now() - cached.time < _hg_categoryFallbackMs) {
      return cached.value;
    }
    throw error;
  }
  const routerData = _hg_extractRouterData(response && response.bodyText, { route, page });
  const pageData = _hg_loaderPage(routerData, (value) => Array.isArray(value.recommendList));
  if (!pageData || pageData.isSuccess === false) {
    _hg_throw("UPSTREAM", "红果分类数据不可用，可能是页面结构或访问权限变化", { route, page });
  }
  const items = Array.isArray(pageData.recommendList) ? pageData.recommendList : [];
  const value = {
    rooms: items.map((item) => _hg_dramaToRoom(item, _hg_routeTitle(route))).filter((room) => !!room),
    pagination: pageData.pagination && typeof pageData.pagination === "object" ? pageData.pagination : {}
  };
  _hg_categoryCache.delete(cacheKey);
  _hg_categoryCache.set(cacheKey, { time: Date.now(), value });
  if (_hg_categoryCache.size > 16) _hg_categoryCache.delete(_hg_categoryCache.keys().next().value);
  return value;
}

function _hg_routeTitle(route) {
  const normalized = _hg_str(route).trim();
  for (const category of _hg_categories) {
    if (normalized === category.route || normalized.startsWith(category.route + "/")) {
      const sub = category.subs.find((pair) => normalized === category.route + "/" + pair[0]);
      return sub ? `${sub[1]}·${category.title}` : category.title;
    }
  }
  return _hg_defaultUserName;
}

async function _hg_fetchSeriesDetail(seriesId) {
  const response = await _hg_request(`${_hg_baseURL}/detail?series_id=${encodeURIComponent(seriesId)}`);
  const routerData = _hg_extractRouterData(response && response.bodyText, { seriesId });
  const pageData = _hg_loaderPage(routerData, (value) => value.seriesDetail);
  const detail = pageData && pageData.seriesDetail;
  if (!detail || typeof detail !== "object") {
    _hg_throw("NOT_FOUND", "未找到该剧集详情，剧集可能已下架", { seriesId });
  }
  const vids = (Array.isArray(detail.vid_list) ? detail.vid_list : [])
    .map((vid) => _hg_str(vid).trim())
    .filter((vid) => _hg_isVidId(vid));
  const count = _hg_str(detail.episode_cnt).trim();
  // 此限制仅适用于官网网页回退；官方 App 当前集取流成功后提供完整分集目录，其余集按需验证。
  const rawAccessibleCount = _hg_str(detail.accessible_episode_cnt).trim();
  const accessibleCount = /^\d+$/.test(rawAccessibleCount)
    ? Math.min(Number(rawAccessibleCount), vids.length)
    : null;
  _hg_appRememberCatalog(seriesId, vids, detail.content_type);
  const seasonInfo = detail.season_info && typeof detail.season_info === "object" ? detail.season_info : {};
  return {
    contentType: Number(detail.content_type) || null,
    groupId: _hg_str(seasonInfo.series_group_id).trim(),
    seriesId,
    name: _hg_str(detail.series_name || detail.series_title || seriesId),
    cover: _hg_httpsURL(detail.series_cover),
    intro: _hg_str(detail.series_intro).trim(),
    episodeText: _hg_str(detail.episode_right_text).trim() || (count ? `共${count}集` : ""),
    vids,
    accessibleCount
  };
}

function _hg_firstMediaURL(info) {
  return _hg_mediaURLs(info)[0] || "";
}

// 播放页公开直链兜底。红果网页版把 SEO 直链以 publicVideoSeo 下发
// （available 且 seriesId/itemId 与所请求剧集一致时可用），地址形如
// /video/public/<vid>/360p.mp4——单段 vid 路径，与官方播放器打包代码一致。
function _hg_publicMediaURL(pageData, seriesId, vid) {
  const seo = pageData && pageData.publicVideoSeo;
  if (!seo || typeof seo !== "object" || !seo.available) return "";
  if (_hg_str(seo.seriesId).trim() !== seriesId) return "";
  if (_hg_str(seo.itemId).trim() !== vid) return "";
  return `${_hg_baseURL}/video/public/${encodeURIComponent(vid)}/360p.mp4`;
}

async function _hg_fetchWebEpisodeMedia(seriesId, vid, allowRetry) {
  const pageURL = `${_hg_baseURL}/player/${encodeURIComponent(seriesId)}/${encodeURIComponent(vid)}`;
  const response = await _hg_request(pageURL);
  const routerData = _hg_extractRouterData(response && response.bodyText, { seriesId, vid });
  const pageData = _hg_loaderPage(routerData, (value) => value.video_player_info || value.publicVideoSeo);
  if (!pageData || pageData.isSuccess === false) {
    _hg_throw("UPSTREAM", "红果播放页数据不可用，可能是页面结构或访问权限变化", { seriesId, vid });
  }
  const pageVid = _hg_str(pageData.vid).trim();
  const pageSeriesId = _hg_str(pageData.series_id).trim();
  const identityMismatch = (pageVid && pageVid !== vid) || (pageSeriesId && pageSeriesId !== seriesId);
  // 无 cookie 首访会被 302 到"pc_locked"首集预览页；宿主在该次飞行中已吸收
  // ttwid，重试一次即携带 cookie 命中本集正式页。
  if (identityMismatch && allowRetry !== false) {
    return await _hg_fetchWebEpisodeMedia(seriesId, vid, false);
  }
  if (identityMismatch) {
    _hg_throw("NOT_FOUND", "红果未返回所选集的播放地址，请刷新选集后重试", { seriesId, vid });
  }
  // 首选完整信息（多清晰度/多编码）；缺失或未给地址时退回公开 360p 直链。
  if (pageData.video_player_info) {
    const url = _hg_firstMediaURL(pageData.video_player_info);
    if (url) {
      return { url, source: "web", userAgent: _hg_webUserAgent, headers: { "Referer": _hg_baseURL + "/" } };
    }
  }
  const publicURL = _hg_publicMediaURL(pageData, seriesId, vid);
  if (publicURL) {
    return { url: publicURL, source: "web-public", userAgent: _hg_webUserAgent, headers: { "Referer": _hg_baseURL + "/" } };
  }
  _hg_throw("NOT_FOUND", "该集未提供公开播放地址，可能需要登录或已下架", { seriesId, vid });
}

async function _hg_requestJSON(path, bodyObject) {
  let response;
  try {
    response = await _hg_hostHttpRequest({
      authMode: _hg_loginIsAuthenticated() ? "platform_cookie" : "none",
      request: {
        url: _hg_baseURL + path,
        method: bodyObject ? "POST" : "GET",
        headers: {
          "User-Agent": _hg_webUserAgent,
          "Referer": _hg_baseURL + "/",
          "Content-Type": "application/json"
        },
        body: bodyObject ? JSON.stringify(bodyObject) : undefined,
        timeout: 12
      }
    });
  } catch (error) {
    const details = _hg_errorDetails(error);
    _hg_throw(details.code || "NETWORK", "红果官网接口连接失败，请检查网络或代理后再试", Object.assign({}, details.context, { path }));
  }
  const status = Number(response && (response.status !== undefined ? response.status : response.statusCode));
  if (status >= 400) {
    _hg_throw(status === 404 ? "NOT_FOUND" : status === 403 ? "UNAVAILABLE" : "UPSTREAM", "红果官网接口暂时不可用，请稍后重试", { path, status });
  }
  let parsed;
  try {
    parsed = JSON.parse(response && response.bodyText);
  } catch (error) {
    _hg_throw("UPSTREAM", "红果官网接口返回了无法解析的数据", { path });
  }
  return parsed;
}

// 受保护集的网页播放数据。官网播放器对非公开集调用
// POST /api/video/protected/play-info（body: series_id/item_id/definition），
// 返回 play_info{main_url,backup_url,...}，direct mp4 可 Range 采样。
// definition 仅 360p/480p/720p 有效；720p 优先，逐级回退。
// 上游偶发瞬时抖动（5xx/网络错误/空地址）会吞掉整档清晰度；
// 对可重试错误在原清晰度上重试一次，403（未开播/无权限）不重试。
function _hg_protectRetryable(error) {
  const code = _hg_errorDetails(error).code;
  // 403(UNAVAILABLE)=未开播/无权限，语义确定不重试；其余传输层错误重试。
  return code === "UPSTREAM" || code === "NETWORK" || code === "TIMEOUT";
}

// 1.2.0：内嵌网页播放器 DRM 模块（hongguo_keyvm.js 预载），在宿主内直接派生 CENC 内容密钥。
// 派生确定性：同 kid+player_access_key 恒得同 key（ffmpeg 对真实 720p 流解密验证）。
const _hg_webKeyCache = new Map();

// 1.3.0 dualStream protocol (docs/runtime/DualStreamPlaybackProtocol.md):
// play_info.audio is an independent CENC audio stream sharing the video kid and
// content key (verified: same kid, AAC stereo, duration matches the video).
// The key itself still travels only in the top-level decryption field.
function _hg_dualStreamSupported() {
  try {
    return !!(globalThis.Host && Host.capabilities && Host.capabilities.dualStream === true);
  } catch (error) {
    return false;
  }
}

function _hg_attachAudioFromPlayInfo(playInfo, media) {
  const audio = playInfo && playInfo.audio && typeof playInfo.audio === "object" ? playInfo.audio : null;
  if (!audio || !_hg_dualStreamSupported()) return;
  let audioURL = _hg_str(audio.main_url).trim() || _hg_str(audio.backup_url).trim();
  if (audioURL.startsWith("//")) audioURL = "https:" + audioURL;
  if (audioURL.startsWith("http://")) audioURL = "https://" + audioURL.slice(7);
  if (!/^https:\/\//.test(audioURL)) return;
  media.audioUrl = audioURL;
  media.audioHeaders = { "Referer": _hg_baseURL + "/" };
}
async function _hg_deriveWebKey(kid, vid, secretKey) {
  const cacheId = kid + "|" + secretKey;
  if (_hg_webKeyCache.has(cacheId)) return _hg_webKeyCache.get(cacheId);
  const drm = typeof globalThis.__hgDrmExports === "function" ? globalThis.__hgDrmExports() : null;
  if (!drm || !drm.XGSecretKey) {
    _hg_throw("UNSUPPORTED", "内嵌密钥派生模块不可用", { stage: "contentKey" });
  }
  let key = null;
  try {
    const inst = new drm.XGSecretKey({ kid, vid, secretKey, useEME: false, useUnionInfoDRM: false });
    const kv = await inst.getKeyValue();
    const candidate = kv && kv.clearKeys ? kv.clearKeys[kid] : null;
    if (_hg_str(candidate).trim().length > 0) key = _hg_str(candidate).trim();
  } catch (error) {
    _hg_throw("UPSTREAM", "内嵌密钥派生失败", { stage: "contentKey", reason: _hg_errorDetails(error).message });
  }
  if (!/^[0-9a-fA-F]{32}$/.test(key || "")) {
    _hg_throw("UPSTREAM", "内嵌密钥派生结果非法", { stage: "contentKey" });
  }
  const normalized = key.toLowerCase();
  if (_hg_webKeyCache.size > 64) _hg_webKeyCache.clear();
  _hg_webKeyCache.set(cacheId, normalized);
  return normalized;
}

// 可选外置 key 助手兜底（内嵌 VM 在宿主里初始化失败时使用）。
async function _hg_fetchHelperKey(seriesId, vid, definition) {
  const helper = await _hg_hostHttpRequest({
    url: "http://127.0.0.1:8777/get?series=" + encodeURIComponent(seriesId)
      + "&vid=" + encodeURIComponent(vid) + "&def=" + encodeURIComponent(definition),
    method: "GET", timeout: 60
  });
  const helperRaw = _hg_str(helper && helper.bodyText).trim();
  if (!helperRaw || helperRaw.length >= 65536) return null;
  const helperData = JSON.parse(helperRaw);
  const helperKey = _hg_str(helperData && helperData.key).trim();
  if (!helperData.ok || !/^[0-9a-fA-F]{32}$/.test(helperKey)) return null;
  return { key: helperKey.toLowerCase(), mainUrl: _hg_str(helperData.main_url).trim() };
}

async function _hg_fetchProtectedOnce(seriesId, vid, definition) {
  const payload = await _hg_requestJSON("/api/video/protected/play-info", {
    series_id: seriesId,
    item_id: vid,
    definition
  });
  const playInfo = payload && payload.play_info;
  const url = playInfo && (_hg_str(playInfo.main_url).trim() || _hg_str(playInfo.backup_url).trim());
  if (!url) {
    _hg_throw("UPSTREAM", "红果受保护集播放数据缺少地址", { seriesId, vid, definition });
  }
  const media = {
    url,
    source: "web-protected",
    userAgent: _hg_webUserAgent,
    headers: { "Referer": _hg_baseURL + "/" }
  };
  _hg_attachAudioFromPlayInfo(playInfo, media);
  const accessKey = _hg_str(playInfo.player_access_key).trim();
  // 宿主 LivePlaybackDecryption 契约：{method:"cenc", key:恰好32位hex}；
  // 缺 method 或 key 非 32hex 都会让 LiveQualityDetail 解码失败。
  if (/^[0-9a-fA-F]{32}$/.test(accessKey)) {
    media.decryption = { method: "cenc", key: accessKey.toLowerCase() };
  } else {
    // 受保护 play-info 实测各清晰度均为加密 dash（都带 kid）；无 kid 视为上游明文流，
    // 按未加密交付（1.1.0 语义）。有 kid 但派生不出密钥时不能交付解不开的流。
    const kid = _hg_str(playInfo.kid).trim();
    if (!kid) return media;
    let helperError;
    try {
      media.decryption = { method: "cenc", key: await _hg_deriveWebKey(kid, vid, accessKey) };
      return media;
    } catch (vmError) { helperError = vmError; }
    try {
      const helper = await _hg_fetchHelperKey(seriesId, vid, definition);
      if (helper) {
        if (helper.mainUrl) media.url = helper.mainUrl;
        media.decryption = { method: "cenc", key: helper.key };
        return media;
      }
    } catch (serviceError) { /* 助手未运行是常态 */ }
    if (helperError) throw helperError;
    _hg_throw("UPSTREAM", "受保护流缺少可用解密密钥", { seriesId, vid, definition });
  }
  return media;
}

// 官网受保护集的公开兜底流：fallback-play-info 返回未加密 mp4（avc1、无 senc/tenc），
// 宿主无需解密即可直接播；仅在 play-info 加密主路全部失败后使用。
async function _hg_fetchProtectedFallbackMedia(vid) {
  const payload = await _hg_requestJSON("/api/video/protected/fallback-play-info", { item_id: vid });
  const url = payload && _hg_str(payload.main_url).trim();
  if (!url) {
    _hg_throw("UPSTREAM", "红果公开兜底流缺少地址", { vid });
  }
  return {
    url,
    source: "web-public-fallback",
    userAgent: _hg_webUserAgent,
    headers: { "Referer": _hg_baseURL + "/" }
  };
}

async function _hg_fetchProtectedEpisodeMedia(seriesId, vid) {
  const definitions = ["720p", "480p", "360p"];
  let lastError;
  for (const definition of definitions) {
    try {
      return await _hg_fetchProtectedOnce(seriesId, vid, definition);
    } catch (error) {
      lastError = error;
      if (!_hg_protectRetryable(error)) continue;
      try {
        return await _hg_fetchProtectedOnce(seriesId, vid, definition);
      } catch (retryError) {
        lastError = retryError;
      }
    }
  }
  throw lastError || _hg_makeError("UPSTREAM", "红果受保护集播放数据不可用", { seriesId, vid });
}

// 1.2.0：内嵌 DRM VM 可用时优先走加密高清梯子（720p 真解密），
// 派生不可用/失败时保持 1.1.0 顺序（公开兜底流优先，宿主零解密依赖）。
function _hg_keyvmAvailable() {
  try {
    const drm = typeof globalThis.__hgDrmExports === "function" ? globalThis.__hgDrmExports() : null;
    return !!(drm && drm.XGSecretKey);
  } catch (error) { return false; }
}

// App playback is one MP4 with both tracks. Web fallback also stays muxed,
// including on hosts that advertise the older dualStream protocol.
async function _hg_fetchEpisodeMedia(seriesId, vid) {
  let appError;
  if (!_hg_appCatalogs.has(seriesId)) await _hg_fetchSeriesDetail(seriesId);
  try {
    const appRes = await _hg_fetchAppEpisodeMedia(vid, seriesId);
    return Array.isArray(appRes) ? appRes[0] : appRes;
  }
  catch (error) { appError = error; }
  try { return await _hg_fetchProtectedFallbackMedia(vid); }
  catch (_) { /* Try the independent public page last. */ }
  try { return await _hg_fetchWebEpisodeMedia(seriesId, vid); }
  catch (_) { throw appError; }
}

async function _hg_getPlayback(roomId, requestedVid) {
  const seriesId = _hg_requireSeriesId({ roomId });
  const opened = await _hg_fetchSeriesDetail(seriesId);
  if (!opened.vids.length) _hg_throw("NOT_FOUND", "该剧没有返回剧集列表", { seriesId });
  // 速度优化：初始集大概率就在打开的这一季里，先把它的取流（App 注册/批量
  // 接口，是整条链最慢的一段）与下面的跨季聚合发现并行启动，两边只依赖已
  // 到手的详情数据；聚合最终不用这份结果时其失败被静默丢弃。
  const earlyVid = !requestedVid || opened.vids.includes(requestedVid)
    ? (requestedVid || opened.vids[0]) : "";
  let earlyMedia = null;
  if (earlyVid) {
    earlyMedia = _hg_fetchEpisodeMedia(seriesId, earlyVid);
    earlyMedia.catch(() => {});
  }
  // 跨季聚合：同组多季时按季分组返回（1.2.0 起普通播放器模式：一季一条
  // 线路，点线路名换季；当前季排最前，其余季按季号升序）；聚合不成立
  // （单季/无分组信息/发现失败）时走与官方 1.3.9 完全一致的单季路径。
  const seasons = await _hg_resolveSeasons(opened);
  if (seasons) return await _hg_buildMergedPlayback(opened, seasons, requestedVid, earlyVid, earlyMedia);
  const detail = opened;
  if (requestedVid && !detail.vids.includes(requestedVid)) {
    _hg_throw("NOT_FOUND", "所选集不属于该剧，请刷新剧集列表", { seriesId, vid: requestedVid });
  }
  const initialVid = requestedVid || detail.vids[0];
  const initialMedia = earlyMedia ? await earlyMedia : await _hg_fetchEpisodeMedia(seriesId, initialVid);
  // Catalog entries are not a promise that each upstream model is available.
  // Each selection refreshes its own URL and key; no first-episode placeholder.
  const playable = detail.vids.map((vid, index) => {
    const media = vid === initialVid ? initialMedia : null;
    const quality = {
      roomId: seriesId, title: `选集 · 第${index + 1}集`, qn: index + 1,
      url: media ? media.url : "", liveCodeType: "flv", liveType: _hg_liveType,
      requestContext: { vid, episode: String(index + 1) },
      playbackHints: { isLive: false, selectionBehavior: "refreshOnSelect", preferredEngines: ["mePlayer", "avPlayer"] }
    };
    if (media) {
      quality.userAgent = media.userAgent;
      quality.headers = media.headers;
      if (media.decryption) quality.decryption = media.decryption;
    }
    return quality;
  });
  if (requestedVid) {
    const i = playable.findIndex((q) => q.requestContext.vid === requestedVid);
    if (i > 0) playable.unshift(playable.splice(i, 1)[0]);
  }
  return [{ cdn: "选集", qualitys: playable }];
}

async function _hg_buildMergedPlayback(opened, seasons, requestedVid, earlyVid, earlyMedia) {
  const seriesId = opened.seriesId;
  const selfEntry = seasons.find((entry) => entry.detail.seriesId === seriesId)
    || { no: _hg_seasonNo(opened.name), detail: opened };
  const entries = [selfEntry].concat(seasons.filter((entry) => entry.detail.seriesId !== seriesId));
  let initialEntry = entries[0];
  if (requestedVid) {
    const hit = entries.find((entry) => entry.detail.vids.includes(requestedVid));
    if (!hit) {
      _hg_throw("NOT_FOUND", "所选集不属于该剧，请刷新剧集列表", { seriesId, vid: requestedVid });
    }
    initialEntry = hit;
  }
  const initialVid = requestedVid || initialEntry.detail.vids[0];
  const initialMedia = (earlyMedia && initialVid === earlyVid)
    ? await earlyMedia
    : await _hg_fetchEpisodeMedia(initialEntry.detail.seriesId, initialVid);
  // 1.2.0：普通播放器模式——每一季是一条独立线路（cdn 组），用户在播放器
  // 里点线路名即可换季（显季）；集号在各季内独立编号。初始季（打开的季，
  // 或深链集所在季）排第一组，组内初始集排第一位。
  const groups = entries.map((entry) => {
    const label = _hg_seasonLabel(entry.detail, entry.no);
    const qualitys = entry.detail.vids.map((vid, index) => {
      const media = vid === initialVid ? initialMedia : null;
      const quality = {
        roomId: seriesId,
        title: `${label} · 第${index + 1}集`,
        qn: index + 1,
        url: media ? media.url : "",
        liveCodeType: "flv",
        liveType: _hg_liveType,
        requestContext: { vid, episode: String(index + 1), seriesId: entry.detail.seriesId, season: String(entry.no || 0) },
        playbackHints: { isLive: false, selectionBehavior: "refreshOnSelect", preferredEngines: ["mePlayer", "avPlayer"] }
      };
      if (media) {
        quality.userAgent = media.userAgent;
        quality.headers = media.headers;
        if (media.decryption) quality.decryption = media.decryption;
        if (media.audioUrl) quality.audioUrl = media.audioUrl;
        if (media.audioHeaders) quality.audioHeaders = media.audioHeaders;
        if (media.audioUserAgent) quality.audioUserAgent = media.audioUserAgent;
      }
      return quality;
    });
    return { cdn: label, qualitys };
  });
  const gi = entries.indexOf(initialEntry);
  if (gi > 0) groups.unshift(groups.splice(gi, 1)[0]);
  if (requestedVid) {
    const g = groups[0];
    const i = g.qualitys.findIndex((q) => q.requestContext.vid === requestedVid);
    if (i > 0) g.qualitys.unshift(g.qualitys.splice(i, 1)[0]);
  }
  return groups;
}

function _hg_seriesIdFromText(text) {
  const input = _hg_str(text).trim();
  if (_hg_isNumericId(input)) return input;
  const patterns = [
    /hongguoduanju\.com\/player\/(\d+)\/(?:\d+)/i,
    /hongguoduanju\.com\/detail\?(?:[^#]*&)?series_id=(\d+)/i,
    /[?&]series_id=(\d+)/i
  ];
  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match && _hg_isNumericId(match[1])) return match[1];
  }
  return "";
}

function _hg_firstURL(text) {
  const match = String(text || "").match(/https?:\/\/[^\s|]+/i);
  return match ? String(match[0]).replace(/[),，。】]+$/g, "") : "";
}

// 1.2.1：官网搜索页改为纯前端渲染（页面不再内嵌 _ROUTER_DATA.searchList），
// 搜索改走页面同源 JSON 接口 GET /api/search/result?query=&page=（与网页 App 同参数）。
// 接口约束：query 非空且不超过 30 字符，超出返回 400 invalid_query。
const _hg_searchQueryMaxChars = 30;

function _hg_parseSearchResult(response) {
  let data = null;
  try {
    data = JSON.parse(response && response.bodyText);
  } catch (_) { data = null; }
  if (!data || !Array.isArray(data.searchList)) {
    _hg_throw("UPSTREAM", "红果搜索接口返回结构变化，请升级插件后重试", { reason: "missing searchList" });
  }
  return data.searchList;
}

async function _hg_searchRaw(keyword, page) {
  if (_hg_str(keyword).length > _hg_searchQueryMaxChars) {
    _hg_throw("INVALID_ARGS", "搜索词过长，请输入 30 字以内的关键词", { field: "keyword", maxChars: String(_hg_searchQueryMaxChars) });
  }
  const requestURL = `${_hg_baseURL}/api/search/result?query=${encodeURIComponent(keyword)}&page=${String(page)}`;
  const response = await _hg_request(requestURL);
  const list = _hg_parseSearchResult(response);
  let data = null;
  try { data = JSON.parse(response && response.bodyText); } catch (_) { data = null; }
  return { list, hasMore: !!(data && data.hasMore) };
}

async function _hg_searchSeries(keyword, page) {
  const raw = await _hg_searchRaw(keyword, page);
  return raw.list
    .map((item) => _hg_dramaToRoom(item, _hg_defaultUserName))
    .filter((room) => !!room);
}

// ---- 跨季聚合（基于官方 1.3.9 基线移植） -------------------------------------------------------
// 红果没有季/部数据层级：同一部的各季是独立 series，靠详情里的
// season_info.series_group_id 归组。聚合只认 group_id 相同的剧目，
// 标题季号（第N季/部、结尾裸数字、「主标题+数字：副标题」三种写法）
// 只用来发现候选与缺季探测，最终一律以详情 group_id 校验，防同名诱饵。
// 算法与用户提供的 TVBox 参考实现（upload-9.py 的 _hg_seasons）对齐。
const _hg_SEASON_RE = /第\s*([0-9]{1,3}|[一二三四五六七八九十]{1,3})\s*[季部]/;
const _hg_CN_DIGITS = "零一二三四五六七八九十";

function _hg_numVal(text) {
  const t = _hg_str(text).trim();
  if (/^\d+$/.test(t)) return Number(t);
  if (t === "十") return 10;
  if (t.startsWith("十")) {
    const rest = t.slice(1);
    return 10 + (rest && _hg_CN_DIGITS.indexOf(rest) > 0 ? _hg_CN_DIGITS.indexOf(rest) : 0);
  }
  const tenAt = t.indexOf("十");
  if (tenAt > 0) {
    const head = _hg_CN_DIGITS.indexOf(t.slice(0, tenAt));
    const tail = t.slice(tenAt + 1);
    const tailVal = tail ? _hg_CN_DIGITS.indexOf(tail) : 0;
    return (head > 0 ? head : 1) * 10 + (tailVal > 0 ? tailVal : 0);
  }
  const single = _hg_CN_DIGITS.indexOf(t);
  return single > 0 ? single : 0;
}

function _hg_cnStr(n) {
  const num = Math.floor(Number(n) || 0);
  if (num <= 0) return String(num);
  if (num <= 10) return _hg_CN_DIGITS.charAt(num);
  if (num < 20) return "十" + _hg_CN_DIGITS.charAt(num % 10);
  if (num < 100) {
    const rest = num % 10;
    return _hg_CN_DIGITS.charAt(Math.floor(num / 10)) + "十" + (rest ? _hg_CN_DIGITS.charAt(rest) : "");
  }
  return String(num);
}

function _hg_splitTitle(name) {
  const raw = _hg_str(name).trim();
  for (const sep of ["：", ":"]) {
    const at = raw.indexOf(sep);
    if (at > 0 && at < raw.length - 1) return [raw.slice(0, at).trim(), raw.slice(at + 1).trim()];
  }
  return [raw, ""];
}

// 结尾裸数字季号（「……我终于发达了7」）。不用后行断言（JSCore 版本差异），
// 手工确认数字串前一位不是数字，避免把 1980/2024 这类年份当季号。
function _hg_tailSeasonNo(name) {
  const text = _hg_str(name);
  const match = /([0-9]{1,3}|[一二三四五六七八九十]{1,3})\s*$/.exec(text);
  if (!match) return 0;
  if (match.index > 0 && /[0-9]/.test(text.charAt(match.index - 1))) return 0;
  const n = _hg_numVal(match[1]);
  return n > 0 && n <= 99 ? n : 0;
}

function _hg_mainTailSeasonNo(main) {
  const text = _hg_str(main);
  const paren = /[（(]\s*([0-9]{1,2})\s*[)）]\s*$/.exec(text);
  if (paren) {
    const n = Number(paren[1]);
    return n > 0 && n <= 99 ? n : 0;
  }
  const match = /([0-9]{1,2})\s*$/.exec(text);
  if (!match) return 0;
  if (match.index > 0 && /[0-9]/.test(text.charAt(match.index - 1))) return 0;
  const n = Number(match[1]);
  return n > 0 && n <= 99 ? n : 0;
}

function _hg_seasonNo(name) {
  const text = _hg_str(name);
  const marked = _hg_SEASON_RE.exec(text);
  if (marked) return _hg_numVal(marked[1]);
  const tail = _hg_tailSeasonNo(text);
  if (tail) return tail;
  const parts = _hg_splitTitle(text);
  if (parts[1]) return _hg_mainTailSeasonNo(parts[0]);
  return 0;
}

function _hg_bareStyle(name) {
  return !_hg_SEASON_RE.test(_hg_str(name));
}

// 「主标题+季号：副标题」写法里剥掉季号的主标题；不适用时返回空串。
function _hg_mainStyle(name) {
  const raw = _hg_str(name).trim();
  const parts = _hg_splitTitle(raw);
  const main = parts[0];
  const sub = parts[1];
  if (!sub || main.length < 4 || main.length > 12) return "";
  if (_hg_SEASON_RE.test(raw) || _hg_tailSeasonNo(raw)) return "";
  let stripped = main;
  const parenTail = /[（(]\s*[0-9]{1,2}\s*[)）]\s*$/.exec(main);
  if (parenTail) {
    stripped = main.slice(0, parenTail.index);
  } else {
    const digitTail = /([0-9]{1,2})\s*$/.exec(main);
    if (digitTail && !(digitTail.index > 0 && /[0-9]/.test(main.charAt(digitTail.index - 1)))) {
      stripped = main.slice(0, digitTail.index);
    }
  }
  stripped = stripped.replace(/[\s·\-—_]+$/g, "").trim();
  if (stripped === main && /[0-9]/.test(main.slice(-2))) return "";
  return stripped;
}

function _hg_baseName(name) {
  const raw = _hg_str(name).trim();
  let base = raw.replace(new RegExp(_hg_SEASON_RE.source, "g"), "").replace(/[：:·\-—_\s]+$/g, "").trim();
  if (base === raw) {
    const match = /([0-9]{1,3}|[一二三四五六七八九十]{1,3})\s*$/.exec(raw);
    if (match && !(match.index > 0 && /[0-9]/.test(raw.charAt(match.index - 1)))) {
      const stripped = raw.slice(0, match.index).replace(/[\s·\-—_：:.、]+$/g, "").trim();
      if (stripped.length >= 4 && stripped !== raw) base = stripped;
    }
  }
  return base.length >= 4 ? base : "";
}

function _hg_probeKws(base, n, name) {
  const mainRef = _hg_mainStyle(name);
  if (mainRef) {
    const parts = _hg_splitTitle(name);
    if (_hg_mainTailSeasonNo(parts[0])) return [];
    return [mainRef + String(n) + "：" + parts[1]];
  }
  if (_hg_bareStyle(name)) return [base + String(n)];
  return [base + "第" + _hg_cnStr(n) + "季"];
}

async function _hg_searchCandidates(keyword, pages, limit) {
  const out = [];
  const seen = new Set();
  const absorb = (raw) => {
    for (const item of raw.list) {
      const data = item && item.video_data && typeof item.video_data === "object" ? item.video_data : item;
      const csid = _hg_str(data && data.series_id).trim();
      if (!_hg_isNumericId(csid) || seen.has(csid)) continue;
      seen.add(csid);
      out.push({
        seriesId: csid,
        name: _hg_str((item && item.name) || (data && (data.series_name || data.series_title)) || "")
      });
      if (out.length >= (limit || 40)) return false;
    }
    return true;
  };
  let first;
  try {
    first = await _hg_searchRaw(keyword, 1);
  } catch (error) {
    return out;
  }
  if (!absorb(first)) return out;
  // 后续页并行拉取（结果仍按页序合并），省下逐页串行等待。
  if (first.hasMore && pages > 1) {
    const rest = await Promise.all(
      Array.from({ length: pages - 1 }, (_, i) => _hg_searchRaw(keyword, i + 2).catch(() => null))
    );
    for (const raw of rest) {
      if (!raw) break;
      if (!absorb(raw)) break;
      if (!raw.hasMore) break;
    }
  }
  return out;
}

async function _hg_fetchDetailSafe(seriesId) {
  try {
    return await _hg_fetchSeriesDetail(seriesId);
  } catch (error) {
    return null;
  }
}

const _hg_seasonCache = new Map();
const _hg_seasonCacheTTL = 15 * 60 * 1000;

// 返回 [{no, detail}]（按季号升序，含打开的那一季）或 null（单季/无法聚合）。
// 任何一步失败都回落单季，绝不让聚合失败拖垮播放本身。
async function _hg_resolveSeasons(opened) {
  const sid = opened.seriesId;
  const cacheKey = "season:" + sid;
  const cached = _hg_seasonCache.get(cacheKey);
  if (cached && Date.now() - cached.time < _hg_seasonCacheTTL) return cached.value;
  const finish = (value) => {
    _hg_seasonCache.set(cacheKey, { time: Date.now(), value });
    if (value) {
      for (const entry of value) {
        _hg_seasonCache.set("season:" + entry.detail.seriesId, { time: Date.now(), value });
      }
    }
    if (_hg_seasonCache.size > 32) _hg_seasonCache.delete(_hg_seasonCache.keys().next().value);
    return value;
  };
  try {
    const gid = opened.groupId;
    if (!gid) return finish(null);
    const base = _hg_baseName(opened.name);
    if (!base) return finish(null);
    const openedNo = _hg_seasonNo(opened.name);
    const mainRef = _hg_mainStyle(opened.name);
    const known = new Map();
    known.set(openedNo || 1, sid);
    const extra = [];
    const candidates = await _hg_searchCandidates(base, 2, 40);
    for (const cand of candidates) {
      let n = _hg_seasonNo(cand.name);
      if (!n && mainRef && _hg_mainStyle(cand.name) === mainRef) n = 1;
      if (n && !known.has(n)) known.set(n, cand.seriesId);
      else if (!n) extra.push(cand.seriesId);
    }
    const found = new Map();
    found.set(sid, opened);
    const toFetch = [];
    for (const csid of known.values()) {
      if (csid !== sid && !toFetch.includes(csid)) toFetch.push(csid);
    }
    if (extra.length && !toFetch.includes(extra[0])) toFetch.push(extra[0]);
    const batch = toFetch.slice(0, 12);
    for (let at = 0; at < batch.length; at += 6) {
      const chunk = batch.slice(at, at + 6);
      const details = await Promise.all(chunk.map((csid) => _hg_fetchDetailSafe(csid)));
      details.forEach((detail, ix) => {
        const csid = chunk[ix];
        if (!detail) return;
        if (detail.groupId !== gid) {
          // 同名诱饵：标题像第 N 季但其实是别的剧，释放季号名额给缺季探测。
          for (const [no, id] of [...known.entries()]) {
            if (id === csid) known.delete(no);
          }
          return;
        }
        found.set(csid, detail);
      });
    }
    // 缺失季定向探测（与参考实现同门槛：已确认≥2季，或打开的剧自带季号，
    // 或主标题写法成立；每轮最多探 4 个缺号）。
    const verifiedNos = new Set();
    for (const detail of found.values()) {
      const n = _hg_seasonNo(detail.name);
      if (n) verifiedNos.add(n);
    }
    for (const no of known.keys()) verifiedNos.add(no);
    if (verifiedNos.size >= 2 || openedNo > 0 || mainRef) {
      const mx = Math.max(1, ...[...verifiedNos]);
      const missing = [];
      for (let n = 1; n <= mx + 1; n += 1) {
        if (!verifiedNos.has(n)) missing.push(n);
      }
      // 各缺号互相独立，并行探测（单号内仍按关键词顺序、同号候选并行校验）。
      const probeOne = async (n) => {
        const kws = _hg_probeKws(base, n, opened.name);
        for (const kw of kws) {
          if (_hg_str(kw).length > _hg_searchQueryMaxChars) continue;
          const probeCands = await _hg_searchCandidates(kw, 1, 8);
          const elig = probeCands.slice(0, 4).filter((cand) =>
            _hg_seasonNo(cand.name) === n && !found.has(cand.seriesId) && ![...known.values()].includes(cand.seriesId));
          const details = await Promise.all(elig.map((cand) => _hg_fetchDetailSafe(cand.seriesId)));
          for (let ix = 0; ix < elig.length; ix += 1) {
            if (details[ix] && details[ix].groupId === gid) return { n, seriesId: elig[ix].seriesId, detail: details[ix] };
          }
        }
        return null;
      };
      const probed = await Promise.all(missing.slice(0, 4).map((n) => probeOne(n).catch(() => null)));
      for (const hit of probed) {
        if (!hit || found.size >= 12) continue;
        if (found.has(hit.seriesId)) continue;
        found.set(hit.seriesId, hit.detail);
        known.set(hit.n, hit.seriesId);
      }
    }
    // 防误判：分集与打开季或已收季高度重叠的（同一部的重复条目）剔除。
    const vidSet = (detail) => new Set(detail.vids);
    const selfVids = vidSet(opened);
    const accepted = [];
    for (const detail of found.values()) {
      const vids = vidSet(detail);
      if (!vids.size) continue;
      const isSelf = detail.seriesId === sid;
      let dup = false;
      const pools = isSelf ? accepted.map((e) => vidSet(e.detail)) : [selfVids].concat(accepted.map((e) => vidSet(e.detail)));
      for (const pool of pools) {
        if (!pool.size) continue;
        let inter = 0;
        for (const v of vids) if (pool.has(v)) inter += 1;
        const small = Math.min(vids.size, pool.size);
        if (small && inter >= Math.max(1, Math.floor(small * 0.5))) { dup = true; break; }
      }
      if (!dup) accepted.push({ no: _hg_seasonNo(detail.name), detail });
    }
    if (accepted.length < 2) return finish(null);
    accepted.sort((a, b) => (a.no || 1) - (b.no || 1));
    return finish(accepted);
  } catch (error) {
    return finish(null);
  }
}

function _hg_seasonLabel(detail, fallbackNo) {
  const marked = /第\s*([^\s季部]+)\s*([季部])/.exec(_hg_str(detail.name));
  if (marked) return "第" + marked[1] + marked[2];
  return "第" + _hg_cnStr(fallbackNo || 1) + "季";
}

// ---- 首页 feed：多季聚合 ------------------------------------------------
// 红果没有季/部数据层级，同一部的各季是标题带"第N季/部"的独立剧集；
// 这里在首页把可识别的系列聚合成独立分区，宿主首页即可横向切换各季。

// 提取系列名：去掉尾部"第X季/部"与分隔标点，剩余部分作为系列 key。
function _hg_seriesKeyOf(title) {
  const text = _hg_str(title).trim();
  if (!text) return "";
  const stripped = text
    .replace(/[：:！!？?。\s]*第[一二三四五六七八九十百0-9]+[季部][^《》]*$/, "")
    .replace(/[：:！!？?。\s]+$/, "")
    .replace(/([^\d])([0-9]+)$/, "$1");
  return stripped.length >= 2 ? stripped : "";
}

function _hg_seasonIndexOf(title) {
  const match = _hg_str(title).match(/第([一二三四五六七八九十百0-9]+)[季部]/);
  if (!match) return 0;
  const numeral = match[1];
  const digits = /([0-9]+)/.exec(numeral);
  if (digits) return Number(digits[1]);
  const units = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  let total = 0;
    const parts = numeral.split(/(?=[十百])/);
    for (const part of parts) {
      if (part.startsWith("十")) {
        const head = units[part.charAt(1)] || 0;
        total += (part.length > 1 ? 10 : 10) + (part.length > 1 ? head - 1 + 1 - 1 : 0) + (part.length > 1 ? head : 0) - (part.length > 1 ? 0 : 0);
        total = total || 10;
        if (part.length > 1) total = 10 + (units[part.charAt(1)] || 0) - 1 + 1 - 1 + 0;
      } else if (part.startsWith("百")) {
        total += 100;
      } else {
        let local = 0;
        for (const ch of part) local += units[ch] || 0;
        total += local;
      }
    }
  return total > 0 ? total : 0;
}

// 首页分区：热门 + 可识别的多季系列（每系列一个分区，按季号排序）。
const _hg_homeFeedCache = { time: 0, value: null };
const _hg_homeFeedTTL = 30 * 60 * 1000;
const _hg_homeFeedSeriesLimit = 3;
const _hg_homeFeedSectionRooms = 10;

function _hg_homeSection(id, title, rooms, subtitle) {
  const seen = {};
  const items = [];
  for (const room of rooms || []) {
    if (!room || !room.roomId || seen[room.roomId]) continue;
    seen[room.roomId] = true;
    items.push({ id: String(room.roomId), room });
    if (items.length >= _hg_homeFeedSectionRooms) break;
  }
  if (!items.length) return null;
  const section = { id, kind: "rooms", title, personalized: false, items };
  if (subtitle) section.subtitle = String(subtitle).slice(0, 240);
  return section;
}

async function _hg_buildHomeFeed() {
  if (_hg_homeFeedCache.value && Date.now() - _hg_homeFeedCache.time < _hg_homeFeedTTL) {
    return _hg_homeFeedCache.value;
  }
  // 热门取真人剧前两页与漫剧/AI剧第一页；多季系列从这些房间识别，不额外发搜索请求。
  const pages = await Promise.all(
    _hg_categories.filter((category) => category.route !== "comic").flatMap((category) =>
      [1, category.route === "real-drama" ? 2 : 0].filter((page) => page >= 1).map((page) =>
        _hg_fetchCategoryPage(category.route, page).then(
          (result) => result.rooms.map((room) => Object.assign({}, room, { _category: category.title })),
          () => []
        )
      )
    )
  );
  const hot = [];
  {
    // 按分类轮询合并，热门区不单剧刷屏；顺序仍保持各分类内部的原序。
    const queues = pages.filter((page) => page.length);
    while (queues.length) {
      for (let index = queues.length - 1; index >= 0; index -= 1) {
        hot.push(queues[index].shift());
        if (!queues[index].length) queues.splice(index, 1);
      }
    }
  }

  const series = new Map();
  for (const room of hot) {
    const key = _hg_seriesKeyOf(room.roomTitle);
    if (!key) continue;
    const season = _hg_seasonIndexOf(room.roomTitle);
    if (!season) continue;
    let entry = series.get(key);
    if (!entry) {
      entry = { key, seasons: [] };
      series.set(key, entry);
    }
    if (!entry.seasons.some((item) => item.room.roomId === room.roomId)) {
      entry.seasons.push({ season, room });
    }
  }
  const multiSeason = [...series.values()]
    .filter((entry) => entry.seasons.length >= 2)
    .map((entry) => {
      entry.seasons.sort((a, b) => a.season - b.season);
      return entry;
    })
    .sort((a, b) => b.seasons.length - a.seasons.length)
    .slice(0, _hg_homeFeedSeriesLimit);

  const sections = [];
  const hotSection = _hg_homeSection("hot", "热门短剧", hot, "按热度排序的编辑推荐");
  if (hotSection) sections.push(hotSection);
  for (const entry of multiSeason) {
    const section = _hg_homeSection(
      "series-" + encodeURIComponent(entry.key).replace(/%/g, "").slice(0, 32),
      entry.key,
      entry.seasons.map((item) => item.room),
      `共 ${entry.seasons.length} 季：` + entry.seasons.map((item) => `S${item.season}`).join(" ")
    );
    if (section) sections.push(section);
  }
  if (sections.length === 0) {
    _hg_throw("UPSTREAM", "首页数据为空，请稍后重试", {});
  }
  const revisionSeed = sections
    .map((section) => section.id + ":" + section.items[0].id)
    .join("|");
  const value = {
    schemaVersion: 1,
    revision: String(revisionSeed).slice(0, 200) + ":" + Date.now(),
    generatedAt: new Date().toISOString(),
    ttlSeconds: Math.floor(_hg_homeFeedTTL / 1000),
    banners: [],
    sections
  };
  _hg_homeFeedCache.time = Date.now();
  _hg_homeFeedCache.value = value;
  return value;
}



  function _kv_mapItem(raw, extraKind) {
    var r = _hg_dramaToRoom(raw, "");
    if (!r) return null;
    return {
      vodId: String(r.roomId),
      title: String(r.roomTitle || r.roomId),
      poster: r.roomCover || null,
      remark: r.liveWatchedCount || null,
      kind: extraKind || "short_drama",
      orientation: "portrait"
    };
  }

  function _kv_categoryDefs() {
    var defs = [];
    for (var i = 0; i < _hg_categories.length; i++) {
      var cat = _hg_categories[i];
      if (cat.route === "comic") continue;
      var filters = [];
      if (Array.isArray(cat.subs) && cat.subs.length > 0) {
        filters.push({
          key: "genre",
          name: "题材",
          defaultValue: "",
          options: [{ value: "", label: "全部" }].concat(cat.subs.map(function (p) {
            return { value: p[0], label: p[1] };
          }))
        });
      }
      defs.push({ id: cat.route, name: cat.title, filters: filters });
    }
    return defs;
  }

  globalThis.KinovoxVod = {
    async home() {
      var cats = _kv_categoryDefs();
      var page1 = await _hg_fetchCategoryPage("real-drama", 1);
      var featured = [];
      var seen = Object.create(null);
      for (var i = 0; i < page1.rooms.length; i++) {
        var rm = page1.rooms[i];
        if (!rm || !rm.roomId || seen[rm.roomId]) continue;
        seen[rm.roomId] = true;
        featured.push({
          vodId: String(rm.roomId),
          title: String(rm.roomTitle || rm.roomId),
          poster: rm.roomCover || null,
          remark: rm.liveWatchedCount || null,
          kind: "short_drama",
          orientation: "portrait"
        });
      }
      return { categories: cats, featured: featured };
    },

    async category(payload) {
      var catId = String((payload && payload.categoryId) || "real-drama").trim() || "real-drama";
      var f = (payload && payload.filters) || {};
      var genre = String(f.genre || "").trim();
      var route = genre ? (catId + "/" + genre) : catId;
      if (!_hg_isValidRoute(route)) route = "real-drama";
      var pg = Math.max(1, _hg_int(payload && payload.page, 1));
      var res = await _hg_fetchCategoryPage(route, pg);
      var items = [];
      for (var i = 0; i < res.rooms.length; i++) {
        var rm = res.rooms[i];
        if (!rm || !rm.roomId) continue;
        items.push({
          vodId: String(rm.roomId),
          title: String(rm.roomTitle || rm.roomId),
          poster: rm.roomCover || null,
          remark: rm.liveWatchedCount || null,
          kind: "short_drama",
          orientation: "portrait"
        });
      }
      var pag = res.pagination || {};
      var hasMore = Boolean(pag.hasMore || pag.has_more || items.length >= 16);
      return { items: items, page: pg, hasMore: hasMore };
    },

    async search(payload) {
      var kw = String((payload && payload.keyword) || "").trim();
      var pg = Math.max(1, _hg_int(payload && payload.page, 1));
      if (!kw) return { items: [], page: pg, hasMore: false };
      var sid = pg === 1 ? _hg_seriesIdFromText(kw) : "";
      if (sid) {
        var d = await _hg_fetchSeriesDetail(sid);
        return {
          items: [{
            vodId: String(d.seriesId),
            title: String(d.name || d.seriesId),
            poster: d.cover || null,
            remark: d.episodeText || null,
            kind: "short_drama",
            orientation: "portrait"
          }],
          page: 1,
          hasMore: false
        };
      }
      var raw = await _hg_searchRaw(kw, pg);
      var items = [];
      for (var i = 0; i < raw.list.length; i++) {
        var mapped = _kv_mapItem(raw.list[i], "short_drama");
        if (mapped) items.push(mapped);
      }
      return { items: items, page: pg, hasMore: Boolean(raw.hasMore) };
    },

    async detail(payload) {
      var sid = String((payload && payload.vodId) || "").trim();
      var extracted = _hg_seriesIdFromText(sid) || sid;
      if (!_hg_isNumericId(extracted)) Host.raise("INVALID_ARGS", "无效的红果短剧 ID");
      var settled = await Promise.allSettled([
        _hg_fetchAppSeriesDetail(extracted),
        _hg_fetchSeriesDetail(extracted)
      ]);
      var appOpened = settled[0].status === "fulfilled" ? settled[0].value : null;
      var webOpened = settled[1].status === "fulfilled" ? settled[1].value : null;
      if (!appOpened && !webOpened) {
        throw settled[0].reason || settled[1].reason;
      }
      var opened = appOpened
        ? Object.assign({}, webOpened || {}, appOpened, {
            groupId: (webOpened && webOpened.groupId) || appOpened.groupId || "",
            name: appOpened.name || (webOpened && webOpened.name) || extracted,
            cover: appOpened.cover || (webOpened && webOpened.cover) || "",
            intro: appOpened.intro || (webOpened && webOpened.intro) || "",
            episodeText: appOpened.episodeText || (webOpened && webOpened.episodeText) || ""
          })
        : webOpened;
      if (opened && opened.vids && opened.vids.length) {
        _hg_appRememberCatalog(opened.seriesId, opened.vids, opened.contentType);
      }
      var seasons = opened.groupId ? await _hg_resolveSeasons(opened) : null;
      var entries = seasons
        ? [seasons.find(function (e) { return e.detail.seriesId === extracted; }) || { no: _hg_seasonNo(opened.name), detail: opened }]
            .concat(seasons.filter(function (e) { return e.detail.seriesId !== extracted; }))
        : [{ no: 1, detail: opened }];
      var sources = [];
      for (var s = 0; s < entries.length; s++) {
        var entry = entries[s];
        if (entry.detail.seriesId === extracted && appOpened && appOpened.vids.length) {
          entry = { no: entry.no, detail: opened };
        }
        var label = entries.length > 1 ? _hg_seasonLabel(entry.detail, entry.no) : "红果短剧";
        var eps = [];
        for (var k = 0; k < entry.detail.vids.length; k++) {
          var vid = entry.detail.vids[k];
          eps.push({
            episodeId: vid,
            name: "第" + (k + 1) + "集",
            index: k,
            episodeNumber: k + 1,
            playData: JSON.stringify({ seriesId: entry.detail.seriesId, vid: vid })
          });
        }
        if (eps.length > 0) {
          sources.push({ sourceId: String(entry.detail.seriesId), name: label, episodes: eps });
        }
      }
      return {
        vodId: String(opened.seriesId),
        title: String(opened.name || opened.seriesId),
        poster: opened.cover || null,
        remark: opened.episodeText || null,
        synopsis: opened.intro || null,
        kind: "short_drama",
        orientation: "portrait",
        sources: sources
      };
    },

    async play(payload) {
      var raw = String((payload && payload.playData) || "").trim();
      if (!raw) Host.raise("INVALID_PLAY_DATA", "missing playData");
      var seriesId = "";
      var vid = "";
      try {
        var parsed = JSON.parse(raw);
        seriesId = String(parsed.seriesId || "");
        vid = String(parsed.vid || "");
      } catch (_) {
        var parts = raw.split("/");
        seriesId = parts[0] || "";
        vid = parts[1] || "";
      }
      if (!_hg_isNumericId(seriesId) || !_hg_isVidId(vid)) {
        Host.raise("INVALID_PLAY_DATA", "invalid hongguo playData");
      }
      var catalog = _hg_appCatalogs.get(seriesId);
      if (!catalog || catalog.vids.indexOf(vid) < 0) {
        if (/^\d+$/.test(vid)) {
          try { await _hg_fetchAppSeriesDetail(seriesId); } catch (_) {}
          catalog = _hg_appCatalogs.get(seriesId);
        }
        if (!catalog || catalog.vids.indexOf(vid) < 0) {
          try { await _hg_fetchSeriesDetail(seriesId); } catch (_) {}
        }
      }
      var streams = [];
      try {
        var appList = await _hg_fetchAppEpisodeMedia(vid, seriesId);
        var items = Array.isArray(appList) ? appList : appList ? [appList] : [];
        for (var i = 0; i < items.length; i++) {
          var item = items[i];
          if (!item || !item.url) continue;
          var st = {
            label: item.label || "App高清",
            url: item.url,
            userAgent: item.userAgent || _hg_appUserAgent,
            headers: item.headers || { Referer: "https://novel.snssdk.com/" }
          };
          if (item.quality) st.quality = item.quality;
          if (item.codec) st.codec = item.codec;
          if (item.audioUrl) st.audioUrl = item.audioUrl;
          if (item.decryption && item.decryption.method && item.decryption.key) {
            st.decryption = item.decryption;
          }
          streams.push(st);
        }
      } catch (_) {}
      if (!streams.length) {
        var media = null;
        try {
          var fb = await _hg_fetchProtectedFallbackMedia(vid);
          if (fb && fb.url) media = fb;
        } catch (_) {}
        if (!media) {
          try {
            var web = await _hg_fetchWebEpisodeMedia(seriesId, vid);
            if (web && web.url && !web.decryption) media = web;
          } catch (_) {}
        }
        if (media && media.url) {
          var fbStream = {
            label: media.source === "web-public" ? "360P" : "默认线路",
            url: media.url,
            userAgent: media.userAgent || _hg_webUserAgent,
            headers: media.headers || { Referer: _hg_baseURL + "/" }
          };
          if (media.audioUrl) fbStream.audioUrl = media.audioUrl;
          streams.push(fbStream);
        }
      }
      if (!streams.length) {
        Host.raise("NOT_FOUND", "未能获取可直连的红果短剧播放地址");
      }
      return { streams: streams };
    }
  };
})();
