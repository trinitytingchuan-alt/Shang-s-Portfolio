const puppeteer = require('puppeteer');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = 'c:/Users/Administrator/Desktop/zg/workbuddy/_deploy';
const MIME = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.woff2':'font/woff2', '.svg':'image/svg+xml', '.pdf':'application/pdf' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('404 ' + p); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
});

(async () => {
  await new Promise(r => server.listen(5199, r));
  const b = await puppeteer.launch({ headless: 'new', executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const p = await b.newPage();
  const errs = [], failed = [], external = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('requestfailed', r => failed.push(r.url()));
  p.on('response', r => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); if (/^https?:\/\/(?!localhost)/.test(r.url())) external.push(r.url()); });
  await p.setViewport({ width: 1440, height: 900 });
  const t0 = Date.now();
  await p.goto('http://localhost:5199/index.html', { waitUntil: 'networkidle2', timeout: 60000 });
  const loadMs = Date.now() - t0;
  // 逐段滚动触发懒加载背景
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
  const H = await p.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < H; y += 700) { await p.evaluate(v => window.scrollTo(0, v), y); await new Promise(r => setTimeout(r, 60)); }
  await new Promise(r => setTimeout(r, 1500));
  const info = await p.evaluate(() => {
    const secs = ['#about','.works','#stage-ai','#interests','#honors','.contact'];
    const bgs = secs.map(s => { const e = document.querySelector(s); return e ? getComputedStyle(e).getPropertyValue('--lbg').trim() : s+':MISSING'; });
    const fp = document.querySelector('#stage-ai') ? getComputedStyle(document.querySelector('#stage-ai')).backgroundImage : '';
    const wp = [...document.querySelectorAll('[data-wp]')].map(a => a.getAttribute('href'));
    return { bgs, stageAiHasWeihai: fp.includes('19_5'), whitepaperLinks: wp.slice(0,3),
             fontLinks: [...document.querySelectorAll('link[rel=stylesheet]')].map(l=>l.getAttribute('href')) };
  });
  // 白皮书链接可达
  const wpRes = await p.goto('http://localhost:5199/whitepaper/index.html', { waitUntil: 'domcontentloaded', timeout: 30000 });
  console.log(JSON.stringify({ loadMs, info, whitepaperStatus: wpRes.status(), jsErrors: errs, failedRequests: failed.slice(0,20), externalRequests: [...new Set(external)].slice(0,10) }, null, 2));
  await b.close();
  server.close();
})();
