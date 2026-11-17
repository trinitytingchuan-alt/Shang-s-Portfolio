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

(async () => {
  await new Promise(r => server.listen(8905, '127.0.0.1', r));
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  const client = await page.target().createCDPSession();
  await client.send('Network.enable');
  // Fast 3G: 1.6Mbps down / 750Kbps up / 562ms RTT (Chrome DevTools 预设)
  await client.send('Network.emulateNetworkConditions', { offline:false, latency:562, downloadThroughput:1.6*1024*1024/8, uploadThroughput:750*1024/8 });
  let bytes = 0, imgCount = 0;
  client.on('Network.loadingFinished', () => { bytes++; });
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:8905/modify2/index.html', { waitUntil: 'load' });
  const loadMs = Date.now() - t0;
  const fcp = await page.evaluate(() => {
    const e = performance.getEntriesByName('first-contentful-paint')[0];
    return e ? Math.round(e.startTime) : -1;
  });
  // 首屏图片请求数与字节
  const perf = await page.evaluate(() => {
    const rs = performance.getEntriesByType('resource').filter(r => /\.(webp|jpg|png)$/i.test(r.name));
    return { firstScreenImgs: rs.length, transferKB: Math.round(rs.reduce((s,r)=>s+(r.transferSize||0),0)/1024) };
  });
  // 滚动流畅度：连续滚动 12 屏，测总耗时
  const scrollMs = await page.evaluate(async () => {
    const t = performance.now();
    const step = window.innerHeight * 0.8;
    for (let i = 0; i < 12; i++) {
      window.scrollTo(0, i * step);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    return Math.round(performance.now() - t);
  });
  let txt = 'Fast 3G (1.6Mbps/562ms RTT) 性能验证 / 恢复 fixed + 轻量WebP + 懒加载\n' + '='.repeat(80) + '\n';
  txt += `load 时间: ${loadMs} ms  (门禁 ≤5000ms)\n`;
  txt += `FCP:        ${fcp} ms  (门禁 ≤1500ms)\n`;
  txt += `首屏图片请求: ${perf.firstScreenImgs} 张, 传输 ${perf.transferKB} KB\n`;
  txt += `滚动 12 屏耗时: ${scrollMs} ms (24 帧, 含两次 rAF 同步)\n`;
  txt += `\n达标: load ${loadMs<=5000?'PASS':'FAIL'} / FCP ${fcp>=0&&fcp<=1500?'PASS':'FAIL'}\n`;
  fs.writeFileSync(path.join(ROOT, '_perf_result.txt'), txt, 'utf8');
  console.log('done load=' + loadMs + ' fcp=' + fcp);
  await browser.close();
  server.close();
})().catch(e => { fs.writeFileSync(path.join(ROOT, '_perf_result.txt'), 'ERROR: ' + e.message, 'utf8'); console.error(e); process.exit(1); });
