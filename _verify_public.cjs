const puppeteer = require('puppeteer');
const URL = 'https://workbuddy-1tkdegvg.edgeone.dev?eo_token=a6e994b1bac7090d0fa4dbb25e29c881&eo_time=1795065650';
(async () => {
  const b = await puppeteer.launch({ headless: 'new', executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const p = await b.newPage();
  const errs = [], failed = [], external = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('requestfailed', r => failed.push(r.url().slice(0,120)));
  p.on('response', r => { if (r.status() >= 400) failed.push(r.status()+' '+r.url().slice(0,120)); const u=r.url(); if (/^https?:\/\//.test(u) && !u.includes('edgeone.dev') && !u.includes('localhost')) external.push(u.slice(0,120)); });
  await p.setViewport({ width: 1440, height: 900 });
  const t0 = Date.now();
  const resp = await p.goto(URL, { waitUntil: 'networkidle2', timeout: 90000 });
  const loadMs = Date.now() - t0;
  const timing = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { domContentLoaded: Math.round(n.domContentLoadedEventEnd - n.startTime), load: Math.round(n.loadEventEnd - n.startTime) }; });
  await p.evaluate(() => { document.documentElement.style.scrollBehavior='auto'; });
  const H = await p.evaluate(() => document.body.scrollHeight);
  for (let y=0; y<H; y+=800) { await p.evaluate(v=>window.scrollTo(0,v), y); await new Promise(r=>setTimeout(r,80)); }
  await new Promise(r=>setTimeout(r,1200));
  const info = await p.evaluate(() => {
    const el = document.querySelector('#stage-ai');
    return {
      title: document.title,
      stageAiBg: el ? getComputedStyle(el).backgroundImage.includes('19_5') : false,
      sidebarBlur: getComputedStyle(document.querySelector('.sidebar')).backdropFilter,
      lbgInjected: !!getComputedStyle(document.querySelector('#about')).getPropertyValue('--lbg').trim(),
      fontLoaded: document.fonts.check('16px Inter')
    };
  });
  console.log(JSON.stringify({ status: resp.status(), wallMs: loadMs, timing, info, jsErrors: errs, failed: failed.slice(0,15), external: [...new Set(external)].slice(0,10) }, null, 2));
  await b.close();
})();
