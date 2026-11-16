const fs = require('fs');
const c = fs.readFileSync('index.html', 'utf8');
const clean = c.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
for (const t of ['div', 'section', 'a', 'span', 'ul', 'li', 'p', 'header', 'footer', 'aside', 'main']) {
  const o = (clean.match(new RegExp('<' + t + '\\b', 'g')) || []).length;
  const x = (clean.match(new RegExp('</' + t + '>', 'g')) || []).length;
  console.log(t.padEnd(8), '开=' + String(o).padStart(3), '闭=' + String(x).padStart(3), o === x ? 'OK' : '不平衡');
}
const target = 'C:/Users/Administrator/Desktop/zg/NEW IDEA/output/rayneo/modify1/index.html';
console.log('跳转目标存在:', fs.existsSync(target));
const imgs = [...clean.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => m[1]);
console.log('图片引用:', imgs.length, '全部存在:', imgs.every(p => fs.existsSync(p)));
console.log('data-wp 链接数:', (clean.match(/data-wp/g) || []).length);
