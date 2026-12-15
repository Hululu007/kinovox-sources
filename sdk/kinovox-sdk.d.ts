/**
 * Kinovox VOD & Live Script Plugin SDK (QuickJS Sandbox)
 */

declare global {
  class URLSearchParams {
    constructor(init?: string | string[][] | Record<string, string> | URLSearchParams);
    get(name: string): string | null;
    getAll(name: string): string[];
    has(name: string): boolean;
    set(name: string, value: string): void;
    append(name: string, value: string): void;
    delete(name: string): void;
    keys(): string[];
    values(): string[];
    entries(): Array<[string, string]>;
    forEach(cb: (value: string, key: string, parent: URLSearchParams) => void, thisArg?: unknown): void;
    toString(): string;
  }

  class URL {
    constructor(input: string, base?: string);
    readonly href: string;
    readonly origin: string;
    readonly protocol: string;
    readonly host: string;
    readonly hostname: string;
    readonly port: string;
    readonly pathname: string;
    search: string;
    readonly hash: string;
    readonly searchParams: URLSearchParams;
    toString(): string;
    toJSON(): string;
  }

  function atob(encoded: string): string;
  function btoa(raw: string): string;

  class TextEncoder {
    encode(input?: string): Uint8Array;
  }

  class TextDecoder {
    decode(input?: ArrayBuffer | ArrayBufferView | number[]): string;
  }

  interface HostCapabilities {
    loginTransaction: boolean;
    loginChallengeProtocol: number;
    credentialExposure: boolean;
    http: boolean;
    multipart: boolean;
    brotli: boolean;
    html: boolean;
    xml: boolean;
    crypto: boolean;
    aesCfb: boolean;
    aesOfb: boolean;
    des: boolean;
    rsa: boolean;
    rsaOaep: boolean;
    rsaSign: boolean;
    pbkdf2: boolean;
    sm4: boolean;
    codec: boolean;
    text: boolean;
    cache: boolean;
    require: boolean;
    runtime: boolean;
    danmaku: boolean;
    resolvers: boolean;
    localProxy: boolean;
    streamingRelay: boolean;
    cloudSession: boolean;
  }

  type HostMultipartPart = {
    name: string;
    value?: string | number | boolean;
    valueBase64?: string;
    filename?: string;
    contentType?: string;
  };

  interface HostHttpRequestOptions {
    url: string;
    method?: "GET" | "POST" | "HEAD" | "PUT" | "PATCH" | "DELETE" | "PROPFIND" | "OPTIONS" | "MKCOL";
    headers?: Record<string, string>;
    body?: string;
    bodyBase64?: string;
    params?: Record<string, string>;
    json?: unknown;
    form?: Record<string, string>;
    multipart?: Record<string, string | number | boolean> | HostMultipartPart[];
    insecureTls?: boolean;
    timeout?: number;
    followRedirects?: boolean;
    maxRedirects?: number;
    responseType?: "text" | "bytes" | "base64";
    cookieJar?: boolean;
    platformId?: string;
    authMode?: "platform_cookie" | "login_transaction";
    transactionId?: string;
    /**
     * Transport channel override:
     * - `"auto"` (default): starts on `ureq`, auto-upgrades to the platform-native TLS stack (`libcurl` / `NSURLSession` / `HttpURLConnection`) on 403/429/CF and caches host affinity for 30m.
     * - `"native"` (or `"curl"` alias): starts directly on the platform-native TLS stack.
     * - `"ureq"` (or `"rustls"` alias): forces pure Rust `ureq` (disables native upgrade and WebView challenge fallback).
     */
    channel?: "auto" | "native" | "ureq" | "curl" | "rustls";
    /**
     * Request header normalization preset:
     * - `"browser"` (default): fills missing Chrome browser defaults without overwriting explicit headers.
     * - `"raw"`: sends only caller-supplied headers.
     */
    headersPreset?: "browser" | "raw";
  }

  interface HostHttpResponse {
    ok: boolean;
    status: number;
    statusCode: number;
    url: string;
    finalUrl: string;
    headers: Record<string, string>;
    setCookieHeaders: string[];
    body: string;
    bodyText: string;
    bodyBase64: string;
    bytes?: number[];
    json<T = unknown>(): T;
    header(name: string): string | null;
  }

  interface HostHttpBatchItemResult {
    ok: boolean;
    response?: HostHttpResponse;
    error?: string;
  }

  interface DomNodeSnapshot {
    tag: string;
    text: string;
    html: string;
    attrs: Record<string, string>;
  }

  type BinaryInput = string | ArrayBuffer | ArrayBufferView | number[];
  type AesMode = "cbc" | "ecb" | "ctr" | "gcm" | "cfb" | "cfb8" | "ofb";
  type Sm4Mode = "cbc" | "ecb" | "ctr" | "cfb" | "ofb";
  type AesPadding = "pkcs7" | "pkcs5" | "zero" | "none";
  type ByteEncoding = "utf8" | "base64" | "base64url" | "hex";

  interface HostAesOptions {
    data: string;
    dataEncoding?: ByteEncoding;
    key: string;
    keyEncoding?: ByteEncoding;
    iv?: string;
    ivEncoding?: ByteEncoding;
    aad?: string;
    aadEncoding?: ByteEncoding;
    mode?: AesMode;
    padding?: AesPadding;
    outputEncoding?: ByteEncoding;
  }

  interface HostDesOptions {
    data: string;
    dataEncoding?: ByteEncoding;
    key: string;
    keyEncoding?: ByteEncoding;
    iv?: string;
    ivEncoding?: ByteEncoding;
    mode?: "cbc" | "ecb";
    padding?: AesPadding;
    outputEncoding?: ByteEncoding;
  }

  interface HostRsaOptions {
    data: string;
    key?: string;
    publicKey?: string;
    privateKey?: string;
    padding?: "pkcs1" | "oaep" | "oaep-sha256" | "oaep-sha1";
    hash?: "sha256" | "sha1" | "sha512" | "md5";
    signature?: string;
    signatureEncoding?: ByteEncoding;
    dataEncoding?: ByteEncoding;
    outputEncoding?: ByteEncoding;
  }

  interface HostPbkdf2Options {
    password: string;
    salt: string;
    iterations?: number;
    keyLen?: number;
    algo?: "sha256" | "sha1" | "sha512";
    passwordEncoding?: ByteEncoding;
    saltEncoding?: ByteEncoding;
    outputEncoding?: ByteEncoding;
  }

  interface HostSm4Options {
    data: string;
    dataEncoding?: ByteEncoding;
    key: string;
    keyEncoding?: ByteEncoding;
    iv?: string;
    ivEncoding?: ByteEncoding;
    mode?: Sm4Mode;
    padding?: AesPadding;
    outputEncoding?: ByteEncoding;
  }

  interface HostWsMessageEvent {
    type: "open" | "text" | "binary" | "close" | "error";
    text?: string;
    base64?: string;
    code?: number;
    reason?: string;
    error?: string;
  }

  interface HostWsConnection {
    id: number;
    onMessage(cb: (ev: HostWsMessageEvent) => void): void;
    send(msg: string | { type: "text" | "binary"; text?: string; base64?: string }): Promise<void>;
    close(opts?: { code?: number; reason?: string }): Promise<void>;
  }

  const Host: {
    capabilities: HostCapabilities;
    http: {
      request(options: HostHttpRequestOptions): Promise<HostHttpResponse>;
      get(url: string, options?: Omit<HostHttpRequestOptions, "url" | "method">): Promise<HostHttpResponse>;
      post(
        url: string,
        body?: string,
        options?: Omit<HostHttpRequestOptions, "url" | "method" | "body">,
      ): Promise<HostHttpResponse>;
      head(url: string, options?: Omit<HostHttpRequestOptions, "url" | "method">): Promise<HostHttpResponse>;
      put(
        url: string,
        body?: string,
        options?: Omit<HostHttpRequestOptions, "url" | "method" | "body">,
      ): Promise<HostHttpResponse>;
      patch(
        url: string,
        body?: string,
        options?: Omit<HostHttpRequestOptions, "url" | "method" | "body">,
      ): Promise<HostHttpResponse>;
      delete(url: string, options?: Omit<HostHttpRequestOptions, "url" | "method">): Promise<HostHttpResponse>;
      batch(requests: HostHttpRequestOptions[], concurrency?: number): Promise<HostHttpBatchItemResult[]>;
      batch(options: { requests: HostHttpRequestOptions[]; concurrency?: number }): Promise<HostHttpBatchItemResult[]>;
    };
    html: {
      select(html: string, selector: string): DomNodeSnapshot | null;
      selectAll(html: string, selector: string): DomNodeSnapshot[];
      selectTexts(html: string, selector: string): string[];
      selectAttrs(html: string, selector: string, attrName: string): string[];
      text(html: string, selector: string): string;
      attr(html: string, selector: string, attrName: string): string | null;
      rawHtml(html: string, selector: string): string;
      xpath(html: string, expr: string): string[];
      xpathOne(html: string, expr: string): string | null;
      xpathNodes(html: string, expr: string): DomNodeSnapshot[];
      pdfa(html: string, rule: string): string[];
      pdfh(html: string, rule: string): string;
      pd(html: string, rule: string, baseUrl?: string): string;
    };
    xml: {
      select(xml: string, selector: string): DomNodeSnapshot | null;
      selectAll(xml: string, selector: string): DomNodeSnapshot[];
      xpath(xml: string, expr: string): string[];
      xpathOne(xml: string, expr: string): string | null;
      xpathNodes(xml: string, expr: string): DomNodeSnapshot[];
      toJson(xml: string): Record<string, unknown>;
    };
    crypto: {
      md5(input: string): string;
      sha1(input: BinaryInput): string;
      sha256(input: BinaryInput): string;
      sha512(input: BinaryInput): string;
      hmac(algo: "md5" | "sha1" | "sha256" | "sha512", key: BinaryInput, data: BinaryInput): string;
      aesEncrypt(options: HostAesOptions): string;
      aesDecrypt(options: HostAesOptions): string;
      desEncrypt(options: HostDesOptions): string;
      desDecrypt(options: HostDesOptions): string;
      tripleDesEncrypt(options: HostDesOptions): string;
      tripleDesDecrypt(options: HostDesOptions): string;
      rsaEncrypt(options: HostRsaOptions): string;
      rsaDecrypt(options: HostRsaOptions): string;
      rsaPublicDecrypt(options: HostRsaOptions): string;
      rsaSign(options: HostRsaOptions): string;
      rsaVerify(options: HostRsaOptions): boolean;
      pbkdf2(options: HostPbkdf2Options): string;
      sm4Encrypt(options: HostSm4Options): string;
      sm4Decrypt(options: HostSm4Options): string;
      rc4(key: BinaryInput, data: BinaryInput, options?: { dataEncoding?: ByteEncoding; outputEncoding?: ByteEncoding }): string;
      randomBytes(len: number, outputEncoding?: ByteEncoding | "bytes"): string | number[];
      uuid(): string;
      base64Encode(input: BinaryInput): string;
      base64Decode(input: string): string;
      base64DecodeBytes(input: string): number[];
      base64UrlEncode(input: BinaryInput): string;
      base64UrlDecode(input: string, outputEncoding?: ByteEncoding | "bytes"): string | number[];
      hexEncode(input: BinaryInput): string;
      hexDecode(input: string, outputEncoding?: ByteEncoding | "bytes"): string | number[];
    };
    codec: {
      gzipCompress(input: BinaryInput): number[];
      gzipDecompress(input: BinaryInput): number[];
      zlibCompress(input: BinaryInput): number[];
      zlibDecompress(input: BinaryInput): number[];
      deflateCompress(input: BinaryInput): number[];
      deflateDecompress(input: BinaryInput): number[];
      brotliDecompress(input: BinaryInput): number[];
      decodeText(input: BinaryInput, encoding?: string): string;
      encodeText(text: string, encoding?: string): number[];
      urlEncode(str: string): string;
      urlDecode(str: string): string;
    };
    text: {
      extractJson(html: string, prefix?: string): string | null;
      between(str: string, left: string, right: string): string | null;
      resolveUrl(base: string, rel: string): string;
      s2t(str: string): string;
      t2s(str: string): string;
      htmlUnescape(str: string): string;
      stripHtml(html: string): string;
      parseDelimitedSources(playFrom: string, playUrl: string): SdkVodPlaySource[];
    };
    cache: {
      get<T = unknown>(key: string): T | null;
      set(key: string, value: unknown, ttlSec?: number): void;
      del(key: string): void;
    };
    storage: {
      get<T = unknown>(key: string): T | null;
      set(key: string, value: unknown): void;
      del(key: string): void;
      keys(): string[];
    };
    session: {
      getCookieHeader(platformId?: string): string;
      setCookieHeader(platformId: string, cookieHeader: string): void;
      seedTransactionCookies(transactionId: string, cookies: unknown[], scope?: string): void;
    };
    time: {
      nowMillis(): number;
      sleep(ms: number): void;
    };
    ws: {
      open(options: { url: string; headers?: Record<string, string> }): Promise<HostWsConnection>;
    };
    cloud: {
      readonly TEMP_DIR_NAME: string;
      isVideoFile(file: Record<string, unknown>): boolean;
      isSubtitleFile(file: Record<string, unknown>): boolean;
      formatBytes(n: number): string;
      matchSubtitles(
        baseName: string,
        subFiles: Array<Record<string, unknown>>,
        maxFolderWide?: number,
      ): Array<{ fid: string; fidToken: string; name: string; format: string }>;
      extractShares(text: string): CloudShareRef[];
      resolveShareSources(
        sharesOrText: string | CloudShareRef[],
        options?: { maxShares?: number; maxFolders?: number; apiBase?: string; apiBaseByProvider?: Record<string, string> },
      ): Promise<SdkVodPlaySource[]>;
      playShare(
        playData: string | Record<string, unknown>,
        options?: { apiBase?: string; apiBaseByProvider?: Record<string, string> },
      ): Promise<SdkMediaPlayResult>;
      isLoggedIn(provider?: string): boolean;
      listProviders(): string[];
      registerProvider(name: string, client: HostCloudClient): HostCloudClient;
      quark: HostCloudClient;
      uc: HostCloudClient;
    };
    runtime?: {
      loadBuiltinScript(name: string): unknown;
      inflateZlib(input: BinaryInput): number[];
      inflateGzip(input: BinaryInput): number[];
      decompressGzip(input: BinaryInput): number[];
    };
    makeError(code: string, message: string, context?: Record<string, unknown>): Error;
    raise(code: string, message: string, context?: Record<string, unknown>): never;
  };

  type CloudShareProvider = "quark" | "uc" | "aliyun" | "115" | "tianyi" | "baidu" | "123";

  interface CloudShareRef {
    provider: CloudShareProvider;
    pwdId: string;
    passcode: string;
    url: string;
  }

  interface HostCloudClient {
    readonly slot: string;
    readonly provider: CloudShareProvider;
    readonly label: string;
    readonly tempDirName: string;
    isLoggedIn(): boolean;
    request(
      pathname: string,
      options?: {
        method?: string;
        params?: Record<string, string>;
        json?: unknown;
        headers?: Record<string, string>;
        timeout?: number;
        apiBase?: string;
      },
    ): Promise<Record<string, unknown>>;
    listFolder(
      pdirFid: string,
      page?: number,
      size?: number,
      options?: { apiBase?: string },
    ): Promise<{ list: Array<Record<string, unknown>>; total: number }>;
    listFoldersBatch(
      fids: string[],
      size?: number,
      options?: { apiBase?: string; timeout?: number },
    ): Promise<Record<string, { list: Array<Record<string, unknown>>; total: number }>>;
    searchFiles(
      keyword: string,
      page?: number,
      size?: number,
      options?: { apiBase?: string },
    ): Promise<{ list: Array<Record<string, unknown>>; total: number }>;
    playFile(
      fid: string,
      subs?: Array<{ fid: string; name: string; format?: string }>,
      options?: { apiBase?: string },
    ): Promise<SdkMediaPlayResult>;
    resolveShares(
      shares: CloudShareRef[],
      options?: { maxShares?: number; maxFolders?: number; apiBase?: string },
    ): Promise<SdkVodPlaySource[]>;
    playShare(
      playData: string | Record<string, unknown>,
      options?: { apiBase?: string },
    ): Promise<SdkMediaPlayResult>;
  }

  /** Jailed CommonJS relative loader (`./` or `../` inside package root, `.js`/`.json` only). */
  function require(specifier: string): unknown;

  interface SdkVodFilterOption {
    value: string;
    label: string;
  }

  interface SdkVodFilterGroup {
    key: string;
    name: string;
    options: SdkVodFilterOption[];
    defaultValue?: string | null;
  }

  interface SdkVodCategory {
    id: string;
    name: string;
    filters?: SdkVodFilterGroup[];
  }

   interface SdkVodItem {
    vodId: string;
    title: string;
    originalTitle?: string | null;
    subtitle?: string | null;
    poster?: string | null;
    backdrop?: string | null;
    remark?: string | null;
    year?: number | null;
    season?: number | null;
    region?: string | null;
    genres?: string[];
    rating?: string | null;
    kind?: "movie" | "series" | "anime" | "variety" | "documentary" | "other" | null;
    doubanId?: string | null;
    tmdbId?: string | null;
    imdbId?: string | null;
  }

  interface SdkVodEpisode {
    episodeId: string;
    name: string;
    index: number;
    episodeNumber?: number | null;
    playData: string;
    durationSec?: number | null;
  }

  interface SdkVodPlaySource {
    sourceId: string;
    name: string;
    episodes: SdkVodEpisode[];
  }

  interface SdkVodDetail extends SdkVodItem {
    synopsis?: string | null;
    actors?: string[];
    directors?: string[];
    statusText?: string | null;
    sources: SdkVodPlaySource[];
  }

  interface SdkSkipSegment {
    start: number;
    end: number;
    kind: "intro" | "outro" | "ad" | "recap" | string;
  }

  interface SdkSkipInfo {
    intro?: [number, number] | null;
    outro?: [number, number] | null;
    segments?: SdkSkipSegment[];
  }

  interface SdkTimedDanmakuComment {
    timeSec: number;
    /** `0` scrolling, `1` top fixed, `2` bottom fixed. */
    mode?: number;
    /** 24-bit RGB integer, e.g. `16777215` for `#FFFFFF`. */
    color?: number;
    text: string;
  }

  interface SdkDanmakuTrack {
    label: string;
    format?: "auto" | "bilibili_xml" | "dandanplay_json" | "dplayer_json" | string | null;
    url?: string | null;
    headers?: Record<string, string>;
    comments?: SdkTimedDanmakuComment[];
  }

  interface SdkMediaMatchContext {
    title: string;
    originalTitle?: string | null;
    year?: number | null;
    season?: number | null;
    episode?: number | null;
    episodeName?: string | null;
    durationSec?: number | null;
    doubanId?: string | null;
    tmdbId?: string | null;
    imdbId?: string | null;
    playUrl?: string | null;
  }

  interface SdkDanmakuSearchMatch {
    episodeId: string;
    animeTitle: string;
    episodeTitle: string;
    episodeNumber?: number | null;
    commentCount?: number | null;
  }

  interface SdkPlayerHints {
    hwdec?: string | null;
    demuxerFormat?: string | null;
    preferCodec?: string[];
    lowLatency?: boolean | null;
    rangeSeek?: boolean | null;
  }

  interface SdkStreamDecryption {
    /** Common Encryption (MP4 CENC AES-128-CTR), passed natively to libmpv `demuxer-lavf-o=decryption_key=...`. */
    method: "cenc";
    /** 32-character hex AES-128 key (16 bytes). Never leak keys in URLs or logs. */
    key: string;
  }

  interface SdkMediaPlayResult {
    streams: Array<{
      label: string;
      /** Integer quality height in pixels (`u32`, e.g. `2160` or `1080`). Passing a string like `"1080p"` fails Rust deserialization with `PARSE_ERROR`. */
      quality?: number | null;
      codec?: string | null;
      url?: string | null;
      videoUrl?: string | null;
      audioUrl?: string | null;
      userAgent?: string | null;
      headers?: Record<string, string>;
      relay?: "auto" | "always" | "off";
      parse?: boolean;
      ttlSec?: number | null;
      expiresAt?: number | null;
      playerHints?: SdkPlayerHints | null;
      decryption?: SdkStreamDecryption | null;
    }>;
    subtitles?: Array<{
      label: string;
      lang?: string | null;
      url?: string | null;
      body?: string | null;
      format?: string | null;
      headers?: Record<string, string>;
    }>;
    audioTracks?: Array<{
      label: string;
      lang?: string | null;
      url: string;
      headers?: Record<string, string>;
    }>;
    skip?: SdkSkipInfo | null;
    danmakuTracks?: SdkDanmakuTrack[];
    renewable?: boolean;
  }

  interface SdkVodPlayShorthand {
    url: string;
    label?: string;
    quality?: number | null;
    codec?: string | null;
    headers?: Record<string, string>;
    header?: Record<string, string>;
    userAgent?: string | null;
    relay?: "auto" | "always" | "off";
    parse?: boolean | number;
    ttlSec?: number | null;
    expiresAt?: number | null;
    playerHints?: SdkPlayerHints | null;
    decryption?: SdkStreamDecryption | null;
    subtitles?: SdkMediaPlayResult["subtitles"];
    audioTracks?: SdkMediaPlayResult["audioTracks"];
    skip?: SdkSkipInfo | null;
    danmakuTracks?: SdkDanmakuTrack[];
    renewable?: boolean;
  }

  interface SdkProxyResponse {
    status?: number;
    contentType?: string;
    headers?: Record<string, string>;
    body?: string;
    bodyBase64?: string;
    bodyBytes?: number[];
    upstreamUrl?: string;
    stripImageHeader?: boolean;
  }

  interface KinovoxVodPlugin {
    home(payload: { config: Record<string, unknown> }):
      | Promise<{ categories: SdkVodCategory[]; featured: SdkVodItem[] }>
      | { categories: SdkVodCategory[]; featured: SdkVodItem[] };
    category(payload: {
      categoryId: string;
      page: number;
      filters: Record<string, string>;
      config: Record<string, unknown>;
    }):
      | Promise<{ items: SdkVodItem[]; page: number; totalPages?: number | null; hasMore: boolean }>
      | { items: SdkVodItem[]; page: number; totalPages?: number | null; hasMore: boolean };
    search(payload: { keyword: string; page: number; config: Record<string, unknown> }):
      | Promise<{ items: SdkVodItem[]; page: number; totalPages?: number | null; hasMore: boolean }>
      | { items: SdkVodItem[]; page: number; totalPages?: number | null; hasMore: boolean };
    detail(payload: { vodId: string; config: Record<string, unknown> }):
      | Promise<SdkVodDetail>
      | SdkVodDetail;
    play(payload: {
      vodId: string;
      sourceId: string;
      episodeId: string;
      playData: string;
      config: Record<string, unknown>;
    }):
      | Promise<SdkMediaPlayResult | SdkVodPlayShorthand>
      | SdkMediaPlayResult
      | SdkVodPlayShorthand;
    proxy?(payload: {
      path: string;
      query: string;
      params: Record<string, string>;
      headers: Record<string, string>;
      config: Record<string, unknown>;
    }):
      | Promise<SdkProxyResponse>
      | SdkProxyResponse;
    searchDanmaku?(payload: {
      keyword: string;
      year?: number | null;
      season?: number | null;
      config: Record<string, unknown>;
    }):
      | Promise<{ matches: SdkDanmakuSearchMatch[] } | SdkDanmakuSearchMatch[]>
      | { matches: SdkDanmakuSearchMatch[] }
      | SdkDanmakuSearchMatch[];
    getDanmaku?(payload: {
      episodeId?: string;
      title?: string | null;
      episode?: number | null;
      playUrl?: string | null;
      config: Record<string, unknown>;
    }):
      | Promise<{ comments?: SdkTimedDanmakuComment[]; url?: string; format?: string }>
      | { comments?: SdkTimedDanmakuComment[]; url?: string; format?: string };
  }

  var KinovoxVod: KinovoxVodPlugin | undefined;

  interface SdkLiveSubCategory {
    id: string;
    parentId?: string;
    title: string;
    icon?: string;
    pic?: string;
    biz?: string;
  }

  interface SdkLiveCategory {
    id: string;
    title: string;
    icon?: string;
    biz?: string;
    subList: SdkLiveSubCategory[];
  }

  interface SdkLiveRoomItem {
    roomId: string;
    userId?: string;
    title: string;
    cover: string;
    userName?: string;
    userAvatar?: string;
    online?: string | number;
    liveState?: "0" | "1" | "2" | "3" | string;
    areaName?: string;
    liveType?: string;
    url?: string;
  }

  interface SdkLiveHomeBanner {
    id: string;
    title: string;
    imageUrl: string;
    roomId?: string;
    userId?: string;
    url?: string;
    room?: SdkLiveRoomItem;
  }

  interface SdkLiveHomeSection {
    id: string;
    title: string;
    items: SdkLiveRoomItem[];
    seeAll?: {
      id: string;
      parentId?: string;
      title?: string;
    };
  }

  interface SdkLiveHomeFeed {
    schemaVersion?: number;
    banners?: SdkLiveHomeBanner[];
    sections: SdkLiveHomeSection[];
  }

  interface SdkLiveRoomListResult {
    hasMore?: boolean;
    rooms: SdkLiveRoomItem[];
  }

  interface SdkLiveRoomDetail extends SdkLiveRoomItem {
    status?: boolean;
    isRecord?: boolean;
    introduction?: string;
    danmakuData?: Record<string, unknown>;
  }

  interface SdkLivePlaybackQuality {
    roomId?: string;
    title: string;
    qn: number;
    url: string;
    liveCodeType?: "m3u8" | "flv" | string;
    liveType?: string;
    userAgent?: string;
    headers?: Record<string, string>;
    playbackHints?: Record<string, unknown>;
  }

  interface SdkLivePlaybackLine {
    cdn: string;
    qualitys: SdkLivePlaybackQuality[];
  }

  interface SdkLiveState {
    state?: "live" | "living" | "offline" | string;
    liveState?: string;
    isLive?: boolean;
  }

  interface SdkLiveDanmakuPlan {
    args: Record<string, unknown>;
    headers?: Record<string, string>;
    transport: {
      kind: "websocket" | "http_polling" | string;
      url: string;
      frameType?: "binary" | "text" | string;
      subprotocols?: string[];
      polling?: {
        method?: string;
        intervalMs?: number;
        sendOnConnect?: boolean;
      };
    };
    runtime?: {
      driver: "plugin_js_v1" | string;
      protocolId?: string;
      protocolVersion?: string;
      webSocketHeaderMode?: string;
    };
  }

  interface SdkLiveDanmakuStepOutput {
    writes?: Array<{
      kind: "binary" | "text";
      bytesBase64?: string;
      text?: string;
    }>;
    timer?: {
      mode: "heartbeat" | "off" | string;
      intervalMs?: number;
    } | null;
    poll?: {
      url?: string;
      method?: string;
      headers?: Record<string, string>;
      query?: Record<string, string>;
      bodyText?: string;
      bodyBase64?: string;
    } | null;
    messages?: Array<{
      nickname: string;
      text: string;
      color?: string;
      image?: { url: string; width?: number; height?: number };
      segments?: Array<Record<string, unknown>>;
    }>;
  }

  interface SdkLiveSendDanmakuResult {
    ok: boolean;
    echo?: {
      nickname?: string;
      text?: string;
      color?: string;
    };
  }

  interface SdkLiveLoginChallenge {
    kind: "qrcode" | string;
    challengeId: string;
    qrContent: string;
    pollIntervalMs?: number;
    expiresAt?: number;
    hint?: string;
  }

  interface SdkLiveLoginPollResult {
    state: "waiting" | "scanned" | "confirmed" | "expired" | "failed";
    rawStatus?: number | null;
    message?: string;
  }

  interface SdkLiveDeviceCredential {
    schemaVersion: 1 | number;
    kind: "oauth_device_code";
    clientId: string;
    accessToken: string;
    refreshToken: string;
    expireAt: number;
  }

  interface SdkLiveDeviceLoginResult {
    state: "waiting" | "authorized" | "expired" | "denied" | "failed";
    loginId: string;
    userCode?: string;
    verificationUri?: string;
    expiresAt?: number;
    interval?: number;
    retryAfter?: number;
    credential?: SdkLiveDeviceCredential;
  }

  interface SdkLiveCredentialStatus {
    state: "valid" | "missing" | "invalid" | "expired" | "risk_control" | "unknown";
    expireAt?: number;
    userId?: string;
    userName?: string;
    clientId?: string;
    message?: string;
  }

  /** Export onto `globalThis.KinovoxLive` inside a manifest `driver: "script_js"` (`capabilities: ["live", ...]`) extension. */
  interface KinovoxLivePlugin {
    readonly apiVersion?: number;
    getCategories?(payload?: Record<string, unknown>): Promise<SdkLiveCategory[]> | SdkLiveCategory[];
    getHomeFeed?(payload?: Record<string, unknown>): Promise<SdkLiveHomeFeed> | SdkLiveHomeFeed;
    getRooms(payload: { id: string; parentId?: string; page: number; apiToken?: string; clientId?: string }): Promise<SdkLiveRoomListResult> | SdkLiveRoomListResult;
    search?(payload: { keyword: string; page: number; apiToken?: string; clientId?: string }): Promise<SdkLiveRoomListResult> | SdkLiveRoomListResult;
    getRoomDetail(payload: { roomId: string; userId?: string; apiToken?: string; clientId?: string }): Promise<SdkLiveRoomDetail> | SdkLiveRoomDetail;
    getPlayback(payload: { roomId: string; userId?: string }): Promise<SdkLivePlaybackLine[]> | SdkLivePlaybackLine[];
    getLiveState?(payload: { roomId: string; userId?: string; apiToken?: string; clientId?: string }): Promise<SdkLiveState> | SdkLiveState;
    resolveShare?(payload: { shareCode: string; apiToken?: string; clientId?: string }): Promise<SdkLiveRoomDetail | null> | SdkLiveRoomDetail | null;
    getDanmaku?(payload: { roomId: string; userId?: string }): Promise<SdkLiveDanmakuPlan> | SdkLiveDanmakuPlan;
    createDanmakuSession?(payload: { connectionId: string; sessionId?: string; roomId?: string; args?: Record<string, unknown> }): Promise<unknown> | unknown;
    onDanmakuOpen?(payload: { connectionId: string; sessionId?: string; args?: Record<string, unknown> }): Promise<SdkLiveDanmakuStepOutput> | SdkLiveDanmakuStepOutput;
    onDanmakuFrame?(payload: { connectionId: string; sessionId?: string; frameType?: string; bytesBase64?: string; text?: string }): Promise<SdkLiveDanmakuStepOutput> | SdkLiveDanmakuStepOutput;
    onDanmakuTick?(payload: { connectionId: string; sessionId?: string; reason?: string }): Promise<SdkLiveDanmakuStepOutput> | SdkLiveDanmakuStepOutput;
    destroyDanmakuSession?(payload: { connectionId: string; sessionId?: string; reason?: string }): Promise<unknown> | unknown;
    /** Enabled when manifest declares `live: { sendDanmaku: true }`. */
    sendDanmaku?(payload: {
      roomId: string;
      userId?: string;
      authUserId?: string;
      apiToken?: string;
      clientId?: string;
      credentialKind?: string;
      content: string;
    }): Promise<SdkLiveSendDanmakuResult> | SdkLiveSendDanmakuResult;
    createLoginChallenge?(payload: { transactionId: string }): Promise<SdkLiveLoginChallenge> | SdkLiveLoginChallenge;
    pollLoginChallenge?(payload: { challengeId: string; transactionId: string }): Promise<SdkLiveLoginPollResult> | SdkLiveLoginPollResult;
    cancelLoginChallenge?(payload: { challengeId: string }): Promise<{ ok: boolean }> | { ok: boolean };
    startDeviceLogin?(payload: { loginId: string; clientId?: string }): Promise<SdkLiveDeviceLoginResult> | SdkLiveDeviceLoginResult;
    pollDeviceLogin?(payload: { loginId: string }): Promise<SdkLiveDeviceLoginResult> | SdkLiveDeviceLoginResult;
    cancelDeviceLogin?(payload: { loginId: string }): Promise<{ ok: boolean }> | { ok: boolean };
    refreshDeviceCredential?(payload: {
      clientId?: string;
      refreshToken?: string;
      credential?: SdkLiveDeviceCredential;
    }): Promise<Partial<SdkLiveDeviceCredential> & { credential?: SdkLiveDeviceCredential }> | (Partial<SdkLiveDeviceCredential> & { credential?: SdkLiveDeviceCredential });
    resetDeviceAuth?(): Promise<{ ok: boolean }> | { ok: boolean };
    validateCredential?(payload: {
      credentialAvailable?: boolean;
      credentialKind?: string;
      apiToken?: string;
      clientId?: string;
      userId?: string;
    }): Promise<SdkLiveCredentialStatus> | SdkLiveCredentialStatus;
    getCredentialStatus?(): Promise<SdkLiveCredentialStatus> | SdkLiveCredentialStatus;
    setCookie?(): Promise<{ ok: boolean }> | { ok: boolean };
    clearCookie?(): Promise<{ ok: boolean }> | { ok: boolean };
    setCredential?(): Promise<Record<string, unknown>> | Record<string, unknown>;
    clearCredential?(): Promise<Record<string, unknown>> | Record<string, unknown>;
  }

  var KinovoxLive: KinovoxLivePlugin | undefined;
}

export {};
