# 🏬 Digital Mall — Setup Guide (Step by Step for Beginners)

Welcome! This guide will get your Digital Mall live on the internet for free.
No coding experience needed. Just follow each step carefully.

---

## What You Need Before Starting
- A Google account (Gmail)
- These 5 files from your project:
  - `Code.gs`
  - `index.html`
  - `admin.html`
  - `appsscript.json`
  - `sample_brands.csv`

---

## STEP 1 — Create Your Google Sheet (Database)

1. Go to **sheets.google.com**
2. Click the big **+** to create a new blank spreadsheet
3. Name it: **Digital Mall Database**
4. Copy the Sheet ID from the URL bar.
   - Your URL looks like: `https://docs.google.com/spreadsheets/d/XXXXXXXXXXXXXXXX/edit`
   - The ID is the long string between `/d/` and `/edit`
   - Example: `1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms`
5. **Save this ID** — you will need it in Step 3.

---

## STEP 2 — Create Your Apps Script Project

1. Go to **script.google.com**
2. Click **New Project** (top left)
3. Name it: **Digital Mall**
4. You will see a file called `Code.gs` already open

---

## STEP 3 — Paste Your Code Files

### Paste Code.gs
1. Delete everything in the `Code.gs` editor
2. Open the `Code.gs` file from your project files
3. Copy ALL the content and paste it into the editor
4. Find this line near the top:
   ```
   var SHEET_ID = 'YOUR_GOOGLE_SHEET_ID_HERE';
   ```
5. Replace `YOUR_GOOGLE_SHEET_ID_HERE` with your actual Sheet ID from Step 1
6. Also change the admin password if you want:
   ```
   var ADMIN_PASSWORD = 'digitalmall2024';
   ```
   Change `digitalmall2024` to your own secret password.
7. Click the 💾 **Save** button (or Ctrl+S)

### Add index.html
1. In the left panel, click the **+** next to Files
2. Choose **HTML**
3. Name it exactly: `index` (no .html needed, Apps Script adds it)
4. Delete the default content
5. Copy ALL content from your `index.html` file and paste it
6. Save

### Add admin.html
1. Repeat the same steps
2. Name it exactly: `admin`
3. Paste all content from your `admin.html` file
4. Save

### Update appsscript.json
1. In the left panel, click **Project Settings** (gear icon ⚙️)
2. Check the box that says **Show "appsscript.json" manifest file in editor**
3. Go back to the Editor
4. Click on `appsscript.json` in the left panel
5. Delete all its content
6. Paste all content from your `appsscript.json` file
7. Save

---

## STEP 4 — Set Up Your Database Sheet

1. Go back to your Google Sheet (Digital Mall Database)
2. In the Apps Script editor, click the **Run** button ▶️
3. First, select the function `setupSheet` from the dropdown
4. Click **Run**
5. It will ask for permissions — click **Review Permissions** → **Allow**
6. This automatically creates the Brands sheet with all the correct column headers

---

## STEP 5 — Upload Sample Brands

