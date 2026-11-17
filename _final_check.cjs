const puppeteer = require('puppeteer');
const URL = 'https://trinitytingchuan-alt.github.io/Shang-s-Portfolio/portfolio/';
(async () => {
  const b = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 900 });
  const t0 = Date.now();
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 90000 });
  // 等首屏人物照加载完成
  await p.evaluate(() => {
    const img = document.querySelector('.hero__portrait img');
    if (img && !img.complete) return new Promise(r => { img.onload = r; img.onerror = r; setTimeout(r, 20000); });
  });
  const navMs = Date.now() - t0;
  const m = await p.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    const portrait = document.querySelector('.hero__portrait img');
    const res = performance.getEntriesByType('resource').filter(r => /\.webp(\?|$)/.test(r.name));
    return {
      domLoaded: Math.round(nav.domContentLoadedEventEnd),
      fcp: fcp ? Math.round(fcp.startTime) : null,
      portraitSrc: portrait.getAttribute('src').split('/').pop(),
      portraitLoading: portrait.loading,
      portraitNatural: portrait.naturalWidth + 'x' + portrait.naturalHeight,
      portraitComplete: portrait.complete,
      webpLoaded: res.map(r => ({ n: r.name.split('/').pop(), dur: Math.round(r.duration), kb: Math.round((r.transferSize||r.encodedBodySize||0)/1024) }))
    };
  });
  console.log('navMs(到人物照加载):', navMs);
  console.log('domLoaded:', m.domLoaded, 'FCP:', m.fcp);
  console.log('人物照:', m.portraitSrc, '| loading=', m.portraitLoading, '| natural=', m.portraitNatural, '| complete=', m.portraitComplete);
  console.log('首屏已加载的 WebP:');
  m.webpLoaded.forEach(w => console.log(`  ${w.kb}KB ${w.dur}ms ${w.n}`));
  await b.close();
})().catch(e => { console.error('FATAL', e.message); process.exit(1); });
