/* 星芽闯关 · 战斗（答题闯关） */
(function () {
  'use strict';
  const XY = window.XY;
  const S = (XY.screens = XY.screens || {});
  const A = (XY.acts = XY.acts || {});
  let B = null, tick = null, auto = null;

  function perQ(g) { return g <= 2 ? 30 : (g <= 4 ? 25 : 20); }
  function stopTimer() {
    if (tick) { clearInterval(tick); tick = null; }
    if (auto) { clearTimeout(auto); auto = null; }
  }

  function start(info) {
    stopTimer();
    const g = info.g || 1;
    B = {
      info: info, qs: info.questions, idx: 0, correct: 0,
      hearts: g <= 2 ? 4 : 3, maxHearts: g <= 2 ? 4 : 3,
      combo: 0, best: 0, wrongs: [], reviews: [],
      startAt: Date.now(), locked: false, picked: -1, killed: [],
      perQ: perQ(g), left: perQ(g), mood: '', skillReady: false,
      seed: Math.floor(Math.random() * 1000), banner: ''
    };
    beginQ();
  }

  function beginQ() {
    stopTimer();
    B.locked = false; B.picked = -1; B.killed = []; B.mood = ''; B.banner = '';
    B.left = B.perQ;
    if (B.skillReady) {
      B.skillReady = false;
      const q = B.qs[B.idx];
      const n = XY.store.petInfo().level >= 6 ? 2 : 1;
      const cands = [];
      for (let i = 0; i < q.options.length; i++) if (i !== q.answer) cands.push(i);
      B.killed = XY.rand.shuffle(Math.random, cands).slice(0, n);
      B.banner = '🐾 伙伴助战：帮你排除了 ' + B.killed.length + ' 个错误选项';
      XY.sound.play('skill');
    }
    paint();
    if (XY.store.state.settings.timer) {
      tick = setInterval(function () {
        B.left -= 0.2;
        const el = document.getElementById('timerbar');
        if (el) el.style.width = Math.max(0, B.left / B.perQ * 100) + '%';
        if (B.left <= 0) { stopTimer(); answer(-1); }
      }, 200);
    }
  }

  function answer(i) {
    if (!B || B.locked) return;
    const q = B.qs[B.idx];
    if (i >= 0 && B.killed.indexOf(i) >= 0) return;
    stopTimer();
    B.locked = true;
    B.picked = i;
    const ok = i === q.answer;
    if (ok) {
      B.correct++;
      B.combo++;
      B.best = Math.max(B.best, B.combo);
      B.mood = 'hit';
      if (q.wrongKey) B.reviews.push({ k: q.wrongKey, ok: true });
      if (B.combo % 5 === 0) {
        B.skillReady = true;
        XY.sound.play('combo');
      } else XY.sound.play('ok');
    } else {
      B.combo = 0;
      B.hearts--;
      if (!q.wrongKey) B.wrongs.push(q);
      else B.reviews.push({ k: q.wrongKey, ok: false });
      XY.sound.play('bad');
    }
    paint();
    if (ok) auto = setTimeout(next, 900);
  }

  function next() {
    stopTimer();
    if (!B) return;
    if (B.hearts <= 0) return finish(false);
    if (B.idx + 1 >= B.qs.length) return finish(true);
    B.idx++;
    beginQ();
  }

  function finish(cleared) {
    stopTimer();
    XY.sound.stop();
    const res = {
      total: B.qs.length, correct: B.correct, bestCombo: B.best, cleared: cleared,
      timeSec: Math.round((Date.now() - B.startAt) / 1000), wrongs: B.wrongs, reviews: B.reviews
    };
    const out = XY.engine.finish(B.info, res);
    XY.sound.play(cleared ? 'win' : 'lose');
    XY.router.go('result', { info: B.info, res: res, out: out }, true);
  }

  function paint() {
    const app = document.getElementById('app');
    const q = B.qs[B.idx];
    const total = B.qs.length;
    const mhp = total - B.correct;
    const st = XY.store.state;
    const pet = XY.store.petInfo();
    let hearts = '';
    for (let i = 0; i < B.maxHearts; i++) hearts += '<span class="' + (i < B.hearts ? 'h-on' : 'h-off') + '">♥</span>';

    let opts = '';
    q.options.forEach(function (o, i) {
      let cls = 'opt';
      if (B.locked) { if (i === q.answer) cls += ' right'; else if (i === B.picked) cls += ' wrong'; }
      const killed = B.killed.indexOf(i) >= 0;
      if (killed) cls += ' killed';
      opts += '<button class="' + cls + '" data-act="answer" data-i="' + i + '"' + ((B.locked || killed) ? ' disabled' : '') + '>' +
        '<b>' + String.fromCharCode(65 + i) + '</b>' + (o.h || '') + '<span>' + o.t + '</span></button>';
    });

    let fb = '';
    if (B.locked) {
      const ok = B.picked === q.answer;
      fb = '<div class="q-fb ' + (ok ? 'ok' : 'bad') + '">' +
        '<div class="fb-t">' + (ok ? '✅ 答对了！' : (B.picked < 0 ? '⏰ 时间到' : '❌ 看看解析')) + '</div>' +
        (q.explain ? '<div class="fb-e">' + q.explain + '</div>' : '') +
        '<button class="btn block" data-act="next">' + (B.idx + 1 >= total ? '看结果' : '下一题') + '</button></div>';
    }

    app.innerHTML =
      '<div class="battle">' +
        '<div class="bt-top">' +
          '<button class="icon-btn" data-act="battle-quit" aria-label="退出">✕</button>' +
          '<div class="bt-prog"><i style="width:' + Math.round(B.idx / total * 100) + '%"></i></div>' +
          '<div class="bt-count">' + (B.idx + 1) + '/' + total + '</div>' +
        '</div>' +
        '<div class="bt-stage">' +
          '<div class="bt-left"><div class="bt-hearts">' + hearts + '</div>' +
            (B.combo >= 2 ? '<div class="bt-combo">连击 ×' + B.combo + '</div>' : '') + '</div>' +
          '<div class="bt-monster' + (B.mood === 'hit' ? ' hit' : '') + '">' +
            XY.art.monster(B.seed, mhp <= 0 ? 'ko' : B.mood, 130) +
            '<div class="hp"><i style="width:' + Math.round(mhp / total * 100) + '%"></i></div>' +
            '<div class="bt-mname">' + XY.art.monsterName(B.seed) + '</div></div>' +
          '<div class="bt-pet">' + XY.art.companion(pet.level, B.combo >= 5 ? 'happy' : 'idle', 64, st.profile.grade) + '</div>' +
        '</div>' +
        (B.banner ? '<div class="bt-banner">' + B.banner + '</div>' : '') +
        (st.settings.timer ? '<div class="bt-timer"><i id="timerbar" style="width:' + Math.round(B.left / B.perQ * 100) + '%"></i></div>' : '') +
        '<div class="bt-q card">' +
          '<div class="q-head">' +
            (q.review ? '<span class="tag warn">错题复习</span>' : '') +
            (q.tag ? '<span class="tag">' + q.tag + '</span>' : '') +
            '<span class="q-tools">' +
              (st.settings.speech ? '<button class="mini" data-act="battle-speak" aria-label="读题">🔊</button>' : '') +
              '<button class="mini" data-act="battle-flag" aria-label="题目有问题">🚩</button>' +
            '</span>' +
          '</div>' +
          '<div class="q-stem">' + q.stem + '</div>' +
          '<div class="q-opts">' + opts + '</div>' + fb +
        '</div>' +
      '</div>';
  }

  S.battle = {
    render: function () { return '<div class="battle"></div>'; },
    after: function (p) { if (p && p.info) start(p.info); }
  };

  A.answer = function (d) { answer(+d.i); };
  A.next = function () { if (B && B.locked) next(); };
  A['battle-quit'] = function () {
    stopTimer();
    XY.sound.stop();
    XY.ui.modal('<h3>退出闯关？</h3><p>这一关的进度不会保存。</p>' +
      '<button class="btn block" data-act="quit-yes">退出</button>' +
      '<button class="btn block ghost" data-act="modal-close">继续答题</button>');
  };
  A['quit-yes'] = function () { XY.ui.closeModal(); XY.router.back(); };
  A['battle-speak'] = function () {
    const q = B && B.qs[B.idx];
    if (!q) return;
    const text = q.stem.replace(/<[^>]+>/g, ' ') + '。' +
      q.options.map(function (o, i) { return String.fromCharCode(65 + i) + '，' + o.t; }).join('。');
    XY.sound.speak(text);
  };
  A['battle-flag'] = function () {
    const q = B && B.qs[B.idx];
    if (!q) return;
    XY.ui.modal('<h3>🚩 这道题有问题？</h3><p>标记后它不会再出现在练习里。题库来自公开数据集，题目由 AI 生成、未经老师逐题审核，发现错题请随手标记。</p>' +
      '<button class="btn block" data-act="flag-yes">标记并跳过</button>' +
      '<button class="btn block ghost" data-act="modal-close">取消</button>');
  };
  A['flag-yes'] = function () {
    const q = B && B.qs[B.idx];
    XY.ui.closeModal();
    if (!q) return;
    if (!B.info.reviewMode) XY.engine.flag(q, B.info.key, B.info.g);
    XY.toast('已标记，不会再出现');
    if (B.locked) next();
    else { B.hearts = Math.max(1, B.hearts); next(); }
  };
})();
