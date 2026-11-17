const fs=require('fs'),cp=require('child_process');
for(const f of ['modify2/index.html','portfolio/index.html']){
  const s=fs.readFileSync(f,'utf8');
  const webp=(s.match(/photo\/bg\/[^\'"\)\s]+\.webp/g)||[]).length;
  const jpg=(s.match(/photo\/bg\/[^\'"\)\s]+\.jpg/g)||[]).length;
  console.log(`${f}: webp引用=${webp} jpg残留=${jpg}`);
}
const files=cp.execSync('git diff-tree --no-commit-id --name-only -r HEAD',{encoding:'utf8'}).trim().split('\n');
console.log('本轮提交关键文件:',files.filter(f=>/index\.html|optimize_bg/.test(f)).join(', '));
console.log('HEAD=',cp.execSync('git rev-parse --short HEAD',{encoding:'utf8'}).trim());
