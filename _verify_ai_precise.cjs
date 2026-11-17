const http = require('http'), fs = require('fs'), path = require('path'), puppeteer = require('puppeteer');
const ROOT = 'C:/Users/Administrator/Desktop/zg/workbuddy';
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg'};
const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/modify2/index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'Content-Type': MIME[path.extname(f)] || 'application/octet-stream'}); r.end(d); }); });
(async () => {
  await new Promise(r => s.listen(8917, '127.0.0.1', r));
  const b = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 });
  await p.goto('http://127.0.0.1:8917/modify2/index.html', { waitUntil: 'load' });
  // 精准停在 stage-ai 区块顶部，给 IO 充足时间
  await p.evaluate(() => { const el = document.querySelector('#stage-ai'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY); });
  await new Promise(r => setTimeout(r, 1600));
  const r = await p.evaluate(() => {
    const ai = document.querySelector('#stage-ai');
    const cs = getComputedStyle(ai);
    return {
      inlineLbg: (ai.style.getPropertyValue('--lbg') || '').trim(),
      done: !!ai.__bgDone,
      computedBg: cs.backgroundImage,
      adTitleColor: getComputedStyle(document.querySelector('#ad-p1 .ad-page__title')).color
    };
  });
  console.log(JSON.stringify(r, null, 2));
  await b.close(); s.close();
})().catch(e => { console.error(e); process.exit(1); });
