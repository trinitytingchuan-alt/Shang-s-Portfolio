const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = 'C:/Users/Administrator/Desktop/zg/workbuddy';
const OUT = path.join(ROOT, '_exp');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/modify2/index.html';
  const fp = path.join(ROOT, p);
  fs.readFile(fp, (e, d) => { if (e) { res.writeHead(404); res.end('404'); return; } res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control':'no-store'}); res.end(d); });
});

const OVERRIDE = `
#about,.works,#stage-anker,#stage-kuaishou,#stage-ai,#stage-bgy,#stage-project,#interests,#honors{
  background-attachment: scroll !important;
  background-size: 100% auto !important;
  background-repeat: no-repeat !important;
  background-position: center top !important;
}`;

(async () => {
  await new Promise(r => server.listen(8906, '127.0.0.1', r));
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:8906/modify2/index.html', { waitUntil: 'load' });
  await page.addStyleTag({ content: OVERRIDE });
  await page.evaluate(async () => { window.scrollTo(0, document.body.scrollHeight); await new Promise(r => setTimeout(r, 1200)); });

  const targets = [['#about','about'],['.works','works'],['#stage-ai','ai']];
  const rows = [];
  for (const [sel, name] of targets) {
    await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      const r = el.getBoundingClientRect();
      window.scrollTo(0, window.scrollY + r.top + Math.min(r.height/2, 400));
    }, sel);
    await new Promise(r => setTimeout(r, 400));
    const info = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      const cs = getComputedStyle(el);
      return { attachment: cs.backgroundAttachment, size: cs.backgroundSize, repeat: cs.backgroundRepeat };
    }, sel);
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    rows.push({ name, ...info });
  }
  let txt = '方案B: 无fixed + background-size:100% auto（宽度=容器宽，等比缩小不放大）\n' + '='.repeat(80) + '\n';
  for (const r of rows) txt += `${r.name.padEnd(8)} attachment=${r.attachment} size=${r.size} repeat=${r.repeat}\n`;
  txt += `\n图宽1600 → 容器宽1176, 缩放=0.73倍(缩小,不糊)\n`;
  fs.writeFileSync(path.join(ROOT, '_exp_result.txt'), txt, 'utf8');
  console.log('done');
  await browser.close();
  server.close();
})().catch(e => { fs.writeFileSync(path.join(ROOT, '_exp_result.txt'), 'ERROR: '+e.message, 'utf8'); console.error(e); process.exit(1); });
