/* 只读验证 DEMO：截图四页、检查图片/链接/控制台错误。结果写入 assets/_verify/。 */
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9334;
const BASE = 'c:/Users/Administrator/Desktop/zg/workbuddy/ai-works-demo';
const OUT = path.join(BASE, 'assets', '_verify');
fs.mkdirSync(OUT, { recursive: true });
const TARGET = 'file:///' + path.join(BASE, 'index.html').replace(/\\/g, '/');

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const getJson = (p) => new Promise((res, rej) => {
  http.get('http://127.0.0.1:' + PORT + p, r => {
    let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } });
  }).on('error', rej);
});

async function main() {
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars',
    '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(BASE, '_verify-profile'),
    '--window-size=1440,1000', '--no-first-run', 'about:blank'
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
  const errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails.text));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('LOG ' + m.params.entry.text);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise(res => {
    const id = ++seq; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return r.result && r.result.result ? r.result.result.value : null;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: TARGET });
  await sleep(3500);
  // 关掉平滑滚动，避免 scrollTo 动画干扰定位与读数；顺带把所有懒加载图触发一遍
  await evalJs(`(function(){document.documentElement.style.scrollBehavior='auto';
    [].forEach.call(document.querySelectorAll('img'),function(i){i.loading='eager';});return 1;})()`);
  await sleep(1500);

  const report = await evalJs(`(function(){
    var imgs = [].slice.call(document.querySelectorAll('img'));
    var links = [].slice.call(document.querySelectorAll('[data-wp]'));
    return JSON.stringify({
      title: document.title,
      pages: document.querySelectorAll('.page').length,
      imgTotal: imgs.length,
      imgBroken: imgs.filter(function(i){return !i.complete || i.naturalWidth === 0;}).map(function(i){return i.getAttribute('src');}),
      wpLinks: links.length,
      wpTargets: Array.from(new Set(links.map(function(a){return a.getAttribute('href');}))),
      revealHidden: document.querySelectorAll('.reveal.js-pending').length,
      navActive: (document.querySelector('.sidebar__nav-link.is-active')||{}).textContent || 'none',
      bodyHeight: document.body.scrollHeight,
      bodyTextLen: document.body.innerText.length
    });
  })()`);
  console.log('REPORT', report);

  const shots = [
    { id: 'p1', off: 0 }, { id: 'p1-lower', anchor: 'p1', off: 760 }, { id: 'p2', off: 0 },
    { id: 'p3', off: 0 }, { id: 'p3-lower', anchor: 'p3', off: 880 },
    { id: 'p4', off: 0 }, { id: 'p4-lower', anchor: 'p4', off: 760 }
  ];
  for (const s of shots) {
    const y = await evalJs(`(function(){var e=document.getElementById('${s.anchor || s.id}');var top=e.getBoundingClientRect().top+window.scrollY;window.scrollTo(0, top + ${s.off} + 8);return Math.round(top);})()`);
    await sleep(900);
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    if (r.result && r.result.data) {
      fs.writeFileSync(path.join(OUT, s.id + '.png'), Buffer.from(r.result.data, 'base64'));
      console.log('SHOT', s.id, 'y=' + y);
    }
  }
  console.log('ERRORS', JSON.stringify(errors.slice(0, 12)));
  ws.close();
  chrome.kill();
  setTimeout(() => process.exit(0), 400);
}
main().catch(e => { console.error(e); process.exit(1); });
