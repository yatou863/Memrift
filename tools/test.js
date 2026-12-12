/**
 * 《记忆裂痕》Node 仿真测试
 * A) 关卡数据校验：真话卡集合 == 答案，答案顺序满足判定条件，枚举诱饵解
 * B) 玩法仿真：拾取 / 排除 / 排序 / 提交 / 扣机会 / 重置洗牌 / 通关解锁 / 渲染无异常
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');

/* ---------- 假环境 ---------- */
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

const played = [];
let handlers = {};
let store = null;
let rafCb = null;

const SW = 390, SH = 844;
const fakeTT = {
  getSystemInfoSync: () => ({
    screenWidth: SW, screenHeight: SH, pixelRatio: 3, statusBarHeight: 47,
    safeArea: { top: 47, bottom: 810, left: 0, right: SW, width: SW, height: 763 }
  }),
  createCanvas: () => ({ width: 0, height: 0, getContext: () => makeCtx() }),
  createInnerAudioContext: () => ({
    src: '', volume: 1, loop: false, autoplay: false, paused: true,
    play() { played.push(this.src); this.paused = false; },
    stop() { this.paused = true; },
    pause() { this.paused = true; },
    seek() {},
    destroy() {}
  }),
  getStorageSync: () => store,
  setStorageSync: (k, v) => { store = JSON.parse(JSON.stringify(v)); },
  vibrateShort: noop,
  showToast: noop,
  onTouchStart: fn => { handlers.start = fn; },
  onTouchMove: fn => { handlers.move = fn; },
  onTouchEnd: fn => { handlers.end = fn; },
  onTouchCancel: fn => { handlers.cancel = fn; },
  onShow: fn => { handlers.show = fn; },
  onHide: noop
};

const EXPORTS = {};
const sandbox = {
  tt: fakeTT, console, Math, Date, JSON, Object, Array, String, Number, Boolean, Error,
  isNaN, parseInt, parseFloat, setTimeout,
  setInterval: () => 0, clearInterval: noop,
  requestAnimationFrame: cb => { rafCb = cb; return 1; },
  __EXPORTS: EXPORTS
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(SRC + '\n;__EXPORTS.LEVELS = LEVELS;', sandbox, { filename: 'game.js' });

const LEVELS = EXPORTS.LEVELS;
const probe = () => JSON.parse(JSON.stringify(fakeTT.__riftDebug()));

/* ---------- 断言 ---------- */
let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) pass++;
  else { fail++; console.log('  ✗ ' + msg); }
}
function section(t) { console.log('\n▌ ' + t); }

