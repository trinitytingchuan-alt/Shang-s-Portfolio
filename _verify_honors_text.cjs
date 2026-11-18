const path = require('path');
const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FILE_NOT_FOUND/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  const url = 'file:///' + path.join(__dirname, 'modify2', 'index.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.body.style.scrollBehavior = 'auto'; });
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= h; y += 380) { await page.evaluate(v => window.scrollTo(0, v), y); await new Promise(r => setTimeout(r, 90)); }
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => { const el = document.querySelector('#honors'); if (el) el.scrollIntoView({ block: 'center' }); });
    await new Promise(r => setTimeout(r, 280));
    const done = await page.evaluate(() => !!document.querySelector('#honors').style.getPropertyValue('--lbg'));
    if (done) break;
  }
  const data = await page.evaluate(async () => {
    const pick = sel => { const el = document.querySelector(sel); if (!el) return { sel, missing: true }; const cs = getComputedStyle(el); return { sel, color: cs.color, shadow: cs.textShadow.slice(0, 260) }; };
    const el = document.querySelector('#honors');
    const lbg = el.style.getPropertyValue('--lbg');
    const m = lbg.match(/url\(['"]?(.*?)['"]?\)/); let nat = null;
    if (m) { const img = new Image(); img.src = m[1]; await img.decode().catch(()=>{}); nat = { w: img.naturalWidth, h: img.naturalHeight }; }
    return {
      bg: lbg, nat,
      texts: [
        pick('#honors .section__title'), pick('#honors .section__lede'),
        pick('#honors .honor__level'), pick('#honors .honor__title'),
        pick('#honors .honor__desc'), pick('#honors .honor__date')
      ]
    };
  });
  await page.evaluate(() => { const el = document.querySelector('#honors'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY); });
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: path.join(__dirname, '_diagshot', 'honors_hd_text.png') });
  console.log(JSON.stringify({ data, jsErrors: errors }, null, 2));
  await browser.close();
})();
