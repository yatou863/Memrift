/**
 * 《记忆裂痕》广告链路测试（注入测试广告位 ID）
 * 覆盖：预加载 / 崩解弹层出现入口 / 看完复活 / 中途关闭不给奖励 / 广告位报错后自动隐藏
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let SRC = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');
const injected = SRC.replace("const AD_UNIT_ID = '';", "const AD_UNIT_ID = 'adunit-self-test';");
if (injected === SRC) {
  console.log('  ✗ 未能注入测试广告位 ID（源码里 AD_UNIT_ID 定义变了？）');
  process.exit(1);
}

const noop = () => {};
function makeCtx() {
  const c = {
    measureText: t => ({ width: String(t).replace(/[^\x00-\xff]/g, 'AA').length * 6.6 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop })
  };
  ['setTransform', 'save', 'restore', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'arc',
    'arcTo', 'bezierCurveTo', 'rect', 'clip', 'fill', 'stroke', 'fillRect', 'strokeRect',
    'fillText', 'strokeText', 'translate', 'rotate', 'scale', 'setLineDash'].forEach(k => { c[k] = noop; });
  return c;
}

const SW = 390, SH = 844;
const adLog = [];
let handlers = {};
let rafCb = null;
let lastAd = null;

const fakeTT = {
  getSystemInfoSync: () => ({
    screenWidth: SW, screenHeight: SH, pixelRatio: 3, statusBarHeight: 47,
    safeArea: { top: 47, bottom: 810, left: 0, right: SW, width: SW, height: 763 }
  }),
  createCanvas: () => ({ width: 0, height: 0, getContext: () => makeCtx() }),
  createInnerAudioContext: () => ({
    src: '', volume: 1, loop: false, autoplay: false, paused: true,
    play() {}, stop() {}, pause() {}, seek() {}, destroy() {}
  }),
  createRewardedVideoAd: opts => {
    adLog.push('create:' + opts.adUnitId);
    const a = {
      onError(fn) { a._err = fn; },
      onClose(fn) { a._close = fn; },
      load() { adLog.push('load'); return Promise.resolve(); },
      show() { adLog.push('show'); return Promise.resolve(); }
    };
    lastAd = a;
    return a;
  },
  getStorageSync: () => null,
  setStorageSync: noop,
  vibrateShort: noop,
  showToast: noop,
  onTouchStart: fn => { handlers.start = fn; },
  onTouchMove: fn => { handlers.move = fn; },
  onTouchEnd: fn => { handlers.end = fn; },
  onTouchCancel: noop,
  onShow: noop,
  onHide: noop
};

const EXPORTS = {};
const sandbox = {
  tt: fakeTT, console, Math, Date, JSON, Object, Array, String, Number, Boolean, Error, Promise,
  isNaN, parseInt, parseFloat, setTimeout,
  setInterval: () => 0, clearInterval: noop,
  requestAnimationFrame: cb => { rafCb = cb; return 1; },
  __EXPORTS: EXPORTS
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(injected + '\n;__EXPORTS.LEVELS = LEVELS;', sandbox, { filename: 'game.js' });

const probe = () => JSON.parse(JSON.stringify(fakeTT.__riftDebug()));

let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) pass++;
  else { fail++; console.log('  ✗ ' + msg); }
}
let frames = 0;
function tick(n) {
  for (let i = 0; i < n; i++) if (rafCb) { const cb = rafCb; rafCb = null; cb(16 * (++frames)); }
}
function tap(x, y) {
  handlers.start({ touches: [{ clientX: x, clientY: y }] });
  handlers.end({ changedTouches: [{ clientX: x, clientY: y }] });
}
function drag(y0, dy) {
  handlers.start({ touches: [{ clientX: 120, clientY: y0 }] });
  handlers.move({ touches: [{ clientX: 120, clientY: y0 + dy }] });
  handlers.end({ changedTouches: [{ clientX: 120, clientY: y0 + dy }] });
}
function tapCardId(id) {
  for (let g = 0; g < 60; g++) {
    const p = probe();
    const c = p.cards.find(x => x.id === id);
    if (!c) return false;
    const cy = c.y + c.h / 2;
    if (cy > p.listY + 8 && cy < p.listY + p.listH - 8) { tap(120, cy); return true; }
    if (c.y > p.listY) drag(p.listY + p.listH - 24, -30);
    else drag(p.listY + 24, 30);
  }
  return false;
}
const submit = () => tap(SW / 2, probe().layout.submitY);
const tapClear = () => tap(SW - 45, probe().layout.clearY);
const tapOverlayMain = () => { tap(SW / 2, probe().overlayButtons.mainY); tick(1); };
const tapOverlayAd = () => { tap(SW / 2, probe().overlayButtons.adY); tick(1); };

function exhaustChances() {
  const p = probe();
  if (!p.picked.length) tapCardId(p.cards[0].id);
  for (let i = 0; i < 3; i++) {
    submit();
    tick(1);
    if (probe().overlay === 'fail') tapOverlayMain();
  }
}

console.log('\n▌ 广告链路');
tick(2);
ok(adLog.indexOf('create:adunit-self-test') >= 0, '启动时创建激励视频实例（预加载）');
ok(adLog.indexOf('load') >= 0, '启动时已预加载广告');
ok(probe().ad.enabled === true, 'AD_UNIT_ID 已配置 → 广告可用');
ok(probe().ad.ready === true, '广告实例就绪');

tap(SW / 2, probe().layout.homeY);
tick(1);
ok(probe().scene === 1, '进入第 1 关');

// 普通错乱弹层不应出现广告入口
tapCardId(probe().cards[0].id);
submit();
tick(1);
let d = probe();
ok(d.overlay === 'fail', '第 1 次错误 → 记忆错乱');
ok(d.overlayButtons.adY === null, '普通错乱弹层没有广告入口（无痕）');
tapOverlayMain();

// 打光机会 → 崩解弹层出现广告入口
exhaustChances();
d = probe();
ok(d.chances === 0 && d.overlay === 'reset', '机会耗尽 → 记忆崩解');
ok(typeof d.overlayButtons.adY === 'number', '崩解弹层出现「看视频」入口');
const beforePicked = d.picked.slice();
const beforeOrder = d.cards.map(c => c.id).join(',');

// 点广告 → show 被调用
const showCount = adLog.filter(x => x === 'show').length;
tapOverlayAd();
ok(adLog.filter(x => x === 'show').length === showCount + 1, '点击入口会拉起广告');
ok(probe().overlay === 'reset', '广告播放中弹层不关闭');

// 看完 → 续 1 次机会，推理板与卡片顺序保留
lastAd._close({ isEnded: true });
tick(1);
d = probe();
ok(d.overlay === null, '看完广告弹层关闭');
ok(d.chances === 1, '看完广告恢复 1 次机会（实得 ' + d.chances + '）');
ok(JSON.stringify(d.picked) === JSON.stringify(beforePicked), '推理板内容原地保留');
ok(d.cards.map(c => c.id).join(',') === beforeOrder, '卡片顺序不变（不洗牌）');
ok(d.ad.revives === 1, '累计看广告续命次数 +1');

// 中途关闭 → 不给奖励
exhaustChances();
d = probe();
ok(d.overlay === 'reset', '再次耗尽机会 → 崩解');
tapOverlayAd();
lastAd._close({ isEnded: false });
tick(1);
d = probe();
ok(d.chances === 0, '中途关掉广告不发放奖励');
ok(d.overlay === 'reset', '弹层保持在崩解状态');
ok(d.ad.revives === 1, '续命次数未增加');

// 再看一次，这次看完
tapOverlayAd();
lastAd._close({ isEnded: true });
tick(1);
d = probe();
ok(d.chances === 1 && d.overlay === null, '再次看完广告正常续命');

// 广告位报错 → 入口自动消失
exhaustChances();
ok(probe().overlayButtons.adY !== null, '报错前入口仍在');
lastAd._err({ errCode: 1004, errMsg: 'no ad' });
tick(1);
d = probe();
ok(d.ad.usable === false, '广告位报错后标记为不可用');
ok(d.overlayButtons.adY === null, '报错后入口自动隐藏，不再打扰玩家');
ok(typeof d.overlayButtons.mainY === 'number', '「重新开始这一段」仍在，流程不卡死');
tapOverlayMain();
d = probe();
ok(d.chances === 3 && d.overlay === null, '走普通重置流程正常');

tick(20);
console.log('\n通过 ' + pass + ' 项，失败 ' + fail + ' 项');
process.exit(fail ? 1 : 0);
