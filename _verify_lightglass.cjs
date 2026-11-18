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

  // 全页面慢滚触发背景/图片加载
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= h; y += 380) { await page.evaluate(v => window.scrollTo(0, v), y); await new Promise(r => setTimeout(r, 90)); }

  const data = await page.evaluate(() => {
    const info = sel => {
      const el = document.querySelector(sel);
      if (!el) return { sel, missing: true };
      const cs = getComputedStyle(el);
      return { sel, color: cs.color, bg: cs.backgroundImage.slice(0, 220), blur: cs.backdropFilter, shadow: cs.textShadow };
    };
    return [
      info('#photography'),
      info('#photography .section__title'),
      info('#photography .section__lede'),
      info('#photography .section__num--display'),
      info('#photography .photo-item__caption'),
      info('#contact'),
      info('#contact .section__title'),
      info('#contact .contact__value'),
      info('#contact .contact__lede')
    ];
  });

  async function shot(sel, file, offset) {
    await page.evaluate((s, o) => { const el = document.querySelector(s); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + (o || 0)); }, sel, offset || 0);
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(__dirname, '_diagshot', file) });
  }
  await shot('#photography', 'photo_light.png', 60);
  await shot('#contact', 'contact_light.png', 0);

  console.log(JSON.stringify({ data, jsErrors: errors }, null, 2));
  await browser.close();
})();
