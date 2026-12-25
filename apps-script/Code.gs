/**
 * Tennis Split — Google Apps Script backend.
 * Paste into Extensions > Apps Script of your Google Sheet, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone). Tabs are created automatically.
 *
 * Players:  id | name | createdAt | familyGroup (optional; same group = balances netted on the client)
 * Sessions: id | date | slotsBooked | totalCostPaise | entriesJson | note | updatedAt
 * Balances are NOT stored; the client derives them from sessions.
 */

var PLAYER_HEADERS = ['id', 'name', 'createdAt', 'familyGroup'];
var SESSION_HEADERS = ['id', 'date', 'slotsBooked', 'totalCostPaise', 'entriesJson', 'note', 'updatedAt'];

function doGet() {
  try {
    return json_({ ok: true, players: readPlayers_(), sessions: readSessions_() });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var result;
    switch (body.action) {
      case 'addPlayer':     result = { player: addPlayer_(body.player) }; break;
      case 'updatePlayer':  result = { player: updatePlayer_(body.player) }; break;
      case 'addSession':    result = { session: saveSession_(body.session, false) }; break;
      case 'updateSession': result = { session: saveSession_(body.session, true) }; break;
      case 'deleteSession': result = { deleted: deleteSession_(body.id) }; break;
      default: throw new Error('Unknown action: ' + body.action);
    }
    result.ok = true;
    return json_(result);
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/* ---------- helpers ---------- */

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
    // Keep everything as plain text so dates/JSON are never auto-converted.
    sh.getRange(2, 1, sh.getMaxRows() - 1, headers.length).setNumberFormat('@');
    // Numeric columns stay numeric.
    if (name === 'Sessions') {
      sh.getRange(2, 3, sh.getMaxRows() - 1, 2).setNumberFormat('0');
    }
  } else if (name === 'Players' && sh.getRange(1, 4).getValue() !== 'familyGroup') {
    // Migrate an existing 3-column Players tab: add the familyGroup column.
    sh.getRange(1, 4).setValue('familyGroup').setFontWeight('bold');
    sh.getRange(2, 4, sh.getMaxRows() - 1, 1).setNumberFormat('@');
  }
  return sh;
}

function dateString_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v);
}

function readPlayers_() {
  var sh = sheet_('Players', PLAYER_HEADERS);
  var last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 4).getValues()
    .filter(function (r) { return r[0] !== ''; })
    .map(function (r) { return playerRec_(r); });
}

function readSessions_() {
  var sh = sheet_('Sessions', SESSION_HEADERS);
  var last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 7).getValues()
    .filter(function (r) { return r[0] !== ''; })
    .map(function (r) {
      var entries = [];
      try { entries = JSON.parse(r[4] || '[]'); } catch (x) {}
      return {
        id: String(r[0]),
        date: dateString_(r[1]),
        slotsBooked: Number(r[2]) || 0,
        totalCostPaise: Number(r[3]) || 0,
        entries: entries,
        note: String(r[5] || ''),
        updatedAt: dateString_(r[6])
      };
    });
}

function findRow_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return -1;
}

function playerRec_(r) {
  return { id: String(r[0]), name: String(r[1]), createdAt: String(r[2]), familyGroup: String(r[3] || '') };
}

function family_(v) {
  return String(v || '').trim().slice(0, 40);
}

function addPlayer_(p) {
  if (!p || !p.id || !p.name || !String(p.name).trim()) throw new Error('Player id and name required');
  var name = String(p.name).trim().slice(0, 40);
  var sh = sheet_('Players', PLAYER_HEADERS);
  var row = findRow_(sh, p.id);
  if (row > 0) { // idempotent retry: same id already stored
    return playerRec_(sh.getRange(row, 1, 1, 4).getValues()[0]);
  }
  var rec = { id: String(p.id), name: name, createdAt: String(p.createdAt || new Date().toISOString()), familyGroup: family_(p.familyGroup) };
  sh.getRange(sh.getLastRow() + 1, 1, 1, 4).setValues([[rec.id, rec.name, rec.createdAt, rec.familyGroup]]);
  return rec;
}

/** Upsert by id: edit name / familyGroup (safe for offline-queue retries). */
function updatePlayer_(p) {
  if (!p || !p.id || !p.name || !String(p.name).trim()) throw new Error('Player id and name required');
  var sh = sheet_('Players', PLAYER_HEADERS);
  var row = findRow_(sh, p.id);
  if (row < 0) return addPlayer_(p);
  var createdAt = sh.getRange(row, 3).getValue();
  var rec = { id: String(p.id), name: String(p.name).trim().slice(0, 40), createdAt: String(createdAt), familyGroup: family_(p.familyGroup) };
  sh.getRange(row, 1, 1, 4).setValues([[rec.id, rec.name, rec.createdAt, rec.familyGroup]]);
  return rec;
}

function validateSession_(s) {
  if (!s || !s.id) throw new Error('Session id required');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s.date))) throw new Error('date must be YYYY-MM-DD');
  var total = s.totalCostPaise, slots = s.slotsBooked;
  if (!Number.isInteger(total) || total < 0) throw new Error('totalCostPaise must be an integer');
  if (!Number.isInteger(slots) || slots < 1 || slots > 50) throw new Error('slotsBooked invalid');
  if (!Array.isArray(s.entries) || s.entries.length === 0) throw new Error('entries required');
  var sum = 0, seen = {};
  s.entries.forEach(function (en) {
    if (!en.playerId || seen[en.playerId]) throw new Error('Invalid or duplicate player in entries');
    if (!Number.isInteger(en.amountPaidPaise) || en.amountPaidPaise < 0) throw new Error('amountPaidPaise must be an integer');
    seen[en.playerId] = true;
    sum += en.amountPaidPaise;
  });
  if (sum !== total) throw new Error('Paid amounts must add up to total');
}

function saveSession_(s, isUpdate) {
  validateSession_(s);
  var sh = sheet_('Sessions', SESSION_HEADERS);
  var row = findRow_(sh, s.id);
  var rec = {
    id: String(s.id),
    date: String(s.date),
    slotsBooked: s.slotsBooked,
    totalCostPaise: s.totalCostPaise,
    entries: s.entries.map(function (en) { return { playerId: String(en.playerId), amountPaidPaise: en.amountPaidPaise }; }),
    note: String(s.note || '').slice(0, 200),
    updatedAt: new Date().toISOString()
  };
  var values = [[rec.id, rec.date, rec.slotsBooked, rec.totalCostPaise, JSON.stringify(rec.entries), rec.note, rec.updatedAt]];
  if (row > 0) {
    sh.getRange(row, 1, 1, 7).setValues(values); // update, or idempotent retry of add
  } else {
    // add, or update of a row that is missing (upsert so queued edits never fail)
    var next = sh.getLastRow() + 1;
    sh.getRange(next, 1, 1, 7).setValues(values);
  }
  return rec;
}

function deleteSession_(id) {
  var sh = sheet_('Sessions', SESSION_HEADERS);
  var row = findRow_(sh, id);
  if (row < 0) return false;
  sh.deleteRow(row);
  return true;
}
