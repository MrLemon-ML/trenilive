/**
 * ============================================================================
 * SERVER PROXY & WEB SERVER PER TRENI.LIVE + SOLUZIONI TRENITALIA
 * ============================================================================
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const UPSTREAM_VT = "http://www.viaggiatreno.it/infomobilita/resteasy/viaggiatreno";
const UPSTREAM_TRENITALIA = "https://www.lefrecce.it/Channels.Website.BFF.WEB/website";
const PROXY_VT_PREFIX = "/api/viaggiatreno/";
const PROXY_TI_SOLUTIONS = "/api/trenitalia/solutions";
const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 3000);
const ALLOWED_ORIGINS = new Set([
  "https://treni.live",
  "https://www.treni.live"
]);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

// ============================================================================
// CACHE IN MEMORIA CON SCADENZA (TTL) E LIMITE MASSIMO DI ELEMENTI
// ============================================================================
const apiCache = new Map();
const MAX_CACHE_ENTRIES = 500;

function getCache(key) {
  const entry = apiCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    apiCache.delete(key);
    return null;
  }
  return entry;
}

function setCache(key, body, contentType, ttlMs, status = 200) {
  if (apiCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = apiCache.keys().next().value;
    apiCache.delete(oldestKey);
  }
  apiCache.set(key, {
    body,
    contentType,
    status,
    expiresAt: Date.now() + ttlMs
  });
}

// Pulizia automatica ogni 5 minuti delle voci scadute
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of apiCache.entries()) {
    if (now > entry.expiresAt) apiCache.delete(key);
  }
}, 5 * 60 * 1000).unref();

function isAllowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // richieste same-origin senza header Origin (es. curl, navigazione diretta)
  if (ALLOWED_ORIGINS.has(origin)) return true;
  // Consente il test locale same-origin (http://localhost:3000, http://127.0.0.1:3000)
  const host = req.headers.host || "";
  return origin === `http://${host}` || origin === `https://${host}`;
}

function getCorsConfig(req) {
  const requestOrigin = req.headers.origin;
  const allowed = isAllowedOrigin(req);
  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (allowed && requestOrigin) headers["Access-Control-Allow-Origin"] = requestOrigin;

  return { allowed, headers };
}

function sendJson(res, status, payload, corsHeaders) {
  res.writeHead(status, { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", chunk => { data += chunk; });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

const TRENITALIA_NEWS_URL = "https://www.trenitalia.com/it/informazioni/Infomobilita/notizie-infomobilita.html";
const TRENITALIA_WORKS_URL = "https://www.trenitalia.com/it/informazioni/lavori-programmati.html";
const RFI_HOME_URL = "https://iechub.rfi.it/ArriviPartenze/ArrivalsDepartures/Home";
const RFI_MONITOR_BASE = "https://iechub.rfi.it/ArriviPartenze/en/ArrivalsDepartures/Monitor";
const MIT_STRIKES_URLS = [
  "https://scioperi.mit.gov.it/scioperi?search=&settore=&rilevanza=&per_page=100&sort=dataInizio&direction=asc",
  "https://scioperi.mit.gov.it/mit2/public/scioperi?search=&settore=&rilevanza=&per_page=100&sort=dataInizio&direction=asc"
];

// Helper per scaricare HTML/JSON da Trenitalia con timeout e User-Agent standard
async function fetchTrenitaliaPage(targetUrl) {
  const resp = await fetch(targetUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Accept": "text/html,application/json,*/*",
      "Accept-Language": "it-IT,it;q=0.9"
    },
    signal: AbortSignal.timeout(10000)
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return await resp.text();
}

// Elenco stazioni del monitor RFI (cache 12 ore): ricavato dalla select della pagina Home
let rfiPlacesCache = { at: 0, list: [] };
async function getRfiPlaces() {
  if (rfiPlacesCache.list.length && Date.now() - rfiPlacesCache.at < 12 * 3600 * 1000) {
    return rfiPlacesCache.list;
  }
  const resp = await fetch(RFI_HOME_URL, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "Accept": "text/html,*/*"
    },
    signal: AbortSignal.timeout(10000)
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const html = await resp.text();
  const selectMatch = html.match(/<select[^>]*id="ElencoLocalita"[^>]*>([\s\S]*?)<\/select>/i);
  const optionsHtml = selectMatch ? selectMatch[1] : html;
  const list = [...optionsHtml.matchAll(/<option[^>]*value="(\d+)"[^>]*>([^<]+)<\/option>/gi)]
    .map(m => ({ id: m[1], name: m[2].replace(/\s+/g, " ").trim().toUpperCase() }))
    .filter(p => p.name);
  rfiPlacesCache = { at: Date.now(), list };
  return list;
}

