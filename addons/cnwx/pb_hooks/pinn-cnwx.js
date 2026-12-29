// China Weather module (cnwx) — by DSH-Go
// Multi-city storage, QWeather settings (server-side only key), Open-Meteo and QWeather fetchers.

const COL_CITIES = "cnwx_cities";
const COL_CFG = "cnwx_cfg";
const MAX_CITIES = 12;
const WX_TTL = 15 * 60 * 1000;
const AQI_TTL = 30 * 60 * 1000;

const LOCAL_CITIES = [
  ["北京", "北京", 39.90, 116.40],
  ["天津", "天津", 39.13, 117.20],
  ["上海", "上海", 31.23, 121.47],
  ["重庆", "重庆", 29.56, 106.55],
  ["南京", "江苏", 32.06, 118.80],
  ["苏州", "江苏", 31.30, 120.58],
  ["无锡", "江苏", 31.57, 120.30],
  ["常州", "江苏", 31.81, 119.97],
  ["南通", "江苏", 32.06, 120.86],
  ["扬州", "江苏", 32.39, 119.42],
  ["镇江", "江苏", 32.19, 119.45],
  ["泰州", "江苏", 32.46, 119.92],
  ["徐州", "江苏", 34.26, 117.18],
  ["连云港", "江苏", 34.60, 119.22],
  ["淮安", "江苏", 33.55, 119.02],
  ["盐城", "江苏", 33.35, 120.16],
  ["宿迁", "江苏", 33.96, 118.28],
  ["江宁", "江苏南京", 31.95, 118.85],
  ["溧水", "江苏南京", 31.65, 119.03],
  ["高淳", "江苏南京", 31.33, 118.88],
  ["浦口", "江苏南京", 32.06, 118.63],
  ["六合", "江苏南京", 32.34, 118.82],
  ["栖霞", "江苏南京", 32.10, 118.91],
  ["雨花台", "江苏南京", 31.99, 118.78],
  ["玄武", "江苏南京", 32.05, 118.80],
  ["鼓楼", "江苏南京", 32.06, 118.76],
  ["建邺", "江苏南京", 32.00, 118.73],
  ["秦淮", "江苏南京", 32.02, 118.79],
  ["杭州", "浙江", 30.27, 120.16],
  ["宁波", "浙江", 29.87, 121.55],
  ["温州", "浙江", 28.00, 120.70],
  ["嘉兴", "浙江", 30.75, 120.76],
  ["湖州", "浙江", 30.89, 120.09],
  ["绍兴", "浙江", 30.00, 120.58],
  ["金华", "浙江", 29.08, 119.65],
  ["台州", "浙江", 28.66, 121.42],
  ["合肥", "安徽", 31.82, 117.23],
  ["芜湖", "安徽", 31.35, 118.43],
  ["蚌埠", "安徽", 32.94, 117.39],
  ["马鞍山", "安徽", 31.67, 118.51],
  ["福州", "福建", 26.07, 119.30],
  ["厦门", "福建", 24.48, 118.09],
  ["泉州", "福建", 24.87, 118.68],
  ["漳州", "福建", 24.51, 117.65],
  ["南昌", "江西", 28.68, 115.86],
  ["九江", "江西", 29.71, 116.00],
  ["赣州", "江西", 25.83, 114.93],
  ["济南", "山东", 36.65, 117.12],
  ["青岛", "山东", 36.07, 120.38],
  ["烟台", "山东", 37.46, 121.45],
  ["潍坊", "山东", 36.71, 119.16],
  ["淄博", "山东", 36.81, 118.05],
  ["临沂", "山东", 35.10, 118.36],
  ["郑州", "河南", 34.75, 113.63],
  ["洛阳", "河南", 34.62, 112.45],
  ["开封", "河南", 34.80, 114.31],
  ["南阳", "河南", 33.00, 112.53],
  ["武汉", "湖北", 30.59, 114.31],
  ["宜昌", "湖北", 30.69, 111.29],
  ["襄阳", "湖北", 32.01, 112.12],
  ["长沙", "湖南", 28.23, 112.94],
  ["株洲", "湖南", 27.83, 113.13],
  ["岳阳", "湖南", 29.37, 113.13],
  ["广州", "广东", 23.13, 113.26],
  ["深圳", "广东", 22.54, 114.06],
  ["东莞", "广东", 23.02, 113.75],
  ["佛山", "广东", 23.02, 113.12],
  ["珠海", "广东", 22.27, 113.58],
  ["中山", "广东", 22.52, 113.39],
  ["惠州", "广东", 23.11, 114.42],
  ["汕头", "广东", 23.35, 116.68],
  ["南宁", "广西", 22.82, 108.37],
  ["柳州", "广西", 24.33, 109.42],
  ["桂林", "广西", 25.27, 110.29],
  ["海口", "海南", 20.04, 110.20],
  ["三亚", "海南", 18.25, 109.51],
  ["成都", "四川", 30.57, 104.07],
  ["绵阳", "四川", 31.47, 104.68],
  ["德阳", "四川", 31.13, 104.40],
  ["宜宾", "四川", 28.75, 104.64],
  ["南充", "四川", 30.80, 106.08],
  ["贵阳", "贵州", 26.65, 106.63],
  ["遵义", "贵州", 27.73, 106.93],
  ["昆明", "云南", 25.04, 102.71],
  ["大理", "云南", 25.60, 100.23],
  ["丽江", "云南", 26.86, 100.23],
  ["西安", "陕西", 34.34, 108.94],
  ["咸阳", "陕西", 34.33, 108.71],
  ["宝鸡", "陕西", 34.36, 107.24],
  ["延安", "陕西", 36.60, 109.49],
  ["兰州", "甘肃", 36.06, 103.83],
  ["西宁", "青海", 36.62, 101.78],
  ["银川", "宁夏", 38.49, 106.23],
  ["乌鲁木齐", "新疆", 43.83, 87.62],
  ["拉萨", "西藏", 29.65, 91.14],
  ["石家庄", "河北", 38.04, 114.51],
  ["唐山", "河北", 39.63, 118.18],
  ["保定", "河北", 38.87, 115.46],
  ["邯郸", "河北", 36.63, 114.54],
  ["廊坊", "河北", 39.54, 116.68],
  ["秦皇岛", "河北", 39.94, 119.60],
  ["太原", "山西", 37.87, 112.55],
  ["大同", "山西", 40.08, 113.30],
  ["运城", "山西", 35.03, 111.00],
  ["呼和浩特", "内蒙古", 40.84, 111.75],
  ["包头", "内蒙古", 40.66, 109.84],
  ["沈阳", "辽宁", 41.80, 123.43],
  ["大连", "辽宁", 38.91, 121.61],
  ["鞍山", "辽宁", 41.11, 122.99],
  ["长春", "吉林", 43.82, 125.32],
  ["吉林", "吉林", 43.84, 126.55],
  ["哈尔滨", "黑龙江", 45.80, 126.53],
  ["大庆", "黑龙江", 46.59, 125.10],
  ["齐齐哈尔", "黑龙江", 47.35, 123.92]
];

