const puppeteer = require('puppeteer');
const URL = 'https://trinitytingchuan-alt.github.io/Shang-s-Portfolio/portfolio/';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-proxy-server']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await new Promise(r => setTimeout(r, 8000));

  const m = await page.evaluate(() => {
    const res = performance.getEntriesByType('resource').map(r => ({
      name: r.name,
      init: r.initiatorType,
      dur: Math.round(r.duration),
      start: Math.round(r.startTime),
      end: Math.round(r.responseEnd),
      size: r.transferSize || r.encodedBodySize || 0,
      dns: Math.round(r.domainLookupEnd - r.domainLookupStart),
      conn: Math.round(r.connectEnd - r.connectStart),
      ttfb: Math.round(r.responseStart - r.requestStart)
    })).sort((a, b) => b.end - a.end);
    return res;
  });

  console.log('=== 全部资源按结束时间（慢的在前）===');
  m.slice(0, 40).forEach(r => {
    console.log(`${String(r.dur).padStart(6)}ms end=${String(r.end).padStart(6)} ttfb=${String(r.ttfb).padStart(6)} dns=${String(r.dns).padStart(5)} ${String(Math.round(r.size/1024)).padStart(5)}KB [${r.init}] ${r.name.replace('https://','').slice(0,110)}`);
  });
  console.log('=== 域名聚合 ===');
  const dom = {};
  m.forEach(r => {
    const mm = r.name.match(/^https?:\/\/([^\/]+)/); const d = mm ? mm[1] : 'other';
    dom[d] = dom[d] || { n: 0, maxDur: 0, sumDur: 0 };
    dom[d].n++;
    dom[d].maxDur = Math.max(dom[d].maxDur, r.dur);
    dom[d].sumDur += r.dur;
  });
  Object.entries(dom).sort((a,b)=>b[1].sumDur-a[1].sumDur).forEach(([d,v]) => console.log(`${d}: n=${v.n} maxDur=${v.maxDur}ms sumDur=${v.sumDur}ms`));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