/* ---------- 工具 ---------- */
const num = t => { const m = String(t).match(/(\d+)/); return m ? +m[1] : NaN; };
const hm = t => { const m = String(t).match(/(\d{1,2}):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : NaN; };
const sum = a => a.reduce((x, y) => x + y, 0);
function perms(arr, k) {
  const out = [], used = new Array(arr.length).fill(false), cur = [];
  (function walk() {
    if (cur.length === k) { out.push(cur.slice()); return; }
    for (let i = 0; i < arr.length; i++) {
      if (used[i]) continue;
      used[i] = true; cur.push(arr[i]);
      walk();
      cur.pop(); used[i] = false;
    }
  })();
  return out;
}

/* ---------- 每关「判定条件」的机器表达 ---------- */
const CHECK = {
  1: s => /^百位是/.test(s[0]) && /^十位是/.test(s[1]) && /^个位是/.test(s[2]) &&
    sum(s.map(num)) === 12 && new Set(s.map(num)).size === 3,
  2: s => ['东环', '西桥', '北站'].every((d, i) => s[i].indexOf(d) >= 0) &&
    hm(s[0]) < hm(s[1]) && hm(s[1]) < hm(s[2]) && /^\d\d:\d\d/.test(s[2]) && +s[2].slice(0, 2) < 24,
  3: s => { const f = s.map(num); return sum(f) === 15 && f[0] < f[1] && f[1] < f[2]; },
  4: s => /^十位是/.test(s[0]) && /^个位是/.test(s[1]) && num(s[0]) === 2 * num(s[1]) && sum(s.map(num)) === 9,
  5: s => { const t = s.map(hm); return t[0] < t[1] && t[1] < t[2] && t[1] - t[0] === 15 && t[2] - t[1] === 15; },
  6: s => /车厢/.test(s[0]) && /座位/.test(s[1]) && /发车/.test(s[2]) &&
    (() => { const car = num(s[0]), seat = num(s[1]), mi = hm(s[2]) % 60; return car * seat === 60 && seat - car === mi; })(),
  7: s => { const p = s.map(num); return sum(p) === 100 && p[0] < p[1] && p[1] < p[2]; },
  8: s => /楼/.test(s[0]) && /手术台/.test(s[1]) && /无影灯/.test(s[2]) &&
    (() => { const f = num(s[0]), tb = num(s[1]), mi = hm(s[2]) % 60; return f * tb === 12 && f + tb === mi; })(),
  9: s => { const d = s.map(num); return d[1] - d[0] === 3 && d[2] - d[1] === 3 && sum(d) === 45; },
  10: s => { const v = s.map(num); return v[0] < v[1] && v[1] < v[2] && v[2] === v[0] * 3 && v[1] === (v[0] + v[2]) / 2; },
  11: s => {
    const t = s.map(hm);
    return t[0] < t[1] && t[1] < t[2] && t[2] < t[3] &&
      t[1] - t[0] === 5 && t[2] - t[1] === 10 && t[3] - t[2] === 15;
  },
  12: s => [0, 1, 2].every(i => /首位|中位|末位/.test(s[i])) &&
    (() => { const d = s.map(num); return d[0] < d[1] && d[0] + d[1] === d[2] && d[0] * d[1] * d[2] === 30; })(),
  13: s => (() => { const t = num(s[0]), h = num(s[1]), b = num(s[2]); return h + t === 100 && b - h === 40; })(),
  14: s => { const t = s.map(hm); for (let i = 1; i < 5; i++) if (t[i] - t[i - 1] !== 3) return false; return t[4] === 6 * 60 + 12; },
  15: s => /年/.test(s[0]) && /门牌/.test(s[1]) && /人/.test(s[2]) &&
    (() => { const p = num(s[1]), n = num(s[2]); return n * p === 24 && p === n * 1.5; })(),
  16: s => { const d = s.map(num); return sum(d) === 24 && d[0] * d[1] * d[2] === 480 && d[0] < d[1] && d[1] < d[2]; }
};

/* ==================== A. 关卡数据校验 ==================== */
section('A. 关卡数据校验');
ok(LEVELS.length === 16, '关卡总数应为 16，实际 ' + LEVELS.length);

LEVELS.forEach(lv => {
  const truths = lv.cards.filter(c => c.k === 't').map(c => c.id);
  ok(lv.answer.length === truths.length && lv.answer.every(id => truths.indexOf(id) >= 0),
    'L' + lv.id + ' 答案应等于全部真话卡（答案 ' + lv.answer.length + ' / 真话 ' + truths.length + '）');
  ok(lv.cards.every(c => ['t', 'l', 'h'].indexOf(c.k) >= 0), 'L' + lv.id + ' 卡片类型合法');
  ok(new Set(lv.cards.map(c => c.id)).size === lv.cards.length, 'L' + lv.id + ' 卡片 id 唯一');
  ok(new Set(lv.cards.map(c => c.t)).size === lv.cards.length, 'L' + lv.id + ' 卡片文案不重复');
  ok(lv.cards.some(c => c.k !== 't'), 'L' + lv.id + ' 至少有一张假卡');

  const textOf = id => lv.cards.find(c => c.id === id).t;
  const checker = CHECK[lv.id];
  ok(!!checker && checker(lv.answer.map(textOf)), 'L' + lv.id + ' 答案顺序满足判定条件');

  let truthOnly = 0;
  const decoys = [];
  perms(lv.cards.map(c => c.t), lv.answer.length).forEach(p => {
    if (!checker(p)) return;
    const onlyTruth = p.every(t => lv.cards.find(c => c.t === t).k === 't');
    if (onlyTruth) truthOnly++;
    else decoys.push(p.join(' | '));
  });
  ok(truthOnly === 1, 'L' + lv.id + ' 纯真话解唯一（实际 ' + truthOnly + '）');
  if (decoys.length) {
    console.log('    · L' + lv.id + ' 数值成立的诱饵解 ' + decoys.length + ' 条（含假卡，属设计意图）');
    decoys.slice(0, 2).forEach(d => console.log('      - ' + d));
  }
});

const cnt = LEVELS.map(l => l.cards.length);
ok(cnt.slice(0, 5).every(n => n >= 4 && n <= 6), '前 5 关卡片数 4~6：' + cnt.join(','));
ok(cnt.slice(5, 10).every(n => n >= 6 && n <= 9), '中段关卡卡片数 6~9：' + cnt.join(','));
ok(cnt.slice(10).every(n => n >= 9 && n <= 12), '后段关卡卡片数 9~12：' + cnt.join(','));
ok(LEVELS.slice(0, 5).every(l => l.cards.every(c => c.k !== 'h')), '前 5 关不含半伪卡');
ok(LEVELS.slice(5).every(l => l.cards.some(c => c.k === 'h')), '中后期含半伪卡');

/* ==================== B. 玩法仿真 ==================== */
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
  for (let guard = 0; guard < 60; guard++) {
    const p = probe();
    const c = p.cards.find(x => x.id === id);
    if (!c) return false;
    const cy = c.y + c.h / 2;
    if (cy > p.listY + 8 && cy < p.listY + p.listH - 8) { tap(120, cy); return true; }
    const top = p.listY, h = p.listH;
    if (c.y > top) drag(top + h - 24, -30);
    else drag(top + 24, 30);
  }
  return false;
}
function tapExclude(id) {
  const c = probe().cards.find(x => x.id === id);
  if (!c) return false;
  tap(c.exX, c.exY);
  return true;
}
const submit = () => tap(SW / 2, probe().layout.submitY);
const tapClear = () => tap(SW - 45, probe().layout.clearY);
const tapStart = () => tap(SW / 2, probe().layout.homeY);
const tapPill = () => tap(100, probe().layout.pillY + 26);
function tapOverlay() {
  const o = probe();
  if (!o.overlay) return;
  tap(SW / 2, o.overlayButtons.mainY);
  tick(1);
}

