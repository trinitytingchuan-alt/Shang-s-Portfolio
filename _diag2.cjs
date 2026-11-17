const puppeteer = require('puppeteer');
const URL = 'https://trinitytingchuan-alt.github.io/Shang-s-Portfolio/portfolio/';
(async () => {
  const b = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 900 });
  const failures = [];
  p.on('requestfailed', r => failures.push(r.url().split('/').pop() + ' :: ' + (r.failure()&&r.failure().errorText)));
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await new Promise(r => setTimeout(r, 6000));
  const m = await p.evaluate(() => {
    const all = performance.getEntriesByType('resource').map(r => ({
      n: r.name.replace('https://','').slice(0,90),
      init: r.initiatorType,
      dur: Math.round(r.duration),
      start: Math.round(r.startTime),
      end: Math.round(r.responseEnd),
      ttfb: Math.round(r.responseStart - r.requestStart),
      kb: Math.round((r.transferSize||r.encodedBodySize||0)/1024)
    })).sort((a,b)=>b.end-a.end);
    const nav = performance.getEntriesByType('navigation')[0];
    return { domLoaded: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), all };
  });
  console.log('domLoaded:', m.domLoaded, 'load:', m.load);
  console.log('--- 所有资源 by end ---');
  m.all.slice(0,25).forEach(r => console.log(`end=${String(r.end).padStart(6)} dur=${String(r.dur).padStart(6)} ttfb=${String(r.ttfb).padStart(5)} ${String(r.kb).padStart(4)}KB [${r.init}] ${r.n}`));
  console.log('FAILED:', failures.length, failures.slice(0,8));
  await b.close();
})().catch(e => { console.error('FATAL', e.message); process.exit(1); });