function findCol(name) {
    try { return $app.findCollectionByNameOrId(name); } catch (e) { return null; }
}

function ensureCol(name, fields) {
    if (findCol(name)) return true;
    try {
        $app.save(new Collection({
            type: "base", name: name, fields: fields,
            listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null
        }));
        return true;
    } catch (err) {
        console.log("[cnwx] Could not create collection " + name + ": " + err.message);
        return false;
    }
}

function ensureSchema() {
    ensureCol(COL_CITIES, [
        { name: "family", type: "text", required: true, max: 30 },
        { name: "label", type: "text", max: 40 },
        { name: "name", type: "text", max: 80 },
        { name: "admin1", type: "text", max: 80 },
        { name: "country", type: "text", max: 40 },
        { name: "lat", type: "number", required: true },
        { name: "lon", type: "number", required: true },
        { name: "sort", type: "number" },
        { name: "created", type: "autodate", onCreate: true, onUpdate: false }
    ]);
    ensureCol(COL_CFG, [
        { name: "family", type: "text", required: true, max: 30 },
        { name: "provider", type: "text", max: 20 },
        { name: "apiHost", type: "text", max: 120 },
        { name: "apiKey", type: "text", max: 150 },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true }
    ]);
    return true;
}

function clean(v, n) {
    return String(v == null ? "" : v).replace(/<[^>]*>/g, " ").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n || 60);
}

