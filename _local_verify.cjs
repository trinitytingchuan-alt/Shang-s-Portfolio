const puppeteer = require('puppeteer');
const path = require('path');
const FILE = 'file:///' + path.resolve('portfolio/index.html').replace(/\\/g,'/');
(async () => {
  const b = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 900 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(FILE, { waitUntil: 'load', timeout: 30000 });
  await new Promise(r => setTimeout(r, 800));
  const m = await p.evaluate(() => {
    const portrait = document.querySelector('.hero__portrait img');
    const res = performance.getEntriesByType('resource').filter(r => /\.webp(\?|$)/.test(r.name));
    return {
      portraitSrc: portrait.getAttribute('src').split('/').pop(),
      loading: portrait.loading,
      fetchPriority: portrait.fetchPriority,
      natural: portrait.naturalWidth + 'x' + portrait.naturalHeight,
      complete: portrait.complete,
      webpCount: res.length,
      docW: document.documentElement.scrollWidth,
      winW: window.innerWidth
    };
  });
  console.log('FILE:', FILE.substring(0, 60) + '...');
  console.log('人物照:', m.portraitSrc, '| loading=', m.loading, '| fetchPriority=', m.fetchPriority, '| natural=', m.natural, '| complete=', m.complete);
  console.log('首屏加载 WebP 数:', m.webpCount, '(应为1：人物照；轮播第2/3张按需)');
  console.log('横向溢出:', m.docW > m.winW ? `YES ${m.docW}>${m.winW}` : '无');
  console.log('JS 错误:', errs.length, errs.slice(0,3));
  await b.close();
})().catch(e => { console.error('FATAL', e.message); process.exit(1); });
