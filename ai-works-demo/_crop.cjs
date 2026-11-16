/* 只读重截白皮书 hero 区：按用户给的取景范围，从标题行到四张卡片底部，裁掉上下多余空白。
   不修改 NEW IDEA 任何文件；结果写入 workbuddy/ai-works-demo/assets/wp-01-top.png。 */
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9336;
const BASE = 'c:/Users/Administrator/Desktop/zg/workbuddy/ai-works-demo';
const OUT = path.join(BASE, 'assets');
const TARGET = 'file:///C:/Users/Administrator/Desktop/zg/NEW%20IDEA/output/rayneo/modify1/index.html';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const getJson = (p) => new Promise((res, rej) => {
  http.get('http://127.0.0.1:' + PORT + p, r => {
    let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } });
  }).on('error', rej);
});

async function main() {
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars',
    '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(BASE, '_crop-profile'),
    '--window-size=1440,1200', '--no-first-run', 'about:blank'
  ], { stdio: 'ignore' });

  let tabs = null;
  for (let i = 0; i < 40; i++) {
    await sleep(400);
    try { tabs = await getJson('/json/list'); if (tabs && tabs.length) break; } catch (e) {}
  }
  if (!tabs) throw new Error('DevTools 未就绪');
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise(res => {
    const id = ++seq; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result && r.result.result ? r.result.result.value : null;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1200, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: TARGET });
  await sleep(6500);
  await evalJs("window.scrollTo(0,0);[].forEach.call(document.querySelectorAll('img'),function(i){i.loading='eager';});'ok'");
  await sleep(1800);

  // 用「用户声音」等卡片文字定位四张卡的下缘，用 hero 标题定位上缘
  const box = await evalJs(`(function(){
    function rect(e){var r=e.getBoundingClientRect();return {t:r.top,b:r.bottom,l:r.left,r:r.right};}
    var all=[].slice.call(document.querySelectorAll('*'));
    var labels=['用户声音','竞品缺口','行业趋势','证据推导'];
    var cards=[];
    labels.forEach(function(t){
      var hit=all.filter(function(e){return e.children.length===0 && (e.textContent||'').trim()===t;});
      if(hit.length){var p=hit[0];for(var i=0;i<5&&p;i++){if(p.getBoundingClientRect().height>90)break;p=p.parentElement;}if(p)cards.push(rect(p));}
    });
    var eyebrow=all.filter(function(e){return e.children.length===0&&/RAYNEO/.test(e.textContent||'')&&(e.textContent||'').length<80;});
    var topEl=eyebrow.length?eyebrow[0]:null;
    var tr=topEl?rect(topEl):null;
    var cardBottom=cards.length?Math.max.apply(null,cards.map(function(c){return c.b;})):0;
    return JSON.stringify({
      cards:cards, eyebrow:tr, cardBottom:cardBottom,
      heroTitle: (function(){var h=document.querySelector('h1');return h?rect(h):null;})()
    });
  })()`);
  console.log('BOX', box);

  const b = JSON.parse(box);
  // 取景：用户参考图从 hero 标题区起、右侧人物图贴顶，不含顶部品牌栏与底部作者栏
  const y = Math.max(0, Math.round((b.heroTitle ? b.heroTitle.t : 320) - 140));
  const bottom = Math.round((b.cardBottom || 640) + 20);
  const clip = { x: 0, y: y, width: 1440, height: Math.max(300, bottom - y), scale: 1 };
  console.log('CLIP', JSON.stringify(clip));

  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip });
  if (r.result && r.result.data) {
    fs.writeFileSync(path.join(OUT, 'wp-01-top.png'), Buffer.from(r.result.data, 'base64'));
    console.log('OK', fs.statSync(path.join(OUT, 'wp-01-top.png')).size, 'bytes');
  } else console.log('FAIL', JSON.stringify(r).slice(0, 240));

  ws.close(); chrome.kill();
  setTimeout(() => process.exit(0), 400);
}
main().catch(e => { console.error(e); process.exit(1); });
