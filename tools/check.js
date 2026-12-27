/* 自检脚本：校验题库、课程结构与题目生成器
   用法：node tools/check.js */
const fs = require('fs');
const path = require('path');
global.window = global;
require('../js/util.js');
require('../js/math-gen.js');
fs.readdirSync(path.join(__dirname, '..', 'data'))
  .filter(f => /^bank_.*\.js$/.test(f))
  .forEach(f => require(path.join(__dirname, '..', 'data', f)));
require('../data/curriculum.js');
const XY = global.XY;

let errors = 0, warns = 0;
function err(m) { errors++; console.log('✗ ' + m); }
function warn(m) { warns++; console.log('! ' + m); }

function checkQ(q, where) {
  if (!q.stem || !String(q.stem).trim()) return err(where + ' 题干为空');
  if (!Array.isArray(q.options) || q.options.length < 2) return err(where + ' 选项少于 2 个');
  if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.options.length) return err(where + ' 正确答案下标越界');
  const texts = q.options.map(function (o) { return o.t; });
  if (new Set(texts).size !== texts.length) return err(where + ' 选项文本重复：' + texts.join(' | '));
  q.options.forEach(function (o) {
    if (o.h && /<script|on\w+\s*=/i.test(o.h)) err(where + ' 选项含危险标记');
  });
}

const summary = [];
XY.curriculum.grades.forEach(function (gr) {
  gr.subjects.forEach(function (s) {
    const bank = (XY.bank[s.key] && XY.bank[s.key][gr.g]) || [];
    const chIds = {};
    bank.forEach(function (q) { chIds[q.ch] = (chIds[q.ch] || 0) + 1; });
    s.chapters.forEach(function (ch) {
      if (ch.gens) {
        if (!Array.isArray(ch.gens) || !ch.gens.length) return err('生成器章节无生成器：' + ch.id);
        ch.gens.forEach(function (gid) { if (!XY.gens[gid]) err('缺少生成器：' + gid); });
        return;
      }
      const n = chIds[ch.id] || 0;
      if (!n) err('章节没有题目：' + s.key + ' ' + gr.g + '年级 ' + ch.id + ' ' + ch.name);
      else if (n < 5) warn('章节题目偏少（' + n + '）：' + s.key + ' ' + gr.g + '年级 ' + ch.id + ' ' + ch.name);
    });
    Object.keys(chIds).forEach(function (cid) {
      if (!s.chapters.some(function (c) { return c.id === cid; })) err('题库里有多余章节 id：' + s.key + ' ' + gr.g + '年级 ' + cid);
    });
    bank.forEach(function (q, i) { checkQ(q, s.key + ' ' + gr.g + '年级 #' + (i + 1)); });
    summary.push([s.key, gr.g, s.chapters.length, bank.length]);
  });
});

/* 生成器：每个跑 300 次 */
const rng = XY.rng(20261227);
let genTotal = 0;
Object.keys(XY.gens).forEach(function (gid) {
  const g = XY.gens[gid];
  for (let i = 0; i < 300; i++) {
    let q;
    try { q = g.make(rng); } catch (e) { err('生成器异常 ' + gid + '：' + e.message); break; }
    checkQ(q, gid + ' 第' + (i + 1) + '次');
    const t = q.options[q.answer].t;
    if (t === '' || t == null) err(gid + ' 正确选项为空');
    genTotal++;
  }
});

console.log('\n学科 年级 章节数 题目数');
summary.forEach(function (r) { console.log(r.join('\t')); });
console.log('\n生成器 ' + Object.keys(XY.gens).length + ' 个，抽样 ' + genTotal + ' 题');
console.log(errors ? '\n✗ 发现 ' + errors + ' 个错误' : '\n✓ 全部检查通过');
if (warns) console.log('! 提示 ' + warns + ' 条');
process.exit(errors ? 1 : 0);
