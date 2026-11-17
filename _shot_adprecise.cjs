const http=require('http'),fs=require('fs'),path=require('path'),puppeteer=require('puppeteer');
const ROOT='C:/Users/Administrator/Desktop/zg/workbuddy';const OUT=path.join(ROOT,'_diagshot');
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg'};
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/modify2/index.html';const f=path.join(ROOT,p);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});r.end(d);});});
(async()=>{await new Promise(r=>s.listen(8917,'127.0.0.1',r));const b=await puppeteer.launch({headless:'new',executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--no-sandbox','--no-proxy-server']});const p=await b.newPage();await p.setViewport({width:1440,height:900});await p.goto('http://127.0.0.1:8917/modify2/index.html',{waitUntil:'load'});await p.evaluate(async()=>{window.scrollTo(0,document.body.scrollHeight);await new Promise(r=>setTimeout(r,1500));});
// 用元素自身滚动，精确到页面顶部
for(const id of ['ad-p1','ad-p2','ad-p3','ad-p4']){
  await p.evaluate((id)=>{const el=document.getElementById(id);el.scrollIntoView({block:'start',behavior:'instant'});window.scrollBy(0,-70);},id);
  await new Promise(r=>setTimeout(r,500));
  await p.screenshot({path:path.join(OUT,'precise_'+id+'.png')});
  const info=await p.evaluate((id)=>{const el=document.getElementById(id);const r=el.getBoundingClientRect();const cs=getComputedStyle(el);return {top:Math.round(r.top),h:Math.round(r.height),bg:cs.backgroundColor,bgImg:cs.backgroundImage.slice(0,80)};},id);
  console.log(id,JSON.stringify(info));
}
// 战略项目封面
await p.evaluate(()=>{const el=document.querySelector('#stage-strategy')||document.querySelector('[id*="strateg"]');if(el){el.scrollIntoView({block:'start'});window.scrollBy(0,-70);}});
await new Promise(r=>setTimeout(r,400));await p.screenshot({path:path.join(OUT,'precise_strategy.png')});
await b.close();s.close();})();
