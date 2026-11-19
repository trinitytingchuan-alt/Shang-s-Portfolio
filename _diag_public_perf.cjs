const puppeteer = require('puppeteer');
const URL = 'https://workbuddy-1tkdegvg.edgeone.dev?eo_token=a6e994b1bac7090d0fa4dbb25e29c881&eo_time=1795065650';
(async () => {
  const b = await puppeteer.launch({ headless: 'new', executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  for (const round of [1,2]) {
    const p = await b.newPage();
    const slow = [];
    p.on('response', r => { const t = r.timing(); slow.push({ url: r.url().split('/').pop().slice(0,50), status: r.status(), ms: t ? Math.round((t.responseEnd - t.requestStart) || 0) : 0, size: r.headers()['content-length'] || '' }); });
    await p.setViewport({ width: 1440, height: 900 });
    const t0 = Date.now();
    await p.goto(URL, { waitUntil: 'networkidle2', timeout: 90000 });
    const wall = Date.now() - t0;
    const nav = await p.evaluate(() => { const n=performance.getEntriesByType('navigation')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd-n.startTime), load: Math.round(n.loadEventEnd-n.startTime) }; });
    slow.sort((a,b)=>b.ms-a.ms);
    console.log('ROUND', round, 'WALL', wall, 'NAV', JSON.stringify(nav), 'TOP_SLOW', JSON.stringify(slow.slice(0,8)));
    await p.close();
  }
  await b.close();
})();
