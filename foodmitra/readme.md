# FoodMitra — Tiffin Marketplace
## Full Deployment Guide

---

## What You Have

| File | Purpose |
|---|---|
| `index.html` | Complete frontend — HTML + CSS + JS in one file |
| `Code.gs` | Google Apps Script backend — REST API + Sheet operations |

---

## Step-by-Step Setup

### 1. Create the Google Sheet

1. Go to [sheets.google.com](https://sheets.google.com) → New Sheet
2. Rename it **"FoodMitra DB"**
3. Create 3 tabs (right-click the default tab → Rename, then add more):
   - `Providers`
   - `Unlocks`
   - `Settings`
4. Copy the Sheet ID from the URL:
   `https://docs.google.com/spreadsheets/d/**[THIS PART]**/edit`

---

### 2. Deploy the Apps Script Backend

1. In your Google Sheet → **Extensions → Apps Script**
2. Delete the default `function myFunction()` code
3. Paste the entire contents of `Code.gs`
4. Replace `YOUR_GOOGLE_SHEET_ID_HERE` with your actual Sheet ID
5. Replace `your@email.com` with your admin email
6. **Save** (Ctrl+S)
7. Run `setupSheetHeaders` once:
   - Select function: `setupSheetHeaders` from the dropdown
   - Click ▶ Run
   - Grant permissions when prompted
8. **Deploy as Web App:**
   - Click **Deploy → New Deployment**
   - Type: **Web App**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy**
   - **Copy the Web App URL** — you need this next

---

### 3. Connect Frontend to Backend

Open `index.html` and find the CONFIG block (~line 470):

```javascript
const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec',
  ...
};
```

Replace `YOUR_SCRIPT_ID/exec` with the URL you copied.

---

### 4. Set Up Google AdSense

In `index.html`, find the ad placeholders and replace with your real AdSense code:

**Leaderboard (728×90) — below navbar:**
```html
<ins class="adsbygoogle"
     style="display:inline-block;width:728px;height:90px"
     data-ad-client="ca-pub-XXXXXXXXXX"
     data-ad-slot="XXXXXXXXXX"></ins>
<script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
```

**In-Feed (every 5 listings) — already positioned:**
```html
<ins class="adsbygoogle"
     style="display:block"
     data-ad-format="fluid"
     data-ad-layout="in-article"
     data-ad-client="ca-pub-XXXXXXXXXX"
     data-ad-slot="XXXXXXXXXX"></ins>
```

Add the AdSense script tag to `<head>`:
```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXX" crossorigin="anonymous"></script>
```

---

### 5. UPI Payment Setup

For the MVP (manual verification flow):

1. Set up a UPI ID for your business (Google Pay Business / PhonePe Business)
2. Update `UPI_ID` in `Code.gs` and `CONFIG.UPI_ID` in `index.html`
3. Providers and consumers pay, enter their TxnID
4. You verify manually and activate/confirm

**For automated payment verification (recommended at scale):**
- Integrate [Razorpay](https://razorpay.com) — ₹0 setup, 2% per transaction
- Use Razorpay's webhook to call your Apps Script and auto-verify

---

### 6. Set Up Automated Triggers

In Apps Script → Triggers (clock icon):
- `updateIsNewFlags` → Time-driven → Day timer → Every day (midnight)
- `monthlyRevenueReport` → Time-driven → Month timer → 1st of month

---

### 7. Host the Frontend

**Option A — Free (GitHub Pages):**
1. Create a GitHub repo
2. Upload `index.html` as the root file
3. Enable GitHub Pages in repo Settings

**Option B — Free (Netlify):**
1. Drag & drop `index.html` to [netlify.com/drop](https://app.netlify.com/drop)
2. Get a free `*.netlify.app` URL instantly

**Option C — Custom Domain:**
1. Buy `foodmitra.in` from GoDaddy/BigRock (~₹800/year)
2. Host on Netlify or Vercel (free)
3. Point DNS to your host

---

## Revenue Architecture

```
Consumer Browses Listings (Free)
         ↓
Consumer Clicks "Unlock Contact · ₹29"
         ↓
Pays ₹29 via UPI → Enters TxnID
         ↓
Apps Script logs Unlock → Returns phone number
         ↓
Consumer gets WhatsApp link + Phone
         ↓
₹29 hits your UPI account 💰

Provider Registers
         ↓
Pays ₹199 via UPI → Enters TxnID
         ↓
Apps Script writes to Providers sheet (Status: Pending)
         ↓
You get email → Verify payment → Set Status: Active
         ↓
Listing goes live → Generates unlock revenue 💰
```

---

## Monthly Revenue Projection

| Volume | Revenue Source | Monthly |
|---|---|---|
| 50 new providers | ₹199 × 50 | ₹9,950 |
| 200 unlocks | ₹29 × 200 | ₹5,800 |
| AdSense (1K daily users) | ~₹2–5 CPM | ₹6,000–₹15,000 |
| **Total (conservative)** | | **₹21,750+** |

Scale to 500 providers + 2,000 unlocks/month → **₹1L+ MRR**

---

## Sheet Structure Reference

### Providers Tab
| Column | Description |
|---|---|
| ID | Auto-generated (e.g. P1ABC2DEF) |
| Name | Business name |
| Owner | Owner's name |
| Phone | **NEVER sent to client until unlocked** |
| WhatsApp | WhatsApp number |
| City | City |
| Area | Locality |
| Cuisine | Cuisine type |
| MealType | Veg / Non-Veg / Both |
| Price | Monthly price in ₹ |
| Meals | Meals per day |
| Description | About the service |
| TxnID | Listing fee transaction ID |
| Status | Pending / Active / Rejected |
| Listed | ISO timestamp |
| IsNew | TRUE/FALSE |

### Unlocks Tab
| Column | Description |
|---|---|
| Timestamp | When unlock happened |
| ProviderID | Which provider was unlocked |
| CustomerEmail | Consumer's email |
| TxnID | Unlock fee transaction ID |
| Status | Unlocked / PendingVerification |

---

## Support
Part of the **Mitraverse Innovations** ecosystem.
Parent site: [mitraverse.live](https://www.mitraverse.live)
