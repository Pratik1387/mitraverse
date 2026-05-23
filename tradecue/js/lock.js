/* ================================================ */
/* TRADECUE — lock.js                               */
/* Runs on every page. If a PIN is set and the      */
/* session is not unlocked, shows the lock screen.  */
/* ================================================ */


(function () {

    /* ── Check if setup is done ── */
    const setupDone = localStorage.getItem("tradecue_setup_done") === "true";
    const pinStored = localStorage.getItem("tradecue_pin");

    /* No PIN set yet — send to setup */
    if (!setupDone || !pinStored) {
        if (!window.location.pathname.includes("signup.html") &&
            !window.location.pathname.includes("index.html")) {
            window.location.href = "signup.html";
        }
        return;
    }

    /* Already unlocked this session */
    if (sessionStorage.getItem("tradecue_unlocked") === "true") return;

    /* ── Inject lock screen styles ── */
    const style = document.createElement("style");
    style.textContent = `
        #tc-lock-overlay {
            position: fixed;
            inset: 0;
            background: #F1FAEE;
            z-index: 99999;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'Inter', sans-serif;
        }
        #tc-lock-card {
            background: #fff;
            border-radius: 20px;
            padding: 2.5rem 2rem;
            width: 100%;
            max-width: 380px;
            box-shadow: 0 8px 40px rgba(0,0,0,0.10);
            text-align: center;
        }
        #tc-lock-card img {
            height: 36px;
            margin-bottom: 1.5rem;
        }
        #tc-lock-card h2 {
            font-size: 1.3rem;
            font-weight: 700;
            color: #1D3557;
            margin-bottom: 0.4rem;
        }
        #tc-lock-card p {
            font-size: 0.88rem;
            color: #64748b;
            margin-bottom: 1.5rem;
        }
        .tc-pin-display {
            display: flex;
            justify-content: center;
            gap: 1rem;
            margin-bottom: 1.5rem;
        }
        .tc-pin-dot {
            width: 16px;
            height: 16px;
            border-radius: 50%;
            border: 2px solid #cbd5e1;
            background: transparent;
            transition: all 0.15s;
        }
        .tc-pin-dot.filled { background: #1D3557; border-color: #1D3557; }
        .tc-pin-dot.error  { background: #E63946; border-color: #E63946; }
        .tc-pin-error {
            font-size: 0.82rem;
            color: #E63946;
            min-height: 1.1rem;
            margin-bottom: 0.75rem;
        }
        .tc-numpad {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 0.65rem;
            max-width: 260px;
            margin: 0 auto 1.2rem;
        }
        .tc-num-btn {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 0.9rem;
            font-size: 1.2rem;
            font-weight: 600;
            color: #1D3557;
            cursor: pointer;
            transition: all 0.15s;
            font-family: 'Inter', sans-serif;
        }
        .tc-num-btn:hover  { background: #1D3557; color: #fff; }
        .tc-num-btn:active { transform: scale(0.93); }
        .tc-num-btn.del    { font-size: 0.9rem; color: #E63946; }
        .tc-num-btn.empty  { visibility: hidden; }
        .tc-biometric-btn {
            background: none;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 0.7rem 1.4rem;
            font-size: 0.9rem;
            color: #457B9D;
            cursor: pointer;
            font-family: 'Inter', sans-serif;
            transition: all 0.2s;
            margin-top: 0.25rem;
        }
        .tc-biometric-btn:hover { background: #f1faee; }
        .tc-attempts {
            font-size: 0.78rem;
            color: #94a3b8;
            margin-top: 0.75rem;
        }
    `;
    document.head.appendChild(style);

    /* ── Build lock screen HTML ── */
    const biometricEnabled =
        localStorage.getItem("tradecue_biometric") === "true";

    const overlay = document.createElement("div");
    overlay.id    = "tc-lock-overlay";

    overlay.innerHTML = `
        <div id="tc-lock-card">
            <img src="assets/logo.png" alt="TradeCue">
            <h2>🔒 Welcome Back</h2>
            <p>Enter your PIN to access your portfolio.</p>

            <div class="tc-pin-display">
                <div class="tc-pin-dot" id="tc-dot0"></div>
                <div class="tc-pin-dot" id="tc-dot1"></div>
                <div class="tc-pin-dot" id="tc-dot2"></div>
                <div class="tc-pin-dot" id="tc-dot3"></div>
            </div>

            <div class="tc-pin-error" id="tc-pin-error"></div>

            <div class="tc-numpad">
                <button class="tc-num-btn" onclick="tcEnterDigit('1')">1</button>
                <button class="tc-num-btn" onclick="tcEnterDigit('2')">2</button>
                <button class="tc-num-btn" onclick="tcEnterDigit('3')">3</button>
                <button class="tc-num-btn" onclick="tcEnterDigit('4')">4</button>
                <button class="tc-num-btn" onclick="tcEnterDigit('5')">5</button>
                <button class="tc-num-btn" onclick="tcEnterDigit('6')">6</button>
                <button class="tc-num-btn" onclick="tcEnterDigit('7')">7</button>
                <button class="tc-num-btn" onclick="tcEnterDigit('8')">8</button>
                <button class="tc-num-btn" onclick="tcEnterDigit('9')">9</button>
                <button class="tc-num-btn empty"></button>
                <button class="tc-num-btn" onclick="tcEnterDigit('0')">0</button>
                <button class="tc-num-btn del" onclick="tcDeleteDigit()">⌫</button>
            </div>

            ${biometricEnabled ? `
                <button class="tc-biometric-btn" onclick="tcBiometricUnlock()">
                    👆 Use Fingerprint / Face ID
                </button>
            ` : ""}

            <p class="tc-attempts" id="tc-attempts"></p>
        </div>
    `;

    document.body.prepend(overlay);

    /* ── Auto-trigger biometric on load ── */
    if (biometricEnabled) {
        setTimeout(() => tcBiometricUnlock(), 500);
    }


    /* ================================================ */
    /* PIN LOGIC                                        */
    /* ================================================ */

    let tcCurrentPIN = "";
    let tcAttempts   = 0;
    const TC_MAX_ATTEMPTS = 5;
    let tcLocked = false;


    window.tcEnterDigit = function (digit) {

        if (tcLocked) return;
        if (tcCurrentPIN.length >= 4) return;

        tcCurrentPIN += digit;
        tcUpdateDots();

        if (tcCurrentPIN.length === 4) {
            setTimeout(() => tcCheckPIN(), 150);
        }
    };

    window.tcDeleteDigit = function () {
        if (tcLocked) return;
        tcCurrentPIN = tcCurrentPIN.slice(0, -1);
        tcUpdateDots();
        document.getElementById("tc-pin-error").textContent = "";
    };

    function tcUpdateDots() {
        for (let i = 0; i < 4; i++) {
            const dot = document.getElementById(`tc-dot${i}`);
            if (dot) {
                dot.classList.toggle("filled", i < tcCurrentPIN.length);
                dot.classList.remove("error");
            }
        }
    }

    function tcCheckPIN() {

        const entered = tcSimpleHash(tcCurrentPIN);
        const stored  = localStorage.getItem("tradecue_pin");

        if (entered === stored) {
            tcUnlock();
        } else {
            tcAttempts++;
            tcCurrentPIN = "";

            /* Flash dots red */
            for (let i = 0; i < 4; i++) {
                const dot = document.getElementById(`tc-dot${i}`);
                if (dot) {
                    dot.classList.add("error");
                    dot.classList.remove("filled");
                }
            }

            setTimeout(() => {
                for (let i = 0; i < 4; i++) {
                    const dot = document.getElementById(`tc-dot${i}`);
                    if (dot) dot.classList.remove("error");
                }
            }, 600);

            const remaining = TC_MAX_ATTEMPTS - tcAttempts;

            if (remaining <= 0) {
                tcLockout();
            } else {
                document.getElementById("tc-pin-error").textContent =
                    "Incorrect PIN.";
                document.getElementById("tc-attempts").textContent =
                    `${remaining} attempt${remaining !== 1 ? "s" : ""} remaining`;
            }
        }
    }

    function tcLockout() {
        tcLocked = true;
        const LOCKOUT_SECONDS = 30;
        document.getElementById("tc-pin-error").textContent =
            "Too many attempts.";
        document.getElementById("tc-attempts").textContent =
            `Try again in ${LOCKOUT_SECONDS} seconds.`;

        let remaining = LOCKOUT_SECONDS;
        const timer = setInterval(() => {
            remaining--;
            const attemptsEl = document.getElementById("tc-attempts");
            if (attemptsEl) {
                attemptsEl.textContent = `Try again in ${remaining} seconds.`;
            }
            if (remaining <= 0) {
                clearInterval(timer);
                tcLocked   = false;
                tcAttempts = 0;
                document.getElementById("tc-pin-error").textContent = "";
                if (attemptsEl) attemptsEl.textContent = "";
            }
        }, 1000);
    }

    function tcUnlock() {
        sessionStorage.setItem("tradecue_unlocked", "true");
        const overlayEl = document.getElementById("tc-lock-overlay");
        if (overlayEl) {
            overlayEl.style.transition = "opacity 0.3s";
            overlayEl.style.opacity    = "0";
            setTimeout(() => overlayEl.remove(), 300);
        }
    }


    /* ================================================ */
    /* BIOMETRIC UNLOCK                                 */
    /* ================================================ */

    window.tcBiometricUnlock = async function () {

        if (!window.PublicKeyCredential) return;

        const storedCredId = localStorage.getItem("tradecue_cred_id");
        if (!storedCredId) return;

        try {

            const credId = new Uint8Array(JSON.parse(storedCredId));

            const assertion = await navigator.credentials.get({
                publicKey: {
                    challenge:        crypto.getRandomValues(new Uint8Array(32)),
                    rpId:             window.location.hostname || "localhost",
                    allowCredentials: [{
                        type: "public-key",
                        id:   credId
                    }],
                    userVerification: "required",
                    timeout:          60000
                }
            });

            if (assertion) tcUnlock();

        } catch (error) {
            /* User cancelled or failed — fall back to PIN silently */
            console.log("Biometric failed, use PIN:", error.message);
        }
    };


    /* ================================================ */
    /* HASH — must match signup.html                    */
    /* ================================================ */

    function tcSimpleHash(pin) {
        let hash = 0;
        const salt = "tradecue_salt_2025";
        const str  = pin + salt;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString(16);
    }

})();
