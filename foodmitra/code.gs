/**
 * FoodMitra — Google Apps Script Backend v2.0
 * Mitraverse Innovations
 *
 * SETUP:
 * 1. Replace SHEET_ID, ADMIN_EMAIL, CALLMEBOT_API_KEY below
 * 2. Create Google Sheet "FoodMitra DB" with 5 tabs:
 *    Providers | Unlocks | Reviews | Renewals | Settings
 * 3. Run setupSheetHeaders() ONCE
 * 4. Deploy as Web App (Execute as: Me | Access: Anyone)
 * 5. Paste Web App URL into CONFIG.API_URL in index.html
 *
 * CALLMEBOT WHATSAPP (Free):
 * Send "I allow callmebot to send me messages" to +34 644 59 76 28
 * on WhatsApp. You will receive your API key in reply.
 *
 * TRIGGERS TO SET UP:
 * checkExpiringListings → Time-driven → Daily → Midnight
 * checkRatingTiers      → Time-driven → Daily → 6am
 * monthlyRevenueReport  → Time-driven → Monthly → 1st
 */

// ── CONFIGURATION ────────────────────────────────────────────────
const SHEET_ID          = 'YOUR_GOOGLE_SHEET_ID_HERE';
const ADMIN_EMAIL       = 'your@email.com';
const ADMIN_WHATSAPP    = '91XXXXXXXXXX';
const CALLMEBOT_API_KEY = 'YOUR_CALLMEBOT_API_KEY';
const UPI_ID            = 'pratiklokhande31@okicici';
const APP_NAME          = 'FoodMitra';
const APP_URL           = 'https://www.mitraverse.live';

// ── FEES ─────────────────────────────────────────────────────────
const FEE_MONTHLY    = 199;
const FEE_HALFYEARLY = 699;
const FEE_YEARLY     = 999;
const FEE_ELITE      = 99;
const FEE_PENALTY    = 299;
const FEE_UNLOCK     = 29;

// ── RATING & TIMING ───────────────────────────────────────────────
const RATING_ELITE_MIN   = 4.0;
const GRACE_PERIOD_DAYS  = 7;
const RENEWAL_ALERT_DAYS = 5;

// ── SHEET TAB NAMES ───────────────────────────────────────────────
const TAB_PROVIDERS = 'Providers';
const TAB_UNLOCKS   = 'Unlocks';
const TAB_REVIEWS   = 'Reviews';
const TAB_RENEWALS  = 'Renewals';
const TAB_SETTINGS  = 'Settings';

// ── STATUS & TIER ─────────────────────────────────────────────────
const STATUS_PENDING  = 'Pending';
const STATUS_ACTIVE   = 'Active';
const STATUS_REJECTED = 'Rejected';
const STATUS_EXPIRED  = 'Expired';
const TIER_ELITE      = 'elite';
const TIER_STANDARD   = 'standard';
const TIER_PENALTY    = 'penalty';

// ═══════════════════════════════════════════════════════════════
// RESPONSE HELPER
// ═══════════════════════════════════════════════════════════════
function makeResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ═══════════════════════════════════════════════════════════════
// GET ROUTER
// ═══════════════════════════════════════════════════════════════
function doGet(e) {
  try {
    var action = (e.parameter.action || '').trim();
    switch (action) {
      case 'getProviders': return handleGetProviders(e);
      case 'getStats':     return handleGetStats(e);
      case 'getDashboard': return handleGetDashboard(e);
      case 'getReviews':   return handleGetReviews(e);
      default: return makeResponse({ status: 'error', message: 'Unknown action: ' + action });
    }
  } catch (err) {
    Logger.log('doGet error: ' + err.message);
    return makeResponse({ status: 'error', message: err.message });
  }
}

// ═══════════════════════════════════════════════════════════════
// POST ROUTER
// ═══════════════════════════════════════════════════════════════
function doPost(e) {
  try {
    var body = {};
    if (e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
    var action = (body.action || e.parameter.action || '').trim();
    switch (action) {
      case 'addProvider':   return handleAddProvider(body);
      case 'verifyUnlock':  return handleVerifyUnlock(body);
      case 'submitReview':  return handleSubmitReview(body);
      case 'renewProvider': return handleRenewProvider(body);
      default: return makeResponse({ status: 'error', message: 'Unknown action: ' + action });
    }
  } catch (err) {
    Logger.log('doPost error: ' + err.message);
    return makeResponse({ status: 'error', message: err.message });
  }
}

// ═══════════════════════════════════════════════════════════════
// GET PROVIDERS — Phone NEVER included in response
// ═══════════════════════════════════════════════════════════════
function handleGetProviders(e) {
  var sheet   = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_PROVIDERS);
  var data    = sheet.getDataRange().getValues();
  var colMap  = buildColMap(data[0]);
  var cityF   = (e.parameter.city    || '').toLowerCase();
  var cuisineF= (e.parameter.cuisine || '').toLowerCase();
  var providers = [];

  for (var r = 1; r < data.length; r++) {
    var row = data[r];
    if (String(row[colMap['Status']] || '') !== STATUS_ACTIVE) continue;
    var city    = String(row[colMap['City']]    || '');
    var cuisine = String(row[colMap['Cuisine']] || '');
    if (cityF    && city.toLowerCase()    !== cityF)    continue;
    if (cuisineF && cuisine.toLowerCase() !== cuisineF) continue;

    providers.push({
      id:          String(row[colMap['ID']]          || ''),
      name:        String(row[colMap['Name']]        || ''),
      owner:       maskOwnerName(String(row[colMap['Owner']] || '')),
      city:        city,
      area:        String(row[colMap['Area']]        || ''),
      cuisine:     cuisine,
      mealType:    String(row[colMap['MealType']]    || ''),
      price:       Number(row[colMap['Price']])       || 0,
      meals:       String(row[colMap['Meals']]        || ''),
      description: String(row[colMap['Description']] || ''),
      photoUrl:    String(row[colMap['PhotoUrl']]     || ''),
      plan:        String(row[colMap['Plan']]         || 'monthly'),
      listed:      String(row[colMap['Listed']]       || ''),
      expiryDate:  String(row[colMap['ExpiryDate']]   || ''),
      isNew:       isNewProvider(row[colMap['Listed']]),
      rating:      parseFloat(row[colMap['Rating']])      || 5.0,
      reviewCount: parseInt(row[colMap['ReviewCount']])   || 0,
      tier:        String(row[colMap['Tier']]             || TIER_STANDARD),
    });
  }
  return makeResponse({ status: 'success', providers: providers, count: providers.length });
}

