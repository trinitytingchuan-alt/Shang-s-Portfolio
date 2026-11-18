const path = require('path');
const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FILE_NOT_FOUND/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  // AI deck 是内嵌在 modify2 的 ad-layout；直接打开 modify2 读 #ad-p2
  const url = 'file:///' + path.join(__dirname, 'modify2', 'index.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load' });
  const data = await page.evaluate(() => {
    const steps = Array.prototype.slice.call(document.querySelectorAll('#ad-p2 .ad-flow__step')).map(s => ({
      no: s.querySelector('.ad-flow__no') && s.querySelector('.ad-flow__no').textContent.trim(),
      name: s.querySelector('.ad-flow__name') && s.querySelector('.ad-flow__name').textContent.trim(),
      desc: s.querySelector('.ad-flow__desc') && s.querySelector('.ad-flow__desc').textContent.trim()
    }));
    const leads = Array.prototype.slice.call(document.querySelectorAll('#ad-p2 .ad-detail')).map(p => p.textContent.trim());
    return { steps, realDataLead: leads.find(t => t.indexOf('真实数据') >= 0) || null };
  });
  console.log(JSON.stringify({ data, jsErrors: errors }, null, 2));
  await browser.close();
})();