section('B. 玩法仿真');
tick(2);
ok(probe().scene === 0, '启动进入主界面');
tapStart();
tick(2);
let d = probe();
ok(d.scene === 1, '点击「进入裂隙」进入第 1 关');
ok(d.chances === 3, '初始 3 次机会');
ok(d.picked.length === 0, '推理板初始为空');
ok(d.cards.length === LEVELS[0].cards.length, '卡片全部铺开');

/* --- 拾取 / 取消 --- */
const first = d.cards[0];
tapCardId(first.id);
ok(probe().picked[0] === first.id, '点击卡片可拾取');
tapCardId(first.id);
ok(probe().picked.length === 0, '再次点击可取消拾取');

/* --- 顺序 = 点击顺序 --- */
d = probe();
const ansIds = d.answer.slice();
const rev = ansIds.slice().reverse();
rev.forEach(id => tapCardId(id));
ok(JSON.stringify(probe().picked) === JSON.stringify(rev), '推理板顺序 = 点击顺序');

/* --- 芯片移除 --- */
tapPill();
ok(probe().picked.length === rev.length - 1, '点击推理板芯片可移出');

/* --- 清空 --- */
tapClear();
ok(probe().picked.length === 0, '清空按钮生效');

/* --- 漏选 --- */
tapCardId(ansIds[0]);
submit();
d = probe();
ok(d.overlay === 'fail', '漏选 → 记忆错乱弹层');
ok(d.chances === 2, '错误扣 1 次机会');
ok(d.hint.indexOf('漏掉') >= 0, '漏选提示方向正确：' + d.hint);
tapOverlay();
ok(probe().overlay === null, '弹层可关闭');

/* --- 多选 --- */
d = probe();
const liar = d.cards.find(c => c.k !== 't');
tapCardId(liar.id);
probe().answer.forEach(id => { if (probe().picked.indexOf(id) < 0) tapCardId(id); });
ok(probe().picked.length === probe().answer.length + 1, '可多选一张假卡');
submit();
d = probe();
ok(d.overlay === 'fail', '多选假卡 → 记忆错乱');
ok(d.hint.indexOf('虚假') >= 0, '多选提示方向正确：' + d.hint);
tapOverlay();

