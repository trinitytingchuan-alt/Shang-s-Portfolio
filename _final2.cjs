const http=require('http'),fs=require('fs'),path=require('path'),puppeteer=require('puppeteer');
const ROOT='C:/Users/Administrator/Desktop/zg/workbuddy';
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);fs.readFile(path.join(ROOT,p),(e,d)=>{if(e){res.writeHead(404);res.end('404');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});res.end(d);});});
(async()=>{
  await new Promise(r=>server.listen(8903,'127.0.0.1',r));
  const browser=await puppeteer.launch({headless:'new',executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--no-sandbox','--no-proxy-server']});
  const page=await browser.newPage();await page.setViewport({width:1440,height:900});
  const errs=[];page.on('pageerror',e=>errs.push(String(e)));
  page.on('requestfailed',r=>errs.push('REQFAIL '+r.url().slice(-60)));
  await page.goto('http://127.0.0.1:8903/modify2/index.html',{waitUntil:'networkidle2',timeout:60000});
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await new Promise(r=>setTimeout(r,2500));
  const stat=await page.evaluate(()=>({
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    sections: document.querySelectorAll('.section,.works,#about,#interests,#honors').length,
    imgsNoLoading: [...document.images].filter(i=>!i.hasAttribute('loading')).length,
    bodyText: document.body.innerText.length
  }));
  // 两页源码一致性
  const a=fs.readFileSync(path.join(ROOT,'modify2/index.html'),'utf8');
  const b=fs.readFileSync(path.join(ROOT,'portfolio/index.html'),'utf8');
  const oldMask=/(rgba\((?:12,10,8|10,9,8|7,7,6|8,8,6|7,8,9|8,9,7|12,8,7),\.(?:8\d|90)\))/.test(a);
  const lines=[
    '两页源码一致='+(a===b),
    '旧重遮罩残留='+oldMask,
    '横向溢出='+stat.overflowX+'px',
    'section数='+stat.sections,
    '缺loading的img='+stat.imgsNoLoading,
    'body文本长度='+stat.bodyText,
    '错误数='+errs.length+(errs.length?(' :: '+errs.join(' | ')):'')
  ];
  fs.writeFileSync(path.join(ROOT,'_final2_result.txt'),lines.join('\n'));
  await browser.close();server.close();console.log('done');
})().catch(e=>{fs.writeFileSync(path.join(ROOT,'_final2_result.txt'),'FATAL '+e.stack);server.close();process.exit(1);});
