const http=require('http'),fs=require('fs'),path=require('path'),puppeteer=require('puppeteer');
const ROOT='C:/Users/Administrator/Desktop/zg/workbuddy';
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg'};
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/modify2/index.html';const f=path.join(ROOT,p);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});r.end(d);});});
(async()=>{await new Promise(r=>s.listen(8915,'127.0.0.1',r));const b=await puppeteer.launch({headless:'new',executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--no-sandbox','--no-proxy-server']});const p=await b.newPage();await p.setViewport({width:1440,height:900});await p.goto('http://127.0.0.1:8915/modify2/index.html',{waitUntil:'load'});
// 滚到 stage-ai 并停留
await p.evaluate(()=>{const el=document.querySelector('#stage-ai');window.scrollTo(0,el.offsetTop);});
await new Promise(r=>setTimeout(r,1200));
const r=await p.evaluate(()=>{
  const ids=['#stage-ai','#stage-bgy'];
  return ids.map(sel=>{const el=document.querySelector(sel);return {sel,done:el.__bgDone,url:el.__bgUrl,inlineLbg:el.style.getPropertyValue('--lbg'),rectTop:Math.round(el.getBoundingClientRect().top),rectH:Math.round(el.getBoundingClientRect().height)};});
});console.log(JSON.stringify(r,null,1));await b.close();s.close();})();
