/* ================================================ */
/* TRADECUE — service-worker.js                     */
/* Runs in background. Fetches market data at       */
/* 3:35 PM IST Monday-Friday. Fires notifications   */
/* when user's rules are matched.                   */
/* ================================================ */

const CACHE_NAME = "tradecue-v1";

/* ── Files to cache for offline use ── */
const STATIC_FILES = [
    "/",
    "/index.html",
    "/alerts.html",
    "/dashboard.html",
    "/discover.html",
    "/signup.html",
    "/css/style.css",
    "/css/navbar.css",
    "/css/alerts.css",
    "/css/dashboard.css",
    "/css/responsive.css",
    "/js/config.js",
    "/js/app.js",
    "/js/alerts.js",
    "/js/dashboard.js",
    "/js/discover.js",
    "/js/lock.js",
    "/assets/logo.png"
];


/* ================================================ */
/* INSTALL — cache static files                     */
/* ================================================ */

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(STATIC_FILES))
            .catch(err => console.log("Cache install error:", err))
    );
    self.skipWaiting();
});


/* ================================================ */
/* ACTIVATE — clean old caches                      */
/* ================================================ */

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        )
    );
    self.clients.claim();
});


/* ================================================ */
/* FETCH — serve from cache, fallback to network    */
/* ================================================ */

self.addEventListener("fetch", event => {
    /* Don't intercept Alpha Vantage API calls */
    if (event.request.url.includes("alphavantage.co")) return;

    event.respondWith(
        caches.match(event.request)
            .then(cached => cached || fetch(event.request))
            .catch(() => caches.match("/index.html"))
    );
});


/* ================================================ */
/* BACKGROUND SYNC — 3:35 PM IST check              */
/* ================================================ */

self.addEventListener("periodicsync", event => {
    if (event.tag === "tradecue-market-check") {
        event.waitUntil(runMarketCheck());
    }
});

/* Also handle push events for manual triggers */
self.addEventListener("push", event => {
    event.waitUntil(runMarketCheck());
});


/* ================================================ */
/* MARKET CHECK LOGIC                               */
/* ================================================ */

async function runMarketCheck() {

    /* ── Check if market is closed (after 3:35 PM IST) ── */
    if (!isMarketCheckTime()) return;

    /* ── Read holdings from IndexedDB / postMessage ── */
    const holdings = await getHoldingsFromClients();
    if (!holdings || holdings.length === 0) return;

    /* ── Get API key from clients ── */
    const apiKey = await getApiKeyFromClients();
    if (!apiKey) return;

    /* ── Fetch closing price for each holding ── */
    for (const holding of holdings) {
        try {
            const response = await fetch(
                `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${holding.symbol}&apikey=${apiKey}`
            );
            const data  = await response.json();
            const quote = data["Global Quote"];

            if (!quote || !quote["05. price"]) continue;

            const currentPrice  = Number(quote["05. price"]);
            const invested      = holding.buyPrice * holding.quantity;
            const currentValue  = currentPrice * holding.quantity;
            const profitLoss    = currentValue - invested;
            const profitPercent = (profitLoss / invested) * 100;

            /* ── Check each rule ── */
            for (const rule of holding.rules || []) {
                const triggered = checkRule(rule, profitPercent, profitLoss, currentPrice);
                if (triggered) {
                    await fireNotification(holding, rule, currentPrice, profitPercent);
                }
            }

            /* ── Broadcast updated price to open tabs ── */
            broadcastPriceUpdate(holding.symbol, {
                currentPrice,
                currentValue,
                profitLoss,
                profitPercent
            });

        } catch (err) {
            console.error("SW fetch error for", holding.symbol, err);
        }
    }
}


/* ================================================ */
/* RULE CHECK                                       */
/* ================================================ */

function checkRule(rule, profitPercent, profitLoss, currentPrice) {
    switch (rule.type) {
        case "risePercent": return profitPercent  >=  rule.value;
        case "fallPercent": return profitPercent  <= -rule.value;
        case "riseRupee":   return profitLoss     >=  rule.value;
        case "fallRupee":   return profitLoss     <= -rule.value;
        case "abovePrice":  return currentPrice   >=  rule.value;
        case "belowPrice":  return currentPrice   <=  rule.value;
        default: return false;
    }
}


