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
  const reqs = new Map();
  const errs = [];
  page.on('response', async r => {
    const u = r.url();
    if (!/\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(u)) return;
    try {
      const buf = await r.buffer();
      reqs.set(u, { status: r.status(), bytes: buf.length, ms: 0 });
    } catch (e) {}
  });
  page.on('requestfailed', r => errs.push(r.url() + ' :: ' + (r.failure() && r.failure().errorText)));

  const t0 = Date.now();
  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 90000 });
  const navMs = Date.now() - t0;

  const metrics = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    const lcp = performance.getEntriesByType('largest-contentful-paint').slice(-1)[0];
    const res = performance.getEntriesByType('resource').filter(r => /\.(png|jpe?g|webp|gif)(\?|$)/i.test(r.name));
    const imgs = res.map(r => ({
      name: r.name.split('/').slice(-2).join('/'),
      dur: Math.round(r.duration),
      size: r.transferSize || r.encodedBodySize || 0,
      start: Math.round(r.startTime)
    })).sort((a, b) => b.dur - a.dur);
    return {
      domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
      loadMs: Math.round(nav.loadEventEnd),
      fcp: fcp ? Math.round(fcp.startTime) : null,
      lcp: lcp ? Math.round(lcp.startTime) : null,
      lcpEl: lcp && lcp.element ? (lcp.element.tagName + '.' + (lcp.element.className || '')) : null,
      imgCount: res.length,
      imgBytes: res.reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0),
      imgs
    };
  });

  console.log('URL:', URL);
  console.log('navMs(networkidle2):', navMs);
  console.log('domContentLoaded:', metrics.domContentLoaded, 'load:', metrics.loadMs);
  console.log('FCP:', metrics.fcp, 'LCP:', metrics.lcp, 'LCP_EL:', metrics.lcpEl);
  console.log('IMG count:', metrics.imgCount, 'bytes:', Math.round(metrics.imgBytes / 1024) + 'KB');
  console.log('--- 最慢 15 张图片 (dur / size / start) ---');
  metrics.imgs.slice(0, 15).forEach(i => console.log(`${String(i.dur).padStart(6)}ms ${String(Math.round(i.size/1024)).padStart(5)}KB @${String(i.start).padStart(5)}ms  ${i.name}`));
  console.log('--- 首屏(start<2500ms)仍在加载的大图 ---');
  metrics.imgs.filter(i => i.start < 2500 && i.size > 150*1024).forEach(i => console.log(`${i.dur}ms ${Math.round(i.size/1024)}KB @${i.start}ms ${i.name}`));
  console.log('FAILED:', errs.length, errs.slice(0, 5));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