function cfgRecOf(familyId) {
    ensureSchema();
    try { return $app.findFirstRecordByFilter(COL_CFG, "family = {:f}", { f: familyId }); } catch (e) { return null; }
}

function publicCfg(familyId) {
    const c = cfgRecOf(familyId);
    const p = c ? c.getString("provider") : "openmeteo";
    const hasKey = !!(c && c.getString("apiKey"));
    return { provider: p === "qweather" ? "qweather" : "openmeteo", hasKey: hasKey, apiHost: c ? c.getString("apiHost") : "" };
}

function validHost(h) {
    if (!h) return "";
    h = String(h || "").trim().replace(/\/+$/, "");
    if (!/^https:\/\//i.test(h)) throw new Error("API Host 必须以 https:// 开头");
    const rest = h.slice(8);
    if (rest.indexOf("/") >= 0) throw new Error("API Host 只需填域名（如 https://xxx.re.qweatherapi.com）");
    if (!/^[a-z0-9][a-z0-9.-]*\.(qweather\.com|qweatherapi\.com)$/i.test(rest)) {
        throw new Error("API Host 仅允许 qweather.com 或 qweatherapi.com 域名");
    }
    return h.toLowerCase() === "https://api.qweather.com" || rest.toLowerCase() !== h.slice(8).toLowerCase() ? h : h;
}

function saveQWConfig(familyId, body) {
    ensureSchema();
    let rec = cfgRecOf(familyId);
    if (!rec) {
        rec = new Record(findCol(COL_CFG));
        rec.set("family", familyId);
        rec.set("provider", "openmeteo");
    }
    if (body.provider === "qweather" || body.provider === "openmeteo") rec.set("provider", body.provider);
    if (body.apiHost !== undefined) rec.set("apiHost", validHost(String(body.apiHost || "")));
    if (Object.prototype.hasOwnProperty.call(body, "apiKey")) {
        const k = String(body.apiKey || "").replace(/[\s\r\n]+/g, "");
        rec.set("apiKey", k.slice(0, 150));
    }
    $app.save(rec);
    return publicCfg(familyId);
}

function toOut(rec) {
    return {
        id: rec.id, label: rec.getString("label"), name: rec.getString("name"),
        admin1: rec.getString("admin1"), country: rec.getString("country"),
        lat: rec.getFloat("lat"), lon: rec.getFloat("lon"), sort: rec.getFloat("sort")
    };
}

function allFor(familyId) {
    return $app.findRecordsByFilter(COL_CITIES, "family = {:f}", "sort,created", MAX_CITIES, 0, { f: familyId });
}

function createCity(familyId, data, sort) {
    const rec = new Record(findCol(COL_CITIES));
    rec.set("family", familyId);
    rec.set("label", clean(data.label, 40) || clean(data.name, 40));
    rec.set("name", clean(data.name, 80) || clean(data.label, 80));
    rec.set("admin1", clean(data.admin1, 80));
    rec.set("country", clean(data.country, 40));
    rec.set("lat", Number(data.lat));
    rec.set("lon", Number(data.lon));
    rec.set("sort", sort);
    $app.save(rec);
    return rec;
}

function seedHome(familyId) {
    let lat = 31.653715, lon = 119.023425, city = "南京";
    try {
        const h = require(`${__hooks}/pinn-residence.js`).get(familyId);
        if (h && typeof h.lat === "number" && typeof h.lon === "number") {
            lat = h.lat; lon = h.lon;
            if (h.city && /[^\x00-\x7f]/.test(h.city)) city = h.city;
        }
    } catch (e) { /* fallback */ }
    createCity(familyId, { label: "家", name: city, admin1: "", country: "中国", lat: lat, lon: lon }, 0);
}

function listCities(familyId) {
    ensureSchema();
    let rows = allFor(familyId);
    if (!rows.length) { seedHome(familyId); rows = allFor(familyId); }
    return rows.map(toOut);
}

function saveCity(familyId, body) {
    ensureSchema();
    const lat = Number(body.lat), lon = Number(body.lon);
    if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || (lat === 0 && lon === 0)) {
        throw new Error("Invalid city coordinates");
    }
    const existing = allFor(familyId);
    for (let i = 0; i < existing.length; i++) {
        const ex = existing[i];
        if (Math.abs(ex.getFloat("lat") - lat) < 0.05 && Math.abs(ex.getFloat("lon") - lon) < 0.05) return listCities(familyId);
    }
    if (existing.length >= MAX_CITIES) throw new Error("City limit reached (" + MAX_CITIES + ")");
    createCity(familyId, body, existing.length);
    return listCities(familyId);
}

