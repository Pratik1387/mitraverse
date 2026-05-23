/* ================================================ */
/* TRADECUE — discover.js                           */
/* Fetches TOP_GAINERS_LOSERS from Alpha Vantage.   */
/* One API call powers the entire Discover page.    */
/* Caches result in LocalStorage for the day.       */
/* ================================================ */


/* ================================================ */
/* MAIN                                             */
/* ================================================ */

async function loadDiscover() {

    /* Check if we have cached data from today */
    const cached = getCachedMarketData();
    if (cached) {
        renderDiscover(cached);
        return;
    }

    /* Fetch fresh data */
    try {
        const res  = await fetch(
            `https://www.alphavantage.co/query?function=TOP_GAINERS_LOSERS&apikey=${API_KEY}`
        );
        const data = await res.json();

        if (!data.top_gainers) {
            showDiscoverError("Market data unavailable. Try again later.");
            return;
        }

        /* Cache it with today's date */
        localStorage.setItem("tradecue_market_data", JSON.stringify({
            data,
            fetchedAt: Date.now()
        }));

        renderDiscover(data);

    } catch (err) {
        console.error("Discover fetch error:", err);
        showDiscoverError("Could not load market data. Check your connection.");
    }
}


/* ================================================ */
/* RENDER                                           */
/* ================================================ */

function renderDiscover(data) {

    renderMood(data);
    renderGainers(data.top_gainers   || []);
    renderLosers(data.top_losers     || []);
    renderActive(data.most_actively_traded || []);
    updateDiscoverTimestamp();
}


/* ── Market Mood ── */
function renderMood(data) {
    const moodEl = document.getElementById("moodSection");
    if (!moodEl) return;

    const gainers = (data.top_gainers || []).length;
    const losers  = (data.top_losers  || []).length;
    const total   = gainers + losers;
    const score   = total > 0 ? Math.round((gainers / total) * 100) : 50;

    let sentiment, icon, desc;
    if (score >= 65) {
        sentiment = "Positive";
        icon      = "☀️";
        desc      = "Market showing bullish momentum today.";
    } else if (score >= 45) {
        sentiment = "Neutral";
        icon      = "⛅";
        desc      = "Mixed signals across the market today.";
    } else {
        sentiment = "Negative";
        icon      = "🌧️";
        desc      = "Market showing bearish pressure today.";
    }

    moodEl.innerHTML = `
        <div class="mood-card">
            <div class="mood-left">
                <div style="font-size:0.78rem;color:rgba(255,255,255,0.6);text-transform:uppercase;letter-spacing:0.05em">Current Sentiment</div>
                <h2>${sentiment}</h2>
                <p>${desc}</p>
            </div>
            <div class="mood-icon">${icon}</div>
        </div>
        <div class="trend-item">
            <span class="trend-icon">📊</span>
            <span class="trend-text">${gainers} gainers vs ${losers} losers in today's market</span>
        </div>
    `;
}


/* ── Top Gainers ── */
function renderGainers(gainers) {
    const el = document.getElementById("gainersSection");
    if (!el) return;
    if (gainers.length === 0) { el.innerHTML = `<div class="loading-state">No data available.</div>`; return; }

    el.innerHTML = gainers.slice(0, 5).map(s => `
        <div class="market-item">
            <div>
                <div class="market-name">${s.ticker}</div>
                <div class="market-sub">${s.name || ""}</div>
            </div>
            <div class="market-price">
                <div class="price">$${Number(s.price).toFixed(2)}</div>
                <div class="change green">+${s.change_percentage}</div>
            </div>
        </div>
    `).join("");
}


/* ── Top Losers ── */
function renderLosers(losers) {
    const el = document.getElementById("losersSection");
    if (!el) return;
    if (losers.length === 0) { el.innerHTML = `<div class="loading-state">No data available.</div>`; return; }

    el.innerHTML = losers.slice(0, 5).map(s => `
        <div class="market-item">
            <div>
                <div class="market-name">${s.ticker}</div>
                <div class="market-sub">${s.name || ""}</div>
            </div>
            <div class="market-price">
                <div class="price">$${Number(s.price).toFixed(2)}</div>
                <div class="change red">${s.change_percentage}</div>
            </div>
        </div>
    `).join("");
}


/* ── Most Active ── */
function renderActive(active) {
    const el = document.getElementById("activeSection");
    if (!el) return;
    if (active.length === 0) { el.innerHTML = `<div class="loading-state">No data available.</div>`; return; }

    el.innerHTML = active.slice(0, 5).map(s => {
        const changeNum = parseFloat(s.change_percentage);
        const cls       = changeNum >= 0 ? "green" : "red";
        const sign      = changeNum >= 0 ? "+" : "";
        return `
            <div class="market-item">
                <div>
                    <div class="market-name">${s.ticker}</div>
                    <div class="market-sub">Vol: ${Number(s.volume).toLocaleString()}</div>
                </div>
                <div class="market-price">
                    <div class="price">$${Number(s.price).toFixed(2)}</div>
                    <div class="change ${cls}">${sign}${s.change_percentage}</div>
                </div>
            </div>
        `;
    }).join("");
}


/* ================================================ */
/* CACHE HELPERS                                    */
/* Cache market data for the current calendar day  */
/* so we don't burn API calls on every page load.  */
/* ================================================ */

function getCachedMarketData() {
    try {
        const raw = localStorage.getItem("tradecue_market_data");
        if (!raw) return null;

        const { data, fetchedAt } = JSON.parse(raw);

        /* Check if cached data is from today */
        const fetchDate = new Date(fetchedAt);
        const today     = new Date();
        const sameDay   =
            fetchDate.getDate()     === today.getDate()     &&
            fetchDate.getMonth()    === today.getMonth()    &&
            fetchDate.getFullYear() === today.getFullYear();

        return sameDay ? data : null;

    } catch { return null; }
}


/* ================================================ */
/* ERROR STATE                                      */
/* ================================================ */

function showDiscoverError(msg) {
    ["moodSection","gainersSection","losersSection","activeSection"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = `<div class="error-state">${msg}</div>`;
    });
}


/* ================================================ */
/* TIMESTAMP                                        */
/* ================================================ */

function updateDiscoverTimestamp() {
    const el  = document.getElementById("discoverLastUpdated");
    const raw = localStorage.getItem("tradecue_market_data");
    if (!el || !raw) return;
    try {
        const { fetchedAt } = JSON.parse(raw);
        const date = new Date(fetchedAt);
        el.textContent = "Data from: " + date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + " · " + date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    } catch { el.textContent = ""; }
}


/* ================================================ */
/* INIT                                             */
/* ================================================ */

loadDiscover();