// ═══════════════════════════════════════════════════════════════
// GET STATS
// ═══════════════════════════════════════════════════════════════
function handleGetStats(e) {
  var sheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_PROVIDERS);
  var data   = sheet.getDataRange().getValues();
  var colMap = buildColMap(data[0]);
  var active = 0, newThisWeek = 0, eliteCount = 0, cities = {};

  for (var r = 1; r < data.length; r++) {
    var row = data[r];
    if (String(row[colMap['Status']] || '') !== STATUS_ACTIVE) continue;
    active++;
    cities[String(row[colMap['City']] || '')] = true;
    if (isNewProvider(row[colMap['Listed']])) newThisWeek++;
    if (String(row[colMap['Tier']] || '') === TIER_ELITE) eliteCount++;
  }
  return makeResponse({
    status: 'success',
    stats: { active: active, cities: Object.keys(cities).length, newThisWeek: newThisWeek, eliteCount: eliteCount }
  });
}

// ═══════════════════════════════════════════════════════════════
// ADD PROVIDER — Save to sheet, then UPI redirect handles payment
// ═══════════════════════════════════════════════════════════════
function handleAddProvider(body) {
  var s = function(v) { return String(v || '').trim().replace(/[<>"'`]/g, ''); };

  var required = ['name','owner','phone','city','area','cuisine','mealType','price','plan','photoUrl'];
  for (var i = 0; i < required.length; i++) {
    if (!body[required[i]] || String(body[required[i]]).trim() === '') {
      return makeResponse({ status: 'error', message: 'Missing: ' + required[i] });
    }
  }

  var name        = s(body.name).slice(0,100);
  var owner       = s(body.owner).slice(0,100);
  var phone       = s(body.phone).replace(/\D/g,'').slice(0,15);
  var whatsapp    = (s(body.whatsapp).replace(/\D/g,'') || phone).slice(0,15);
  var city        = s(body.city).slice(0,50);
  var area        = s(body.area).slice(0,100);
  var cuisine     = s(body.cuisine).slice(0,50);
  var mealType    = s(body.mealType).slice(0,30);
  var price       = Math.min(Math.max(parseInt(body.price)||0, 0), 99999);
  var meals       = s(body.meals).slice(0,30);
  var description = s(body.description).slice(0,500);
  var photoUrl    = s(body.photoUrl).slice(0,500);
  var planRaw     = s(body.plan);
  var plan        = ['monthly','halfyearly','yearly'].indexOf(planRaw) >= 0 ? planRaw : 'monthly';

  if (phone.length < 10) return makeResponse({ status: 'error', message: 'Invalid phone number.' });
  if (!photoUrl || photoUrl.indexOf('http') !== 0) return makeResponse({ status: 'error', message: 'Valid food photo URL required.' });

  var sheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_PROVIDERS);
  var data   = sheet.getDataRange().getValues();
  var colMap = buildColMap(data[0]);

  for (var r = 1; r < data.length; r++) {
    var ep = String(data[r][colMap['Phone']]||'').replace(/\D/g,'');
    if (ep === phone && String(data[r][colMap['Status']]||'') !== STATUS_REJECTED) {
      return makeResponse({ status: 'error', message: 'This phone is already registered.' });
    }
  }

  var feeMap   = { monthly: FEE_MONTHLY, halfyearly: FEE_HALFYEARLY, yearly: FEE_YEARLY };
  var fee      = feeMap[plan];
  var now      = new Date();
  var expiry   = calculateExpiry(plan, now);
  var id       = 'P' + Date.now().toString(36).toUpperCase();

  // 24 columns — must match setupSheetHeaders order exactly
  sheet.appendRow([
    id, name, owner, phone, whatsapp, city, area, cuisine,
    mealType, price, meals, description, photoUrl, plan, fee,
    STATUS_PENDING, now.toISOString(), expiry.toISOString(),
    true, 5.0, 0, TIER_STANDARD, '', 1
  ]);

  try {
    MailApp.sendEmail({
      to: ADMIN_EMAIL,
      subject: '[FoodMitra] New Provider: ' + name + ' — Rs.' + fee,
      body: buildAdminEmail(id, name, owner, phone, city, area, cuisine, mealType, price, plan, fee, photoUrl),
    });
  } catch(e) { Logger.log('Email err: ' + e.message); }

  sendWhatsApp(ADMIN_WHATSAPP,
    '[FoodMitra] New Provider\n*' + name + '*\n' + owner + ' | ' + city + ', ' + area +
    '\nPlan: ' + plan + ' Rs.' + fee + '\nID: ' + id + '\nVerify & activate.'
  );

  sendWhatsApp(whatsapp,
    'Welcome to FoodMitra!\n\nHi ' + owner.split(' ')[0] + '! *' + name + '* received.\n\n' +
    'Plan: ' + plan + ' | Fee: Rs.' + fee + '\nPay to: ' + UPI_ID +
    '\n\nGoes live in 24hrs after payment.\nYour ID: ' + id + '\n\n- FoodMitra'
  );

  return makeResponse({ status: 'success', id: id, fee: fee, upiId: UPI_ID, expiryDate: expiry.toISOString() });
}

// ═══════════════════════════════════════════════════════════════
// VERIFY UNLOCK — Returns phone only after TxnID check
// ═══════════════════════════════════════════════════════════════
function handleVerifyUnlock(body) {
  var providerId = String(body.providerId || '').trim();
  var txnId      = String(body.txnId      || '').trim();
  var email      = String(body.email      || '').trim().toLowerCase();

  if (!providerId) return makeResponse({ status: 'error', message: 'Provider ID required.' });
  if (txnId.length < 6) return makeResponse({ status: 'error', message: 'Transaction ID too short.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return makeResponse({ status: 'error', message: 'Valid email required.' });

  var uSheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_UNLOCKS);
  var uData   = uSheet.getDataRange().getValues();
  var uColMap = buildColMap(uData[0]);

  for (var u = 1; u < uData.length; u++) {
    if (String(uData[u][uColMap['TxnID']]||'').trim() === txnId) {
      return makeResponse({ status: 'error', message: 'This Transaction ID has already been used.' });
    }
  }

  var pSheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_PROVIDERS);
  var pData   = pSheet.getDataRange().getValues();
  var pColMap = buildColMap(pData[0]);
  var phone = null, wa = null, pName = null;

  for (var p = 1; p < pData.length; p++) {
    var row = pData[p];
    if (String(row[pColMap['ID']]||'').trim() === providerId && String(row[pColMap['Status']]||'') === STATUS_ACTIVE) {
      phone = String(row[pColMap['Phone']]    || '').trim();
      wa    = String(row[pColMap['WhatsApp']] || phone).trim();
      pName = String(row[pColMap['Name']]     || '').trim();
      break;
    }
  }

  if (!phone) return makeResponse({ status: 'error', message: 'Provider not found or not active.' });

  uSheet.appendRow([new Date().toISOString(), providerId, email, txnId, 'Unlocked']);

  try {
    MailApp.sendEmail({
      to: email,
      subject: '[FoodMitra] You unlocked ' + pName,
      body: buildUnlockEmail(pName, phone, wa, txnId, providerId),
    });
  } catch(e) {}

  return makeResponse({ status: 'success', phone: phone, whatsapp: wa });
}

// ═══════════════════════════════════════════════════════════════
// SUBMIT REVIEW — Recalculates rating + notifies provider
// ═══════════════════════════════════════════════════════════════
function handleSubmitReview(body) {
  var providerId = String(body.providerId || '').trim();
  var email      = String(body.email      || '').trim().toLowerCase();
  var rating     = parseFloat(body.rating) || 0;
  var comment    = String(body.comment    || '').trim().slice(0,300);

  if (!providerId) return makeResponse({ status: 'error', message: 'Provider ID required.' });
  if (rating < 1 || rating > 5) return makeResponse({ status: 'error', message: 'Rating must be 1–5.' });

  var uSheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_UNLOCKS);
  var uData   = uSheet.getDataRange().getValues();
  var uColMap = buildColMap(uData[0]);
  var hasUnlocked = false;

  for (var u = 1; u < uData.length; u++) {
    if (String(uData[u][uColMap['ProviderID']]    ||'').trim() === providerId &&
        String(uData[u][uColMap['CustomerEmail']] ||'').trim() === email) {
      hasUnlocked = true; break;
    }
  }
  if (!hasUnlocked) return makeResponse({ status: 'error', message: 'You can only review a provider you have unlocked.' });

  var pSheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_PROVIDERS);
  var pData   = pSheet.getDataRange().getValues();
  var pColMap = buildColMap(pData[0]);
  var pRow = -1, pName = '', pWA = '', ownerName = '';

  for (var p = 1; p < pData.length; p++) {
    if (String(pData[p][pColMap['ID']]||'').trim() === providerId) {
      pRow = p + 1;
      pName = String(pData[p][pColMap['Name']]    ||'');
      ownerName = String(pData[p][pColMap['Owner']]   ||'');
      pWA   = String(pData[p][pColMap['WhatsApp']] || pData[p][pColMap['Phone']] ||'');
      break;
    }
  }
  if (pRow < 0) return makeResponse({ status: 'error', message: 'Provider not found.' });

  var rSheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_REVIEWS);
  rSheet.appendRow([new Date().toISOString(), providerId, pName, email, rating, comment, 'Active']);

  var rData   = rSheet.getDataRange().getValues();
  var rColMap = buildColMap(rData[0]);
  var total = 0, count = 0;

  for (var rv = 1; rv < rData.length; rv++) {
    if (String(rData[rv][rColMap['ProviderID']]||'').trim() === providerId &&
        String(rData[rv][rColMap['Status']]    ||'').trim() === 'Active') {
      total += parseFloat(rData[rv][rColMap['Rating']])||0;
      count++;
    }
  }

  var newAvg    = count > 0 ? Math.round((total/count)*10)/10 : rating;
  var monthNo   = parseInt(pData[pRow-1][pColMap['MonthNumber']])||1;
  var newTier   = calculateTier(newAvg, monthNo);

  pSheet.getRange(pRow, pColMap['Rating']      +1).setValue(newAvg);
  pSheet.getRange(pRow, pColMap['ReviewCount'] +1).setValue(count);
  pSheet.getRange(pRow, pColMap['Tier']        +1).setValue(newTier);

  if (newTier === TIER_PENALTY) {
    if (!String(pData[pRow-1][pColMap['GraceStart']]||'')) {
      pSheet.getRange(pRow, pColMap['GraceStart']+1).setValue(new Date().toISOString());
    }
  } else {
    pSheet.getRange(pRow, pColMap['GraceStart']+1).setValue('');
  }

  var firstName = ownerName.split(' ')[0];
  var emoji     = rating >= 4 ? '🌟' : rating === 3 ? '😐' : '⚠️';
  var tierMsg   = '';
  if (newTier === TIER_ELITE && monthNo > 1)
    tierMsg = '\n\nGreat job! You qualify for Rs.' + FEE_ELITE + '/month next renewal!';
  else if (newTier === TIER_PENALTY && monthNo > 1)
    tierMsg = '\n\nAlert: Rating below 4 stars. ' + GRACE_PERIOD_DAYS + '-day grace period before Rs.' + FEE_PENALTY + '/month applies. Focus on quality!';

  sendWhatsApp(pWA,
    emoji + ' FoodMitra — New Rating!\n\nHi ' + firstName + '!\nRating: ' + rating + '/5 stars\n' +
    'Comment: "' + (comment||'None') + '"\nAverage: ' + newAvg + ' (' + count + ' reviews)' + tierMsg + '\n\n- FoodMitra'
  );

  return makeResponse({ status: 'success', newRating: newAvg, reviewCount: count, tier: newTier, nextMonthFee: getNextMonthFee(newTier, monthNo) });
}

