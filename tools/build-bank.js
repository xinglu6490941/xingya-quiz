/* 把开放数据集 cn-math-taxonomy 转成星路的题库文件
   数据来源：https://github.com/xiaoyang111222/cn-math-taxonomy （CC BY-NC 4.0）
   用法：node tools/build-bank.js <原始数据目录> <输出目录 data/>
   原始数据目录需包含 topics.json 与 questions/<学科>.json */
const fs = require('fs');
const path = require('path');

const SRC = process.argv[2] || '_raw';
const OUT = process.argv[3] || path.join(__dirname, '..', 'data');

const SUBJECTS = [
  { key: 'math', code: 'm', file: 'math', name: '数学', icon: '🔢', color: '#FF8A3D' },
  { key: 'chinese', code: 'c', file: 'chinese', name: '语文', icon: '📖', color: '#4D9DE0' },
  { key: 'english', code: 'e', file: 'english', name: '英语', icon: '🔤', color: '#9B6BFF' },
  { key: 'science', code: 's', file: 'science', name: '科学', icon: '🔬', color: '#2FBF71' },
  { key: 'physics', code: 'p', file: 'physics', name: '物理', icon: '⚡', color: '#5A6BE0' },
  { key: 'chemistry', code: 'h', file: 'chemistry', name: '化学', icon: '⚗️', color: '#00B894' },
  { key: 'biology', code: 'b', file: 'biology', name: '生物', icon: '🧬', color: '#2FBF71' },
  { key: 'history', code: 'i', file: 'history', name: '历史', icon: '🏛️', color: '#C98B3D' },
  { key: 'geography', code: 'g', file: 'geography', name: '地理', icon: '🌍', color: '#3D9BE0' },
  { key: 'morality', code: 'd', file: 'morality', name: '道德与法治', icon: '⚖️', color: '#E0796B' },
  { key: 'politics', code: 't', file: 'politics', name: '思想政治', icon: '🚩', color: '#D9455F' },
  { key: 'ai_literacy', code: 'a', file: 'ai_literacy', name: '人工智能素养', icon: '🤖', color: '#7B5CFF' },
  { key: 'coding', code: 'k', file: 'coding', name: '编程', icon: '💻', color: '#0EA5E9' }
];

const GRADE_NAMES = ['', '一年级', '二年级', '三年级', '四年级', '五年级', '六年级', '七年级', '八年级', '九年级', '高一', '高二', '高三'];
const GEN_GRADES = [1, 2, 3, 4, 5, 6];

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, r) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function fracKey(s) {
  const m = /^(-?\d+)\/(\d+)$/.exec(s);
  if (!m) return s;
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; };
  const g = gcd(+m[1], +m[2]);
  return (+m[1] / g) + '/' + (+m[2] / g);
}

/* 为填空题生成干扰项 */
function distractors(ans) {
  const s = String(ans).trim();
  const out = [];
  const seen = new Set([s]);
  const push = (v) => { if (!seen.has(v) && parseFloat(v) >= 0) { seen.add(v); out.push(v); } };
  if (/^-?\d+$/.test(s)) {
    const n = parseInt(s, 10);
    for (const d of [1, -1, 2, -2, 3, -3, 10, -10, 5, -5, 4, -4]) { if (out.length >= 3) break; push(String(n + d)); }
  } else if (/^-?\d*\.\d+$/.test(s)) {
    const prec = s.split('.')[1].length, n = parseFloat(s), step = Math.pow(10, -prec);
    for (const d of [1, -1, 2, -2, 10, -10, 5, -5, 3, -3]) { if (out.length >= 3) break; push((n + d * step).toFixed(prec)); }
  } else if (/^-?\d+\/\d+$/.test(s)) {
    const p = s.split('/').map(Number);
    const cands = [];
    for (const k of [1, -1, 2, -2, 3, -3]) if (p[0] + k > 0 && p[0] + k < p[1]) cands.push((p[0] + k) + '/' + p[1]);
    cands.push(p[0] + '/' + (p[1] + 1), (p[0] + 1) + '/' + (p[1] + 1));
    const vk = new Set([fracKey(s)]);
    for (const c of cands) { if (out.length >= 3) break; if (!vk.has(fracKey(c))) { vk.add(fracKey(c)); out.push(c); } }
    return out;
  } else {
    return null;
  }
  let k = 1;
  while (out.length < 3) { push(String(parseFloat(s) + k)); k++; if (k > 30) break; }
  return out;
}

const CN = '零一二三四五六七八九十';
function cnNum(str) {
  if (/^\d+$/.test(str)) return parseInt(str, 10);
  let n = 0;
  for (const ch of str) { const i = CN.indexOf(ch); if (i > 0) n = n * 10 + i; }
  return n || 99;
}
/* 章节归并：把「七上 第一章 有理数 1.1」这类小节并回「七上 第一章 有理数」 */
function chapterKeyOf(name) {
  const m = /^(.*?)(第[0-9一二三四五六七八九十]+[章单元]\s*[^\s]+)/.exec(name);
  return m ? (m[1] + m[2]).trim() : name;
}
function chapterSortKey(name) {
  const sem = /上册|七上|八上|九上|高[一二三]上/.test(name) ? 0 : (/下册|七下|八下|九下|高[一二三]下/.test(name) ? 1 : 2);
  const um = /第([0-9一二三四五六七八九十]+)[章单元]/.exec(name);
  const unit = um ? cnNum(um[1]) : 99;
  return [sem, unit, name];
}
function cleanName(name) {
  return String(name)
    .replace(/^[一二三四五六七八九十]+年级[上下]册\s*/, '')
    .replace(/^[一二三四五六七八九十]+[上下]\s*/, '')
    .trim();
}

