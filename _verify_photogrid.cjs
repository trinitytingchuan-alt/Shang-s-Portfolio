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

  const data = await page.evaluate(() => {
    const grid = document.querySelector('.photo-grid');
    const sec = document.querySelector('#photography');
    const gc = getComputedStyle(grid), sc = getComputedStyle(sec);
    return {
      grid: { background: gc.backgroundColor, blur: gc.backdropFilter, border: gc.borderTopWidth, padding: gc.paddingTop, shadow: gc.boxShadow },
      section: { background: sc.backgroundImage.slice(0, 160), blur: sc.backdropFilter },
      columnCount: gc.columnCount
    };
  });
  await page.evaluate(() => { const el = document.querySelector('#photography'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + 60); });
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: path.join(__dirname, '_diagshot', 'photo_flat.png') });
  console.log(JSON.stringify({ data, jsErrors: errors }, null, 2));
  await browser.close();
})();
