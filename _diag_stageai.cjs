const path = require('path');
const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const url = 'file:///' + path.join(__dirname, 'modify2', 'index.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.body.style.scrollBehavior = 'auto'; });
  // 触发背景注入
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= h; y += 400) { await page.evaluate(v => window.scrollTo(0, v), y); await new Promise(r => setTimeout(r, 80)); }
  await page.evaluate(() => { const el = document.querySelector('#stage-ai'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY); });
  await new Promise(r => setTimeout(r, 400));

  const data = await page.evaluate(async () => {
    const el = document.querySelector('#stage-ai');
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const lbg = el.style.getPropertyValue('--lbg');
    const m = lbg.match(/url\(['"]?(.*?)['"]?\)/);
    let nat = null;
    if (m) {
      const img = new Image();
      img.src = m[1];
      await img.decode().catch(()=>{});
      nat = { w: img.naturalWidth, h: img.naturalHeight };
    }
    const vw = window.innerWidth, vh = window.innerHeight;
    // cover 放大倍数：max(vw/natW, vh/natH)
    const scaleCover = nat ? Math.max(vw / nat.w, vh / nat.h) : null;
    return {
      viewport: { vw, vh },
      element: { width: Math.round(r.width), height: Math.round(r.height) },
      lbg, nat,
      backgroundSize: cs.backgroundSize,
      backgroundPosition: cs.backgroundPosition,
      backgroundAttachment: cs.backgroundAttachment,
      scaleCover,
      renderedImgW: nat ? Math.round(nat.w * scaleCover) : null,
      renderedImgH: nat ? Math.round(nat.h * scaleCover) : null
    };
  });
  await page.screenshot({ path: path.join(__dirname, '_diagshot', 'stageai_before.png') });
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})();