1. In Apps Script, go to your admin panel (we'll set up the URL in Step 6)
2. OR you can manually open your Google Sheet
3. Click on the **Brands** tab
4. Go to **File → Import**
5. Upload `sample_brands.csv`
6. Choose: **Append to current sheet**
7. Click **Import Data**

This loads 20 sample brands so you can see the mall working immediately.

---

## STEP 6 — Deploy as a Web App (Go Live!)

1. In Apps Script editor, click **Deploy** (top right)
2. Choose **New Deployment**
3. Click the gear icon ⚙️ next to "Select type" and choose **Web App**
4. Fill in:
   - Description: `Digital Mall v1`
   - Execute as: **Me**
   - Who has access: **Anyone** (so the public can see it)
5. Click **Deploy**
6. Copy the **Web App URL** that appears — this is your live mall!

It will look like:
`https://script.google.com/macros/s/XXXXXXXX/exec`

---

## STEP 7 — Access Your Admin Panel

Your admin panel URL is:
`https://script.google.com/macros/s/XXXXXXXX/exec?page=admin`

Just add `?page=admin` to your web app URL.

Login with the password you set in Code.gs (default: `digitalmall2024`)

---

## STEP 8 — Adding Affiliate Links

When you upload brands, the `affiliate_url` column is where your affiliate link goes.

### How to get affiliate links:
1. **Amazon Associates** — associates.amazon.com — sign up free, search any brand and get a tracking link
2. **Awin** — awin.com — free to join, has thousands of brands
3. **ShareASale** — shareasale.com — free, great for fashion brands
4. **CJ Affiliate** — cj.com — free, works with big global brands

For any brand where you don't have an affiliate link yet:
- Just put the brand's normal website in `affiliate_url`
- You won't earn commission yet but the link still works
- Replace with affiliate link later when you get approved

---

## STEP 9 — Add Your Own Brands

### Method 1 — Bulk Upload via Admin Panel
1. Open your admin panel URL
2. Go to **Bulk Upload** tab
3. Prepare your CSV following the same column order as sample_brands.csv
4. Paste it in and click Upload

### Method 2 — Directly in Google Sheet
1. Open your Google Sheet → Brands tab
2. Add a new row for each brand
3. Fill in all columns following the sample data as a guide

### Brand Color Tips
- Use the brand's actual hex color codes — Google "[brand name] brand color hex code"
- Example: Apple is `#1d1d1f`, Nike is `#111111`, Zara is `#000000`
- `brand_color` = main card background
- `awning_color` = the strip at the top of the card
- `text_color` = text color (use light color on dark background, dark on light)

---

## STEP 10 — Set Up Ads (When Ready)

### Google AdSense
1. Apply at adsense.google.com (you need some traffic first)
2. Once approved, copy your ad code
3. In `index.html`, find the comment `<!-- REPLACE with Google AdSense or Adsterra code -->`
4. Paste your AdSense code there
5. Re-deploy your web app

### Adsterra
1. Sign up at adsterra.com (easier to get approved than AdSense)
2. Create ad units, copy the code
3. Same process — replace the placeholder comments

---

## Updating Your App After Changes

Whenever you change code in `index.html` or `Code.gs`:
1. Click **Deploy** → **Manage Deployments**
2. Click the pencil ✏️ edit icon
3. Change version to **New Version**
4. Click **Deploy**

Your URL stays the same, content updates.

---

## Troubleshooting

| Problem | Solution |
|---|---|
| Blank page | Check that SHEET_ID is correct in Code.gs |
| "Brands sheet not found" | Run the `setupSheet` function once |
| Brands not showing | Check is_active column says TRUE |
| Can't log in to admin | Check your ADMIN_PASSWORD in Code.gs |
| Images not loading | Logo URLs from clearbit.com work for most big brands |
| Changes not appearing | Re-deploy with New Version |

---

## File Summary

| File | Where it goes | What it does |
|---|---|---|
| `Code.gs` | Apps Script editor | Backend — reads sheet, handles clicks |
| `index.html` | Apps Script → New HTML file named "index" | Main mall frontend |
| `admin.html` | Apps Script → New HTML file named "admin" | Admin panel |
| `appsscript.json` | Apps Script manifest | Permissions and settings |
| `sample_brands.csv` | Import into Google Sheet | 20 starter brands |

---

## Your Mall URLs

| Page | URL |
|---|---|
| Main Mall | `https://script.google.com/macros/s/YOUR_ID/exec` |
| Admin Panel | `https://script.google.com/macros/s/YOUR_ID/exec?page=admin` |
| Info/Disclaimer | Click the Info link in the mall footer |

---

## Need Help?

If something is not working, check:
1. Is the SHEET_ID correct in Code.gs?
2. Did you run `setupSheet` once?
3. Did you deploy as **Anyone** access?
4. Did you re-deploy after making changes?

Good luck! Your Digital Mall is going to be amazing. 🏬✨
