// Ported from XPTV xingya.js -> KinoDeck script_js (QuickJS Sandbox)
(function () {
  const API_HOST = "https://app.whjzjx.cn";
  const LOGIN_URL = "https://u.shytkjgs.com/user/v1/account/login";
  const OKHTTP_UA = "okhttp/4.10.0";
  const PLAY_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const JWT_CACHE_KEY = "xingya:jwt";
  const DEVICE_ID = "2885ce2d34c9634b287ab022f2f3a6cfb";

  const CATEGORIES = [
    ["2", "热播剧"],
    ["8", "会员专享"],
    ["7", "星选好剧"],
    ["3", "新剧"],
    ["5", "阳光剧场"],
  ];

  function baseHeaders() {
    return {
      "User-Agent": OKHTTP_UA,
      "x-app-id": "7",
      platform: "1",
      manufacturer: "asus",
      version_name: "3.3.1",
      user_agent:
        "Mozilla/5.0 (Linux; Android 14; Zenfone 5Z Build/AP2A.240705.005; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/125.0.6422.165 Mobile Safari/537.36",
      dev_token:
        "Bsg4gWzOoQc9UEvsnDHZWNlpphiWxQ9MIDNUZIqU6k_irRIWCyYEABtuSI5OBkJ9gDNLzcr1wBQSku05JgYmeQN-lmGn94m-On-JSrqecxcFQdU8VkskVkugV4qUF_mW1sHjcYWeXbfdHM5b2VytKSUCRzlJ-Ix4QuRrll15Rmxo*",
      app_version: "3.3.1",
      device_platform: "android",
      personalized_recommend_status: "1",
      device_type: "Zenfone+5Z",
      device_brand: "asus",
      os_version: "14",
      channel: "default",
      raw_channel: "default",
      oaid: "",
      msa_oaid: "",
      uuid: "randomUUID_9e91d3ce-8658-4d6e-9d1b-6f351611163d",
      device_id: DEVICE_ID,
      ab_id: "",
      support_h265: "1",
    };
  }

  function decodeJwtExp(token) {
    try {
      const parts = String(token || "").split(".");
      if (parts.length !== 3) return 0;
      let b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      const jsonStr = Host.crypto.base64Decode(b64);
      const payload = JSON.parse(jsonStr);
      return parseInt((payload && payload.exp) || 0, 10) || 0;
    } catch (_) {
      return 0;
    }
  }

  async function ensureToken(forceRefresh) {
    if (!forceRefresh) {
      const cached = Host.cache.get(JWT_CACHE_KEY);
      if (cached) {
        const exp = decodeJwtExp(cached);
        const nowSec = Math.floor(Host.time.nowMillis() / 1000);
        if (!exp || exp > nowSec + 60) {
          return String(cached);
        }
      }
    }

    const headers = baseHeaders();
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    const resp = await Host.http.post(LOGIN_URL, "device=" + Host.codec.urlEncode(DEVICE_ID), {
      headers: headers,
      insecureTls: true,
      timeout: 15,
    });
    const data = resp && resp.json ? resp.json() : null;
    const token = data && data.data && data.data.token ? String(data.data.token) : "";
    if (!token) {
      Host.raise("AUTH_ERROR", "xingya login did not return token");
    }
    Host.cache.set(JWT_CACHE_KEY, token);
    return token;
  }

  async function getAuthHeaders(forceRefresh) {
    const token = await ensureToken(forceRefresh);
    const headers = baseHeaders();
    headers.authorization = token;
    return headers;
  }

  function cleanText(raw) {
    return String(raw || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function mapTheaterItem(raw) {
    const it = (raw && raw.theater) || raw;
    if (!it || !it.id || !it.title) return null;
    const total = parseInt(it.total || 0, 10) || 0;
    return {
      vodId: String(it.id),
      title: cleanText(it.title),
      poster: it.cover_url ? String(it.cover_url) : null,
      remark: total > 0 ? total + "集全" : null,
      kind: "series",
    };
  }

  async function fetchCategoryPage(tid, page) {
    let headers = await getAuthHeaders(false);
    let resp = await Host.http.get(API_HOST + "/cloud/v2/theater/home_page", {
      params: {
        theater_class_id: String(tid),
        type: "1",
        page_num: String(page),
        page_size: "24",
      },
      headers: headers,
      insecureTls: true,
      timeout: 15,
    });
    let json = resp && resp.json ? resp.json() : null;
    if (!json || json.code === "Unauthorized" || !json.data) {
      headers = await getAuthHeaders(true);
      resp = await Host.http.get(API_HOST + "/cloud/v2/theater/home_page", {
        params: {
          theater_class_id: String(tid),
          type: "1",
          page_num: String(page),
          page_size: "24",
        },
        headers: headers,
        insecureTls: true,
        timeout: 15,
      });
      json = resp && resp.json ? resp.json() : null;
    }
    const rawList = (json && json.data && Array.isArray(json.data.list) && json.data.list) || [];
    return rawList.map(mapTheaterItem).filter(Boolean);
  }

  globalThis.KinoDeckVod = {
    async home() {
      const featured = await fetchCategoryPage("2", 1);
      return {
        categories: CATEGORIES.map(function (c) {
          return { id: c[0], name: c[1], filters: [] };
        }),
        featured: featured,
      };
    },

    async category(payload) {
      const page = Math.max(1, parseInt((payload && payload.page) || 1, 10) || 1);
      const tid = String((payload && payload.categoryId) || "2").trim() || "2";
      const items = await fetchCategoryPage(tid, page);
      return {
        items: items,
        page: page,
        totalPages: items.length >= 24 ? page + 1 : page,
        hasMore: items.length >= 24,
      };
    },

    async search(payload) {
      const kw = String((payload && payload.keyword) || "").trim();
      if (!kw) return { items: [], page: 1, totalPages: 1, hasMore: false };

      const headers = await getAuthHeaders(false);
      headers["Content-Type"] = "application/json";
      const resp = await Host.http.post(
        API_HOST + "/v3/search",
        JSON.stringify({ text: kw }),
        { headers: headers, insecureTls: true, timeout: 15 }
      );
      let json = resp && resp.json ? resp.json() : null;
      let list =
        (json && json.data && json.data.theater && Array.isArray(json.data.theater.search_data)
          ? json.data.theater.search_data
          : []) || [];

      if (list.length === 0) {
        const resp2 = await Host.http.post(
          API_HOST + "/v3/search",
          JSON.stringify({ text: Host.codec.urlEncode(kw) }),
          { headers: headers, insecureTls: true, timeout: 15 }
        );
        json = resp2 && resp2.json ? resp2.json() : null;
        list =
          (json && json.data && json.data.theater && Array.isArray(json.data.theater.search_data)
            ? json.data.theater.search_data
            : []) || [];
      }

      return {
        items: list.map(mapTheaterItem).filter(Boolean),
        page: 1,
        totalPages: 1,
        hasMore: false,
      };
    },

    async detail(payload) {
      const vid = String((payload && payload.vodId) || "").trim();
      const headers = await getAuthHeaders(false);
      const resp = await Host.http.get(API_HOST + "/v2/theater_parent/detail", {
        params: { theater_parent_id: vid },
        headers: headers,
        insecureTls: true,
        timeout: 15,
      });
      const json = resp && resp.json ? resp.json() : {};
      const data = json.data || {};
      const theaters = Array.isArray(data.theaters) ? data.theaters : [];

      const episodes = [];
      for (var i = 0; i < theaters.length; i++) {
        const ep = theaters[i];
        if (!ep || !ep.son_video_url) continue;
        const url = String(ep.son_video_url).trim();
        if (!/^https?:\/\//i.test(url)) continue;
        episodes.push({
          episodeId: String(ep.id || ep.num || i + 1),
          name: "第" + String(ep.num || i + 1) + "集",
          index: episodes.length,
          playData: url,
        });
      }

      return {
        vodId: String(data.id || vid),
        title: cleanText(data.title || "短剧 " + vid),
        poster: data.cover_url ? String(data.cover_url) : null,
        remark: data.total ? String(data.total) + "集全" : null,
        year: null,
        region: null,
        genres: [],
        actors: [],
        directors: [],
        synopsis: cleanText(data.introduction || data.desc || "") || null,
        kind: "series",
        sources:
          episodes.length > 0
            ? [{ sourceId: "xingya", name: "星芽短剧", episodes: episodes }]
            : [],
      };
    },

    async play(payload) {
      const url = String((payload && payload.playData) || "").trim();
      if (!/^https?:\/\//i.test(url)) {
        Host.raise("NO_STREAM", "xingya missing stream URL");
      }
      return {
        streams: [
          {
            label: "默认线路",
            url: url,
            userAgent: PLAY_UA,
            headers: {},
          },
        ],
      };
    },
  };
})();