const topics = JSON.parse(fs.readFileSync(path.join(SRC, 'topics.json'), 'utf8'));
const T = {};
topics.forEach(t => { T[t.id] = t; });

const curriculum = { grades: [] };
const summary = [];

for (let g = 1; g <= 12; g++) {
  const subjects = [];
  for (const S of SUBJECTS) {
    const file = [path.join(SRC, 'questions', S.file + '.json'), path.join(SRC, S.file + '.json')]
      .filter(f => fs.existsSync(f))[0];
    if (!file) continue;
    let all;
    try { all = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.log('跳过损坏文件：' + file); continue; }
    const byChap = {};
    all.forEach(q => {
      const t = T[q.topicId];
      if (!t || t.grade !== g) return;
      const ch = chapterKeyOf(t.chapter || '综合');
      (byChap[ch] = byChap[ch] || []).push(q);
    });
    const chapNames = Object.keys(byChap).sort((a, b) => {
      const ka = chapterSortKey(a), kb = chapterSortKey(b);
      return ka[0] - kb[0] || ka[1] - kb[1] || (ka[2] < kb[2] ? -1 : 1);
    });
    if (!chapNames.length) continue;

    const chapters = [];
    let rowsTotal = 0;
    chapNames.forEach((cn, ci) => {
      const chId = S.code + g + 'c' + (ci + 1);
      const seen = new Set();
      const rows = [];
      byChap[cn].forEach(q => {
        if (seen.has(q.prompt)) return;
        const t = T[q.topicId];
        const r = rng(hash(q.id || q.prompt));
        let opts, ansIdx;
        if (q.type === 'choice' && Array.isArray(q.choices) && q.choices.length >= 2) {
          const keys = q.choices.map(c => c.key);
          ansIdx = keys.indexOf(q.answer);
          if (ansIdx < 0) return;
          opts = q.choices.map(c => (c.figure ? { t: String(c.text || ''), h: c.figure } : String(c.text || '')));
        } else if (q.type === 'numeric') {
          const d = distractors(q.answer);
          if (!d || d.length < 2) return;
          const all2 = shuffle([String(q.answer).trim()].concat(d), r);
          ansIdx = all2.indexOf(String(q.answer).trim());
          opts = all2;
        } else return;
        seen.add(q.prompt);
        rows.push([chId, q.prompt, opts, ansIdx, q.explanation || '', t.name || '', q.difficulty || '', true]);
      });
      if (!rows.length) return;
      rowsTotal += rows.length;
      chapters.push({ id: chId, name: cleanName(cn), n: rows.length });
      fs.appendFileSync(path.join(OUT, 'bank_' + S.key + '.js'),
        'XY.addBank(' + JSON.stringify(S.key) + ', ' + g + ', ' + JSON.stringify(rows) + ');\n');
    });
    if (!chapters.length) continue;
    summary.push([S.key, g, chapters.length, rowsTotal]);
    const sub = { key: S.key, name: S.name, icon: S.icon, color: S.color, bank: S.key, chapters: chapters };
    /* 计算特训只在已写好生成器的年级（1–6）追加 */
    if (S.key === 'math' && GEN_GRADES.indexOf(g) >= 0) sub.chapters.push({ id: 'm' + g + 't', name: '计算特训', gens: null });
    subjects.push(sub);
  }
  curriculum.grades.push({ g: g, name: GRADE_NAMES[g], stage: g <= 6 ? 'primary' : (g <= 9 ? 'junior' : 'senior'), subjects: subjects });
}

let out = '/* 自动生成：题库结构来自 cn-math-taxonomy（CC BY-NC 4.0），请勿手改 */\n';
out += '(function () {\n  "use strict";\n  var XY = window.XY;\n';
out += '  XY.curriculum = ' + JSON.stringify(curriculum, null, 1) + ';\n';
out += '  XY.curriculum.grade = function (g) { return this.grades[g - 1]; };\n';
out += '  if (XY.genChapters) {\n';
out += '    XY.curriculum.grades.forEach(function (gr) {\n';
out += '      gr.subjects.forEach(function (s) {\n';
out += '        if (s.key !== "math") return;\n';
out += '        s.chapters.forEach(function (c) {\n';
out += '          if (c.id.slice(-1) === "t" && XY.genChapters[gr.g]) { c.name = XY.genChapters[gr.g].name; c.gens = XY.genChapters[gr.g].gens; }\n';
out += '        });\n';
out += '      });\n';
out += '    });\n';
out += '  }\n';
out += '})();\n';
fs.writeFileSync(path.join(OUT, 'curriculum.js'), out);

console.log('学科\t年级\t章节数\t题目数');
summary.forEach(r => console.log(r.join('\t')));
const total = summary.reduce((a, r) => a + r[3], 0);
console.log('总题数：' + total + '，覆盖年级：' + curriculum.grades.filter(x => x.subjects.length).map(x => x.g).join(','));
