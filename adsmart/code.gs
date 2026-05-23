/**
 * Adsmart — Google Apps Script Backend
 * * This script serves as the API backend for the Adsmart directory.
 * It fetches advertising slots, formats, and inventory from your Google Sheet.
 */

// ========================================
// Configuration
// ========================================

const CONFIG = {
    // Your updated Google Sheet ID
    SHEET_ID: '1f_TbFf0Oe0n6V3J8kCukMv9PSDX7c8wdQk10jJfXoO4',
    
    // Updated tab name for the ad classified directory
    SHEET_NAME: 'Ad Inventory',
    
    // Sheet name for logs
    LOG_SHEET_NAME: 'Logs',
};

// Maps column positions to match your Google Sheet exactly (A=0, B=1, etc.)
const SHEET_COLUMNS = {
    ID: 0,
    NAME: 1,
    DESCRIPTION: 2,
    CATEGORY: 3,
    COUNTRY: 4,
    WEBSITE: 5,
    IMAGE: 6,
    PRICING: 7,
    TAGS: 8,
    SPONSORED: 9,
    AFFILIATE: 10,
    FEATURED: 11,
    DATE_ADDED: 12,
};

// ========================================
// Main API Endpoints
// ========================================

/**
 * GET /doGeT
 * Fetch all advertising slot inventory and return as JSON
 */
function doGet(e) {
    try {
        const format = (e && e.parameter && e.parameter.format) || 'json';
        
        if (format === 'csv') {
            return exportAsCSV();
        }
        
        const data = getData();
        return ContentService
            .createTextOutput(JSON.stringify(data))
            .setMimeType(ContentService.MimeType.JSON)
            .setHeaders({
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET"
            });
    } catch (error) {
        return handleError(error, 'doGet');
    }
}

/**
 * POST /doPost
 * Manage adding, updating, or importing ad slots
 */
function doPost(e) {
    try {
        const requestType = e.parameter.action;
        switch (requestType) {
            case 'addTool': // Kept for front-end event listener compatibility
                return handleAddAd(e);
            case 'updateTool':
                return handleUpdateAd(e);
            case 'importCSV':
                return handleImportCSV(e);
            default:
                return ContentService
                    .createTextOutput(JSON.stringify({
                        success: false,
                        message: 'Invalid action'
                    }))
                    .setMimeType(ContentService.MimeType.JSON);
        }
    } catch (error) {
        return handleError(error, 'doPost');
    }
}

// ========================================
// Core Functions
// ========================================

/**
 * Get all rows from the Ad Inventory sheet
 */
function getData() {
    const sheet = SpreadsheetApp.openById(CONFIG.SHEET_ID)
        .getSheetByName(CONFIG.SHEET_NAME);
    const data = sheet.getDataRange().getValues();
    const tools = [];
    
    // Skip header row (Row 1)
    for (let i = 1; i < data.length; i++) {
        const row = data[i];
        
        // Skip empty rows
        if (row[SHEET_COLUMNS.ID] === "" || row[SHEET_COLUMNS.ID] === undefined) continue;
        
        const adItem = {
            id:          row[SHEET_COLUMNS.ID],
            name:        row[SHEET_COLUMNS.NAME]        || 'Available Slot Space',
            description: row[SHEET_COLUMNS.DESCRIPTION] || 'Display placement available for custom brand campaigns.',
            category:    row[SHEET_COLUMNS.CATEGORY]    || 'Banner Placement',
            country:     row[SHEET_COLUMNS.COUNTRY]     || 'Global',
            website:     row[SHEET_COLUMNS.WEBSITE]     || '#',
            image:       row[SHEET_COLUMNS.IMAGE]       || '',
            pricing:     row[SHEET_COLUMNS.PRICING]     || 'Rent Space',
            tags:        parseTags(row[SHEET_COLUMNS.TAGS]),
            sponsored:   row[SHEET_COLUMNS.SPONSORED] === true || row[SHEET_COLUMNS.SPONSORED] === 'TRUE',
            affiliate:   row[SHEET_COLUMNS.AFFILIATE] === true || row[SHEET_COLUMNS.AFFILIATE] === 'TRUE',
            featured:    row[SHEET_COLUMNS.FEATURED]  === true || row[SHEET_COLUMNS.FEATURED]  === 'TRUE',
            dateAdded:   row[SHEET_COLUMNS.DATE_ADDED] instanceof Date ? row[SHEET_COLUMNS.DATE_ADDED].toISOString().split('T')[0] : row[SHEET_COLUMNS.DATE_ADDED],
        };
        tools.push(adItem);
    }
    
    return {
        success: true,
        count: tools.length,
        tools: tools,
        timestamp: new Date().toISOString(),
    };
}

/**
 * Append a new ad row to the spreadsheet matrix
 */
