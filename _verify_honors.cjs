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
  for (let y = 0; y <= h; y += 380) { await page.evaluate(v => window.scrollTo(0, v), y); await new Promise(r => setTimeout(r, 100)); }
  // 轮询确保 honors 注入
  for (let i = 0; i < 12; i++) {
    await page.evaluate(() => { const el = document.querySelector('#honors'); if (el) el.scrollIntoView({ block: 'center' }); });
    await new Promise(r => setTimeout(r, 300));
    const done = await page.evaluate(() => !!document.querySelector('#honors').style.getPropertyValue('--lbg'));
    if (done) break;
  }
  const data = await page.evaluate(async () => {
    const el = document.querySelector('#honors');
    const lbg = el.style.getPropertyValue('--lbg');
    const m = lbg.match(/url\(['"]?(.*?)['"]?\)/);
    let nat = null;
    if (m) { const img = new Image(); img.src = m[1]; await img.decode().catch(()=>{}); nat = { w: img.naturalWidth, h: img.naturalHeight }; }
    const scale = nat ? Math.max(1440/nat.w, 900/nat.h) : null;
    const sels = ['#about','.works','#stage-anker','#stage-kuaishou','#stage-ai','#stage-bgy','#stage-project','#interests','#honors'];
    const urls = sels.map(s => { const e = document.querySelector(s); return e ? e.style.getPropertyValue('--lbg') : ''; }).filter(Boolean);
    const dup = urls.filter((u,i) => urls.indexOf(u) !== i);
    const title = document.querySelector('#honors .section__title');
    return {
      honorsLbg: lbg, nat, scaleCover: scale,
      titleShadow: title ? getComputedStyle(title).textShadow : null,
      bgUrlsCount: urls.length, bgDups: [...new Set(dup)]
    };
  });
  // 精确截图竞赛区
  await page.evaluate(() => { const el = document.querySelector('#honors'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY); });
  await new Promise(r => setTimeout(r, 350));
  await page.screenshot({ path: path.join(__dirname, '_diagshot', 'honors_redhill.png') });
  console.log(JSON.stringify({ ...data, jsErrors: errors }, null, 2));
  await browser.close();
})();
