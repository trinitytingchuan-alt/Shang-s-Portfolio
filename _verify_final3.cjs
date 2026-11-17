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
  await new Promise(r => server.listen(8913, '127.0.0.1', r));
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://127.0.0.1:8913/modify2/index.html', { waitUntil: 'load' });
  await page.evaluate(async () => { window.scrollTo(0, document.body.scrollHeight); await new Promise(r=>setTimeout(r,1200)); window.scrollTo(0,0); await new Promise(r=>setTimeout(r,400)); });

  // 1) 背景图唯一性 + stage-ai 实际注入
  const bg = await page.evaluate(() => {
    const pairs = Array.from(document.querySelectorAll('section,[id^="stage-"]')).map(el=>({sel:el.id||el.className, bg:getComputedStyle(el).getPropertyValue('--lbg').trim()}));
    const used = pairs.filter(p=>p.bg).map(p=>p.bg);
    const ai = document.querySelector('#stage-ai');
    return { count:used.length, unique:new Set(used).size, aiBg:getComputedStyle(ai).getPropertyValue('--lbg').trim() };
  });
  console.log('背景注入:', JSON.stringify(bg));

  // 2) stage-ai 标题区截图（白字在暗图上）
  await page.evaluate(() => { const el=document.querySelector('#stage-ai'); window.scrollTo(0, el.offsetTop); });
  await new Promise(r=>setTimeout(r,500));
  await page.screenshot({ path: path.join(OUT,'v_ai_dark.png') });

  // 3) 预览框毛玻璃计算样式
  const pv = await page.evaluate(() => {
    const hero=document.querySelector('.work__hero');
    const cs=getComputedStyle(hero);
    return { bg:cs.backgroundColor, blur:cs.backdropFilter||cs.webkitBackdropFilter, border:cs.borderTopColor };
  });
  console.log('预览框:', JSON.stringify(pv));

  // 4) modal 打开后遮罩样式 + 截图
  await page.evaluate(() => { document.querySelector('.work__hero').click(); });
  await new Promise(r=>setTimeout(r,500));
  const md = await page.evaluate(() => {
    const m=document.querySelector('.modal'); const cs=getComputedStyle(m);
    return { display:cs.display, bg:cs.backgroundColor, blur:cs.backdropFilter||cs.webkitBackdropFilter };
  });
  console.log('modal遮罩:', JSON.stringify(md));
  await page.screenshot({ path: path.join(OUT,'v_modal_glass.png') });

  console.log('JS错误:', errs.length, errs.join(' | '));
  await browser.close(); server.close();
})();