function deleteCity(familyId, id) {
    ensureSchema();
    const all = allFor(familyId);
    if (all.length <= 1) throw new Error("Please keep at least one city");
    const rec = all.find(r => r.id === id);
    if (rec) $app.delete(rec);
    return listCities(familyId);
}

function rawHttp(url, headers, timeoutMs) {
    const res = $http.send({
        url: url, method: "GET", timeout: timeoutMs || 12,
        headers: Object.assign({ "Accept": "application/json", "User-Agent": "pinn-cnwx/1.1" }, headers || {})
    });
    let raw = "";
    try { raw = res.raw || ""; } catch (e) { raw = ""; }
    if (!raw) { try { raw = toString(res.body); } catch (e) { raw = ""; } }
    let data = null;
    try { data = JSON.parse(raw || "{}"); } catch (e) { data = null; }
    return { statusCode: res.statusCode, data: data };
}

function httpJson(url, timeoutMs) {
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const r = rawHttp(url, {}, timeoutMs || 10);
            if (r.statusCode === 200 && r.data) return r.data;
            lastErr = new Error("Upstream HTTP " + r.statusCode);
        } catch (err) { lastErr = err; }
    }
    throw lastErr || new Error("Upstream unavailable");
}

function qwRequest(cfg, pathQuery) {
    const host = cfg.getString("apiHost") || "https://api.qweather.com";
    const key = cfg.getString("apiKey");
    if (!key) throw new Error("Missing QWeather API key");
    const url = host + pathQuery;
    const sep = url.indexOf("?") >= 0 ? "&" : "?";
    // 文档建议不要同时混用多种认证方式：先用 Header X-QW-Api-Key
    let r = rawHttp(url, { "X-QW-Api-Key": key }, 14);
    if (r.statusCode === 401) {
        r = rawHttp(url + sep + "key=" + encodeURIComponent(key), {}, 14);
    }
    if (r.statusCode !== 200 || !r.data) {
        const ed = r.data && r.data.error ? (r.data.error.title || r.data.error.detail || "") : "";
        throw new Error("QWeather HTTP " + r.statusCode + (ed ? (" (" + String(ed).slice(0, 60) + ")") : ""));
    }
    return r.data;
}

function useQW(familyId) {
    const c = cfgRecOf(familyId);
    return !!(c && c.getString("provider") === "qweather" && c.getString("apiKey"));
}

function localSearch(q) {
    const out = [];
    LOCAL_CITIES.forEach(c => {
        if (c[0].indexOf(q) >= 0 || q.indexOf(c[0]) >= 0) {
            out.push({ name: c[0], admin1: c[1], country: "中国", lat: c[2], lon: c[3], local: true });
        }
    });
    return out;
}

