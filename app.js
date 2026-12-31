window.APP_VER = '202612311143';
/* ---------- מצב ---------- */
const S = {
  data: null, view: 'today', limit: 100, templates: null, current: null,
  f: { who: 'me', stage: 'leads', status: 'פעיל', due: '', q: '', temp: '' }
};
// מפתחות פנימיים A..AQ (לא האות שבגליון): השרת מוצא כל עמודה לפי שם הכותרת ושולח את השורה בסדר הזה (18.11.26)
const NCOLS = 43;
const COLS = []; for (let i = 0; i < NCOLS; i++) COLS.push(colLetter(i));
function colLetter(i) { let s = ''; i += 1; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
const ci = l => COLS.indexOf(l);
const v = (r, l) => (r.values[ci(l)] || '').trim();

/* ---------- אייקונים בצבעי המותג (במקום אימוג'י) ---------- */
const ICON = {
  contact: '<svg viewBox="0 0 24 24"><path d="M15 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>'
};
/** אייקון "היום" עם התאריך של היום */
function renderTodayIcon() {
  const t = new Date();
  const el = document.getElementById('todayIcon');
  if (el) el.innerHTML = `<svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V9h14z"/><text x="12" y="18.3" text-anchor="middle" font-size="9" font-weight="700" font-family="Heebo,Arial" fill="currentColor">${t.getDate()}</text></svg>`;
}

/* ---------- תקשורת ---------- */
function call(action, args) {
  if (window.PWA) return window.PWA.call(action, args);
  return new Promise((ok, fail) => {
    google.script.run.withSuccessHandler(s => ok(JSON.parse(s))).withFailureHandler(e => fail(e)).api(action, args || {});
  });
}
/* ---------- שמירה ברקע (אפרים, 25.11.26): המסך מתעדכן מיד, והכתיבה לגיליון רצה מאחור בתור ----------
 * תאריך חזרה, הערה, שינוי מצב והעברת טיפול. אם השמירה נכשלת – הודעה, והנתונים נטענים מחדש מהגיליון. */
S.bgN = 0; S.pumping = false; S.retryT = null; S.retryN = 0;
window.addEventListener('beforeunload', e => { if (S.bgN) { e.preventDefault(); e.returnValue = 'יש שמירה שעוד לא הסתיימה'; return e.returnValue; } });
// מחזיר פונקציה שמוסיפה שורה לסיכום; השורה עצמה נשמרת ב-.line כדי לשמור אותה בתור שבטלפון
const addLine = line => Object.assign(cur => (cur ? cur + '\n' + line : line), { line });
function dispDate(isoVal) { if (!isoVal || isoVal === 'מלאי') return isoVal || ''; const [y, m, d] = isoVal.split('-'); return d + '/' + m + '/' + y; }
/* תור שמירה שנשמר בטלפון (06.12.26, נריה: "קבעתי תאריכים וזה לא נשמר"): כל שינוי נרשם קודם ב-localStorage,
 * ונמחק משם רק אחרי שהשרת אישר. אם האפליקציה נסגרה או שאין קליטה – השינוי נשלח שוב בפתיחה הבאה או כשחוזרים אליה.
 * לכל שינוי מזהה (_op), והשרת מדלג על מזהה שכבר נכתב, כך ששליחה חוזרת לא כותבת פעמיים.
 * 14.12.26 (נריה: "27 שינויים ממתינים", ליד שנדחה נשאר במסך היום):
 *  - כל עוד שינוי ממתין, הוא מוחל על הנתונים שעל המסך (applyPending) – גם אחרי תשובה של שינוי אחר או טעינה מהשרת.
 *  - שגיאה של השרת (לא תקלת רשת) לא תוקעת יותר את כל התור: שגיאה קבועה – השינוי נזרק עם הודעה; נעילה/עומס – ניסיון חוזר.
 *  - ניסיון חוזר אוטומטי תוך שניות (לא רק כל דקה), ועד 8 שינויים נשלחים בבקשה אחת (batch). */
const OUTBOX_KEY = 'yaadim-outbox-v1';
const OUTBOX_MAX_AGE = 48 * 3600 * 1000;
const BATCH_MAX = 8;
const RETRY_MS = [2000, 5000, 15000, 30000, 60000];
const RETRY_MAX_TRIES = 8;
// שגיאות זמניות של השרת (נעילה תפוסה, עומס של גוגל) – שווה לנסות שוב
const RETRYABLE_RE = /lock|timed? ?out|too many|simultaneous|service|internal error|server error|try again later/i;
function outbox() { return S.obMem || restore(OUTBOX_KEY) || []; }
// הזיכרון בטלפון מלא (27.12.26): מפנים קודם את עותק הנתונים, כדי ששינוי שממתין לא יאבד
function storeSafe(key, val) {
  const s = JSON.stringify(val);
  try { localStorage.setItem(key, s); return true; } catch (e) { }
  try { localStorage.removeItem(CACHE_KEY); localStorage.setItem(key, s); return true; } catch (e) { return false; }
}
function outboxSet(list) { S.obMem = storeSafe(OUTBOX_KEY, list) ? null : list; }
function outboxDel(op) { outboxSet(outbox().filter(x => x.op !== op)); }
function isTransient(e) {
  if (e && e.server) return false; // השרת ענה עם שגיאה – זו לא תקלת רשת
  return window.PWA ? true : /network|fetch|timeout|load failed|connection|תקשורת/i.test(String((e && e.message) || e || ''));
}
const fpOf = vals => [vals[0], vals[4], vals[6], vals[9]].join('|');
/** מחיל על S.data את השינויים שעוד לא אושרו בשרת, כדי שהמסך יראה אותם גם אחרי טעינה או תשובה של שינוי אחר */
function applyPending() {
  if (!S.data || !S.data.rows) return;
  const list = outbox(); if (!list.length) return;
  const ao = ci('AO');
  for (const it of list) {
    crmApply(it); // חזרה עם שעה / חם-פושר-קר שעוד ממתינים (CRM, 14.12.26)
    if (!it.ch) continue;
    let vals = null;
    if (it.id) vals = S.data.rows.find(x => x && String(x[ao] || '').trim() === it.id);
    else if (it.row) { const x = S.data.rows[it.row - S.data.firstRow]; if (x && (!it.fp || fpOf(x) === it.fp)) vals = x; }
    if (!vals) continue;
    for (const [l, val] of Object.entries(it.ch)) {
      const k = ci(l); if (k < 0) continue;
      if (val && typeof val === 'object') { const cur = String(vals[k] || ''); if (!cur.includes(val.add)) vals[k] = cur ? cur + '\n' + val.add : val.add; }
      else vals[k] = val;
    }
  }
}
/** extra (CRM, 14.12.26): {cb} = חזרה עם שעה ל-ID ({t, by} או null), {tp} = חם/פושר/קר (או null) – מוצגים מיד ונשמרים בתור */
function bgWrite(action, args, okMsg, changes, extra, tgt) {
  const r = tgt || S.current; // tgt = שורה שאינה הכרטיס הפתוח (27.12.26)
  if (r && r === S.current) S.touchedId = S.currentId || r.row;
  const ch = {};
  if (changes) for (const [l, f] of Object.entries(changes)) ch[l] = typeof f === 'function' ? { add: f.line } : f;
  const op = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const item = { op, action, args: { ...args, _op: op }, at: Date.now(), msg: okMsg || action, id: args.id || '', row: args.row, fp: args.fp || '', ch, name: r ? v(r, 'A') : '' };
  if (extra && 'cb' in extra) item.cb = extra.cb;
  if (extra && 'tp' in extra) item.tp = extra.tp;
  outboxSet([...outbox(), item]);
  if (r && (changes || extra)) patchRow({ row: r.row, values: r.values.slice() }); // patchRow → buildRows → applyPending מחיל את השינוי
  if (okMsg) toast(okMsg);
  pump();
}
/** פעולה בתור שלא שייכת לשורה קיימת: ליד חדש ושעון (24.12.26) */
function bgQueue(action, args, okMsg, name) {
  const op = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  outboxSet([...outbox(), { op, action, args: { ...args, _op: op }, at: Date.now(), msg: okMsg || action, id: '', ch: null, name: name || '' }]);
  if (okMsg) toast(okMsg);
  pump();
}
// שעון: השרת מחשב את השעה לפי כמה זמן עבר מהלחיצה, כך ששעון לא מדויק בטלפון או שליחה מאוחרת לא משנים אותה
const sendArgs = it => ({ ...it.args, _age: Math.max(0, Date.now() - it.at) }); // בשאר הפעולות: שמירה שהגיעה באיחור נרשמת בלוג
function bgDone(it, res) {
  if (it.action === 'clock') return clockDone(res);
  if (it.action === 'newLead') return newLeadDone(it, res);
  if (res && res.dup) S.bgReplayed = true; // נשמר כבר בשליחה קודמת שהתשובה שלה אבדה – טוענים מחדש כדי לראות אותו
  if (it.action === 'service' || it.action === 'sale') {
    if (it.action === 'sale') { clearDrafts(it.id); S.bgReplayed = true; } // מביא את ההודעה החגיגית
    if (res && res.newRow) S.nlDone.push({ id: rowId(res, res.newRow), row: res.newRow, name: it.name, t: it.action === 'sale' ? 'שורת הרכש של ' + it.name + ' נפתחה' : 'פניית השירות של ' + it.name + ' נפתחה' });
  }
  const toSale = it.action === 'sale' && res && res.newRow && S.current && S.currentId && S.currentId === it.id && document.getElementById('sheet').classList.contains('open');
  if (it.action === 'update' && res && res.conflicts && res.conflicts.length) {
    const ch = {}; res.conflicts.forEach(c => { if (it.args.changes[c]) ch[c] = it.args.changes[c]; });
    failKeep({ ...it, args: { ...it.args, changes: ch } }, 'מישהו שינה את השדה בגיליון באותו זמן', true);
    res = { ...res, conflicts: [] };
  }
  handleRes(res);
  if (toSale) { S.nlDone.pop(); openLead(res.newRow, true); }
}
function expireOld() {
  const list = outbox(), fresh = list.filter(x => Date.now() - x.at < OUTBOX_MAX_AGE || ['newLead', 'clock', 'service', 'sale'].includes(x.action));
  if (fresh.length < list.length) {
    list.filter(x => !fresh.includes(x)).forEach(x => failKeep(x, 'חיכה יותר מיומיים בלי חיבור ולא נשלח'));
    outboxSet(fresh);
  }
}
function handleRes(res) {
  if (!res) return;
  crmPatch(res); // לפני patchRow: buildRows → applyPending יחיל שוב שינויים מאוחרים יותר שעוד ממתינים
  if (S.data) (res.rows || []).forEach(patchRow);
  if (res.conflicts && res.conflicts.length) toast('חלק מהשדות שונו בינתיים בגליון ולא נשמרו: ' + res.conflicts.join(', '), true);
  else if (res.warnings && res.warnings.length) toast(res.warnings.join('. '), true);
}
function scheduleRetry() {
  S.bgOffline = true;
  clearTimeout(S.retryT);
  S.retryT = setTimeout(pump, RETRY_MS[Math.min(S.retryN, RETRY_MS.length - 1)]);
  S.retryN++;
  if (!S.offToast && S.retryN >= 2) toast('אין חיבור לשרת כרגע. השינויים שמורים בטלפון ויישלחו לבד.', true);
  if (S.retryN >= 2) S.offToast = true;
}
/** שולח את התור לשרת, לפי הסדר. רק משאבה אחת בכל רגע; שינויים חדשים שנוספים בזמן הריצה נשלחים באותה ריצה. */
async function pump() {
  if (S.pumping) return;
  clearTimeout(S.retryT); S.retryT = null;
  expireOld();
  if (!outbox().length) { S.bgOffline = false; return; }
  S.pumping = true; S.bgOffline = false;
  let wait = false;
  try {
    for (;;) {
      const list = outbox();
      S.bgN = list.length; setWho(true);
      if (!list.length) break;
      let chunk = (S.noBatch || list.length === 1) ? [list[0]] : list.slice(0, BATCH_MAX);
      let results;
      try {
        if (chunk.length === 1) results = [{ ok: true, res: await call(chunk[0].action, sendArgs(chunk[0])) }];
        else results = (await call('batch', { ops: chunk.map(x => ({ action: x.action, args: sendArgs(x) })) })).results || [];
      } catch (e) {
        if (isTransient(e)) { wait = true; break; }
        const msg = (e && e.message) || String(e);
        if (chunk.length > 1 && /פעולה לא מוכרת|batch/i.test(msg)) { S.noBatch = true; continue; } // שרת ישן בלי batch – שולחים אחד-אחד
        chunk = [chunk[0]]; results = [{ ok: false, error: msg }];
      }
      for (let i = 0; i < chunk.length && !wait; i++) {
        const it = chunk[i], r = results[i];
        if (!r) break; // השרת עצר לפני השינוי הזה – יישלח בסיבוב הבא
        if (r.ok) { outboxDel(it.op); S.retryN = 0; S.offToast = false; bgDone(it, r.res); continue; }
        const tries = (it.tries || 0) + 1;
        if (RETRYABLE_RE.test(r.error) && tries < RETRY_MAX_TRIES) {
          outboxSet(outbox().map(x => x.op === it.op ? { ...x, tries } : x));
          wait = true; break;
        }
        outboxDel(it.op);
        S.bgFail = true;
        if (it.action === 'newLead') { newLeadKeep(it, { err: heErr(String(r.error)) }); continue; }
        if (it.action === 'clock') loadHours();
        if (it.action !== 'clock') { failKeep(it, heErr(String(r.error))); continue; }
        toast('השמירה לא הצליחה (' + (it.msg || it.action) + '): ' + String(r.error).replace(/[.\s]+$/, '') + '. השינוי לא נשמר.', true);
      }
      if (wait) break;
    }
  } finally {
    S.pumping = false;
    S.bgN = 0;
    setWho(false);
    failFlush();
    if (wait) scheduleRetry();
    else if (outbox().length) pump(); // נוסף שינוי ברגע האחרון
    else {
      S.bgOffline = false;
      if (S.bgFail || S.bgReplayed) { S.bgFail = false; S.bgReplayed = false; reload(true); }
      else if (!isTyping()) { render(); if (S.current) reopenCurrent(); }
    }
  }
}
/** שולח שוב שינויים שנשארו בטלפון. מחזיר true אם יש מה לשלוח. */
function flushOutbox() {
  if (S.pumping) return true;
  expireOld();
  if (!outbox().length) { S.bgOffline = false; return false; }
  S.bgReplayed = true;
  pump();
  return true;
}
window.addEventListener('online', () => flushOutbox());
/* ---------- שמירה שלא הצליחה (שמואל, 27.12.26: "שלא בטעות דברים נופלים או נתקעים") ----------
 * כל שינוי שהשרת דחה, או שהתנגש עם שינוי בגיליון, נשאר בטלפון עם כל התוכן ומוצג במסך "היום" עד שמטפלים בו.
 * במקביל נרשם בשרת (SaveWatch.js); אם לא טופל תוך חצי שעה – מייל לשמואל. */
const FAIL_KEY = 'yaadim-fail-keep', FAILREP_KEY = 'yaadim-fail-rep';
const FAIL_NAMES = { addNote: 'הערה', setNext: 'תאריך חזרה', setStatus: 'שינוי מצב', transfer: 'העברת טיפול', setCall: 'חזרה עם שעה', callResult: 'תוצאת שיחה', setTemp: 'חם/פושר/קר', growthMail: 'מייל ללקוח', service: 'פניית שירות', sale: 'מכירה', update: 'עריכת פרטים' };
const fails = () => S.fkMem || restore(FAIL_KEY) || [];
function failsSet(l) { S.fkMem = storeSafe(FAIL_KEY, l) ? null : l; }
const rowId = (res, n) => { const x = (res.rows || []).find(y => y.row === n); return x ? String(x.values[ci('AO')] || '').trim() : ''; };
const colName = c => (((S.data && S.data.headers) || [])[1] || [])[ci(c)] || c;
/** מה המשתמש ניסה לשמור, בטקסט */
function failText(it) {
  const a = it.args || {}, p = a.purchase, out = [];
  if (a.changes) Object.entries(a.changes).forEach(([c, x]) => out.push(String(colName(c)).trim() + ': ' + x.value));
  if (p) out.push([p.G, p.C, p.M, p.O && p.O + ' ₪', p.N, p.note].filter(Boolean).join(' · '));
  if (a.status) out.push('מצב: ' + a.status);
  [a.text, a.note, a.reason].forEach(x => { if (x) out.push(String(x)); });
  if (a.C) out.push('מטפל: ' + a.C); if (a.to) out.push('מטפל: ' + a.to);
  [a.value, a.K, a.date].forEach(x => { if (x) out.push('תאריך: ' + dispDate(String(x))); });
  return out.join('\n');
}
function failKeep(it, why, conflict) {
  failsSet([...fails().filter(x => x.op !== it.op), { ...it, why, conflict: !!conflict, failAt: Date.now() }]);
  failReport({ op: it.op, action: it.action, label: FAIL_NAMES[it.action] || it.action, name: it.name || '', id: it.id || (it.args || {}).id || '', why, body: failText(it).slice(0, 3000) });
  toast((FAIL_NAMES[it.action] || 'השינוי') + (it.name ? ' של ' + it.name : '') + ' לא נשמר. הפרטים מחכים לך במסך "היום".', true);
}
function failReport(m) { store(FAILREP_KEY, [...(restore(FAILREP_KEY) || []), m].slice(-50)); if (!S.pumping) failFlush(); }
async function failFlush() {
  if (S.failBusy) return;
  S.failBusy = true;
  try { for (let l; (l = restore(FAILREP_KEY) || []).length;) { await call('saveFail', l[0]); store(FAILREP_KEY, (restore(FAILREP_KEY) || []).slice(1)); } }
  catch (e) { } // אין חיבור – יישלח בפעם הבאה
  finally { S.failBusy = false; }
}
function failTake(op, how) { const x = fails().find(y => y.op === op); if (x) { failsSet(fails().filter(y => y.op !== op)); failReport({ op, done: how }); } return x; }
function failCards() {
  return fails().map(x => { const noteCol = x.conflict && x.args.changes && x.args.changes.I; return `<div class="card" style="border-color:var(--danger)"><b>&#x26A0; ${esc(FAIL_NAMES[x.action] || x.action)}${x.name ? ' של ' + esc(x.name) : ''} – לא נשמר</b>
    <div class="muted">${esc(x.why)}</div><div class="notes" style="margin-top:6px;white-space:pre-wrap">${esc(failText(x))}</div>
    <div class="row" style="margin-top:8px">${noteCol ? '' : `<button class="btn" onclick="failRetry('${x.op}')">לשמור שוב</button>`}<button class="btn light" onclick="failCopy('${x.op}')">העתקת הטקסט</button>${x.id ? `<button class="btn light" onclick="failOpen('${x.op}')">פתיחת הכרטיס</button>` : ''}<button class="btn ghost" onclick="failDrop('${x.op}')">טיפלתי, להסיר</button></div></div>`; }).join('');
}
function failRetry(op) {
  const x = fails().find(y => y.op === op); if (!x) return;
  const { _op, ...args } = x.args; let ch = x.ch;
  if (x.action === 'update') {
    const r = S.rows.find(y => x.id && v(y, 'AO') === x.id) || (!x.id && rowByNum(x.row)); if (!r) return toast('הכרטיס לא נמצא. כדאי לרענן ולנסות שוב', true);
    const cs = {}; ch = {};
    for (const [c, y] of Object.entries(args.changes)) { const cur = r.values[ci(c)] || ''; if (x.conflict && !confirm(`${String(colName(c)).trim()}: בגיליון כתוב עכשיו "${cur || 'ריק'}".\nלהחליף ל"${y.value || 'ריק'}"?`)) return; cs[c] = { old: cur, value: y.value }; ch[c] = showVal(c, y.value); }
    args.changes = cs;
  }
  failTake(op, 'נשלח שוב');
  const n = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  outboxSet([...outbox(), { op: n, action: x.action, args: { ...args, _op: n }, at: Date.now(), msg: x.msg, id: x.id, row: x.row, fp: x.fp, ch, name: x.name, ...('cb' in x ? { cb: x.cb } : {}), ...('tp' in x ? { tp: x.tp } : {}) }]);
  buildRows(); render(); pump();
}
function failDrop(op) { if (!confirm('להסיר? מה שכתוב כאן לא יישמר.')) return; failTake(op, 'הוסר'); render(); setWho(false); }
function failOpen(op) { const x = fails().find(y => y.op === op), r = x && S.rows.find(y => v(y, 'AO') === x.id); if (r) openLead(r.row); else toast('הכרטיס לא נמצא. כדאי לרענן', true); }
async function failCopy(op) { const x = fails().find(y => y.op === op); try { await navigator.clipboard.writeText(failText(x)); toast('הטקסט הועתק'); } catch (e) { toast('ההעתקה לא הצליחה. אפשר לסמן את הטקסט ולהעתיק', true); } }
const showVal = (c, val) => ['J', 'K', 'L'].includes(c) && /^\d{4}-\d\d-\d\d$/.test(val) ? dispDate(val) : val;
/** עריכת שדות ברקע. changes = {עמודה: {old, value}} */
function bgUpdate(r, changes, msg, more) {
  const ch = {}; for (const [c, x] of Object.entries(changes)) ch[c] = showVal(c, x.value);
  bgWrite('update', { row: r.row, fp: r.fp, id: v(r, 'AO'), changes, ...(more || {}) }, msg, ch, undefined, r);
}
async function writeCall(action, args, okMsg) {
  busy(true);
  try {
    const res = await call(action, args);
    if (S.current) S.touchedId = S.currentId || S.current.row; // עבדו על הכרטיס – בסגירה נבדוק שיש תאריך חזרה
    (res.rows || []).forEach(patchRow);
    if (res.conflicts && res.conflicts.length) toast('חלק מהשדות שונו בינתיים בגליון ולא נשמרו: ' + res.conflicts.join(', ') + '. בדוק ונסה שוב.', true);
    else if (res.warnings && res.warnings.length) toast((okMsg ? okMsg + '. ' : '') + res.warnings.join('. '), true);
    else if (okMsg && !res.duplicates) toast(okMsg);
    return res;
  } catch (e) {
    toast(e.message || String(e), true);
    throw e;
  } finally { busy(false); }
}
function patchRow(p) {
  const i = p.row - S.data.firstRow;
  while (S.data.rows.length <= i) S.data.rows.push(new Array(NCOLS).fill(''));
  S.data.rows[i] = p.values;
  buildRows();
  saveCache();
}
/* עותק הנתונים בדפדפן: פתיחה מיידית, והנתונים העדכניים נטענים ברקע */
const CACHE_KEY = 'yaadim-leads-cache-v1';
const REFRESH_MS = 10 * 60 * 1000;
// יום וובינר, עד חצות: כל 5 דקות, כדי שנרשמים למעטפת יופיעו מהר (29.12.26)
const refreshMs = () => { const f = S.data && S.data.fast; return f && Date.now() >= f.from && Date.now() < f.till ? 5 * 60 * 1000 : REFRESH_MS; };
function store(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { } }
function restore(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
function saveCache() { if (S.data) store(CACHE_KEY, { data: S.data, at: S.loadedAt }); }
function setWho(updating) {
  const at = S.loadedAt ? new Date(S.loadedAt).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : '';
  const pend = outbox().length;
  const line = S.bgN ? '💾 שומר' + (S.bgN > 1 ? ' ' + S.bgN + ' שינויים' : '') + '…'
    : pend ? '<span style="color:var(--danger)">⚠ ' + pend + ' שינויים ממתינים לשליחה</span>'
    : fails().length ? '<span style="color:var(--danger);cursor:pointer" onclick="go(\'today\')">⚠ ' + fails().length + ' לא נשמרו</span>'
    : updating ? 'מתעדכן…' : at;
  document.getElementById('who').innerHTML = 'שלום ' + esc(S.data ? S.data.me : '') + '<br>' + (S.newVer && !S.bgN && !pend ? '<span style="cursor:pointer;text-decoration:underline" onclick="verReload()">גרסה חדשה – לעדכון</span>' : line);
  const bs = document.getElementById('bgSave');
  if (bs) { bs.style.display = S.bgN ? 'flex' : 'none'; document.getElementById('bgSaveT').textContent = 'שומר' + (S.bgN > 1 ? ' ' + S.bgN + ' שינויים' : '') + '…'; }
}
/** האם המשתמש באמצע הקלדה או עריכה – אז לא מרעננים כדי לא למחוק לו את מה שכתב. */
function isTyping() {
  if (S.recBusy || S.mic || S.dict || S.bgN || S.erOpen) return true; // באמצע הקלטה או העלאה – לא מרעננים את המסך
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
  return [...document.querySelectorAll('#panel textarea, #panel input, #main textarea, #main input:not([type=search])')]
    .some(el => el.classList.contains('changed') || (el.tagName === 'TEXTAREA' && el.value.trim() && !el.dataset.old));
}
async function reload(quiet) {
  if (S.bgN) return; // יש שמירות ברקע – נטען אחרי שיסתיימו
  if (!S.bgOffline && flushOutbox()) return; // קודם שולחים שינויים שנשארו בטלפון; הטעינה תבוא אחריהם
  if (!quiet && !S.data) document.getElementById('main').innerHTML = '<div class="card muted">טוען נתונים…</div>';
  if (S.data) setWho(true);
  try {
    S.data = await call('load');
    S.loadedAt = Date.now();
    buildRows();
    saveCache();
    setWho(false);
    if (!isTyping()) {
      render();
      if (S.currentId || S.current) reopenCurrent();
    }
    showSales();
    showMeetings();
    loadHours();
  } catch (e) {
    const msg = e.message || String(e);
    toast(msg, true);
    if (S.data) setWho(false);
    else document.getElementById('main').innerHTML = `<div class="card"><b>שגיאה בטעינה:</b> ${esc(heErr(msg))}<br><button class="btn" style="margin-top:8px" onclick="reload()">נסה שוב</button></div>`;
  }
}
function reopenCurrent() {
  const r = (S.currentId && S.rows.find(x => v(x, 'AO') === S.currentId)) || (S.current && rowByNum(S.current.row));
  if (r) openLead(r.row, true); else closeLead();
}
function startFromCache() {
  const c = restore(CACHE_KEY);
  if (!c || !c.data) return;
  S.data = c.data; S.loadedAt = c.at;
  buildRows(); render(); setWho(true);
}
function maybeRefresh() {
  if (document.visibilityState === 'visible' && (restore(FAILREP_KEY) || []).length) failFlush();
  if (document.visibilityState === 'visible' && !S.bgN && outbox().length) { flushOutbox(); return; }
  if (document.visibilityState === 'visible' && S.loadedAt && Date.now() - S.loadedAt > refreshMs() && !isTyping()) reload(true);
}
document.addEventListener('visibilitychange', maybeRefresh);
setInterval(maybeRefresh, 60 * 1000);

/* ---------- הודעה חגיגית על מכירות ---------- */
const SEEN_KEY = 'yaadim-seen-sales';
function showSales() {
  const seen = restore(SEEN_KEY) || [];
  const recent = (S.data.sales || []).filter(s => !seen.includes(s.id + s.ts) && Date.now() - new Date(s.ts).getTime() < 14 * 86400000);
  if (!recent.length) return;
  const box = document.getElementById('celebrate');
  box.innerHTML = `<div class="boom">&#x1F389;</div>` + recent.slice(0, 5).map(s =>
    `<div class="sale-line"><b>${esc(s.verb)} ${esc(s.label)}!</b> ${esc(s.name)}<div class="muted">נסגר ע"י ${esc(s.by)} · ${new Date(s.ts).toLocaleDateString('he-IL')}</div></div>`).join('') +
    `<button class="btn" style="margin-top:10px" onclick="closeSales()">יש! &#x1F44F;</button>`;
  box.dataset.ids = JSON.stringify(recent.map(s => s.id + s.ts));
  box.classList.add('open');
}
function closeSales() {
  const box = document.getElementById('celebrate');
  const seen = restore(SEEN_KEY) || [];
  const ids = JSON.parse(box.dataset.ids || '[]');
  store(SEEN_KEY, seen.concat(ids).slice(-200));
  box.classList.remove('open');
  if (ids.length) call('seen', { kind: 'sales', ids }).catch(() => {}); // משותף לכל המכשירים
}

/* ---------- עיבוד שורות ---------- */
function parseDate(s) {
  const m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
}
function today0() { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function toIso(disp) { const d = parseDate(disp); return d ? iso(d) : ''; }

function buildRows() {
  applyPending(); // שינויים שעוד ממתינים בתור – כדי שליד שנדחה ייעלם מהמסך מיד (14.12.26)
  const t = today0().getTime();
  S.rows = S.data.rows.map((values, i) => {
    const r = { row: S.data.firstRow + i, values };
    if (!values.slice(0, 12).some(x => String(x).trim())) { r.empty = true; return r; }
    r.isLead = v(r, 'G').startsWith('ליד');
    r.isService = v(r, 'G') === SERVICE; // פניית שירות: מתנהגת כמו ליד במסך היום, לא נספרת בדשבורד
    r.follow = r.isLead || r.isService;
    r.active = v(r, 'H') === 'פעיל';
    const k = v(r, 'K'), kd = parseDate(k);
    r.kTime = kd ? kd.getTime() : null;
    r.due = k === 'מלאי' ? 'stock' : !kd ? (k ? 'other' : 'none') : !r.active ? 'closed' : r.kTime < t ? 'overdue' : r.kTime === t ? 'today' : 'future';
    r.never = r.isLead && r.active && neverContacted(values[8]); // אף אחד עוד לא דיבר איתו
    // ברשימת "עוד לא דיברו איתם" – רק אם אין תאריך חזרה (תאריך עתידי / היום / באיחור / מלאי – מופיע במקום שלו)
    r.fresh = r.never && (r.due === 'none' || r.due === 'other');
    // נרשמי וובינר (24.12.26): קבוצה נפרדת, לפי הזמן הפנוי. webReg = נפתח מההרשמה ועוד לא דיברו איתו ולא קבעו לו חזרה
    r.webTag = r.isLead && r.active ? webTagOf(values[8]) : '';
    r.webOnly = !!r.webTag && v(r, 'AE') === 'וובינר' && webUntouched(values[8]); // לא נספר בסטטיסטיקות
    // מי שנפתח מההרשמה נשאר בקבוצה גם אחרי שיחה ותאריך חזרה, עד סוף יום הוובינר (בקשת נריה, אישור שמואל 27.12.26). מלאי – יוצא.
    // אחרי הוובינר עובר לרגילים רק מי שיש אצלו סיכום שיחה; "לא ענה" או "לא יכול לדבר" – נשאר בקבוצה (שמואל 27.12.26)
    r.webMine = r.webOnly || (!!r.webTag && v(r, 'AE') === 'וובינר' && v(r, 'AG').trim() === r.webTag);
    r.webTalked = r.webMine && webHasTalk(values[8]);
    r.webReg = r.webMine && r.due !== 'stock' && (!r.webTalked || webDayOf(r.webTag) >= t);
    if (r.webReg) r.fresh = false;
    // CRM (14.12.26): הקשר האחרון לפי ההערות (ואם אין – J); ליד פעיל בלי קשר 7 ימים ומעלה = "לא דיברו שבוע"
    r.lastTouch = lastTouch(values[8], values[9]);
    r.stale = r.isLead && r.active && !!r.lastTouch && t - r.lastTouch >= STALE_DAYS * 86400000 && !r.webOnly;
    // נריה רואה מהרכישות רק פגישות (לא לקוחות ליווי/צמיחה) – בתצוגה בלבד; השכר והדשבורד מחושבים מכל השורות
    r.hidden = S.data.me === 'נריה' && !r.follow && v(r, 'G') !== 'רכש פגישה';
    r.fp = fpOf(values);
    r.search = (values[0] + ' ' + values[1] + ' ' + values[3] + ' ' + values[4] + ' ' + values[5] + ' ' + values[8]).toLowerCase();
    return r;
  }).filter(r => !r.empty);
}
const SERVICE = 'פניית שירות';
const openLeads = () => S.rows.filter(r => r.isLead && r.active);
/** מסך היום: לידים ופניות שירות פתוחים */
const openWork = () => S.rows.filter(r => r.follow && r.active);
/** ליד שעוד לא דיברו איתו: אין בסיכום אף שורה של אדם. נחשבות "לא קשר" רק שורות של מערכות ייבוא
 *  (ManyChat, וובינר וכד') ושורות מערכת בסוגריים כמו "[הועבר לטיפול …]". */
const IMPORT_AUTHORS = ['ManyChat', 'וובינר', 'ייבוא', 'טופס', 'אתר', 'קלוד'];
function neverContacted(notes) {
  return String(notes || '').split('\n').map(x => x.trim()).filter(Boolean).every(line => {
    const m = line.match(/^\d{1,2}[./]\d{1,2}[./]\d{2,4}\s+([^:]{1,30}):\s*(.*)$/);
    if (!m) return false;
    const who = m[1].trim(), text = m[2].trim();
    if (IMPORT_AUTHORS.some(a => who.startsWith(a))) return true;
    return /^\[[^\]]*\]$/.test(text); // שורת מערכת בלבד, למשל העברה בין מטפלים
  });
}
/** "נרשם לוובינר <שם>" מההערות → שם הוובינר, אחרת '' */
function webTagOf(notes) { const m = String(notes || '').match(/וובינר: נרשם לוובינר ([^\n,]+)/); return m ? m[1].trim() : ''; }
/** "וובינר עסקים קטנים 4.1.27" → היום של הוובינר; בלי תאריך בשם → 0 */
function webDayOf(tag) { const m = String(tag).match(/(\d{1,2})[.\/](\d{1,2})[.\/](\d{4}|\d{2})(?!\d)/); return m ? new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], m[2] - 1, +m[1]).getTime() : 0; }
/** יש סיכום שיחה: סיכום הקלטה, או הערה כתובה של אדם (4 מילים ומעלה) שאינה "לא ענה / לא יכול לדבר / לחזור אליו" */
function webHasTalk(notes) {
  return String(notes || '').split('\n').some(l => {
    const m = l.trim().match(/^\d{1,2}[./]\d{1,2}[./]\d{2,4}\s+([^:]{1,30}):\s*(.*)$/);
    if (!m || m[1].trim() === 'וובינר') return false;
    if (/^\[סיכום (הקלטה|שיחה)/.test(m[2])) return true;
    const x = m[2].replace(/\[[^\]]*\]/g, '').trim();
    return x.split(/\s+/).length >= 4 && !/^\[לא ענה/.test(m[2]) && !/לא (ענה|ענתה|עונה|יכול|יכולה|יכל|יכלה|פנוי|פנויה|זמין|זמינה)(?=\s|$|[,.])|^לחזור/.test(x);
  });
}
/** סדר הקבוצה: מי שצריך לחזור אליו היום או באיחור, אחר כך מי שעוד לא דיברו איתו, ובסוף חזרות עתידיות */
function webSort(rows) {
  const g = r => r.due === 'overdue' || r.due === 'today' ? 0 : r.due === 'future' ? 2 : 1;
  return manualSort(rows).sort((a, b) => g(a) - g(b) || (g(a) === 1 ? 0 : byDue(a, b)));
}
/** אף אחד לא דיבר איתו: רק שורות ייבוא או "לא ענה" – זהה ל-webRegUntouched_ בשרת */
function webUntouched(notes) {
  return String(notes || '').split('\n').map(x => x.trim()).filter(Boolean).every(l => {
    const m = l.match(/^\d{1,2}[./]\d{1,2}[./]\d{2,4}\s+([^:]{1,30}):\s*(.*)$/);
    return !!m && (m[1].trim() === 'וובינר' || /^\[לא ענה[^\]]*\]$/.test(m[2].trim()));
  });
}
const webBadge = r => r.webTag ? `<span class="badge purple">&#x1F3A5; נרשם ל${esc(r.webTag)}</span>${v(r, 'A').startsWith('שם לא ידוע') ? '<span class="badge orange">מ-WhatsApp, לשאול מה השם</span>' : ''}${v(r, 'I').includes('היה ליד בעבר') ? '<span class="badge orange">&#x21A9; היה ליד בעבר</span>' : ''}` : '';
const byDue = (a, b) => (a.kTime ?? 9e15) - (b.kTime ?? 9e15);

