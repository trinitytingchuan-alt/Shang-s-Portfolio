const fs = require('fs');
const R = 'C:/Users/Administrator/Desktop/zg/NEW IDEA';
const uc = fs.readFileSync(R + '/specs/2026-09-14-core-rules/user-constraints.md', 'utf8');
const nums = [...uc.matchAll(/UC-(\d+)/g)].map(m => +m[1]);
console.log('UC 编号最大:', Math.max(...nums), '不同编号数:', new Set(nums).size);
console.log('edit-*.mjs 脚本数:', fs.readdirSync(R + '/scripts').filter(f => /^edit-.*\.mjs$/.test(f)).length);
for (const [name, prefix, file] of [['GT', 'GT', 'gates.json'], ['GI', 'GI', 'golden-cases.json'], ['VETO', 'VETO', 'veto-list.json']]) {
  const j = JSON.parse(fs.readFileSync(R + '/evals/' + file, 'utf8'));
  const arr = Array.isArray(j) ? j : (j.gates || j.cases || j.items || j.vetoes || j.vetoList || []);
  const ids = [...JSON.stringify(j).matchAll(new RegExp('"' + prefix + '-(\\d+)"', 'g'))].map(m => +m[1]);
  console.log(prefix, '出现编号数:', new Set(ids).size, '最大:', Math.max(...ids), '顶层键:', Object.keys(j).join(','));
}
