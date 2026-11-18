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
  const data = await page.evaluate(() => {
    const lede = document.querySelector('#ad-p3 .ad-lede').textContent.trim();
    const cells = Array.prototype.slice.call(document.querySelectorAll('#ad-p3 .ad-arch__cell')).map(c => ({
      name: c.querySelector('.ad-arch__name').textContent.trim(),
      duty: c.querySelector('.ad-arch__desc b') && c.querySelector('.ad-arch__desc b').textContent.trim(),
      bg: getComputedStyle(c).backgroundColor
    }));
    const stat = document.querySelector('#ai-deck .ad-stat');
    const boundary = Array.prototype.slice.call(document.querySelectorAll('#ad-p3 .ad-boundary__seg')).map(s=>s.textContent.trim().slice(0,30));
    const note = document.querySelector('#ad-p3 .ad-note').textContent.trim();
    return {
      ledeStart: lede.slice(0, 46),
      ledeHasAudit: lede.includes('可审计') && lede.includes('回溯'),
      cells, statBg: stat ? getComputedStyle(stat).backgroundColor : null,
      boundary, note
    };
  });
  await page.evaluate(() => { const el = document.querySelector('#ad-p3'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40); });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(__dirname, '_diagshot', 'arch_pro.png') });
  console.log(JSON.stringify({ data, jsErrors: errors }, null, 2));
  await browser.close();
})();