/* ---------- ניווט (כולל כפתור "חזרה" של המכשיר באפליקציה המותקנת) ---------- */
function go(view, fromHistory) {
  if (window.PWA && !fromHistory && view !== S.view) history.pushState({ view }, '');
  S.view = view; S.limit = 100; render(); window.scrollTo(0, 0);
}
if (window.PWA) {
  history.replaceState({ view: 'today' }, '');
  window.addEventListener('popstate', e => {
    if (S.current) { closeLead(true); return; }
    go((e.state && e.state.view) || 'today', true);
  });
}

/* חיוג: באפליקציה המותקנת הקישור עובד רגיל; בקישור הישן (בתוך המסגרת של גוגל) פותחים בחלון חדש, אחרת הטלפון חוסם */
function dial(a) {
  if (window.PWA) return true;
  window.open(a.getAttribute('href'), '_blank');
  return false;
}

/* כפתור "חזרה" בקישור הישן: דרך מנגנון ההיסטוריה של Apps Script */
if (!window.PWA && window.google && google.script && google.script.history) {
  google.script.history.setChangeHandler(e => {
    if (S.current && !(e.state && e.state.lead)) closeLead(true);
  });
}
function gasPush(lead) {
  if (!window.PWA && window.google && google.script && google.script.history) google.script.history.push({ lead }, {}, '');
}

/* ---------- טיוטות: מה שמוקלד נשמר במכשיר עד ששומרים, גם אם הדף נטען מחדש ---------- */
const DRAFT_KEY = 'yaadim-drafts';
function draftKey(el) { return (S.currentId || 'new') + ':' + el.id; }
function saveDraft(el) {
  if (el.type === 'file') return;
  const d = restore(DRAFT_KEY) || {};
  if (el.value.trim()) d[draftKey(el)] = el.value; else delete d[draftKey(el)];
  store(DRAFT_KEY, d);
}
function restoreDrafts(root) {
  const d = restore(DRAFT_KEY) || {};
  // נריה 16.12.26: שדה קובץ (העלאת הקלטה) נשמר כטיוטה, והשחזור שלו זרק שגיאה – שדות קובץ לא נכנסים לטיוטות
  root.querySelectorAll('textarea[id], input[id]:not([type=date]):not([type=time]):not([type=checkbox]):not([type=file])').forEach(el => {
    if (d[draftKey(el)] && !el.value) { el.value = d[draftKey(el)]; el.classList.add('changed'); }
    el.addEventListener('input', () => saveDraft(el));
  });
}
function clearDrafts(prefix) {
  const d = restore(DRAFT_KEY) || {};
  Object.keys(d).filter(k => k.startsWith(prefix + ':')).forEach(k => delete d[k]);
  store(DRAFT_KEY, d);
}
function render() {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === S.view));
  renderTodayIcon();
  const nc = document.getElementById('navClients'); if (nc) nc.style.display = S.data && S.data.canClients ? '' : 'none';
  const ns = document.getElementById('navSalary'); if (ns) ns.style.display = S.data && S.data.canSalary && !S.data.canClients ? '' : 'none';
  if (!S.data) return;
  const m = document.getElementById('main');
  if (S.view === 'clients' && !S.data.canClients) S.view = 'today';
  if (S.view === 'salary' && !S.data.canSalary) S.view = 'today';
  if (S.view === 'svc' && !S.data.canClients) S.view = 'today';
  if (S.view === 'dayrep' && !DAYREP_VIEWERS.includes(S.data.me)) S.view = 'today';
  m.innerHTML = S.view === 'dayrep' ? viewDayRep() : S.view === 'today' ? viewToday() : S.view === 'all' ? viewAll() : S.view === 'dash' ? viewDash() : S.view === 'clients' ? viewClients() : S.view === 'salary' ? viewSalary() : S.view === 'svc' && S.data.canClients ? viewSvc() : viewNew();
  if (S.view === 'new') restoreDrafts(m);
  if (S.view === 'today') initSortable();
}

/* ---------- רכיבים ---------- */
/** מחרוזת בטוחה בתוך onclick="..." (15.12.26: מייל מטופס ציבורי עם ' יכול היה להריץ קוד) */
function jsq(s) { return esc(JSON.stringify(String(s ?? ''))); }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function waPhone(p) { const d = String(p).replace(/\D/g, ''); return d.startsWith('0') ? '972' + d.slice(1) : d; }
/* WhatsApp Business (שמואל, 30.11.26): אצל נריה, באנדרואיד, כל קישורי הוואטסאפ נפתחים ב-WhatsApp Business (הוואטסאפ של יעדים),
 * ולא בוואטסאפ הפרטי שלו. אצל כל השאר – הקישור הרגיל. */
const WA_BUSINESS_USERS = ['נריה', 'שמואל']; // שמואל נוסף 30.11.26
function waBiz() { return !!(S.data && WA_BUSINESS_USERS.includes(S.data.me) && /Android/i.test(navigator.userAgent)); }
function waUrl(phone, text) {
  const p = waPhone(phone), t = text ? '&text=' + encodeURIComponent(text) : '';
  if (waBiz()) return 'intent://send/?phone=' + p + t + '#Intent;scheme=whatsapp;package=com.whatsapp.w4b;end';
  return text ? 'https://api.whatsapp.com/send?phone=' + p + t : 'https://wa.me/' + p;
}
/** מאפייני href/target לכפתור וואטסאפ בלי טקסט */
function waAttrs(phone) { return waBiz() ? `href="${waUrl(phone)}"` : `href="${waUrl(phone)}" target="_blank"`; }
function dueBadge(r) {
  if (r.due === 'overdue') return `<span class="badge red">באיחור · ${esc(v(r, 'K'))}</span>`;
  if (r.due === 'today') return '<span class="badge today">היום</span>';
  if (r.due === 'stock') return '<span class="badge gray">מלאי</span>';
  if (r.due === 'future') return `<span class="badge">${esc(v(r, 'K'))}</span>`;
  if (r.due === 'closed') return `<span class="badge gray">חזרה: ${esc(v(r, 'K'))}</span>`;
  if (r.follow && r.active) return '<span class="badge gray">אין תאריך חזרה</span>';
  return '';
}
const freshBadge = r => r.fresh ? '<span class="badge purple">&#x1F44B; עוד לא דיברו איתו</span>' : '';
function statusBadge(r) {
  const h = v(r, 'H');
  const cls = h === 'פעיל' ? 'green' : h === 'נמכר' ? '' : 'gray';
  return `<span class="badge ${cls}">${esc(h || '—')}</span>`;
}
/** שעת ההרשמה בדף המעטפת והמקור, ביומיים שאחריה (שריה כלף דרך שמואל, 29-30.12.26: מי נרשם עד חצות ומאיפה). השמות בעברית נכתבים להערה בשרת – ENV_SOURCES */
function envBadge(r) {
  const m = [...v(r, 'I').matchAll(/בדף מעטפת צמיחה(?: \((?:מקור: )?(.*?)\))?(?:,| ב-).*?(\d\d)\.(\d\d)\.(\d\d) בשעה (\d\d:\d\d)/g)].pop();
  if (!m || !r.active || today0() - new Date(2000 + +m[4], m[3] - 1, +m[2]) > 2 * 86400000) return '';
  return `<span class="badge purple">&#x1F4DD; נרשם למעטפת ${m[2]}/${m[3]} בשעה ${m[5]}</span>${m[1] ? `<span class="badge purple">מקור: ${esc(m[1])}</span>` : ''}`;
}
function leadItem(r) {
  const phone = v(r, 'E');
  const cls = isDueNow(r) ? 'now' : r.fresh || (r.webReg && r.due !== 'overdue' && r.due !== 'today') ? 'fresh' : r.active && (r.due === 'overdue' || r.due === 'today') ? r.due : '';
  return `<div class="card lead ${cls}" data-id="${esc(v(r, 'AO'))}" onclick="openLead(${r.row})">
    <div class="main">
      <div class="name">${esc(v(r, 'A') || '(ללא שם)')}</div>
      <div class="sub">${esc(v(r, 'G'))} · ${esc(v(r, 'C'))}</div>
      <div>${r.isService ? '<span class="badge orange">&#x1F6CE; פניית שירות</span>' : ''}${r.isLead && r.active && String(v(r, 'I')).includes('[נשלח קישור לקביעת פגישה') ? '<span class="badge orange">&#x1F4C5; נשלח קישור – הלקוח עוד לא קבע</span>' : ''}${envBadge(r)}${freshBadge(r)}${webBadge(r)}${statusBadge(r)}${r.webReg && r.kTime === null ? '' : dueBadge(r)}${cbBadge(r)}${r.active ? tempBadge(r) : ''}${staleBadge(r)}</div>
    </div>
    <div class="acts" onclick="event.stopPropagation()">
      ${phone ? `<a class="icon ph" href="tel:${esc(phone)}" onclick="return dial(this)" title="חיוג">${ICON.phone}</a>
      <a class="icon wa" ${waAttrs(phone)} title="וואטסאפ">${ICON.wa}</a>` : ''}
    </div>
  </div>`;
}
function list(rows) {
  if (!rows.length) return '<div class="card muted">אין שורות להצגה.</div>';
  const shown = rows.slice(0, S.limit).map(leadItem).join('');
  const more = rows.length > S.limit ? `<button class="btn light more" onclick="S.limit+=100;render()">הצג עוד (${rows.length - S.limit})</button>` : '';
  return shown + more;
}

