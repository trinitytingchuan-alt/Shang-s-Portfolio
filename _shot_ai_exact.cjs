const path = require('path');
const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const url = 'file:///' + path.join(__dirname, 'modify2', 'index.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.body.style.scrollBehavior = 'auto'; });

  // 全页面滚动触发所有 IO
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= height; y += 380) {
    await page.evaluate(v => window.scrollTo(0, v), y);
    await new Promise(r => setTimeout(r, 110));
  }
  // 精确把 #stage-ai 顶部移到视口顶
  const info = await page.evaluate(() => {
    const el = document.querySelector('#stage-ai');
    const r = el.getBoundingClientRect();
    const top = r.top + window.scrollY;
    window.scrollTo(0, top);
    return { top, lbg: el.style.getPropertyValue('--lbg') };
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(__dirname, '_diagshot', 'stage_ai_exact.png') });
  console.log(JSON.stringify(info));
  await browser.close();
})();