function searchCities(q, familyId) {
    q = clean(q, 60);
    if (!q) return [];
    const merged = [];
    const seen = {};
    const push = (arr) => {
        (Array.isArray(arr) ? arr : []).forEach(x => {
            const name = clean(x.name, 60);
            const admin1 = clean(x.admin1, 60);
            if (!name) return;
            const k = name + "|" + admin1;
            if (seen[k]) return;
            seen[k] = true;
            const lat = Number(x.lat), lon = Number(x.lon);
            if (!isFinite(lat) || !isFinite(lon)) return;
            merged.push({ name: name, admin1: admin1, country: clean(x.country, 30) || "中国", lat: lat, lon: lon });
        });
    };

    // 1) 和风 GeoAPI（已配置 Key 时优先，国内网络稳定）
    if (useQW(familyId)) {
        try {
            const cfg = cfgRecOf(familyId);
            const d = qwRequest(cfg, "/geo/v2/city/lookup?location=" + encodeURIComponent(q) + "&range=cn&lang=zh&number=10");
            push((Array.isArray(d.location) ? d.location : []).map(r => ({ name: r.name, admin1: r.adm1, country: r.country, lat: Number(r.lat), lon: Number(r.lon) })));
        } catch (e) { console.log("[cnwx] QWeather geo search failed, continuing fallback: " + e.message); }
    }

    // 2) 内置本地词典（永远可用、即时）
    push(localSearch(q));

    // 3) 外部地理编码（本地结果不足 4 个时尝试，失败绝不抛 500）
    if (merged.length < 4) {
        try {
            const url = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(q) + "&count=10&language=zh&format=json";
            const d = httpJson(url, 7);
            const list = (Array.isArray(d.results) ? d.results : []).map(r => ({ name: r.name, admin1: r.admin1, country: r.country_code === "CN" ? "中国" : r.country, lat: Number(r.latitude), lon: Number(r.longitude) }));
            // CN 优先排到外部补进来的前面
            const cnFirst = list.filter(x => x.country === "中国");
            const rest = list.filter(x => x.country !== "中国");
            if (!merged.length) { push(cnFirst); push(rest); }
            else {
                const extra = cnFirst.filter(x => !seen[x.name + "|" + x.admin1]);
                push(extra);
            }
        } catch (e) { console.log("[cnwx] Open-Meteo geo unavailable, fallback ready: " + e.message); }
    }

    if (merged.length < 3) {
        try {
            const pd = httpJson("https://photon.komoot.io/api/?q=" + encodeURIComponent(q) + "&lang=zh&limit=8", 7);
            const feats = (pd.features || []).map(f => {
                const p = f.properties || {};
                const co = f.geometry && f.geometry.coordinates ? f.geometry.coordinates : [];
                return { name: p.name || p.city || p.county || "", admin1: p.state || "", country: p.countrycode === "CN" ? "中国" : (p.country || ""), lat: Number(co[1]), lon: Number(co[0]) };
            }).filter(x => x.country === "中国" || !merged.length);
            push(feats);
        } catch (e) { /* ignore */ }
    }

    return merged.slice(0, 8);
}

function storeGet(key, ttl) {
    try {
        const c = $app.store().get(key);
        if (c && Date.now() - c.ts < ttl) return c.data;
    } catch (e) { /* ignore */ }
    return null;
}
function storeSet(key, data) {
    try { $app.store().set(key, { ts: Date.now(), data: data }); } catch (e) { /* ignore */ }
}
function num(v) { const n = Number(v); return isFinite(n) ? n : 0; }
function numOrNull(v) { if (v === null || v === undefined || v === "") return null; const n = Number(v); return isFinite(n) ? n : null; }

