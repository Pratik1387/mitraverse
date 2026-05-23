/**
 * SurfAI — Code.gs
 * Fetches advertising inventory, premium slots, and campaigns from Google Sheet.
 */

function doGet() {
  const sheetName = "AI Tools"; // Keeps your current sheet tab name active
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    return ContentService.createTextOutput(JSON.stringify({ 
      status: "error", 
      message: "Sheet tab '" + sheetName + "' not found." 
    })).setMimeType(ContentService.MimeType.JSON);
  }
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) {
    return ContentService.createTextOutput(JSON.stringify({ status: "success", tools: [] }))
                         .setMimeType(ContentService.MimeType.JSON);
  }
  
  const headers = data[0].map(h => String(h).trim().toLowerCase());
  const rows = data.slice(1);
  
  const tools = rows.map(function(row, index) {
    const obj = {};
    // Fallback ID if sheet column cell is missing an entry
    obj["id"] = index + 1; 
    
    headers.forEach(function(header, colIndex) {
      let val = row[colIndex];
      
      // Map standard column variations down cleanly
      if (header === "id" && val !== "") {
        obj["id"] = val;
      } else if (header === "name" || header === "campaign") {
        obj["name"] = val;
      } else if (header === "description" || header === "ad text") {
        obj["description"] = val;
      } else if (header === "category" || header === "ad type") {
        obj["category"] = val;
      } else if (header === "country" || header === "target region") {
        obj["country"] = val;
      } else if (header === "website" || header === "destination url") {
        obj["website"] = val;
      } else if (header === "image" || header === "media url") {
        obj["image"] = val;
      } else if (header === "pricing" || header === "deal terms") {
        obj["pricing"] = val;
      } else if (header === "tags") {
        obj["tags"] = val;
      } else if (header === "sponsored" || header === "publisher ad") {
        obj["sponsored"] = val;
      } else if (header === "affiliate") {
        obj["affiliate"] = val;
      } else if (header === "featured" || header === "premium slot") {
        obj["featured"] = val;
      } else if (header === "dateadded") {
        obj["dateAdded"] = val instanceof Date ? val.toISOString().split('T')[0] : val;
      }
    });
    return obj;
  });
  
  const result = {
    status: "success",
    tools: tools
  };
  
  return ContentService.createTextOutput(JSON.stringify(result))
                       .setMimeType(ContentService.MimeType.JSON)
                       .setHeaders({
                         "Access-Control-Allow-Origin": "*",
                         "Access-Control-Allow-Methods": "GET"
                       });
}