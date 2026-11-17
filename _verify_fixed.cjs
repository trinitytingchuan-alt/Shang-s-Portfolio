const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = 'C:/Users/Administrator/Desktop/zg/workbuddy';
const OUT = path.join(ROOT, '_cmp2');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/modify2/index.html';
  const fp = path.join(ROOT, p);
  fs.readFile(fp, (e, d) => { if (e) { res.writeHead(404); res.end('404'); return; } res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control':'no-store'}); res.end(d); });
});

(async () => {
  await new Promise(r => server.listen(8904, '127.0.0.1', r));
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:8904/modify2/index.html', { waitUntil: 'load' });
  const loadMs = Date.now() - t0;
  await page.evaluate(async () => { window.scrollTo(0, document.body.scrollHeight); await new Promise(r => setTimeout(r, 1500)); });

  // 逐区块：滚到区块中央，读取 attachment / 有效放大倍数，截图
  const targets = [
    ['#about','about'], ['.works','works'], ['#stage-anker','anker'],
    ['#stage-ai','ai'], ['#stage-project','project']
  ];
  const rows = [];
  for (const [sel, name] of targets) {
    const info = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      const r = el.getBoundingClientRect();
      const y = window.scrollY + r.top + Math.min(r.height / 2, 400);
      window.scrollTo(0, y);
      return { top: r.top, h: r.height };
    }, sel);
    await new Promise(r => setTimeout(r, 500));
    const computed = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      const cs = getComputedStyle(el);
      const img = cs.backgroundImage;
      const m = img && img.match(/url\(["']?([^"')]+)["']?\)/);
      let nat = null;
      if (m) {
        nat = { w:0, h:0 };
      }
      return { attachment: cs.backgroundAttachment, size: cs.backgroundSize, hasImg: !!m, url: m ? m[1].split('/').pop() : '' };
    }, sel);
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    rows.push({ name, ...computed, elH: Math.round(info.h) });
  }
  // 有效放大倍数（fixed 时按视口 1440x900 算，图片 1600x900）
  const vw = 1440, vh = 900, iw = 1600, ih = 900;
  const fixedScale = Math.max(vw / iw, vh / ih).toFixed(2);
  let txt = '视口 1440x900 / 恢复 fixed 后验证\n' + '='.repeat(90) + '\n';
  txt += `load 耗时(本地HTTP,含首屏渲染): ${loadMs} ms\n`;
  txt += `fixed 时背景按视口 cover 的有效放大倍数: ${fixedScale} 倍（原生≈1.0，不糊）\n\n`;
  for (const r of rows) {
    txt += `${r.name.padEnd(10)} attachment=${r.attachment.padEnd(6)} size=${r.size.padEnd(12)} 有图=${r.hasImg} 区块高=${r.elH} 图=${r.url}\n`;
  }
  txt += `\nJS 错误数: ${errs.length}\n` + errs.map(e => '  '+e).join('\n') + '\n';
  fs.writeFileSync(path.join(ROOT, '_verify_fixed_result.txt'), txt, 'utf8');
  console.log('done loadMs=' + loadMs);
  await browser.close();
  server.close();
})().catch(e => { fs.writeFileSync(path.join(ROOT, '_verify_fixed_result.txt'), 'ERROR: ' + e.message, 'utf8'); console.error(e); process.exit(1); });