// ═══════════════════════════════════════════════════════════════
// RENEW PROVIDER
// ═══════════════════════════════════════════════════════════════
function handleRenewProvider(body) {
  var providerId = String(body.providerId||'').trim();
  var plan       = String(body.plan      ||'monthly').trim();
  var txnId      = String(body.txnId     ||'').trim();

  if (!providerId) return makeResponse({ status: 'error', message: 'Provider ID required.' });
  if (['monthly','halfyearly','yearly'].indexOf(plan) < 0) return makeResponse({ status: 'error', message: 'Invalid plan.' });
  if (txnId.length < 6) return makeResponse({ status: 'error', message: 'Valid Transaction ID required.' });

  var pSheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_PROVIDERS);
  var pData   = pSheet.getDataRange().getValues();
  var pColMap = buildColMap(pData[0]);
  var pRow = -1, pName = '', phone = '', ownerName = '';

  for (var r = 1; r < pData.length; r++) {
    if (String(pData[r][pColMap['ID']]||'').trim() === providerId) {
      pRow = r+1; pName = String(pData[r][pColMap['Name']]||'');
      ownerName = String(pData[r][pColMap['Owner']]||'');
      phone = String(pData[r][pColMap['WhatsApp']]||pData[r][pColMap['Phone']]||'');
      break;
    }
  }
  if (pRow < 0) return makeResponse({ status: 'error', message: 'Provider not found.' });

  var tier    = String(pData[pRow-1][pColMap['Tier']]       ||TIER_STANDARD);
  var monthNo = parseInt(pData[pRow-1][pColMap['MonthNumber']])||1;
  var fee     = plan === 'halfyearly' ? FEE_HALFYEARLY : plan === 'yearly' ? FEE_YEARLY : getNextMonthFee(tier, monthNo);
  var now     = new Date();
  var expiry  = calculateExpiry(plan, now);

  pSheet.getRange(pRow, pColMap['Plan']        +1).setValue(plan);
  pSheet.getRange(pRow, pColMap['Fee']         +1).setValue(fee);
  pSheet.getRange(pRow, pColMap['ExpiryDate']  +1).setValue(expiry.toISOString());
  pSheet.getRange(pRow, pColMap['Status']      +1).setValue(STATUS_ACTIVE);
  pSheet.getRange(pRow, pColMap['MonthNumber'] +1).setValue(monthNo+1);
  pSheet.getRange(pRow, pColMap['GraceStart']  +1).setValue('');

  var rnSheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_RENEWALS);
  rnSheet.appendRow([now.toISOString(), providerId, pName, phone, plan, fee, txnId, 'Renewed']);

  sendWhatsApp(phone,
    'FoodMitra Renewal Confirmed!\n\nHi ' + ownerName.split(' ')[0] + '!\n*' + pName + '* renewed.\n' +
    'Plan: ' + plan + ' | Fee: Rs.' + fee + '\nValid until: ' + expiry.toDateString() + '\n\n- FoodMitra'
  );

  return makeResponse({ status: 'success', expiryDate: expiry.toISOString(), fee: fee, plan: plan });
}

