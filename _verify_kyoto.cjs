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

  // 全页面慢速连续滚动，让每个区块真实经过视口触发 IO
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= height; y += 380) {
    await page.evaluate(v => window.scrollTo(0, v), y);
    await new Promise(r => setTimeout(r, 120));
  }
  // 对关键区块单独停驻并轮询，直到 --lbg 注入
  async function ensure(sel) {
    for (let i = 0; i < 12; i++) {
      await page.evaluate(s => { const el = document.querySelector(s); if (el) el.scrollIntoView({ block: 'center' }); }, sel);
      await new Promise(r => setTimeout(r, 300));
      const done = await page.evaluate(s => { const el = document.querySelector(s); return !!(el && el.style.getPropertyValue('--lbg')); }, sel);
      if (done) return true;
    }
    return false;
  }
  await ensure('#stage-ai');
  const honorsOK = await ensure('#honors');
  const interestsOK = await ensure('#interests');

  const result = await page.evaluate(() => {
    const bgOf = sel => {
      const el = document.querySelector(sel);
      if (!el) return { sel, missing: true };
      const cs = getComputedStyle(el);
      return { sel, lbg: el.style.getPropertyValue('--lbg'), img: cs.backgroundImage.slice(0, 200) };
    };
    const ai = bgOf('#stage-ai');
    const aiLayer = document.querySelector('#stage-ai') ? getComputedStyle(document.querySelector('#stage-ai')).backgroundImage : '';
    const honors = bgOf('#honors');
    const interests = bgOf('#interests');
    const sels = ['#about','.works','#stage-anker','#stage-kuaishou','#stage-ai','#stage-bgy','#stage-project','#interests','#honors'];
    const urls = sels.map(s => { const el = document.querySelector(s); return el ? el.style.getPropertyValue('--lbg') : ''; }).filter(Boolean);
    const dup = urls.filter((u,i) => urls.indexOf(u) !== i);
    const hero = document.querySelector('.work__hero');
    const hc = hero ? getComputedStyle(hero) : null;
    return {
      ai, honors, interests, aiLayer,
      stageAiHasKyoto: (ai.lbg + aiLayer).includes('32_5'),
      stageAiHasGreyMask: /rgba\(28,\s*30,\s*29/.test(aiLayer) || /rgb\(28,\s*30,\s*29/.test(aiLayer),
      honorsHas29: (honors.lbg + honors.img).includes('29_5'),
      interestsHasDoc2: (interests.lbg + interests.img).includes('photo_doc_2'),
      bgUrlsCount: urls.length,
      bgDups: [...new Set(dup)],
      heroGlass: hc ? { bg: hc.backgroundColor, blur: hc.backdropFilter } : null
    };
  });

  // 停在竞赛区截图
  await page.evaluate(() => { const el = document.querySelector('#honors'); if (el) el.scrollIntoView({ block: 'center' }); });
  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: path.join(__dirname, '_diagshot', 'honors_hd.png') });
  await page.evaluate(() => { const el = document.querySelector('#stage-ai'); if (el) el.scrollIntoView({ block: 'center' }); });
  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: path.join(__dirname, '_diagshot', 'stage_ai_kyoto.png') });
  console.log(JSON.stringify({ honorsInjected: honorsOK, interestsInjected: interestsOK, ...result, jsErrors: errors }, null, 2));
  await browser.close();
})();