function handleAddAd(e) {
    try {
        const sheet = SpreadsheetApp.openById(CONFIG.SHEET_ID)
            .getSheetByName(CONFIG.SHEET_NAME);
        const lastRow = sheet.getLastRow();
        const nextId = lastRow > 0 ? lastRow : 1;
        
        const newRow = [
            nextId,
            e.parameter.name        || '',
            e.parameter.description || '',
            e.parameter.category    || '',
            e.parameter.country     || '',
            e.parameter.website     || '',
            e.parameter.image       || '',
            e.parameter.pricing     || '',
            e.parameter.tags        || '',
            e.parameter.sponsored   === 'true' ? true : false,
            e.parameter.affiliate   === 'true' ? true : false,
            e.parameter.featured    === 'true' ? true : false,
            new Date().toISOString().split('T')[0],
        ];
        
        sheet.appendRow(newRow);
        logActivity('ADD_AD', e.parameter.name, 'Ad spot added successfully');
        
        return ContentService
            .createTextOutput(JSON.stringify({
                success: true,
                message: 'Ad space item appended successfully',
                toolId: nextId,
            }))
            .setMimeType(ContentService.MimeType.JSON);
    } catch (error) {
        return handleError(error, 'handleAddAd');
    }
}

/**
 * Update active inventory details
 */
function handleUpdateAd(e) {
    try {
        const adId = parseInt(e.parameter.id);
        const sheet = SpreadsheetApp.openById(CONFIG.SHEET_ID)
            .getSheetByName(CONFIG.SHEET_NAME);
        const data = sheet.getDataRange().getValues();
        
        for (let i = 1; i < data.length; i++) {
            if (data[i][SHEET_COLUMNS.ID] === adId) {
                if (e.parameter.name) sheet.getRange(i + 1, SHEET_COLUMNS.NAME + 1).setValue(e.parameter.name);
                if (e.parameter.description) sheet.getRange(i + 1, SHEET_COLUMNS.DESCRIPTION + 1).setValue(e.parameter.description);
                if (e.parameter.category) sheet.getRange(i + 1, SHEET_COLUMNS.CATEGORY + 1).setValue(e.parameter.category);
                if (e.parameter.pricing) sheet.getRange(i + 1, SHEET_COLUMNS.PRICING + 1).setValue(e.parameter.pricing);
                
                logActivity('UPDATE_AD', e.parameter.name, 'Ad spot content fields updated');
                return ContentService
                    .createTextOutput(JSON.stringify({
                        success: true,
                        message: 'Ad content cell metrics modified successfully',
                    }))
                    .setMimeType(ContentService.MimeType.JSON);
            }
        }
        throw new Error('Target ad entry row element hash not found');
    } catch (error) {
        return handleError(error, 'handleUpdateAd');
    }
}

/**
 * Import bulk dataset matrix
 */
function handleImportCSV(e) {
    try {
        const csvData = e.postData.contents;
        const sheet = SpreadsheetApp.openById(CONFIG.SHEET_ID)
            .getSheetByName(CONFIG.SHEET_NAME);
        const rows = csvData.trim().split('\n').map(row => row.split(','));
        
        for (let i = 1; i < rows.length; i++) {
            sheet.appendRow(rows[i]);
        }
        
        logActivity('IMPORT_CSV', 'Bulk Inventory Import', `${rows.length - 1} records mapped`);
        return ContentService
            .createTextOutput(JSON.stringify({
                success: true,
                message: `${rows.length - 1} ad records compiled successfully`,
                imported: rows.length - 1,
            }))
            .setMimeType(ContentService.MimeType.JSON);
    } catch (error) {
        return handleError(error, 'handleImportCSV');
    }
}

// ========================================
// Export & Utilities System
// ========================================

function exportAsCSV() {
    const sheet = SpreadsheetApp.openById(CONFIG.SHEET_ID)
        .getSheetByName(CONFIG.SHEET_NAME);
    const data = sheet.getDataRange().getValues();
    let csv = '';
    
    for (let i = 0; i < data.length; i++) {
        csv += data[i].map(cell => `"${cell}"`).join(',') + '\n';
    }
    
    return ContentService
        .createTextOutput(csv)
        .setMimeType(ContentService.MimeType.CSV)
        .downloadAsFile('adsmart_inventory_export.csv');
}

function parseTags(tagString) {
    if (!tagString) return [];
    return tagString.toString().split(';').map(tag => tag.trim()).filter(tag => tag.length > 0);
}

function logActivity(action, subject, details) {
    try {
        const ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
        let logSheet = ss.getSheetByName(CONFIG.LOG_SHEET_NAME);
        
        if (!logSheet) {
            logSheet = ss.insertSheet(CONFIG.LOG_SHEET_NAME);
            logSheet.appendRow(['Timestamp', 'Action', 'Subject', 'Details', 'User']);
        }
        
        logSheet.appendRow([
            new Date(),
            action,
            subject,
            details,
            Session.getActiveUser().getEmail(),
        ]);
    } catch (error) {
        console.error('Logging stack exception caught:', error);
    }
}

function handleError(error, functionName) {
    logActivity('ERROR', functionName, error.toString());
    return ContentService
        .createTextOutput(JSON.stringify({
            success: false,
            message: 'A backend exception occurred: ' + error.toString(),
            function: functionName,
        }))
        .setMimeType(ContentService.MimeType.JSON);
}