// ═══════════════════════════════════════════════════════════════
// GET DASHBOARD
// ═══════════════════════════════════════════════════════════════
function handleGetDashboard(e) {
  var providerId = String(e.parameter.id||'').trim();
  if (!providerId) return makeResponse({ status: 'error', message: 'Provider ID required.' });

  var pSheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_PROVIDERS);
  var pData   = pSheet.getDataRange().getValues();
  var pColMap = buildColMap(pData[0]);
  var provider = null;

  for (var r = 1; r < pData.length; r++) {
    if (String(pData[r][pColMap['ID']]||'').trim() === providerId) { provider = pData[r]; break; }
  }
  if (!provider) return makeResponse({ status: 'error', message: 'Provider not found.' });

  var uSheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_UNLOCKS);
  var uData   = uSheet.getDataRange().getValues();
  var uColMap = buildColMap(uData[0]);
  var totalUnlocks = 0, thisMonthUnlocks = 0;
  var fom = new Date(); fom.setDate(1); fom.setHours(0,0,0,0);

  for (var u = 1; u < uData.length; u++) {
    if (String(uData[u][uColMap['ProviderID']]||'').trim() === providerId && String(uData[u][uColMap['Status']]||'') === 'Unlocked') {
      totalUnlocks++;
      if (new Date(String(uData[u][uColMap['Timestamp']]||'')) >= fom) thisMonthUnlocks++;
    }
  }

  var rSheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_REVIEWS);
  var rData   = rSheet.getDataRange().getValues();
  var rColMap = buildColMap(rData[0]);
  var reviews = [];

  for (var rv = 1; rv < rData.length; rv++) {
    if (String(rData[rv][rColMap['ProviderID']]||'').trim() === providerId && String(rData[rv][rColMap['Status']]||'') === 'Active') {
      reviews.push({ date: String(rData[rv][rColMap['Timestamp']]||'').slice(0,10), rating: parseFloat(rData[rv][rColMap['Rating']])||0, comment: String(rData[rv][rColMap['Comment']]||'') });
    }
  }

  var rating  = parseFloat(provider[pColMap['Rating']])||5.0;
  var tier    = String(provider[pColMap['Tier']]       ||TIER_STANDARD);
  var plan    = String(provider[pColMap['Plan']]       ||'monthly');
  var expiry  = new Date(String(provider[pColMap['ExpiryDate']]||''));
  var daysLeft= Math.ceil((expiry - new Date())/(1000*60*60*24));
  var monthNo = parseInt(provider[pColMap['MonthNumber']])||1;
  var nextFee = plan === 'yearly' ? FEE_YEARLY : getNextMonthFee(tier, monthNo);

  return makeResponse({ status: 'success', dashboard: {
    id: providerId, name: String(provider[pColMap['Name']]||''),
    city: String(provider[pColMap['City']]||''), area: String(provider[pColMap['Area']]||''),
    listingStatus: String(provider[pColMap['Status']]||''),
    plan: plan, expiryDate: expiry.toDateString(), daysUntilExpiry: daysLeft,
    rating: rating, reviewCount: reviews.length, tier: tier,
    totalUnlocks: totalUnlocks, thisMonthUnlocks: thisMonthUnlocks,
    nextMonthFee: nextFee, monthNumber: monthNo,
    recentReviews: reviews.slice(-5).reverse(),
    renewalOptions: {
      monthly:    { fee: getNextMonthFee(tier,monthNo), label: 'Monthly' },
      halfyearly: { fee: FEE_HALFYEARLY, label: 'Half-Yearly — Save Rs.' + ((getNextMonthFee(tier,monthNo)*6)-FEE_HALFYEARLY) },
      yearly:     { fee: FEE_YEARLY, label: 'Yearly — Best Value, Save Rs.' + ((getNextMonthFee(tier,monthNo)*12)-FEE_YEARLY) },
    }
  }});
}

