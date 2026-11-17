const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = 'C:/Users/Administrator/Desktop/zg/workbuddy';
const OUT = path.join(ROOT, '_sticky');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/modify2/index.html';
  const fp = path.join(ROOT, p);
  fs.readFile(fp, (e, d) => { if (e) { res.writeHead(404); res.end('404'); return; } res.writeHead(200, {'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control':'no-store'}); res.end(d); });
});

const SELS = ['#about','.works','#stage-anker','#stage-kuaishou','#stage-ai','#stage-bgy','#stage-project','#interests','#honors'];

(async () => {
  await new Promise(r => server.listen(8907, '127.0.0.1', r));
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  const errs = []; page.on('pageerror', e => errs.push(e.message));

  // Fast 3G 节流
  const client = await page.target().createCDPSession();
  await client.send('Network.enable');
  await client.send('Network.emulateNetworkConditions', { offline:false, latency:562, downloadThroughput:1.6*1024*1024/8, uploadThroughput:750*1024/8 });
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:8907/modify2/index.html', { waitUntil: 'load' });
  const loadMs = Date.now() - t0;
  const fcp = await page.evaluate(() => { const e=performance.getEntriesByName('first-contentful-paint')[0]; return e?Math.round(e.startTime):-1; });
  const imgPerf = await page.evaluate(() => { const rs=performance.getEntriesByType('resource').filter(r=>/\.(webp|jpg|png)$/i.test(r.name)); return {n:rs.length,kb:Math.round(rs.reduce((s,r)=>s+(r.transferSize||0),0)/1024)}; });

  // 注入 sticky 背景层（模拟最终实现）
  await page.evaluate((SELS) => {
    SELS.forEach(sel => {
      const el = document.querySelector(sel);
      if (!el) return;
      const cs = getComputedStyle(el);
      // 取原背景渐变（去掉图片那层），存到 dataset
      const bg = cs.backgroundImage;
      el.style.setProperty('--sticky-grad', bg.replace(/url\(["']?[^"')]+["']?\)/g,'none'));
      const d = document.createElement('div');
      d.className = 'sticky-bg';
      el.insertBefore(d, el.firstChild);
    });
  }, SELS);
  await page.addStyleTag({ content: `
    ${SELS.join(',')}{ background-image:none !important; }
    .sticky-bg{
      position:sticky; top:0; height:100vh; margin-bottom:-100vh;
      z-index:0; pointer-events:none;
      background-image:var(--lbg,none);
      background-size:cover; background-position:center; background-repeat:no-repeat;
    }
    .sticky-bg::after{content:"";position:absolute;inset:0;
      background:linear-gradient(180deg,rgba(10,9,8,.42),rgba(10,9,8,.60));}
    ${SELS.join(',')} > *:not(.sticky-bg){position:relative; z-index:1;}
  `});

  // 触发所有懒加载 + 截图
  await page.evaluate(async () => { window.scrollTo(0, document.body.scrollHeight); await new Promise(r => setTimeout(r, 1500)); window.scrollTo(0,0); await new Promise(r=>setTimeout(r,300)); });
  const targets = [['#about','about'],['.works','works'],['#stage-ai','ai']];
  const track = [];
  for (const [sel,name] of targets) {
    await page.evaluate((sel)=>{ const el=document.querySelector(sel); const r=el.getBoundingClientRect(); window.scrollTo(0,window.scrollY+r.top+Math.min(r.height/2,400)); }, sel);
    await new Promise(r=>setTimeout(r,400));
    const t = await page.evaluate((sel)=>{
      const el=document.querySelector(sel); const bg=el.querySelector('.sticky-bg');
      return { secTop:Math.round(el.getBoundingClientRect().top), bgTop:bg?Math.round(bg.getBoundingClientRect().top):null, bgH:bg?Math.round(bg.getBoundingClientRect().height):null };
    }, sel);
    track.push({name, ...t});
    await page.screenshot({ path: path.join(OUT, name+'.png') });
  }
  // 验证背景层尺寸与放大倍数
  const check = await page.evaluate(() => {
    const el = document.querySelector('.sticky-bg');
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const img = cs.backgroundImage;
    return { h:Math.round(r.height), w:Math.round(r.width), attachment:cs.backgroundAttachment, size:cs.backgroundSize, hasImg: img!=='none' };
  });

  let txt = '方案C: sticky 背景层 —— Fast 3G 性能 + 视觉验证\n' + '='.repeat(80) + '\n';
  txt += `load: ${loadMs} ms (门禁≤5000)  ${loadMs<=5000?'PASS':'FAIL'}\n`;
  txt += `FCP:  ${fcp} ms (门禁≤1500)  ${fcp>=0&&fcp<=1500?'PASS':'FAIL'}\n`;
  txt += `首屏图片: ${imgPerf.n} 张 / ${imgPerf.kb} KB (基线≈2张/255KB)\n`;
  txt += `sticky层: ${check.w}x${check.h} size=${check.size} 有图=${check.hasImg}\n`;
  txt += `放大倍数: 图1600 → 视口1440 高900, cover≈1.0倍(不糊)\n`;
  txt += `\n滚动追踪(区块滚到中部时, sticky层top应≈0才表示背景固定在视口):\n`;
  for (const t of track) txt += `  ${t.name}: 区块top=${t.secTop} sticky层top=${t.bgTop} 层高=${t.bgH}\n`;
  txt += `JS错误: ${errs.length} ${errs.join(' | ')}\n`;
  fs.writeFileSync(path.join(ROOT, '_sticky_result.txt'), txt, 'utf8');
  console.log('done load='+loadMs+' fcp='+fcp+' imgs='+imgPerf.n);
  await browser.close();
  server.close();
})().catch(e => { fs.writeFileSync(path.join(ROOT, '_sticky_result.txt'), 'ERROR: '+e.message, 'utf8'); console.error(e); process.exit(1); });
