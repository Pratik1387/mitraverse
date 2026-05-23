// ============================================================
//  NGOMitra — Code.gs
//  ONLY this file goes in Google Apps Script
//  Pure JSON API
// ============================================================

var SHEET_NAME = "ngos"; // tab name — all lowercase

function doGet(e) {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    return ContentService
      .createTextOutput(JSON.stringify({ status:"error", message:"Sheet '"+SHEET_NAME+"' not found." }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) {
    return ContentService
      .createTextOutput(JSON.stringify({ status:"success", ngos:[] }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var headers = data[0].map(function(h){ return String(h).trim().toLowerCase(); });

  var ngos = data.slice(1)
    .filter(function(row){ return row.some(function(c){ return c !== "" && c !== null; }); })
    .map(function(row){
      var o = {};
      headers.forEach(function(h,i){
        var v = row[i] !== undefined ? String(row[i]).trim() : "";
        if      (h==="name")       o.name       = v;
        else if (h==="year")       o.year       = v;
        else if (h==="tags")       o.tags       = v;
        else if (h==="cin")        o.cin        = v;
        else if (h==="pan")        o.pan        = v;
        else if (h==="phone")      o.phone      = v;
        else if (h==="location")   o.location   = v;
        else if (h==="media_url")  o.media_url  = v;
        else if (h==="donate_url") o.donate_url = v;
        else if (h==="maps_query") o.maps_query = v;
        else if (h==="featured")   o.featured   = v;
      });
      o.tags_array  = o.tags ? o.tags.split(",").map(function(t){return t.trim();}) : [];
      o.is_featured = o.featured ? o.featured.toUpperCase()==="TRUE" : false;
      return o;
    });

  return ContentService
    .createTextOutput(JSON.stringify({ status:"success", ngos:ngos }))
    .setMimeType(ContentService.MimeType.JSON);
}