// ═══════════════════════════════════════════════════════════════
// GET REVIEWS
// ═══════════════════════════════════════════════════════════════
function handleGetReviews(e) {
  var providerId = String(e.parameter.id||'').trim();
  if (!providerId) return makeResponse({ status: 'error', message: 'Provider ID required.' });

  var rSheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_REVIEWS);
  var rData   = rSheet.getDataRange().getValues();
  var rColMap = buildColMap(rData[0]);
  var reviews = [];

  for (var r = 1; r < rData.length; r++) {
    if (String(rData[r][rColMap['ProviderID']]||'').trim() === providerId && String(rData[r][rColMap['Status']]||'') === 'Active') {
      reviews.push({ date: String(rData[r][rColMap['Timestamp']]||'').slice(0,10), rating: parseFloat(rData[r][rColMap['Rating']])||0, comment: String(rData[r][rColMap['Comment']]||'') });
    }
  }
  return makeResponse({ status: 'success', reviews: reviews.reverse(), count: reviews.length });
}

// ═══════════════════════════════════════════════════════════════
// WHATSAPP via CallMeBot
// ═══════════════════════════════════════════════════════════════
function sendWhatsApp(phone, message) {
  try {
    var clean = phone.replace(/\D/g,'');
    if (clean.length < 10) return false;
    var url = 'https://api.callmebot.com/whatsapp.php?phone=' + clean +
              '&text=' + encodeURIComponent(message) + '&apikey=' + CALLMEBOT_API_KEY;
    var res  = UrlFetchApp.fetch(url, { method: 'GET', muteHttpExceptions: true });
    Logger.log('WhatsApp ' + res.getResponseCode() + ' → ' + clean);
    return res.getResponseCode() === 200;
  } catch(err) {
    Logger.log('WhatsApp error: ' + err.message);
    return false;
  }
}

