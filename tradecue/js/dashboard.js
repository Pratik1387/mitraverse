/* ================================================ */
/* TRADECUE — dashboard.js (Home screen)            */
/* Reads holdings from LocalStorage, shows summary. */
/* ================================================ */

function renderHome() {
    const holdings    = JSON.parse(localStorage.getItem("tradecue_holdings")) || [];
    const isPro       = localStorage.getItem("tradecue_pro") === "true";
    const FREE_LIMIT  = 5;

    let totalInvested = 0;
    let totalCurrent  = 0;

    holdings.forEach(h => {
        totalInvested += h.invested     || 0;
        totalCurrent  += h.currentValue || 0;
    });

    const totalPL   = totalCurrent - totalInvested;
    const plSign    = totalPL >= 0 ? "+" : "";
    const plClass   = totalPL >= 0 ? "green-text" : "red-text";

    /* Invested */
    const investedEl = document.getElementById("home-invested");
    if (investedEl) investedEl.textContent = formatRupee(totalInvested);

    /* Current value */
    const currentEl = document.getElementById("home-current");
    if (currentEl) currentEl.textContent = formatRupee(totalCurrent);

    /* P/L */
    const plEl = document.getElementById("home-pl");
    if (plEl) {
        plEl.textContent  = `${plSign}${formatRupee(totalPL)}`;
        plEl.className    = `stat-value ${plClass}`;
    }

    /* Alerts used bar */
    const limit      = isPro ? "∞" : FREE_LIMIT;
    const used       = holdings.length;
    const pct        = isPro ? 100 : Math.min(100, (used / FREE_LIMIT) * 100);
    const labelEl    = document.getElementById("home-alerts-label");
    const barFillEl  = document.getElementById("home-alerts-bar");
    const planLabelEl = document.getElementById("planLabel");

    if (labelEl)    labelEl.textContent    = isPro ? `${used} holdings (Pro)` : `${used} / ${FREE_LIMIT} Free`;
    if (barFillEl)  barFillEl.style.width  = pct + "%";
    if (planLabelEl) planLabelEl.textContent = isPro ? "Pro Plan" : "Free Plan";
}

function formatRupee(amount) {
    const abs = Math.abs(amount);
    return "₹" + abs.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/* ── INIT ── */
renderHome();
