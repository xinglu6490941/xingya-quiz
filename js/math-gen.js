/* 星芽闯关 · 数学「计算特训」题目生成器
   无限出题、答案由程序计算，可验证；不依赖任何外部题库。 */
(function () {
  'use strict';
  const XY = window.XY;
  const R = XY.rand;
  const G = (XY.gens = {});

  /* ---------- 工具 ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  function fr(n, d) { const g = gcd(n, d); return { n: n / g, d: d / g }; }
  function fKey(f) { const s = fr(f.n, f.d); return s.n + '/' + s.d; }
  function fOpt(f) {
    const s = fr(f.n, f.d);
    return { t: s.d === 1 ? String(s.n) : s.n + '/' + s.d, h: s.d === 1 ? '' : '<span class="frac"><i>' + s.n + '</i><i>' + s.d + '</i></span>' };
  }
  function fStem(f) { return '<span class="frac"><i>' + f.n + '</i><i>' + f.d + '</i></span>'; }
  function fOpts(ans, cands) {
    const seen = {}; seen[fKey(ans)] = 1;
    const out = [];
    cands.forEach(function (c) { const k = fKey(c); if (!seen[k]) { seen[k] = 1; out.push(fOpt(c)); } });
    return out;
  }
  function keyOf(v) { return typeof v === 'string' ? v : String(v.t); }
  function toOpt(v) { return typeof v === 'string' ? { t: v, h: '' } : { t: String(v.t), h: v.h || '' }; }

  function mk(rng, stem, correct, wrongs, explain, opt) {
    opt = opt || {};
    const want = (opt.n || 4) - 1;
    const seen = {}; seen[keyOf(correct)] = 1;
    const picked = [];
    for (let i = 0; i < wrongs.length && picked.length < want; i++) {
      const k = keyOf(wrongs[i]);
      if (!seen[k]) { seen[k] = 1; picked.push(wrongs[i]); }
    }
    let pad = 1;
    while (picked.length < want && pad < 40) {
      const num = Number(correct);
      const cand = isNaN(num) ? keyOf(correct) + '（' + pad + '）' : String(num + pad * (opt.step || 1));
      const k = keyOf(cand);
      if (!seen[k]) { seen[k] = 1; picked.push(cand); }
      pad++;
    }
    const items = [{ v: correct }].concat(picked.map(function (v) { return { v: v }; }));
    const sh = R.shuffle(rng, items);
    let ansIdx = 0;
    for (let i = 0; i < sh.length; i++) if (sh[i].v === correct) ansIdx = i;
    return {
      stem: stem,
      options: sh.map(function (x) { return toOpt(x.v); }),
      answer: ansIdx,
      explain: explain || '',
      tag: opt.tag || '',
      diff: ''
    };
  }

  function numW(rng, ans, opt) {
    opt = opt || {};
    const step = opt.step || 1, prec = opt.prec || 0;
    const deltas = opt.deltas || [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 10, -10, 6, -6];
    const out = R.shuffle(rng, deltas).map(function (d) { return Number((ans + d * step).toFixed(prec)); });
    const s = String(ans);
    if (!opt.noSwap && /^\d{2,}$/.test(s)) out.push(Number(s.split('').reverse().join('')));
    const min = opt.min == null ? 0 : opt.min;
    return out.filter(function (v) { return v >= min && (opt.max == null || v <= opt.max); });
  }
  function clockSvg(h, m, size) {
    const s = size || 120;
    const hA = ((h % 12) + m / 60) * 30 * Math.PI / 180, mA = m * 6 * Math.PI / 180;
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = i * 30 * Math.PI / 180;
      ticks += '<line x1="' + (50 + 40 * Math.sin(a)).toFixed(1) + '" y1="' + (50 - 40 * Math.cos(a)).toFixed(1) +
        '" x2="' + (50 + 44 * Math.sin(a)).toFixed(1) + '" y2="' + (50 - 44 * Math.cos(a)).toFixed(1) + '" stroke="#2B2A33" stroke-width="2.5"/>';
    }
    return '<svg class="clock" viewBox="0 0 100 100" width="' + s + '" height="' + s + '">' +
      '<circle cx="50" cy="50" r="46" fill="#fff" stroke="#2B2A33" stroke-width="4"/>' + ticks +
      '<line x1="50" y1="50" x2="' + (50 + 24 * Math.sin(hA)).toFixed(1) + '" y2="' + (50 - 24 * Math.cos(hA)).toFixed(1) + '" stroke="#2B2A33" stroke-width="5" stroke-linecap="round"/>' +
      '<line x1="50" y1="50" x2="' + (50 + 36 * Math.sin(mA)).toFixed(1) + '" y2="' + (50 - 36 * Math.cos(mA)).toFixed(1) + '" stroke="#FF8A3D" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="50" cy="50" r="3.5" fill="#2B2A33"/></svg>';
  }

  /* ================= 一年级 ================= */
  G.g1_add20 = { name: '20 以内加法', make: function (rng) {
    const a = R.int(rng, 1, 18), b = R.int(rng, 1, 20 - a), ans = a + b;
    return mk(rng, a + ' + ' + b + ' = ?', String(ans), numW(rng, ans, { max: 20 }), a + ' + ' + b + ' = ' + ans + '。', { n: 3 });
  } };
  G.g1_sub20 = { name: '20 以内减法', make: function (rng) {
    const a = R.int(rng, 5, 20), b = R.int(rng, 1, a - 1), ans = a - b;
    return mk(rng, a + ' − ' + b + ' = ?', String(ans), numW(rng, ans, { max: 20 }), a + ' − ' + b + ' = ' + ans + '。', { n: 3 });
  } };
  G.g1_add100 = { name: '100 以内加法', make: function (rng) {
    if (rng() < 0.5) {
      const a = R.int(rng, 11, 89), b = R.int(rng, 1, 9), ans = a + b;
      return mk(rng, a + ' + ' + b + ' = ?', String(ans), numW(rng, ans), a + ' + ' + b + ' = ' + ans + '。', { n: 3 });
    }
    const a = R.int(rng, 11, 89), b = R.int(rng, 1, 8) * 10, ans = a + b;
    return mk(rng, a + ' + ' + b + ' = ?', String(ans), numW(rng, ans, { deltas: [10, -10, 1, -1, 20, -20, 5, -5] }), a + ' + ' + b + ' = ' + ans + '。', { n: 3 });
  } };
  G.g1_sub100 = { name: '100 以内减法', make: function (rng) {
    if (rng() < 0.5) {
      const a = R.int(rng, 21, 99), b = R.int(rng, 1, 9), ans = a - b;
      return mk(rng, a + ' − ' + b + ' = ?', String(ans), numW(rng, ans), a + ' − ' + b + ' = ' + ans + '。', { n: 3 });
    }
    const a = R.int(rng, 31, 99), b = R.int(rng, 1, 8) * 10, ans = a - b;
    return mk(rng, a + ' − ' + b + ' = ?', String(ans), numW(rng, ans, { deltas: [10, -10, 1, -1, 20, -20, 5, -5] }), a + ' − ' + b + ' = ' + ans + '。', { n: 3 });
  } };
  G.g1_compare = { name: '比较大小', make: function (rng) {
    const a = R.int(rng, 1, 20), b = R.int(rng, 1, 20), c = R.int(rng, 1, 40);
    const left = a + b, ans = left > c ? '>' : (left < c ? '<' : '=');
    return mk(rng, a + ' + ' + b + ' ○ ' + c + '，○ 里填什么？', ans, ['>', '<', '='], a + ' + ' + b + ' = ' + left + '，所以填「' + ans + '」。', { n: 3 });
  } };
  G.g1_pattern = { name: '找规律', make: function (rng) {
    const t = R.int(rng, 1, 3);
    let seq, ans, tip;
    if (t === 1) { const a = R.int(rng, 1, 9), d = R.int(rng, 1, 5); seq = [a, a + d, a + 2 * d, a + 3 * d]; ans = a + 4 * d; tip = '每次加 ' + d; }
    else if (t === 2) { const a = R.int(rng, 25, 60), d = R.int(rng, 1, 5); seq = [a, a - d, a - 2 * d, a - 3 * d]; ans = a - 4 * d; tip = '每次减 ' + d; }
    else { const a = R.int(rng, 1, 3); seq = [a, a * 2, a * 4, a * 8]; ans = a * 16; tip = '每次乘 2'; }
    return mk(rng, '找规律填数：' + seq.join('，') + '，（ ？ ）', String(ans), numW(rng, ans, { deltas: [1, -1, 2, -2, 3, 5, -3, 10] }), tip + '，所以填 ' + ans + '。', { n: 3 });
  } };

  /* ================= 二年级 ================= */
  G.g2_add100c = { name: '100 以内进位加法', make: function (rng) {
    let a, b, t = 0;
    do { a = R.int(rng, 15, 75); b = R.int(rng, 15, Math.max(15, 99 - a)); t++; } while ((a % 10) + (b % 10) < 10 && t < 30);
    const ans = a + b;
    return mk(rng, a + ' + ' + b + ' = ?', String(ans), numW(rng, ans, { max: 100 }).concat([(a + b) - 10]), '个位满十向十位进一，' + a + ' + ' + b + ' = ' + ans + '。');
  } };
  G.g2_sub100c = { name: '100 以内退位减法', make: function (rng) {
    let a, b, t = 0;
    do { a = R.int(rng, 31, 99); b = R.int(rng, 12, Math.max(12, a - 5)); t++; } while (a % 10 >= b % 10 && t < 30);
    const ans = a - b;
    return mk(rng, a + ' − ' + b + ' = ?', String(ans), numW(rng, ans), '个位不够减向十位借一，' + a + ' − ' + b + ' = ' + ans + '。');
  } };
  G.g2_mul = { name: '表内乘法', make: function (rng) {
    const a = R.int(rng, 2, 9), b = R.int(rng, 2, 9), ans = a * b;
    return mk(rng, a + ' × ' + b + ' = ?', String(ans), numW(rng, ans, { deltas: [a, -a, b, -b, 1, -1, 2, -2] }), a + ' × ' + b + ' = ' + ans + '。');
  } };
  G.g2_div = { name: '表内除法', make: function (rng) {
    const b = R.int(rng, 2, 9), q = R.int(rng, 2, 9), a = b * q;
    return mk(rng, a + ' ÷ ' + b + ' = ?', String(q), numW(rng, q, { deltas: [1, -1, 2, -2, 3, -3] }), '想：' + b + ' × ' + q + ' = ' + a + '，所以商是 ' + q + '。');
  } };
  G.g2_rem = { name: '有余数的除法', make: function (rng) {
    const b = R.int(rng, 3, 9), q = R.int(rng, 2, 9), r = R.int(rng, 1, b - 1), a = b * q + r;
    const wrongs = [];
    for (let i = 0; i <= b; i++) if (i !== r) wrongs.push(String(i));
    return mk(rng, a + ' ÷ ' + b + ' = ' + q + ' ……（ ？ ），余数是多少？', String(r), wrongs, b + ' × ' + q + ' = ' + (b * q) + '，' + a + ' − ' + (b * q) + ' = ' + r + '，余数是 ' + r + '。');
  } };
  G.g2_mix = { name: '乘加乘减混合', make: function (rng) {
    const a = R.int(rng, 2, 9), b = R.int(rng, 2, 9), p = a * b;
    if (rng() < 0.5) {
      const c = R.int(rng, 3, 20), ans = p + c;
      return mk(rng, a + ' × ' + b + ' + ' + c + ' = ?', String(ans), numW(rng, ans, { deltas: [1, -1, c, -c, 2, -2] }), '先算乘法：' + a + ' × ' + b + ' = ' + p + '，再加 ' + c + ' 得 ' + ans + '。');
    }
    const c = R.int(rng, 2, p - 1), ans = p - c;
    return mk(rng, a + ' × ' + b + ' − ' + c + ' = ?', String(ans), numW(rng, ans, { deltas: [1, -1, c, -c, 2, -2] }), '先算乘法：' + a + ' × ' + b + ' = ' + p + '，再减 ' + c + ' 得 ' + ans + '。');
  } };

  /* ================= 三年级 ================= */
  G.g3_add = { name: '万以内加法', make: function (rng) {
    const a = R.int(rng, 150, 4800), b = R.int(rng, 120, 4900), ans = a + b;
    return mk(rng, a + ' + ' + b + ' = ?', String(ans), numW(rng, ans, { deltas: [10, -10, 100, -100, 1, -1, 1000, -1000] }), '注意进位：' + a + ' + ' + b + ' = ' + ans + '。');
  } };
  G.g3_sub = { name: '万以内减法', make: function (rng) {
    const a = R.int(rng, 600, 9000), b = R.int(rng, 120, a - 100), ans = a - b;
    return mk(rng, a + ' − ' + b + ' = ?', String(ans), numW(rng, ans, { deltas: [10, -10, 100, -100, 1, -1, 1000] }), '注意退位：' + a + ' − ' + b + ' = ' + ans + '。');
  } };
  G.g3_mul1 = { name: '多位数乘一位数', make: function (rng) {
    const a = R.int(rng, 105, 980), b = R.int(rng, 2, 9), ans = a * b;
    return mk(rng, a + ' × ' + b + ' = ?', String(ans), numW(rng, ans, { deltas: [10, -10, a, -a, 1, -1, 100, -100] }), a + ' × ' + b + ' = ' + ans + '。');
  } };
  G.g3_mul2 = { name: '两位数乘两位数', make: function (rng) {
    const a = R.int(rng, 12, 89), b = R.int(rng, 12, 89), ans = a * b;
    return mk(rng, a + ' × ' + b + ' = ?', String(ans), numW(rng, ans, { deltas: [a, -a, b, -b, 10, -10, 100, -100] }), a + ' × ' + b + ' = ' + ans + '。');
  } };
  G.g3_div1 = { name: '除数是一位数的除法', make: function (rng) {
    const b = R.int(rng, 2, 9), q = R.int(rng, 12, 110), a = b * q;
    return mk(rng, a + ' ÷ ' + b + ' = ?', String(q), numW(rng, q, { deltas: [1, -1, 2, -2, 10, -10, 3, -3] }), a + ' ÷ ' + b + ' = ' + q + '。');
  } };
  G.g3_units = { name: '单位换算', make: function (rng) {
    const t = R.int(rng, 1, 5), n = R.int(rng, 1, 9);
    const map = [
      [n + ' 千米 = （ ）米', n * 1000, [100, -100, 10, -10, 1, -1], '1 千米 = 1000 米'],
      [n + ' 米 = （ ）分米', n * 10, [1, -1, 10, -10, 2, -2], '1 米 = 10 分米'],
      [n + ' 分米 = （ ）厘米', n * 10, [1, -1, 10, -10, 2, -2], '1 分米 = 10 厘米'],
      [n + ' 厘米 = （ ）毫米', n * 10, [1, -1, 10, -10, 2, -2], '1 厘米 = 10 毫米'],
      [n + ' 吨 = （ ）千克', n * 1000, [100, -100, 10, -10, 1, -1], '1 吨 = 1000 千克']
    ][t - 1];
    return mk(rng, map[0], String(map[1]), numW(rng, map[1], { deltas: map[2] }), map[3] + '，所以是 ' + map[1] + '。');
  } };

  /* ================= 四年级 ================= */
  G.g4_mul = { name: '三位数乘两位数', make: function (rng) {
    const a = R.int(rng, 105, 980), b = R.int(rng, 12, 89), ans = a * b;
    return mk(rng, a + ' × ' + b + ' = ?', String(ans), numW(rng, ans, { deltas: [a, -a, b, -b, 10, -10, 100, -100, 1, -1] }), a + ' × ' + b + ' = ' + ans + '。');
  } };
  G.g4_div = { name: '除数是两位数的除法', make: function (rng) {
    const b = R.int(rng, 12, 45), q = R.int(rng, 3, 60), a = b * q;
    return mk(rng, a + ' ÷ ' + b + ' = ?', String(q), numW(rng, q, { deltas: [1, -1, 2, -2, 10, -10, 3, -3] }), a + ' ÷ ' + b + ' = ' + q + '。');
  } };
  G.g4_order = { name: '四则混合运算', make: function (rng) {
    const t = R.int(rng, 1, 4);
    if (t === 1) {
      const a = R.int(rng, 10, 60), b = R.int(rng, 2, 9), c = R.int(rng, 2, 9), ans = a + b * c;
      return mk(rng, a + ' + ' + b + ' × ' + c + ' = ?', String(ans), numW(rng, ans, { deltas: [1, -1, 10, -10, b, -b] }).concat([(a + b) * c]), '先算乘法：' + b + ' × ' + c + ' = ' + (b * c) + '，再加 ' + a + ' 得 ' + ans + '。');
    }
    if (t === 2) {
      const a = R.int(rng, 10, 60), b = R.int(rng, 2, 9), c = R.int(rng, 2, 9), ans = (a + b) * c;
      return mk(rng, '（' + a + ' + ' + b + '）× ' + c + ' = ?', String(ans), numW(rng, ans, { deltas: [1, -1, 10, -10, b, -b] }).concat([a + b * c]), '先算括号：' + a + ' + ' + b + ' = ' + (a + b) + '，再乘 ' + c + ' 得 ' + ans + '。');
    }
    if (t === 3) {
      const b = R.int(rng, 2, 9), c = R.int(rng, 2, 9), q = R.int(rng, 2, 12), a = b * q, ans = q + c;
      return mk(rng, a + ' ÷ ' + b + ' + ' + c + ' = ?', String(ans), numW(rng, ans, { deltas: [1, -1, 2, -2, c, -c, 10, -10] }), '先算除法：' + a + ' ÷ ' + b + ' = ' + q + '，再加 ' + c + ' 得 ' + ans + '。');
    }
    const b = R.int(rng, 2, 9), q = R.int(rng, 3, 15), a = b * q, c = R.int(rng, 1, q - 1), ans = q - c;
    return mk(rng, a + ' ÷ ' + b + ' − ' + c + ' = ?', String(ans), numW(rng, ans, { deltas: [1, -1, 2, -2, 10, -10] }), '先算除法：' + a + ' ÷ ' + b + ' = ' + q + '，再减 ' + c + ' 得 ' + ans + '。');
  } };
  G.g4_law = { name: '运算定律与简便计算', make: function (rng) {
    const t = R.int(rng, 1, 4);
    if (t === 1) {
      const a = R.int(rng, 2, 9), b = R.int(rng, 11, 49), c = 100 - b, ans = a * 100;
      return mk(rng, a + ' × ' + b + ' + ' + a + ' × ' + c + ' = ?', String(ans), numW(rng, ans, { deltas: [a, -a, 10, -10, 100, -100, 1, -1] }), '乘法分配律：' + a + ' ×（' + b + ' + ' + c + '）= ' + a + ' × 100 = ' + ans + '。');
    }
    if (t === 2) {
      const a = R.int(rng, 2, 9), ans = a * 100;
      return mk(rng, a + ' × 25 × 4 = ?', String(ans), numW(rng, ans, { deltas: [a, -a, 10, -10, 100, -100] }), '25 × 4 = 100，' + a + ' × 100 = ' + ans + '。');
    }
    if (t === 3) {
      const a = R.int(rng, 2, 9), ans = a * 1000;
      return mk(rng, a + ' × 125 × 8 = ?', String(ans), numW(rng, ans, { deltas: [a, -a, 100, -100, 10, -10] }), '125 × 8 = 1000，' + a + ' × 1000 = ' + ans + '。');
    }
    const a = R.int(rng, 2, 9) * 10, ans = a * 100;
    return mk(rng, a + ' × 99 + ' + a + ' = ?', String(ans), numW(rng, ans, { deltas: [a, -a, 10, -10, 100, -100, 1, -1] }), a + ' ×（99 + 1）= ' + a + ' × 100 = ' + ans + '。');
  } };
  G.g4_decadd = { name: '小数加减法', make: function (rng) {
    const a = R.int(rng, 100, 9999) / 100, b = R.int(rng, 100, 9999) / 100;
    if (rng() < 0.5) {
      const ans = Number((a + b).toFixed(2));
      return mk(rng, XY.fmt(a, 2) + ' + ' + XY.fmt(b, 2) + ' = ?', XY.fmt(ans, 2), numW(rng, ans, { step: 0.01, prec: 2, deltas: [1, -1, 10, -10, 100, -100, 2, -2] }).map(function (v) { return XY.fmt(v, 2); }), '小数点对齐，注意进位，结果是 ' + XY.fmt(ans, 2) + '。');
    }
    const big = Math.max(a, b), small = Math.min(a, b), ans = Number((big - small).toFixed(2));
    return mk(rng, XY.fmt(big, 2) + ' − ' + XY.fmt(small, 2) + ' = ?', XY.fmt(ans, 2), numW(rng, ans, { step: 0.01, prec: 2, deltas: [1, -1, 10, -10, 100, -100, 2, -2] }).map(function (v) { return XY.fmt(v, 2); }), '小数点对齐，注意退位，结果是 ' + XY.fmt(ans, 2) + '。');
  } };
  G.g4_avg = { name: '平均数', make: function (rng) {
    const n = R.int(rng, 3, 5), base = R.int(rng, 60, 95), arr = [];
    for (let i = 0; i < n; i++) arr.push(base + R.int(rng, -5, 5));
    let sum = arr.reduce(function (x, y) { return x + y; }, 0);
    if (sum % n !== 0) { arr[0] += n - (sum % n); sum = arr.reduce(function (x, y) { return x + y; }, 0); }
    const ans = sum / n;
    return mk(rng, '小明这几次测验的成绩是：' + arr.join('、') + ' 分，平均分是多少？', String(ans), numW(rng, ans, { deltas: [1, -1, 2, -2, 5, -5] }), '总分 ' + sum + ' ÷ ' + n + ' = ' + ans + '（分）。');
  } };

  /* ================= 五年级 ================= */
  G.g5_decmul = { name: '小数乘法', make: function (rng) {
    const a = R.int(rng, 11, 99) / 10;
    if (rng() < 0.5) {
      const b = R.int(rng, 2, 9), ans = Number((a * b).toFixed(1));
      return mk(rng, XY.fmt(a, 1) + ' × ' + b + ' = ?', XY.fmt(ans, 1), numW(rng, ans, { step: 0.1, prec: 1, deltas: [1, -1, 10, -10, 2, -2] }).map(function (v) { return XY.fmt(v, 1); }), '先按整数乘，再点小数点：' + XY.fmt(ans, 1) + '。');
    }
    const c = R.int(rng, 11, 99) / 10, ans = Number((a * c).toFixed(2));
    return mk(rng, XY.fmt(a, 1) + ' × ' + XY.fmt(c, 1) + ' = ?', XY.fmt(ans, 2), numW(rng, ans, { step: 0.1, prec: 2, deltas: [1, -1, 10, -10, 0.1, -0.1] }).map(function (v) { return XY.fmt(v, 2); }), '积的小数位数等于两个因数小数位数之和：' + XY.fmt(ans, 2) + '。');
  } };
  G.g5_decdiv = { name: '小数除法', make: function (rng) {
    if (rng() < 0.5) {
      const b = R.int(rng, 2, 9), q = R.int(rng, 11, 99) / 10, a = Number((b * q).toFixed(1));
      return mk(rng, XY.fmt(a, 1) + ' ÷ ' + b + ' = ?', XY.fmt(q, 1), numW(rng, q, { step: 0.1, prec: 1, deltas: [1, -1, 10, -10, 2, -2] }).map(function (v) { return XY.fmt(v, 1); }), XY.fmt(a, 1) + ' ÷ ' + b + ' = ' + XY.fmt(q, 1) + '。');
    }
    const b = R.int(rng, 11, 45) / 10, q = R.int(rng, 2, 25), a = Number((b * q).toFixed(1));
    return mk(rng, XY.fmt(a, 1) + ' ÷ ' + XY.fmt(b, 1) + ' = ?', String(q), numW(rng, q, { deltas: [1, -1, 2, -2, 10, -10] }), '把除数和被除数同时扩大到整数再除，商是 ' + q + '。');
  } };
  G.g5_eq = { name: '解方程', make: function (rng) {
    const t = R.int(rng, 1, 3);
    if (t === 1) {
      const a = R.int(rng, 2, 9), x = R.int(rng, 2, 20), b = R.int(rng, 1, 20), c = a * x + b;
      return mk(rng, '解方程：' + a + 'x + ' + b + ' = ' + c + '，x = ?', String(x), numW(rng, x, { deltas: [1, -1, 2, -2, a, -a, 10, -10] }), '先算 ' + c + ' − ' + b + ' = ' + (c - b) + '，再除以 ' + a + '，x = ' + x + '。');
    }
    if (t === 2) {
      const a = R.int(rng, 2, 9), b = R.int(rng, 1, 10), x = b + R.int(rng, 1, 12), c = a * (x - b);
      return mk(rng, '解方程：' + a + '（x − ' + b + '）= ' + c + '，x = ?', String(x), numW(rng, x, { deltas: [1, -1, 2, -2, 10, -10, b, -b] }), '先算 ' + c + ' ÷ ' + a + ' = ' + (c / a) + '，再算 x = ' + (c / a) + ' + ' + b + ' = ' + x + '。');
    }
    const a = R.int(rng, 2, 9), x = R.int(rng, 2, 15), b = R.int(rng, 1, 20), c = a * x - b;
    return mk(rng, '解方程：' + a + 'x − ' + b + ' = ' + c + '，x = ?', String(x), numW(rng, x, { deltas: [1, -1, 2, -2, a, -a, 10, -10] }), '先算 ' + c + ' + ' + b + ' = ' + (c + b) + '，再除以 ' + a + '，x = ' + x + '。');
  } };
  G.g5_gcdlcm = { name: '最大公因数与最小公倍数', make: function (rng) {
    const pairs = [[12, 18], [15, 20], [8, 12], [6, 9], [10, 15], [12, 16], [18, 24], [9, 12], [14, 21], [20, 30], [6, 8], [12, 15]];
    const p = R.pick(rng, pairs);
    if (rng() < 0.5) {
      const ans = gcd(p[0], p[1]);
      return mk(rng, p[0] + ' 和 ' + p[1] + ' 的最大公因数是多少？', String(ans), numW(rng, ans, { deltas: [1, -1, 2, -2, 3, -3, 4, -4] }), p[0] + ' 和 ' + p[1] + ' 的最大公因数是 ' + ans + '。');
    }
    const ans = p[0] * p[1] / gcd(p[0], p[1]);
    return mk(rng, p[0] + ' 和 ' + p[1] + ' 的最小公倍数是多少？', String(ans), numW(rng, ans, { deltas: [1, -1, 2, -2, 5, -5, 10, -10, p[0], p[1]] }), p[0] + ' 和 ' + p[1] + ' 的最小公倍数是 ' + ans + '。');
  } };
  G.g5_fracadd = { name: '异分母分数加减', make: function (rng) {
    const b = R.int(rng, 2, 6), d = R.int(rng, 2, 6);
    const a = R.int(rng, 1, b - 1), c = R.int(rng, 1, d - 1);
    if (rng() < 0.5) {
      const ans = fr(a * d + c * b, b * d);
      return mk(rng, fStem({ n: a, d: b }) + ' + ' + fStem({ n: c, d: d }) + ' = ?（化成最简分数）', fOpt(ans),
        fOpts(ans, [{ n: a + c, d: b + d }, { n: a + c, d: Math.max(b, d) }, { n: a * d + c * b + 1, d: b * d }, { n: Math.abs(a - c) || 1, d: Math.abs(b - d) || 1 }, { n: a * d - c * b, d: b * d }]),
        '先通分，再把分子相加，最后化简。');
    }
    const big = a * d >= c * b ? { n: a, d: b } : { n: c, d: d };
    const small = a * d >= c * b ? { n: c, d: d } : { n: a, d: b };
    const num = big.n * small.d - small.n * big.d;
    if (num <= 0) return G.g5_fracadd.make(rng);
    const ans = fr(num, big.d * small.d);
    return mk(rng, fStem(big) + ' − ' + fStem(small) + ' = ?（化成最简分数）', fOpt(ans),
      fOpts(ans, [{ n: num, d: big.d * small.d + 1 }, { n: big.n - small.n, d: Math.abs(big.d - small.d) || 1 }, { n: num + 2, d: big.d * small.d }, { n: 1, d: big.d * small.d }]),
      '先通分，再把分子相减，最后化简。');
  } };
  G.g5_area = { name: '多边形的面积', make: function (rng) {
    const t = R.int(rng, 1, 3);
    if (t === 1) {
      const a = R.int(rng, 4, 20), h = R.int(rng, 3, 15), ans = a * h;
      return mk(rng, '平行四边形的底是 ' + a + ' 厘米，高是 ' + h + ' 厘米，面积是多少平方厘米？', String(ans), numW(rng, ans, { deltas: [a, -a, h, -h, 10, -10, 2, -2] }), '平行四边形面积 = 底 × 高 = ' + a + ' × ' + h + ' = ' + ans + '（平方厘米）。');
    }
    if (t === 2) {
      const a = R.int(rng, 4, 20) * 2, h = R.int(rng, 3, 15), ans = a * h / 2;
      return mk(rng, '三角形的底是 ' + a + ' 厘米，高是 ' + h + ' 厘米，面积是多少平方厘米？', String(ans), numW(rng, ans, { deltas: [1, -1, a, -a, h, -h, 10, -10, 2, -2] }), '三角形面积 = 底 × 高 ÷ 2 = ' + a + ' × ' + h + ' ÷ 2 = ' + ans + '（平方厘米）。');
    }
    const a = R.int(rng, 3, 12), b = a + R.int(rng, 1, 10), h = R.int(rng, 2, 12) * 2, ans = (a + b) * h / 2;
    return mk(rng, '梯形上底 ' + a + ' 厘米、下底 ' + b + ' 厘米、高 ' + h + ' 厘米，面积是多少平方厘米？', String(ans), numW(rng, ans, { deltas: [1, -1, 2, -2, h, -h, 10, -10] }), '梯形面积 =（上底 + 下底）× 高 ÷ 2 = ' + ans + '（平方厘米）。');
  } };

  /* ================= 六年级 ================= */
  G.g6_fracmul = { name: '分数乘法', make: function (rng) {
    const a = R.int(rng, 1, 5), b = R.int(rng, a + 1, 9), c = R.int(rng, 2, 9), d = R.int(rng, c + 1, 10);
    if (rng() < 0.5) {
      const ans = fr(a * c, b * d);
      return mk(rng, fStem({ n: a, d: b }) + ' × ' + fStem({ n: c, d: d }) + ' = ?（化成最简分数）', fOpt(ans),
        fOpts(ans, [{ n: a + c, d: b + d }, { n: a * c, d: b + d }, { n: a + c, d: b * d }, { n: a * c + 1, d: b * d }, { n: a, d: b * d }]),
        '分子相乘、分母相乘，再化简。');
    }
    const k = R.int(rng, 2, 8), ans = fr(a * k, b);
    return mk(rng, fStem({ n: a, d: b }) + ' × ' + k + ' = ?（化成最简分数）', fOpt(ans),
      fOpts(ans, [{ n: a * k, d: b * k }, { n: a + k, d: b }, { n: a, d: b * k }, { n: a * k + 1, d: b }]),
      '分子与整数相乘，分母不变，再化简。');
  } };
  G.g6_fracdiv = { name: '分数除法', make: function (rng) {
    const a = R.int(rng, 1, 6), b = R.int(rng, a + 1, 9), c = R.int(rng, 1, 5), d = R.int(rng, c + 1, 9);
    if (rng() < 0.5) {
      const ans = fr(a * d, b * c);
      return mk(rng, fStem({ n: a, d: b }) + ' ÷ ' + fStem({ n: c, d: d }) + ' = ?（化成最简分数）', fOpt(ans),
        fOpts(ans, [{ n: a * c, d: b * d }, { n: a * d, d: b * c + 1 }, { n: b * c, d: a * d }, { n: a - c || 1, d: Math.abs(b - d) || 1 }]),
        '除以一个分数，等于乘它的倒数。');
    }
    const k = R.int(rng, 2, 8), ans = fr(a, b * k);
    return mk(rng, fStem({ n: a, d: b }) + ' ÷ ' + k + ' = ?（化成最简分数）', fOpt(ans),
      fOpts(ans, [{ n: a * k, d: b }, { n: a, d: b + k }, { n: a + 1, d: b * k }, { n: a, d: b * k * 2 }]),
      '除以整数，等于乘它的倒数。');
  } };
  G.g6_ratio = { name: '化简比', make: function (rng) {
    const k = R.int(rng, 2, 6), p = R.int(rng, 2, 9), q = R.int(rng, p + 1, 12);
    const ans = fr(p * k, q * k);
    const s = function (x) { return x.n + ' : ' + x.d; };
    const seen = {}; seen[fKey(ans)] = 1;
    const wrongs = [];
    [{ n: p * k, d: q * k }, { n: p, d: q + k }, { n: p + k, d: q }, { n: p * k - 1, d: q * k }, { n: p, d: q * k }].forEach(function (c) {
      const kk = fKey(c);
      if (!seen[kk]) { seen[kk] = 1; wrongs.push(s(c)); }
    });
    return mk(rng, '化简比：' + (p * k) + ' : ' + (q * k) + ' = ?', s(ans), wrongs, '前项和后项同时除以最大公因数 ' + gcd(p * k, q * k) + '，得 ' + s(ans) + '。');
  } };
  G.g6_ratioval = { name: '求比值', make: function (rng) {
    const p = R.int(rng, 2, 12), q = R.int(rng, 2, 12);
    const ans = fr(p, q);
    return mk(rng, '求比值：' + p + ' : ' + q + ' = ?（化成最简分数或整数）', fOpt(ans),
      fOpts(ans, [{ n: p, d: q * 2 }, { n: p + 1, d: q }, { n: q, d: p }, { n: p * 2, d: q }]),
      '比值 = 前项 ÷ 后项 = ' + p + ' ÷ ' + q + '。');
  } };
  G.g6_prop = { name: '解比例', make: function (rng) {
    const a = R.int(rng, 2, 9), b = R.int(rng, 2, 9), k = R.int(rng, 2, 9), c = a * k, x = b * k;
    return mk(rng, '解比例：' + a + ' : ' + b + ' = ' + c + ' : x，x = ?', String(x), numW(rng, x, { deltas: [1, -1, 2, -2, b, -b, 10, -10, a, -a] }), '比例的基本性质：' + a + 'x = ' + b + ' × ' + c + '，所以 x = ' + x + '。');
  } };
  G.g6_pct = { name: '百分数', make: function (rng) {
    const t = R.int(rng, 1, 3);
    if (t === 1) {
      const p = R.pick(rng, [10, 20, 25, 40, 50, 60, 75, 80, 90, 5, 15, 30, 70, 85, 95]);
      const ans = Number((p / 100).toFixed(2));
      return mk(rng, p + '% 写成小数是多少？', XY.fmt(ans, 2), numW(rng, ans, { step: 0.01, prec: 2, deltas: [1, -1, 10, -10, 100, -100, 5, -5] }).map(function (v) { return XY.fmt(v, 2); }), '去掉百分号，小数点向左移两位：' + XY.fmt(ans, 2) + '。');
    }
    if (t === 2) {
      const base = R.int(rng, 2, 20) * 20, p = R.pick(rng, [10, 20, 25, 40, 50, 60, 75, 80]), ans = base * p / 100;
      return mk(rng, base + ' 的 ' + p + '% 是多少？', String(ans), numW(rng, ans, { deltas: [1, -1, 2, -2, 5, -5, 10, -10] }), base + ' × ' + p + '% = ' + ans + '。');
    }
    const price = R.int(rng, 2, 20) * 50, d = R.pick(rng, [5, 6, 7, 8, 9]), ans = price * d / 10;
    const cn = { 5: '五', 6: '六', 7: '七', 8: '八', 9: '九' }[d];
    return mk(rng, '一件外套原价 ' + price + ' 元，现在打' + cn + '折出售，现价多少元？', String(ans), numW(rng, ans, { deltas: [10, -10, 5, -5, 1, -1, price / 10, -price / 10] }), '打' + cn + '折就是按原价的 ' + (d * 10) + '% 出售，' + price + ' × ' + (d * 10) + '% = ' + ans + '（元）。');
  } };
  G.g6_circ = { name: '圆的周长与面积', make: function (rng) {
    const r = R.int(rng, 1, 10);
    if (rng() < 0.5) {
      const ans = Number((2 * 3.14 * r).toFixed(2));
      return mk(rng, '圆的半径是 ' + r + ' 厘米，周长是多少厘米？（π 取 3.14）', XY.fmt(ans, 2), numW(rng, ans, { step: 0.01, prec: 2, deltas: [1, -1, 314, -314, 628, -628, 10, -10] }).map(function (v) { return XY.fmt(v, 2); }), 'C = 2πr = 2 × 3.14 × ' + r + ' = ' + XY.fmt(ans, 2) + '（厘米）。');
    }
    const ans = Number((3.14 * r * r).toFixed(2));
    return mk(rng, '圆的半径是 ' + r + ' 厘米，面积是多少平方厘米？（π 取 3.14）', XY.fmt(ans, 2), numW(rng, ans, { step: 0.01, prec: 2, deltas: [1, -1, 314, -314, 628, -628, 10, -10] }).map(function (v) { return XY.fmt(v, 2); }), 'S = πr² = 3.14 × ' + r + ' × ' + r + ' = ' + XY.fmt(ans, 2) + '（平方厘米）。');
  } };

  /* ---------- 年级 → 计算特训章节 ---------- */
  XY.genChapters = {
    1: { name: '计算特训', gens: ['g1_add20', 'g1_sub20', 'g1_add100', 'g1_sub100', 'g1_compare', 'g1_pattern'] },
    2: { name: '计算特训', gens: ['g2_add100c', 'g2_sub100c', 'g2_mul', 'g2_div', 'g2_rem', 'g2_mix'] },
    3: { name: '计算特训', gens: ['g3_add', 'g3_sub', 'g3_mul1', 'g3_mul2', 'g3_div1', 'g3_units'] },
    4: { name: '计算特训', gens: ['g4_mul', 'g4_div', 'g4_order', 'g4_law', 'g4_decadd', 'g4_avg'] },
    5: { name: '计算特训', gens: ['g5_decmul', 'g5_decdiv', 'g5_eq', 'g5_gcdlcm', 'g5_fracadd', 'g5_area'] },
    6: { name: '计算特训', gens: ['g6_fracmul', 'g6_fracdiv', 'g6_ratio', 'g6_ratioval', 'g6_prop', 'g6_pct', 'g6_circ'] }
  };
  XY.clockSvg = clockSvg;
})();