/* ---------- מסך היום: סדר ידני אישי בלחיצה ארוכה וגרירה ---------- */
/** לידים שסידרתם ידנית לפי הסדר שלכם; לידים חדשים שעוד לא סודרו מופיעים לפניהם לפי תאריך חזרה */
function manualSort(rows) {
  const order = (S.data && S.data.order) || [];
  if (!order.length) return rows.sort(byDue);
  const idx = {}; order.forEach((id, i) => idx[id] = i);
  return rows.sort((a, b) => ((idx[v(a, 'AO')] ?? -1) - (idx[v(b, 'AO')] ?? -1)) || byDue(a, b));
}
function sortList(rows) {
  if (!rows.length) return '<div class="card muted">אין שורות להצגה.</div>';
  return `<div class="sortable">${rows.map(leadItem).join('')}</div>`;
}
function initSortable() {
  if (!window.Sortable) return;
  document.querySelectorAll('#main .sortable').forEach(el => Sortable.create(el, {
    animation: 150, delay: 400, delayOnTouchOnly: true, touchStartThreshold: 10, forceFallback: false, filter: '.acts', preventOnFilter: false, onEnd: saveOrder
  }));
}
function saveOrder() {
  const shown = [...document.querySelectorAll('#main .sortable .lead[data-id]')].map(el => el.dataset.id);
  const rest = ((S.data && S.data.order) || []).filter(id => !shown.includes(id));
  S.data.order = shown.concat(rest);
  saveCache();
  clearTimeout(S.orderT);
  S.orderT = setTimeout(() => call('setOrder', { ids: S.data.order }).then(() => toast('הסדר נשמר')).catch(e => toast(e.message || String(e), true)), 800);
}
function jumpTo(id) { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
function viewToday() {
  // CRM (14.12.26): הגיע זמן החזרה שהבטחת → למעלה, בקבוצה נפרדת (לא מופיע שוב בשאר הקבוצות)
  const nowRows = dueNowRows(), nowSet = new Set(nowRows.map(r => r.row));
  S.nowSig = nowRows.map(r => r.row).join(',');
  const mineAll = openWork().filter(r => v(r, 'C') === S.data.me);
  const mine = mineAll.filter(r => !nowSet.has(r.row));
  // לידים שעוד לא דיברו איתם – למעלה, ובנפרד (לא מופיעים שוב בשאר הקבוצות)
  const fresh = manualSort(mine.filter(r => r.fresh));
  const web = webSort(mine.filter(r => r.webReg)), webDue = web.filter(r => r.due === 'overdue' || r.due === 'today').length; // נרשמי הוובינר – בקבוצה משלהם
  const rest = mine.filter(r => !r.fresh && !r.webReg);
  const over = manualSort(rest.filter(r => r.due === 'overdue'));
  const tod = manualSort(rest.filter(r => r.due === 'today'));
  const none = manualSort(rest.filter(r => r.due === 'none' || r.due === 'other'));
  const week = manualSort(rest.filter(r => r.due === 'future' && r.kTime <= addDays(today0(), 7).getTime()));
  const stock = rest.filter(r => r.due === 'stock').length;
  return `${S.data.canAssist ? asCard() : ''}<h2>היום של ${esc(S.data.me)}</h2>${clockCard()}
    <div class="stats">
      ${nowRows.length ? `<div class="stat red" onclick="jumpTo('sec-now')"><b>${nowRows.length}</b><span>עכשיו – לחזור</span></div>` : ''}
      <div class="stat orange" onclick="jumpTo('sec-today')"><b>${tod.length}</b><span>להיום</span></div>
      <div class="stat red" onclick="jumpTo('sec-over')"><b>${over.length}</b><span>באיחור</span></div>
      ${fresh.length ? `<div class="stat purple" onclick="jumpTo('sec-fresh')"><b>${fresh.length}</b><span>עוד לא דיברו</span></div>` : ''}
      ${web.length ? `<div class="stat purple" onclick="jumpTo('sec-web')"><b>${web.length}</b><span>נרשמו לוובינר</span></div>` : ''}
      <div class="stat" onclick="S.f.who='me';S.f.stage='leads';S.f.status='פעיל';S.f.due='';S.f.q='';go('all')"><b>${mineAll.filter(r => !r.webOnly).length}</b><span>לידים פתוחים שלי</span></div>
      <div class="stat" onclick="S.f.who='me';S.f.stage='leads';S.f.status='פעיל';S.f.due='stock';S.f.q='';go('all')"><b>${stock}</b><span>מלאי</span></div>
    </div>
    ${meetBanner()}${webNewCards()}${webAskCard()}${failCards()}${newLeadCards()}
    <div class="row" style="margin:0 0 10px">${DAYREP_VIEWERS.includes(S.data.me) ? `<button class="btn light" onclick="openDayRep()">&#x1F4CA; דוח יומי</button>` : ''}${S.data.canClients ? `<button class="btn light" onclick="openSvc()">&#x1F6CE; פניית שירות חדשה</button>` : ''}</div>
    <div class="muted" style="margin:-2px 2px 8px">לסידור ידני: לחיצה ארוכה על ליד וגרירה. הסדר נשמר לך בלבד.</div>
    ${nowRows.length ? `<h3 id="sec-now" class="nowh">&#x23F0; עכשיו – הבטחת לחזור (${nowRows.length})</h3><div class="nowgrp">${nowRows.map(leadItem).join('')}</div>` : ''}
    <h3 id="sec-today">להיום (${tod.length})</h3>${sortList(tod)}
    <h3 id="sec-over">באיחור (${over.length})</h3>${sortList(over)}
    ${fresh.length ? `<h3 id="sec-fresh">&#x1F44B; עוד לא דיברו איתם (${fresh.length})</h3>${sortList(fresh)}` : ''}
    ${web.length ? `<h3 id="sec-web">&#x1F3A5; נרשמו לוובינר (${web.length}${webDue ? ` · לחזור היום: ${webDue}` : ''})</h3>${sortList(web)}` : ''}
    <h3>ללא תאריך חזרה (${none.length})</h3>${sortList(none)}
    <h3>בשבוע הקרוב (${week.length})</h3>${sortList(week)}`;
}

/* וובינר חדש שהאפליקציה זיהתה לבד: שום נרשם לא נכנס לפני אישור של שמואל (27.12.26) */
function webNewCards() {
  S.webW = S.webW || {};
  return (S.data.webNew || []).map((x, i) => {
    const w = S.webW[x.id] = S.webW[x.id] || { date: x.date, time: x.time };
    return `<div class="card" style="border-color:var(--amber)"><b>&#x1F3A5; וובינר חדש: ${esc(x.name.replace(/^וובינר\s+/, ''))}</b>
      <div style="margin:4px 0">${x.n === 1 ? 'נרשם אחד' : x.n + ' נרשמים'} עד עכשיו. להכניס אותם, ואת מי שיירשם בהמשך, ללידים של נריה?</div>
      ${x.why ? `<div class="muted">${esc(x.why)}</div>` : ''}
      <div class="grid2"><div><label>תאריך הוובינר</label><input type="date" value="${esc(w.date)}" min="${isoToday()}" onchange="S.webW[S.data.webNew[${i}].id].date=this.value"></div>
      <div><label>שעה</label><input type="time" value="${esc(w.time)}" onchange="S.webW[S.data.webNew[${i}].id].time=this.value"></div></div>
      <div class="row" style="margin-top:8px"><button class="btn" onclick="webNewDo(${i},'ok')">לאשר</button><button class="btn light" onclick="webNewDo(${i},'no')">לא רלוונטי</button></div></div>`;
  }).join('');
}
async function webNewDo(i, how) {
  const x = S.data.webNew[i], w = S.webW[x.id];
  if (how === 'ok' && (!w.date || !w.time)) return toast('חסר תאריך או שעה', true);
  if (how === 'no' && !confirm('לא להכניס נרשמים מ"' + x.name + '"?')) return;
  busy(true);
  try { await call('webReg', { neu: how, id: x.id, date: w.date, time: w.time }); S.data.webNew = S.data.webNew.filter(y => y.id !== x.id); saveCache(); toast(how === 'ok' ? 'אושר. הנרשמים ייכנסו תוך רבע שעה' : 'הוסר'); render(); }
  catch (e) { toast(e.message || String(e), true); } finally { busy(false); }
}
/* נרשמי וובינר אחרי הוובינר: שאלה לשמואל. שום דבר לא נמחק בלי אישור (24.12.26) */
function webAskCard() {
  const q = S.data.webAsk; if (!q) return '';
  const L = S.webAsk;
  return `<div class="card" style="border-color:var(--amber)"><b>&#x1F3A5; ${esc(q.label)} עבר. למחוק את הנרשמים שלא דיברו איתם?</b>
    ${!L ? '<div class="row" style="margin-top:8px"><button class="btn" onclick="webAskLoad()">הצג רשימה</button></div>'
    : !L.length ? '<div class="muted">אין את מי למחוק</div><div class="row" style="margin-top:8px"><button class="btn light" onclick="webAskDo(\'keep\')">סגירה</button></div>'
    : `<div class="muted" style="margin:6px 0">${L.map(x => esc(x[1])).join(' · ')}</div><div class="row"><button class="btn danger" onclick="webAskDo('do')">למחוק ${L.length}</button><button class="btn light" onclick="webAskDo('keep')">להשאיר את כולם</button></div>`}</div>`;
}
async function webAskLoad() { busy(true); try { S.webAsk = (await call('webReg', { clean: 'dry', key: S.data.webAsk.key })).rows; render(); } catch (e) { toast(e.message || String(e), true); } finally { busy(false); } }
async function webAskDo(how) {
  if (how === 'do' && !confirm('למחוק ' + S.webAsk.length + ' נרשמים? לפני המחיקה נשמר גיבוי.')) return;
  busy(true);
  try { const r = await call('webReg', { clean: how, key: S.data.webAsk.key, ids: (S.webAsk || []).map(x => x[0]) }); S.data.webAsk = null; S.webAsk = null; toast(how === 'do' ? 'נמחקו ' + r.n : 'נשארו כולם'); render(); if (how === 'do') reload(true); }
  catch (e) { toast(e.message || String(e), true); } finally { busy(false); }
}

/* ---------- כל השורות ---------- */
function filtered() {
  const f = S.f, me = S.data.me, t7 = addDays(today0(), 7).getTime();
  let rows = S.rows.filter(r => {
    if (r.hidden) return false;
    // חיפוש טקסט מחפש בכל השורות, בלי קשר לשאר המסננים
    if (f.q) { const q = f.q.toLowerCase(), qd = q.replace(/\D/g, ''); return r.search.includes(q) || (qd.length >= 4 && r.search.replace(/-/g, '').includes(qd)); }
    const c = v(r, 'C');
    if (f.who === 'me' && c !== me) return false;
    if (S.data.handlers.includes(f.who) && c !== f.who) return false;
    if (f.who === 'others' && S.data.handlers.includes(c)) return false;
    if (String(f.who).startsWith('adv:') && c !== f.who.slice(4)) return false;
    if (f.stage === 'leads' && !r.follow) return false;
    if (f.stage === 'buys' && r.follow) return false;
    if (f.stage && !['leads', 'buys'].includes(f.stage) && v(r, 'G') !== f.stage) return false;
    if (f.status && v(r, 'H') !== f.status) return false;
    if (f.due === 'late' && r.due !== 'overdue') return false;
    if (f.due === 'today' && r.due !== 'today') return false;
    if (f.due === 'week' && !(r.due === 'future' && r.kTime <= t7)) return false;
    if (f.due === 'none' && r.due !== 'none') return false;
    if (f.due === 'stock' && r.due !== 'stock') return false;
    if (f.due === 'fresh' && !r.fresh) return false;
    if (f.due === 'web' && !r.webTag) return false;
    if (f.due === 'stale' && !r.stale) return false;
    if (f.temp && (!r.isLead || tempOf(r) !== f.temp)) return false; // חם / פושר / קר (14.12.26)
    return true;
  });
  if (f.status === 'פעיל') rows.sort(byDue);
  else rows.sort((a, b) => (parseDate(v(b, 'J')) || 0) - (parseDate(v(a, 'J')) || 0));
  return rows;
}
function viewAll() {
  const f = S.f, L = S.data.lists;
  const advisors = [...new Set([...(L.C || []), ...S.rows.map(r => v(r, 'C'))])].filter(c => c && !S.data.handlers.includes(c));
  const advOn = f.who === 'others' || String(f.who).startsWith('adv:');
  const whoChips = [['me', 'שלי'], ...S.data.handlers.filter(h => h !== S.data.me).map(h => [h, h])]
    .map(([k, t]) => `<button class="chip ${f.who === k ? 'on' : ''}" onclick="setF('who','${k}')">${esc(t)}</button>`).join('') +
    `<select class="chip ${advOn ? 'on' : ''}" style="width:auto" onchange="setF('who',this.value)">
      <option value="" ${advOn ? '' : 'selected'} disabled>יועצים אחרים ▾</option>
      <option value="others" ${f.who === 'others' ? 'selected' : ''}>כל היועצים האחרים</option>
      ${advisors.map(a => `<option value="adv:${esc(a)}" ${f.who === 'adv:' + a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
    </select>` +
    `<button class="chip ${f.who === '' ? 'on' : ''}" onclick="setF('who','')">כולם</button>`;
  const opt = (val, t, cur) => `<option value="${esc(val)}" ${cur === val ? 'selected' : ''}>${esc(t)}</option>`;
  const statuses = [...new Set([...(L.H || []), ...S.rows.map(r => r.values[7])].map(s => String(s).trim()))].filter(Boolean);
  const rows = filtered();
  return `<h2>כל השורות</h2>
    <div class="chips">${whoChips}</div>
    <div class="chips">${[['', 'הכל'], ...TEMPS.map(x => [x, x])].map(([k, t]) => `<button class="chip ${(f.temp || '') === k ? 'on' : ''}" onclick="setF('temp','${k}')">${t}</button>`).join('')}</div>
    <div class="filters">
      <select onchange="setF('stage',this.value)">${opt('', 'כל השלבים', f.stage)}${opt('leads', 'לידים ופניות שירות', f.stage)}${opt('buys', 'רכישות בלבד', f.stage)}${(L.G || []).map(g => opt(g, g, f.stage)).join('')}</select>
      <select onchange="setF('status',this.value)">${opt('', 'כל המצבים', f.status)}${statuses.map(s => opt(s, s, f.status)).join('')}</select>
      <select onchange="setF('due',this.value)">${opt('', 'כל תאריכי החזרה', f.due)}${opt('late', 'באיחור', f.due)}${opt('today', 'היום', f.due)}${opt('week', 'בשבוע הקרוב', f.due)}${opt('none', 'ללא תאריך', f.due)}${opt('stock', 'מלאי', f.due)}${opt('fresh', 'עוד לא דיברו איתם', f.due)}${opt('web', 'נרשמו לוובינר', f.due)}${opt('stale', 'לא דיברו שבוע', f.due)}</select>
      <input type="search" placeholder="חיפוש: שם, טלפון, מייל, הערות" value="${esc(f.q)}" oninput="S.f.q=this.value;clearTimeout(S.qt);S.qt=setTimeout(()=>{S.limit=100;document.getElementById('res').innerHTML=resList()},250)">
    </div>
    <div id="res">${resList(rows)}</div>`;
}
function resList(rows) { rows = rows || filtered(); return `<div class="muted" style="margin:0 2px 6px">${rows.length} שורות</div>` + list(rows); }
function setF(k, val) {
  S.f[k] = val; S.limit = 100;
  // יועצים מופיעים בעיקר בשורות רכש, ולכן בבחירת יועץ מציגים את כל השלבים
  if (k === 'who' && (val === 'others' || String(val).startsWith('adv:')) && S.f.stage === 'leads') S.f.stage = '';
  render();
}

/* ---------- דשבורד ---------- */
const productName = g => String(g).replace(/^(ליד|רכש)\s+/, '').replace('צמיחה עסקית', 'מעטפת צמיחה עסקית');
const ym = d => d ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') : '';
const ymLabel = k => k.slice(5) + '/' + k.slice(0, 4);
function phonesOf(r) { return [v(r, 'E'), v(r, 'F')].map(x => x.replace(/\D/g, '')).filter(x => x.length >= 9 && !/^0+$/.test(x)); }
function realMail(r) { const e = v(r, 'D').toLowerCase(); return e.includes('@') ? e : ''; }
function sameClient(a, b) {
  const pa = phonesOf(a), pb = phonesOf(b), ea = realMail(a);
  return (pa.length && pb.some(x => pa.includes(x))) || (ea && ea === realMail(b));
}
/** מכירת ליווי שקדמה לה רכישת פגישה של אותו לקוח = שדרוג מפגישה לליווי */
function isUpgrade(r) {
  const j = parseDate(v(r, 'J'));
  return S.rows.some(x => v(x, 'G') === 'רכש פגישה' && sameClient(x, r) && (parseDate(v(x, 'J')) || 0) <= (j || 0));
}
function table(head, rows, opts) {
  opts = opts || {};
  const last = head.length - 1, totCol = head[last] === 'סה"כ';
  return `<div class="tablewrap"><table><tr>${head.map((h, j) => `<th class="${totCol && j === last ? 'tot' : ''}">${h}</th>`).join('')}</tr>${rows.map((r, i) =>
    `<tr${opts.totalLast && i === rows.length - 1 ? ' class="total"' : ''}>${r.map((c, j) => `<td class="${[(opts.cls && opts.cls[i] && c && j) ? opts.cls[i] : '', totCol && j === last ? 'tot' : ''].join(' ')}">${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
}
function viewDash() {
  const t = today0(), day = 86400000;
  const people = [...S.data.handlers];
  const cols = [...people, 'סה"כ'];
  const of = (rows, p) => p === 'סה"כ' ? rows : rows.filter(r => v(r, 'C') === p);
  const open = openLeads();
  const days = r => r.kTime === null ? null : Math.round((r.kTime - t.getTime()) / day);

  // 1. סיכום לידים פתוחים – הקטגוריות מכסות את כל הפתוחים, כך שהסה"כ תמיד מתאים
  const buckets = [
    ['באיחור', r => r.due === 'overdue', 'num-red'],
    ['היום', r => r.due === 'today', 'num-orange'],
    ['השבוע (1–7 ימים)', r => r.due === 'future' && days(r) <= 7, ''],
    ['החודש (8–30 ימים)', r => r.due === 'future' && days(r) > 7 && days(r) <= 30, ''],
    ['מעל חודש', r => r.due === 'future' && days(r) > 30, ''],
    ['ללא תאריך חזרה', r => r.due === 'none' || r.due === 'other', ''],
    ['מלאי', r => r.due === 'stock', '']
  ];
  const sumRows = buckets.map(([n, f]) => [n, ...cols.map(p => of(open, p).filter(f).length)]);
  sumRows.push(['<b>סה"כ לידים פתוחים</b>', ...cols.map(p => `<b>${of(open, p).length}</b>`)]);
  const summary = table(['סיכום לידים פתוחים', ...cols], sumRows, { totalLast: true, cls: buckets.map(b => b[2]) });

  // 2. לידים פתוחים לפי מוצר
  const products = [...new Set(open.map(r => productName(v(r, 'G'))))];
  const byProduct = table(['לידים פתוחים לפי מוצר', ...cols], products.map(pr => [esc(pr), ...cols.map(p => of(open, p).filter(r => productName(v(r, 'G')) === pr).length)]));

  // 3. מכירות לפי מוצר ואיש מכירות – חודש לבחירה (ברירת מחדל: החודש הנוכחי)
  const sold = S.rows.filter(r => r.isLead && v(r, 'H') === 'נמכר');
  const months = [...new Set([ym(t), ...sold.map(r => ym(parseDate(v(r, 'L')))).filter(Boolean)])].sort().reverse();
  const m = S.dashMonth || ym(t);
  const soldM = sold.filter(r => ym(parseDate(v(r, 'L'))) === m);
  const soldProducts = [...new Set(soldM.map(r => productName(v(r, 'G'))))];
  const salesRows = soldProducts.map(pr => [esc(pr), ...cols.map(p => of(soldM, p).filter(r => productName(v(r, 'G')) === pr).length)]);
  salesRows.push(['<b>סה"כ</b>', ...cols.map(p => `<b>${of(soldM, p).length}</b>`)]);
  const monthSel = `<select style="max-width:160px" onchange="S.dashMonth=this.value;render()">${months.map(k => `<option value="${k}" ${k === m ? 'selected' : ''}>${ymLabel(k)}</option>`).join('')}</select>`;
  const salesTable = `<div class="row" style="margin:14px 2px 6px"><h3 style="margin:0">מכירות לפי מוצר ואיש מכירות</h3>${monthSel}</div>` +
    (soldM.length ? table(['מוצר', ...cols], salesRows, { totalLast: true }) : '<div class="card muted">אין מכירות בחודש הזה</div>');

  // 4. בקרה חודשית – 6 החודשים האחרונים
  const buys = S.rows.filter(r => !r.isLead);
  const last6 = [...Array(6)].map((_, i) => ym(new Date(t.getFullYear(), t.getMonth() - i, 1)));
  const inM = (rows, k) => rows.filter(r => ym(parseDate(v(r, 'J'))) === k);
  const ctrl = last6.map(k => {
    const b = inM(buys, k);
    const acc = b.filter(r => /ליווי/.test(v(r, 'G')));
    return [ymLabel(k), inM(S.rows.filter(r => r.isLead && !r.webOnly), k).length, b.filter(r => v(r, 'G') === 'רכש פגישה').length,
      acc.length, b.filter(r => /צמיחה/.test(v(r, 'G'))).length, acc.filter(isUpgrade).length];
  });
  const control = table(['בקרה חודשית', 'לידים שהגיעו', 'פגישות שנמכרו', 'ליוויים שנמכרו', 'מעטפת צמיחה', 'שדרוגים מפגישה לליווי'], ctrl);

  // 5. אחוזי המרה
  const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '—';
  const meetLeads = S.rows.filter(r => v(r, 'G') === 'ליד פגישה' && !r.webOnly).length;
  const meetBuys = buys.filter(r => v(r, 'G') === 'רכש פגישה').length;
  const upgrades = buys.filter(r => /ליווי/.test(v(r, 'G')) && isUpgrade(r)).length;
  const conv = table(['אחוזי המרה (מתחילת הנתונים)', 'כמות', 'אחוז'], [
    ['ליד פגישה ← רכש פגישה', `${meetBuys} מתוך ${meetLeads}`, pct(meetBuys, meetLeads)],
    ['פגישה ← ליווי (שדרוג)', `${upgrades} מתוך ${meetBuys}`, pct(upgrades, meetBuys)]
  ]);


  const gap = '<div style="height:10px"></div>';
  return `<h2>דשבורד לידים</h2><div class="muted" style="margin:-4px 2px 8px">נכון ל־${new Date(S.loadedAt).toLocaleString('he-IL')}</div>
    ${summary}${gap}${byProduct}${salesTable}${gap}<h3>בקרה חודשית</h3>${control}${gap}${conv}${SOURCES_VIEWERS.includes(S.data.me) ? gap + sourcesTable() : ''}`;
}


/* ---------- מסך "לקוחות" (שמואל ואפרים): לקוחות פעילים, פגישות עתידיות ודשבורד לקוחות ---------- */
S.cf = { prod: '', adv: '', q: '', tab: 'list' };
const CLIENT_STAGES = ['רכש ליווי מקיף', 'רכש ליווי בסיסי', 'רכש צמיחה עסקית'];
const ACC_STAGES = ['רכש ליווי מקיף', 'רכש ליווי בסיסי'];
const isAcc = r => ACC_STAGES.includes(v(r, 'G'));
const money = n => '₪' + Math.round(n).toLocaleString('he-IL');
const num = x => { const n = Number(String(x || '').replace(/[^\d.-]/g, '')); return isNaN(n) ? 0 : n; };
function monthsSince(disp) {
  const d = parseDate(disp); if (!d) return '';
  const m = Math.max(0, Math.floor((today0() - d) / (30.44 * 86400000)));
  return m < 1 ? 'פחות מחודש' : m === 1 ? 'חודש' : m + ' חודשים';
}
function clientItem(r) {
  const phone = v(r, 'E'), O = v(r, 'O'), P = v(r, 'P');
  return `<div class="card lead" data-id="${esc(v(r, 'AO'))}" onclick="openLead(${r.row})">
    <div class="main">
      <div class="name">${esc(v(r, 'A') || '(ללא שם)')}</div>
      <div class="sub">${esc(productName(v(r, 'G')))} · יועץ: ${esc(v(r, 'C') || '—')}</div>
      <div><span class="badge">מ־${esc(v(r, 'J') || '—')}</span>${v(r, 'J') ? `<span class="badge gray">${monthsSince(v(r, 'J'))}</span>` : ''}${O ? `<span class="badge green">לקוח: ${esc(O)}</span>` : ''}${P ? `<span class="badge gray">ליועץ: ${esc(P)}</span>` : ''}</div>
    </div>
    <div class="acts" onclick="event.stopPropagation()">
      ${phone ? `<a class="icon ph" href="tel:${esc(phone)}" onclick="return dial(this)" title="חיוג">${ICON.phone}</a>
      <a class="icon wa" ${waAttrs(phone)} title="וואטסאפ">${ICON.wa}</a>` : ''}
    </div>
  </div>`;
}
function meetingItem(r) {
  const L = v(r, 'L'), d = parseDate(L), past = d && d < today0();
  const when = L ? `<span class="badge ${past ? 'red' : 'green'}">${past ? 'מועד עבר · ' : 'פגישה ב־'}${esc(L)}</span>` : '<span class="badge gray">אין עדיין מועד</span>';
  const phone = v(r, 'E');
  return `<div class="card lead" onclick="openLead(${r.row})">
    <div class="main"><div class="name">${esc(v(r, 'A') || '(ללא שם)')}</div>
      <div class="sub">שולם ב־${esc(v(r, 'J') || '—')} · ${esc(v(r, 'C') || '—')}${v(r, 'Q') ? ' · שולם: ' + esc(v(r, 'Q')) : ''}</div><div>${when}</div></div>
    <div class="acts" onclick="event.stopPropagation()">
      ${phone ? `<a class="icon ph" href="tel:${esc(phone)}" onclick="return dial(this)">${ICON.phone}</a>
      <a class="icon wa" ${waAttrs(phone)}>${ICON.wa}</a>` : ''}
    </div></div>`;
}
function setCF(k, val) { S.cf[k] = val; render(); }
function viewClients() {
  const f = S.cf;
  const active = S.rows.filter(r => r.active && CLIENT_STAGES.includes(v(r, 'G')));
  const meetings = S.rows.filter(r => r.active && v(r, 'G') === 'רכש פגישה')
    .sort((a, b) => (parseDate(v(a, 'L')) || 9e15) - (parseDate(v(b, 'L')) || 9e15));
  const tabs = `<div class="chips">
    <button class="chip ${f.tab === 'list' ? 'on' : ''}" onclick="setCF('tab','list')">רשימת לקוחות</button>
    <button class="chip ${f.tab === 'dash' ? 'on' : ''}" onclick="setCF('tab','dash')">דשבורד לקוחות</button>
    ${S.data.canSalary ? `<button class="chip ${f.tab === 'salary' ? 'on' : ''}" onclick="setCF('tab','salary')">שכר נריה</button>` : ''}</div>`;
  if (f.tab === 'salary') return `<h2>שכר נריה</h2>${tabs}${salaryBody()}`;
  if (f.tab === 'dash') return `<h2>דשבורד לקוחות</h2>${tabs}${clientsDash(active, meetings)}`;
  const advisors = [...new Set(active.map(r => v(r, 'C')).filter(Boolean))].sort();
  const opt = (val, t, cur) => `<option value="${esc(val)}" ${cur === val ? 'selected' : ''}>${esc(t)}</option>`;
  let rows = active.filter(r =>
    (!f.prod || v(r, 'G') === f.prod) && (!f.adv || v(r, 'C') === f.adv) &&
    (!f.q || r.search.includes(f.q.toLowerCase())));
  rows.sort((a, b) => productName(v(a, 'G')).localeCompare(productName(v(b, 'G'))) || (parseDate(v(a, 'J')) || 0) - (parseDate(v(b, 'J')) || 0));
  const meetRows = meetings.filter(r => (!f.adv || v(r, 'C') === f.adv) && (!f.q || r.search.includes(f.q.toLowerCase())));
  const acc = rows.filter(isAcc), growth = rows.filter(r => !isAcc(r));
  return `<h2>דשבורד לקוחות</h2>${tabs}
    <div class="chips">${[['', 'הכול'], ...CLIENT_STAGES.map(g => [g, productName(g)])].map(([k, t]) =>
      `<button class="chip ${f.prod === k ? 'on' : ''}" onclick="setCF('prod','${k}')">${esc(t)}</button>`).join('')}</div>
    <div class="filters">
      <select onchange="setCF('adv',this.value)">${opt('', 'כל היועצים', f.adv)}${advisors.map(a => opt(a, a, f.adv)).join('')}</select>
      <input type="search" placeholder="חיפוש לקוח" value="${esc(f.q)}" onchange="setCF('q',this.value)">
    </div>
    ${f.prod === 'רכש צמיחה עסקית' ? '' : `<h3>לקוחות בליווי (${acc.length})</h3>
    ${acc.length ? acc.map(clientItem).join('') : '<div class="card muted">אין לקוחות להצגה.</div>'}`}
    ${f.prod && f.prod !== 'רכש צמיחה עסקית' ? '' : `<h3>מעטפת צמיחה עסקית (${growth.length})</h3>
    ${growth.length ? growth.map(clientItem).join('') : '<div class="card muted">אין לקוחות להצגה.</div>'}`}
    ${f.prod ? '' : `<h3>פגישות עתידיות (${meetRows.length})</h3>${meetRows.length ? meetRows.map(meetingItem).join('') : '<div class="card muted">אין פגישות פתוחות.</div>'}`}`;
}
function clientsDash(active, meetings) {
  const t = today0(), thisM = ym(t), prevM = ym(new Date(t.getFullYear(), t.getMonth() - 1, 1));
  const all = S.rows.filter(r => CLIENT_STAGES.includes(v(r, 'G')));
  const accActive = active.filter(isAcc), growthActive = active.filter(r => !isAcc(r));
  const accAll = all.filter(isAcc);
  const joined = accAll.filter(r => ym(parseDate(v(r, 'J'))) === thisM);
  const ended = accAll.filter(r => v(r, 'H') === 'סיום' && ym(parseDate(v(r, 'L'))) === prevM);
  const endedAll = accAll.filter(r => v(r, 'H') === 'סיום' && num(v(r, 'AM')) > 0);
  const avgMonths = endedAll.length ? (endedAll.reduce((s, r) => s + num(v(r, 'AM')), 0) / endedAll.length / 30.44).toFixed(1) : '—';
  const income = accActive.reduce((s, r) => s + num(v(r, 'O')), 0);
  const toAdv = active.reduce((s, r) => s + num(v(r, 'P')), 0);
  const upcoming = meetings.filter(r => { const d = parseDate(v(r, 'L')); return d && d >= t; }).length;
  const summary = table(['מבט על', 'כמות / סכום'], [
    ['לקוחות פעילים בליווי', `<b>${accActive.length}</b>`],
    ['מעטפת צמיחה עסקית פעילים', `<b>${growthActive.length}</b>`],
    ['הצטרפו לליווי החודש', joined.length],
    ['סיימו ליווי בחודש הקודם (' + ymLabel(prevM) + ')', ended.length],
    ['ממוצע אורך ליווי (לקוחות שסיימו)', avgMonths + ' חודשים'],
    ['תשלום לקוחות בליווי (סכום עמודה O)', money(income)],
    ['תשלום ליועצים (סכום עמודה P)', money(toAdv)],
    ['פגישות עתידיות עם מועד', upcoming]
  ]);
  const cap = S.data.capacity;
  const capTable = cap ? `<h3>תפוסת יועצים</h3>` + table(cap[0].map(esc), cap.slice(1).map(r => r.map(esc))) : '';
  return `<div class="muted" style="margin:-4px 2px 8px">נכון ל־${new Date(S.loadedAt).toLocaleString('he-IL')}</div>
    ${summary}${capTable}`;
}


/* ---------- דוח יומי לנריה (20.12.26) – השרת: DayReport.js ---------- */
const DAYREP_VIEWERS = ['נריה', 'אפרים', 'שמואל', 'שריה'];
function openDayRep(date) { S.dayRep = { date: date || isoToday(), html: '', loading: true }; S.view = 'dayrep'; render(); loadDayRep(); }
function isoToday() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
async function loadDayRep() {
  const R = S.dayRep;
  try {
    if (!await clockFlushed()) throw new Error('השעה נרשמה בטלפון ותישלח כשתהיה קליטה. אחרי זה הדוח יחכה לך במסך "היום"');
    if (S.dn && S.dn.p) await S.dn.p;
    const r = await call('dayReport', { date: R.date }); if (S.dayRep !== R) return; R.html = r.html; }
  catch (e) { R.err = heErr(e.message || String(e)); }
  R.loading = false;
  const el = document.getElementById('drCard');
  if (S.view === 'dayrep') { if (el) { el.innerHTML = dayRepBody(); document.getElementById('drPdf').disabled = false; } else render(); } // בלי לצייר מחדש: אולי כותבים הערה
}
function dayRepBody() { const R = S.dayRep; return R.loading ? '<div class="muted" style="text-align:center;padding:30px">טוען את הדוח…</div>' : R.err ? `<div style="color:var(--danger)">${esc(R.err)}</div>` : R.html; }
/** דוח שמחכה לאישור של נריה (24.12.26). מחזיר תאריך או '' */
function repPend() { const r = S.hours && S.hours.canClock && S.hours.rep; return r && r.pend && r.pend >= iso(addDays(today0(), -1)) ? r.pend : ''; }
function viewDayRep() {
  const R = S.dayRep || {}, ask = repPend() && repPend() === R.date;
  return `<div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:nowrap">
      <button class="btn ghost" onclick="go('today')">&#x2192; חזרה</button>
      <input type="date" value="${esc(R.date)}" max="${isoToday()}" onchange="openDayRep(this.value)" style="max-width:170px;min-width:0;flex:1">
      <button class="btn teal" id="drPdf" onclick="dlDayRep()" ${R.loading ? 'disabled' : ''}>&#x2B07; הורדת PDF</button></div>
    ${ask ? `<div class="card" style="border-color:var(--teal)"><b style="font-size:18px">הדוח מוכן. לשלוח?</b>
      <div class="muted" style="margin:4px 0 10px">יישלח אליך, לאפרים ולשריה. אפשר להוסיף הערות למטה לפני השליחה.</div>
      <button class="btn" style="width:100%" onclick="repApprove()">אישור ושליחה</button>
      <button class="btn light" style="width:100%;margin-top:8px" onclick="go('today')">לא עכשיו</button></div>` : ''}
    <div class="card" id="drCard">${dayRepBody()}</div>
    ${ask && S.dn && S.dn.date === R.date ? dnCard() : ''}
    <div class="muted" style="margin:6px 2px">הדוח נשלח במייל לנריה, עם עותק לאפרים ולשריה, אחרי שנריה מאשר אותו בסוף היום. אם לא אישר, הוא נשלח לבד ב-19:00.</div>`;
}
async function dlDayRep() {
  const R = S.dayRep; busy(true, 'מכין PDF…');
  try {
    const r = await call('dayReport', { date: R.date, pdf: true });
    const bin = atob(r.pdf), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u8], { type: 'application/pdf' })); a.download = r.file;
    document.body.appendChild(a); a.click(); a.remove();
  } catch (e) { toast(e.message || String(e), true); } finally { busy(false); }
}

/* ---------- שעון נוכחות ושכר לנריה ---------- */
S.hours = null; S.salMonth = '';
async function loadHours() {
  if (!S.data || !S.data.canSalary) return;
  const n = S.clockN || 0;
  try { const h = await call('hours'); if (n !== (S.clockN || 0)) return loadHours(); // נלחץ שעון בזמן הטעינה – קוראים שוב
    S.hours = h; clockReplay(); dnSync(S.hours.dayNote); if (['today', 'salary', 'clients'].includes(S.view) && !isTyping()) render(); bonusPopup(); }
  catch (e) { }
}
function openShift() { return S.hours && S.hours.rows.filter(x => x.in && !x.out).pop(); }
function clockCard() {
  if (!S.hours || !S.hours.canClock) return '';
  const o = openShift(), rep = S.hours.rep || {}, pend = repPend();
  const box = (title, sub, btns, on) => `<div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap${on ? ';border-color:var(--teal)' : ''}">
    <div><b>${title}</b><div class="muted">${sub}</div></div><div class="row" style="margin:0;gap:8px;flex-wrap:nowrap">${btns}</div></div>`;
  const wait = pend ? `<div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-color:var(--amber)">
    <div><b>הדוח היומי מחכה לאישור שלך</b><div class="muted">${pend === isoToday() ? 'עוד לא נשלח' : 'של אתמול, עוד לא נשלח'}</div></div>
    <button class="btn" onclick="openDayRep('${pend}')">צפייה ואישור</button></div>` : '';
  const hhmm = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  const done = d => Math.round(S.hours.rows.filter(x => x.date === d && x.out).reduce((n, x) => n + x.hours, 0) * 60);
  if (!o && rep.brk) return box('בהפסקה מ־' + esc(rep.brk), '⏱ ' + hhmm(done(isoToday())) + ' שעות עד עכשיו',
    '<button class="btn" onclick="clockDo(\'in\')">חזרה מהפסקה</button><button class="btn light" onclick="clockOut()">סיום היום</button>') + dnCard();
  if (!o) return wait + box('שעון נוכחות', 'לא במשמרת', '<button class="btn" onclick="clockDo(\'in\')">כניסה</button>') + dnCard();
  const [h, m] = o.in.split(':').map(Number), st = new Date(o.date + 'T00:00'); st.setHours(h, m);
  const mins = Math.max(0, Math.round((Date.now() - st) / 60000)), before = done(o.date);
  return wait + box('במשמרת מ־' + esc(o.in), '⏱ ' + hhmm(mins + before) + ' שעות' + (before ? ' היום' : ''),
    '<button class="btn light" onclick="clockDo(\'break\')">הפסקה</button><button class="btn" onclick="clockOut()">יציאה</button>', true) + dnCard();
}
/* הערות כתובות לדוח היומי (22.12.26) – השרת: dayNote_ ב-DayReport.js. נשמר לבד; טיוטה שלא נשמרה נשארת בטלפון ונשלחת בפתיחה הבאה */
const DN_KEY = 'yaadim-daynote';
S.dn = null;
function dnSync(srv) {
  if (!srv) return;
  const draft = S.dn && S.dn.text !== S.dn.saved ? S.dn : restore(DN_KEY);
  if (draft && draft.text !== draft.saved && draft.date >= iso(addDays(today0(), -1))) { S.dn = Object.assign({ p: null, t: null }, draft);
    // טיוטה מיום קודם: נשמרת ליום שלה, ואז עוברים להערות של היום
    dnSave().then(() => { if (S.dn.date !== srv.date && S.dn.text === S.dn.saved) { S.dn = { date: srv.date, text: srv.text, saved: srv.text, p: null, t: null }; if (!isTyping()) render(); } });
    return; }
  if (S.dn && S.dn.p) return;
  S.dn = { date: srv.date, text: srv.text, saved: srv.text, p: null, t: null };
}
function dnState() {
  const N = S.dn;
  if (N.err) return '<span style="color:var(--danger)">עוד לא נשמר – אנסה שוב</span>';
  if (N.p || N.text !== N.saved) return 'שומר…';
  const rp = S.hours.rep || {};
  if (!openShift() && !rp.brk && rp.pend !== N.date && S.hours.rows.some(x => x.date === N.date && x.out)) return 'הדוח כבר נשלח. הערה חדשה תופיע בדוח באפליקציה, בלי מייל נוסף';
  return N.saved ? '&#x2713; נשמר' : 'נשמר לבד, ונכנס לדוח של היום';
}
function dnPaint() { const el = document.getElementById('dnState'); if (el && S.dn) el.innerHTML = dnState(); }
function dnCard() {
  if (!S.dn) return '';
  const td = iso(today0()); // האפליקציה נשארה פתוחה מאתמול
  if (!openShift() && S.dn.date < td && S.dn.text === S.dn.saved && !S.dn.p) S.dn = { date: td, text: '', saved: '', p: null, t: null };
  return `<div class="card"><b>&#x1F4DD; הערות לדוח היומי</b>
    <textarea id="dnText" data-old="1" rows="3" maxlength="1500" placeholder="משהו שחשוב שיופיע בדוח של היום" style="margin-top:6px" oninput="dnInput(this.value)" onblur="dnSave()">${esc(S.dn.text)}</textarea>
    <div class="muted" id="dnState">${dnState()}</div></div>`;
}
function dnInput(t) {
  const N = S.dn; N.text = t; N.err = false;
  store(DN_KEY, { date: N.date, text: t, saved: N.saved });
  clearTimeout(N.t); N.t = setTimeout(dnSave, 1200); dnPaint();
}
async function dnSave() {
  const N = S.dn; if (!N) return;
  clearTimeout(N.t);
  if (N.p) { await N.p; if (S.dn !== N || N.err) return; }
  if (N.text === N.saved) return;
  const sent = N.text;
  N.p = call('dayNote', { date: N.date, text: sent, base: N.saved }).then(r => {
    N.err = false;
    if (r.text !== sent.trim()) N.text = r.text + (N.text.startsWith(sent) ? N.text.slice(sent.length) : '\n' + N.text); // נוספו הערות ממכשיר אחר
    else if (N.text === sent) N.text = r.text;
    N.saved = r.text;
    store(DN_KEY, { date: N.date, text: N.text, saved: N.saved });
    const el = document.getElementById('dnText');
    if (el && el.value !== N.text && (el !== document.activeElement || r.text !== sent.trim())) el.value = N.text;
  }).catch(() => { N.err = true; clearTimeout(N.t); N.t = setTimeout(() => { if (S.dn === N) { N.err = false; dnSave(); } }, 15000); });
  dnPaint(); await N.p; N.p = null; dnPaint();
  if (!N.err && N.text.trim() !== N.saved) { clearTimeout(N.t); N.t = setTimeout(dnSave, 1200); }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') dnSave(); });
function clockApply(r) {
  if (r.rows) S.hours.rows = r.rows;
  if (r.rep) S.hours.rep = r.rep;
}
/* השעון נרשם מיד במסך ונשמר ברקע (שמואל, 24.12.26). אותם כללים כמו clock_ בשרת; הפעלה חוזרת לא משנה כלום */
function clockLocal(type, at) {
  const H = S.hours; if (!H) return;
  const d = new Date(at), day = iso(d), hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes()), rep = H.rep = { ...(H.rep || {}) }, o = openShift();
  if (type === 'in') {
    if (o) return;
    H.rows = [...H.rows, { date: day, in: hm, out: '', hours: 0, note: '', by: S.data.me, id: '' }];
    rep.brk = ''; if (rep.pend === day) rep.pend = '';
    return;
  }
  if (o) {
    const mins = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
    H.rows = H.rows.map(x => x === o ? { ...x, out: hm, hours: Math.round(((mins(hm) - mins(x.in) + 1440) % 1440) / 60 * 100) / 100 } : x);
  }
  if (type === 'break') { if (o) rep.brk = hm; }
  else if (o || rep.brk) { rep.brk = ''; rep.pend = o ? o.date : day; }
}
function clockReplay() { outbox().filter(x => x.action === 'clock').forEach(x => clockLocal(x.args.type, x.at)); }
function clockDone(r) {
  S.clockN = (S.clockN || 0) + 1;
  if (!S.hours) return;
  if (!r || !r.rows) return void loadHours();
  clockApply(r); clockReplay();
  if (S.view === 'today' && !isTyping()) render();
}
function clockQueue(type, msg) {
  S.clockN = (S.clockN || 0) + 1;
  clockLocal(type, Date.now());
  bgQueue('clock', type === 'out' ? { type, hold: 1 } : { type }, msg);
}
/** מחכה שהשעון יגיע לשרת (הדוח היומי נבנה שם). false = עוד לא נשמר */
async function clockFlushed() {
  for (let i = 0; i < 100; i++) {
    if (!outbox().some(x => x.action === 'clock')) return true;
    if (!S.pumping && S.bgOffline) return false;
    await new Promise(r => setTimeout(r, 200));
  }
  return false;
}
/** יציאה: רושמת שעה ופותחת את הדוח לאישור. שום דבר לא נשלח כאן */
function clockOut() {
  dnSave();
  clockQueue('out', 'יציאה נרשמה');
  openDayRep(S.hours.rep.pend);
}
async function repApprove() {
  const date = repPend(), N = S.dn && S.dn.date === date ? S.dn : null;
  busy(true, 'שולח…');
  try {
    if (N) { clearTimeout(N.t); if (N.p) await N.p; clearTimeout(N.t); }
    const r = await call('dayReportApprove', { date, note: N ? N.text : '', base: N ? N.saved : '' }); clockApply(r);
    if (N && !r.already) { N.text = N.saved = r.dayNote; N.err = false; store(DN_KEY, { date: N.date, text: N.text, saved: N.saved }); }
    toast(r.already ? 'הדוח כבר נשלח' : 'אושר, הדוח נשלח'); go('today');
  } catch (e) { toast(e.message || String(e), true); } finally { busy(false); }
}
function clockDo(type) {
  const back = type === 'in' && S.hours.rep && S.hours.rep.brk;
  clockQueue(type, type === 'break' ? 'יצאת להפסקה' : back ? 'חזרת מהפסקה' : 'כניסה נרשמה');
  render();
}
setInterval(() => { if (S.view === 'today' && openShift() && !isTyping()) render(); }, 60000);

function rate(key) {
  const R = (S.hours && S.hours.rates) || {};
  const find = pre => { const k = Object.keys(R).find(x => x.startsWith(pre)); return k ? R[k] : null; };
  const map = {
    hour: find('שעות עבודה') ?? 40, meetFull: find('פגישה במחיר מלא') ?? 180, meetPart: find('פגישה במחיר חלקי') ?? 100,
    growFull: find('צמיחה עסקית במחיר מלא') ?? 400, growPart: find('צמיחה עסקית מחיר חלקי') ?? 250, grow4500: find('צמיחה עסקית במחיר 4') ?? 325,
    accDirect: find('ליווי עסקי מלא') ?? 850, accEfraim: find('ליווי שנמכר') ?? 425
  };
  return map[key];
}
const SELLER = 'נריה';
/** הליד של נריה שממנו יצאה הרכישה. ליד פתוח, או ליד שנפתח אחרי הרכישה, אינו מכירה (רועי ורטמן, 31.12.26) */
function sellerLead(p, leadStage) {
  const j = parseDate(v(p, 'J'));
  return S.rows.find(x => x.isLead && v(x, 'G') === leadStage && v(x, 'C') === SELLER && v(x, 'H') !== 'פעיל' &&
    !(j && parseDate(v(x, 'J')) > j) && (sameClient(x, p) || (v(x, 'A') && v(x, 'A') === v(p, 'A'))));
}
/** נריה מכר את הפגישה: מליד פגישה, או מליד צמיחה/ליווי שנסגר באותו יום כפגישה ולא כמוצר שלו (זלמן ברנדווין, 31.12.26) */
function sellerMeet(p) {
  if (sellerLead(p, 'ליד פגישה')) return true;
  return ['צמיחה עסקית', 'ליווי מקיף'].some(k => {
    const x = sellerLead(p, 'ליד ' + k);
    return x && v(x, 'H') === 'נמכר' && v(x, 'L') === v(p, 'J') && !S.rows.some(r => v(r, 'G') === 'רכש ' + k && sameClient(r, p));
  });
}
/** בונוסים לפי הכללים של תהליך הכנת השכר: רק מכירות של נריה, ורק כשהתממשו */
function bonusItems() {
  const t = today0(), items = [], pending = [];
  S.rows.filter(r => !r.isLead).forEach(p => {
    const g = v(p, 'G'), O = num(v(p, 'O')), name = v(p, 'A');
    if (g === 'רכש פגישה') {
      if (!sellerMeet(p)) return;
      const txt = v(p, 'N') + ' ' + v(p, 'I');
      // 07.12.26 (שמואל): O ריק לא אומר מתנה – רק כשכתוב "מתנה" במפורש (ישראל אוחנה שילם במזומן ו-O לא נרשם).
      // O עם 0 / "לא רלוונטי" נשאר מתנה, כמו קודם.
      const gift = !O && (String(v(p, 'O')).trim() !== '' || /(^|[^א-ת])(ב?מתנה)([^א-ת]|$)|ללא תשלום|בחינם/.test(txt)); // "מתנהל" אינו מתנה
      if (gift) return;
      // פגישה שבוטלה והכסף הוחזר – לא נספרת (לאה דבורה ארנפרוינד, 01.12.26)
      if (/זיכוי|החזר כספי|הוחזר/.test(txt)) return;
      const d = parseDate(v(p, 'L'));
      const full = O >= 1000 && !/החזר/.test(v(p, 'N'));
      const it = { name, type: full ? 'פגישה במחיר מלא' : 'פגישה חלקית / עם החזר', amount: rate(full ? 'meetFull' : 'meetPart'), date: d, row: p.row };
      if (d && d <= t) items.push(it); else pending.push({ ...it, why: d ? 'הפגישה ב־' + v(p, 'L') : 'אין עדיין מועד פגישה' });
    } else if (g === 'רכש צמיחה עסקית') {
      if (!sellerLead(p, 'ליד צמיחה עסקית')) return;
      const key = O >= 5700 ? 'growFull' : O >= 4200 ? 'grow4500' : O >= 2800 ? 'growPart' : null;
      if (!key) return;
      items.push({ name, type: 'מעטפת צמיחה (' + O.toLocaleString('he-IL') + ' ₪)', amount: rate(key), date: parseDate(v(p, 'J')), row: p.row });
    } else if (g === 'רכש ליווי מקיף') {
      // ליווי נספר לפי תאריך תחילת הליווי (J) – רק כשהתחיל בפועל (שמואל 10.12.26). בלי J או בעתיד → "בדרך"
      const d = parseDate(v(p, 'J'));
      let it = null;
      if (sellerLead(p, 'ליד ליווי מקיף')) it = { name, type: 'ליווי שנריה מכר', amount: rate('accDirect'), date: d, row: p.row };
      else if (S.rows.some(m => v(m, 'G') === 'רכש פגישה' && sameClient(m, p) && sellerMeet(m)))
        it = { name, type: 'ליווי שאפרים מכר אחרי פגישה של נריה', amount: rate('accEfraim'), date: d, row: p.row };
      if (!it) return;
      if (d && d <= t) items.push(it); else pending.push({ ...it, why: d ? 'הליווי מתחיל ב־' + v(p, 'J') : 'עוד אין תאריך תחילת ליווי' });
    }
  });
  return { items, pending };
}
function monthPay(m) {
  const { items, pending } = bonusItems();
  const its = items.filter(x => ym(x.date) === m);
  const hrs = ((S.hours && S.hours.rows) || []).filter(x => x.date.slice(0, 7) === m).reduce((s, x) => s + x.hours, 0);
  const bonus = its.reduce((s, x) => s + x.amount, 0);
  return { its, pending, hrs, hourPay: hrs * rate('hour'), bonus };
}
function bonusPopup() {
  if (!S.hours) return;
  const m = ym(today0()), { bonus } = monthPay(m), key = 'yaadim-bonus-' + m;
  const prev = restore(key);
  store(key, bonus);
  if (prev === null || bonus <= prev) return;
  const box = document.getElementById('celebrate');
  const who = S.data.me === SELLER ? 'הבונוס שלך' : 'הבונוס של נריה';
  box.innerHTML = `<div class="boom">&#x1F680;</div><div class="sale-line"><b>${who} החודש עלה ל־${money(bonus)}!</b></div>
    <button class="btn" style="margin-top:10px" onclick="document.getElementById('celebrate').classList.remove('open')">יש! &#x1F44F;</button>`;
  box.classList.add('open');
}
function viewSalary() { return `<h2>שעות ושכר</h2>${salaryBody()}`; }
function salaryBody() {
  if (!S.hours) { loadHours(); return '<div class="card muted">טוען שעות ותעריפים…</div>'; }
  const t = today0(), m = S.salMonth || ym(t);
  const months = [...new Set([ym(t), ...S.hours.rows.map(x => x.date.slice(0, 7))])].sort().reverse();
  const P = monthPay(m), total = P.hourPay + P.bonus;
  const monthSel = `<select style="max-width:160px" onchange="S.salMonth=this.value;render()">${months.map(k => `<option value="${k}" ${k === m ? 'selected' : ''}>${ymLabel(k)}</option>`).join('')}</select>`;
  const groups = {};
  P.its.forEach(x => { (groups[x.type] = groups[x.type] || { n: 0, amount: x.amount, names: [] }); groups[x.type].n++; groups[x.type].names.push(x.name); });
  const bonusRows = Object.entries(groups).map(([type, g]) => [esc(type), g.n, money(g.amount), `<b>${money(g.n * g.amount)}</b>`]);
  const canEdit = S.hours.canClock || S.data.me === 'שמואל';
  const shifts = S.hours.rows.filter(x => x.date.slice(0, 7) === m).sort((a, b) => (b.date + b.in).localeCompare(a.date + a.in));
  return `<div class="row" style="margin:0 2px 8px"><span class="muted">חודש:</span>${monthSel}</div>
    <div class="stats">
      <div class="stat"><b>${P.hrs.toFixed(1)}</b><span>שעות</span></div>
      <div class="stat"><b>${money(P.bonus)}</b><span>בונוסים</span></div>
      <div class="stat"><b>${money(total)}</b><span>סה"כ לחודש</span></div>
    </div>
    ${table(['רכיב', 'כמות', 'תעריף', 'סכום'], [
      ['שעות עבודה', P.hrs.toFixed(2), money(rate('hour')), `<b>${money(P.hourPay)}</b>`], ...bonusRows,
      ['<b>סה"כ</b>', '', '', `<b>${money(total)}</b>`]], { totalLast: true })}
    ${P.its.length ? `<h3>הבונוסים החודש (${P.its.length})</h3>` + P.its.map(x => `<div class="card lead" onclick="openLead(${x.row})"><div class="main"><div class="name">${esc(x.name)}</div><div class="sub">${esc(x.type)}${x.date ? ' · ' + x.date.toLocaleDateString('he-IL') : ''}</div></div><b style="color:var(--blue)">${money(x.amount)}</b></div>`).join('') : ''}
    ${P.pending.length && m === ym(t) ? `<h3>בדרך – יחושבו כשהפגישה תתקיים או כשהליווי יתחיל (${P.pending.length})</h3>` + P.pending.map(x => `<div class="card lead" onclick="openLead(${x.row})"><div class="main"><div class="name">${esc(x.name)}</div><div class="sub">${esc(x.type)} · ${esc(x.why)}</div></div><span class="muted">${money(x.amount)}</span></div>`).join('') : ''}
    <h3>משמרות (${shifts.length})</h3>
    ${canEdit ? `<button class="btn light" style="margin-bottom:8px" onclick="editShift('')">+ הוספת משמרת ידנית</button>` : ''}
    <div id="shiftForm"></div>
    ${shifts.length ? table(['תאריך', 'כניסה', 'יציאה', 'שעות', 'הערה', ''], shifts.map(x => [
      new Date(x.date + 'T00:00').toLocaleDateString('he-IL'), esc(x.in), esc(x.out || '—'), x.hours ? x.hours.toFixed(2) : '—', esc(x.note),
      canEdit ? `<button class="btn ghost" style="padding:4px 10px" onclick="editShift(${jsq(x.id)})">תיקון</button>` : ''])) : '<div class="card muted">אין משמרות בחודש הזה.</div>'}`;
}
function editShift(id) {
  const x = (S.hours.rows.find(r => r.id === id)) || { date: iso(today0()), in: '', out: '', note: '' };
  document.getElementById('shiftForm').innerHTML = `<div class="card"><div class="grid2">
    <div><label>תאריך</label><input type="date" id="sh_date" value="${esc(x.date)}"></div>
    <div><label>כניסה</label><input type="time" id="sh_in" value="${esc(x.in)}"></div>
    <div><label>יציאה</label><input type="time" id="sh_out" value="${esc(x.out)}"></div>
    <div><label>הערה</label><input id="sh_note" value="${esc(x.note)}"></div></div>
    <div class="row" style="margin-top:8px"><button class="btn" onclick="saveShift(${jsq(id)})">שמירה</button>
    <button class="btn ghost" onclick="document.getElementById('shiftForm').innerHTML=''">ביטול</button></div></div>`;
  document.getElementById('shiftForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
async function saveShift(id) {
  const g = k => document.getElementById(k).value.trim();
  busy(true);
  try { const r = await call('hoursSave', { id, date: g('sh_date'), in: g('sh_in'), out: g('sh_out'), note: g('sh_note') }); S.hours.rows = r.rows; toast('המשמרת נשמרה'); render(); }
  catch (e) { toast(e.message || String(e), true); } finally { busy(false); }
}

/* ---------- CRM מכירתי (14.12.26, שמואל ונריה אישרו) ----------
 * חזרה עם שעה (S.data.crm.cb: id → {t, by}), ענה / לא ענה, חם / פושר / קר (S.data.crm.tp: id → ידני),
 * "לא דיברו שבוע", הצעד הבא בראש הכרטיס, ציר זמן של ההערות, ודשבורד מקורות. השרת: backend/Crm.js. */
const STALE_DAYS = 7;
const TEMPS = ['חם', 'פושר', 'קר'];
const TEMP_CLS = { 'חם': 'hot', 'פושר': 'warm', 'קר': 'cold' };
// ברירת מחדל לפי ערוץ השיווק (AE) – זהה ל-TEMP_BY_SOURCE בשרת. לקוח עבר (AL=כן) → חם. כל השאר → קר
const TEMP_BY_SOURCE = {
  'הפניה': 'חם', 'לקוח חוזר': 'חם', 'וובינר': 'חם', 'הרצאה': 'חם',
  'תפוצת וואטסאפ': 'פושר', 'פנייה ישירה': 'פושר', 'אבחון כספים': 'פושר'
};
const SOURCES_VIEWERS = ['שמואל', 'נריה'];
const NOANSWER_H = 1;
function crm() {
  if (!S.data.crm) S.data.crm = {};
  if (!S.data.crm.cb) S.data.crm.cb = {};
  if (!S.data.crm.tp) S.data.crm.tp = {};
  return S.data.crm;
}
/** שינוי שממתין בתור → מוחל על נתוני ה-CRM שעל המסך */
function crmApply(it) {
  if (!it || !it.id || !S.data) return;
  const c = crm();
  if ('cb' in it) { if (it.cb) c.cb[it.id] = it.cb; else delete c.cb[it.id]; }
  if ('tp' in it) { if (it.tp) c.tp[it.id] = it.tp; else delete c.tp[it.id]; }
}
/** תשובת השרת: {cb: {id, cb}} / {tp: {id, tp}} */
function crmPatch(res) {
  if (!S.data || !res) return;
  const c = crm();
  if (res.cb && res.cb.id) { if (res.cb.cb) c.cb[res.cb.id] = res.cb.cb; else delete c.cb[res.cb.id]; }
  if (res.tp && res.tp.id) { if (res.tp.tp) c.tp[res.tp.id] = res.tp.tp; else delete c.tp[res.tp.id]; }
  if ((res.cb || res.tp) && !(res.rows || []).length) { buildRows(); saveCache(); }
}
const cbOf = r => (r && r.active && S.data && S.data.crm && S.data.crm.cb && S.data.crm.cb[v(r, 'AO')]) || null;
function tempDefault(r) { return r.webOnly ? 'קר' : v(r, 'AL') === 'כן' ? 'חם' : (TEMP_BY_SOURCE[v(r, 'AE')] || 'קר'); }
function tempOf(r) { return (S.data.crm && S.data.crm.tp && S.data.crm.tp[v(r, 'AO')]) || tempDefault(r); }
function noteDate(line) {
  const m = String(line || '').trim().match(/^(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})(?!\d)/);
  if (!m) return null;
  return new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]);
}
/** התאריך האחרון בהערות (מילישניות), ואם אין – J */
function lastTouch(notes, j) {
  let best = 0; const lim = Date.now() + 86400000;
  String(notes || '').split('\n').forEach(l => { const d = noteDate(l); if (d && d.getTime() > best && d.getTime() <= lim) best = d.getTime(); });
  if (best) return best;
  const jd = parseDate(j); return jd ? jd.getTime() : 0;
}
/** שיחה אחרונה + ניסיונות בלי מענה מאז ה"ענה" האחרון – נגזר מההערות */
function callStats(notes) {
  let last = 0, lastHuman = 0, noAns = 0, any = false;
  String(notes || '').split('\n').forEach(l => {
    const d = noteDate(l), t = d ? d.getTime() : 0;
    if (l.includes('[שיחה: ענה]')) { noAns = 0; any = true; if (t > last) last = t; }
    else if (l.includes('[לא ענה')) { noAns++; any = true; if (t > last) last = t; }
    else if (t && !neverContacted(l) && t > lastHuman) lastHuman = t; // הערה של אדם (לפני שהיו כפתורי ענה/לא ענה)
  });
  return { last: last || lastHuman, noAns, fromCalls: any };
}
function daysAgo(t) { const n = Math.round((today0().getTime() - t) / 86400000); return n <= 0 ? 'היום' : n === 1 ? 'אתמול' : 'לפני ' + n + ' ימים'; }
const pad2 = n => String(n).padStart(2, '0');
function fmtCb(t) {
  const d = new Date(t), hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), t0 = today0().getTime();
  if (day === t0) return 'היום ' + hm;
  if (day === t0 + 86400000) return 'מחר ' + hm;
  return DAY_NAMES[d.getDay()] + ' ' + pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + ' ' + hm;
}
/** "לא ענה": עוד שעה (15.12.26, היה 3); אחרי 19:00, לפני 08:00 או בשישי-שבת → יום העבודה הבא (א'–ה') ב-10:00. זהה ל-noAnswerTime_ בשרת */
function noAnswerTime(from) {
  let d = new Date(from + NOANSWER_H * 3600000);
  const wd = d.getDay(), work = wd !== 5 && wd !== 6;
  if (work && d.getHours() >= 8 && d.getHours() * 60 + d.getMinutes() <= 19 * 60) return d.getTime();
  if (work && d.getHours() < 8) return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 10, 0).getTime();
  for (let i = 0; i < 7; i++) {
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 10, 0);
    if (d.getDay() !== 5 && d.getDay() !== 6) return d.getTime();
  }
  return d.getTime();
}
/** הצעד הבא: חזרה עם שעה → K → פגישה (L) → "לקבוע צעד הבא" */
function nextStep(r) {
  const cb = cbOf(r);
  if (cb) return { txt: '&#x23F0; לחזור ' + esc(fmtCb(cb.t)), cls: cb.t <= Date.now() ? 'late' : '' };
  const k = v(r, 'K');
  if (k === 'מלאי') return { txt: 'מלאי', cls: '' };
  if (r.kTime !== null && r.kTime !== undefined) return { txt: 'לחזור ב-' + esc(k), cls: r.due === 'overdue' ? 'late' : '' };
  const meet = v(r, 'G') === 'רכש פגישה' ? r : (r.isLead && v(r, 'H') === 'נמכר' ? leadPurchase(r) : null);
  if (meet && v(meet, 'L')) return { txt: '&#x1F4C5; פגישה ב-' + esc(v(meet, 'L')), cls: '' };
  return { txt: 'לקבוע צעד הבא', cls: 'none' };
}
const isDueNow = r => { const cb = cbOf(r); return !!cb && cb.t <= Date.now(); };
/** קבוצת "עכשיו – הבטחת לחזור": ליד שלי (או שאני קבעתי לו חזרה) שהגיע זמן החזרה שלו */
function dueNowRows() {
  const me = S.data.me;
  return openWork().filter(r => { const cb = cbOf(r); return cb && cb.t <= Date.now() && (v(r, 'C') === me || cb.by === me); })
    .sort((a, b) => cbOf(a).t - cbOf(b).t);
}
function cbBadge(r) {
  const cb = cbOf(r); if (!cb) return '';
  return `<span class="badge ${cb.t <= Date.now() ? 'red' : 'orange'}">&#x23F0; ${esc(fmtCb(cb.t))}</span>`;
}
const tempBadge = r => r.isLead ? `<span class="badge ${TEMP_CLS[tempOf(r)]}">${tempOf(r)}</span>` : '';
const staleBadge = r => r.stale ? '<span class="badge red">לא דיברו שבוע</span>' : '';
/* כרטיס: מקור · חם/פושר/קר · הצעד הבא, ומתחת שיחה אחרונה + ענה / לא ענה */
function crmHead(r) {
  if (!r.follow) return '';
  const ns = nextStep(r), cs = callStats(v(r, 'I')), tp = tempOf(r), manual = S.data.crm && S.data.crm.tp && S.data.crm.tp[v(r, 'AO')];
  const temps = r.isLead ? `<span class="tchips">${TEMPS.map(x => `<button class="tchip ${TEMP_CLS[x]} ${x === tp ? 'on' : ''}" onclick="setTemp('${x}')">${x}</button>`).join('')}${manual ? `<button class="tchip" title="חזרה לברירת המחדל לפי המקור" onclick="setTemp('')">&#x21BA;</button>` : ''}</span>` : '';
  const callLine = cs.last ? `שיחה אחרונה: ${daysAgo(cs.last)}` : 'עוד לא נרשמה שיחה';
  return `<div class="card crmhead">
    <div class="crmline"><span class="badge">מקור: ${esc(v(r, 'AE') || 'לא ידוע')}</span>${temps}<span class="nextstep ${ns.cls}">הצעד הבא: <b>${ns.txt}</b></span></div>
    ${r.stale ? `<div class="stale">&#x26A0; לא דיברו שבוע – הקשר האחרון ${daysAgo(r.lastTouch)}</div>` : ''}
    <div class="muted" style="margin-top:6px">${callLine}${cs.noAns ? ` · <b class="mark">${cs.noAns} ניסיונות בלי מענה</b>` : ''}</div>
    ${r.active ? `<div class="row" style="margin-top:8px"><button class="btn" onclick="callResult(true)">&#x2713; ענה</button>
      <button class="btn light danger" onclick="callResult(false)">&#x2717; לא ענה</button>
      <span class="muted" style="font-size:12px">אחרי שיחה. מה שכתוב בתיבת ההערה נרשם יחד. "לא ענה" קובע חזרה בעוד שעה</span></div>` : ''}
  </div>`;
}
/* "מתי לחזור אליו?" (שמואל, 23.12.26): חלק אחד במקום שניים. קודם יום (נשמר מיד, בלי שעה), ואז שעה רק אם רוצים. */
const NEXT_HOURS = ['10:00', '12:00', '16:00'];
const atTime = (day, hm) => new Date(day + 'T' + hm).getTime();
function nextCard(r) {
  const k = v(r, 'K'), cb = cbOf(r), day = cb ? iso(new Date(cb.t)) : toIso(k), t0 = iso(today0());
  // "ראשון הקרוב" (אפרים, 19.11.26): הלקוח אומר "דבר איתי שבוע הבא". ביום ראשון עצמו – ראשון של השבוע הבא
  const toSun = (7 - today0().getDay()) % 7 || 7;
  const quick = [['היום', 0], ['מחר', 1], ['3 ימים', 3], ['ראשון הקרוב', toSun], ['שבוע', 7], ['שבועיים', 14], ['חודש', 30]].map(([t, d]) => [t, iso(addDays(today0(), d))]);
  const hm = cb ? pad2(new Date(cb.t).getHours()) + ':' + pad2(new Date(cb.t).getMinutes()) : '';
  const late = r.active && (cb ? cb.t <= Date.now() : !!day && day < t0), canTime = r.follow && r.active;
  const wd = day ? new Date(day + 'T12:00').getDay() : -1;
  const now = !k && !cb ? '<span class="muted">עוד לא נקבע</span>'
    : !day ? `<b>${esc(k)}</b>`
    : `<b style="${late || wd === 5 || wd === 6 ? 'background:var(--app-alert-bg);border-radius:var(--radius-sm);padding:1px 6px' : ''}">${dayName(day)} ${dispDate(day)}${hebP(day)}</b>${cb ? ` <b>בשעה ${hm}</b>${cb.by && cb.by !== S.data.me ? ' · נקבע ע"י ' + esc(cb.by) : ''}` : canTime ? ', בלי שעה' : ''}${late ? ' <span class="badge red">באיחור</span>' : ''}`;
  const chip = (txt, js, on) => `<button class="btn ${on ? '' : 'light'}" onclick="${js}">${txt}</button>`;
  const picker = 'onpointerdown="this.dataset.typed=\'\'" onkeydown="nextKey(this,event)" onchange="nextChange(this)" onblur="nextBlur(this)"';
  const fut = day && day >= t0 ? day : ''; // בלוח מוצג רק תאריך עתידי, כדי שייפתח על החודש הנוכחי
  const time = canTime && fut ? `<div style="border-top:1px solid var(--line);margin-top:12px;padding-top:4px">
    <label>&#x23F0; להוסיף שעה? (לא חובה)</label>
    <div class="row">${day === t0 ? chip('בעוד שעה', 'callIn(60)') + chip('בעוד שעתיים', 'callIn(120)') : ''}
      ${NEXT_HOURS.filter(h => atTime(day, h) > Date.now()).map(h => chip(h, `nextTime('${h}')`, h === hm)).join('')}
      ${cb ? chip('בלי שעה', 'setCall(0)') : ''}</div>
    <div class="row" style="margin-top:6px"><label style="margin:0" for="nextHour">שעה אחרת:</label><input type="time" id="nextHour" style="max-width:130px" value="${hm}" data-saved="${hm}" ${picker}></div>
    <div class="muted" style="font-size:12px;margin-top:2px">עם שעה – הליד קופץ למעלה באפליקציה בזמן שנקבע. בלי שעה – מופיע ברשימה של אותו יום.</div></div>` : '';
  return `<div class="card" id="nextCard">
    <label>&#x1F4C5; מתי לחזור אליו?</label>
    <div class="row" style="margin-bottom:8px;flex-wrap:nowrap"><span style="flex:1">${now}</span>${k || cb ? `<button class="btn ghost" onclick="setNext('')">נקה</button>` : ''}</div>
    <div class="row">${quick.map(([t, d]) => chip(t, `setNext('${d}')`, d === day)).join('')}${chip('מלאי', "setNext('מלאי')", k === 'מלאי')}</div>
    <div class="row" style="margin-top:6px"><label style="margin:0" for="nextDate">תאריך אחר:</label><input type="date" id="nextDate" style="max-width:200px" min="${t0}" value="${fut}" data-saved="${fut}" ${picker}></div>
    <div class="muted" style="font-size:12px;margin-top:2px">הבחירה נשמרת מיד</div>
    ${time}
  </div>`;
}
/* בחירה מהלוח/מהשעון נשמרת מיד. הקלדה במקלדת, ואייפון (ששולח change תוך כדי גלילה) – ביציאה מהשדה או ב-Enter */
const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function nextKey(inp, e) { if (e.key === 'Enter') nextCommit(inp); else inp.dataset.typed = '1'; }
function nextChange(inp) { if (!inp.dataset.typed && !IS_IOS) nextCommit(inp); }
function nextBlur(inp) { setTimeout(() => { if (inp.isConnected && document.activeElement !== inp) nextCommit(inp); }, 300); } // השהיה: שלחיצה על כפתור אחר לא תלך לאיבוד
function nextCommit(inp) {
  if (!inp.isConnected || !S.current || !inp.value || inp.value === inp.dataset.saved) return;
  if (inp.id === 'nextHour') return nextTime(inp.value);
  if (inp.value < iso(today0())) { inp.value = inp.dataset.saved; return toast('התאריך כבר עבר', true); }
  setNext(inp.value);
}
function nextTime(hm) {
  const r = S.current; if (!r) return;
  const cb = cbOf(r), d = document.getElementById('nextDate');
  const day = (d && d.value !== d.dataset.saved && d.value) || (cb ? iso(new Date(cb.t)) : toIso(v(r, 'K')));
  if (!day) return toast('בחר קודם יום', true);
  const t = atTime(day, hm);
  if (!t || t < Date.now() - 60000) return toast('השעה הזו כבר עברה', true);
  setCall(t);
}
function setCall(t) {
  const r = S.current; if (!r) return;
  if (!v(r, 'AO')) return toast('לשורה אין ID – פנה לשמואל', true);
  t = t || 0;
  bgWrite('setCall', { ...ref(), t }, t ? 'חזרה נקבעה: ' + fmtCb(t) : 'החזרה בוטלה', t ? { K: dispDate(iso(new Date(t))) } : null, { cb: t ? { t, by: S.data.me } : null });
  openLead(S.current.row, true);
}
function callIn(min) { setCall(Math.ceil((Date.now() + min * 60000) / 300000) * 300000); } // מעוגל ל-5 דקות
function callResult(answered) {
  const r = S.current; if (!r) return;
  const ta = document.getElementById('note'), text = ta ? ta.value.trim() : '';
  const head = stampNow() + ' ' + S.data.me + ': ';
  if (answered) {
    bgWrite('callResult', { ...ref(), answered: true, text }, 'נרשם: ענה. עכשיו קבע את הצעד הבא', { I: addLine(head + '[שיחה: ענה]' + (text ? ' ' + text : '')) }, { cb: null });
  } else {
    const n = callStats(v(r, 'I')).noAns + 1, t = noAnswerTime(Date.now());
    const ch = { I: addLine(head + '[לא ענה – ניסיון ' + n + ']' + (text ? ' ' + text : '')) };
    if (r.active) ch.K = dispDate(iso(new Date(t)));
    bgWrite('callResult', { ...ref(), answered: false, text, t, n }, 'נרשם: לא ענה (ניסיון ' + n + ')' + (r.active ? '. חזרה ' + fmtCb(t) : ''), ch, r.active ? { cb: { t, by: S.data.me } } : undefined);
  }
  const d = restore(DRAFT_KEY) || {}; delete d[S.currentId + ':note']; store(DRAFT_KEY, d);
  openLead(S.current.row, true);
  if (answered) {
    const c = document.getElementById('nextCard');
    if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.style.outline = '3px solid var(--amber)'; setTimeout(() => { c.style.outline = ''; }, 2500); }
  }
}
function setTemp(temp) {
  if (!S.current || !v(S.current, 'AO')) return toast('לשורה אין ID – פנה לשמואל', true);
  bgWrite('setTemp', { ...ref(), temp }, temp ? 'סומן ' + temp : 'חזר לברירת המחדל לפי המקור', null, { tp: temp || null });
  openLead(S.current.row, true);
}
/* ציר זמן של ההערות (I), מהחדשה לישנה */
const NOTE_RE = /^(\d{1,2}[./]\d{1,2}[./](?:\d{4}|\d{2}))(?!\d)\s*(?:([^:\n]{1,30}):\s*)?(.*)$/;
function parseNotes(notes) {
  const out = [];
  String(notes || '').split('\n').forEach(raw => {
    const line = raw.trim(); if (!line) return;
    const m = line.match(NOTE_RE);
    if (m) out.push({ ds: m[1], who: (m[2] || '').trim(), text: m[3] });
    else if (line.startsWith('[') || !out.length) out.push({ ds: '', who: '', text: line }); // שורת מערכת בלי תאריך, למשל [תאריך חזרה שהוסר]
    else out[out.length - 1].text += '\n' + line; // המשך של ההערה הקודמת
  });
  return out;
}
function timelineHtml(notes) {
  const items = parseNotes(notes);
  if (!items.length) return '<span class="muted">אין עדיין הערות</span>';
  return '<div class="tl">' + items.reverse().map(x => {
    const sys = /^\[/.test(x.text.trim());
    return `<div class="tl-i${sys ? ' sys' : ''}"><div class="tl-d">${x.ds ? esc(x.ds) : 'בלי תאריך'}${x.who ? ' · ' + esc(x.who) : ''}</div><div class="tl-t">${esc(x.text)}</div></div>`;
  }).join('') + '</div>';
}
/* דשבורד מקורות: 90 הימים האחרונים לפי J – לידים, כמה הגיעו ל"רכש פגישה", אחוז המרה */
function sourcesTable() {
  const from = today0().getTime() - 90 * 86400000;
  const jT = r => { const d = parseDate(v(r, 'J')); return d ? d.getTime() : 0; };
  const notTest = r => !v(r, 'A').startsWith('בדיקה');
  const leads = S.rows.filter(r => r.isLead && !r.webOnly && notTest(r) && jT(r) >= from);
  const buys = S.rows.filter(r => v(r, 'G') === 'רכש פגישה' && notTest(r));
  const conv = r => buys.some(b => jT(b) >= jT(r) && sameClient(b, r)) || (v(r, 'H') === 'נמכר' && v(r, 'G') === 'ליד פגישה');
  const by = {};
  leads.forEach(r => { const k = v(r, 'AE') || '(ללא מקור)'; const o = by[k] || (by[k] = { n: 0, c: 0 }); o.n++; if (conv(r)) o.c++; });
  const pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '—';
  const keys = Object.keys(by).sort((a, b) => by[b].n - by[a].n || (a < b ? -1 : 1));
  const tot = keys.reduce((s, k) => ({ n: s.n + by[k].n, c: s.c + by[k].c }), { n: 0, c: 0 });
  const rows = keys.map(k => [esc(k), by[k].n, by[k].c, pct(by[k].c, by[k].n)]);
  rows.push(['<b>סה"כ</b>', `<b>${tot.n}</b>`, `<b>${tot.c}</b>`, `<b>${pct(tot.c, tot.n)}</b>`]);
  return `<h3>מקורות לידים – 90 הימים האחרונים</h3><div class="muted" style="margin:-4px 2px 6px">לפי תאריך התחלה (J). "הגיעו לרכש פגישה" = יש לאותו לקוח (טלפון/מייל) שורת "רכש פגישה" מאותו יום ואילך.</div>` +
    (leads.length ? table(['מקור', 'לידים', 'הגיעו לרכש פגישה', 'אחוז המרה'], rows, { totalLast: true }) : '<div class="card muted">אין לידים ב-90 הימים האחרונים</div>');
}
/* כשמגיע זמן של חזרה – המסך "היום" מתעדכן לבד */
setInterval(() => {
  if (!S.data || !S.rows || S.view !== 'today' || S.current || isTyping()) return;
  if (dueNowRows().map(r => r.row).join(',') !== S.nowSig) render();
}, 30 * 1000);

/* ---------- כרטיס ליד ---------- */
function rowByNum(n) { return S.rows.find(r => r.row === n); }
function openLead(n, keepScroll) {
  const r = rowByNum(n);
  if (!r) { closeLead(true); return; }
  if (window.PWA && !keepScroll) {
    const st = { view: S.view, lead: v(r, 'AO') || r.row };
    if (S.current) history.replaceState(st, ''); else history.pushState(st, '');
  }
  if (!window.PWA && !keepScroll && !S.current) gasPush(v(r, 'AO') || String(r.row));
  S.current = r;
  S.currentId = v(r, 'AO');
  const p = document.getElementById('panel'), st = p.scrollTop;
  p.innerHTML = leadPanel(r);
  document.getElementById('sheet').classList.add('open');
  p.scrollTop = keepScroll ? st : 0;
  restoreDrafts(p);
}
/** ליד פעיל שעבדו עליו בכרטיס (הערה, מצב, העברה, עריכה, הקלטה) ואין לו תאריך חזרה או מלאי */
function missingNext() {
  const r = S.current && (S.rows.find(x => S.currentId && v(x, 'AO') === S.currentId) || rowByNum(S.current.row));
  return r && S.touchedId && S.touchedId === (S.currentId || S.current.row) && r.follow && r.active && (r.due === 'none' || r.due === 'other');
}
function closeLead(fromHistory) {
  if (S.current) ['nextDate', 'nextHour'].forEach(id => { const el = document.getElementById(id); if (el) nextCommit(el); }); // הוקלד ועוד לא נשמר
  if (missingNext()) {
    if (confirm('לליד הזה אין תאריך חזרה או מלאי.\n\nאישור = לקבוע עכשיו\nביטול = לצאת בלי תאריך')) {
      if (window.PWA && fromHistory) history.pushState({ view: S.view, lead: S.currentId || S.current.row }, '');
      const c = document.getElementById('nextCard');
      if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.style.outline = '3px solid var(--amber)'; setTimeout(() => { c.style.outline = ''; }, 2500); }
      return;
    }
    S.touchedId = null;
  }
  if (window.PWA && !fromHistory && history.state && history.state.lead) { history.back(); return; }
  S.touchedId = null;
  S.current = null; S.currentId = null; document.getElementById('sheet').classList.remove('open'); render();
}
/** שורות של אותו לקוח: אותו טלפון (ראשי או נוסף) או אותו מייל אמיתי (עם @). לא לפי שם, ולא "אין". */
function related(r) {
  return S.rows.filter(x => x.row !== r.row && !x.hidden && sameClient(r, x));
}
function leadPanel(r) {
  const phone = v(r, 'E'), phone2 = v(r, 'F'), email = v(r, 'D'), me = S.data.me;
  const H = v(r, 'H'), C = v(r, 'C');
  const rel = related(r);
  return `<div class="top"><button class="btn ghost" onclick="closeLead()">&#x2192; חזרה</button><h2>${esc(v(r, 'A') || '(ללא שם)')}</h2></div>
  ${crmHead(r)}
  ${r.webOnly ? `<div class="card" style="background:var(--app-debtors-bg);border-color:var(--chart-8-insurance)"><b>&#x1F3A5; נרשם ל${esc(r.webTag)}.</b> ${v(r, 'I').includes('היה ליד בעבר') ? 'היה ליד בעבר, וההרשמה היא הזדמנות לחזור אליו.' : 'שיחת היכרות לפני הוובינר.'} אחרי השיחה רושמים הערה.</div>` : r.never ? `<div class="card" style="background:var(--app-debtors-bg);border-color:var(--chart-8-insurance)"><b>&#x1F44B; עוד אף אחד לא יצר קשר עם הליד הזה.</b> זה הזמן להתקשר. אחרי השיחה רושמים הערה, והסימון יורד.</div>` : ''}
  <div class="card">
    <div>${statusBadge(r)}<span class="badge">${esc(v(r, 'G'))}</span><span class="badge">מטפל: ${esc(C || '—')}</span>${dueBadge(r)}</div>
    <div class="muted" style="margin-top:6px">שורה ${r.row} · תחילה ${esc(v(r, 'J') || '—')}${v(r, 'L') ? ' · סיום ' + esc(v(r, 'L')) : ''}${v(r, 'AE') ? ' · ערוץ: ' + esc(v(r, 'AE')) : ''}</div>
    <div class="row" style="margin-top:10px">
      ${phone ? `<a class="btn light" href="tel:${esc(phone)}" onclick="return dial(this)">${ICON.phone} ${esc(phone)}</a>
        <a class="btn light" ${waAttrs(phone)}>${ICON.wa} וואטסאפ</a>
        <button class="btn teal" onclick="pickTemplate()">${ICON.wa} &#x2709; שלח טקסט מוכן</button>
        <button class="btn light" onclick="saveContact()" title="שמירת המספר באנשי הקשר בטלפון">${ICON.contact} הוספה לאנשי הקשר</button>` : clientEmail(r) ? `<span class="muted">אין טלפון</span> <button class="btn teal" onclick="pickTemplate()">&#x2709; שלח טקסט מוכן במייל</button>` : '<span class="muted">אין טלפון</span>'}
      ${phone2 ? `<a class="btn ghost" href="tel:${esc(phone2)}" onclick="return dial(this)">${ICON.phone} ${esc(phone2)}</a>` : ''}
      ${email ? `<a class="btn ghost" href="mailto:${esc(email)}" target="_blank">&#x2709; ${esc(email)}</a>` : ''}
    </div>
    <div class="row" style="margin-top:8px"><button class="btn light" onclick="growthMenu()">&#x1F4C4; שליחת דף ללקוח</button></div>
    <div id="growthBox"></div>
    <div id="tpls"></div>
  </div>

  <div class="card">
    <label>הוספת הערה (תירשם "${stampNow()} ${esc(me)}:")</label>
    <textarea id="note" placeholder="סיכום שיחה…"></textarea>
    <div class="row" style="margin-top:6px"><button class="btn" onclick="addNote()">הוסף הערה</button></div>
  </div>

  ${recCard(r)}

  ${nextCard(r)}

  ${r.isService ? serviceStatusCard(r) : `<div class="card">
    <label>מצב</label>
    <div class="row">${(r.isLead ? S.data.statuses : ['פעיל', 'סיום']).map(s => `<button class="btn ${s === H ? 'on' : 'light'}" onclick="setStatus('${s}')">${s === 'סיום' && !r.isLead ? 'סיום ליווי' : s}</button>`).join('')}</div>
    ${H === 'סיום' && v(r, 'AQ') ? `<div class="muted" style="margin-top:6px">סיבת סיום: <b>${esc(v(r, 'AQ'))}</b></div>` : ''}
    ${r.isLead ? `<label>העברה לטיפול</label>
    <div class="row">${S.data.handlers.map(h => `<button class="btn ${h === C ? 'on' : 'light'}" ${h === C ? 'disabled' : ''} onclick="transfer('${h}')">${h}</button>`).join('')}</div>`
    : `<label>החלפת יועץ</label>
    <div class="row"><select id="advSel" style="max-width:220px">${(S.data.lists.C || []).map(a => `<option ${a === C ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
      <button class="btn light" onclick="const v=document.getElementById('advSel').value; if (v !== ${jsq(C)}) transfer(v)">החלף</button></div>`}
  </div>`}

  ${r.isLead && H === 'נמכר' ? leadMeetCard(r) : ''}
  ${H === 'פעיל' && (r.isLead || v(r, 'G') === 'רכש פגישה') ? bookingCard(r) : ''}
  ${H === 'פעיל' && v(r, 'G') === 'רכש פגישה' && v(r, 'L') ? `<div class="card"><div class="row"><button class="btn ghost danger" onclick="cancelMeet(${r.row})">&#x274C; ביטול הפגישה</button>
    <span class="muted">מוחק מהיומן, שולח לאפרים מייל, ושואל מה עושים עם הליד</span></div></div>` : ''}

  ${!r.isLead && /^רכש (פגישה|ליווי)/.test(v(r, 'G')) ? `<div class="card"><label>&#x1F4C1; תיקיית הלקוח</label>
    <div class="muted" style="margin-bottom:6px">מעדכן את מסמך "סיכומי פגישות": שם, מייל, טלפון, סיכום איש המכירות והשאלון (אם מולא). רק מה שחסר נוסף. מתעדכן לבד גם במכירה ובקביעת פגישה.</div>
    <div class="row"><button class="btn light" onclick="updateClientDoc()">&#x1F4C1; עדכון תיקיית הלקוח</button></div><div id="docRes"></div></div>` : ''}

  ${r.isLead ? `<div class="card"><details id="saleBox"><summary>&#x1F4B0; נסגרה מכירה - פתיחת שורת רכש</summary>${saleForm(r)}</details></div>` : ''}

  <div class="card"><div class="row" style="justify-content:space-between"><label style="margin:0">סיכום שיחה / הערות</label>
    <button class="btn ghost" style="padding:4px 10px" onclick="editNotes()" title="עריכת הסיכום">&#x270F; עריכה</button></div>
    <div id="notesBox">${timelineHtml(v(r, 'I'))}</div></div>

  ${rel.length ? `<h3>שורות נוספות של אותו לקוח (${rel.length})</h3>${rel.map(leadItem).join('')}` : ''}

  ${serviceNewCard(r)}

  <div class="card"><details><summary>&#x270F; כל השדות</summary>${fieldsForm(r)}</details></div>

  <div class="row" style="justify-content:center;margin:14px 0 4px"><button class="btn ghost danger" onclick="deleteRow()">&#x1F5D1; מחק שורה</button></div>`;
}
/* ---------- הקלטת שיחה: העלאה → תמלול מלא (Doc) → סיכום קצר בעמודה I ---------- */
const REC_MAX_MB = 100;
function recCard(r) {
  const list = ((S.data.transcripts || {})[v(r, 'AO')] || []).slice().reverse();
  return `<div class="card" id="recCard"><label>&#x1F399; הקלטת שיחה</label>
    <div class="muted" style="margin-bottom:6px">מעלים קובץ הקלטה מהטלפון, או מקליטים ישירות כאן. ההקלטה עוברת תמלול ונמחקת. התמלול המלא נשמר, וסיכום קצר נכנס לסיכום השיחה.</div>
    <input type="file" id="recFile" accept="audio/*,.m4a,.amr,.3gp,.opus,.aac,.mp3,.ogg,.wav,.flac" style="display:none" onchange="uploadRec(this)">
    <div class="row"><button class="btn" id="recBtn" onclick="document.getElementById('recFile').click()" ${v(r, 'AO') ? '' : 'disabled'}>&#x1F399; העלאת הקלטה</button>
      <button class="btn light" id="micBtn" onclick="startMic()" ${v(r, 'AO') && !S.mic ? '' : 'disabled'}>&#x1F534; הקלטה עכשיו</button></div>
    <div id="recProg">${S.mic && S.mic.id === v(r, 'AO') ? micHtml() : recStateHtml(v(r, 'AO'))}</div>
    ${list.length ? `<label style="margin-top:10px">תמלולים</label><div class="row">${list.map(t => `<button class="btn light" onclick="showTranscript(${jsq(t.doc)})">&#x1F4C4; תמלול מלא · ${esc(t.date)}${t.by ? ' · ' + esc(t.by) : ''}${t.dur ? ' · ' + Math.max(1, Math.round(t.dur / 60)) + ' דק&#x27;' : ''}</button>`).join('')}</div>` : ''}
    <div id="trBox"></div></div>`;
}
function recProg(text, pct, extra) {
  const el = document.getElementById('recProg'); if (!el) return;
  el.innerHTML = `<div style="margin-top:8px"><div class="muted">${text}</div>` +
    (pct >= 0 ? `<div style="height:8px;background:var(--line);border-radius:var(--radius-pill);margin-top:4px;overflow:hidden"><div style="height:100%;width:${Math.round(pct)}%;background:var(--teal)"></div></div>` : '') +
    (extra || '') + '</div>';
}
function audioDuration(file) {
  return new Promise(ok => {
    const url = URL.createObjectURL(file), a = new Audio();
    const done = d => { URL.revokeObjectURL(url); ok(isFinite(d) && d > 0 ? d : 0); };
    const t = setTimeout(() => done(0), 8000);
    a.preload = 'metadata';
    a.onloadedmetadata = () => { clearTimeout(t); done(a.duration); };
    a.onerror = () => { clearTimeout(t); done(0); };
    a.src = url;
  });
}
function blobB64(blob) {
  return new Promise((ok, fail) => {
    const fr = new FileReader();
    fr.onload = () => ok(String(fr.result).split(',')[1] || '');
    fr.onerror = () => fail(new Error('קריאת הקובץ נכשלה'));
    fr.readAsDataURL(blob);
  });
}
/** מצב ההקלטות של הליד בכרטיס: בעיבוד ברקע / נכשל לאחרונה */
function recStateHtml(id) {
  const s = (S.data.recStatus || {})[id] || {};
  if (s.pending) setTimeout(() => { if (S.current && v(S.current, 'AO') === id) pollRec(id, ref()); }, 0);
  if (s.pending) return `<div class="notes" style="margin-top:8px">&#x23F3; הקלטה בעיבוד ברקע: התמלול והסיכום ייכנסו לכרטיס לבד, בדרך כלל תוך כמה דקות. אפשר לסגור את האפליקציה.</div>`;
  if (s.error) return `<div class="notes" style="margin-top:8px;color:var(--danger)">&#x26A0; עיבוד ההקלטה האחרונה נכשל: ${esc(heErr(s.error))}. אפשר להעלות אותה שוב.</div>`;
  return '';
}
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
/** שליחת חלק אחד, עם עד 4 ניסיונות (קליטה חלשה בטלפון) */
async function sendChunk(uid, off, data) {
  for (let i = 1; ; i++) {
    try { return await call('recChunk', { uid, off, data }); }
    catch (e) {
      if (i >= 4 || /השתבש|לא נמצאה|אין הרשאה/.test(e.message || '')) throw e;
      recProg('בעיית קליטה, מנסה שוב (' + i + ')…', -1);
      await sleep(3000 * i);
    }
  }
}
/** העלאה ישירה לשרת התמלול (24.12.26) – הקובץ לא עובר דרך השרת של האפליקציה, ולכן מהיר בהרבה */
function putDirect(url, f) {
  return new Promise((ok, fail) => {
    const x = new XMLHttpRequest();
    let last = Date.now();
    const watch = setInterval(() => { if (Date.now() - last > 60000) x.abort(); }, 5000); // דקה בלי התקדמות = תקוע
    const end = fn => () => { clearInterval(watch); fn(); };
    x.open('POST', url);
    x.setRequestHeader('X-Goog-Upload-Command', 'upload, finalize');
    x.setRequestHeader('X-Goog-Upload-Offset', '0');
    x.upload.onprogress = e => {
      last = Date.now();
      const pct = e.loaded / f.size * 100;
      recProg('מעלה… ' + Math.min(99, Math.round(pct)) + '% (רק בזמן ההעלאה צריך להישאר במסך)', Math.min(100, pct));
    };
    x.onload = end(() => x.status < 300 ? ok() : fail(new Error('ההעלאה נכשלה (' + x.status + ')')));
    x.onerror = x.onabort = end(() => fail(new Error('בעיית קליטה בהעלאה')));
    x.send(f);
  });
}
/** מחזיר uid כשהקובץ הועלה ישירות ונמצא בתור, או '' – ואז עולים בדרך הקודמת (בחלקים) */
async function sendDirect(args, f) {
  if (!window.PWA || !window.XMLHttpRequest) return '';
  for (let i = 1; i <= 2; i++) {
    let uid = '';
    try {
      const st = await call('recStart', { ...args, direct: 1, origin: location.origin });
      uid = st.uid;
      if (!st.url) { call('recCancel', { uid }).catch(() => { }); return ''; }
      let err = null;
      try { await putDirect(st.url, f); } catch (e) { err = e; }
      // גם אחרי ניתוק בודקים בשרת: ייתכן שהקובץ הגיע ורק התשובה אבדה
      for (let j = 1; ; j++) {
        try { await call('recDone', { uid }); return uid; }
        catch (e) { if (err || e.server || j >= 4) throw err || e; await sleep(2000 * j); }
      }
    } catch (e) {
      if (uid) call('recCancel', { uid }).catch(() => { });
      if (e.server && !/ההעלאה|נמצאת|Gemini/.test(e.message || '')) throw e; // הקובץ עצמו לא מתאים – אין טעם לנסות שוב
      recProg('בעיית קליטה, מנסה שוב…', -1);
    }
  }
  return '';
}
async function uploadRec(input) {
  const f = input.files && input.files[0]; input.value = '';
  if (!f || S.recBusy) return;
  await recSend(f, S.current, ref(), 0);
}
/** שליחת קובץ שמע לתמלול. recDur > 0 = הקלטה שנעשתה באפליקציה (בלי שאלת אישור) */
async function recSend(f, r, base, recDur) {
  const m = f.name.match(/\.([a-z0-9]+)$/i), ext = m ? m[1].toLowerCase() : '';
  const mb = f.size / 1048576;
  if (mb > REC_MAX_MB) return toast('ההקלטה גדולה מדי (' + Math.round(mb) + 'MB). המקסימום ' + REC_MAX_MB + 'MB.', true);
  const id = v(r, 'AO');
  const dur = recDur || await audioDuration(f);
  const len = dur ? ', ' + Math.max(1, Math.round(dur / 60)) + ' דקות' : '';
  if (!recDur && !confirm('להעלות את "' + f.name + '" (' + mb.toFixed(1) + 'MB' + len + ') לתמלול ולסיכום של ' + v(r, 'A') + '?\n\nההקלטה עצמה לא נשמרת.')) return;
  S.recBusy = true;
  const btn = document.getElementById('recBtn'); if (btn) btn.disabled = true;
  window.onbeforeunload = () => 'ההעלאה עוד לא הסתיימה';
  let uid = '';
  try {
    recProg('מתחיל העלאה… (רק בזמן ההעלאה צריך להישאר במסך)', 0);
    const args = { ...base, size: f.size, ext, dur };
    let work = null;
    const direct = await sendDirect(args, f);
    if (direct) work = call('recWork', { uid: direct }).catch(() => { }); // התמלול מתחיל מיד. השרת ממשיך גם אם סוגרים
    else {
      const st = await call('recStart', args);
      uid = st.uid;
      for (let off = 0; off < f.size; off += st.chunk) {
        const data = await blobB64(f.slice(off, off + st.chunk));
        await sendChunk(uid, off, data);
        const pct = Math.min(100, (off + st.chunk) / f.size * 100);
        recProg('מעלה… ' + Math.round(pct) + '% (רק בזמן ההעלאה צריך להישאר במסך)', pct);
      }
      uid = '';
    }
    if (!S.data.recStatus) S.data.recStatus = {};
    S.data.recStatus[id] = { pending: true };
    if (S.current && v(S.current, 'AO') === id) S.touchedId = id;
    saveCache();
    recProg('&#x2705; ההקלטה הועלתה. התמלול והסיכום נעשים עכשיו ברקע ויופיעו בכרטיס לבד, בדרך כלל תוך דקה. אפשר לסגור את האפליקציה.', -1);
    toast('ההקלטה הועלתה. הסיכום ייכנס לכרטיס בדרך כלל תוך דקה');
    pollRec(id, base, work);
  } catch (e) {
    const msg = e.message || String(e);
    recProg('&#x26A0; ' + esc(heErr(msg)), -1);
    if (uid) call('recCancel', { uid }).catch(() => { });
    toast(msg, true);
  } finally {
    S.recBusy = false; window.onbeforeunload = null;
    const b = document.getElementById('recBtn'); if (b) b.disabled = false;
  }
}
/* ---------- הקלטה ישירה באפליקציה (23.11.26): מקליטים מהמיקרופון ושולחים לאותו תמלול ---------- */
const MIC_MAX_SEC = 60 * 60;
function micHtml() {
  const m = S.mic; if (!m) return '';
  const sec = Math.floor((Date.now() - m.t0) / 1000), mm = Math.floor(sec / 60), ss = sec % 60;
  return `<div class="notes" style="margin-top:8px;text-align:center"><div style="font-size:22px;font-weight:bold;color:var(--danger)">&#x1F534; ${mm}:${ss < 10 ? '0' : ''}${ss}</div>
    <div class="muted">מקליט… המסך יישאר דלוק. עד 60 דקות.</div>
    <div class="row" style="justify-content:center;margin-top:8px"><button class="btn" onclick="stopMic(false)">&#x23F9; סיום ושליחה</button>
    <button class="btn ghost" onclick="stopMic(true)">&#x2715; ביטול</button></div></div>`;
}
function micTick() {
  const m = S.mic; if (!m) return;
  if ((Date.now() - m.t0) / 1000 >= MIC_MAX_SEC) return stopMic(false);
  const el = document.getElementById('recProg');
  if (el && S.current && v(S.current, 'AO') === m.id) el.innerHTML = micHtml();
}
async function micWake() {
  const m = S.mic; if (!m || document.visibilityState !== 'visible') return;
  try { if (navigator.wakeLock) m.wake = await navigator.wakeLock.request('screen'); } catch (e) { }
}
async function startMic() {
  if (S.recBusy || S.mic) return toast('יש כבר הקלטה או העלאה שפועלת', true);
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)) return toast('הדפדפן הזה לא מאפשר הקלטה. פתח את האפליקציה המותקנת.', true);
  const r = S.current, base = ref();
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) {
    return toast(window.PWA ? 'אין גישה למיקרופון. צריך לאשר מיקרופון לאפליקציה (בהגדרות האתר בדפדפן).' : 'בקישור הזה הדפדפן חוסם את המיקרופון. להקלטה ישירה פתח את האפליקציה המותקנת.', true);
  }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t)) || '';
  let rec;
  try { rec = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 48000 } : {}); }
  catch (e) { stream.getTracks().forEach(t => t.stop()); return toast('ההקלטה לא הצליחה להתחיל: ' + e.message, true); }
  const m = { rec, stream, chunks: [], t0: Date.now(), id: v(r, 'AO'), r, base, cancel: false };
  S.mic = m;
  rec.ondataavailable = e => { if (e.data && e.data.size) m.chunks.push(e.data); };
  rec.onstop = () => micDone(m);
  rec.start(5000);
  window.onbeforeunload = () => 'ההקלטה עוד פועלת';
  document.addEventListener('visibilitychange', micWake);
  micWake();
  m.tick = setInterval(micTick, 1000);
  micTick();
  const b = document.getElementById('micBtn'); if (b) b.disabled = true;
}
function stopMic(cancel) {
  const m = S.mic; if (!m) return;
  if (cancel && !confirm('לבטל את ההקלטה? היא לא תישמר.')) return;
  m.cancel = cancel; m.sec = (Date.now() - m.t0) / 1000;
  clearInterval(m.tick);
  try { if (m.rec.state !== 'inactive') m.rec.stop(); else micDone(m); } catch (e) { micDone(m); }
}
async function micDone(m) {
  if (m.done) return; m.done = true;
  m.stream.getTracks().forEach(t => t.stop());
  try { if (m.wake) m.wake.release(); } catch (e) { }
  document.removeEventListener('visibilitychange', micWake);
  S.mic = null; window.onbeforeunload = null;
  const b = document.getElementById('micBtn'); if (b) b.disabled = false;
  const sameCard = S.current && v(S.current, 'AO') === m.id;
  if (m.cancel) { if (sameCard) recProg('ההקלטה בוטלה ולא נשמרה.', -1); return; }
  const mime = (m.rec.mimeType || (m.chunks[0] && m.chunks[0].type) || 'audio/webm').split(';')[0];
  const blob = new Blob(m.chunks, { type: mime });
  if (m.sec < 2 || blob.size < 2000) { if (sameCard) recProg('ההקלטה קצרה מדי ולא נשלחה.', -1); return; }
  const ext = /mp4|m4a|aac/.test(mime) ? 'm4a' : /ogg/.test(mime) ? 'ogg' : 'webm';
  const d = new Date(), p = n => (n < 10 ? '0' : '') + n;
  const f = new File([blob], 'הקלטה באפליקציה ' + p(d.getDate()) + '.' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + p(d.getMinutes()) + '.' + ext, { type: mime });
  await recSend(f, m.r, m.base, Math.max(1, Math.round(m.sec)));
}
/** first = התמלול שרץ עכשיו: בודקים ברגע שהוא נגמר. אחרת בודק כל 20 שניות אם העיבוד ברקע הסתיים (כל עוד הכרטיס של הליד פתוח) */
async function pollRec(id, base, first) {
  if (S.recPoll === id) return;
  S.recPoll = id;
  try {
    for (let i = 0; i < 60; i++) {
      await (first && !i ? Promise.race([first, sleep(90000)]) : sleep(first && i < 6 ? 8000 : 20000));
      if (!S.current || v(S.current, 'AO') !== id) return;
      let s; try { s = await call('recStatus', { ...base, id }); } catch (e) { continue; }
      if (s.pending && s.pending.length) {
        const p = s.pending[0], el = document.getElementById('recProg');
        if (el && p.segs > 1) recProg('&#x23F3; מתמלל ברקע: קטע ' + Math.min(p.seg + 1, p.segs) + ' מתוך ' + p.segs + '. אפשר לסגור את האפליקציה.', -1);
        continue;
      }
      (s.rows || []).forEach(patchRow);
      S.data.transcripts = S.data.transcripts || {};
      S.data.transcripts[id] = s.transcripts;
      S.data.recStatus = S.data.recStatus || {};
      S.data.recStatus[id] = s.last && !s.last.ok ? { error: s.last.msg } : {};
      saveCache();
      if (s.last && !s.last.ok) toast('עיבוד ההקלטה נכשל: ' + s.last.msg, true);
      else toast('הסיכום נכנס לכרטיס, והתמלול המלא נשמר');
      if (S.current && v(S.current, 'AO') === id && !isTyping()) openLead(S.current.row, true);
      return;
    }
  } finally { if (S.recPoll === id) S.recPoll = ''; }
}
async function showTranscript(doc) {
  const box = document.getElementById('trBox'); if (!box) return;
  if (box.dataset.doc === doc && box.innerHTML) { box.innerHTML = ''; box.dataset.doc = ''; return; }
  box.dataset.doc = doc;
  box.innerHTML = '<div class="muted" style="margin-top:8px">טוען תמלול…</div>';
  try {
    const t = await call('transcript', { doc });
    box.innerHTML = `<div class="row" style="justify-content:space-between;margin-top:10px"><b>${esc(t.title)}</b>
      ${S.data.me === 'שמואל' ? `<a class="btn ghost" style="padding:4px 10px" href="${esc(t.url)}" target="_blank">פתח ב-Google Docs</a>` : ''}</div>
      <div class="notes" style="max-height:420px;margin-top:6px">${esc(t.text)}</div>`;
  } catch (e) { box.innerHTML = ''; toast(e.message || String(e), true); }
}
/** עדכון מסמך "סיכומי פגישות" בתיקיית הלקוח */
async function updateClientDoc() {
  const box = document.getElementById('docRes');
  busy(true);
  try {
    const res = await call('clientDoc', ref());
    const parts = [];
    parts.push(res.added ? 'נוספו ' + res.added + ' שורות לסיכום איש המכירות' : 'סיכום איש המכירות כבר מעודכן');
    if (res.form) parts.push('השאלון נוסף');
    if (box) box.innerHTML = `<div class="notes" style="margin-top:8px">&#x2705; ${parts.join('. ')}. <a href="${esc(res.url)}" target="_blank">פתח את המסמך</a></div>`;
    toast('מסמך הסיכומים עודכן');
  } catch (e) { toast(e.message || String(e), true); } finally { busy(false); }
}
function stampNow() { const t = new Date(); return String(t.getDate()).padStart(2, '0') + '.' + String(t.getMonth() + 1).padStart(2, '0') + '.' + String(t.getFullYear()).slice(2); }
const ref = () => ({ row: S.current.row, fp: S.current.fp, id: v(S.current, 'AO') });
async function deleteRow() {
  const r = S.current;
  if (!confirm(`האם אתה בטוח שברצונך למחוק את השורה של ${v(r, 'A') || '(ללא שם)'} (${v(r, 'G')})?\n\nהשורה תימחק מהגליון "לקוחות ולידים". התוכן שלה יישמר בלוג.`)) return;
  await writeCall('deleteRow', ref(), 'השורה נמחקה');
  closeLead();
  reload(true);
}
async function addNote() {
  const text = document.getElementById('note').value.trim();
  if (!text) return toast('ההערה ריקה', true);
  bgWrite('addNote', { ...ref(), text }, 'ההערה נשמרה', { I: addLine(stampNow() + ' ' + S.data.me + ': ' + text) });
  const d = restore(DRAFT_KEY) || {}; delete d[S.currentId + ':note']; store(DRAFT_KEY, d);
  openLead(S.current.row, true);
}
/** עריכת סיכום השיחה ישירות בכרטיס (בלי לרדת ל"כל השדות") */
function editNotes() {
  const cur = v(S.current, 'I'), box = document.getElementById('notesBox');
  box.innerHTML = `<textarea id="notesEdit" data-old="${esc(S.current.values[ci('I')] || '')}" style="min-height:220px">${esc(S.current.values[ci('I')] || '')}</textarea>
    <div class="row" style="margin-top:6px"><button class="btn" onclick="saveNotes()">שמירה</button><button class="btn ghost" onclick="openLead(S.current.row, true)">ביטול</button></div>`;
  const t = document.getElementById('notesEdit'); t.focus(); t.setSelectionRange(t.value.length, t.value.length);
}
async function saveNotes() {
  const t = document.getElementById('notesEdit');
  if (t.value === t.dataset.old) return openLead(S.current.row, true);
  bgUpdate(S.current, { I: { old: t.dataset.old, value: t.value } }, 'הסיכום נשמר');
  openLead(S.current.row, true);
}
function dayName(isoVal) { if (!isoVal) return ''; const [y, m, d] = isoVal.split('-').map(Number); return DAY_NAMES[new Date(y, m - 1, d).getDay()]; }
const DAY_NAMES = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת'];
async function setNext(value) {
  if (value === undefined) return;
  bgWrite('setNext', { ...ref(), value }, value ? 'תאריך החזרה נקבע' : 'תאריך החזרה נוקה', { K: dispDate(value) }, { cb: null }); // תאריך חדש מחליף חזרה עם שעה
  openLead(S.current.row, true);
}
async function setStatus(status) {
  if (status === 'נמכר' && S.current.isLead) {
    const box = document.getElementById('saleBox');
    if (box && !confirm('לסמן "נמכר" בלי לפתוח שורת רכש?\nלחץ "ביטול" כדי למלא את פרטי הרכישה.')) { box.open = true; box.scrollIntoView({ behavior: 'smooth' }); return; }
  }
  let reason = '', free = false;
  if (status === 'סיום') {
    const res = await askEndReason(S.current);
    if (!res) return;
    reason = res.text; free = !!res.free;
  }
  // בליד הקטגוריה ב"סיבת סיום" נקבעת בשרת – מגיעה עם השורה המעודכנת
  bgWrite('setStatus', { ...ref(), status, reason, ...(free ? { free: true } : {}) }, 'המצב עודכן', status === 'סיום' && reason && !free ? { H: status, AQ: reason } : { H: status }, status !== 'פעיל' ? { cb: null } : undefined);
  openLead(S.current.row, true);
}

