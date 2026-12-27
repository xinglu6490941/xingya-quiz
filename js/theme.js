/* 星芽闯关 · 年级主题系统：每个年级一套视觉风格 + 吉祥物 + 语气
   风格梯度：中性星路色系，浅蓝 → 蓝绿 → 森绿 → 靛蓝 → 石板 → 深空（不分性别） */
(function () {
  'use strict';
  const XY = window.XY;

  const THEMES = (XY.THEMES = {
    1: { key: 'g1', name: '启程站', mascot: 'bunny', mascotName: '糯米兔', radius: 26, scale: 1.1, tone: '小同学', hi: '嗨～我是糯米兔，一起出发吧！' },
    2: { key: 'g2', name: '星图岛', mascot: 'bear', mascotName: '布丁熊', radius: 22, scale: 1.05, tone: '小朋友', hi: '欢迎来到星图岛！' },
    3: { key: 'g3', name: '探险营', mascot: 'fox', mascotName: '阿奇狐', radius: 18, scale: 1.0, tone: '小探险家', hi: '探险家，准备出发！' },
    4: { key: 'g4', name: '机甲站', mascot: 'robot', mascotName: '小铁', radius: 14, scale: 1.0, tone: '小工程师', hi: '系统已启动，开始任务。' },
    5: { key: 'g5', name: '石板街', mascot: 'cat', mascotName: '潮潮猫', radius: 12, scale: 0.98, tone: '同学', hi: '今天也要拿满星。' },
    6: { key: 'g6', name: '未来舱', mascot: 'cyber', mascotName: '霓', radius: 10, scale: 0.96, tone: '未来玩家', hi: '连接已建立，开始挑战。' },
    7: { key: 'g7', name: '青春站', mascot: 'dog', mascotName: '旺仔', radius: 16, scale: 1.0, tone: '同学', hi: '新的一站，先热身一下。' },
    8: { key: 'g8', name: '实验室', mascot: 'owl', mascotName: '博士', radius: 16, scale: 0.98, tone: '同学', hi: '今天想验证哪个结论？' },
    9: { key: 'g9', name: '冲刺营', mascot: 'cheetah', mascotName: '闪电', radius: 14, scale: 0.96, tone: '战友', hi: '中考在即，一题不漏。' },
    10: { key: 'g10', name: '星舰港', mascot: 'whale', mascotName: '深蓝', radius: 12, scale: 0.95, tone: '舰员', hi: '登舰完毕，开始航行。' },
    11: { key: 'g11', name: '竞技场', mascot: 'wolf', mascotName: '苍', radius: 10, scale: 0.94, tone: '选手', hi: '稳住节奏，别丢分。' },
    12: { key: 'g12', name: '巅峰', mascot: 'dragon', mascotName: '焰', radius: 8, scale: 0.93, tone: '考生', hi: '最后一程，全力冲。' }
  });

  XY.theme = {
    cur: 1,
    apply: function (grade) {
      const g = XY.clamp(grade | 0 || 1, 1, 12);
      const t = THEMES[g];
      XY.theme.cur = g;
      const root = document.documentElement;
      root.setAttribute('data-theme', t.key);
      root.style.setProperty('--r', t.radius + 'px');
      document.body.style.fontSize = (17 * t.scale).toFixed(1) + 'px';
    },
    of: function (grade) { return THEMES[grade || XY.theme.cur] || THEMES[1]; },
    mascot: function (mood, size, grade) { return XY.art.mascot(XY.theme.of(grade).mascot, mood, size); },
    name: function (grade) { return XY.theme.of(grade).mascotName; }
  };
})();
