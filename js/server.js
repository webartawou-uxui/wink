// ------------------------------------------------------------ the text of the Google script; the settings page puts a key into it
function tableDb() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  // every text stays text: no formulas, and 1/2 does not turn into a date
  const safe = v => typeof v === 'string' && v ? "'" + v : v;
  const sheet = (n, head) => { let s = book.getSheetByName(n); if (!s) { s = book.insertSheet(n); s.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); s.setFrozenRows(1); } return s; };
  const T = sheet('Тести', ['Код', 'Назва', 'Дані']), A = sheet('Дані', ['Тест', 'Код', 'Відповідь']);
  const rows = s => s.getLastRow() < 2 ? [] : s.getRange(2, 1, s.getLastRow() - 1, 3).getValues();
  const view = id => book.getSheets().find(s => s.getName().endsWith('(' + id + ')'));
  const db = {
    tests: () => rows(T).filter(r => r[0]).map(r => JSON.parse(r[2])),
    putTest(t) { const i = rows(T).findIndex(r => r[0] === t.id), r = [[safe(t.id), safe(t.name), JSON.stringify(t)]]; T.getRange(i < 0 ? T.getLastRow() + 1 : i + 2, 1, 1, 3).setValues(r); show(t.id); },
    dropTest(id) { const i = rows(T).findIndex(r => r[0] === id); if (i >= 0) T.deleteRow(i + 2); rows(A).map((r, k) => [r[0], k + 2]).filter(r => r[0] === id).reverse().forEach(r => A.deleteRow(r[1])); const v = view(id); if (v) book.deleteSheet(v); },
    answers: id => rows(A).filter(r => r[0] === id).map(r => JSON.parse(r[2])),
    putAnswer(id, a) { A.getRange(A.getLastRow() + 1, 1, 1, 3).setValues([[safe(id), safe(a.uid), JSON.stringify(a)]]); show(id); },
    dropAnswer(id, uid) { const i = rows(A).findIndex(r => r[0] === id && r[1] === uid); if (i >= 0) A.deleteRow(i + 2); show(id); }
  };
  // a sheet for reading by eye, one row per person; it is written again from the data after every change
  function show(id) {
    const t = db.tests().find(x => x.id === id), l = db.answers(id); if (!t) return;
    const out = sheetRows(t, l).map(r => r.map(safe)), name = t.name.replace(/[\[\]*?\/\\:]/g, ' ').slice(0, 60) + ' (' + id + ')'; let s = view(id);
    if (!s) s = book.insertSheet(name); else if (s.getName() !== name) s.setName(name);
    s.clearContents(); s.getRange(1, 1, out.length, out[0].length).setValues(out); s.getRange(1, 1, 1, out[0].length).setFontWeight('bold'); s.setFrozenRows(1);
  }
  return db;
}
function doPost(e) {
  const lock = LockService.getScriptLock(); let out;
  try {
    lock.waitLock(20000);
    if (e.postData.contents.length > 2000000) throw new Error('big');
    const q = JSON.parse(e.postData.contents); out = core(tableDb(), q, q.key === KEY);
  } catch (x) { out = { error: 'server', why: String(x && x.message || x) }; } finally { lock.releaseLock(); }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('Досліди: скрипт працює. Встав цю адресу на сторінці «Підключення».'); }
// rows for the sheet and for the CSV file
function sheetRows(t, l) {
  const done = { yes: 'Так', part: 'Частково', no: 'Ні' }, head = ['Коли', 'Хто', 'Пристрій'];
  t.items.forEach((i, n) => { const k = (n + 1) + '. ' + i.title; if (i.kind === 'task') head.push(k, 'Вийшло', 'Легкість', 'Секунд', 'Відгук'); else head.push(k); });
  head.push('Наостанок');
  return [head].concat(l.map(a => {
    const r = [a.at.slice(0, 16).replace('T', ' '), a.who, a.device];
    t.items.forEach(i => { const x = a.items[i.id] || { pick: [] }; if (i.kind === 'task') r.push(x.text || '', done[x.done] || '', x.ease || '', x.sec || '', x.note || ''); else r.push(i.kind === 'choice' ? x.pick.join(', ') : i.kind === 'scale' ? x.ease || '' : x.text || ''); });
    return r.concat([a.final]);
  }));
}
const serverCode = key => `/**
 * Досліди: приймає відповіді й записує їх у цю таблицю.
 * @OnlyCurrentDoc
 */
// Це ключ до результатів. Не показуй його нікому.
const KEY = '${key}';

${[core, sheetRows, tableDb, doPost, doGet].map(f => f.toString()).join('\n\n')}
`;