// ═══════════════════════════════════════════════════════════════
// DAILY TRIGGER — Expiry + Renewal Alerts + IsNew update
// ═══════════════════════════════════════════════════════════════
function checkExpiringListings() {
  var sheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_PROVIDERS);
  var data   = sheet.getDataRange().getValues();
  var colMap = buildColMap(data[0]);
  var now    = new Date();
  var alertAt= new Date(now.getTime() + RENEWAL_ALERT_DAYS*24*60*60*1000);

  for (var r = 1; r < data.length; r++) {
    var row    = data[r];
    if (String(row[colMap['Status']]||'') !== STATUS_ACTIVE) continue;
    var expiry   = new Date(String(row[colMap['ExpiryDate']]||''));
    var id       = String(row[colMap['ID']]   ||'');
    var name     = String(row[colMap['Name']] ||'');
    var owner    = String(row[colMap['Owner']]||'');
    var phone    = String(row[colMap['WhatsApp']]||row[colMap['Phone']]||'');
    var rating   = parseFloat(row[colMap['Rating']])||5.0;
    var tier     = String(row[colMap['Tier']]||TIER_STANDARD);
    var monthNo  = parseInt(row[colMap['MonthNumber']])||1;

    if (expiry < now) {
      sheet.getRange(r+1, colMap['Status']+1).setValue(STATUS_EXPIRED);
      sendWhatsApp(phone, 'FoodMitra — Listing Expired\n\nHi ' + owner.split(' ')[0] + ', *' + name + '* has expired.\n\nRenew: Pay to ' + UPI_ID + '\nID: ' + id + '\n\nMonthly Rs.' + FEE_MONTHLY + ' | Yearly Rs.' + FEE_YEARLY);
      continue;
    }

    if (expiry <= alertAt && expiry > now) {
      var daysLeft = Math.ceil((expiry-now)/(1000*60*60*24));
      var nextFee  = getNextMonthFee(tier, monthNo);
      sendWhatsApp(phone,
        'FoodMitra — Renewal in ' + daysLeft + ' days!\n\nHi ' + owner.split(' ')[0] + '! *' + name + '* expires in ' + daysLeft + ' day(s).\n\nYour rating: ' + rating + ' stars\nMonthly: Rs.' + nextFee + '\nHalf-Yearly: Rs.' + FEE_HALFYEARLY + '\nYearly: Rs.' + FEE_YEARLY + ' (Best!)\n\nPay to: ' + UPI_ID + '\nYour ID: ' + id
      );
    }

    var listed  = new Date(String(row[colMap['Listed']]||''));
    var ageDays = (now-listed)/(1000*60*60*24);
    if (ageDays > 7 && row[colMap['IsNew']] === true) {
      sheet.getRange(r+1, colMap['IsNew']+1).setValue(false);
    }
  }
  Logger.log('checkExpiringListings done — ' + new Date().toISOString());
}

// ═══════════════════════════════════════════════════════════════
// DAILY TRIGGER — Tier updates + Grace period enforcement
// ═══════════════════════════════════════════════════════════════
function checkRatingTiers() {
  var sheet  = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_PROVIDERS);
  var data   = sheet.getDataRange().getValues();
  var colMap = buildColMap(data[0]);
  var now    = new Date();

  for (var r = 1; r < data.length; r++) {
    var row    = data[r];
    if (String(row[colMap['Status']]||'') !== STATUS_ACTIVE) continue;
    var rating    = parseFloat(row[colMap['Rating']])||5.0;
    var monthNo   = parseInt(row[colMap['MonthNumber']])||1;
    var grace     = String(row[colMap['GraceStart']]||'');
    var id        = String(row[colMap['ID']]   ||'');
    var owner     = String(row[colMap['Owner']]||'');
    var phone     = String(row[colMap['WhatsApp']]||row[colMap['Phone']]||'');
    var curTier   = String(row[colMap['Tier']]||TIER_STANDARD);
    var newTier   = calculateTier(rating, monthNo);

    if (newTier === TIER_PENALTY && grace) {
      var graceDays = (now - new Date(grace))/(1000*60*60*24);
      if (graceDays >= GRACE_PERIOD_DAYS) {
        sheet.getRange(r+1, colMap['Tier']+1).setValue(TIER_PENALTY);
        sendWhatsApp(phone,
          'FoodMitra Quality Notice\n\nHi ' + owner.split(' ')[0] + ', grace period ended.\n\nRating: ' + rating + ' stars\nNext fee: Rs.' + FEE_PENALTY + '/month\n\nImprove to 4 stars → Rs.' + FEE_ELITE + '/month\nOr go yearly: Rs.' + FEE_YEARLY + '\n\nPay to: ' + UPI_ID
        );
      }
    }

    if (newTier !== curTier) {
      sheet.getRange(r+1, colMap['Tier']+1).setValue(newTier);
      if (newTier === TIER_ELITE && curTier !== TIER_ELITE) {
        sendWhatsApp(phone,
          'Congratulations! You reached Elite tier on FoodMitra!\n\nRating: ' + rating + ' stars\nNew fee: Rs.' + FEE_ELITE + '/month\nElite badge now on your listing!\n\n- FoodMitra'
        );
      }
    }
  }
  Logger.log('checkRatingTiers done — ' + new Date().toISOString());
}