/** חלון סיבת סיום (חובה). ליד: טקסט חופשי, לפחות 15 תווים (שמואל, 29.11.26) – הקטגוריה ל"סיבת סיום" נבחרת בשרת.
 *  לקוח (שורת רכש): טקסט חופשי. בשניהם אפשר להקליט או להעלות הקלטה, והתמלול נכנס לתיבה.
 *  מחזיר {text, free} או null אם בוטל. */
const END_FREE_MIN = 15;
const ER_MAX_BYTES = 4.4 * 1024 * 1024;
function audioMimeOf(f) {
  const t = String(f.type || '').split(';')[0].toLowerCase();
  if (/^audio\//.test(t)) return t === 'audio/x-m4a' ? 'audio/mp4' : t;
  const ext = (String(f.name || '').split('.').pop() || '').toLowerCase();
  return { ogg: 'audio/ogg', opus: 'audio/ogg', oga: 'audio/ogg', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', mp3: 'audio/mpeg', wav: 'audio/wav', webm: 'audio/webm', flac: 'audio/flac', amr: 'audio/amr' }[ext] || '';
}
function askEndReason(r) {
  return new Promise(resolve => {
    const lead = r.isLead;
    S.erOpen = true;
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;background:var(--shade);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    wrap.innerHTML = `<div class="card" style="max-width:420px;width:100%;margin:0">
      <h3 style="margin-top:0">${lead ? 'למה הליד נסגר?' : 'מה גרם ללקוח לסיים?'}</h3>
      <div class="muted" style="margin-bottom:8px">${esc(v(r, 'A'))} · ${esc(v(r, 'G'))}${lead ? '' : '<br>תאריך הסיום יהיה היום.'}</div>
      <textarea id="erText" style="width:100%;min-height:100px" placeholder="${lead ? 'כתוב, הקלט או העלה הקלטה: למה בעצם הליד נסגר?' : 'כתוב בקצרה מה גרם לו לסיים'}"></textarea>
      ${lead ? `<div class="muted" id="erCnt" style="font-size:12px">לפחות ${END_FREE_MIN} תווים</div>` : ''}
      <div class="row" id="erRecRow" style="margin-top:6px">
        <button class="btn light" id="erRec">&#x1F3A4; הקלטה</button>
        <button class="btn light" id="erUp">&#x1F4CE; העלאת הקלטה</button>
        <input type="file" id="erFile" accept="audio/*,.ogg,.opus,.m4a,.mp3,.wav,.aac,.amr" style="display:none">
      </div>
      <div id="erBusy" class="muted" style="display:none;margin-top:6px"></div>
      <div class="row" style="margin-top:10px"><button class="btn" id="erOk">${lead ? 'סגירת ליד' : 'סיום ליווי'}</button></div>
      <div style="display:flex;justify-content:flex-end;margin-top:14px;border-top:1px solid var(--line);padding-top:10px"><button class="btn ghost" id="erCancel">&#x2715; ביטול</button></div></div>`;
    const $ = s => wrap.querySelector(s);
    const ta = $('#erText'), busyEl = $('#erBusy');
    let rec = null, working = false;
    const cnt = () => { const n = ta.value.trim().length, el = $('#erCnt'); if (el) { el.textContent = n >= END_FREE_MIN ? '' : `לפחות ${END_FREE_MIN} תווים (${n})`; } };
    ta.oninput = cnt;
    const setBusy = msg => { working = !!msg; busyEl.style.display = msg ? 'block' : 'none'; busyEl.textContent = msg || ''; $('#erOk').disabled = !!msg; $('#erUp').disabled = !!msg; };
    const stopStream = () => { if (rec) { clearInterval(rec.tick); rec.stream.getTracks().forEach(t => t.stop()); } };
    const done = val => { if (rec) { rec.cancel = true; try { rec.mr.stop(); } catch (e) {} stopStream(); rec = null; } S.erOpen = false; wrap.remove(); resolve(val); };
    async function sendAudio(blob, mime) {
      if (blob.size > ER_MAX_BYTES) return toast('ההקלטה גדולה מדי (עד 3 דקות בערך)', true);
      setBusy('מתמלל את ההקלטה…');
      try {
        const j = await call('transcribe', { data: await blobB64(blob), mime, row: r.row, purpose: lead ? 'סגירת ליד' : 'סיום ליווי' });
        if (!j.text) toast('לא שמעתי כלום בהקלטה. נסה שוב או כתוב.', true);
        else { ta.value = ta.value.trim() ? ta.value.trim() + ' ' + j.text : j.text; cnt(); toast('התמלול נכנס לתיבה. אפשר לערוך.'); }
      } catch (e) { toast('התמלול לא הצליח: ' + (e.message || e) + '. אפשר לכתוב ידנית.', true); }
      setBusy('');
    }
    $('#erRec').onclick = async () => {
      if (working) return;
      if (rec) { rec.sec = (Date.now() - rec.t0) / 1000; clearInterval(rec.tick); try { rec.mr.stop(); } catch (e) {} return; }
      if (S.dict || S.mic || S.recBusy) return toast('יש כבר הקלטה שפועלת', true);
      if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)) return toast('הדפדפן הזה לא מאפשר הקלטה. אפשר להעלות קובץ או לכתוב.', true);
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
      catch (e) { return toast('אין גישה למיקרופון. אפשר להעלות קובץ או לכתוב.', true); }
      const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t)) || '';
      let mr;
      try { mr = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32000 } : {}); }
      catch (e) { stream.getTracks().forEach(t => t.stop()); return toast('ההקלטה לא הצליחה להתחיל', true); }
      const me = rec = { mr, stream, chunks: [], t0: Date.now(), cancel: false };
      mr.ondataavailable = e => { if (e.data && e.data.size) me.chunks.push(e.data); };
      mr.onstop = () => {
        me.stream.getTracks().forEach(t => t.stop()); clearInterval(me.tick);
        if (rec === me) rec = null;
        $('#erRec').innerHTML = '&#x1F3A4; הקלטה'; $('#erRec').className = 'btn light';
        if (me.cancel) return;
        const mime = (mr.mimeType || (me.chunks[0] && me.chunks[0].type) || 'audio/webm').split(';')[0];
        const blob = new Blob(me.chunks, { type: mime });
        if ((me.sec || 0) < 1.5 || blob.size < 1500) return toast('ההקלטה קצרה מדי', true);
        sendAudio(blob, mime);
      };
      mr.start(1000);
      $('#erRec').className = 'btn';
      const show = () => { const s = Math.floor((Date.now() - me.t0) / 1000); $('#erRec').innerHTML = '&#x23F9; סיום הקלטה ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s >= 180) $('#erRec').click(); };
      show(); me.tick = setInterval(show, 1000);
    };
    $('#erUp').onclick = () => { if (!working && !rec) $('#erFile').click(); };
    $('#erFile').onchange = e => {
      const f = e.target.files && e.target.files[0]; e.target.value = '';
      if (!f) return;
      const mime = audioMimeOf(f);
      if (!mime) return toast('זה לא נראה כמו קובץ קול', true);
      sendAudio(f, mime);
    };
    $('#erCancel').onclick = () => done(null);
    $('#erOk').onclick = () => {
      if (working) return;
      if (rec) return toast('קודם סיים את ההקלטה', true);
      const t = ta.value.replace(/\s+/g, ' ').trim();
      if (!t) return toast(lead ? 'חובה לכתוב למה הליד נסגר' : 'חובה לכתוב סיבה', true);
      if (lead && t.length < END_FREE_MIN) return toast(`כתוב קצת יותר – לפחות ${END_FREE_MIN} תווים`, true);
      done({ text: t, free: lead });
    };
    document.body.appendChild(wrap);
    ta.focus();
  });
}
async function transfer(to) {
  if (!confirm((S.current.follow ? 'להעביר את ' + v(S.current, 'A') + ' לטיפול ' : 'להחליף את היועץ של ' + v(S.current, 'A') + ' ל') + to + '?')) return;
  bgWrite('transfer', { ...ref(), to }, (S.current.follow ? 'הליד הועבר ל' : 'היועץ הוחלף ל') + to, { C: to });
  openLead(S.current.row, true);
}

