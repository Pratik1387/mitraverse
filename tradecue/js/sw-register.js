/* ================================================ */
/* TRADECUE — sw-register.js                        */
/* Include this on every app page.                  */
/* Registers service worker + handles messaging.    */
/* ================================================ */

/* ── Register Service Worker ── */
if ("serviceWorker" in navigator) {
    window.addEventListener("load", async () => {
        try {
            const reg = await navigator.serviceWorker.register("/service-worker.js");
            console.log("TradeCue SW registered:", reg.scope);

            /* ── Request periodic background sync ── */
            if ("periodicSync" in reg) {
                try {
                    await reg.periodicSync.register("tradecue-market-check", {
                        minInterval: 24 * 60 * 60 * 1000 /* once per day */
                    });
                    console.log("Periodic sync registered.");
                } catch (err) {
                    console.log("Periodic sync not supported:", err);
                    /* Fallback: use setInterval when app is open */
                    scheduleMarketCheckFallback();
                }
            } else {
                scheduleMarketCheckFallback();
            }

        } catch (err) {
            console.error("SW registration failed:", err);
        }
    });

    /* ── Listen for messages from service worker ── */
    navigator.serviceWorker.addEventListener("message", event => {
        const { type, symbol, data } = event.data;

        if (type === "GET_HOLDINGS") {
            /* Send holdings to service worker */
            const holdings = JSON.parse(
                localStorage.getItem("tradecue_holdings")
            ) || [];
            event.ports[0].postMessage({ holdings });
        }

        if (type === "GET_API_KEY") {
            /* Send API key to service worker */
            event.ports[0].postMessage({ apiKey: typeof API_KEY !== "undefined" ? API_KEY : null });
        }

        if (type === "PRICE_UPDATE") {
            /* Service worker fetched a new price — update LocalStorage */
            updateHoldingPrice(symbol, data);
            /* If alerts page is open, re-render */
            if (typeof renderAlerts === "function") renderAlerts();
            if (typeof renderHome   === "function") renderHome();
        }
    });
}


/* ================================================ */
/* FALLBACK SCHEDULER                               */
/* When periodic sync isn't supported,              */
/* check time every minute while app is open.       */
/* ================================================ */

function scheduleMarketCheckFallback() {
    setInterval(() => {
        if (isMarketCheckTimeClient()) {
            triggerManualCheck();
        }
    }, 60 * 1000); /* check every 60 seconds */
}

function isMarketCheckTimeClient() {
    const now     = new Date();
    const utc     = now.getTime() + now.getTimezoneOffset() * 60000;
    const ist     = new Date(utc + 5.5 * 3600000);
    const day     = ist.getDay();
    const hours   = ist.getHours();
    const minutes = ist.getMinutes();

    if (day === 0 || day === 6) return false;

    /* 3:35 PM to 3:36 PM IST — 1 minute window */
    return hours === 15 && minutes === 35;
}


/* ================================================ */
/* MANUAL / FALLBACK CHECK                          */
/* Called by refresh button OR fallback scheduler   */
/* ================================================ */

async function triggerManualCheck() {
    const holdings = JSON.parse(
        localStorage.getItem("tradecue_holdings")
    ) || [];

    if (holdings.length === 0) return;

    /* Show loading state if function exists */
    if (typeof setRefreshLoading === "function") setRefreshLoading(true);

    let updated = false;

    for (const holding of holdings) {
        try {
            const response = await fetch(
                `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${holding.symbol}&apikey=${API_KEY}`
            );
            const data  = await response.json();
            const quote = data["Global Quote"];

            if (!quote || !quote["05. price"]) continue;

            const currentPrice  = Number(quote["05. price"]);
            const invested      = holding.buyPrice * holding.quantity;
            const currentValue  = currentPrice * holding.quantity;
            const profitLoss    = currentValue - invested;
            const profitPercent = (profitLoss / invested) * 100;

            holding.currentPrice  = currentPrice;
            holding.currentValue  = currentValue;
            holding.profitLoss    = profitLoss;
            holding.profitPercent = profitPercent;
            holding.lastUpdated   = Date.now();
            updated = true;

            /* Check rules */
            for (const rule of holding.rules || []) {
                const triggered = checkRuleClient(
                    rule, profitPercent, profitLoss, currentPrice
                );
                if (triggered && !rule.firedToday) {
                    rule.firedToday = true;
                    showClientNotification(holding, rule, currentPrice, profitPercent);
                }
            }

        } catch (err) {
            console.error("Manual check error for", holding.symbol, err);
        }
    }

    if (updated) {
        localStorage.setItem("tradecue_holdings", JSON.stringify(holdings));
        if (typeof renderAlerts === "function") renderAlerts();
        if (typeof renderHome   === "function") renderHome();
    }

    if (typeof setRefreshLoading === "function") setRefreshLoading(false);

    /* Store last fetch time */
    localStorage.setItem("tradecue_last_fetch", Date.now().toString());
}


/* ================================================ */
/* RULE CHECK (client side mirror)                  */
/* ================================================ */

function checkRuleClient(rule, profitPercent, profitLoss, currentPrice) {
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
/* CLIENT NOTIFICATION                              */
/* ================================================ */

function showClientNotification(holding, rule, currentPrice, profitPercent) {
    if (Notification.permission !== "granted") return;

    const sign    = profitPercent >= 0 ? "+" : "";
    const ruleStr = formatRuleClient(rule);

    new Notification("TradeCue Alert 🔔", {
        body:  `${holding.name} — ${ruleStr} triggered. Now ₹${currentPrice.toFixed(2)} (${sign}${profitPercent.toFixed(2)}%)`,
        icon:  "/assets/logo.png",
        tag:   `tradecue-${holding.symbol}`
    });
}


/* ================================================ */
/* UPDATE HOLDING PRICE IN LOCALSTORAGE             */
/* ================================================ */

function updateHoldingPrice(symbol, priceData) {
    const holdings = JSON.parse(
        localStorage.getItem("tradecue_holdings")
    ) || [];

    const holding = holdings.find(h => h.symbol === symbol);
    if (holding) {
        holding.currentPrice  = priceData.currentPrice;
        holding.currentValue  = priceData.currentValue;
        holding.profitLoss    = priceData.profitLoss;
        holding.profitPercent = priceData.profitPercent;
        holding.lastUpdated   = Date.now();
        localStorage.setItem("tradecue_holdings", JSON.stringify(holdings));
    }
}


/* ================================================ */
/* FORMAT RULE                                      */
/* ================================================ */

function formatRuleClient(rule) {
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


/* ================================================ */
/* REQUEST NOTIFICATION PERMISSION                  */
/* ================================================ */

function requestNotificationPermission() {
    if (Notification.permission === "default") {
        Notification.requestPermission();
    }
}

/* Auto-request on load */
requestNotificationPermission();
