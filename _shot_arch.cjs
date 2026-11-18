const path = require('path');
const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const url = 'file:///' + path.join(__dirname, 'modify2', 'index.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.body.style.scrollBehavior = 'auto'; });
  // 确保 ad-reveal 可见
  await page.evaluate(() => document.querySelectorAll('.ad-reveal').forEach(e => e.classList.add('ad-is-visible')));
  await new Promise(r => setTimeout(r, 300));
  const el = await page.$('#ad-p3');
  if (!el) { console.log('NO ad-p3'); await browser.close(); return; }
  await el.screenshot({ path: path.join(__dirname, '_diagshot', 'arch_pro2.png') });
  console.log('OK');
  await browser.close();
})();
