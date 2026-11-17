const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = 'C:/Users/Administrator/Desktop/zg/workbuddy';
const OUT = path.join(ROOT, '_diagshot');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/modify2/index.html';
  const fp = path.join(ROOT, p);
  fs.readFile(fp, (e, d) => { if (e) { res.writeHead(404); res.end('404'); return; } res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream'}); res.end(d); });
});
(async () => {
  await new Promise(r => server.listen(8916, '127.0.0.1', r));
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://127.0.0.1:8916/modify2/index.html', { waitUntil: 'load' });

  // 逐段滚动，确保每个区块都真正进入视口触发 IntersectionObserver
  await page.evaluate(async () => {
    const H = document.body.scrollHeight;
    for (let y = 0; y <= H; y += 450) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 55)); }
    await new Promise(r => setTimeout(r, 600));
  });

  // 1) 背景图注入：读每个元素"内联"--lbg（注入成功才有），验证 stage-ai=24_5 且全局无重复
  const bg = await page.evaluate(() => {
    const sels = ['#about','.works','#stage-anker','#stage-kuaishou','#stage-ai','#stage-bgy','#stage-project','#interests','#honors'];
    const rows = sels.map(s => { const el = document.querySelector(s); return { sel: s, lbg: el ? (el.style.getPropertyValue('--lbg') || '').trim() : 'MISSING' }; });
    const urls = rows.map(r => r.lbg).filter(Boolean);
    const dup = urls.filter((u, i) => urls.indexOf(u) !== i);
    return { rows, injected: urls.length, unique: new Set(urls).size, dup };
  });
  console.log('=== 背景注入 ===');
  bg.rows.forEach(r => console.log('  ' + r.sel + ' -> ' + (r.lbg || '(空)')));
  console.log('  注入数=' + bg.injected + ' 唯一数=' + bg.unique + ' 重复=' + JSON.stringify(bg.dup));
  console.log('  stage-ai是否=new24图: ' + (bg.rows.find(r=>r.sel==='#stage-ai').lbg.indexOf('24_5') >= 0));

  // 2) stage-ai 标题区截图（暗图白字）
  await page.evaluate(() => { const el = document.querySelector('#ad-p1'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40); });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(OUT, 'f_ad_p1.png') });

  // 3) 预览框毛玻璃计算样式
  await page.evaluate(() => { const el = document.querySelector('.work__hero'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 200); });
  await new Promise(r => setTimeout(r, 350));
  const pv = await page.evaluate(() => {
    const pick = sel => { const el = document.querySelector(sel); if (!el) return null; const cs = getComputedStyle(el); return { bg: cs.backgroundColor, blur: (cs.backdropFilter || cs.webkitBackdropFilter || ''), border: cs.borderTopColor }; };
    return { hero: pick('.work__hero'), zoom: pick('.work__zoom'), photo: pick('.photo-item') };
  });
  console.log('=== 预览框毛玻璃 ===\n  ' + JSON.stringify(pv));
  await page.screenshot({ path: path.join(OUT, 'f_preview.png') });

  // 4) modal 全屏预览遮罩
  await page.evaluate(() => { document.querySelector('.work__hero').click(); });
  await new Promise(r => setTimeout(r, 450));
  const md = await page.evaluate(() => { const m = document.querySelector('.modal'); const cs = getComputedStyle(m); return { display: cs.display, bg: cs.backgroundColor, blur: (cs.backdropFilter || cs.webkitBackdropFilter || '') }; });
  console.log('=== modal遮罩 ===\n  ' + JSON.stringify(md));
  await page.screenshot({ path: path.join(OUT, 'f_modal.png') });

  console.log('=== JS错误 ' + errs.length + (errs.length ? ': ' + errs.join(' | ') : ' (无)'));
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
