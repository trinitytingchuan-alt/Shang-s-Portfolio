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

  const H = await page.evaluate(() => document.body.scrollHeight);
  const V = 900;
  const steps = Math.ceil(H / V);
  console.log('DOC height:', H, 'steps:', steps);

  const t0 = Date.now();
  for (let i = 0; i <= steps; i++) {
    await page.evaluate(y => window.scrollTo(0, y), i * V * 0.9);
    await new Promise(r => setTimeout(r, 350));
  }
  await new Promise(r => setTimeout(r, 1500));
  const scrollMs = Date.now() - t0;

  const m = await page.evaluate(() => {
    const res = performance.getEntriesByType('resource').filter(r => /\.(png|jpe?g|webp|gif)(\?|$)/i.test(r.name));
    const byType = {};
    res.forEach(r => {
      const ext = (r.name.match(/\.(png|jpe?g|webp|gif)(\?|$)/i) || [,'?'])[1].toLowerCase();
      byType[ext] = byType[ext] || { n: 0, kb: 0, maxDur: 0 };
      byType[ext].n++;
      byType[ext].kb += (r.transferSize || r.encodedBodySize || 0) / 1024;
      byType[ext].maxDur = Math.max(byType[ext].maxDur, Math.round(r.duration));
    });
    const imgs = res.map(r => ({
      name: decodeURIComponent(r.name.split('/').slice(-2).join('/')),
      dur: Math.round(r.duration),
      kb: Math.round((r.transferSize || r.encodedBodySize || 0) / 1024),
      start: Math.round(r.startTime)
    })).sort((a, b) => b.kb - a.kb);
    return { count: res.length, totalKB: Math.round(res.reduce((s,r)=>s+(r.transferSize||r.encodedBodySize||0),0)/1024), byType, imgs };
  });

  console.log('scrollMs:', scrollMs);
  console.log('IMG total:', m.count, 'bytes:', m.totalKB + 'KB');
  console.log('BY TYPE:', JSON.stringify(m.byType));
  console.log('--- 最大 20 张 ---');
  m.imgs.slice(0, 20).forEach(i => console.log(`${String(i.kb).padStart(5)}KB ${String(i.dur).padStart(6)}ms @${String(i.start).padStart(6)}ms  ${i.name}`));
  console.log('--- >400KB 的图片数 ---', m.imgs.filter(i => i.kb > 400).length);
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