/* ---------- דפי מידע ללקוח כ-PDF (שמואל, 15.12.26; ליווי עסקי מלא 20.12.26) ----------
 * כפתור אחד "שליחת דף ללקוח" → בוחרים דף → וואטסאפ (2 שלבים) / מייל / צפייה.
 * WhatsApp: הקובץ נטען מראש, ובלחיצה – חלון השיתוף של הטלפון. מייל: השרת שולח עם ה-PDF מצורף (growthMail + doc). בשתי הדרכים נרשמת הערה. */
const SALES_DOCS = {
  growth: { label: 'מעטפת צמיחה עסקית', url: 'https://yeadimshsh-star.github.io/leads/growth.pdf', file: 'מעטפת צמיחה עסקית - יעדים.pdf',
    text: 'בהמשך לשיחתנו, מצרף לך פה את הדף מידע על מעטפת צמיחה עסקית.' },
  acc: { label: 'ליווי עסקי מלא', url: 'https://yeadimshsh-star.github.io/leads/accompany.pdf', file: 'ליווי עסקי מלא - יעדים.pdf',
    text: 'בהמשך לשיחתנו, מצרף לך פה את הדף מידע על ליווי עסקי מלא.' }
};
function curDoc() { return SALES_DOCS[S.docKey] || SALES_DOCS.growth; }
function growthMenu() {
  const box = document.getElementById('growthBox'); if (!box) return;
  if (box.innerHTML) { box.innerHTML = ''; return; }
  S.docKey = '';
  box.innerHTML = `<div style="margin-top:6px"><div class="muted">איזה דף לשלוח?</div>
    <div class="row" style="margin-top:6px">${Object.keys(SALES_DOCS).map(k =>
      `<button class="btn light docpick" id="dp_${k}" onclick="pickDoc('${k}')">${esc(SALES_DOCS[k].label)}</button>`).join('')}</div>
    <div id="docActs"></div></div>`;
}
function pickDoc(k) {
  S.docKey = k; const d = curDoc();
  document.querySelectorAll('.docpick').forEach(b => { const on = b.id === 'dp_' + k; b.style.background = on ? 'var(--blue)' : ''; b.style.color = on ? 'var(--on-blue)' : ''; });
  const r = S.current, phone = v(r, 'E'), email = clientEmail(r);
  // וואטסאפ בשני שלבים (שמואל 15.12.26): 1. פותחים את השיחה ושולחים את המשפט – השיחה עולה ראשונה. 2. מצרפים את הקובץ – בוחרים את השיחה הראשונה.
  document.getElementById('docActs').innerHTML = `<div style="margin-top:8px"><div class="muted">לשלוח ללקוח את דף "${esc(d.label)}" כקובץ PDF:</div>
    ${phone ? `<div class="row" style="margin-top:6px;align-items:center"><span class="muted">וואטסאפ:</span>
      <button class="btn light" onclick="growthWaOpen()">${ICON.wa} 1. פתח שיחה ושלח את ההודעה</button>
      <button class="btn light" onclick="growthWa()">&#x1F4CE; 2. צרף את הקובץ</button></div>
      <div class="muted" style="font-size:12px">אחרי שלב 1 חוזרים לאפליקציה ולוחצים 2. ב-WhatsApp בוחרים את השיחה הראשונה ברשימה – זה הלקוח.</div>` : ''}
    <div class="row" style="margin-top:6px">${email ? `<button class="btn light" onclick="growthMail()">&#x2709; מייל עם הקובץ (${esc(email)})</button>` : '<span class="muted">אין מייל בשורה</span>'}
    <a class="btn ghost" href="${d.url}" target="_blank">צפייה בדף</a></div></div>`;
  S.growthFile = null; S.growthOpened = '';
  S.growthLoad = fetch(d.url, { cache: 'no-cache' }).then(x => { if (!x.ok) throw new Error('הקובץ לא נטען'); return x.blob(); })
    .then(b => (S.growthFile = new File([b], d.file, { type: 'application/pdf' }))).catch(() => null);
}
function growthWaOpen() {
  const r = S.current; if (!r || !S.docKey) return;
  S.growthOpened = S.currentId + ':' + S.docKey; // שלב 1 נעשה – בשלב 2 הקובץ יוצא בלי לחזור על המשפט
  waSend(v(r, 'E'), curDoc().text);
}
async function growthWa() {
  const r = S.current; if (!r || !S.docKey) return;
  const d = curDoc(), f = S.growthFile || await S.growthLoad;
  if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
    try {
      await navigator.share(S.growthOpened === S.currentId + ':' + S.docKey ? { files: [f] } : { files: [f], text: d.text });
    } catch (e) { if (e && e.name === 'AbortError') return; return toast('השיתוף לא הצליח: ' + (e.message || e), true); }
    const text = '[נשלח דף ' + d.label + ' בוואטסאפ]';
    bgWrite('addNote', { ...ref(), text }, 'נרשם בהערות', { I: addLine(stampNow() + ' ' + S.data.me + ': ' + text) });
    return;
  }
  // מחשב / דפדפן בלי שיתוף קבצים: מורידים את הקובץ ופותחים את השיחה – מצרפים את הקובץ שירד
  if (f) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = d.file; document.body.appendChild(a); a.click(); a.remove(); }
  toast('במכשיר הזה אי אפשר לשתף קובץ ישירות. הקובץ ירד – צרף אותו בשיחה שנפתחת.', true);
  waSend(v(r, 'E'), d.text);
}
function growthMail() {
  const r = S.current, email = clientEmail(r); if (!r || !email || !S.docKey) return;
  const d = curDoc();
  if (!confirm('לשלוח ל-' + email + ' את דף "' + d.label + '" (PDF מצורף)?')) return;
  bgWrite('growthMail', { ...ref(), doc: S.docKey }, 'המייל עם הדף יוצא', { I: addLine(stampNow() + ' ' + S.data.me + ': [נשלח דף ' + d.label + ' במייל ל-' + email + ']') });
  document.getElementById('growthBox').innerHTML = '';
}

/* ---------- טקסטים מוכנים (נקראים חי מהמסמך בכל פתיחה) ---------- */
async function pickTemplate() {
  const box = document.getElementById('tpls');
  box.innerHTML = '<div class="muted" style="margin-top:8px">טוען טקסטים מהמסמך…</div>';
  try {
    const tpls = await call('templates');
    const phone = v(S.current, 'E'), email = clientEmail(S.current);
    box.innerHTML = '<label>בחר טקסט ולאן לשלוח:</label>' + tpls.map((t, i) => `<div class="row" style="margin-top:6px;align-items:center">
      <span style="flex:1;min-width:140px;font-weight:600">${esc(t.title)}</span>
      ${phone ? `<button class="btn light tplWa" data-i="${i}">${ICON.wa} וואטסאפ</button>` : ''}
      ${email ? `<button class="btn light tplMail" data-i="${i}">&#x2709; מייל</button>` : ''}</div>`).join('') +
      (email ? '' : '<div class="muted" style="margin-top:6px">ללקוח אין מייל בגליון (עמודה D), ולכן אפשר לשלוח רק בוואטסאפ.</div>');
    box.querySelectorAll('.tplWa').forEach(b => b.onclick = () => waSend(phone, tpls[+b.dataset.i].text));
    box.querySelectorAll('.tplMail').forEach(b => b.onclick = () => { const t = tpls[+b.dataset.i]; mailSend(email, 'יעדים – ' + t.title, t.text); });
  } catch (e) { box.innerHTML = ''; toast(e.message || String(e), true); }
}

/** מייל הלקוח מעמודה D – רק אם זו כתובת אמיתית (יש בה @) */
function clientEmail(r) { const e = String(v(r, 'D') || '').trim(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : ''; }
/** שליחה במייל: פותח את אפליקציית המייל עם הנמען, הנושא והטקסט מוכנים. כוכביות של הדגשה בוואטסאפ יורדות. */
function mailSend(email, subject, text) {
  const body = String(text || '').replace(/\*([^*\n]+)\*/g, '$1');
  const url = 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  if (window.PWA) location.href = url; else window.open(url, '_blank');
}

/** שליחת טקסט בוואטסאפ. api.whatsapp.com ולא wa.me – ההפניה של wa.me משבשת אימוג'י בחלק מהמכשירים. */
function waSend(phone, text) {
  if (waBiz()) { location.href = waUrl(phone, text); return; }
  window.open(waUrl(phone, text), '_blank');
}

/* ---------- קביעת פגישה עם אפרים: בשורת "רכש פגישה" פעילה, ומ-30.11.26 גם ישר מליד פעיל (בלי שורת רכש) ---------- */
function ddmm(isoD) { const [y, m, d] = isoD.split('-'); return d + '.' + m + '.' + y.slice(2); }
/** קישור לקביעה עצמית (03.12.26): יוצר קישור אישי בשרת, רושם מעקב, ופותח וואטסאפ עם ההודעה */
async function sendBookLink() {
  const r = S.current; if (!r) return;
  const price = S.bookPrice || 'half';
  if (!confirm(`לשלוח ל${v(r, 'A')} קישור לבחירת מועד בעצמו (${PRICE_LBL(price)})?`)) return;
  const w = waBiz() ? null : window.open('about:blank', '_blank'); // נפתח כבר עכשיו, כדי שהדפדפן לא יחסום
  let res;
  try { res = await writeCall('sendBookLink', { ...ref(), price }, 'הקישור מוכן – נרשם מעקב בליד'); }
  catch (e) { if (w && !w.closed) w.close(); return; }
  const url = waUrl(v(r, 'E'), res.wa);
  if (waBiz()) { if (w && !w.closed) w.close(); location.href = url; }
  else if (w && !w.closed) w.location.href = url; else window.open(url, '_blank');
  openLead(r.row, true);
}
const PRICE_LBL = p => p === 'half' ? '500 ₪ (50%)' : p === 'free' ? 'ללא עלות' : 'מחיר מלא';
function setBookPrice(p) {
  S.bookPrice = p;
  ['half', 'full', 'free'].forEach(x => { const b = document.getElementById('bp_' + x); if (b) b.className = 'btn ' + (x === p ? 'on' : 'light'); });
}
function bookingCard(r) {
  S.bookMode = '';
  // בליד: בחירת מחיר לקישור התשלום. ברירת מחדל: לידים מוובינר – 500 ₪ (50%)
  S.bookPrice = r.isLead ? (v(r, 'AE') === 'וובינר' ? 'half' : 'full') : '';
  return `<div class="card" id="bookCard"><label>&#x1F4C5; קביעת פגישה עם אפרים${!r.isLead && v(r, 'L') ? ' (תאריך בגליון: ' + esc(v(r, 'L')) + ')' : ''}</label>
    ${r.isLead ? `<div class="muted" style="margin-bottom:6px">קביעת מועד מכאן פותחת אוטומטית שורת "רכש פגישה" (לא שולם), והליד מסומן "נמכר".</div>
    <div class="row"><span class="muted">מחיר:</span>
      <button class="btn ${S.bookPrice === 'half' ? 'on' : 'light'}" id="bp_half" onclick="setBookPrice('half')">500 ₪ (50%)</button>
      <button class="btn ${S.bookPrice === 'full' ? 'on' : 'light'}" id="bp_full" onclick="setBookPrice('full')">מחיר מלא</button>
      <button class="btn ${S.bookPrice === 'free' ? 'on' : 'light'}" id="bp_free" onclick="setBookPrice('free')">ללא עלות</button></div>` : ''}
    <div class="row"><span class="muted">סוג הפגישה:</span>
      <button class="btn light" id="bm_zoom" onclick="setBookMode('zoom')">זום</button>
      <button class="btn light" id="bm_front" onclick="setBookMode('front')">פרונטלי</button></div>
    <div class="row"><button class="btn slots" onclick="loadSlots()">&#x1F50D; הצג מועדים פנויים</button></div>
    ${r.isLead && v(r, 'E') ? `<div class="row" style="margin-top:8px"><button class="btn teal" onclick="sendBookLink()">&#x1F4C5; שלח ללקוח קישור לבחירת מועד בעצמו</button></div>
    <div class="muted" style="font-size:12px">הלקוח רואה רק מועדים פנויים ובוחר לבד. הליד נשאר אצלך עם תאריך חזרה בעוד יומיים, עד שהלקוח קובע.</div>` : ''}
    ${v(r, 'E') || clientEmail(r) ? `<div class="row" style="margin-top:8px">
      ${v(r, 'E') ? `<button class="btn teal" onclick="sendMeetText()">${ICON.wa} שלח ללקוח בוואטסאפ: שאלון ותשלום (ומועד אם נקבע)</button>` : ''}
      ${clientEmail(r) ? `<button class="btn light" onclick="sendMeetText('mail')">&#x2709; שלח במייל</button>` : ''}</div>` : ''}
    <div id="slots"></div></div>`;
}
/** כרטיס הליד אחרי שנקבעה ממנו פגישה (שמואל, 30.11.26): עובדים מתוך הליד, ושורת הרכש מתעדכנת ברקע.
 *  מציג את שורת "רכש פגישה" האחרונה של אותו לקוח: מועד, סכום, שולם, וכפתור "שולם" שמעדכן אותה. */
function leadPurchase(r) {
  const j = parseDate(v(r, 'J')) || 0;
  return S.rows.filter(x => x.row !== r.row && v(x, 'G') === 'רכש פגישה' && sameClient(x, r) && (parseDate(v(x, 'J')) || 0) >= j).sort((a, b) => b.row - a.row)[0] || null;
}
function leadMeetCard(r) {
  const p = leadPurchase(r);
  if (!p) return '';
  const paid = v(p, 'Q') === 'כן';
  const justBooked = S.leadMeetWa && S.leadMeetWa.row === r.row;
  return `<div class="card"><label>&#x1F4C5; פגישה עם אפרים</label>
    <div>${v(p, 'L') ? 'מועד: <b>' + esc(v(p, 'L')) + '</b> · ' : ''}${v(p, 'O') ? 'סכום: ' + esc(v(p, 'O')) + ' ₪ · ' : ''}שולם: <b${paid ? '' : ' class="mark"'}>${paid ? 'כן' : 'לא'}</b>${v(p, 'H') !== 'פעיל' ? ' · ' + esc(v(p, 'H')) : ''}</div>
    <div class="muted" style="margin-top:4px">שורת הרכש (${esc(v(p, 'AO'))}) מתעדכנת אוטומטית. הליד נפתח ב-${esc(v(r, 'J'))} ונסגר ב-${esc(v(r, 'L'))}.</div>
    <div class="row" style="margin-top:8px">
      ${!paid ? `<button class="btn" onclick="markMeetPaid(${p.row})">&#x2713; התשלום התקבל</button>` : ''}
      <button class="btn light" onclick="openLead(${p.row})">פתח את שורת הרכש</button></div>
    ${v(p, 'H') === 'פעיל' && !v(p, 'L') ? `<div class="row" style="margin-top:8px"><span style="color:var(--danger)">אין מועד לפגישה.</span>
      <button class="btn" onclick="openLead(${p.row})">&#x1F4C5; לקבוע מועד חדש</button></div>` : ''}
    ${v(p, 'H') === 'פעיל' ? `<div class="row" style="margin-top:8px"><button class="btn ghost danger" onclick="cancelMeet(${p.row}, ${r.row})">&#x274C; ביטול הפגישה</button></div>` : ''}
    ${justBooked ? `<div class="notes" style="margin-top:8px">&#x2705; ${esc(S.leadMeetWa.msg)}</div>${S.leadMeetWa.noEmail ? '<div class="muted" style="margin-top:6px;color:var(--danger)">ללקוח אין מייל בגליון, ולכן הזימון לא נשלח אליו. שלח לו את הפרטים בוואטסאפ.</div>' : ''}${waMailRow(v(r, 'E'), clientEmail(r))}` : ''}
  </div>`;
}
/** ביטול פגישה (נריה ושמואל, 03.12.26): הפגישה נמחקת מהיומן, אפרים מקבל מייל, ונשאלים מה עושים עם הליד:
 *  נשאר נמכר וקובעים מועד חדש / חוזר לפעיל למכירה מחדש / נסגר עם סיבה */
function soldLeadOf(p) { return S.rows.find(x => x.isLead && v(x, 'H') === 'נמכר' && sameClient(x, p) && (leadPurchase(x) || {}).row === p.row) || null; }
function askCancelChoice(p, lead) {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;background:var(--shade);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    const paid = v(p, 'Q') === 'כן';
    const opt = (k, t, d) => `<button class="btn ${k === 'keep' ? '' : 'light'}" style="display:block;width:100%;text-align:right;margin-top:8px;padding:10px" data-k="${k}"><b>${t}</b><div class="muted" style="font-size:13px;font-weight:400">${d}</div></button>`;
    wrap.innerHTML = `<div class="card" style="max-width:440px;width:100%;margin:0">
      <h3 style="margin-top:0">ביטול הפגישה של ${esc(v(p, 'A'))}</h3>
      <div class="muted">${v(p, 'L') ? 'מועד: ' + esc(v(p, 'L')) + ' · ' : ''}שולם: ${paid ? 'כן' : 'לא'}<br>הפגישה תימחק מהיומן (המועד יחזור להיות פנוי), ואפרים יקבל מייל ביטול.</div>
      <div style="margin-top:10px"><b>מה עושים עם הליד?</b></div>
      ${opt('keep', 'נשאר נמכר – רק לקבוע מועד חדש', 'שורת הרכש והגבייה נשארות. אחר כך קובעים מועד חדש מהכרטיס.')}
      ${lead ? opt('reopen', 'חזרה לליד פעיל – למכור מחדש', 'שורת הרכש נמחקת' + (paid ? ', ונפתחת לשמואל משימה לזכות את הלקוח' : ' וגם שורת הגבייה') + '. הליד חוזר לפעיל עם חזרה היום.') : ''}
      ${lead ? opt('close', 'סגירת הליד', 'שורת הרכש נמחקת' + (paid ? ', ונפתחת לשמואל משימה לזכות את הלקוח' : ' וגם שורת הגבייה') + '. בשלב הבא כותבים למה הליד נסגר.') : ''}
      <div style="display:flex;justify-content:flex-end;margin-top:14px;border-top:1px solid var(--line);padding-top:10px"><button class="btn ghost" data-k="">&#x2715; לא לבטל</button></div></div>`;
    wrap.querySelectorAll('button[data-k]').forEach(b => b.onclick = () => { wrap.remove(); resolve(b.dataset.k || null); });
    document.body.appendChild(wrap);
  });
}
async function cancelMeet(pRow, leadRow) {
  const p = rowByNum(pRow);
  if (!p) return;
  const lead = leadRow ? rowByNum(leadRow) : soldLeadOf(p);
  const choice = await askCancelChoice(p, lead);
  if (!choice) return;
  const args = { row: p.row, fp: p.fp, id: v(p, 'AO'), choice, lead: lead ? { row: lead.row, fp: lead.fp, id: v(lead, 'AO') } : null };
  if (choice === 'close') {
    const res = await askEndReason(lead);
    if (!res) return;
    args.reason = res.text; args.free = !!res.free;
  }
  try { await writeCall('cancelMeet', args, choice === 'keep' ? 'הפגישה בוטלה. אפשר לקבוע מועד חדש' : choice === 'reopen' ? 'הפגישה בוטלה והליד חזר לפעיל' : 'הפגישה בוטלה והליד נסגר'); } catch (e) { return; }
  if (lead && (choice !== 'keep' || leadRow)) S.currentId = v(lead, 'AO'); // ממשיכים בכרטיס הליד
  await reload(true);
}
async function markMeetPaid(n) {
  const p = rowByNum(n);
  if (!p || !confirm(`לסמן שהתשלום על הפגישה של ${v(p, 'A')} התקבל?\n(בשורת הרכש: "שולם" = כן)`)) return;
  const back = S.current && S.current.row;
  bgUpdate(p, { Q: { old: v(p, 'Q'), value: 'כן' } }, 'עודכן: התשלום התקבל');
  if (back) openLead(back, true);
}
/** ההודעה ללקוח: אם נקבעה פגישה – מועד, יומן, שאלון ותשלום; אם עוד לא – שאלון ותשלום, והמועד בהמשך */
// נפתח חלון מיד בלחיצה (אחרת הדפדפן בטלפון חוסם), ואז מכוונים אותו לוואטסאפ כשהטקסט מגיע מהשרת
async function sendMeetText(via) {
  const phone = v(S.current, 'E');
  if (via === 'mail') {
    // מייל: קודם מביאים את הטקסט, ואז לחיצה על "פתח מייל" (פתיחת אפליקציית מייל חייבת לחיצה ישירה)
    busy(true);
    try {
      const res = await call('meetText', { ...ref(), price: S.bookPrice || '' });
      S.lastMail = res.text;
      const box = document.getElementById('slots');
      if (box) box.innerHTML = `<div class="row" style="margin-top:8px"><button class="btn" onclick="mailSend(${jsq(clientEmail(S.current))}, 'פגישת פיצוח אסטרטגית – יעדים', S.lastMail)">&#x2709; פתח מייל ל-${esc(clientEmail(S.current))}</button></div>`;
    } catch (e) { toast(e.message || String(e), true); } finally { busy(false); }
    return;
  }
  const w = waBiz() ? null : window.open('about:blank', '_blank');
  busy(true);
  try {
    const res = await call('meetText', { ...ref(), price: S.bookPrice || '' });
    const url = waUrl(phone, res.text);
    if (waBiz()) { if (w && !w.closed) w.close(); location.href = url; }
    else if (w && !w.closed) w.location.href = url; else window.open(url, '_blank');
  } catch (e) { if (w && !w.closed) w.close(); toast(e.message || String(e), true); } finally { busy(false); }
}
function setBookMode(m) {
  S.bookMode = m;
  ['zoom', 'front'].forEach(x => { const b = document.getElementById('bm_' + x); if (b) b.className = 'btn ' + (x === m ? 'on' : 'light'); });
}
/** תאריך עברי בלי שנה ("י״א בטבת") לתאריך yyyy-MM-dd (שמואל 20.12.26) */
function hebDay(iso) {
  try {
    const parts = new Intl.DateTimeFormat('he-IL-u-ca-hebrew-nu-latn', { day: 'numeric', month: 'long' }).formatToParts(new Date(iso + 'T12:00'));
    const g = k => (parts.find(p => p.type === k) || {}).value || '';
    const d = parseInt(g('day'), 10), m = g('month').replace(/^ב/, '');
    if (!d || !/[א-ת]/.test(m)) return '';
    const ones = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], tens = ['', 'י', 'כ', 'ל'];
    let n = d === 15 ? 'טו' : d === 16 ? 'טז' : tens[Math.floor(d / 10)] + ones[d % 10];
    n = n.length > 1 ? n.slice(0, -1) + '״' + n.slice(-1) : n + '׳';
    return n + ' ב' + m;
  } catch (e) { return ''; }
}
const hebP = iso => { const h = hebDay(iso); return h ? ' (' + h + ')' : ''; };
async function loadSlots() {
  const box = document.getElementById('slots');
  box.innerHTML = '<div class="muted" style="margin-top:8px">בודק ביומן של אפרים…</div>';
  try {
    const res = await call('slots', { ...ref(), price: S.bookPrice || '' });
    S.slots = res;
    let html = '';
    if (res.booked) {
      const b = res.booked;
      html += `<div class="notes" style="margin-top:8px">&#x2705; כבר נקבעה פגישה: יום ${b.day} ${ddmm(b.date)}${hebP(b.date)} בשעה ${b.time} (${b.mode === 'zoom' ? 'זום' : 'פרונטלי'}).<br>בחירת מועד אחר תעדכן את אותו זימון.</div>`;
      if (res.wa) { S.lastWa = res.wa; html += waMailRow(v(S.current, 'E'), clientEmail(S.current)); }
      if (!S.bookMode) setBookMode(b.mode);
    }
    if (!res.windows.length) html += '<div class="muted" style="margin-top:8px">אין כרגע מועדים פנויים. אפרים פותח מועדים ביומן שלו (אירוע בשם "פגישה פנויה") – בקש ממנו לפתוח מועד, ואז לחץ שוב על "הצג מועדים פנויים".</div>';
    res.windows.forEach(w => {
      html += `<div style="margin-top:10px"><b>יום ${w.day} ${ddmm(w.date)}${hebP(w.date)}</b> <span class="muted">· אפרים פנוי ${w.from}–${w.to}</span></div>
        <div class="row" style="margin-top:4px">${w.starts.map(t => `<button class="btn light" onclick="pickSlot('${w.date}','${t}')">${t}</button>`).join('')}</div>`;
    });
    if (res.windows.length) html += '<div class="muted" style="margin-top:6px">הפגישה נקבעת לשעה. השעות שמוצגות הן שעות התחלה אפשריות.</div>';
    box.innerHTML = html;
  } catch (e) { box.innerHTML = ''; toast(e.message || String(e), true); }
}
async function pickSlot(date, time) {
  if (!S.bookMode) return toast('בחר קודם זום או פרונטלי', true);
  const r = S.current, mode = S.bookMode === 'zoom' ? 'בזום' : 'פרונטלית במשרד';
  const again = S.slots && S.slots.booked;
  const priceTxt = r.isLead ? `\nמחיר: ${PRICE_LBL(S.bookPrice)}${S.bookPrice === 'free' ? ' – בלי קישור תשלום ובלי גבייה' : ' – עוד לא שולם'}.\nתיפתח אוטומטית שורת "רכש פגישה", הליד יסומן "נמכר", ותישלח הודעה לאפרים ולנריה.` : '';
  if (!confirm(`${again ? 'לשנות את מועד הפגישה' : 'לקבוע פגישה'} של ${v(r, 'A')} עם אפרים\nל${ddmm(date)}${hebP(date)} בשעה ${time}, ${mode}?${priceTxt}\n\n${v(r, 'A').trim().startsWith('בדיקה') ? 'שורת בדיקה: הזימון ייכנס רק ליומן של שמואל, בלי מוזמנים.' : 'הזימון יישלח במייל לאפרים, לנריה' + (v(r, 'D').includes('@') ? ' וללקוח' : '') + '.'}`)) return;
  // מליד (30.11.26): השרת פותח שורת "רכש פגישה" וקובע עליה. אחר כך עוברים לשורת הרכש החדשה
  const res = r.isLead
    ? await writeCall('bookLead', { ...ref(), date, time, mode: S.bookMode, price: S.bookPrice || 'half' }, 'נפתחה שורת רכש פגישה והפגישה נקבעה ביומן')
    : await writeCall('book', { ...ref(), date, time, mode: S.bookMode }, again ? 'מועד הפגישה עודכן ביומן' : 'הפגישה נקבעה ביומן');
  if (!res) return;
  const phone = v(r, 'E'), m = S.bookMode;
  if (r.isLead) {
    // נשארים בכרטיס הליד (שמואל, 30.11.26). הכרטיס "פגישה עם אפרים" מציג את שורת הרכש שנפתחה ברקע
    S.lastWa = res.wa;
    S.leadMeetWa = { row: r.row, noEmail: res.noEmail, msg: `הפגישה נקבעה: ${ddmm(date)}${hebP(date)} בשעה ${time} (${m === 'zoom' ? 'זום' : 'פרונטלי'}). נפתחה ברקע שורת "רכש פגישה" (לא שולם). אפשר לשלוח ללקוח את הפרטים:` };
    openLead(r.row, true);
    return;
  }
  openLead(r.row, true);
  const box = document.getElementById('slots');
  if (!box) return;
  S.lastWa = res.wa;
  box.innerHTML = `<div class="notes" style="margin-top:8px">&#x2705; ${again ? 'המועד עודכן' : 'הפגישה נקבעה'}: ${ddmm(date)}${hebP(date)} בשעה ${time} (${m === 'zoom' ? 'זום' : 'פרונטלי'}). ${r.isLead ? 'נפתחה שורת "רכש פגישה" (לא שולם) – זו השורה שפתוחה עכשיו.' : 'התאריך נכתב בעמודה L.'}</div>
    ${res.noEmail ? '<div class="muted" style="margin-top:6px;color:var(--danger)">ללקוח אין מייל בגליון, ולכן הזימון לא נשלח אליו. שלח לו את הפרטים בוואטסאפ.</div>' : ''}
    ${waMailRow(phone, clientEmail(r))}`;
}
/** כפתורי שליחת פרטי הפגישה (S.lastWa) ללקוח: וואטסאפ ו/או מייל */
function waMailRow(phone, email) {
  if (!phone && !email) return '';
  return `<div class="row" style="margin-top:8px">
    ${phone ? `<button class="btn" onclick="waSend(${jsq(phone)}, S.lastWa)">${ICON.wa} שלח ללקוח בוואטסאפ: מועד, שאלון ותשלום</button>` : ''}
    ${email ? `<button class="btn light" onclick="mailSend(${jsq(email)}, 'פגישת פיצוח אסטרטגית – יעדים', S.lastWa)">&#x2709; שלח במייל</button>` : ''}</div>`;
}