function pct(v) {
    const n = Number(v);
    if (!isFinite(n)) return 0;
    return Math.round(n <= 1.0001 ? n * 100 : n);
}
function val(o) { return o && o.value != null ? Number(o.value) : 0; }
function kmh(mps) { return Math.round(val(mps) * 3.6); }
function hmLocal(iso) {
    let s = String(iso || "");
    if (/Z$/i.test(s)) {
        const t = Date.parse(s);
        if (isFinite(t)) {
            const iso2 = new Date(t + 8 * 3600 * 1000).toISOString();
            return iso2.slice(11, 16);
        }
    }
    return s.slice(11, 16);
}
function dtParts(iso) {
    let s = String(iso || "");
    if (/Z$/i.test(s)) {
        const t = Date.parse(s);
        if (isFinite(t)) {
            const iso2 = new Date(t + 8 * 3600 * 1000).toISOString();
            return { date: iso2.slice(0, 10), hour: Number(iso2.slice(11, 13)) };
        }
    }
    return { date: s.slice(0, 10), hour: Number(s.slice(11, 13)) || 0 };
}
function qwCodeToWmo(code) {
    const c = String(code || "100");
    if (c === "100" || c === "150") return 0;
    if (c === "101" || c === "151") return 1;
    if (c === "102" || c === "103") return 2;
    if (c === "104" || c === "154") return 3;
    if (c === "301" || c === "302" || c === "303" || c === "310" || c === "311" || c === "312" || c === "316") return 95;
    if (c.charAt(0) === "3") return c === "305" || c === "314" || c === "399" ? 61 : 63;
    if (c.charAt(0) === "4") return 71;
    if (c.charAt(0) === "5") return 45;
    return 2;
}