// ═══════════════════════════════════════════════════════════════
// MONTHLY TRIGGER — Revenue report
// ═══════════════════════════════════════════════════════════════
function monthlyRevenueReport() {
  var ss     = SpreadsheetApp.openById(SHEET_ID);
  var uData  = ss.getSheetByName(TAB_UNLOCKS).getDataRange().getValues();
  var rnData = ss.getSheetByName(TAB_RENEWALS).getDataRange().getValues();
  var pData  = ss.getSheetByName(TAB_PROVIDERS).getDataRange().getValues();
  var uCM    = buildColMap(uData[0]);
  var rnCM   = buildColMap(rnData[0]);
  var pCM    = buildColMap(pData[0]);
  var now    = new Date();
  var lm     = new Date(now.getFullYear(), now.getMonth()-1, 1);
  var lme    = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
  var mName  = lm.toLocaleString('default',{month:'long',year:'numeric'});

  var uRev=0,uCnt=0,rnRev=0,rnCnt=0,newP=0,activeP=0,elite=0,penalty=0;

  for (var u=1;u<uData.length;u++) {
    var ts=new Date(String(uData[u][uCM['Timestamp']]||''));
    if (ts>=lm&&ts<=lme&&String(uData[u][uCM['Status']]||'')==='Unlocked'){uRev+=FEE_UNLOCK;uCnt++;}
  }
  for (var rn=1;rn<rnData.length;rn++) {
    var ts2=new Date(String(rnData[rn][rnCM['Timestamp']]||''));
    if (ts2>=lm&&ts2<=lme&&String(rnData[rn][rnCM['Status']]||'')==='Renewed'){rnRev+=parseFloat(rnData[rn][rnCM['Fee']])||0;rnCnt++;}
  }
  for (var p=1;p<pData.length;p++) {
    var ts3=new Date(String(pData[p][pCM['Listed']]||''));
    if (ts3>=lm&&ts3<=lme) newP++;
    if (String(pData[p][pCM['Status']]||'')===STATUS_ACTIVE){
      activeP++;
      var t=String(pData[p][pCM['Tier']]||'');
      if(t===TIER_ELITE)penalty++;
      if(t===TIER_PENALTY)penalty++;
    }
  }

  var total=uRev+rnRev;
  MailApp.sendEmail({ to:ADMIN_EMAIL, subject:'[FoodMitra] Revenue — '+mName+' — Rs.'+total,
    body:'FoodMitra Monthly Revenue\nMonth: '+mName+'\n\nUnlocks: Rs.'+uRev+' ('+uCnt+')\nRenewals: Rs.'+rnRev+' ('+rnCnt+')\n\nTOTAL: Rs.'+total+'\n\nActive: '+activeP+' | New: '+newP+' | Elite: '+elite+' | Penalty: '+penalty+'\n\nSheet: https://docs.google.com/spreadsheets/d/'+SHEET_ID });

  sendWhatsApp(ADMIN_WHATSAPP,'FoodMitra Revenue — '+mName+'\n\nUnlocks: Rs.'+uRev+' ('+uCnt+')\nRenewals: Rs.'+rnRev+' ('+rnCnt+')\n\nTotal: Rs.'+total+'\nActive: '+activeP+' providers');
}

// ═══════════════════════════════════════════════════════════════
// ADMIN FUNCTIONS — Run from Apps Script editor
// ═══════════════════════════════════════════════════════════════

function activateProvider(providerId) {
  var sheet=SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_PROVIDERS);
  var data=sheet.getDataRange().getValues();
  var cm=buildColMap(data[0]);
  for (var r=1;r<data.length;r++) {
    if (String(data[r][cm['ID']]||'').trim()===providerId) {
      sheet.getRange(r+1,cm['Status']+1).setValue(STATUS_ACTIVE);
      var phone=String(data[r][cm['WhatsApp']]||data[r][cm['Phone']]||'');
      var owner=String(data[r][cm['Owner']]||'');
      var name=String(data[r][cm['Name']]||'');
      var expiry=String(data[r][cm['ExpiryDate']]||'');
      sendWhatsApp(phone,'FoodMitra — You are Live!\n\nHi '+owner.split(' ')[0]+'! *'+name+'* is now live.\n\nValid until: '+new Date(expiry).toDateString()+'\nID: '+providerId+'\n\nKeep 4 stars to earn Rs.'+FEE_ELITE+'/month!\n\n- FoodMitra\n'+APP_URL);
      Logger.log('Activated: '+providerId);
      return;
    }
  }
  Logger.log('Not found: '+providerId);
}

function rejectProvider(providerId) {
  var sheet=SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB_PROVIDERS);
  var data=sheet.getDataRange().getValues();
  var cm=buildColMap(data[0]);
  for (var r=1;r<data.length;r++) {
    if (String(data[r][cm['ID']]||'').trim()===providerId) {
      sheet.getRange(r+1,cm['Status']+1).setValue(STATUS_REJECTED);
      Logger.log('Rejected: '+providerId); return;
    }
  }
  Logger.log('Not found: '+providerId);
}

