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
  fs.readFile(fp, (e, d) => { if (e) { res.writeHead(404); res.end('404'); return; } res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control':'no-store'}); res.end(d); });
});
(async () => {
  await new Promise(r => server.listen(8912, '127.0.0.1', r));
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://127.0.0.1:8912/modify2/index.html', { waitUntil: 'load' });
  await page.evaluate(async () => { window.scrollTo(0, document.body.scrollHeight); await new Promise(r => setTimeout(r, 1200)); window.scrollTo(0,0); await new Promise(r => setTimeout(r, 400)); });

  // 1) stage-ai 顶部（页面1 + 需求图谱）
  await page.evaluate(() => { const el=document.querySelector('#stage-ai'); window.scrollTo(0, el.offsetTop); });
  await new Promise(r=>setTimeout(r,500));
  await page.screenshot({ path: path.join(OUT, 'ai_top.png') });
  // 2) stage-ai 中部（证据链 + demo）
  await page.evaluate(() => { const el=document.querySelector('#stage-ai'); window.scrollTo(0, el.offsetTop + 1400); });
  await new Promise(r=>setTimeout(r,500));
  await page.screenshot({ path: path.join(OUT, 'ai_mid.png') });
  // 3) 作品区一个 work hero 预览框
  await page.evaluate(() => { const el=document.querySelector('#w-voc'); if(el) window.scrollTo(0, el.offsetTop - 100); });
  await new Promise(r=>setTimeout(r,500));
  await page.screenshot({ path: path.join(OUT, 'work_preview.png') });
  // 4) ad-shot 图片实际颜色信息
  const imgs = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('#stage-ai img')).map(i => ({src:i.getAttribute('src'),w:i.naturalWidth,h:i.naturalHeight}));
  });
  console.log('stage-ai imgs:', JSON.stringify(imgs));
  console.log('JS错误:', errs.length, errs.join(' | '));
  await browser.close(); server.close();
})();
