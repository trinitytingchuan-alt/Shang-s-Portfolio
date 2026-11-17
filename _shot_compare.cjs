const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const ROOT = 'C:/Users/Administrator/Desktop/zg/workbuddy';
const OUT = path.join(ROOT, '_cmp');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const server = http.createServer((req,res)=>{
  let p = decodeURIComponent(req.url.split('?')[0]);
  const fp = path.join(ROOT, p);
  fs.readFile(fp,(e,d)=>{ if(e){res.writeHead(404);res.end('404');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(fp)]||'application/octet-stream','Cache-Control':'no-store'}); res.end(d); });
});
(async()=>{
  await new Promise(r=>server.listen(8902,'127.0.0.1',r));
  const browser = await puppeteer.launch({headless:'new',executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--no-sandbox','--no-proxy-server']});
  const page = await browser.newPage();
  await page.setViewport({width:1440,height:900,deviceScaleFactor:1});
  const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
  await page.goto('http://127.0.0.1:8902/modify2/index.html',{waitUntil:'networkidle2',timeout:60000});
  // 触发所有背景注入
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
  await new Promise(r=>setTimeout(r,2500));
  await page.evaluate(()=>window.scrollTo(0,0));
  await new Promise(r=>setTimeout(r,800));
  const targets=[['.hero','hero'],['#about','about'],['.works','works'],['#stage-anker','anker'],['#stage-kuaishou','kuaishou'],['#interests','interests'],['#honors','honors']];
  const rep=[];
  for(const [sel,name] of targets){
    const el=await page.$(sel);
    if(!el){rep.push(name+': NOT FOUND');continue;}
    await el.scrollIntoView(); await new Promise(r=>setTimeout(r,400));
    await el.screenshot({path:path.join(OUT,name+'.png')});
    const bg=await page.evaluate(s=>{const c=getComputedStyle(document.querySelector(s));return c.backgroundImage.slice(0,180);},sel);
    rep.push(name+': '+bg);
  }
  rep.push('JS_ERRORS='+errs.length+(errs.length?(' :: '+errs.join(' | ')):''));
  fs.writeFileSync(path.join(ROOT,'_cmp_result.txt'),rep.join('\n'));
  await browser.close(); server.close(); console.log('done');
})().catch(e=>{fs.writeFileSync(path.join(ROOT,'_cmp_result.txt'),'FATAL '+e.stack);server.close();process.exit(1);});
