/* 只读重截白皮书首屏，窗口加高以完整收入下方四张推导入口卡。
   不修改 NEW IDEA 任何文件；结果写入 workbuddy/ai-works-demo/assets/。 */
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9335;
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
    '--remote-debugging-port=' + PORT, '--user-data-dir=' + path.join(BASE, '_shot-profile'),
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

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1200, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: TARGET });
  await sleep(6500);
  await send('Runtime.evaluate', { expression: "window.scrollTo(0,0);[].forEach.call(document.querySelectorAll('img'),function(i){i.loading='eager';});'ok'", returnByValue: true });
  await sleep(1800);
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  if (r.result && r.result.data) {
    fs.writeFileSync(path.join(OUT, 'wp-01-top.png'), Buffer.from(r.result.data, 'base64'));
    console.log('OK wp-01-top.png', fs.statSync(path.join(OUT, 'wp-01-top.png')).size, 'bytes');
  } else console.log('FAIL', JSON.stringify(r).slice(0, 200));
  ws.close(); chrome.kill();
  setTimeout(() => process.exit(0), 400);
}
main().catch(e => { console.error(e); process.exit(1); });