/* ---------- מכירה ---------- */
// ליווי: J = תאריך תחילת הליווי (הפגישה הראשונה עם היועץ), לא תאריך המכירה – לפיו נספר הבונוס (10.12.26)
const saleIsAcc = g => /ליווי/.test(g);
const saleJLabel = g => saleIsAcc(g) ? 'תאריך תחילת ליווי (הפגישה הראשונה עם היועץ – אם ידוע)' : 'תאריך רכישה';
function saleStage() {
  const g = document.getElementById('s_G').value, j = document.getElementById('s_J');
  document.getElementById('s_Jl').textContent = saleJLabel(g);
  j.value = saleIsAcc(g) ? '' : iso(today0());
}
function saleForm(r) {
  const L = S.data.lists;
  const g = v(r, 'G').replace(/^ליד/, 'רכש');
  const buyStages = (L.G || []).filter(x => x.startsWith('רכש'));
  const defC = g === 'רכש פגישה' ? 'אפרים' : '';
  const sel = (id, opts, cur, empty) => `<select id="${id}">${empty ? '<option value=""></option>' : ''}${opts.map(o => `<option ${o === cur ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  return `<div class="grid2">
    <div><label>שלב הרכש</label>${sel('s_G', buyStages, g).replace('<select ', '<select onchange="saleStage()" ')}</div>
    <div><label>יועץ (אפשר להשאיר ריק ולהזין אחר כך)</label>${sel('s_C', L.C || [], defC, true)}</div>
    <div><label id="s_Jl">${saleJLabel(g)}</label><input type="date" id="s_J" value="${saleIsAcc(g) ? '' : iso(today0())}"></div>
    <div><label>אופן תשלום</label>${sel('s_M', L.M || [], '', true)}</div>
    <div><label>תשלום לקוח (₪, לפני מע"מ)</label><input id="s_O" inputmode="decimal"></div>
    <div><label>תשלום ליועץ (₪)</label><input id="s_P" inputmode="decimal"></div>
    <div><label>פגישה: שולם? / ליווי: יש פרטי אשראי?</label>${sel('s_Q', ['כן', 'לא'], '', true)}</div>
    <div><label>הערות גבייה</label><input id="s_N"></div>
  </div>
  <label class="check"><input type="checkbox" id="s_refund"> עם החזר אם נכנס לליווי <span class="muted">(נרשם בהערות הגבייה)</span></label>
  <label>הערה לשורת הרכש</label><textarea id="s_note"></textarea>
  <div class="muted" style="margin:6px 2px">שורת הליד תסומן "נמכר" עם תאריך סיום היום, ותיפתח שורת רכש חדשה עם פרטי הלקוח וסיכום השיחה. תישלח הודעה לאפרים ולנריה, תיפתח משימה ב"משימות שמואל", ובפגישה או ליווי – גם תיקיית לקוח (אם עוד אין).</div>
  <button class="btn" onclick="sale()">צור שורת רכש</button>`;
}
async function sale() {
  const g = id => document.getElementById(id).value.trim();
  const purchase = { G: g('s_G'), C: g('s_C'), J: g('s_J'), M: g('s_M'), O: g('s_O'), P: g('s_P'), Q: g('s_Q'), N: g('s_N'), note: g('s_note'), refund: document.getElementById('s_refund').checked };
  if (!confirm(`לפתוח שורת ${purchase.G} עבור ${v(S.current, 'A')}?${purchase.C ? '' : '\n(בלי יועץ – אפרים יקבל מייל להזין יועץ)'}`)) return;
  if (!String(purchase.G).startsWith('רכש')) return toast('בחר שלב רכש', true);
  bgWrite('sale', { ...ref(), purchase }, 'שורת הרכש נפתחת ברקע', { H: 'נמכר', K: '' }, { cb: null }); // הטיוטה נמחקת רק אחרי אישור השרת (bgDone)
  openLead(S.current.row, true); // כשהשרת מאשר – הכרטיס עובר לשורת הרכש (bgDone)
}

/* ---------- כל השדות ---------- */
function fieldsForm(r) {
  const hd = S.data.headers, L = S.data.lists;
  let group = '', html = '<div class="grid2">';
  COLS.forEach((c, i) => {
    if (hd[0][i] && hd[0][i].trim() && hd[0][i].trim() !== group) {
      group = hd[0][i].trim();
      html += `</div><h3>${esc(group)}</h3><div class="grid2">`;
    }
    const label = esc((hd[1][i] || '').trim());
    const cur = r.values[i] || '';
    let input;
    if (c === 'AM' || c === 'AO') input = `<input value="${esc(cur)}" disabled>`;
    else if (c === 'AQ' && !r.isLead) input = `<textarea data-c="AQ" data-old="${esc(cur)}" placeholder="מה גרם ללקוח לסיים?">${esc(cur)}</textarea>`;
    else if (['J', 'K', 'L'].includes(c)) {
      input = cur === 'מלאי' || (cur && !parseDate(cur)) ? `<input data-c="${c}" data-old="${esc(cur)}" value="${esc(cur)}" placeholder="yyyy-mm-dd או מלאי">`
        : `<input type="date" data-c="${c}" data-old="${esc(cur)}" data-date="1" value="${toIso(cur)}">`;
    } else if (L[c]) {
      const opts = [...L[c]]; if (cur && !opts.includes(cur)) opts.unshift(cur);
      input = `<select data-c="${c}" data-old="${esc(cur)}"><option value=""></option>${opts.map(o => `<option ${o === cur ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    } else if (c === 'I') input = `<textarea data-c="I" data-old="${esc(cur)}" style="min-height:120px">${esc(cur)}</textarea>`;
    else input = `<input data-c="${c}" data-old="${esc(cur)}" value="${esc(cur)}">`;
    html += `<div><label>${label}</label>${input}</div>`;
  });
  html += '</div><div class="row" style="margin-top:10px"><button class="btn" onclick="saveFields()">שמור שינויים</button><span class="muted">נשמרים רק שדות ששונו</span></div>';
  setTimeout(() => document.querySelectorAll('#panel [data-c]').forEach(el => el.addEventListener('input', () => el.classList.add('changed'))), 0);
  return html;
}
async function saveFields() {
  const changes = {};
  // רק שדות טופס של עמודות (באג 15.12.26: כפתורי "מי מטפל" של פניית שירות נשלחו כעמודה "שמואל")
  document.querySelectorAll('#panel :is(input,select,textarea)[data-c]').forEach(el => {
    if (!/^[A-Z]{1,2}$/.test(el.dataset.c || '')) return;
    const old = el.dataset.old, val = el.value;
    const same = el.dataset.date ? toIso(old) === val : old === val;
    if (!same) changes[el.dataset.c] = { old, value: val };
  });
  if (!Object.keys(changes).length) return toast('לא שונה אף שדה');
  if (changes.H && changes.H.value === 'סיום' && !(changes.AQ ? changes.AQ.value : v(S.current, 'AQ')).trim()) return toast('כדי לסגור צריך סיבת סיום. השתמש בכפתור "סיום" או מלא את "סיבת סיום".', true);
  bgUpdate(S.current, changes, 'השינויים נשמרו', { strictReason: true });
  openLead(S.current.row, true);
}

/* ---------- ליד חדש ---------- */
function viewNew() {
  const L = S.data.lists, me = S.data.me;
  const leadStages = (L.G || []).filter(x => x.startsWith('ליד')).concat([SERVICE]);
  const sel = (id, opts, cur, empty) => `<select id="${id}">${empty ? '<option value=""></option>' : ''}${opts.map(o => `<option ${o === cur ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  return `<h2>ליד חדש</h2><div class="card">
    <div class="grid2">
      <div><label>שם מלא *</label><input id="n_A"></div>
      <div><label>טלפון *</label><input id="n_E" inputmode="tel" onblur="checkDup()"></div>
      <div><label>טלפון נוסף</label><input id="n_F" inputmode="tel"></div>
      <div><label>מייל</label><input id="n_D" inputmode="email" onblur="checkDup()"></div>
      <div><label>שלב *</label>${sel('n_G', leadStages, 'ליד פגישה')}</div>
      <div><label>מטפל</label>${sel('n_C', S.data.handlers, me)}</div>
      <div><label>ערוץ שיווק</label>${sel('n_AE', L.AE || [], '', true)}</div>
      <div><label>פרט מקור (איזה וובינר/הרצאה)</label><input id="n_AG"></div>
      <div><label>מפנה</label><input id="n_AH"></div>
      <div><label>תאריך חזרה</label><input type="date" id="n_K"></div>
    </div>
    <label>הערה ראשונה</label><textarea id="n_note"></textarea>
    <div id="dup"></div>
    <div class="row" style="margin-top:10px"><button class="btn" onclick="newLead(false)">שמור ליד</button></div>
  </div>`;
}
function initNew() { }
function dupHtml(d) {
  return `<div class="card" style="background:var(--orangebg);margin-top:10px"><b>הלקוח כבר קיים בגליון (${d.length}):</b>
    ${d.map(x => `<div class="row" style="margin-top:6px"><span>${esc(x.name)} · ${esc(x.stage)} · ${esc(x.status)} · מטפל: ${esc(x.handler)}</span>
      <button class="btn light" onclick="openLead(${x.row})">פתח</button></div>`).join('')}
    <div class="row" style="margin-top:8px"><button class="btn ghost" onclick="newLead(true)">זה לקוח אחר / שלב חדש - צור בכל זאת</button></div></div>`;
}
async function checkDup() {
  const phone = document.getElementById('n_E').value, email = document.getElementById('n_D').value;
  if (phone.replace(/\D/g, '').length < 9 && !email.trim()) return;
  try {
    const d = await call('dupCheck', { phone, email });
    document.getElementById('dup').innerHTML = d.length ? dupHtml(d) : '';
  } catch (e) { }
}
async function newLead(force) {
  const g = id => document.getElementById(id).value.trim();
  const fields = { A: g('n_A'), E: g('n_E'), F: g('n_F'), D: g('n_D'), G: g('n_G'), C: g('n_C'), AE: g('n_AE'), AG: g('n_AG'), AH: g('n_AH'), K: g('n_K') };
  if (!fields.A) return toast('חסר שם', true);
  if (!fields.E) return toast('חסר טלפון', true);
  const ph = fields.E.replace(/\D/g, '');
  if (fields.E && !(ph.length === 10 && ph.startsWith('0')) && !(ph.startsWith('972') && ph.length === 12)) {
    if (!confirm('מספר הטלפון לא נראה כמו 05XXXXXXXX. לשמור בכל זאת?')) return;
  }
  // נשמר ברקע (שמואל, 24.12.26): כפילות נבדקת מיד מול הנתונים שבטלפון, והשרת בודק שוב
  if (!force) { const d = localDups(fields); if (d.length) { document.getElementById('dup').innerHTML = dupHtml(d); return; } }
  const note = g('n_note');
  clearDrafts('new'); S.current = null; S.currentId = '';
  bgQueue('newLead', { fields, note, force: !!force }, 'הליד נשמר ברקע');
  go('today');
}
const normPh = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('972')) d = '0' + d.slice(3); return d && !d.startsWith('0') ? '0' + d : d; };
function localDups(f) {
  const p = normPh(f.E), e = String(f.D || '').trim().toLowerCase();
  return S.rows.filter(r => (p.length >= 9 && [normPh(v(r, 'E')), normPh(v(r, 'F'))].includes(p)) || (e && v(r, 'D').toLowerCase() === e))
    .map(r => ({ row: r.row, name: v(r, 'A'), handler: v(r, 'C'), stage: v(r, 'G'), status: v(r, 'H') }));
}
/* לידים שנפתחו עכשיו: ממתינים לשמירה, נשמרו, או לא נשמרו. מה שלא נשמר נשאר בטלפון עד שמחליטים */
const NL_KEY = 'yaadim-newlead-keep';
S.nlDone = [];
function newLeadKeep(it, why) { if (why.err) failReport({ op: it.op, action: 'newLead', label: 'ליד חדש', name: it.args.fields.A, id: '', why: why.err, body: JSON.stringify(it.args.fields) + ' ' + (it.args.note || '') }); store(NL_KEY, [...(restore(NL_KEY) || []).filter(x => x.op !== it.op), { op: it.op, args: it.args, ...why }]); toast('הליד ' + it.args.fields.A + ' עוד לא נשמר. הפרטים במסך "היום"', true); }
function newLeadDone(it, res) {
  if (res && res.duplicates) return newLeadKeep(it, { dups: res.duplicates });
  handleRes(res);
  if (res && res.newRow) S.nlDone.push({ id: (((res.rows || [])[0] || {}).values || [])[ci('AO')] || '', row: res.newRow, name: it.args.fields.A });
  else S.bgReplayed = true; // כבר נשמר בשליחה קודמת – טוענים מחדש כדי לראות אותו
}
function newLeadCards() {
  const card = (color, html) => `<div class="card" style="border-color:var(--${color})">${html}</div>`;
  return outbox().filter(x => x.action === 'service' || x.action === 'sale').map(x => card('line', `<b>${esc(x.name)}</b> <span class="muted">${x.action === 'sale' ? 'שורת הרכש נפתחת' : 'פניית השירות נשמרת'} ברקע…</span>`)).join('')
    + outbox().filter(x => x.action === 'newLead').map(x => card('line', `<b>${esc(x.args.fields.A)}</b> <span class="muted">${esc(x.args.fields.E)} · הליד נשמר ברקע…</span>`)).join('')
    + (restore(NL_KEY) || []).map(x => card('amber', `<b>הליד ${esc(x.args.fields.A)} (${esc(x.args.fields.E)}) לא נשמר</b><div class="muted">${x.dups ? 'כבר קיים בגיליון: ' + x.dups.map(d => esc(d.name + ' · ' + d.stage + ' · ' + d.status + ' · מטפל: ' + d.handler)).join(' | ') : esc(x.err)}</div>
      <div class="row" style="margin-top:8px">${x.dups ? `<button class="btn" onclick="newLeadDup('${x.op}')">פתח את הקיים</button>` : ''}<button class="btn light" onclick="newLeadAgain('${x.op}')">${x.dups ? 'צור בכל זאת' : 'נסה שוב'}</button><button class="btn ghost" onclick="newLeadDrop('${x.op}')">לא צריך</button></div>`)).join('')
    + S.nlDone.map((x, i) => card('teal', `<div class="row" style="justify-content:space-between;margin:0"><b>&#x2713; ${esc(x.t || x.name + ' נשמר')}</b><button class="btn" onclick="newLeadOpen(${i})">פתח כרטיס</button></div>`)).join('');
}
function newLeadOpen(i) { const x = S.nlDone.splice(i, 1)[0], r = S.rows.find(y => x.id && v(y, 'AO') === x.id); openLead(r ? r.row : x.row); }
function newLeadDup(op) { const x = restore(NL_KEY).find(y => y.op === op), d = localDups(x.args.fields).pop(); if (d) openLead(d.row); else reload(); } // אחרי מיון בגיליון השורה זזה – מחפשים לפי הטלפון
function newLeadDrop(op) { failReport({ op, done: 'הוסר' }); store(NL_KEY, (restore(NL_KEY) || []).filter(x => x.op !== op)); render(); }
function newLeadAgain(op) {
  const x = (restore(NL_KEY) || []).find(y => y.op === op); if (!x) return;
  store(NL_KEY, restore(NL_KEY).filter(y => y.op !== op)); if (x.err) failReport({ op, done: 'נשלח שוב' });
  const { _op, ...args } = x.args; bgQueue('newLead', { ...args, force: !!x.dups || args.force }, 'הליד נשמר ברקע'); render();
}

/* ---------- כללי ---------- */
/* ---------- אחרי פגישה: חלון "פגישות שממתינות לעדכון" (אפרים ושמואל, 18.11.26) ---------- */
const pendMeets = () => (S.data && S.data.meetings) || [];
function meetBanner() {
  const n = pendMeets().length;
  if (!n) return '';
  return `<div class="card" style="background:var(--app-alert-bg);border-color:var(--amber);cursor:pointer;margin-bottom:10px" onclick="S.meetLater=false;showMeetings(true)">
    <b>&#x1F4CB; ${n === 1 ? 'פגישה אחת ממתינה' : n + ' פגישות ממתינות'} לעדכון</b>
    <div class="muted">${pendMeets().map(m => esc(m.name)).join(' · ')} – לחץ כדי לעדכן</div></div>`;
}
function showMeetings(force) {
  if (!pendMeets().length || (S.meetLater && !force) || document.getElementById('meetBox')) return;
  if (!force && pendMeets().every(m => m.later)) return; // נדחה ("אחר כך") היום במכשיר אחר
  S.meetIdx = 0; S.meetStep = 'held';
  const wrap = document.createElement('div');
  wrap.id = 'meetBox';
  wrap.style.cssText = 'position:fixed;inset:0;background:var(--shade);z-index:9998;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
  document.body.appendChild(wrap);
  meetRender();
}
function meetClose(later) {
  const w = document.getElementById('meetBox'); if (w) w.remove();
  if (later) {
    S.meetLater = true;
    const ids = pendMeets().map(m => m.id);
    (S.data.meetings || []).forEach(m => { m.later = true; });
    if (ids.length) call('seen', { kind: 'meet', ids }).catch(() => {}); // "אחר כך" – לא יקפוץ היום גם במכשירים האחרים
  }
  render();
}
function meetCur() { const l = pendMeets(); if (S.meetIdx >= l.length) S.meetIdx = 0; return l[S.meetIdx]; }
function meetRender() {
  const w = document.getElementById('meetBox'), m = meetCur();
  if (!w) return;
  if (!m) return meetClose();
  const l = pendMeets(), big = 'display:block;width:100%;margin:6px 0;text-align:right';
  let body = '';
  if (S.meetStep === 'held') body = `<h3 style="margin:6px 0">הפגישה התקיימה?</h3>
      <button class="btn" style="${big}" onclick="S.meetStep='doc';meetRender()">&#x2713; כן, הפגישה התקיימה</button>
      <button class="btn light" style="${big}" onclick="meetResched()">&#x1F4C5; נדחתה – לקבוע מועד חדש</button>
      <button class="btn light" style="${big}" onclick="S.meetStep='noshow';meetRender()">&#x2717; לא התקיימה</button>`;
  else if (S.meetStep === 'doc') body = `<h3 style="margin:6px 0">מילאת את סיכום הפגישה במסמך "סיכומי פגישות" של הלקוח?</h3>
      <button class="btn light" style="${big}" onclick="meetOpenDoc()">&#x1F4C4; פתח את מסמך הסיכומים</button>
      <button class="btn" style="${big}" onclick="S.meetStep='follow';S.meetG='ליד ליווי מקיף';S.meetC='';meetRender()">&#x2713; כן, הסיכום במסמך</button>`;
  else if (S.meetStep === 'follow') {
    const q = [['שבוע', 7], ['שבועיים', 14], ['חודש', 30]];
    body = `<h3 style="margin:6px 0">לפתוח ליד ליווי?</h3>
      <div class="row"><span class="muted">סוג:</span>
        ${['ליד ליווי מקיף', 'ליד ליווי בסיסי'].map(g => `<button class="btn light${S.meetG === g ? ' on' : ''}" onclick="S.meetG='${g}';meetRender()">${g.replace('ליד ', '')}</button>`).join('')}</div>
      <div class="row" style="margin-top:6px"><span class="muted">אצל:</span>
        ${['אפרים', 'נריה'].map(c => `<button class="btn light${S.meetC === c ? ' on' : ''}" onclick="S.meetC='${c}';meetRender()">${c}</button>`).join('')}</div>
      <div class="row" style="margin-top:6px"><span class="muted">תאריך חזרה:</span>
        ${q.map(([t, d]) => `<button class="btn light" onclick="document.getElementById('meetK').value='${iso(addDays(today0(), d))}';showMeetDay()">${t}</button>`).join('')}
        <input type="date" id="meetK" value="${S.meetK || iso(addDays(today0(), 7))}" oninput="showMeetDay()" onchange="showMeetDay()"><span id="meetKDay" class="muted"></span></div>
      <button class="btn" style="${big};margin-top:10px" onclick="meetSave('follow')">&#x2713; אישור – לפתוח ${esc(S.meetG)}${S.meetC ? ' אצל ' + esc(S.meetC) : ''} ולסגור את הפגישה</button>
      <button class="btn light" style="${big}" onclick="meetSave('none')">לא לפתוח ליד ליווי – רק לסגור את הפגישה</button>`;
  } else if (S.meetStep === 'noshow') body = `<h3 style="margin:6px 0">הפגישה לא התקיימה</h3>
      <div class="muted">שורת "רכש פגישה" תעבור ל"סיום" (סיבה: הפגישה לא התקיימה). אם רוצים לנסות לקבוע שוב – עדיף "נדחתה".</div>
      <textarea id="meetNote" style="width:100%;min-height:60px;margin-top:6px" placeholder="הערה (לא חובה): למה לא התקיימה"></textarea>
      <button class="btn" style="${big}" onclick="meetSave('noshow')">&#x2713; אישור – לסגור</button>`;
  w.innerHTML = `<div class="card" style="max-width:440px;width:100%;margin:auto">
    <div class="muted">${l.length > 1 ? `פגישה ${S.meetIdx + 1} מתוך ${l.length} שממתינות לעדכון` : 'פגישה שממתינה לעדכון'}</div>
    <h2 style="margin:4px 0">${esc(m.name)}</h2><div class="muted">${esc(m.label)}</div>
    ${body}
    <div class="row" style="margin-top:10px">
      ${S.meetStep !== 'held' ? `<button class="btn ghost" onclick="S.meetStep='held';meetRender()">&#x2192; חזרה</button>` : ''}
      ${l.length > 1 ? `<button class="btn ghost" onclick="S.meetIdx=(S.meetIdx+1)%${l.length};S.meetStep='held';meetRender()">לפגישה הבאה</button>` : ''}
      <button class="btn ghost" onclick="meetClose(true)">אחר כך</button></div></div>`;
  showMeetDay();
}
function showMeetDay() {
  const el = document.getElementById('meetK'), out = document.getElementById('meetKDay');
  if (!el || !out) return;
  S.meetK = el.value;
  const d = dayName(el.value), wk = /שישי|שבת/.test(d);
  out.textContent = d; out.style.background = wk ? 'var(--app-alert-bg)' : ''; out.style.fontWeight = wk ? '700' : '';
}
function meetRow(m) { return S.rows.find(x => v(x, 'AO') === m.id) || rowByNum(m.row); }
function meetRef(m) { const r = meetRow(m); return { row: r ? r.row : m.row, fp: r ? r.fp : '', id: m.id }; }
function meetResched() {
  const r = meetRow(meetCur());
  meetClose(true);
  if (r) { openLead(r.row); toast('קבע מועד חדש בכרטיס: "קביעת פגישה עם אפרים"'); }
}
async function meetOpenDoc() {
  const m = meetCur(), win = window.open('', '_blank');
  try {
    busy(true);
    const res = await call('meetDoc', meetRef(m));
    if (win) win.location = res.url; else location.href = res.url;
  } catch (e) { if (win) win.close(); toast(e.message || String(e), true); } finally { busy(false); }
}
async function meetSave(kind) {
  const m = meetCur(), a = meetRef(m);
  if (kind === 'noshow') { a.outcome = 'noshow'; a.note = (document.getElementById('meetNote') || {}).value || ''; }
  else {
    a.outcome = 'held';
    if (kind === 'follow') {
      const k = (document.getElementById('meetK') || {}).value;
      if (!S.meetC) return toast('בחר אצל מי ליד הליווי: אפרים או נריה', true);
      if (!k) return toast('בחר תאריך חזרה', true);
      a.follow = { G: S.meetG, C: S.meetC, K: k };
    }
  }
  // חיווי בתוך החלון (אפרים, 06.12.26): "שומר…" וההודעות הכלליות הוסתרו מאחורי החלון, והלחיצה נראתה כאילו לא עשתה כלום
  const box = document.querySelector('#meetBox .card'), btns = box ? [...box.querySelectorAll('button')] : [];
  const okMsg = kind === 'follow' ? `נפתח ${S.meetG} אצל ${S.meetC}, והפגישה נסגרה` : kind === 'noshow' ? 'הפגישה סומנה שלא התקיימה ונסגרה' : 'הפגישה נסגרה';
  const say = (html, bg) => {
    let el = document.getElementById('meetMsg');
    if (!el && box) { el = document.createElement('div'); el.id = 'meetMsg'; box.appendChild(el); }
    if (el) { el.style.cssText = `margin-top:10px;padding:10px 12px;border-radius:var(--radius-md);font-weight:700;background:${bg}`; el.innerHTML = html; }
  };
  btns.forEach(b => b.disabled = true);
  say('<span style="display:inline-flex;align-items:center;gap:10px;font-size:17px;color:var(--blue)"><span class="sp" style="width:20px;height:20px;border-width:3px;display:inline-block"></span>שומר…</span>', 'var(--surface);border:2px solid var(--blue)');
  try {
    const res = await call('meetDone', a);
    (res.rows || []).forEach(patchRow);
    S.data.meetings = pendMeets().filter(x => x.id !== m.id);
    saveCache();
    S.meetStep = 'held'; S.meetK = '';
    const more = pendMeets().length;
    say(`&#x2705; נשמר: ${esc(okMsg)}${more ? '<div style="font-weight:400;margin-top:4px">עוברים לפגישה הבאה…</div>' : ''}`, 'var(--app-btn-invoices)');
    setTimeout(() => { if (pendMeets().length) meetRender(); else meetClose(); render(); }, 1500);
  } catch (e) {
    btns.forEach(b => b.disabled = false);
    say('&#x26A0; לא נשמר: ' + esc(heErr(e.message || String(e))) + '<div style="font-weight:400;margin-top:4px">אפשר לנסות שוב.</div>', 'var(--danger-bg)');
  }
}
/* ---------- פניות שירות (19.11.26) ---------- */
function serviceStatusCard(r) {
  const H = v(r, 'H'), C = v(r, 'C');
  return `<div class="card"><label>&#x1F6CE; פניית שירות · ${H === 'פעיל' ? 'פתוחה' : 'טופלה'}</label>
    ${H === 'פעיל' ? `<textarea id="svcDone" placeholder="איך הפנייה טופלה? (חובה)"></textarea>
      <div class="row" style="margin-top:6px"><button class="btn" onclick="serviceDone()">&#x2713; טופל – לסגור את הפנייה</button></div>`
      : `<div class="row"><button class="btn light" onclick="setStatus('פעיל')">לפתוח מחדש</button></div>`}
    <label>העברה לטיפול</label>
    <div class="row">${S.data.handlers.map(h => `<button class="btn ${h === C ? 'on' : 'light'}" ${h === C ? 'disabled' : ''} onclick="transfer('${h}')">${h}</button>`).join('')}</div></div>`;
}
async function serviceDone() {
  const t = (document.getElementById('svcDone') || {}).value.trim();
  if (!t) return toast('כתוב בקצרה איך הפנייה טופלה', true);
  bgWrite('setStatus', { ...ref(), status: 'סיום', note: '[טופל] ' + t }, 'הפנייה נסגרה', { H: 'סיום', K: '', I: addLine(stampNow() + ' ' + S.data.me + ': [טופל] ' + t) }, { cb: null });
  clearDrafts(S.currentId);
  openLead(S.current.row, true);
}
function serviceNewCard(r) {
  const toSun = (7 - today0().getDay()) % 7 || 7;
  const q = [['מחר', 1], ['ראשון הקרוב', toSun], ['שבוע', 7]];
  return `<div class="card"><details id="svcBox"><summary>&#x1F6CE; פנייה חדשה מהלקוח (פניית שירות)</summary>
    <div class="muted" style="margin:6px 0">שורה חדשה בשלב "פניית שירות" עם פרטי הלקוח. מופיעה במסך "היום" של המטפל, עם תאריך חזרה וסיכום, עד שמסמנים "טופל".</div>
    <label>במה מדובר? *</label><textarea id="svcNote" placeholder="למשל: שאלה על חשבונית, ביקש לדבר עם היועץ…"></textarea>
    <div class="row" style="margin-top:6px"><span class="muted">מי מטפל:</span>
      ${S.data.handlers.map(h => `<button class="btn light${h === S.data.me ? ' on' : ''} svcC" data-h="${esc(h)}" onclick="document.querySelectorAll('.svcC').forEach(b=>b.classList.toggle('on',b===this))">${esc(h)}</button>`).join('')}</div>
    <div class="row" style="margin-top:6px"><span class="muted">תאריך חזרה:</span>
      ${q.map(([t, d]) => `<button class="btn light" onclick="document.getElementById('svcK').value='${iso(addDays(today0(), d))}'">${t}</button>`).join('')}
      <input type="date" id="svcK" value="${iso(addDays(today0(), 1))}" style="max-width:170px"></div>
    <div class="row" style="margin-top:8px"><button class="btn" onclick="serviceNew()">&#x2713; פתח פניית שירות</button></div>
  </details></div>`;
}
async function serviceNew() {
  const note = document.getElementById('svcNote').value.trim();
  const on = document.querySelector('.svcC.on'), K = document.getElementById('svcK').value;
  if (!note) return toast('כתוב במה מדובר בפנייה', true);
  if (!on) return toast('בחר מי מטפל', true);
  bgQueue('service', { ...ref(), note, C: on.dataset.h, K }, 'פניית השירות נשמרת ברקע', v(S.current, 'A'));
  const d = restore(DRAFT_KEY) || {}; delete d[S.currentId + ':svcNote']; store(DRAFT_KEY, d);
  openLead(S.current.row, true);
}
/* ---------- פניית שירות מהירה + הכתבה קולית (אפרים, 25.11.26) ----------
 * בכיוון ההפוך: פותחים פנייה ובוחרים לקוח מהרשימה, במקום לחפש כרטיס. אפשר גם להכתיב בקול,
 * והשרת (svcParse) ממלא את הטופס: לקוח, תוכן, תאריך חזרה ומטפל. נפתח רק אחרי לחיצה על "פתח". */
function svcState() {
  if (!S.svc) S.svc = { q: '', row: null, alts: [], note: '', C: S.data.me, K: iso(addDays(today0(), 1)), heard: '', transcript: '' };
  return S.svc;
}
function openSvc() { S.svc = null; svcState(); go('svc'); }
/** לקוחות לבחירה: שורות שאינן ליד/פנייה, אחת לכל לקוח (קודם לקוחות פעילים בליווי/צמיחה, אחר כך החדשה ביותר) */
function svcClients() {
  const rank = r => (r.active && CLIENT_STAGES.includes(v(r, 'G')) ? 0 : r.active ? 1 : 2);
  const list = S.rows.filter(r => !r.follow && !r.hidden && v(r, 'A')).sort((a, b) => rank(a) - rank(b) || b.row - a.row);
  const out = [];
  list.forEach(r => { if (!out.some(x => sameClient(x, r) || (v(x, 'A') === v(r, 'A') && !phonesOf(x).length))) out.push(r); });
  return out;
}
function svcPick(n) { const st = svcState(); st.row = n; if (n) st.alts = []; render(); }
function svcFilter(q) {
  const st = svcState(); st.q = q;
  const el = document.getElementById('svcRes'); if (el) el.innerHTML = svcResults();
}
function svcResults() {
  const st = svcState(), q = st.q.trim().toLowerCase();
  if (!q) return '';
  const words = q.split(/\s+/);
  // רק שם, טלפון ומייל (לא סיכום השיחה – שם מוזכרים שמות של אחרים)
  const key = r => ['A', 'B', 'D', 'E', 'F'].map(l => v(r, l)).join(' ').toLowerCase() + ' ' + phonesOf(r).join(' ');
  const rows = svcClients().filter(r => { const k = key(r); return words.every(w => k.includes(w)); }).slice(0, 8);
  return rows.length ? rows.map(svcClientBtn).join('') : '<div class="muted">לא נמצא לקוח בשם הזה</div>';
}
function svcClientBtn(r) {
  return `<div class="card lead" style="padding:8px 10px;margin:4px 0" onclick="svcPick(${r.row})"><div class="main">
    <div class="name">${esc(v(r, 'A'))}</div><div class="sub">${esc(productName(v(r, 'G')))}${v(r, 'C') ? ' · ' + esc(v(r, 'C')) : ''}${r.active ? '' : ' · לא פעיל'}</div></div></div>`;
}
function viewSvc() {
  const st = svcState(), r = st.row ? rowByNum(st.row) : null;
  const toSun = (7 - today0().getDay()) % 7 || 7;
  const q = [['מחר', 1], ['ראשון הקרוב', toSun], ['שבוע', 7]];
  const dict = S.dict;
  const dictSec = dict && dict !== 'wait' ? Math.floor((Date.now() - dict.t0) / 1000) : 0;
  return `<h2>&#x1F6CE; פניית שירות חדשה</h2>
  <div class="card" style="text-align:center">
    ${dict === 'wait' ? '<div class="muted">מתמלל ומבין את ההכתבה…</div>'
      : dict ? `<div style="font-size:22px;font-weight:bold;color:var(--danger)">&#x1F534; ${Math.floor(dictSec / 60)}:${String(dictSec % 60).padStart(2, '0')}</div>
        <div class="row" style="justify-content:center;margin-top:6px"><button class="btn" onclick="dictStop(false)">&#x23F9; סיום</button><button class="btn ghost" onclick="dictStop(true)">&#x2715; ביטול</button></div>`
      : `<button class="btn" style="font-size:17px;padding:10px 18px" onclick="dictStart()">&#x1F3A4; הכתבה בקול</button>
        <div class="muted" style="margin-top:6px">למשל: "לקוח ישראל ישראלי, ביקש חשבונית על נובמבר, חזרה ביום ראשון"</div>`}
    ${st.transcript ? `<div class="muted" style="margin-top:8px;text-align:right">שמעתי: "${esc(st.transcript)}"</div>` : ''}
  </div>
  <div class="card"><label>לקוח *</label>
    ${r ? `<div class="row" style="justify-content:space-between"><div><b>${esc(v(r, 'A'))}</b> <span class="muted">${esc(productName(v(r, 'G')))}${v(r, 'C') ? ' · ' + esc(v(r, 'C')) : ''}</span></div>
      <button class="btn ghost" style="padding:4px 10px" onclick="svcPick(null)">החלפה</button></div>`
      : `${st.heard ? `<div class="muted" style="margin-bottom:4px">לא בטוח מי "${esc(st.heard)}". בחר מהרשימה או חפש:</div>` : ''}
      ${st.alts.map(n => rowByNum(n)).filter(Boolean).map(svcClientBtn).join('')}
      <input type="search" id="svcQ" placeholder="חיפוש לקוח לפי שם או טלפון" value="${esc(st.q)}" oninput="svcFilter(this.value)">
      <div id="svcRes">${svcResults()}</div>`}
  </div>
  <div class="card"><label>במה מדובר? *</label>
    <textarea id="svcNoteQ" placeholder="למשל: שאלה על חשבונית, ביקש לדבר עם היועץ…" oninput="svcState().note=this.value">${esc(st.note)}</textarea>
    <div class="row" style="margin-top:6px"><span class="muted">מי מטפל:</span>
      ${S.data.handlers.map(h => `<button class="btn light${h === st.C ? ' on' : ''}" onclick="svcState().C=${jsq(h)};render()">${esc(h)}</button>`).join('')}</div>
    <div class="row" style="margin-top:6px"><span class="muted">תאריך חזרה:</span>
      ${q.map(([t, d]) => `<button class="btn light${st.K === iso(addDays(today0(), d)) ? ' on' : ''}" onclick="svcState().K='${iso(addDays(today0(), d))}';render()">${t}</button>`).join('')}
      <input type="date" value="${st.K}" style="max-width:170px" onchange="svcState().K=this.value;render()"></div>
    ${st.K ? `<div class="muted" style="margin-top:4px">${dayName(st.K)}, ${ddmm(st.K)}</div>` : ''}
    <div class="row" style="margin-top:10px"><button class="btn" onclick="svcSubmit()">&#x2713; פתח פניית שירות</button></div>
  </div>`;
}
async function svcSubmit() {
  const st = svcState(), r = st.row && rowByNum(st.row);
  if (!r) return toast('בחר לקוח', true);
  if (!st.note.trim()) return toast('כתוב במה מדובר בפנייה', true);
  if (!st.C) return toast('בחר מי מטפל', true);
  bgQueue('service', { row: r.row, fp: r.fp, id: v(r, 'AO'), note: st.note.trim(), C: st.C, K: st.K }, 'פניית השירות של ' + v(r, 'A') + ' נשמרת ברקע', v(r, 'A'));
  S.svc = null;
  S.view = 'today'; render();
}
const DICT_MAX_SEC = 120;
async function dictStart(target) {
  if (S.dict || S.mic || S.recBusy) return toast('יש כבר הקלטה שפועלת', true);
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)) return toast('הדפדפן הזה לא מאפשר הקלטה. פתח את האפליקציה המותקנת.', true);
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) { return toast(window.PWA ? 'אין גישה למיקרופון. צריך לאשר מיקרופון לאפליקציה.' : 'בקישור הזה הדפדפן חוסם את המיקרופון. פתח את האפליקציה המותקנת.', true); }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t)) || '';
  let rec;
  try { rec = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32000 } : {}); }
  catch (e) { stream.getTracks().forEach(t => t.stop()); return toast('ההקלטה לא הצליחה להתחיל: ' + e.message, true); }
  const d = { rec, stream, chunks: [], t0: Date.now(), cancel: false, target: target || 'svc' };
  S.dict = d;
  rec.ondataavailable = e => { if (e.data && e.data.size) d.chunks.push(e.data); };
  rec.onstop = () => dictDone(d);
  rec.start(1000);
  d.tick = setInterval(() => {
    if (S.dict !== d) return clearInterval(d.tick);
    if ((Date.now() - d.t0) / 1000 >= DICT_MAX_SEC) return dictStop(false);
    if (d.target === 'svc') { if (S.view === 'svc') render(); return; }
    const el = document.getElementById('asT'); if (el) el.textContent = mmssOf((Date.now() - d.t0) / 1000);
  }, 1000);
  render();
}
function dictStop(cancel) {
  const d = S.dict; if (!d || d === 'wait') return;
  d.cancel = cancel; d.sec = (Date.now() - d.t0) / 1000;
  clearInterval(d.tick);
  try { if (d.rec.state !== 'inactive') d.rec.stop(); else dictDone(d); } catch (e) { dictDone(d); }
}
async function dictDone(d) {
  if (d.done) return; d.done = true;
  d.stream.getTracks().forEach(t => t.stop());
  if (d.cancel) { S.dict = null; render(); return; }
  const mime = (d.rec.mimeType || (d.chunks[0] && d.chunks[0].type) || 'audio/webm').split(';')[0];
  const blob = new Blob(d.chunks, { type: mime });
  if (d.sec < 1.5 || blob.size < 1500) { S.dict = null; render(); return toast('ההקלטה קצרה מדי', true); }
  if (d.target === 'as') { S.dict = null; return asSend({ data: await blobB64(blob), mime }); }
  S.dict = 'wait'; render();
  try {
    const clients = svcClients().map(r => [r.row, v(r, 'A'), productName(v(r, 'G')), v(r, 'C')]);
    const j = await call('svcParse', { data: await blobB64(blob), mime, clients });
    const st = svcState();
    st.transcript = j.transcript;
    if (j.row) { st.row = j.row; st.alts = []; st.heard = ''; }
    else { st.row = null; st.alts = j.alts; st.heard = j.heard || ''; st.q = j.alts.length ? '' : (j.heard || ''); }
    if (j.note) st.note = j.note;
    if (j.K) st.K = j.K;
    if (j.C) st.C = j.C;
    if (j.row && j.alts.length) toast('בדוק שזה הלקוח הנכון – יש עוד ' + j.alts.length + ' בשם דומה');
  } catch (e) { toast('ההכתבה לא הצליחה: ' + (e.message || e) + '. אפשר למלא ידנית.', true); }
  S.dict = null; render();
}
/* ---------- עוזר בקול / בטקסט בראש מסך הבית – מנהלים בלבד (אפרים, 25.11.26) ----------
 * מקליטים או כותבים: פניית שירות, ליד חדש, הערה ותאריך חזרה, או שאלה על המצב.
 * השרת (assist) מבין מה רוצים ומחזיר הצעה. שום דבר לא נכתב לגיליון בלי לחיצה על אישור. */
function mmssOf(sec) { sec = Math.floor(sec); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
function asCard() {
  const d = S.dict && S.dict !== 'wait' && S.dict.target === 'as' ? S.dict : null;
  const a = S.as || {};
  return `<div class="card" style="border-color:var(--teal)">
    ${d ? `<div style="text-align:center"><div style="font-size:22px;font-weight:bold;color:var(--danger)">&#x1F534; <span id="asT">${mmssOf((Date.now() - d.t0) / 1000)}</span></div>
        <div class="row" style="justify-content:center;margin-top:6px"><button class="btn" onclick="dictStop(false)">&#x23F9; סיום ושליחה</button><button class="btn ghost" onclick="dictStop(true)">&#x2715; ביטול</button></div></div>`
    : a.busy ? `<div class="muted" style="text-align:center;padding:8px">&#x23F3; חושב… (כ-15 שניות)</div>`
    : `<div class="row" style="flex-wrap:nowrap;gap:6px"><button class="btn" style="flex:none;font-size:16px" onclick="dictStart('as')" title="הקלטה">&#x1F3A4; הקלטה</button>
        <input id="asText" placeholder="${S.asHist && S.asHist.length ? 'שאלת המשך… (או לחץ סגירה לנושא חדש)' : (S.data.canClients ? 'שאלה, פנייה, ליד חדש או הערה…' : 'שאלה על הלידים שלך, ליד חדש או הערה…')}" style="flex:1;min-width:0" onkeydown="if(event.key==='Enter')asSendText()">
        <button class="btn light" style="flex:none" onclick="asSendText()">שלח</button></div>
      ${a.res || (S.asHist && S.asHist.length) ? '' : `<div class="muted" style="margin-top:6px">${S.data.canClients ? 'למשל: "כמה לקוחות יש אצל אליחי?" · "פניית שירות ליוסף, ביקש חשבונית, חזרה ביום ראשון" · "ליד חדש דוד 052…"' : 'למשל: "למי אני צריך לחזור השבוע?" · "מה קורה עם יוסי?" · "ליד חדש דוד 052…" · "תרשום אצל יוסי שביקש לחזור אליו ביום ראשון"'}</div>`}`}
    ${asHistHtml(a.res ? 1 : 0)}
    ${a.res && !a.busy && !d ? asResult(a.res) : ''}
  </div>`;
}
/** השיחה הקודמת (שאלות המשך): נשמרת רק בטלפון עד "סגירה" או עד שסוגרים את האפליקציה */
function asHistHtml(skipLast) {
  const h = (S.asHist || []).slice(0, skipLast ? -1 : undefined);
  return h.length ? `<div style="margin-top:8px;border-top:1px solid var(--line);padding-top:6px">${h.map(x =>
    `<div class="muted" style="margin-top:4px">&#x2753; ${esc(x.q)}</div><div style="margin-bottom:4px">${esc(x.a)}</div>`).join('')}</div>` : '';
}
function asSendText() {
  const el = document.getElementById('asText'), text = el ? el.value.trim() : '';
  if (!text) return toast('כתוב מה צריך, או לחץ על הקלטה', true);
  asSend({ text });
}
async function asSend(args) {
  S.asHist = S.asHist || [];
  args.history = S.asHist.map(x => ({ q: x.q, a: x.a, f: x.f }));
  S.as = { busy: true }; S.asMore = 0; if (S.view === 'today') render();
  try { S.as = { res: await call('assist', args) }; }
  catch (e) { S.as = {}; toast('העוזר לא הצליח: ' + (e.message || e), true); }
  const r = S.as.res;
  if (r) S.asHist = S.asHist.concat([{ q: r.transcript || args.text || '', a: r.answer || ({ service: 'פתחתי טופס פניית שירות', lead: 'פתחתי טופס ליד חדש', note: 'הצעתי הערה לשמירה', edit: 'הצעתי שינוי פרטים' }[r.intent] || ''), f: r.filter || null }]).slice(-6);
  if (r && r.intent === 'service') return asToService(r);
  if (r && r.intent === 'lead') return asToLead(r);
  if (S.view !== 'today') go('today'); else render();
}
function asClear() { S.as = {}; S.asHist = []; render(); }
function asRowsHtml(rows) {
  const list = rows.map(rowByNum).filter(r => r && !r.hidden);
  const shown = list.slice(0, S.asMore ? 300 : 20);
  return shown.map(leadItem).join('') + (list.length > shown.length ? `<div class="row" style="justify-content:center"><button class="btn light" onclick="S.asMore=1;render()">להציג את כל ${list.length}</button></div>` : '');
}
function asPickRow(n) { const r = S.as.res; r.alts = r.alts.filter(x => x !== n).concat(r.row ? [r.row] : []); r.row = n; render(); }
function asResult(r) {
  const heard = r.transcript ? `<div class="muted" style="margin-top:8px">שמעתי: "${esc(r.transcript)}"</div>` : '';
  const close = `<button class="btn ghost" style="padding:4px 10px" onclick="asClear()">&#x2715; סגירה</button>`;
  if (r.intent === 'note') {
    const row = r.row && rowByNum(r.row);
    return `${heard}<div style="margin-top:8px"><b>&#x1F4DD; הערה ותאריך חזרה</b></div>
      ${row ? `<div style="margin-top:4px"><b>${esc(v(row, 'A'))}</b> <span class="muted">${esc(productName(v(row, 'G')))}${v(row, 'C') ? ' · ' + esc(v(row, 'C')) : ''}</span></div>`
        : `<div class="muted">לא מצאתי בוודאות את "${esc(r.heard)}".</div>`}
      ${r.alts.length ? `<div class="muted" style="margin-top:4px">${row ? 'או אולי:' : 'בחר:'}</div>${r.alts.map(rowByNum).filter(Boolean).map(x => `<div class="card lead" style="padding:6px 10px;margin:3px 0" onclick="asPickRow(${x.row})"><div class="main"><div class="name">${esc(v(x, 'A'))}</div><div class="sub">${esc(productName(v(x, 'G')))}${v(x, 'C') ? ' · ' + esc(v(x, 'C')) : ''}</div></div></div>`).join('')}` : ''}
      <label>הערה לסיכום</label><textarea id="asNote" oninput="S.as.res.note=this.value">${esc(r.note)}</textarea>
      <label>תאריך חזרה (לא חובה)</label><input type="date" value="${r.K}" style="max-width:170px" onchange="S.as.res.K=this.value;render()">${r.K ? ` <span class="muted">${dayName(r.K)}</span>` : ''}
      <div class="row" style="margin-top:8px"><button class="btn" onclick="asSaveNote()" ${row ? '' : 'disabled'}>&#x2713; שמור</button>${close}</div>`;
  }
  if (r.intent === 'edit') {
    const row = r.row && rowByNum(r.row);
    const names = { A: 'שם', B: 'שם העסק', E: 'טלפון', D: 'מייל' };
    return `${heard}<div style="margin-top:8px"><b>&#x270F; שינוי פרטים</b></div>
      ${row ? `<div style="margin-top:4px"><b>${esc(v(row, 'A'))}</b> <span class="muted">${esc(productName(v(row, 'G')))}${v(row, 'C') ? ' · ' + esc(v(row, 'C')) : ''}</span></div>`
        : `<div class="muted">לא מצאתי בוודאות את "${esc(r.heard)}".</div>`}
      ${r.alts.length ? `<div class="muted" style="margin-top:4px">${row ? 'או אולי:' : 'בחר:'}</div>${r.alts.map(rowByNum).filter(Boolean).map(x => `<div class="card lead" style="padding:6px 10px;margin:3px 0" onclick="asPickRow(${x.row})"><div class="main"><div class="name">${esc(v(x, 'A'))}</div><div class="sub">${esc(productName(v(x, 'G')))}${v(x, 'C') ? ' · ' + esc(v(x, 'C')) : ''}</div></div></div>`).join('')}` : ''}
      ${Object.entries(r.edit || {}).map(([c, val]) => `<label>${names[c]}${row && v(row, c) ? ' <span class="muted">(עכשיו: ' + esc(v(row, c)) + ')</span>' : ''}</label><input value="${esc(val)}" oninput="S.as.res.edit['${c}']=this.value">`).join('')}
      <div class="row" style="margin-top:8px"><button class="btn" onclick="asSaveEdit()" ${row ? '' : 'disabled'}>&#x2713; שמור</button>${close}</div>`;
  }
  // שאלה / לא ברור
  return `${heard}<div style="margin-top:8px;font-size:17px"><b>${esc(r.answer || 'לא הבנתי. נסה לנסח אחרת.')}</b></div>
    ${r.rows && r.rows.length ? `<details style="margin-top:6px" ${r.rows.length <= 5 ? 'open' : ''}><summary>להציג (${r.rows.length})</summary>${asRowsHtml(r.rows)}</details>` : ''}
    <div class="row" style="margin-top:8px">${close}</div>`;
}
async function asSaveNote() {
  const r = S.as.res, row = rowByNum(r.row);
  if (!row) return toast('בחר שורה', true);
  const note = String(r.note || '').trim();
  if (!note && !r.K) return toast('אין מה לשמור', true);
  const base = { row: row.row, fp: row.fp, id: v(row, 'AO') };
  if (note) bgWrite('addNote', { ...base, text: note }, 'ההערה נשמרה', { I: addLine(stampNow() + ' ' + S.data.me + ': ' + note) }, undefined, row);
  if (r.K) bgWrite('setNext', { ...base, value: r.K }, note ? 'ההערה ותאריך החזרה נשמרו' : 'תאריך החזרה נקבע', { K: dispDate(r.K) }, { cb: null }, row);
  S.as = {}; render();
  openLead(row.row);
}
async function asSaveEdit() {
  const r = S.as.res, row = rowByNum(r.row);
  if (!row) return toast('בחר שורה', true);
  const changes = {};
  Object.entries(r.edit || {}).forEach(([c, val]) => { val = String(val || '').trim(); if (val && val !== v(row, c)) changes[c] = { old: row.values[ci(c)] || '', value: val }; });
  if (!Object.keys(changes).length) return toast('אין שינוי לשמור', true);
  bgUpdate(row, changes, 'הפרטים עודכנו');
  S.as = {}; render();
  openLead(row.row);
}
function asToService(r) {
  S.svc = { q: r.row || r.alts.length ? '' : (r.heard || ''), row: r.row, alts: r.row ? [] : r.alts, note: r.note, C: r.C || S.data.me,
    K: r.K || iso(addDays(today0(), 1)), heard: r.row ? '' : r.heard, transcript: r.transcript };
  S.as = {};
  if (S.view === 'svc') render(); else go('svc');
  if (r.row && r.alts.length) toast('בדוק שזה הלקוח הנכון – יש עוד ' + r.alts.length + ' בשם דומה');
}
function asToLead(r) {
  const L = r.lead || {};
  S.as = {};
  if (S.view === 'new') render(); else go('new');
  const set = (id, val) => { const el = document.getElementById(id); if (el && val) { el.value = val; el.classList.add('changed'); saveDraft(el); } };
  set('n_A', L.A); set('n_E', L.E); set('n_D', L.D); set('n_K', r.K);
  set('n_note', [r.note, L.B ? 'עסק: ' + L.B : ''].filter(Boolean).join('\n'));
  const g = document.getElementById('n_G'); if (g && L.G) g.value = L.G;
  const c = document.getElementById('n_C'); if (c && r.C) c.value = r.C;
  toast('מילאתי את פרטי הליד – בדוק ושמור');
  if (L.E || L.D) checkDup();
}
/* ---------- שמירה באנשי קשר (אפרים, 19.11.26) ----------
 * נפתח חלון "איש קשר חדש" של Google כשהפרטים כבר מלאים, ורק לוחצים שמירה (שמואל, 27.12.26 – במקום הורדת קובץ).
 * האיש נשמר בחשבון Google הראשי של הטלפון ומופיע באנשי הקשר דרך הסנכרון. באייפון נשאר הכרטיס (vCard), שפותח שם חלון שמירה. השם: "<שם> - ליד יעדים", ובשורות שאינן ליד – "<שם> - לקוח יעדים" (שמואל 29.12.26). */
