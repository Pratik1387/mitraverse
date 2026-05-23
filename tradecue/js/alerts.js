/* ================================================ */
/* TRADECUE — alerts.js                             */
/* Core engine: add holdings, set rules,            */
/* render cards, refresh prices, check rules.       */
/* ================================================ */

const FREE_LIMIT = 5;
let selectedStock = null;


/* ================================================ */
/* MODAL OPEN / CLOSE                               */
/* ================================================ */

const addModal      = document.getElementById("addModal");
const openAddBtn    = document.getElementById("openAddModal");
const closeAddBtn   = document.getElementById("closeAddModal");

if (openAddBtn) {
    openAddBtn.addEventListener("click", () => {
        const holdings = getHoldings();
        const isPro    = localStorage.getItem("tradecue_pro") === "true";
        if (!isPro && holdings.length >= FREE_LIMIT) {
            window.alert(`Free plan allows up to ${FREE_LIMIT} holdings.\nUpgrade to Pro for unlimited.`);
            return;
        }
        resetForm();
        addModal.classList.add("active");
    });
}

if (closeAddBtn) {
    closeAddBtn.addEventListener("click", () => addModal.classList.remove("active"));
}

if (addModal) {
    addModal.addEventListener("click", e => {
        if (e.target === addModal) addModal.classList.remove("active");
    });
}

function resetForm() {
    const ids = ["stockSearch","holdingQty","buyPrice","riseValue","fallValue"];
    ids.forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
    const sr = document.getElementById("searchResults");
    if (sr) sr.innerHTML = "";
    selectedStock = null;
}


/* ================================================ */
/* STOCK SEARCH                                     */
/* ================================================ */

const stockSearch   = document.getElementById("stockSearch");
const searchResults = document.getElementById("searchResults");

if (stockSearch) {
    let searchTimer = null;
    stockSearch.addEventListener("input", () => {
        clearTimeout(searchTimer);
        const query = stockSearch.value.trim();
        if (query.length < 2) { searchResults.innerHTML = ""; return; }
        searchResults.innerHTML = `<div class="search-result-item" style="color:#94a3b8">Searching...</div>`;
        /* Debounce 500ms to save API calls */
        searchTimer = setTimeout(() => doSearch(query), 500);
    });
}

async function doSearch(query) {
    try {
        const res  = await fetch(`https://www.alphavantage.co/query?function=SYMBOL_SEARCH&keywords=${encodeURIComponent(query)}&apikey=${API_KEY}`);
        const data = await res.json();
        const matches = data.bestMatches || [];
        searchResults.innerHTML = "";
        if (matches.length === 0) {
            searchResults.innerHTML = `<div class="search-result-item" style="color:#94a3b8">No results found.</div>`;
            return;
        }
        matches.forEach(s => {
            const div = document.createElement("div");
            div.classList.add("search-result-item");
            div.innerHTML = `<strong>${s["2. name"]}</strong><br><small>${s["1. symbol"]} · ${s["4. region"]}</small>`;
            div.addEventListener("click", () => {
                selectedStock       = s;
                stockSearch.value   = s["2. name"];
                searchResults.innerHTML = "";
            });
            searchResults.appendChild(div);
        });
    } catch (err) {
        searchResults.innerHTML = `<div class="search-result-item" style="color:#E63946">Search failed. Check API key.</div>`;
    }
}


/* ================================================ */
/* SAVE HOLDING                                     */
/* ================================================ */

const saveBtn = document.getElementById("saveHoldingBtn");

if (saveBtn) {
    saveBtn.addEventListener("click", async () => {

        if (!selectedStock) { window.alert("Please search and select a stock or fund."); return; }

        const quantity  = Number(document.getElementById("holdingQty").value);
        const buyPrice  = Number(document.getElementById("buyPrice").value);
        const riseValue = Number(document.getElementById("riseValue").value);
        const riseType  = document.getElementById("riseType").value;
        const fallValue = Number(document.getElementById("fallValue").value);
        const fallType  = document.getElementById("fallType").value;

        if (!quantity || quantity <= 0) { window.alert("Enter a valid quantity."); return; }
        if (!buyPrice  || buyPrice  <= 0) { window.alert("Enter a valid buy price."); return; }
        if (!riseValue && !fallValue) { window.alert("Set at least one rule (rise or fall)."); return; }

        saveBtn.textContent = "Fetching price...";
        saveBtn.disabled    = true;

        try {
            const res   = await fetch(`https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${selectedStock["1. symbol"]}&apikey=${API_KEY}`);
            const data  = await res.json();
            const quote = data["Global Quote"];

            if (!quote || !quote["05. price"]) {
                window.alert("Could not fetch live price. Try a different symbol.");
                return;
            }

            const currentPrice  = Number(quote["05. price"]);
            const invested      = quantity * buyPrice;
            const currentValue  = quantity * currentPrice;
            const profitLoss    = currentValue - invested;
            const profitPercent = (profitLoss / invested) * 100;

            /* Build rules array */
            const rules = [];
            if (riseValue > 0) rules.push({ type: riseType, value: riseValue, firedToday: false });
            if (fallValue > 0) rules.push({ type: fallType, value: fallValue, firedToday: false });

            const holding = {
                symbol:       selectedStock["1. symbol"],
                name:         selectedStock["2. name"],
                type:         selectedStock["3. type"] || "Stock",
                quantity,
                buyPrice,
                currentPrice,
                invested,
                currentValue,
                profitLoss,
                profitPercent,
                rules,
                addedAt:      Date.now(),
                lastUpdated:  Date.now()
            };

            const holdings = getHoldings();
            holdings.push(holding);
            saveHoldings(holdings);

            addModal.classList.remove("active");
            renderAlerts();

        } catch (err) {
            console.error(err);
            window.alert("Failed to save. Please try again.");
        } finally {
            saveBtn.textContent = "Save Holding";
            saveBtn.disabled    = false;
        }
    });
}


