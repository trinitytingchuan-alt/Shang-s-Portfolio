const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = 'C:/Users/Administrator/Desktop/zg/workbuddy';
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/modify2/index.html';
  const fp = path.join(ROOT, p);
  fs.readFile(fp, (e, d) => {
    if (e) { res.writeHead(404); res.end('404'); return; }
    res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control':'no-store'});
    res.end(d);
  });
});

const SELECTORS = ['.hero','#about','.works','#stage-anker','#stage-kuaishou','#stage-ai','#stage-bgy','#stage-project','#interests','#honors'];

(async () => {
  await new Promise(r => server.listen(8903, '127.0.0.1', r));
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox','--no-proxy-server']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:8903/modify2/index.html', { waitUntil: 'load' });
  // 触发所有懒加载背景注入
  await page.evaluate(async () => {
    window.scrollTo(0, document.body.scrollHeight);
    await new Promise(r => setTimeout(r, 1200));
    window.scrollTo(0, 0);
    await new Promise(r => setTimeout(r, 400));
  });

  const rows = await page.evaluate(async (SELECTORS) => {
    const out = [];
    for (const sel of SELECTORS) {
      const el = document.querySelector(sel);
      if (!el) { out.push({ sel, err:'元素不存在' }); continue; }
      const cs = getComputedStyle(el);
      let img = cs.backgroundImage;
      if (!img || img === 'none') {
        const csb = getComputedStyle(el, '::before');
        img = csb.backgroundImage;
      }
      const m = img && img.match(/url\(["']?([^"')]+)["']?\)/);
      const w = Math.round(el.getBoundingClientRect().width);
      const h = Math.round(el.getBoundingClientRect().height);
      if (!m) { out.push({ sel, w, h, img:'none' }); continue; }
      const url = m[1];
      const nat = await new Promise((resolve) => {
        const im = new Image();
        im.onload = () => resolve({ w: im.naturalWidth, h: im.naturalHeight });
        im.onerror = () => resolve({ w: 0, h: 0 });
        im.src = url;
      });
      const size = cs.backgroundSize;
      const coverScale = nat.w && nat.h ? Math.max(w / nat.w, h / nat.h) : 0;
      const widthScale = nat.w ? w / nat.w : 0;
      out.push({ sel, w, h, natW: nat.w, natH: nat.h, size, coverScale: +coverScale.toFixed(2), widthScale: +widthScale.toFixed(2), url: url.split('/').pop() });
    }
    return out;
  }, SELECTORS);

  let txt = '视口 1440x900 / 区块实测尺寸 / 背景图自然尺寸 / cover放大倍数 / 按宽度适配倍数\n';
  txt += '='.repeat(110) + '\n';
  txt += 'selector'.padEnd(18) + '容器W'.padStart(7) + '容器H'.padStart(8) + '图W'.padStart(7) + '图H'.padStart(7) + 'cover放大'.padStart(10) + '按宽倍数'.padStart(10) + '  size\n';
  for (const r of rows) {
    if (r.err) { txt += r.sel + ' ' + r.err + '\n'; continue; }
    txt += r.sel.padEnd(18) + String(r.w).padStart(7) + String(r.h).padStart(8) + String(r.natW||'-').padStart(7) + String(r.natH||'-').padStart(7) + String(r.coverScale||'-').padStart(10) + String(r.widthScale||'-').padStart(10) + '  ' + (r.size||'') + '  ' + (r.url||'') + '\n';
  }
  fs.writeFileSync(path.join(ROOT, '_scale_result.txt'), txt, 'utf8');
  console.log('done');
  await browser.close();
  server.close();
})().catch(e => { fs.writeFileSync(path.join(ROOT, '_scale_result.txt'), 'ERROR: ' + e.message, 'utf8'); console.error(e); process.exit(1); });
