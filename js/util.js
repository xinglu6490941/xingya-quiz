/* 星芽闯关 · 基础工具（无第三方依赖） */
(function () {
  'use strict';
  const XY = (window.XY = window.XY || {});

  /* ---------- 可复现随机数 ---------- */
  XY.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  XY.rand = {
    int: function (r, a, b) { return a + Math.floor(r() * (b - a + 1)); },
    pick: function (r, arr) { return arr[Math.floor(r() * arr.length)]; },
    shuffle: function (r, arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        const t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }
  };

  /* ---------- 文本 / 日期 ---------- */
  XY.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  XY.sanitize = function (html) {
    return String(html == null ? '' : html)
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');
  };
  XY.pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  XY.today = function () {
    const d = new Date();
    return d.getFullYear() + '-' + XY.pad2(d.getMonth() + 1) + '-' + XY.pad2(d.getDate());
  };
  XY.dayDiff = function (a, b) {
    const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    const da = Date.UTC(pa[0], pa[1] - 1, pa[2]), db = Date.UTC(pb[0], pb[1] - 1, pb[2]);
    return Math.round((da - db) / 86400000);
  };
  XY.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  XY.fmt = function (x, p) { return Number(x).toFixed(p); };
  XY.hashStr = function (s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h;
  };

  /* ---------- DOM ---------- */
  XY.$ = function (sel, root) { return (root || document).querySelector(sel); };
  XY.loadScript = function (src) {
    XY._loaded = XY._loaded || {};
    if (XY._loaded[src]) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = function () { XY._loaded[src] = true; resolve(); };
      s.onerror = function () { reject(new Error('加载失败：' + src)); };
      document.head.appendChild(s);
    });
  };

  /* ---------- 提示 / 特效 ---------- */
  XY.toast = function (msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show';
    clearTimeout(XY._tt);
    XY._tt = setTimeout(function () { el.className = 'toast'; }, 1800);
  };
  XY.fx = {
    confetti: function () {
      const layer = document.getElementById('fx');
      if (!layer) return;
      const colors = ['#C08A4E', '#4D9DE0', '#2FBF71', '#C9A227', '#9B6BFF', '#5B8DEF'];
      let html = '';
      for (let i = 0; i < 36; i++) {
        html += '<i style="left:' + Math.round(Math.random() * 100) + '%;background:' + colors[i % colors.length] +
          ';animation-delay:' + (Math.random() * 0.5).toFixed(2) + 's;animation-duration:' + (1.4 + Math.random() * 1.1).toFixed(2) +
          's;transform:rotate(' + Math.round(Math.random() * 360) + 'deg)"></i>';
      }
      layer.innerHTML = html;
      setTimeout(function () { layer.innerHTML = ''; }, 3200);
    }
  };

  /* ---------- 题库标准化 ----------
     行格式：[章节id, 题干, [选项...], 正确答案(文本或下标), 解析, 知识点, 难度, raw]
     选项可以是字符串，或 {t:'文本', h:'附加HTML(如图形)'}。
     raw=true 表示内容可信（保留 HTML，仅做安全清洗）；否则全部转义。 */
  const BLANK = '<span class="blank">？</span>';
  XY.normRows = function (sub, g, rows) {
    const out = [];
    rows.forEach(function (r, i) {
      let ch, stem, opts, ans, exp, tag, diff, raw;
      if (Array.isArray(r)) {
        ch = r[0]; stem = r[1]; opts = r[2]; ans = r[3]; exp = r[4] || ''; tag = r[5] || ''; diff = r[6] || ''; raw = !!r[7];
      } else if (r && typeof r === 'object') {
        ch = r.ch; stem = r.q || r.stem; opts = r.o || r.options;
        ans = r.ans != null ? r.ans : r.answer;
        exp = r.e || r.explain || ''; tag = r.tag || ''; diff = r.diff || ''; raw = !!r.raw;
      } else return;
      if (!ch || !stem || !Array.isArray(opts) || opts.length < 2) return;
      const texts = opts.map(function (o) { return o && typeof o === 'object' ? String(o.t == null ? '' : o.t) : String(o); });
      const idx = typeof ans === 'number' ? ans : texts.indexOf(String(ans));
      if (idx < 0 || idx >= opts.length) return;
      out.push({
        id: sub + g + '-' + (i + 1) + '-' + (Math.abs(XY.hashStr(String(stem))) % 100000),
        ch: String(ch),
        stem: raw ? XY.sanitize(stem) : XY.esc(stem).replace(/____/g, BLANK),
        options: opts.map(function (o, k) {
          if (o && typeof o === 'object') return { t: XY.esc(texts[k]), h: XY.sanitize(o.h || '') };
          return { t: XY.esc(texts[k]), h: '' };
        }),
        answer: idx,
        explain: raw ? XY.sanitize(exp) : XY.esc(exp),
        tag: XY.esc(tag),
        diff: diff
      });
    });
    return out;
  };
  XY.addBank = function (sub, g, rows) {
    const b = (XY.bank = XY.bank || {});
    const arr = (b[sub] = b[sub] || {});
    arr[g] = (arr[g] || []).concat(XY.normRows(sub, g, rows));
  };
})();