// Run ONCE after creating all 5 tabs in the Google Sheet
function setupSheetHeaders() {
  var ss=SpreadsheetApp.openById(SHEET_ID);

  var p=ss.getSheetByName(TAB_PROVIDERS);
  if (p&&p.getLastRow()===0) {
    p.appendRow(['ID','Name','Owner','Phone','WhatsApp','City','Area','Cuisine','MealType','Price','Meals','Description','PhotoUrl','Plan','Fee','Status','Listed','ExpiryDate','IsNew','Rating','ReviewCount','Tier','GraceStart','MonthNumber']);
    p.getRange(1,1,1,24).setFontWeight('bold').setBackground('#E8441A').setFontColor('#FFFFFF');
    p.setFrozenRows(1);
  }

  var u=ss.getSheetByName(TAB_UNLOCKS);
  if (u&&u.getLastRow()===0) {
    u.appendRow(['Timestamp','ProviderID','CustomerEmail','TxnID','Status']);
    u.getRange(1,1,1,5).setFontWeight('bold').setBackground('#1A0F0A').setFontColor('#FFFFFF');
    u.setFrozenRows(1);
  }

  var rv=ss.getSheetByName(TAB_REVIEWS);
  if (rv&&rv.getLastRow()===0) {
    rv.appendRow(['Timestamp','ProviderID','ProviderName','CustomerEmail','Rating','Comment','Status']);
    rv.getRange(1,1,1,7).setFontWeight('bold').setBackground('#2D7A3A').setFontColor('#FFFFFF');
    rv.setFrozenRows(1);
  }

  var rn=ss.getSheetByName(TAB_RENEWALS);
  if (rn&&rn.getLastRow()===0) {
    rn.appendRow(['Timestamp','ProviderID','ProviderName','Phone','Plan','Fee','TxnID','Status']);
    rn.getRange(1,1,1,8).setFontWeight('bold').setBackground('#F5C518').setFontColor('#1A0F0A');
    rn.setFrozenRows(1);
  }

  var st=ss.getSheetByName(TAB_SETTINGS);
  if (st&&st.getLastRow()===0) {
    st.appendRow(['Key','Value']);
    st.appendRow(['upi_id',UPI_ID]);
    st.appendRow(['fee_monthly',FEE_MONTHLY]);
    st.appendRow(['fee_halfyearly',FEE_HALFYEARLY]);
    st.appendRow(['fee_yearly',FEE_YEARLY]);
    st.appendRow(['fee_elite',FEE_ELITE]);
    st.appendRow(['fee_penalty',FEE_PENALTY]);
    st.appendRow(['fee_unlock',FEE_UNLOCK]);
    st.appendRow(['version','2.0']);
    st.getRange(1,1,1,2).setFontWeight('bold').setBackground('#1A0F0A').setFontColor('#FFFFFF');
    st.setFrozenRows(1);
  }

  Logger.log('setupSheetHeaders complete!');
}

// ═══════════════════════════════════════════════════════════════
// PURE HELPERS
// ═══════════════════════════════════════════════════════════════

function buildColMap(headerRow) {
  var map={};
  for (var i=0;i<headerRow.length;i++) map[String(headerRow[i]).trim()]=i;
  return map;
}

function calculateExpiry(plan, fromDate) {
  var d=new Date(fromDate);
  if      (plan==='yearly')     d.setFullYear(d.getFullYear()+1);
  else if (plan==='halfyearly') d.setMonth(d.getMonth()+6);
  else                          d.setMonth(d.getMonth()+1);
  return d;
}

function calculateTier(rating, monthNo) {
  if (monthNo<=1)                return TIER_STANDARD;
  if (rating>=RATING_ELITE_MIN)  return TIER_ELITE;
  return TIER_PENALTY;
}

function getNextMonthFee(tier, monthNo) {
  if (monthNo<=1)              return FEE_MONTHLY;
  if (tier===TIER_ELITE)       return FEE_ELITE;
  if (tier===TIER_PENALTY)     return FEE_PENALTY;
  return FEE_MONTHLY;
}

function isNewProvider(listedDate) {
  if (!listedDate) return false;
  return (new Date()-new Date(String(listedDate)))/(1000*60*60*24)<=7;
}

function maskOwnerName(name) {
  if (!name) return '';
  var parts=name.trim().split(' ');
  if (parts.length===1) return parts[0];
  return parts[0]+' '+parts[parts.length-1][0]+'.';
}

function buildAdminEmail(id,name,owner,phone,city,area,cuisine,mealType,price,plan,fee,photoUrl) {
  return 'New Provider: '+name+'\nOwner: '+owner+'\nPhone: '+phone+'\nLocation: '+city+', '+area+'\nCuisine: '+cuisine+' ('+mealType+')\nPrice: Rs.'+price+'/mo\nPlan: '+plan+' | Fee: Rs.'+fee+'\nPhoto: '+photoUrl+'\nID: '+id+'\n\nACTION: Verify Rs.'+fee+' from '+phone+' via '+UPI_ID+'\nThen run: activateProvider("'+id+'")';
}

function buildUnlockEmail(pName,phone,wa,txnId,pId) {
  return 'You unlocked '+pName+'!\n\nPhone: '+phone+'\nWhatsApp: https://wa.me/91'+wa.replace(/\D/g,'')+'\n\nTxnID: '+txnId+' | Fee: Rs.'+FEE_UNLOCK+'\n\nDISCLAIMER: FoodMitra does not guarantee food quality, hygiene, or delivery. All arrangements are directly between you and the provider.\n\nLeave a review: '+APP_URL+'?review='+pId+'\n\n- FoodMitra Team';
}