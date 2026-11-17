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
  fs.readFile(fp, (e, d) => { if (e) { res.writeHead(404); res.end('404'); return; } res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control':'no-store'}); res.end(d); });
});

// mode: 'nofixed' 删除 fixed 规则; 'sticky' 用 sticky 层替换
const MODE = process.argv[2] || 'nofixed';
function transform(html) {
  if (MODE === 'nofixed') {
    return html.replace(/  \/\* 防糊关键：[\s\S]*?background-attachment:fixed;\}/, '');
  }
  if (MODE === 'sticky') {
    const sels = '#about,.works,#stage-anker,#stage-kuaishou,#stage-ai,#stage-bgy,#stage-project,#interests,#honors';
    // 删 fixed 规则，改背景：区块只留兜底深色，图片移到 sticky 层
    let h = html.replace(/  \/\* 防糊关键：[\s\S]*?background-attachment:fixed;\}/, `
  ${sels}{ background-image:linear-gradient(180deg,rgba(10,9,8,.42),rgba(10,9,8,.62)) !important; }
  .sticky-bg{position:sticky;top:0;height:100vh;margin-bottom:-100vh;z-index:0;pointer-events:none;
    background-image:var(--lbg,none);background-size:cover;background-position:center;background-repeat:no-repeat;}
  .sticky-bg::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,9,8,.30),rgba(10,9,8,.50));}
  ${sels} > *:not(.sticky-bg){position:relative;z-index:1;}`);
    // 在每个目标区块起始标签后插入 sticky div
    const tags = ['<section class="section" id="about"','<section class="works" id="works"','id="stage-anker"','id="stage-kuaishou"','id="stage-ai"','id="stage-bgy"','id="stage-project"','id="interests"','id="honors"'];
    for (const t of tags) {
      const idx = h.indexOf(t);
      if (idx < 0) continue;
      const gt = h.indexOf('>', idx);
      h = h.slice(0, gt+1) + '<div class="sticky-bg"></div>' + h.slice(gt+1);
    }
    return h;
  }
  return html;
}

(async () => {
  await new Promise(r => server.listen(8908, '127.0.0.1', r));
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (req.url().includes('/modify2/index.html')) {
      const html = fs.readFileSync(path.join(ROOT,'modify2/index.html'),'utf8');
      req.respond({ status:200, contentType:'text/html; charset=utf-8', body: transform(html) });
    } else req.continue();
  });
  const client = await page.target().createCDPSession();
  await client.send('Network.enable');
  await client.send('Network.emulateNetworkConditions', { offline:false, latency:562, downloadThroughput:1.6*1024*1024/8, uploadThroughput:750*1024/8 });
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:8908/modify2/index.html', { waitUntil: 'load' });
  const loadMs = Date.now() - t0;
  const fcp = await page.evaluate(() => { const e=performance.getEntriesByName('first-contentful-paint')[0]; return e?Math.round(e.startTime):-1; });
  const imgPerf = await page.evaluate(() => { const rs=performance.getEntriesByType('resource').filter(r=>/\.(webp|jpg|png)$/i.test(r.name)); return {n:rs.length,kb:Math.round(rs.reduce((s,r)=>s+(r.transferSize||0),0)/1024)}; });
  const stickyN = await page.evaluate(()=>document.querySelectorAll('.sticky-bg').length);
  let txt = `对照实验 mode=${MODE}\n`+'='.repeat(70)+'\n';
  txt += `load: ${loadMs} ms\nFCP: ${fcp} ms\n首屏图片: ${imgPerf.n} 张 / ${imgPerf.kb} KB\nsticky层数量: ${stickyN}\n`;
  fs.writeFileSync(path.join(ROOT, '_baseline_result.txt'), txt, 'utf8');
  console.log('mode='+MODE+' load='+loadMs+' fcp='+fcp+' imgs='+imgPerf.n+' sticky='+stickyN);
  await browser.close();
  server.close();
})().catch(e => { fs.writeFileSync(path.join(ROOT, '_baseline_result.txt'), 'ERROR: '+e.message, 'utf8'); console.error(e); process.exit(1); });
