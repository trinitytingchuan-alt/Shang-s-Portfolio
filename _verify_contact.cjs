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
  await page.evaluate(() => { const el = document.querySelector('#contact'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40); });
  await new Promise(r => setTimeout(r, 500));

  const data = await page.evaluate(() => {
    const el = document.querySelector('#contact');
    const cs = getComputedStyle(el);
    const title = document.querySelector('#contact .section__title');
    const value = document.querySelector('#contact .contact__value');
    return {
      backdropFilter: cs.backdropFilter || cs.webkitBackdropFilter,
      backgroundImage: cs.backgroundImage.slice(0, 300),
      borderTop: cs.borderTopWidth + ' ' + cs.borderTopColor,
      titleColor: title ? getComputedStyle(title).color : null,
      titleShadow: title ? getComputedStyle(title).textShadow : null,
      valueColor: value ? getComputedStyle(value).color : null
    };
  });
  await page.screenshot({ path: path.join(__dirname, '_diagshot', 'contact_glass.png') });
  console.log(JSON.stringify({ ...data, jsErrors: errors }, null, 2));
  await browser.close();
})();
