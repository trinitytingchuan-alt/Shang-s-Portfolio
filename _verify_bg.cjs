const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = 'C:/Users/Administrator/Desktop/zg/workbuddy';
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.pdf':'application/pdf'};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  p = p.replace(/^\/Shang-s-Portfolio/, '');
  if (p === '/' || p === '') p = '/portfolio/index.html';
  if (p.endsWith('/')) p += 'index.html';
  const fp = path.join(ROOT, p);
  fs.readFile(fp, (e, d) => {
    if (e) { res.writeHead(404); res.end('404'); return; }
    res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control':'no-store'});
    res.end(d);
  });
});

(async () => {
  await new Promise(r => server.listen(8899, '127.0.0.1', r));
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox','--no-proxy-server']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  const errs = [], failed = [];
  page.on('pageerror', e => errs.push('PAGEERR: '+e.message));
  page.on('console', m => { if (m.type()==='error') errs.push('CONSOLE: '+m.text()); });
  page.on('requestfailed', r => failed.push(r.url().split('/').pop()));
  // Fast 3G
  const client = await page.target().createCDPSession();
  await client.send('Network.enable');
  await client.send('Network.emulateNetworkConditions', {
    offline:false, latency:150, downloadThroughput:1.6*1024*1024/8, uploadThroughput:750*1024/8
  });
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:8899/Shang-s-Portfolio/portfolio/', { waitUntil:'load', timeout:120000 });
  const loadMs = Date.now()-t0;
  const fcp = await page.evaluate(() => {
    const e = performance.getEntriesByName('first-contentful-paint')[0];
    return e ? Math.round(e.startTime) : null;
  });
  // 恢复快速网络后滚动注入背景
  await client.send('Network.emulateNetworkConditions', {offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await page.evaluate(async () => {
    await new Promise(res=>{ let y=0; const s=()=>{ window.scrollTo(0,y); y+=500; if(y<document.body.scrollHeight) setTimeout(s,50); else {window.scrollTo(0,0);setTimeout(res,600);} }; s(); });
  });
  const r = await page.evaluate(() => {
    const imgs=[...document.images];
    const bgEls=[...document.querySelectorAll('*')].filter(el=>{
      const b=getComputedStyle(el).backgroundImage; return b && b.includes('photo/bg/');
    });
    const bgLoaded=bgEls.length;
    const bgEmpty=bgEls.filter(el=>getComputedStyle(el).backgroundImage==='none').length;
    return {imgTotal:imgs.length, imgLoaded:imgs.filter(i=>i.naturalWidth>0).length,
      bgLoaded, bgEmpty, docW:document.documentElement.scrollWidth, viewW:innerWidth,
      heroBg:(getComputedStyle(document.querySelector('.hero')||document.body,':before').backgroundImage||'').includes('photo/bg/')};
  });
  // 截图若干背景区块供目视清晰度
  for (const [name, sel] of [['about','#about'],['works','.works']]) {
    const el = await page.$(sel);
    if (el) { await el.scrollIntoView(); await new Promise(r=>setTimeout(r,400)); await el.screenshot({path:`_hd_${name}.png`}); }
  }
  console.log('load_ms='+loadMs, 'fcp_ms='+fcp);
  console.log('img', r.imgLoaded+'/'+r.imgTotal, 'bgEls='+r.bgLoaded, 'heroBg='+r.heroBg,
              'docW='+r.docW+'/'+r.viewW);
  console.log('failed404='+failed.filter(x=>x&&!x.startsWith('data:')).length, failed.slice(0,8).join('|'));
  console.log('errors='+errs.length, errs.slice(0,5).join(' | '));
  await browser.close();
  server.close();
})().catch(e=>{console.error('FATAL',e); server.close(); process.exit(1);});
