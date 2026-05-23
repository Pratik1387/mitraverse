/**
 * INTIMORA — Google Apps Script API
 *
 * This script provides a JSON API for the Intimora wellness brand discovery platform.
 * All responses are CORS-enabled JSON.
 *
 * Sheet Structure:
 * - Brands: Main product sheet with brand info
 * - Listing Enquiries: User-submitted brand listing requests
 */

// ============================================================
// CONFIGURATION
// ============================================================

const SHEET_ID = '18qpqwogYTCR9aQdbpkiWUIb5PDgRh9jOzHTYL60Yf64';
const ADMIN_PASSWORD = 'intimora2024';
const BRANDS_SHEET_NAME = 'Brands';
const ENQUIRIES_SHEET_NAME = 'Listing Enquiries';

// ============================================================
// MAIN ENTRY POINT
// ============================================================

function doGet(e) {
  try {
    const action = e.parameter?.action || 'getBrands';
    let response;

    switch (action) {
      case 'getBrands':
        response = handleGetBrands(e.parameter);
        break;
      case 'getCategories':
        response = handleGetCategories();
        break;
      case 'logClick':
        response = handleLogClick(e.parameter?.brand_id);
        break;
      case 'submitListing':
        response = handleSubmitListing(e.parameter);
        break;
      case 'getAdminStats':
        response = handleGetAdminStats(e.parameter?.password);
        break;
      case 'bulkUpload':
        response = handleBulkUpload(e.parameter?.csvData, e.parameter?.password);
        break;
      default:
        response = { success: false, error: `Unknown action: ${action}` };
    }

    return ContentService
      .createTextOutput(JSON.stringify(response))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ============================================================
// HANDLER: GET BRANDS
// ============================================================

function handleGetBrands(params) {
  try {
    const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
    const sheet = spreadsheet.getSheetByName(BRANDS_SHEET_NAME);

    if (!sheet) {
      return { success: false, error: 'Brands sheet not found. Please run setupSheet() first.' };
    }

    const allData = sheet.getDataRange().getValues();
    if (allData.length < 2) {
      return { success: true, brands: [] };
    }

    // Parse headers
    const headers = allData[0].map(h => String(h).trim());
    const brands = [];

    // Get filter parameters
    const filterCategory = params?.category || '';
    const filterGender = params?.gender || '';
    const filterSearch = (params?.search || '').toLowerCase();

    // Process each row
    for (let i = 1; i < allData.length; i++) {
      const row = allData[i];
      const brand = buildBrandObject(headers, row);

      // Skip if brand name is empty
      if (!brand.brand_name) continue;

      // Filter by is_active (default TRUE if not specified)
      const isActive = (brand.is_active || 'TRUE').toUpperCase() === 'TRUE';
      if (!isActive) continue;

      // Apply category filter
      if (filterCategory && filterCategory !== 'All' && brand.category !== filterCategory) {
        continue;
      }

      // Apply gender filter
      if (filterGender && filterGender !== 'All') {
        const brandGender = (brand.gender || 'All').toUpperCase();
        const filterGenderUpper = filterGender.toUpperCase();
        if (brandGender !== 'ALL' && brandGender !== filterGenderUpper) {
          continue;
        }
      }

      // Apply search filter
      if (filterSearch) {
        const searchableText = [
          (brand.brand_name || '').toLowerCase(),
          (brand.category || '').toLowerCase(),
          (brand.gender || '').toLowerCase(),
          (brand.tags || '').toLowerCase()
        ].join(' ');

        if (!searchableText.includes(filterSearch)) {
          continue;
        }
      }

      brands.push(brand);
    }

    // Sort: featured first, then sponsored, then by name
    brands.sort((a, b) => {
      const aFeatured = (a.featured || 'FALSE').toUpperCase() === 'TRUE' ? 1 : 0;
      const bFeatured = (b.featured || 'FALSE').toUpperCase() === 'TRUE' ? 1 : 0;
      if (aFeatured !== bFeatured) return bFeatured - aFeatured;

      const aSponsored = (a.sponsored || 'FALSE').toUpperCase() === 'TRUE' ? 1 : 0;
      const bSponsored = (b.sponsored || 'FALSE').toUpperCase() === 'TRUE' ? 1 : 0;
      if (aSponsored !== bSponsored) return bSponsored - aSponsored;

      return (a.brand_name || '').localeCompare(b.brand_name || '');
    });

    return { success: true, brands };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

// ============================================================
// HANDLER: GET CATEGORIES & GENDERS
// ============================================================

function handleGetCategories() {
  try {
    const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
    const sheet = spreadsheet.getSheetByName(BRANDS_SHEET_NAME);

    if (!sheet) {
      return { success: true, categories: [], genders: [] };
    }

    const allData = sheet.getDataRange().getValues();
    const headers = allData[0].map(h => String(h).trim());

    const categories = new Set();
    const genders = new Set();

    for (let i = 1; i < allData.length; i++) {
      const brand = buildBrandObject(headers, allData[i]);

      // Skip inactive brands
      if ((brand.is_active || 'TRUE').toUpperCase() !== 'TRUE') continue;

      // Collect categories
      if (brand.category) {
        categories.add(brand.category);
      }

      // Collect genders
      if (brand.gender) {
        genders.add(brand.gender);
      }
    }

    return {
      success: true,
      categories: Array.from(categories).sort(),
      genders: Array.from(genders).sort()
    };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

// ============================================================
// HANDLER: LOG CLICK
// ============================================================

function handleLogClick(brandId) {
  try {
    if (!brandId) {
      return { success: false, error: 'Brand ID required.' };
    }

    const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
    const sheet = spreadsheet.getSheetByName(BRANDS_SHEET_NAME);

    if (!sheet) {
      return { success: false, error: 'Sheet not found.' };
    }

    const allData = sheet.getDataRange().getValues();
    const headers = allData[0].map(h => String(h).trim());

    const brandIdIndex = headers.indexOf('brand_id');
    const clickCountIndex = headers.indexOf('click_count');
    const lastClickedIndex = headers.indexOf('last_clicked');

    if (brandIdIndex === -1 || clickCountIndex === -1) {
      return { success: false, error: 'Required columns not found.' };
    }

    for (let i = 1; i < allData.length; i++) {
      if (String(allData[i][brandIdIndex]).trim() === String(brandId).trim()) {
        const currentCount = parseInt(allData[i][clickCountIndex]) || 0;
        sheet.getRange(i + 1, clickCountIndex + 1).setValue(currentCount + 1);

        if (lastClickedIndex !== -1) {
          sheet.getRange(i + 1, lastClickedIndex + 1).setValue(new Date().toISOString());
        }

        return { success: true };
      }
    }

    return { success: false, error: 'Brand not found.' };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

// ============================================================
// HANDLER: SUBMIT LISTING ENQUIRY
// ============================================================

function handleSubmitListing(params) {
  try {
    const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
    let sheet = spreadsheet.getSheetByName(ENQUIRIES_SHEET_NAME);

    // Create sheet if it doesn't exist
    if (!sheet) {
      sheet = spreadsheet.insertSheet(ENQUIRIES_SHEET_NAME);
      sheet.appendRow([
        'Timestamp',
        'Brand Name',
        'Website',
        'Category',
        'Gender',
        'Email',
        'Message'
      ]);
    }

    sheet.appendRow([
      new Date().toISOString(),
      params?.brand_name || '',
      params?.website || '',
      params?.category || '',
      params?.gender || '',
      params?.email || '',
      params?.message || ''
    ]);

    return {
      success: true,
      message: 'Thank you! Your enquiry has been received. We will contact you within 48 hours.'
    };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

// ============================================================
// HANDLER: GET ADMIN STATS
// ============================================================

function handleGetAdminStats(password) {
  try {
    if (password !== ADMIN_PASSWORD) {
      return { success: false, error: 'Invalid password.' };
    }

    const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
    const sheet = spreadsheet.getSheetByName(BRANDS_SHEET_NAME);

    if (!sheet) {
      return { success: true, stats: [] };
    }

    const allData = sheet.getDataRange().getValues();
    const headers = allData[0].map(h => String(h).trim());
    const stats = [];

    for (let i = 1; i < allData.length; i++) {
      const brand = buildBrandObject(headers, allData[i]);

      if (!brand.brand_name) continue;

      stats.push({
        brand_id: brand.brand_id,
        brand_name: brand.brand_name,
        category: brand.category,
        gender: brand.gender,
        clicks: parseInt(brand.click_count) || 0,
        last_clicked: brand.last_clicked || 'Never',
        is_active: brand.is_active || 'TRUE',
        featured: brand.featured || 'FALSE',
        sponsored: brand.sponsored || 'FALSE'
      });
    }

    // Sort by clicks descending
    stats.sort((a, b) => b.clicks - a.clicks);

    return { success: true, stats };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

// ============================================================
// HANDLER: BULK UPLOAD
// ============================================================

function handleBulkUpload(csvData, password) {
  try {
    if (password !== ADMIN_PASSWORD) {
      return { success: false, error: 'Invalid password.' };
    }

    if (!csvData) {
      return { success: false, error: 'No CSV data provided.' };
    }

    const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
    let sheet = spreadsheet.getSheetByName(BRANDS_SHEET_NAME);

    // Create sheet if it doesn't exist
    if (!sheet) {
      sheet = spreadsheet.insertSheet(BRANDS_SHEET_NAME);
      sheet.appendRow([
        'brand_id',
        'brand_name',
        'tagline',
        'category',
        'gender',
        'tags',
        'brand_color',
        'logo_url',
        'splash_url',
        'affiliate_url',
        'website_url',
        'description',
        'founded_year',
        'featured',
        'sponsored',
        'is_active',
        'click_count',
        'last_clicked'
      ]);
    }

    const lines = csvData.trim().split('\n');
    let uploaded = 0;
    const errors = [];

    // Skip header if present
    let startRow = 0;
    if (lines[0].toLowerCase().includes('brand_id') || lines[0].toLowerCase().includes('brand_name')) {
      startRow = 1;
    }

    for (let i = startRow; i < lines.length; i++) {
      try {
        const cells = parseCSVLine(lines[i]);
        if (cells.length < 2 || !cells[1].trim()) continue;

        sheet.appendRow([
          cells[0] || `brand_${Date.now()}_${i}`,
          cells[1] || '',
          cells[2] || '',
          cells[3] || '',
          cells[4] || 'All',
          cells[5] || '',
          cells[6] || '#c9a0dc',
          cells[7] || '',
          cells[8] || '',
          cells[9] || '',
          cells[10] || '',
          cells[11] || '',
          cells[12] || '',
          cells[13] || 'FALSE',
          cells[14] || 'FALSE',
          cells[15] || 'TRUE',
          '0',
          ''
        ]);

        uploaded++;
      } catch (lineError) {
        errors.push(`Row ${i + 1}: ${lineError.toString()}`);
      }
    }

    return {
      success: true,
      message: `Successfully uploaded ${uploaded} brands.`,
      errors,
      total: uploaded
    };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

// ============================================================
// SETUP FUNCTION (Run manually once)
// ============================================================

function setupSheet() {
  try {
    const spreadsheet = SpreadsheetApp.openById(SHEET_ID);

    // Check if Brands sheet exists
    if (spreadsheet.getSheetByName(BRANDS_SHEET_NAME)) {
      Logger.log('Brands sheet already exists.');
      return;
    }

    // Create Brands sheet
    const sheet = spreadsheet.insertSheet(BRANDS_SHEET_NAME);
    sheet.appendRow([
      'brand_id',
      'brand_name',
      'tagline',
      'category',
      'gender',
      'tags',
      'brand_color',
      'logo_url',
      'splash_url',
      'affiliate_url',
      'website_url',
      'description',
      'founded_year',
      'featured',
      'sponsored',
      'is_active',
      'click_count',
      'last_clicked'
    ]);

    // Format header row
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, 18);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#cccccc');

    Logger.log('Intimora Brands sheet created successfully!');
  } catch (error) {
    Logger.log('Setup error: ' + error.toString());
  }
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================

/**
 * Convert a sheet row into a brand object using headers
 */
function buildBrandObject(headers, row) {
  const obj = {};
  headers.forEach((header, index) => {
    obj[header] = row[index] !== undefined ? String(row[index]).trim() : '';
  });
  return obj;
}

/**
 * Parse a CSV line handling quotes and commas
 */
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}
