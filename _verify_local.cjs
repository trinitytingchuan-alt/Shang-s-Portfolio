const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--allow-file-access-from-files', '--no-proxy-server']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
  const failed = [];
  page.on('requestfailed', r => failed.push(r.url().split('/').pop()));

  const file = 'file:///C:/Users/Administrator/Desktop/zg/workbuddy/modify2/index.html';
  await page.goto(file, { waitUntil: 'load', timeout: 60000 });
  // 分步滚动触发全部 lazy 图片
  await page.evaluate(async () => {
    await new Promise(res => {
      let y = 0;
      const step = () => {
        window.scrollTo(0, y);
        y += 600;
        if (y < document.body.scrollHeight) setTimeout(step, 60);
        else { window.scrollTo(0, 0); setTimeout(res, 800); }
      };
      step();
    });
  });

  const r = await page.evaluate(() => {
    const imgs = [...document.images];
    const broken = imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'));
    const opt = imgs.filter(i => (i.currentSrc||i.src).includes('.opt.webp')).length;
    const thumb = imgs.filter(i => (i.currentSrc||i.src).includes('.thumb.webp')).length;
    const webp = imgs.filter(i => (i.currentSrc||i.src).includes('.webp')).length;
    return { total: imgs.length, loaded: imgs.filter(i=>i.naturalWidth>0).length, broken, opt, thumb, webp,
             docW: document.documentElement.scrollWidth, viewW: innerWidth };
  });
  console.log(JSON.stringify({ ...r, failedReqs: failed, jsErrors: errs }, null, 2));

  // 截一张作品主图区域核对文字清晰度
  await page.evaluate(() => {
    const el = document.querySelector('figure.work__hero img');
    if (el) el.scrollIntoView({ block: 'center' });
  });
  await new Promise(res => setTimeout(res, 500));
  await page.screenshot({ path: '_shot_webp_quality.png' });
  await browser.close();
})();