function getQwWeather(lat, lon, cfg) {
    const rl = Number(lat.toFixed(2)), ro = Number(lon.toFixed(2));
    const key = "cnwx_qwv1_" + rl + "_" + ro;
    const cached = storeGet(key, WX_TTL);
    if (cached) return cached;

    const base = "/" + "weather/v1";
    const curD = qwRequest(cfg, base + "/current/" + rl + "/" + ro + "?localTime=true&lang=zh");
    const n = curD.condition || {};
    const cnNow = localHourGuess(curD.validTime);

    let hourly = [];
    let hourlyByDay = {};
    try {
        const hd = qwRequest(cfg, base + "/hourly/" + rl + "/" + ro + "?hours=168&localTime=true&lang=zh");
        (hd.hours || []).forEach(h => {
            const dp = dtParts(h.forecastTime);
            const hh = dp.hour;
            const isDay = (hh >= 7 && hh <= 18) ? 1 : 0;
            const cond = h.condition || {};
            const precip = h.precipitation || {};
            const row = {
                h: hh, t: String(dp.hour).length < 2 ? "0" + dp.hour + ":00" : dp.hour + ":00",
                temp: Math.round(val(h.temperature)), code: qwCodeToWmo(cond.code), text: clean(cond.text, 16),
                rain: precip.probability != null ? pct(precip.probability) : (val(precip.amount) > 0 ? 60 : 0),
                isDay: isDay
            };
            if (hourly.length < 24) hourly.push(row);
            if (!hourlyByDay[dp.date]) hourlyByDay[dp.date] = [];
            hourlyByDay[dp.date].push(row);
        });
    } catch (e) { console.log("[cnwx] QWeather v1 hourly skipped: " + e.message); }

    let days = [];
    try {
        const dd = qwRequest(cfg, base + "/daily/" + rl + "/" + ro + "?days=7&localTime=true&lang=zh");
        (dd.days || []).slice(0, 7).forEach(d => {
            const dayt = d.daytime || {}, nt = d.nighttime || {};
            const c1 = dayt.condition || {}, c2 = nt.condition || {};
            const p1 = dayt.precipitation || {};
            const dp = dtParts(d.forecastStartTime);
            days.push({
                date: dp.date,
                code: qwCodeToWmo(c1.code || n.code),
                max: Math.round(val(d.temperatureMax)), min: Math.round(val(d.temperatureMin)),
                rain: p1.probability != null ? pct(p1.probability) : 0,
                rainMm: val(p1.amount),
                gusts: dayt.windGustMax ? kmh(dayt.windGustMax) : 0,
                uv: Math.round(num(d.uvIndexMax)),
                sunrise: d.astro ? hmLocal(d.astro.sunrise) : "",
                sunset: d.astro ? hmLocal(d.astro.sunset) : "",
                text: clean(c1.text, 16),
                desc: clean(c1.text, 16) + ((c2.text && c2.text !== c1.text) ? (" / 夜间" + clean(c2.text, 16)) : "")
            });
        });
    } catch (e) { console.log("[cnwx] QWeather v1 daily skipped: " + e.message); }

    let aqi = null;
    try {
        const ad = qwRequest(cfg, "/airquality/v1/current/" + rl + "/" + ro + "?lang=zh");
        const idxs = Array.isArray(ad.indexes) ? ad.indexes : [];
        const pick = idxs.find(i => i.code === "cn-mee") || idxs.find(i => i.code === "cn-mee-1h") || idxs.find(i => i.code === "us-epa") || idxs[0];
        let pm25 = null, pm10 = null;
        (ad.pollutants || []).forEach(p => {
            if (p.code === "pm2p5" && p.concentration) pm25 = Math.round(Number(p.concentration.value));
            if (p.code === "pm10" && p.concentration) pm10 = Math.round(Number(p.concentration.value));
        });
        if (pick) {
            aqi = { aqi: numOrNull(pick.aqi), pm25: pm25, pm10: pm10, cat: clean(pick.category, 20), standard: pick.code === "cn-mee" || pick.code === "cn-mee-1h" ? "cn" : "other" };
        }
    } catch (e) { console.log("[cnwx] QWeather v1 air skipped: " + e.message); }

    let warnings = [];
    try {
        const wd = qwRequest(cfg, "/weatheralert/v1/current/" + rl + "/" + ro + "?localTime=true&lang=zh");
        const seenId = {};
        (wd.alerts || []).forEach(w => {
            if (w.messageType && w.messageType.code === "cancel") return;
            const id = String(w.id || w.headline || "");
            if (seenId[id]) return;
            seenId[id] = true;
            warnings.push({
                title: clean(w.headline, 90),
                typeName: clean(w.eventType ? w.eventType.name : "", 30),
                level: clean(w.color ? w.color.code : w.severity, 20),
                text: clean(w.description, 420) + (w.instruction ? (" 防御指南：" + clean(w.instruction, 180)) : ""),
                start: hmLocal(w.issuedTime)
            });
        });
        warnings = warnings.slice(0, 4);
    } catch (e) { console.log("[cnwx] QWeather v1 alert skipped: " + e.message); }

    const out = {
        source: "qweather",
        current: {
            temp: Math.round(val(curD.temperature)),
            feels: Math.round(val(curD.feelsLike)),
            code: qwCodeToWmo(n.code),
            text: clean(n.text, 16),
            humidity: curD.humidity != null ? pct(curD.humidity) : 0,
            wind: curD.wind && curD.wind.speed ? kmh(curD.wind.speed) : 0,
            gusts: curD.windGust ? kmh(curD.windGust) : 0,
            uv: Math.round(num(curD.uvIndex)),
            isDay: (cnNow >= 7 && cnNow <= 18) ? 1 : 0,
            time: String(curD.validTime || "")
        },
        hourly: hourly, hourlyByDay: hourlyByDay, days: days, aqi: aqi, warnings: warnings, fetchedAt: Date.now()
    };
    storeSet(key, out);
    return out;
}

function localHourGuess(iso) {
    const dp = dtParts(iso);
    return isFinite(dp.hour) ? dp.hour : 12;
}