/* --- 顺序错误（本次也是最后一次机会）--- */
tapClear();
probe().answer.slice().reverse().forEach(id => tapCardId(id));
submit();
d = probe();
ok(d.chances === 0, '三次错误后机会归零');
ok(d.overlay === 'reset', '机会耗尽 → 记忆崩解');
ok(d.hint.indexOf('次序') >= 0, '顺序提示方向正确：' + d.hint);

/* --- 重置 --- */
const orderBefore = probe().cards.map(c => c.id).join(',');
tapOverlay();
d = probe();
ok(d.chances === 3, '重置后机会恢复 3');
ok(d.picked.length === 0, '重置后推理板清空');
ok(d.overlay === null, '重置后弹层关闭');

let shuffled = probe().cards.map(c => c.id).join(',') !== orderBefore;
for (let i = 0; i < 6 && !shuffled; i++) {
  const p = probe();
  if (!p.picked.length) tapCardId(p.cards[0].id);
  submit(); tapOverlay();
  submit(); tapOverlay();
  submit(); tapOverlay();
  shuffled = probe().cards.map(c => c.id).join(',') !== orderBefore;
}
ok(shuffled, '重置后卡片重新打乱');

/* --- 排除按钮 --- */
d = probe();
const anyId = d.cards[2].id;
tapExclude(anyId);
ok(probe().excluded.indexOf(anyId) >= 0, '✕ 可标记排除');
tapExclude(anyId);
ok(probe().excluded.indexOf(anyId) < 0, '再次 ✕ 取消排除');
tapExclude(d.cards[3].id);
tapCardId(d.cards[3].id);
d = probe();
ok(d.excluded.indexOf(d.cards[3].id) < 0 && d.picked.indexOf(d.cards[3].id) >= 0, '点被排除的卡会恢复并拾取');

/* --- 正确通关 --- */
tapClear();
probe().answer.forEach(id => tapCardId(id));
ok(probe().picked.length === probe().answer.length, '真话卡可全部入板');
submit();
d = probe();
ok(d.overlay === 'clear', '全部真话卡 + 顺序正确 → 通关');
ok(d.stars['0'] >= 1 && d.stars['0'] <= 3, '记录星级 ' + d.stars['0']);

tapOverlay();
d = probe();
ok(d.id === 2 && d.chances === 3, '通关后进入第 2 关');

/* --- 一路通关 --- */
let guard = 0;
while (guard++ < 40) {
  const p = probe();
  if (p.scene !== 1) break;
  if (p.picked.length) tapClear();
  p.answer.forEach(id => tapCardId(id));
  submit();
  const q = probe();
  if (q.overlay === 'clear') { tapOverlay(); }
  else { ok(false, '第 ' + q.id + ' 关按答案提交未通关，overlay=' + q.overlay + ' hint=' + q.hint); break; }
}
d = probe();
ok(d.scene === 0, '全部通关后回到主界面');
ok(d.unlocked === 15, '解锁隐藏关（unlocked=' + d.unlocked + '）');
ok(Object.keys(d.stars).length === 16, '16 段记忆都有星级记录');

/* --- 隐藏关 --- */
tapStart();
tick(1);
d = probe();
ok(d.id === 1, '全部通关后主界面变为「重新回溯」，从第 1 段重新开始');
fakeTT.__riftGoto(15);
tick(1);
d = probe();
ok(d.id === 16, '隐藏关可进入（第 ' + d.id + ' 段）');
ok(d.chances === 3, '隐藏关 3 次机会');
tapCardId(d.cards[0].id);
tapExclude(d.cards[1].id);
tick(3);
ok(played.length > 0, '音效播放链路被调用（' + played.length + ' 次）');
ok(played.some(p => p.indexOf('pick') >= 0), '拾取音效已触发');

/* --- 渲染压力 --- */
tick(40);
ok(true, '连续 40 帧渲染无异常');

console.log('\n通过 ' + pass + ' 项，失败 ' + fail + ' 项');
process.exit(fail ? 1 : 0);
