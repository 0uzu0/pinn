/// <reference path="../pb_data/types.d.ts" />
// pb_hooks/vehicles.pb.js
// Add-on "vehicles" (since 2.1.0): market fuel prices for mainland China.
//
//   GET /api/pinn/vehicles/fuel?region=jiangsu[&refresh=1]
//       -> { ok: true, region, province, prices: { p92, p95, p98, p0 }, notice, fetchedAt, source, stale }
//       -> { ok: false, region, province, error }
//
// The prices (yuan per litre, 92#/95#/98# petrol and 0# diesel) and the next price adjustment notice are read from the
// public province pages of qiyoujiage.com (汽油价格网). One request per province is kept in the app store for six hours, so
// the page can ask freely; if the source is unreachable the last known prices are served as stale instead of an error.
// Only family members with a profile may ask (the vehicles page itself is not for guests).
// The regions are the province pages of the source; 陕西 has the historical slug "shanxi-3", 山西 is "shanxi".
//
// Everything lives inside the handler: PocketBase runs every handler in its own VM, so top-level helpers are not visible there.
routerAdd("GET", "/api/pinn/vehicles/fuel", (e) => {
    const SOURCE = "http://www.qiyoujiage.com/";
    const TTL = 6 * 3600 * 1000;      // prices are refreshed after six hours
    const RETRY = 60 * 1000;          // after a failed request wait one minute before asking the source again
    const KEY = "pinn.vehicles.fuel.v1.";
    const PROVINCES = {
        beijing: "北京", tianjin: "天津", hebei: "河北", shanxi: "山西", neimenggu: "内蒙古",
        liaoning: "辽宁", jilin: "吉林", heilongjiang: "黑龙江", shanghai: "上海", jiangsu: "江苏",
        zhejiang: "浙江", anhui: "安徽", fujian: "福建", jiangxi: "江西", shandong: "山东",
        henan: "河南", hubei: "湖北", hunan: "湖南", guangdong: "广东", guangxi: "广西",
        hainan: "海南", chongqing: "重庆", sichuan: "四川", guizhou: "贵州", yunnan: "云南",
        xizang: "西藏", "shanxi-3": "陕西", gansu: "甘肃", qinghai: "青海", ningxia: "宁夏", xinjiang: "新疆"
    };
    // Reads the four prices and the "next adjustment" note from a province page. Returns null if the page has no usable prices.
    const parsePage = (html) => {
        const prices = {};
        const re = /<dt>([^<]{1,60})<\/dt>\s*<dd>([^<]{1,30})<\/dd>/g;
        let m;
        while ((m = re.exec(html)) !== null) {
            const label = m[1].replace(/\s+/g, "");
            const val = parseFloat(m[2]);
            if (!(val > 0) || !isFinite(val)) continue;
            if (label.indexOf("92#汽油") >= 0) prices.p92 = val;
            else if (label.indexOf("95#汽油") >= 0) prices.p95 = val;
            else if (label.indexOf("98#汽油") >= 0) prices.p98 = val;
            else if (label.indexOf("0#柴油") >= 0) prices.p0 = val;
        }
        if (!(prices.p92 > 0) || !(prices.p95 > 0)) return null;
        let notice = "";
        try {
            const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
                .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
            const i = text.indexOf("下次油价");
            if (i >= 0) {
                notice = text.slice(i, i + 160);
                const end = notice.search(/[。！!]/);
                if (end > 0) notice = notice.slice(0, end + 1);
                notice = notice.trim();
            }
        } catch (err) { notice = ""; }
        return { prices: prices, notice: notice };
    };
    const answer = (rec, stale) => ({
        ok: true, region: rec.region, province: rec.province, prices: rec.prices, notice: rec.notice || "",
        fetchedAt: rec.fetchedAt || "", source: "qiyoujiage.com", stale: !!stale
    });

    e.response.header().set("Cache-Control", "no-store");
    const q = e.request.url.query();
    const region = String(q.get("region") || "jiangsu").toLowerCase();
    const force = String(q.get("refresh") || "") === "1";
    const province = PROVINCES[region];
    if (!province) return e.json(400, { ok: false, region: region, error: "unknown_region" });
    const store = $app.store();
    const key = KEY + region;
    let rec = null;
    try { rec = store.get(key); } catch (err) { rec = null; }
    if (rec && typeof rec !== "object") rec = null;
    const now = Date.now();
    if (rec && rec.prices) {
        const age = now - Number(rec.fetchedAtMs || 0);
        // fresh enough – or a manual refresh asked too soon after the last successful request
        if (age < TTL && !(force && age > 5 * 60 * 1000)) return e.json(200, answer(rec, false));
    }
    if (rec && rec.failedAtMs && now - Number(rec.failedAtMs) < RETRY) {
        if (rec.prices) return e.json(200, answer(rec, true));
        return e.json(200, { ok: false, region: region, province: province, error: rec.error || "upstream_unavailable" });
    }
    let html = "";
    try {
        const res = $http.send({
            url: SOURCE + region + ".shtml", method: "GET", timeout: 10,
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml", "Accept-Language": "zh-CN,zh;q=0.9", "Referer": SOURCE
            }
        });
        if (res.statusCode !== 200) throw new Error("http_" + res.statusCode);
        html = typeof res.raw === "string" && res.raw.length ? res.raw : toString(res.body);
    } catch (err) {
        const failed = rec || {};
        failed.failedAtMs = now;
        failed.error = "source_unreachable";
        try { store.set(key, failed); } catch (e2) { /* no cache */ }
        console.log("[vehicles] fuel prices " + region + ": " + err.message);
        if (failed.prices) return e.json(200, answer(failed, true));
        return e.json(200, { ok: false, region: region, province: province, error: "source_unreachable" });
    }
    const parsed = parsePage(html);
    if (!parsed) {
        const failed = rec || {};
        failed.failedAtMs = now;
        failed.error = "source_layout_changed";
        try { store.set(key, failed); } catch (e2) { /* no cache */ }
        console.log("[vehicles] fuel prices " + region + ": no prices found on the page");
        if (failed.prices) return e.json(200, answer(failed, true));
        return e.json(200, { ok: false, region: region, province: province, error: "source_layout_changed" });
    }
    const fresh = {
        region: region, province: province, prices: parsed.prices, notice: parsed.notice,
        fetchedAt: new Date(now).toISOString(), fetchedAtMs: now
    };
    try { store.set(key, fresh); } catch (e2) { /* still answer this request */ }
    return e.json(200, answer(fresh, false));
}, $apis.requireAuth("profiles"));