function getOmForecast(lat, lon) {
    const rl = Number(lat.toFixed(2)), ro = Number(lon.toFixed(2));
    const key = "cnwx_wx_" + rl + "_" + ro;
    const cached = storeGet(key, WX_TTL);
    if (cached) return cached;

    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + rl + "&longitude=" + ro +
        "&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_gusts_10m,uv_index,precipitation" +
        "&hourly=temperature_2m,weather_code,precipitation_probability,precipitation" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max,uv_index_max,sunrise,sunset" +
        "&timezone=auto&forecast_days=8";
    const d = httpJson(url, 15);
    if (!d.current || !d.daily || !d.hourly) throw new Error("Incomplete forecast");

    const c = d.current;
    const times = d.hourly.time || [];
    const curKey = String(c.time || "").slice(0, 13) + ":00";
    let start = times.indexOf(curKey);
    if (start < 0) start = 0;
    const hourly = [];
    const hourlyByDay = {};
    for (let k = 0; k < times.length; k++) {
        const full = String(times[k]);
        const dk = full.slice(0, 10);
        const hh = Number(full.slice(11, 13));
        const row = { h: hh, t: full.slice(11, 16), temp: Math.round(num(d.hourly.temperature_2m[k])), code: num(d.hourly.weather_code[k]), rain: num(d.hourly.precipitation_probability[k]), text: "", isDay: (hh >= 7 && hh <= 18) ? 1 : 0 };
        if (k >= start && hourly.length < 24) hourly.push(row);
        if (!hourlyByDay[dk]) hourlyByDay[dk] = [];
        hourlyByDay[dk].push(row);
    }

    const dts = d.daily.time || [];
    const days = [];
    for (let j = 0; j < dts.length && days.length < 7; j++) {
        days.push({
            date: dts[j], code: num(d.daily.weather_code[j]),
            max: Math.round(num(d.daily.temperature_2m_max[j])), min: Math.round(num(d.daily.temperature_2m_min[j])),
            rain: num(d.daily.precipitation_probability_max[j]), rainMm: num(d.daily.precipitation_sum[j]),
            gusts: Math.round(num(d.daily.wind_gusts_10m_max[j])), uv: Math.round(num(d.daily.uv_index_max[j])),
            sunrise: String(d.daily.sunrise[j] || "").slice(11, 16), sunset: String(d.daily.sunset[j] || "").slice(11, 16), text: ""
        });
    }

    let aqi = null;
    try {
        const akey = "cnwx_aqi_" + rl + "_" + ro;
        aqi = storeGet(akey, AQI_TTL);
        if (!aqi) {
            const ad = httpJson("https://air-quality-api.open-meteo.com/v1/air-quality?latitude=" + rl + "&longitude=" + ro + "&current=pm10,pm2_5,us_aqi&timezone=auto", 10);
            if (ad.current) {
                aqi = { aqi: numOrNull(ad.current.us_aqi), pm25: ad.current.pm2_5 != null ? Math.round(num(ad.current.pm2_5)) : null, pm10: ad.current.pm10 != null ? Math.round(num(ad.current.pm10)) : null };
                storeSet(akey, aqi);
            }
        }
    } catch (e) { aqi = null; }

    const out = {
        source: "openmeteo",
        current: {
            temp: Math.round(num(c.temperature_2m)), feels: Math.round(num(c.apparent_temperature)),
            code: num(c.weather_code), text: "", humidity: num(c.relative_humidity_2m),
            wind: Math.round(num(c.wind_speed_10m)), gusts: Math.round(num(c.wind_gusts_10m)),
            uv: num(c.uv_index), isDay: num(c.is_day), time: String(c.time || "")
        },
        hourly: hourly, hourlyByDay: hourlyByDay, days: days, aqi: aqi, warnings: [], fetchedAt: Date.now()
    };
    storeSet(key, out);
    return out;
}

function fetchBatch(items, familyId) {
    const out = {};
    const qw = useQW(familyId);
    const cfg = qw ? cfgRecOf(familyId) : null;
    const arr = Array.isArray(items) ? items.slice(0, 12) : [];
    arr.forEach(it => {
        if (!it || typeof it !== "object") return;
        const key = String(it.key || "").replace(/[^a-zA-Z0-9_-]/g, "");
        if (!key || key === "__proto__" || key === "constructor") return;
        const lat = Number(it.lat), lon = Number(it.lon);
        if (!isFinite(lat) || !isFinite(lon)) { out[key] = { error: "Invalid coordinates" }; return; }
        try {
            out[key] = qw ? getQwWeather(lat, lon, cfg) : getOmForecast(lat, lon);
        } catch (err) {
            out[key] = { error: String(err.message || err) };
        }
    });
    return out;
}

module.exports = { ensureSchema, listCities, saveCity, deleteCity, searchCities, fetchBatch, publicCfg, saveQWConfig };