/* ================================================ */
/* FIRE NOTIFICATION                                */
/* ================================================ */

async function fireNotification(holding, rule, currentPrice, profitPercent) {

    const sign    = profitPercent >= 0 ? "+" : "";
    const ruleStr = formatRule(rule);

    await self.registration.showNotification("TradeCue Alert 🔔", {
        body:    `${holding.name} — ${ruleStr} triggered. Now at ₹${currentPrice.toFixed(2)} (${sign}${profitPercent.toFixed(2)}%)`,
        icon:    "/assets/logo.png",
        badge:   "/assets/logo.png",
        tag:     `tradecue-${holding.symbol}-${rule.type}`,
        vibrate: [200, 100, 200],
        data: {
            url:    "/alerts.html",
            symbol: holding.symbol
        },
        actions: [
            { action: "view", title: "View Holdings" }
        ]
    });
}


/* ================================================ */
/* NOTIFICATION CLICK                               */
/* ================================================ */

self.addEventListener("notificationclick", event => {
    event.notification.close();
    const url = event.notification.data?.url || "/alerts.html";
    event.waitUntil(
        clients.matchAll({ type: "window", includeUncontrolled: true })
            .then(clientList => {
                for (const client of clientList) {
                    if (client.url.includes(url) && "focus" in client) {
                        return client.focus();
                    }
                }
                if (clients.openWindow) return clients.openWindow(url);
            })
    );
});


/* ================================================ */
/* MARKET TIME CHECK                                */
/* IST = UTC + 5:30                                 */
/* Market closes 3:30 PM. We check at 3:35 PM.     */
/* ================================================ */

function isMarketCheckTime() {
    const now     = new Date();
    const utc     = now.getTime() + now.getTimezoneOffset() * 60000;
    const ist     = new Date(utc + 5.5 * 3600000);
    const day     = ist.getDay();   /* 0=Sun, 6=Sat */
    const hours   = ist.getHours();
    const minutes = ist.getMinutes();

    /* Only weekdays */
    if (day === 0 || day === 6) return false;

    /* Between 3:35 PM and 4:00 PM IST */
    const afterClose  = hours === 15 && minutes >= 35;
    const beforeReset = hours === 16 && minutes === 0;

    return afterClose || beforeReset;
}


/* ================================================ */
/* COMMUNICATE WITH OPEN TABS                       */
/* ================================================ */

async function getHoldingsFromClients() {
    const allClients = await clients.matchAll({ includeUncontrolled: true });
    return new Promise(resolve => {
        if (allClients.length === 0) {
            /* Try reading from cache storage as fallback */
            resolve([]);
            return;
        }
        const channel = new MessageChannel();
        channel.port1.onmessage = e => resolve(e.data.holdings || []);
        allClients[0].postMessage({ type: "GET_HOLDINGS" }, [channel.port2]);
        setTimeout(() => resolve([]), 3000); /* timeout fallback */
    });
}

async function getApiKeyFromClients() {
    const allClients = await clients.matchAll({ includeUncontrolled: true });
    return new Promise(resolve => {
        if (allClients.length === 0) { resolve(null); return; }
        const channel = new MessageChannel();
        channel.port1.onmessage = e => resolve(e.data.apiKey || null);
        allClients[0].postMessage({ type: "GET_API_KEY" }, [channel.port2]);
        setTimeout(() => resolve(null), 3000);
    });
}

function broadcastPriceUpdate(symbol, priceData) {
    clients.matchAll({ includeUncontrolled: true }).then(allClients => {
        allClients.forEach(client => {
            client.postMessage({
                type:   "PRICE_UPDATE",
                symbol: symbol,
                data:   priceData
            });
        });
    });
}


/* ================================================ */
/* FORMAT RULE FOR NOTIFICATION                     */
/* ================================================ */

function formatRule(rule) {
    switch (rule.type) {
        case "risePercent": return `Rose +${rule.value}%`;
        case "fallPercent": return `Fell -${rule.value}%`;
        case "riseRupee":   return `Profit +₹${rule.value}`;
        case "fallRupee":   return `Loss -₹${rule.value}`;
        case "abovePrice":  return `Above ₹${rule.value}`;
        case "belowPrice":  return `Below ₹${rule.value}`;
        default:            return "Rule triggered";
    }
}
