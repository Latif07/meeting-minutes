// Smoke test: opens the app, draws every screen, checks PDF, deadlines, reminders and backup.
// Run: npm run test:smoke   (needs Playwright: npm i -D playwright)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../../www');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
// Screens to draw: [name, code that returns the arguments (runs in the browser)]
const SCREENS = [['meetings'], ['meetingSetup'], ['meetingEdit', '[meetingNew().id]']];

(async () => {
  await new Promise(c => server.listen(0, c));
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });   // set CHROMIUM_PATH to use an existing Chromium
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
  await ctx.route(u => u.hostname !== 'localhost', r => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text()); });
  let failed = 0;
  const check = (name, ok, extra = '') => { console.log((ok ? 'OK   ' : 'FAIL ') + name + (extra ? ' — ' + extra : '')); if (!ok) failed++; };

  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__MEETING_APP, null, { timeout: 15000 }).catch(() => { });
  check('app opened', await page.evaluate(() => !!window.__MEETING_APP));

  for (const [name, argCode] of SCREENS) {
    const before = errors.length;
    try {
      await page.evaluate(([n, code]) => { const args = code ? eval(code) : []; go(n, ...args); }, [name, argCode || '']);
      await page.waitForTimeout(100);
      const empty = await page.evaluate(() => !document.querySelector('main').innerText.trim());
      check(`screen: ${name}`, errors.length === before && !empty, errors.slice(before).join(' | '));
    } catch (e) { check(`screen: ${name}`, false, e.message.split('\n')[0]); }
  }

  // Fake LocalNotifications plugin used by the reminder checks
  const fakePlugin = `const rec = { schedule: [], cancel: [] }, old = window.capPlugin;
    window.capPlugin = n => n === 'LocalNotifications' ? { cancel: async o => { rec.cancel.push(...o.notifications.map(x => x.id)); }, checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), schedule: async o => { rec.schedule.push(...o.notifications); } } : old(n);`;

  try {
    const pdf = await page.evaluate(async () => { const r = meetingNew(); r.decisions[0].text = 'Şğİ test'; const b = await meetingBuildPdf(r); const s = await b.text(); return { size: b.size, head: s.slice(0, 5), pages: (s.match(/\/Type \/Page\b/g) || []).length }; });
    check('PDF is generated (valid header, 2+ pages)', pdf.head === '%PDF-' && pdf.size > 5000 && pdf.pages >= 2, JSON.stringify(pdf));
  } catch (e) { check('PDF is generated', false, e.message.split('\n')[0]); }

  try {
    const m = await page.evaluate(async (fake) => {
      eval(fake + '; window.__rec = rec; window.__old = old;'); const rec = window.__rec;
      const r = meetingNew(), day = n => { const d = new Date(); d.setDate(d.getDate() + n); return localDateKey(d); };
      r.decisions = [{ text: 'Fair preparation', owner: 'Board', due: day(5), done: false }, { text: 'No deadline', owner: '', due: '', done: false }];
      meetingSave(); await meetingSyncReminders(false);
      const open = meetingOpenDecisions().map(x => x.d.text), planned = rec.schedule.length;
      go('meetings'); await new Promise(c => setTimeout(c, 100));
      const panel = document.body.innerText.includes('Fair preparation') && document.body.innerText.includes('Açık kararlar');
      r.decisions[0].done = true; rec.schedule.length = 0; await meetingSyncReminders(false);
      const after = { open: meetingOpenDecisions().map(x => x.d.text), planned: rec.schedule.length };
      window.capPlugin = window.__old; return { open, planned, panel, after };
    }, fakePlugin);
    check('decisions: sorted by deadline, 2 notifications, none once done', m.open[0] === 'Fair preparation' && m.planned === 2 && m.panel && m.after.planned === 0 && !m.after.open.includes('Fair preparation'), JSON.stringify(m));
  } catch (e) { check('decisions', false, e.message.split('\n')[0]); }

  try {
    const y = await page.evaluate(async () => {
      const r = meetingNew(); r.decisions = [{ text: 'Backup decision', owner: 'Board', due: '2030-01-05', done: false }]; MEETING.roles[0].person = 'Backup Person'; meetingSave();
      const backup = { app: 'meeting-minutes', v: 1, data: JSON.parse(JSON.stringify(MEETING)) };
      MEETING.reports = []; MEETING.roles = [{ id: 'x', role: 'Empty', person: '' }]; meetingSave();
      const file = () => new File([JSON.stringify(backup)], 'b.json', { type: 'application/json' });
      await meetingRestore(file()); const one = MEETING.reports.length; await meetingRestore(file());
      await meetingRestore(new File(['{"a":1}'], 'bad.json'));
      return { one, two: MEETING.reports.length, decision: MEETING.reports.some(x => x.decisions[0] && x.decisions[0].due === '2030-01-05'), person: MEETING.roles[0].person };
    });
    check('backup: restore is complete and a second restore adds no duplicates', y.two === y.one && y.one >= 1 && y.decision && y.person === 'Backup Person', JSON.stringify(y));
  } catch (e) { check('backup restore', false, e.message.split('\n')[0]); }

  try {
    const u = await page.evaluate(async () => {
      meetingNew(); go('meetings'); await new Promise(c => setTimeout(c, 100));
      const before = !!document.querySelector('#mtWarnBackup'); await meetingBackup(); await new Promise(c => setTimeout(c, 100));
      return { before, after: !!document.querySelector('#mtWarnBackup'), dirty: MEETING.dirty, date: !!MEETING.lastBackup };
    });
    check('backup warning: shown after changes, hidden after a backup', u.before && !u.after && u.dirty === false && u.date, JSON.stringify(u));
  } catch (e) { check('backup warning', false, e.message.split('\n')[0]); }

  try {
    const b = await page.evaluate(async (fake) => {
      eval(fake + '; window.__rec = rec; window.__old = old;'); const rec = window.__rec;
      MEETING.dirty = false; MEETING.dirtySince = 0; meetingNew(); await meetingSyncBackupReminder(false);
      const n = rec.schedule.find(x => x.id === 7300), hours = n ? Math.round((n.schedule.at.getTime() - MEETING.dirtySince) / 3600000) : -1;
      rec.schedule.length = 0; MEETING.dirty = false; await meetingSyncBackupReminder(false);
      window.capPlugin = window.__old; return { hours, afterBackup: rec.schedule.length };
    }, fakePlugin);
    check('backup reminder: 24 hours after the change, not set after a backup', b.hours === 24 && b.afterBackup === 0, JSON.stringify(b));
  } catch (e) { check('backup reminder', false, e.message.split('\n')[0]); }

  check('no uncaught errors in the console', errors.length === 0, errors.join(' | '));
  await browser.close(); server.close();
  console.log(failed ? `\n${failed} FAILED` : '\nAll passed');
  process.exit(failed ? 1 : 0);
})();
