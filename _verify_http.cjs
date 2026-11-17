const puppeteer = require('puppeteer');
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = 'C:/Users/Administrator/Desktop/zg/workbuddy';
const MIME = {'.html':'text/html; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.css':'text/css','.js':'text/javascript'};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  p = p.replace(/^\/Shang-s-Portfolio/, '');
  if (p === '/' || p === '') p = '/portfolio/index.html';
  if (p.endsWith('/')) p += 'index.html';
  const fp = path.join(ROOT, p);
  fs.readFile(fp, (e, d) => {
    if (e) { res.writeHead(404); res.end('404'); return; }
    res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream'});
    res.end(d);
  });
});

(async () => {
  await new Promise(r => server.listen(8899, '127.0.0.1', r));
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--no-proxy-server']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const errs = [], failed = [];
  page.on('pageerror', e => errs.push('PAGEERR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
  page.on('requestfailed', r => failed.push(r.url().split('/').pop()));
  page.on('response', r => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url().split('/').pop()); });

  await page.goto('http://127.0.0.1:8899/Shang-s-Portfolio/portfolio/', { waitUntil: 'load', timeout: 60000 });
  // 缓慢滚动，每步等图片加载
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 500) {
    await page.evaluate(v => window.scrollTo(0, v), y);
    await new Promise(r => setTimeout(r, 120));
  }
  await new Promise(r => setTimeout(r, 1500));

  const r = await page.evaluate(() => {
    const imgs = [...document.images];
    const broken = imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'));
    return {
      total: imgs.length,
      loaded: imgs.filter(i => i.naturalWidth > 0).length,
      broken,
      opt: imgs.filter(i => (i.currentSrc||i.src).includes('.opt.webp')).length,
      thumb: imgs.filter(i => (i.currentSrc||i.src).includes('.thumb.webp')).length,
      docW: document.documentElement.scrollWidth, viewW: innerWidth
    };
  });
  console.log(JSON.stringify({ ...r, failed: [...new Set(failed)], jsErrors: errs }, null, 2));
  await browser.close();
  server.close();
})();