/** הדף של Google (כשהחלון שלנו לא פעיל למשתמש, או כגיבוי) */
function googleContact(r, intl, mail) {
  const q = { givenname: v(r, 'A') || 'ללא שם', familyname: r.isLead ? '- ליד יעדים' : '- לקוח יעדים', phone: intl };
  if (mail) q.email = mail;
  const l = document.createElement('a');
  l.href = 'https://contacts.google.com/new?' + Object.keys(q).map(k => k + '=' + encodeURIComponent(q[k])).join('&');
  l.target = '_blank'; l.rel = 'noopener noreferrer';
  document.body.appendChild(l); l.click(); l.remove();
}
/** אישור גישה לאנשי הקשר של המשתמש עצמו. תקף כשעה ונשמר רק בזיכרון. חייב להיקרא ישר מהלחיצה (Google פותח חלון) */
function contactToken() {
  if (S.ctok && S.ctok.till > Date.now()) return Promise.resolve(S.ctok.t);
  return new Promise((ok, no) => {
    let hint = ''; try { hint = localStorage.getItem('yaadim-login-hint') || ''; } catch (e) { }
    google.accounts.oauth2.initTokenClient({
      client_id: PWA.clientId, scope: CONTACT_SCOPE, login_hint: hint, prompt: '',
      callback: a => {
        if (a.error || !google.accounts.oauth2.hasGrantedAllScopes(a, CONTACT_SCOPE)) return no(new Error('לא אושרה גישה לאנשי הקשר'));
        S.ctok = { t: a.access_token, till: Date.now() + (Number(a.expires_in) - 120) * 1000 };
        ok(a.access_token);
      },
      error_callback: e => no(new Error(e && e.type === 'popup_closed' ? 'החלון של Google נסגר לפני האישור' : 'החלון של Google לא נפתח'))
    }).requestAccessToken();
  });
}
const CONTACT_SCOPE = 'https://www.googleapis.com/auth/contacts';
/** חלון שמירת איש קשר בתוך האפליקציה (שמואל 29.12.26: הדף של Google לא נוח). נשמר בחשבון Google של המשתמש ומגיע לטלפון בסנכרון */
function contactBox(c, viaGoogle) {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;inset:0;background:var(--shade);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
  const fld = (k, t, type, val) => `<label style="display:block;margin-top:10px">${t}<input data-c="${k}" type="${type}" value="${esc(val)}" ${type === 'text' ? '' : 'dir="ltr"'} style="width:100%;margin-top:4px"></label>`;
  wrap.innerHTML = `<div class="card" style="max-width:420px;width:100%;margin:0">
    <h3 style="margin-top:0">הוספה לאנשי הקשר</h3>
    ${fld('name', 'שם', 'text', c.name)}${fld('phone', 'טלפון', 'tel', c.phone)}${c.p2 ? fld('p2', 'טלפון נוסף', 'tel', c.p2) : ''}${c.mail ? fld('mail', 'מייל', 'email', c.mail) : ''}
    <div data-m style="display:none;margin-top:12px"></div>
    <div style="display:flex;gap:8px;margin-top:16px"><button class="btn" data-k="save" style="flex:1">שמירה</button><button class="btn ghost" data-k="x">ביטול</button></div></div>`;
  const get = k => { const el = wrap.querySelector(`[data-c="${k}"]`); return el ? el.value.trim() : ''; };
  const btn = wrap.querySelector('[data-k="save"]'), msg = wrap.querySelector('[data-m]');
  const intl = p => { const d = p.replace(/\D/g, ''); return d.startsWith('0') ? '+972' + d.slice(1) : '+' + d; };
  wrap.querySelector('[data-k="x"]').onclick = () => wrap.remove();
  btn.onclick = async () => {
    const name = get('name'), phones = [get('phone'), get('p2')].filter(p => p.replace(/\D/g, '').length >= 9), mail = get('mail');
    if (!name || !phones.length) return toast('צריך שם ומספר טלפון', true);
    btn.disabled = true; btn.textContent = 'שומר…'; msg.style.display = 'none';
    try {
      const t = await contactToken();
      const res = await fetch('https://people.googleapis.com/v1/people:createContact?personFields=names', {
        method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
        body: JSON.stringify({ names: [{ givenName: name }], phoneNumbers: phones.map(p => ({ value: intl(p), type: 'mobile' })), ...(mail ? { emailAddresses: [{ value: mail }] } : {}) })
      });
      if (!res.ok) { if (res.status === 401) S.ctok = null; throw new Error('Google לא שמר את איש הקשר (' + res.status + ')'); }
      wrap.remove(); toast('נשמר באנשי הקשר: ' + name);
    } catch (e) {
      btn.disabled = false; btn.textContent = 'לנסות שוב';
      msg.innerHTML = `<div class="muted">${esc(/[א-ת]/.test(e.message) ? e.message : 'אין חיבור לאינטרנט כרגע')}. איש הקשר לא נשמר.</div><button class="btn light" style="margin-top:8px;width:100%">לשמור דרך הדף של Google</button>`;
      msg.style.display = 'block'; msg.querySelector('button').onclick = () => { wrap.remove(); viaGoogle(); };
    }
  };
  document.body.appendChild(wrap);
}
async function saveContact() {
  const r = S.current, phone = v(r, 'E').replace(/\D/g, '');
  if (!phone) return toast('אין מספר טלפון', true);
  const name = (v(r, 'A') || 'ללא שם') + (r.isLead ? ' - ליד יעדים' : ' - לקוח יעדים');
  const intl = phone.startsWith('0') ? '+972' + phone.slice(1) : '+' + phone;
  const p2 = v(r, 'F').replace(/\D/g, ''), mail = clientEmail(r);
  if (!IS_IOS && S.data.contacts && window.PWA && window.google && google.accounts && google.accounts.oauth2) return contactBox({ name, phone, p2: p2.length >= 9 ? v(r, 'F') : '', mail }, () => googleContact(r, intl, mail));
  if (!IS_IOS) return googleContact(r, intl, mail);
  const vcf = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + name, 'N:;' + name + ';;;', 'TEL;TYPE=CELL:' + intl]
    .concat(p2.length >= 9 ? ['TEL;TYPE=CELL:' + (p2.startsWith('0') ? '+972' + p2.slice(1) : '+' + p2)] : [])
    .concat(mail ? ['EMAIL:' + mail] : []).concat(['END:VCARD']).join('\r\n');
  // באנדרואיד אי אפשר לפתוח מאתר את מסך "הוספת איש קשר" של הטלפון עצמו (נוסה 19.11.26 – לא עבד)
  const file = new File([vcf], name.replace(/[\/:*?"<>|]/g, '') + '.vcf', { type: 'text/x-vcard' });
  // תמיד הורדה (מסך השיתוף התנהג שונה בכל מכשיר)
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast('הכרטיס ירד – לחץ "פתח" בהודעה שלמטה ואז "שמור"');
}
/* כל שגיאה שמוצגת – בעברית (21.12.26). תקלה מוכרת מקבלת משפט ברור; לא מוכרת – בקשה לצילום מסך לשמואל עם קוד,
   והנוסח המקורי נשמר בשרת (errLog) כדי שאפשר יהיה לאתר אותו ולהוסיף לו תרגום. */
const HE_ERRS = [
  [/permission to access the File|File \S+ (may not exist|not found)/i, 'ההקלטה כבר לא נמצאת בשרת התמלול (נשמרת שם עד 48 שעות)'],
  [/failed to fetch|networkerror|load failed|network|connection|net::|ERR_[A-Z_]+|offline/i, 'אין חיבור לאינטרנט כרגע. כדאי לבדוק קליטה ולנסות שוב'],
  [/NotAllowedError|permission (denied|dismissed)|not allowed by the user agent/i, 'לא אושרה גישה למיקרופון. צריך לאשר אותה בהגדרות הדפדפן ולנסות שוב'],
  [/NotFoundError|requested device not found/i, 'לא נמצא מיקרופון במכשיר'],
  [/NotReadableError|could not start (audio|video) source/i, 'המיקרופון תפוס באפליקציה אחרת. לסגור אותה ולנסות שוב'],
  [/QuotaExceeded/i, 'אין מספיק מקום בזיכרון הטלפון'],
  [/AbortError|aborted/i, 'הפעולה בוטלה'],
  [/too many times|rate ?limit|quota|\b429\b|RESOURCE_EXHAUSTED/i, 'המערכת עמוסה כרגע. נסה שוב בעוד דקה'],
  [/\block\b|lock timeout/i, 'מישהו אחר שומר ממש עכשיו. נסה שוב בעוד כמה שניות'],
  [/timed? ?out|deadline|maximum execution time/i, 'הפעולה לקחה יותר מדי זמן. נסה שוב'],
  [/internal error|server error|unavailable|overloaded|try again later|simultaneous|\b50[0234]\b/i, 'השרת לא זמין כרגע. נסה שוב בעוד דקה'],
  [/too large|exceeds|\b413\b/i, 'הקובץ גדול מדי'],
  [/permission|access denied|forbidden|unauthori[sz]ed|\b40[13]\b/i, 'אין הרשאה לפעולה הזו. נא לשלוח צילום מסך לשמואל'],
  [/not found|does not exist|\b404\b|no item with the given/i, 'הפריט לא נמצא, אולי נמחק. כדאי לרענן ולנסות שוב']
];
const HE_BRANDS = /^(google|whatsapp|web|business|gemini|zoom|drive|calendar|sheets?|docs?|excel|pdf|cardcom|gmail|pwa|ok|id|off|on|test|l-\d+|\d+)$/i;
const EN_RUN = /[A-Za-z][A-Za-z0-9_'.:-]*(?:[\s,()\/-]+[A-Za-z0-9_'.:-]+)+/g;
function heErr(msg) {
  const s = String(msg == null ? '' : msg);
  const words = m => m[0].split(/[\s,()\/.:-]+/).filter(w => /[A-Za-z]{2}/.test(w) && !HE_BRANDS.test(w)).length;
  let runs = [...s.matchAll(EN_RUN)].filter(m => words(m) >= 2);
  if (!runs.some(m => HE_ERRS.some(([re]) => re.test(m[0])))) runs = runs.filter(m => words(m) >= 3); // לא מוכרת – רק משפט אנגלי של ממש
  if (!runs.length) return s;
  let a = runs[0].index; const last = runs[runs.length - 1], b = last.index + last[0].length;
  for (let m; (m = /^([A-Za-z0-9-]+|\(\d+\)):?\s+/.exec(s.slice(a))) && HE_BRANDS.test(m[1].replace(/[()]/g, ''));) a += m[0].length; // "Gemini (403):" נשאר בתחילית
  const en = s.slice(a, b);
  const hit = HE_ERRS.find(([re]) => re.test(en));
  let he;
  if (hit) he = hit[1];
  else {
    const code = Date.now().toString(36).slice(-5).toUpperCase();
    he = 'קרתה תקלה. נא לשלוח צילום מסך לשמואל (קוד ' + code + ')';
    try { call('errLog', { code, msg: s.slice(0, 500), view: S.view || '' }).catch(() => { }); } catch (e) { }
  }
  const pre = s.slice(0, a).replace(/שגיאה מ-?\s*\S*\s*\(\d+\)[\s:]*$/, '').replace(/[\s:(\-–]+$/, ''), post = s.slice(b).replace(/^[\s).:]+/, '');
  return (pre ? pre + ': ' : '') + he + (post ? '. ' + post : '');
}
function toast(msg, err) {
  const t = document.getElementById('toast');
  if (err) msg = heErr(msg);
  t.textContent = msg; t.className = err ? 'err' : ''; t.style.display = 'block';
  clearTimeout(S.tt); S.tt = setTimeout(() => t.style.display = 'none', err ? 6000 : 2500);
}
function busy(on) { document.getElementById('loading').style.display = on ? 'flex' : 'none'; }
/* ---------- מעבר לבד לגרסה חדשה (שמואל 29.12.26: אפרים ראה "שומר…" כי הדף נשאר פתוח על גרסה ישנה) ----------
 * כל 5 דקות, ובחזרה לאפליקציה, משווים את הגרסה שרצה לזו שבאתר. יש חדשה → הדף נטען מחדש, רק אחרי 3 דקות בלי נגיעה
 * וכשאין שמירה, הקלטה, חלון פתוח או טקסט שלא נשמר. אם אי אפשר – ליד השם מופיע "גרסה חדשה – לעדכון".
 * אחרי הטעינה חוזרים לאותו מסך ולאותו כרטיס. רק באפליקציה (לא בקישור הישן של גוגל). */
const VER_KEY = 'yaadim-ver-try', VER_RESUME = 'yaadim-ver-resume', VER_IDLE = 3 * 60 * 1000, VER_EVERY = 5 * 60 * 1000;
S.lastAct = Date.now(); S.verAt = Date.now();
['pointerdown', 'keydown', 'input', 'touchstart', 'wheel'].forEach(t => window.addEventListener(t, () => { S.lastAct = Date.now(); }, { capture: true, passive: true }));
/** דברים שטעינה מחדש הייתה קוטעת – גם בלחיצה ידנית לא מעדכנים */
function verBusy() { return !!(S.bgN || S.pumping || outbox().length || S.recBusy || S.mic || S.dict || S.erOpen || (S.as && S.as.busy) || document.getElementById('loading').style.display === 'flex' || document.getElementById('meetBox')); }
function verCanAuto() {
  if (!S.data || verBusy() || Date.now() - S.lastAct < VER_IDLE || missingNext()) return false;
  if (S.view === 'new' || S.view === 'svc' || (S.asHist || []).length) return false;
  if ([...document.body.children].some(el => /^999\d$/.test(el.style.zIndex))) return false; // חלון שאלה פתוח
  return ![...document.querySelectorAll('#panel textarea, #panel input, #main textarea, #main input')].some(el =>
    el.classList.contains('changed') || (el.tagName === 'TEXTAREA' && el.value.trim() && !el.dataset.old) || (['nextDate', 'nextHour'].includes(el.id) && el.value !== el.defaultValue));
}
async function verCheck() {
  if (!window.PWA || !window.APP_VER || S.verWork) return;
  S.verWork = true;
  try {
    if (!S.newVer) {
      if (Date.now() - S.verAt < VER_EVERY) return;
      S.verAt = Date.now();
      const m = (await (await fetch('sw.js', { cache: 'no-store' })).text()).match(/yaadim-(\d{12})/);
      if (!m || m[1] <= window.APP_VER) return;
      // האתר מתעדכן קובץ אחר קובץ: עוברים רק כשגם הדף וגם הקוד כבר חדשים
      const page = await (await fetch(location.pathname, { cache: 'reload' })).text();
      const code = await (await fetch('app.js?v=' + m[1], { cache: 'reload' })).text();
      if (!page.includes('app.js?v=' + m[1]) || !code.includes("APP_VER = '" + m[1] + "'")) return;
      S.newVer = m[1]; setWho(false);
    }
    const last = restore(VER_KEY) || {};
    if (last.v === S.newVer && Date.now() - last.at < 60 * 60 * 1000) return; // כבר נוסה – לא נכנסים ללולאת טעינות
    if (verCanAuto()) verReload(true);
  } catch (e) { /* אין רשת – ננסה בפעם הבאה */ } finally { S.verWork = false; }
}
function verReload(auto) {
  if (verBusy()) return auto ? undefined : toast('יש פעולה באמצע. כשתסתיים אפשר לעדכן', true);
  if (!auto && isTyping() && !confirm('יש טקסט שעוד לא נשמר. לעדכן בכל זאת?')) return;
  store(VER_KEY, { v: S.newVer, at: Date.now() });
  try { sessionStorage.setItem(VER_RESUME, JSON.stringify({ at: Date.now(), view: S.view, lead: S.current ? (S.currentId || S.current.row) : '', y: window.scrollY, py: document.getElementById('panel').scrollTop })); } catch (e) { }
  location.reload();
}
/** אחרי העדכון: חזרה למסך ולכרטיס שהיו פתוחים */
function verResume() {
  let x = null;
  try { x = JSON.parse(sessionStorage.getItem(VER_RESUME) || 'null'); sessionStorage.removeItem(VER_RESUME); } catch (e) { }
  if (!x || Date.now() - x.at > 2 * 60 * 1000 || !S.data) return;
  if (x.view && x.view !== S.view) go(x.view);
  const r = x.lead && S.rows.find(q => v(q, 'AO') === x.lead || q.row === x.lead);
  if (r) { openLead(r.row); document.getElementById('panel').scrollTop = x.py || 0; } else window.scrollTo(0, x.y || 0);
}
setInterval(verCheck, 30 * 1000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (S.current) S.lastAct = Date.now(); // חזרו לכרטיס פתוח (למשל מ-WhatsApp) – לא מעדכנים מתחת לידיים
  verCheck();
});

window.addEventListener('keydown', e => { if (e.key === 'Escape' && S.current) closeLead(); });
render();
// קיצור דרך מהאייקון (לחיצה ארוכה): ?svc=1 פותח ישר את מסך פניית השירות
if (/[?&]svc=1/.test(location.search)) { S.view = 'svc'; if (window.PWA) { history.replaceState({ view: 'today' }, '', location.pathname); history.pushState({ view: 'svc' }, ''); } }
startFromCache();
verResume();
reload(true);