/* ================================================ */
/* RENDER CARDS                                     */
/* ================================================ */

function renderAlerts() {
    const cardsList = document.getElementById("cardsList");
    if (!cardsList) return;

    const holdings = getHoldings();

    if (holdings.length === 0) {
        cardsList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🔔</div>
                <h3>No holdings yet</h3>
                <p>Tap + to add your first stock or mutual fund and set your alert rules.</p>
            </div>
        `;
        return;
    }

    cardsList.innerHTML = "";

    holdings.forEach((h, index) => {
        const plClass   = h.profitLoss >= 0 ? "green" : "red";
        const plSign    = h.profitLoss >= 0 ? "+" : "";
        const rulesText = formatRulesText(h.rules);
        const anyTriggered = h.rules && h.rules.some(r => r.firedToday);

        /* Progress toward rise rule */
        const riseRule = h.rules && h.rules.find(r => r.type === "risePercent");
        const fallRule = h.rules && h.rules.find(r => r.type === "fallPercent");

        const card = document.createElement("div");
        card.classList.add("holding-card");

        card.innerHTML = `
            <div class="card-top">
                <div>
                    <div class="card-name">
                        ${h.name}
                        ${anyTriggered ? `<span class="triggered-badge">🔔 Alert</span>` : ""}
                    </div>
                    <div class="card-type">${h.type} · ${h.symbol}</div>
                </div>
                <button class="delete-btn" onclick="deleteHolding(${index})">🗑</button>
            </div>

            <div class="card-row">
                <span class="label">Invested</span>
                <span class="value">₹${h.invested.toLocaleString("en-IN", {minimumFractionDigits:2, maximumFractionDigits:2})}</span>
            </div>
            <div class="card-row">
                <span class="label">Current</span>
                <span class="value">₹${h.currentValue.toLocaleString("en-IN", {minimumFractionDigits:2, maximumFractionDigits:2})}</span>
            </div>
            <div class="card-row">
                <span class="label">Profit/Loss</span>
                <span class="value ${plClass}">${plSign}₹${Math.abs(h.profitLoss).toLocaleString("en-IN", {minimumFractionDigits:2, maximumFractionDigits:2})} (${plSign}${h.profitPercent.toFixed(2)}%)</span>
            </div>

            ${riseRule ? `
            <div class="progress-bar-wrap">
                <div class="progress-label">Progress to rise target (${riseRule.value}%)</div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width:${Math.min(100, Math.max(0, (h.profitPercent / riseRule.value) * 100)).toFixed(1)}%;background:#16a34a"></div>
                </div>
            </div>` : ""}

            ${fallRule ? `
            <div class="progress-bar-wrap">
                <div class="progress-label">Fall alert at -${fallRule.value}% (current: ${h.profitPercent.toFixed(2)}%)</div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width:${Math.min(100, Math.max(0, (Math.abs(Math.min(0, h.profitPercent)) / fallRule.value) * 100)).toFixed(1)}%;background:#E63946"></div>
                </div>
            </div>` : ""}

            <div class="rules-row">
                <span class="rules-text">${rulesText}</span>
            </div>
        `;

        cardsList.appendChild(card);
    });
}


/* ================================================ */
/* DELETE HOLDING                                   */
/* ================================================ */

function deleteHolding(index) {
    const holdings = getHoldings();
    const name     = holdings[index]?.name || "this holding";
    if (!window.confirm(`Remove ${name}?`)) return;
    holdings.splice(index, 1);
    saveHoldings(holdings);
    renderAlerts();
}


/* ================================================ */
/* REFRESH BUTTON                                   */
/* ================================================ */

const refreshBtn = document.getElementById("refreshBtn");
if (refreshBtn) {
    refreshBtn.addEventListener("click", async () => {
        refreshBtn.classList.add("spinning");
        await triggerManualCheck();
        refreshBtn.classList.remove("spinning");
        updateLastUpdatedLabel();
    });
}

function setRefreshLoading(loading) {
    if (refreshBtn) {
        if (loading) refreshBtn.classList.add("spinning");
        else         refreshBtn.classList.remove("spinning");
    }
}

function updateLastUpdatedLabel() {
    const el   = document.getElementById("lastUpdated");
    const last = localStorage.getItem("tradecue_last_fetch");
    if (!el) return;
    if (!last) { el.textContent = "Tap ↻ to fetch latest prices"; return; }
    const date = new Date(Number(last));
    el.textContent = "Last updated: " + date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}


/* ================================================ */
/* FORMAT RULES TEXT                                */
/* ================================================ */

function formatRulesText(rules) {
    if (!rules || rules.length === 0) return "No rules set";
    return rules.map(r => {
        switch (r.type) {
            case "risePercent": return `Rise +${r.value}%`;
            case "fallPercent": return `Fall -${r.value}%`;
            case "riseRupee":   return `Profit +₹${r.value}`;
            case "fallRupee":   return `Loss -₹${r.value}`;
            case "abovePrice":  return `Above ₹${r.value}`;
            case "belowPrice":  return `Below ₹${r.value}`;
            default: return "";
        }
    }).join(" | ");
}


/* ================================================ */
/* LOCALSTORAGE HELPERS                             */
/* ================================================ */

function getHoldings() {
    return JSON.parse(localStorage.getItem("tradecue_holdings")) || [];
}

function saveHoldings(holdings) {
    localStorage.setItem("tradecue_holdings", JSON.stringify(holdings));
}


/* ================================================ */
/* INIT                                             */
/* ================================================ */

renderAlerts();
updateLastUpdatedLabel();
