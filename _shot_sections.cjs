const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = 'C:/Users/Administrator/Desktop/zg/workbuddy';
const OUT = path.join(ROOT, '_out');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/' ) p = '/modify2/index.html';
  const fp = path.join(ROOT, p);
  fs.readFile(fp, (e, d) => {
    if (e) { res.writeHead(404); res.end('404'); return; }
    res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control':'no-store'});
    res.end(d);
  });
});

(async () => {
  await new Promise(r => server.listen(8901, '127.0.0.1', r));
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox','--no-proxy-server']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto('http://127.0.0.1:8901/modify2/index.html', {waitUntil:'networkidle2', timeout:60000});
  // 注入所有背景，避免等待滚动
  await page.evaluate(() => {
    document.querySelectorAll('.section,.works,#about,#interests,#honors').forEach(el=>{
      el.style.setProperty('--lbg', "url('assets/photo/bg/DSC04912.webp')");
    });
  });
  await new Promise(r=>setTimeout(r,1500));

  const targets = [
    ['.hero', 'hero'],
    ['#about', 'about'],
    ['.works', 'works'],
    ['#interests', 'interests']
  ];
  const report = [];
  for (const [sel, name] of targets) {
    const el = await page.$(sel);
    if (!el) { report.push(name + ': NOT FOUND'); continue; }
    await el.scrollIntoView();
    await new Promise(r=>setTimeout(r,500));
    // 读取该元素实际背景层叠加后的计算样式
    const info = await page.evaluate((s)=>{
      const e = document.querySelector(s);
      const cs = getComputedStyle(e);
      const before = getComputedStyle(e, '::before');
      return {
        backgroundImage: cs.backgroundImage.slice(0,300),
        backgroundAttachment: cs.backgroundAttachment,
        beforeBg: before.backgroundImage.slice(0,200),
        beforeFilter: before.filter
      };
    }, sel);
    await el.screenshot({path: path.join(OUT, name + '.png')});
    report.push(name + ': ' + JSON.stringify(info));
  }
  report.push('JS_ERRORS=' + errs.length + (errs.length?(' :: '+errs.join(' | ')):''));
  fs.writeFileSync(path.join(ROOT,'_shot_result.txt'), report.join('\n'));
  await browser.close();
  server.close();
  console.log('done');
})().catch(e=>{ fs.writeFileSync(path.join(ROOT,'_shot_result.txt'),'FATAL '+e.stack); server.close(); process.exit(1); });