function serveStaticFile(reqPath, res) {
  const safePath = reqPath === "/" ? "/index.html" : reqPath;
  const filePath = path.normalize(path.join(__dirname, safePath));
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Accesso negato");
  }
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("File non trovato");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(content);
  });
}

http.createServer(async (req, res) => {
  const cors = getCorsConfig(req);
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (!cors.allowed) {
    return sendJson(res, 403, { ok: false, error: "Origine non consentita" }, cors.headers);
  }

  if (req.method === "OPTIONS") {
    res.writeHead(204, cors.headers);
    return res.end();
  }

  // 1) RICERCA SOLUZIONI DI VIAGGIO TRENITALIA (DIRETTI + CON CAMBI, SENZA PREZZO)
  if (url.pathname === PROXY_TI_SOLUTIONS && req.method === "POST") {
    try {
      const rawBody = await readRequestBody(req);
      const parsed = JSON.parse(rawBody || "{}");

      // Payload standard del BFF Trenitalia (lefrecce.it)
      const tiPayload = {
        departureLocationId: Number(parsed.departureLocationId),
        arrivalLocationId: Number(parsed.arrivalLocationId),
        departureTime: parsed.departureTime, // ISO es. "2026-12-27T09:13:00.000+01:00"
        adults: 1,
        children: 0,
        criteria: {
          frecceOnly: false,
          regionalOnly: false,
          noChanges: false,
          order: "DEPARTURE_DATE",
          offset: 0,
          limit: 15
        },
        advancedSearchRequest: {
          bestFare: false
        }
      };

      const upstream = await fetch(`${UPSTREAM_TRENITALIA}/ticket/solutions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        },
        body: JSON.stringify(tiPayload)
      });

      const text = await upstream.text();
      res.writeHead(upstream.status, { ...cors.headers, "Content-Type": "application/json; charset=utf-8" });
      return res.end(text);
    } catch (err) {
      return sendJson(res, 502, { error: "Errore ricerca soluzioni Trenitalia", details: err.message }, cors.headers);
    }
  }

  // 2) PROXY API VIAGGIATRENO (con cache 5s)
  if (url.pathname.startsWith(PROXY_VT_PREFIX)) {
    if (req.method !== "GET") return sendJson(res, 405, { error: "Metodo non consentito" }, cors.headers);
    const dynamicPath = url.pathname.slice(PROXY_VT_PREFIX.length);
    if (!dynamicPath || dynamicPath.includes("..")) {
      return sendJson(res, 400, { error: "Endpoint mancante o non valido" }, cors.headers);
    }

    const cacheKey = `vt:${dynamicPath}${url.search}`;
    const cached = getCache(cacheKey);
    if (cached) {
      res.writeHead(cached.status, { ...cors.headers, "Content-Type": cached.contentType, "X-Cache": "HIT" });
      return res.end(cached.body);
    }

    try {
      const upstream = await fetch(`${UPSTREAM_VT}/${dynamicPath}${url.search}`, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; ViaggiaTrenoProxy/1.0)",
          "Accept": "application/json, text/plain, */*",
        },
      });

      if (upstream.status === 204) {
        setCache(cacheKey, "", "text/plain", 5000, 204);
        res.writeHead(204, cors.headers);
        return res.end();
      }

      const trimmed = (await upstream.text()).trim();
      let responseBody = trimmed;
      if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
        const lines = trimmed ? trimmed.split(/\r?\n/).filter(Boolean) : [];
        responseBody = JSON.stringify({ raw: trimmed, lines });
      }

      if (upstream.ok) {
        setCache(cacheKey, responseBody, "application/json; charset=utf-8", 5000, upstream.status);
      }
      res.writeHead(upstream.status, { ...cors.headers, "Content-Type": "application/json; charset=utf-8", "X-Cache": "MISS" });
      return res.end(responseBody);
    } catch (err) {
      return sendJson(res, 502, { error: "Errore upstream ViaggiaTreno", details: err.message }, cors.headers);
    }
  }

  // 4) NOTIZIE INFOMOBILITÀ TRENITALIA (cache 30 minuti)
  if (url.pathname === "/api/trenitalia/news" && req.method === "GET") {
    const cacheKey = "ti:news";
    const cached = getCache(cacheKey);
    if (cached) {
      res.writeHead(200, { ...cors.headers, "Content-Type": cached.contentType, "X-Cache": "HIT" });
      return res.end(cached.body);
    }
    try {
      const html = await fetchTrenitaliaPage(TRENITALIA_NEWS_URL);
      const jsonOut = JSON.stringify({ ok: true, fetchedAt: Date.now(), html });
      setCache(cacheKey, jsonOut, "application/json; charset=utf-8", 30 * 60 * 1000);
      res.writeHead(200, { ...cors.headers, "Content-Type": "application/json; charset=utf-8", "X-Cache": "MISS" });
      return res.end(jsonOut);
    } catch (err) {
      return sendJson(res, 502, { ok: false, error: err.message }, cors.headers);
    }
  }

  // 5) LAVORI PROGRAMMATI TRENITALIA
  // I lavori sono serviti da un endpoint JSON del sito Trenitalia (POST con filtro date).
  if (url.pathname === "/api/trenitalia/planned-works" && req.method === "GET") {
    try {
      // Converte YYYY-MM-DD in DD/MM/YYYY (formato richiesto da Trenitalia)
      const toItDate = (iso, fallback) => {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
        if (m) return `${m[3]}/${m[2]}/${m[1]}`;
        return fallback;
      };
      const now = new Date();
      const nextWeek = new Date(now.getTime() + 7 * 86400000);
      const pad = (n) => String(n).padStart(2, "0");
      const fmt = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

      const dataStart = toItDate(url.searchParams.get("from"), fmt(now));
      const dataEnd = toItDate(url.searchParams.get("to"), fmt(nextWeek));

      const cacheKey = `ti:works:${dataStart}:${dataEnd}`;
      const cached = getCache(cacheKey);
      if (cached) {
        res.writeHead(200, { ...cors.headers, "Content-Type": cached.contentType, "X-Cache": "HIT" });
        return res.end(cached.body);
      }

      const WORKS_JSON_URL = "https://www.trenitalia.com/content/trenitalia/it/informazioni/lavori-programmati/jcr:content/root/content_parsys/scheduled_works_list.works.json";
      const upstream = await fetch(WORKS_JSON_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "Referer": TRENITALIA_WORKS_URL
        },
        body: JSON.stringify({ filter: { region: "", dataStart, dataEnd } }),
        signal: AbortSignal.timeout(15000)
      });
      if (!upstream.ok) throw new Error(`HTTP ${upstream.status}`);
      const data = await upstream.json();
      const items = Array.isArray(data) ? data : [];
      const jsonOut = JSON.stringify({ ok: true, fetchedAt: Date.now(), items });
      setCache(cacheKey, jsonOut, "application/json; charset=utf-8", 30 * 60 * 1000);
      res.writeHead(200, { ...cors.headers, "Content-Type": "application/json; charset=utf-8", "X-Cache": "MISS" });
      return res.end(jsonOut);
    } catch (err) {
      return sendJson(res, 502, { ok: false, error: err.message }, cors.headers);
    }
  }

  // 6) AUTOCOMPLETE STAZIONI TRENITALIA (supporta parole intermedie come "ruffillo")
  if (url.pathname === "/api/trenitalia/locations" && req.method === "GET") {
    const q = (url.searchParams.get("name") || "").trim();
    if (!q) return sendJson(res, 200, [], cors.headers);
    const cacheKey = `ti:loc:${q.toLowerCase()}`;
    const cached = getCache(cacheKey);
    if (cached) {
      res.writeHead(200, { ...cors.headers, "Content-Type": cached.contentType, "X-Cache": "HIT" });
      return res.end(cached.body);
    }
    try {
      const target = `${UPSTREAM_TRENITALIA}/locations/search?name=${encodeURIComponent(q)}&limit=20`;
      const upstream = await fetch(target, {
        headers: {
          "Accept": "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        },
        signal: AbortSignal.timeout(8000)
      });
      const text = await upstream.text();
      if (upstream.ok) {
        setCache(cacheKey, text, "application/json; charset=utf-8", 10 * 60 * 1000);
      }
      res.writeHead(upstream.status, { ...cors.headers, "Content-Type": "application/json; charset=utf-8", "X-Cache": "MISS" });
      return res.end(text);
    } catch (err) {
      return sendJson(res, 200, [], cors.headers);
    }
  }

  // 7) MONITOR ARRIVI / PARTENZE RFI (include anche altri operatori come Italo)

  if (url.pathname === "/api/rfi/places" && req.method === "GET") {
    try {
      const normalize = (s) => String(s || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\bs\.?\s*(?=[a-z])/g, "san ")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();

      const rawQ = (url.searchParams.get("q") || "").trim();
      const normQ = normalize(rawQ);
      const tokens = normQ ? normQ.split(/\s+/).filter(Boolean) : [];
      const places = await getRfiPlaces();

      const matched = !tokens.length
        ? places
        : places.filter(p => {
            const normName = normalize(p.name);
            return tokens.every(t => normName.includes(t));
          });

      matched.sort((a, b) => {
        const na = normalize(a.name);
        const nb = normalize(b.name);
        const aScore = na === normQ ? 0 : (na.startsWith(normQ) ? 1 : 2);
        const bScore = nb === normQ ? 0 : (nb.startsWith(normQ) ? 1 : 2);
        return aScore - bScore || a.name.localeCompare(b.name, "it");
      });

      return sendJson(res, 200, { ok: true, places: matched.slice(0, 30) }, cors.headers);
    } catch (err) {
      return sendJson(res, 502, { ok: false, error: err.message }, cors.headers);
    }
  }

  if (url.pathname === "/api/rfi/board" && req.method === "GET") {
    const isArrivals = url.searchParams.get("arrivals") === "true";
    let placeId = String(url.searchParams.get("placeId") || "").trim();
    const stationName = String(url.searchParams.get("name") || "").trim().toUpperCase();

    try {
      if (!/^\d+$/.test(placeId) && stationName) {
        const places = await getRfiPlaces();
        const norm = (s) => s.replace(/\s+/g, " ").trim();
        const found = places.find(p => p.name === norm(stationName))
          || places.find(p => p.name.startsWith(norm(stationName)));
        if (found) placeId = found.id;
      }
      if (!/^\d+$/.test(placeId)) {
        return sendJson(res, 404, { ok: false, error: "Stazione non trovata nel monitor RFI" }, cors.headers);
      }

      const cacheKey = `rfi:${placeId}:${isArrivals ? "A" : "P"}`;
      const cached = getCache(cacheKey);
      if (cached) {
        res.writeHead(200, { ...cors.headers, "Content-Type": cached.contentType, "X-Cache": "HIT" });
        return res.end(cached.body);
      }

      const target = `${RFI_MONITOR_BASE}?PlaceId=${encodeURIComponent(placeId)}&Arrivals=${isArrivals ? "True" : "False"}`;
      const resp = await fetch(target, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Accept": "text/html,*/*",
          "Accept-Language": "it-IT,it;q=0.9"
        },
        signal: AbortSignal.timeout(10000)
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

      const html = await resp.text();
      const rows = [];
      const rowMatches = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];

      for (const tr of rowMatches) {
        const rawCells = [...tr.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(m => m[1]);
        if (rawCells.length < 9) continue; // salta intestazione (th) e righe vuote
        const cells = rawCells.map(htmlCell =>
          htmlCell.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim()
        );
        const numeroTreno = cells[2];
        if (!numeroTreno || !/\d/.test(numeroTreno)) continue;

        const imgAlt = (htmlCell) => {
          const m = htmlCell.match(/<img[^>]*alt="([^"]*)"[^>]*>/i);
          return m ? m[1].trim() : "";
        };
        const operator = imgAlt(rawCells[0]) || cells[0];
        const rawCat = imgAlt(rawCells[1]) || cells[1];
        const categoria = rawCat.replace(/^Categoria\s+/i, "").trim();

        const timeStr = (cells[4].match(/\b(\d{1,2}:\d{2})\b/) || ["", ""])[1];
        const delayRaw = cells[5] || "";
        const delayMatch = delayRaw.match(/([+-]?\d+)/);
        const cancelled = /cancell/i.test(delayRaw) || /soppress/i.test(delayRaw);

        // Colonna "In partenza" / "In Arrivo": attiva se contiene testo (es. "Si") o un'icona visibile
        const statusCellHtml = rawCells[7] || "";
        const statusCellText = (cells[7] || "").toLowerCase();
        const hasStatusIcon = /<img\b|<svg\b/i.test(statusCellHtml) && !/display:\s*none|visibility:\s*hidden/i.test(statusCellHtml);
        const isActive = hasStatusIcon || Boolean(statusCellText) || /\b(partenza|depart|arrivo|arriv)/i.test(statusCellText);

        rows.push({
          source: "rfi",
          operator,
          categoria,
          numeroTreno,
          destinazione: cells[3] || "",
          origine: cells[3] || "",
          orarioStr: timeStr.length === 4 ? `0${timeStr}` : timeStr,
          ritardo: delayMatch ? Number(delayMatch[1]) : 0,
          cancellato: cancelled,
          binarioProgrammato: cells[6] || "",
          binarioEffettivo: "",
          inPartenza: !isArrivals && isActive,
          inArrivo: isArrivals && isActive,
          statoTesto: isActive ? (isArrivals ? "In arrivo" : "In partenza") : (cancelled ? "Cancellato" : ""),
          info: (cells[8] || "").slice(0, 300)
        });
      }

      const jsonOut = JSON.stringify({ ok: true, fetchedAt: Date.now(), placeId, rows });
      setCache(cacheKey, jsonOut, "application/json; charset=utf-8", 10000); // 10 secondi
      res.writeHead(200, { ...cors.headers, "Content-Type": "application/json; charset=utf-8", "X-Cache": "MISS" });
      return res.end(jsonOut);
    } catch (err) {
      return sendJson(res, 502, { ok: false, error: err.message }, cors.headers);
    }
  }

  // 5b) CALENDARIO SCIOPERI MIT (100 scioperi per pagina + navigazione pagine)
  if (url.pathname === "/api/mit/strikes" && req.method === "GET") {
    const requestedPage = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
    const cacheKey = `mit:strikes:${requestedPage}`;
    const cached = getCache(cacheKey);
    if (cached) {
      res.writeHead(200, { ...cors.headers, "Content-Type": cached.contentType, "X-Cache": "HIT" });
      return res.end(cached.body);
    }
    let lastErr = null;

    for (const baseUrl of MIT_STRIKES_URLS) {
      try {
        const pageUrl = requestedPage === 1 ? baseUrl : `${baseUrl}&page=${requestedPage}`;
        const html = await fetchTrenitaliaPage(pageUrl);
        if (html && html.length > 500) {
          const hasNextPage =
            html.includes(`page=${requestedPage + 1}`) ||
            /rel=["']next["']|aria-label=["'][^"']*next/i.test(html);

          const jsonOut = JSON.stringify({
            ok: true,
            fetchedAt: Date.now(),
            sourceUrl: pageUrl,
            page: requestedPage,
            perPage: 100,
            hasNextPage,
            pages: [html]
          });
          setCache(cacheKey, jsonOut, "application/json; charset=utf-8", 30 * 60 * 1000);
          res.writeHead(200, { ...cors.headers, "Content-Type": "application/json; charset=utf-8", "X-Cache": "MISS" });
          return res.end(jsonOut);
        }
      } catch (err) {
        lastErr = err;
      }
    }
    return sendJson(res, 502, { ok: false, error: lastErr ? lastErr.message : "Portale MIT non raggiungibile" }, cors.headers);
  }

  // 3) FILE STATICI DEL SITO
  if (req.method === "GET") {
    return serveStaticFile(url.pathname, res);
  }

  res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Metodo non consentito");
}).listen(PORT, HOST, () => {
  console.log(`Treni.Live proxy in ascolto su http://${HOST}:${PORT}`);
});
