/* 星芽闯关 · 音效与朗读（WebAudio 合成，无音频文件） */
(function () {
  'use strict';
  const XY = window.XY;
  let ctx = null;

  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) { try { ctx = new C(); } catch (e) { ctx = null; } }
    }
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }
  function beep(freq, dur, type, vol, delay) {
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  const SFX = {
    click: [[660, 0.06, 'triangle', 0.09, 0]],
    ok: [[660, 0.09, 'triangle', 0.13, 0], [880, 0.15, 'triangle', 0.13, 0.08]],
    bad: [[220, 0.16, 'sawtooth', 0.09, 0], [175, 0.24, 'sawtooth', 0.09, 0.13]],
    combo: [[784, 0.07, 'square', 0.07, 0], [988, 0.07, 'square', 0.07, 0.06], [1175, 0.13, 'square', 0.07, 0.12]],
    skill: [[523, 0.08, 'sine', 0.13, 0], [659, 0.08, 'sine', 0.13, 0.07], [784, 0.08, 'sine', 0.13, 0.14], [1047, 0.2, 'sine', 0.13, 0.21]],
    win: [[523, 0.12, 'triangle', 0.14, 0], [659, 0.12, 'triangle', 0.14, 0.12], [784, 0.12, 'triangle', 0.14, 0.24], [1047, 0.36, 'triangle', 0.15, 0.36]],
    lose: [[392, 0.18, 'triangle', 0.11, 0], [330, 0.18, 'triangle', 0.11, 0.18], [262, 0.42, 'triangle', 0.11, 0.36]],
    coin: [[1047, 0.06, 'square', 0.06, 0], [1319, 0.12, 'square', 0.06, 0.05]],
    levelup: [[523, 0.1, 'square', 0.08, 0], [659, 0.1, 'square', 0.08, 0.09], [784, 0.1, 'square', 0.08, 0.18], [1047, 0.1, 'square', 0.08, 0.27], [1319, 0.32, 'square', 0.08, 0.36]]
  };

  XY.sound = {
    play: function (name) {
      const st = XY.store && XY.store.state;
      if (st && !st.settings.sound) return;
      const s = SFX[name];
      if (!s) return;
      s.forEach(function (a) { beep(a[0], a[1], a[2], a[3], a[4]); });
    },
    speak: function (text) {
      if (!('speechSynthesis' in window)) { XY.toast('当前浏览器不支持朗读'); return; }
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(String(text).replace(/<[^>]+>/g, ' '));
        u.lang = 'zh-CN';
        u.rate = 0.95;
        window.speechSynthesis.speak(u);
      } catch (e) { /* 忽略 */ }
    },
    stop: function () {
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* 忽略 */ }
    }
  };
})();
