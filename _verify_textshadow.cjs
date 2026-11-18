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

  // 全页面滚动触发 IO 背景
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= height; y += 400) {
    await page.evaluate(v => window.scrollTo(0, v), y);
    await new Promise(r => setTimeout(r, 90));
  }

  // 检查关键文字的计算 text-shadow
  const checks = await page.evaluate(() => {
    const pick = sel => {
      const el = document.querySelector(sel);
      if (!el) return { sel, missing: true };
      return { sel, textShadow: getComputedStyle(el).textShadow };
    };
    return [
      pick('.main'), pick('.hero__title'), pick('.section__title'),
      pick('.section__lede'), pick('.work__title'), pick('.work__sub'),
      pick('.sidebar__nav-link')
    ];
  });

  async function shotTop(sel, file) {
    await page.evaluate(s => {
      const el = document.querySelector(s);
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY);
    }, sel);
    await new Promise(r => setTimeout(r, 350));
    await page.screenshot({ path: path.join(__dirname, '_diagshot', file) });
  }
  await shotTop('#stage-ai', 'txt_kyoto.png');
  await shotTop('#honors', 'txt_honors.png');
  await shotTop('.works', 'txt_works.png');

  console.log(JSON.stringify({ checks, jsErrors: errors }, null, 2));
  await browser.close();
})();
