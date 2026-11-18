const path = require('path');
const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: 'new', executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox','--no-proxy-server'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FILE_NOT_FOUND/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  const url = 'file:///' + path.join(__dirname, 'modify2', 'index.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.body.style.scrollBehavior = 'auto'; });
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const result = {};

  // 1) 顶部进度条存在 + 随滚动变化
  result.progressExists = await page.evaluate(() => !!document.getElementById('ux-progress'));
  await page.evaluate(() => window.scrollTo(0, 0)); await wait(120);
  result.progressTop = await page.evaluate(() => getComputedStyle(document.getElementById('ux-progress')).transform);
  const maxScroll = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  await page.evaluate(v => window.scrollTo(0, v), Math.round(maxScroll * 0.6)); await wait(150);
  result.progressMid = await page.evaluate(() => getComputedStyle(document.getElementById('ux-progress')).transform);

  // 2) 高清底图注入 + 源尺寸
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= h; y += 400) { await page.evaluate(v => window.scrollTo(0, v), y); await wait(70); }
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => { const el = document.querySelector('#honors'); if (el) el.scrollIntoView({ block: 'center' }); });
    await wait(260);
    if (await page.evaluate(() => !!document.querySelector('#honors').style.getPropertyValue('--lbg'))) break;
  }
  result.honorsBg = await page.evaluate(async () => {
    const el = document.querySelector('#honors');
    const m = el.style.getPropertyValue('--lbg').match(/url\(['"]?(.*?)['"]?\)/);
    let nat = null; if (m) { const img = new Image(); img.src = m[1]; await img.decode().catch(()=>{}); nat = img.naturalWidth + 'x' + img.naturalHeight; }
    return { lbg: m ? m[1] : '', nat };
  });

  // 3) 卡片柔光：pointermove 后 --mx/--my 被写入
  result.spotlight = await page.evaluate(async () => {
    const card = document.querySelector('.honor');
    if (!card) return { ok: false };
    const r = card.getBoundingClientRect();
    card.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + 60, clientY: r.top + 40, bubbles: true }));
    await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
    return { ok: !!card.style.getPropertyValue('--mx'), mx: card.style.getPropertyValue('--mx'), my: card.style.getPropertyValue('--my') };
  });

  // 4) 复制 toast：点击电话触发
  result.toast = await page.evaluate(async () => {
    const el = document.querySelector('#contact [data-copy]');
    if (!el) return { ok: false };
    el.click();
    await new Promise(res => setTimeout(res, 120));
    const t = document.getElementById('ux-toast');
    return { ok: t && t.classList.contains('is-shown'), text: t ? t.textContent : '' };
  });

  // 5) 交错入场 delay 设置
  result.stagger = await page.evaluate(() => {
    const kids = Array.prototype.slice.call(document.querySelectorAll('.honors .honor'));
    return kids.slice(0,3).map(k => k.style.transitionDelay);
  });

  // 6) 灯箱：点击摄影图打开，翻页，Esc 关闭
  await page.evaluate(() => { const el = document.querySelector('#photography'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY); }); await wait(200);
  result.lightboxOpen = await page.evaluate(async () => {
    const fig = document.querySelector('.photo-item[data-modal]');
    if (!fig) return false;
    fig.click(); await new Promise(res => setTimeout(res, 180));
    return document.getElementById('modal').classList.contains('is-open');
  });
  result.lightboxNav = await page.evaluate(async () => {
    const before = document.getElementById('modal-counter').textContent;
    document.querySelector('.modal__nav--next').click(); await new Promise(res => setTimeout(res, 120));
    return { before, after: document.getElementById('modal-counter').textContent };
  });
  result.lightboxClose = await page.evaluate(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await new Promise(res => setTimeout(res, 150));
    return !document.getElementById('modal').classList.contains('is-open');
  });

  // 7) 侧栏高亮随滚动
  await page.evaluate(() => { const el = document.querySelector('#honors'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 200); }); await wait(220);
  result.sidebarActive = await page.evaluate(() => {
    const a = document.querySelector('.sidebar__nav-link.is-active,.sidebar__nav-sub-link.is-active');
    return a ? (a.getAttribute('data-target') || a.textContent.trim()) : null;
  });

  console.log(JSON.stringify({ result, jsErrors: errors }, null, 2));
  await browser.close();
})();
