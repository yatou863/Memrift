/**
 * 记忆裂痕 · 抖音小游戏
 * 类型：单人烧脑解谜
 * 玩法：每关给你一堆记忆碎片卡（证词 / 数字 / 时间 / 描述），里面混着真线索、纯谎言、半真半假的误导卡。
 *       挑出全部真话卡，按正确顺序放上推理板，提交判定，还原真相。
 * 说明：全部画面为 Canvas 矢量绘制，音效为本地 WAV，无外部素材。
 */

/* ==================== 运行环境 ==================== */
const T = typeof tt !== 'undefined' ? tt : null;
const sys = (T && T.getSystemInfoSync)
  ? T.getSystemInfoSync()
  : { screenWidth: 375, screenHeight: 667, pixelRatio: 2, statusBarHeight: 20 };

const W = sys.screenWidth || 375;
const H = sys.screenHeight || 667;
const DPR = Math.min(sys.pixelRatio || 1, 3);
const SAFE_TOP = sys.statusBarHeight || 24;

const canvas = T ? T.createCanvas() : null;
if (canvas) {
  canvas.width = W * DPR;
  canvas.height = H * DPR;
}
const ctx = canvas ? canvas.getContext('2d') : null;
if (ctx) ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

const FONT = '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';

/* ==================== 配色 ==================== */
const C = {
  bg1: '#08070F',
  bg2: '#141029',
  bg3: '#0A1320',
  cyan: '#5EE7E0',
  violet: '#A78BFA',
  pink: '#FF8BCB',
  text: '#E9EDFF',
  dim: 'rgba(233,237,255,0.52)',
  faint: 'rgba(233,237,255,0.26)',
  card: 'rgba(255,255,255,0.055)',
  cardEdge: 'rgba(150,175,255,0.17)',
  good: '#6BE8A8',
  bad: '#FF7A8A',
  warn: '#FFC66D'
};

/* ==================== 关卡数据 ====================
 * k: 't' 真线索 / 'l' 谎言卡 / 'h' 半伪卡
 * answer: 真线索的正确顺序（卡片 id 数组）
 */
const LEVELS = [
  {
    id: 1, title: '白房间的门', tag: '简单',
    story: '白光散去。这里没有窗，只有一扇铁门，门锁上亮着三个数字，像有人提前替你写好。',
    goal: '门锁是三位数：三位数字相加正好是 12，且互不相同。按「百位 → 十位 → 个位」排好真话卡。',
    cards: [
      { id: 'c1', t: '百位是 2', k: 't' },
      { id: 'c2', t: '百位是 5', k: 'l' },
      { id: 'c3', t: '十位是 4', k: 't' },
      { id: 'c4', t: '个位是 6', k: 't' },
      { id: 'c5', t: '个位是 7', k: 'l' }
    ],
    answer: ['c1', 'c3', 'c4'],
    truth: '「咔。」锁弹开了。走廊尽头的灯一盏接一盏亮起，像有人在前面替你引路。'
  },
  {
    id: 2, title: '雨夜站台', tag: '简单',
    story: '雨声。空站台。三张湿透的车票粘在长椅上，字迹晕开了一半。',
    goal: '真票只有三张，目的地依次是「东环 → 西桥 → 北站」。按发车时间从早到晚把它们排好。',
    cards: [
      { id: 'c1', t: '22:15 开往 东环', k: 't' },
      { id: 'c2', t: '22:15 开往 南港', k: 'l' },
      { id: 'c3', t: '23:05 开往 西桥', k: 't' },
      { id: 'c4', t: '23:40 开往 北站', k: 't' },
      { id: 'c5', t: '25:40 开往 北站', k: 'l' }
    ],
    answer: ['c1', 'c3', 'c4'],
    truth: '末班车早已开走。你摸到口袋里还有一张票根，上面印着今天的日期——你并没有离开过这座城市。'
  },
  {
    id: 3, title: '消毒水走廊', tag: '简单',
    story: '电梯停过三次。你只记得三段楼梯的味道：消毒水、拖把水、和天台上的雨。',
    goal: '真实的三层楼，楼层数相加正好是 15。按楼层从低到高排列。',
    cards: [
      { id: 'c1', t: '2 楼 · 缴费窗口空着', k: 't' },
      { id: 'c2', t: '3 楼 · 有人在拖地', k: 'l' },
      { id: 'c3', t: '5 楼 · 走廊停着一辆推车', k: 't' },
      { id: 'c4', t: '6 楼 · 玻璃碎了一地', k: 'l' },
      { id: 'c5', t: '8 楼 · 天台的门虚掩着', k: 't' },
      { id: 'c6', t: '9 楼 · 整层都亮着红灯', k: 'l' }
    ],
    answer: ['c1', 'c3', 'c5'],
    truth: '天台的门推开一条缝。风灌进来，你听见楼下有人在叫你的名字——声音来自 5 楼。'
  },
  {
    id: 4, title: '药瓶上的数字', tag: '简单',
    story: '床头柜上倒着个白色药瓶，标签被撕掉一半，只剩两行手写的字。',
    goal: '药量是两位数：十位是个位的两倍，两位数字相加等于 9。按「十位 → 个位」排列。',
    cards: [
      { id: 'c1', t: '十位是 6', k: 't' },
      { id: 'c2', t: '十位是 4', k: 'l' },
      { id: 'c3', t: '个位是 3', k: 't' },
      { id: 'c4', t: '个位是 2', k: 'l' },
      { id: 'c5', t: '个位是 5', k: 'l' }
    ],
    answer: ['c1', 'c3'],
    truth: '63。你把这个数字念出来的时候，走廊尽头的呼叫铃响了三次——一模一样的次数。'
  },
  {
    id: 5, title: '停摆的钟楼', tag: '简单',
    story: '钟楼的指针早就不动了。玻璃上贴着几张便签，写满了不同的时刻。',
    goal: '真实的三个时刻，相邻两个正好相差 15 分钟。按从早到晚排列。',
    cards: [
      { id: 'c1', t: '08:30', k: 't' },
      { id: 'c2', t: '08:45', k: 't' },
      { id: 'c3', t: '09:00', k: 't' },
      { id: 'c4', t: '08:20', k: 'l' },
      { id: 'c5', t: '09:20', k: 'l' },
      { id: 'c6', t: '08:50', k: 'l' }
    ],
    answer: ['c1', 'c2', 'c3'],
    truth: '指针在你眨眼的一瞬间跳到了 09:15。有人刚刚给它上过弦。'
  },
  {
    id: 6, title: '五号车厢', tag: '中等',
    story: '夜行列车。你确定自己上过车，却记不得坐在哪里。车窗上的倒影在对你说话。',
    goal: '车厢号 × 座位号 = 60；座位号减去车厢号，正好等于发车时间的分钟数。按「车厢 → 座位 → 时间」排列。',
    cards: [
      { id: 'c1', t: '你上的是 5 号车厢', k: 't' },
      { id: 'c2', t: '你上的是 6 号车厢，12 号座位靠窗', k: 'h' },
      { id: 'c3', t: '你的座位是 12 号', k: 't' },
      { id: 'c4', t: '你的座位是 21 号，旁边放着一个黑箱子', k: 'h' },
      { id: 'c5', t: '列车 22:07 发车', k: 't' },
      { id: 'c6', t: '你上的是 8 号车厢', k: 'l' },
      { id: 'c7', t: '你的座位是 17 号', k: 'l' }
    ],
    answer: ['c1', 'c3', 'c5'],
    truth: '5 车厢，12 号座。你转过头，靠窗的位置上坐着一个和你穿同样外套的人。他先开了口：「你终于想起来了。」'
  },
  {
    id: 7, title: '泡水的收据', tag: '中等',
    story: '口袋里的收据被雨水泡烂了，只剩下几个价格和半截商品名。',
    goal: '收据上只有三样东西是真的，它们的价格相加正好 100 元。按价格从低到高排列。',
    cards: [
      { id: 'c1', t: '「热汤」18 元', k: 't' },
      { id: 'c2', t: '「面包」27 元', k: 't' },
      { id: 'c3', t: '「咖啡」55 元', k: 't' },
      { id: 'c4', t: '「蛋糕」40 元', k: 'l' },
      { id: 'c5', t: '「沙拉」30 元', k: 'l' },
      { id: 'c6', t: '「热汤」12 元', k: 'l' },
      { id: 'c7', t: '「面包」27 元，两个一共 44 元', k: 'h' },
      { id: 'c8', t: '「咖啡」55 元，再加一杯正好 100 元', k: 'h' }
    ],
    answer: ['c1', 'c2', 'c3'],
    truth: '18 加 27 加 55。你想起那顿没吃完的晚饭——对面那把椅子一直空着，服务员却摆了两副餐具。'
  },
  {
    id: 8, title: '无影灯', tag: '中等',
    story: '无影灯亮起前，你听见有人说了一串数字，然后就什么都不知道了。',
    goal: '楼层 × 手术台号 = 12；开始时刻的分钟数，正好等于楼层加台号。按「楼层 → 台号 → 时间」排列。',
    cards: [
      { id: 'c1', t: '手术在 3 楼进行', k: 't' },
      { id: 'c2', t: '手术在 4 楼进行，台号是 4 号', k: 'h' },
      { id: 'c3', t: '你被推进了 4 号手术台', k: 't' },
      { id: 'c4', t: '3 楼的手术台是 6 号', k: 'h' },
      { id: 'c5', t: '无影灯在 20:07 亮起', k: 't' },
      { id: 'c6', t: '手术在 2 楼进行', k: 'l' },
      { id: 'c7', t: '你被推进了 6 号手术台', k: 'l' },
      { id: 'c8', t: '无影灯在 20:09 亮起', k: 'l' }
    ],
    answer: ['c1', 'c3', 'c5'],
    truth: '3 楼，4 号台，20:07。你低头看自己的手腕——那里有一圈浅浅的勒痕，像是被什么东西固定过。'
  },
  {
    id: 9, title: '三封信', tag: '中等',
    story: '信箱里塞着三封信，邮戳都被雨泡开了，只看得清日期。',
    goal: '三个真实日期相加等于 45，且彼此相差 3 天。按日期从早到晚排列。',
    cards: [
      { id: 'c1', t: '12 日', k: 't' },
      { id: 'c2', t: '15 日', k: 't' },
      { id: 'c3', t: '18 日', k: 't' },
      { id: 'c4', t: '13 日', k: 'l' },
      { id: 'c5', t: '16 日', k: 'l' },
      { id: 'c6', t: '20 日', k: 'l' },
      { id: 'c7', t: '24 日', k: 'l' },
      { id: 'c8', t: '18 日，三封加起来共 54 天', k: 'h' },
      { id: 'c9', t: '12 日，最早那封比它还早 3 天', k: 'h' }
    ],
    answer: ['c1', 'c2', 'c3'],
    truth: '12、15、18。三封信里的字迹全是你自己的，可你一个字都不记得写过。'
  },
  {
    id: 10, title: '磁带刻度', tag: '中等',
    story: '旧录音机的计数器停在三格上。你按下播放键，只有沙沙声。',
    goal: '三个真实刻度：最大的一个是最小的三倍，中间那个正好是两者的平均数。按刻度从小到大排列。',
    cards: [
      { id: 'c1', t: '刻度 4', k: 't' },
      { id: 'c2', t: '刻度 8', k: 't' },
      { id: 'c3', t: '刻度 12', k: 't' },
      { id: 'c4', t: '刻度 5', k: 'l' },
      { id: 'c5', t: '刻度 7', k: 'l' },
      { id: 'c6', t: '刻度 9', k: 'l' },
      { id: 'c7', t: '刻度 16', k: 'l' },
      { id: 'c8', t: '刻度 12，最小的一格是 5', k: 'h' },
      { id: 'c9', t: '刻度 4，三格的平均数是 6', k: 'h' }
    ],
    answer: ['c1', 'c2', 'c3'],
    truth: '你把磁带翻到 B 面。第一句话就是你自己的声音：「如果你听到这里，说明你已经开始怀疑了。」'
  },
  {
    id: 11, title: '十二点的钟声', tag: '困难',
    story: '四段记忆像四块玻璃，边缘刚好能拼在一起，可顺序全乱了。',
    goal: '四段真实记忆，相邻两段的时间差依次是 5 分钟、10 分钟、15 分钟。按时间从早到晚排列。',
    cards: [
      { id: 'c1', t: '21:00', k: 't' },
      { id: 'c2', t: '21:05', k: 't' },
      { id: 'c3', t: '21:15', k: 't' },
      { id: 'c4', t: '21:30', k: 't' },
      { id: 'c5', t: '20:55', k: 'l' },
      { id: 'c6', t: '21:10', k: 'l' },
      { id: 'c7', t: '21:20', k: 'l' },
      { id: 'c8', t: '21:40', k: 'l' },
      { id: 'c9', t: '21:05，第三段是 21:20', k: 'h' },
      { id: 'c10', t: '21:30，四段一共 40 分钟', k: 'h' }
    ],
    answer: ['c1', 'c2', 'c3', 'c4'],
    truth: '整整 30 分钟。你在这半小时里做了某件事，然后亲手把这半小时从记忆里剪掉了。'
  },
  {
    id: 12, title: '行李箱的锁', tag: '困难',
    story: '床底下拖出一只旧行李箱，三位密码锁，锁扣上还留着你的指纹。',
    goal: '三位密码：首位比中位小，首位加中位等于末位，三位数字相乘等于 30。按「首位 → 中位 → 末位」排列。',
    cards: [
      { id: 'c1', t: '首位是 2', k: 't' },
      { id: 'c2', t: '中位是 3', k: 't' },
      { id: 'c3', t: '末位是 5', k: 't' },
      { id: 'c4', t: '首位是 4', k: 'l' },
      { id: 'c5', t: '首位是 6', k: 'l' },
      { id: 'c6', t: '中位是 6', k: 'l' },
      { id: 'c7', t: '中位是 9', k: 'l' },
      { id: 'c8', t: '末位是 7', k: 'l' },
      { id: 'c9', t: '末位是 8', k: 'l' },
      { id: 'c10', t: '首位是 2，三个数字相乘是 40', k: 'h' }
    ],
    answer: ['c1', 'c2', 'c3'],
    truth: '235。箱子开了，里面只有一叠写满日期的车票，最早的一张，是你以为自己「从来没去过」的那座城市。'
  },
  {
    id: 13, title: '病历三行', tag: '困难',
    story: '病历本被撕掉了大半，只剩三行还看得清。墨迹是你自己的笔迹。',
    goal: '心率加体温等于 100；收缩压减心率等于 40。按「体温 → 心率 → 血压」排列。',
    cards: [
      { id: 'c1', t: '体温 37 度', k: 't' },
      { id: 'c2', t: '心率 63 次/分', k: 't' },
      { id: 'c3', t: '收缩压 103', k: 't' },
      { id: 'c4', t: '体温 36 度', k: 'l' },
      { id: 'c5', t: '体温 38 度', k: 'l' },
      { id: 'c6', t: '心率 68 次/分', k: 'l' },
      { id: 'c7', t: '心率 72 次/分', k: 'l' },
      { id: 'c8', t: '收缩压 108', k: 'l' },
      { id: 'c9', t: '体温 37 度，心率 68 次/分', k: 'h' },
      { id: 'c10', t: '收缩压 103，比心率高 45', k: 'h' }
    ],
    answer: ['c1', 'c2', 'c3'],
    truth: '37、63、103。全是正常值。所以你被送进这里，根本不是因为身体出了问题。'
  },
  {
    id: 14, title: '末班地铁', tag: '困难',
    story: '隧道里没有信号。站台的电子屏只亮着一排时间，像一串密码。',
    goal: '五个真实时刻构成公差为 3 分钟的等差数列，最后一站是 06:12。按从早到晚排列。',
    cards: [
      { id: 'c1', t: '06:00', k: 't' },
      { id: 'c2', t: '06:03', k: 't' },
      { id: 'c3', t: '06:06', k: 't' },
      { id: 'c4', t: '06:09', k: 't' },
      { id: 'c5', t: '06:12', k: 't' },
      { id: 'c6', t: '06:02', k: 'l' },
      { id: 'c7', t: '06:05', k: 'l' },
      { id: 'c8', t: '06:10', k: 'l' },
      { id: 'c9', t: '06:15', k: 'l' },
      { id: 'c10', t: '06:06，第三站，中间停了 12 分钟', k: 'h' },
      { id: 'c11', t: '06:12，五站一共用了 15 分钟', k: 'h' }
    ],
    answer: ['c1', 'c2', 'c3', 'c4', 'c5'],
    truth: '五站，十二分钟。列车到站时，广播里报的站名你从没听过——但它说「终点站到了，请全部乘客下车」。'
  },
  {
    id: 15, title: '裂痕尽头', tag: '困难',
    story: '你终于走到裂痕最深处。那里没有墙，只有一张照片在空气里慢慢旋转。',
    goal: '照片上的三个真实数字：人数 × 门牌号 = 24，且门牌号是人数的一点五倍。按「年份 → 门牌 → 人数」排列。',
    cards: [
      { id: 'c1', t: '2024 年 8 月 17 日', k: 't' },
      { id: 'c2', t: '门牌是 6 号', k: 't' },
      { id: 'c3', t: '屋子里有 4 个人', k: 't' },
      { id: 'c4', t: '2023 年 8 月 17 日', k: 'l' },
      { id: 'c5', t: '2025 年 8 月 17 日', k: 'l' },
      { id: 'c6', t: '门牌是 8 号', k: 'l' },
      { id: 'c7', t: '门牌是 5 号', k: 'l' },
      { id: 'c8', t: '屋子里有 3 个人', k: 'l' },
      { id: 'c9', t: '屋子里有 6 个人', k: 'l' },
      { id: 'c10', t: '2024 年，门牌是 8 号', k: 'h' },
      { id: 'c11', t: '6 号门，屋子里有 6 个人', k: 'h' }
    ],
    answer: ['c1', 'c2', 'c3'],
    truth: '照片上有四个人，其中一个人正对着镜头笑。你看清了他的脸——那是你自己，穿着你从没买过的外套。'
  },
  {
    id: 16, title: '归零', tag: '隐藏',
    story: '所有碎片都在这里了。这一次，没有剧情，没有提示，只有一段必须被还原的真话。',
    goal: '三个真实数字互不相同，相加等于 24，相乘等于 480。按从小到大排列。',
    cards: [
      { id: 'c1', t: '6', k: 't' },
      { id: 'c2', t: '8', k: 't' },
      { id: 'c3', t: '10', k: 't' },
      { id: 'c4', t: '2', k: 'l' },
      { id: 'c5', t: '4', k: 'l' },
      { id: 'c6', t: '5', k: 'l' },
      { id: 'c7', t: '9', k: 'l' },
      { id: 'c8', t: '12', k: 'l' },
      { id: 'c9', t: '15', k: 'l' },
      { id: 'c10', t: '16', k: 'l' },
      { id: 'c11', t: '10，三个数加起来是 26', k: 'h' },
      { id: 'c12', t: '6，三个数乘起来是 420', k: 'h' }
    ],
    answer: ['c1', 'c2', 'c3'],
    truth: '6、8、10。画面暗下去的那一刻，你听见自己的声音在耳边说：「恭喜你，把我也一起还原了。」'
  }
];

/* ==================== 音频 ==================== */
const AUDIO_FILES = {
  tap: 'audio/tap.wav',
  pick: 'audio/pick.wav',
  back: 'audio/back.wav',
  ok: 'audio/ok.wav',
  err: 'audio/err.wav',
  win: 'audio/win.wav'
};
const AUDIO_VOL = { tap: 0.4, pick: 0.5, back: 0.4, ok: 0.6, err: 0.5, win: 0.65 };

const pool = {};
let soundOn = true;

function playSfx(name) {
  if (!soundOn || !T || !T.createInnerAudioContext) return;
  try {
    let a = pool[name];
    if (!a) {
      a = T.createInnerAudioContext();
      a.src = AUDIO_FILES[name];
      a.loop = false;
      a.volume = AUDIO_VOL[name] == null ? 0.5 : AUDIO_VOL[name];
      a.autoplay = false;
      pool[name] = a;
    }
    try { a.stop(); } catch (e1) { /* 忽略 */ }
    try { a.seek(0); } catch (e2) { /* 忽略 */ }
    a.play();
  } catch (e) { /* 音频异常不影响玩法 */ }
}

/* ==================== 广告位（无痕激励视频） ====================
 * 唯一入口：3 次机会全部用光、出现「记忆崩解」时，弹层里多一个「看视频 · 再记一次」。
 * 特点：不打断关卡、不遮挡画面、不强制观看，不看的玩家完全感知不到广告存在。
 * 开通：抖音开放平台 → 变现能力 → 激励视频 → 新建广告位，把 adunit-xxxxxxxx 填到下面。
 * 未填 ID 时整个入口自动隐藏，游戏逻辑与内测体验不受任何影响。
 */
const AD_UNIT_ID = '';

const AD_ENABLED = !!(AD_UNIT_ID && T && T.createRewardedVideoAd);

let rewardedAd = null;
let adLoading = false;
let adBroken = false;    // 广告位报错（如 ID 无效）后本次会话不再出现入口
let adShowing = false;
let adRevives = 0;       // 本局通过看视频续命的次数（统计用）

function adUsable() {
  return AD_ENABLED && !adBroken;
}

function prepareAd() {
  if (!adUsable() || rewardedAd || adLoading) return;
  adLoading = true;
  try {
    rewardedAd = T.createRewardedVideoAd({ adUnitId: AD_UNIT_ID });
    rewardedAd.onError(function () {
      adBroken = true;
      adLoading = false;
      adShowing = false;
    });
    rewardedAd.onClose(function (res) {
      adShowing = false;
      const finished = !res || res.isEnded === undefined || res.isEnded;
      if (finished) reviveByAd();
      else toast('看完整段视频，才能续上这段记忆');
    });
    const lp = rewardedAd.load();
    if (lp && lp.then) {
      lp.then(function () { adLoading = false; }).catch(function () { adLoading = false; });
    } else {
      adLoading = false;
    }
  } catch (e) {
    rewardedAd = null;
    adLoading = false;
    adBroken = true;
  }
}

function showRewardedAd(retry) {
  if (!rewardedAd) {
    prepareAd();
    toast('广告正在加载，稍后再试');
    return;
  }
  adShowing = true;
  let p = null;
  try {
    p = rewardedAd.show();
  } catch (e) {
    adShowing = false;
    toast('广告播放失败，稍后再试');
    return;
  }
  if (p && p.catch) {
    p.catch(function () {
      adShowing = false;
      if (retry) { toast('广告还没准备好，稍后再试'); return; }
      try {
        const lp = rewardedAd.load();
        if (lp && lp.then) {
          lp.then(function () { showRewardedAd(true); }).catch(function () { toast('广告还没准备好，稍后再试'); });
        }
      } catch (e2) {
        toast('广告还没准备好，稍后再试');
      }
    });
  }
}

function tryAdRevive() {
  if (!adUsable()) { toast('广告位暂不可用'); return; }
  if (!rewardedAd) { prepareAd(); toast('广告正在加载，稍后再试'); return; }
  showRewardedAd(false);
}

// 看完广告：续 1 次机会，推理板和卡片顺序都保留（这是奖励）
function reviveByAd() {
  if (!overlay || overlay.type !== 'reset') return;
  adRevives++;
  chances = 1;
  overlay = null;
  playSfx('ok');
  toast('记忆续上了 · 还剩 1 次机会');
}

/* ==================== 存档 ==================== */
const SAVE_KEY = 'rift_save_v1';
let save = { unlocked: 0, stars: {}, sound: true };

function loadSave() {
  if (!T || !T.getStorageSync) return;
  try {
    const raw = T.getStorageSync(SAVE_KEY);
    if (raw && typeof raw === 'object') {
      save.unlocked = Math.max(0, Math.min(LEVELS.length - 1, raw.unlocked | 0));
      save.stars = raw.stars && typeof raw.stars === 'object' ? raw.stars : {};
      save.sound = raw.sound !== false;
    }
  } catch (e) { /* 忽略 */ }
}

function writeSave() {
  if (!T || !T.setStorageSync) return;
  try { T.setStorageSync(SAVE_KEY, save); } catch (e) { /* 忽略 */ }
}

function totalStars() {
  let n = 0;
  for (const k in save.stars) n += save.stars[k] | 0;
  return n;
}

/* ==================== 布局 ==================== */
const SAFE_BOTTOM = (sys.safeArea && sys.safeArea.bottom)
  ? Math.max(0, H - sys.safeArea.bottom)
  : 0;
const BOTTOM_PAD = SAFE_BOTTOM + 8;

const HUD_Y = SAFE_TOP + 10;
const BTN_SOUND = { x: 28, y: HUD_Y + 11, r: 13 };

const STORY_BOX = { x: 14, y: HUD_Y + 30, w: W - 28, h: 46 };
const GOAL_BOX = { x: 14, y: STORY_BOX.y + STORY_BOX.h + 8, w: W - 28, h: 54 };

const BTN_SUBMIT = { x: 14, y: H - 72 - BOTTOM_PAD, w: W - 28, h: 50 };
const PILL_Y = BTN_SUBMIT.y - 14 - 52;
const PILL_H = 52;
const BOARD_LABEL_Y = PILL_Y - 24;
const BTN_CLEAR = { x: W - 76, y: BOARD_LABEL_Y - 1, w: 62, h: 22 };

const LIST = {
  x: 0, y: GOAL_BOX.y + GOAL_BOX.h + 10, w: W,
  h: Math.max(80, BOARD_LABEL_Y - 12 - (GOAL_BOX.y + GOAL_BOX.h + 10))
};

const CARD_X = 14;
const CARD_W = W - 28;
const CARD_GAP = 8;

let storyLines = [];
let goalLines = [];

// 按当前关卡的文案动态量出剧情 / 判定条件区高度，避免文字被裁切
function layoutText() {
  const lv = level();
  const f = '11.5px ' + FONT;
  storyLines = wrapText(lv.story, STORY_BOX.w - 20, f).slice(0, 2);
  STORY_BOX.h = 20 + storyLines.length * 15 + 5;
  GOAL_BOX.y = STORY_BOX.y + STORY_BOX.h + 8;
  goalLines = wrapText(lv.goal, GOAL_BOX.w - 22, f).slice(0, 4);
  GOAL_BOX.h = 20 + goalLines.length * 15 + 5;
  LIST.y = GOAL_BOX.y + GOAL_BOX.h + 10;
  LIST.h = Math.max(80, BOARD_LABEL_Y - 12 - LIST.y);
}

/* ==================== 状态 ==================== */
const SCENE = { HOME: 0, PLAY: 1 };
let scene = SCENE.HOME;
let curIdx = 0;
let picked = [];
let excluded = {};
let chances = 3;
let cards = [];          // 本关打乱后的卡片顺序
let cardViews = [];      // 渲染用的卡片布局
let scrollY = 0;
let scrollMax = 0;
let listOffset = 0;
let overlay = null;      // { type:'clear'|'fail'|'reset', ... }
let shakeT = 0;
let toastText = '';
let toastT = 0;
let time = 0;
let touch = null;
let shards = [];

for (let i = 0; i < 8; i++) {
  shards.push({
    x: Math.random() * W,
    y: Math.random() * H,
    s: 16 + Math.random() * 46,
    a: Math.random() * Math.PI * 2,
    v: 0.08 + Math.random() * 0.18,
    vr: (Math.random() - 0.5) * 0.006,
    o: 0.02 + Math.random() * 0.05
  });
}

/* ==================== 工具 ==================== */
function rr(x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

function ease(t) { const p = 1 - t; return 1 - p * p * p; }

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function circleHit(x, y, cx, cy, r) {
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function wrapText(text, maxW, font) {
  if (!ctx) return [text];
  ctx.font = font;
  const lines = [];
  let cur = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\n') { lines.push(cur); cur = ''; continue; }
    const test = cur + ch;
    if (cur && ctx.measureText(test).width > maxW) { lines.push(cur); cur = ch; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}

function toast(txt) {
  toastText = txt;
  toastT = 1.6;
}

/* ==================== 关卡流程 ==================== */
function level() { return LEVELS[curIdx]; }

function initLevel(idx, keepChances) {
  curIdx = clamp(idx, 0, LEVELS.length - 1);
  const lv = level();
  cards = shuffle(lv.cards.slice());
  picked = [];
  excluded = {};
  if (!keepChances) chances = 3;
  scrollY = 0;
  overlay = null;
  layoutText();
  buildLayout();
}

function buildLayout() {
  const lv = level();
  const font = '13.5px ' + FONT;
  const textW = CARD_W - 16 - 44;
  cardViews = [];
  let y = 0;
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i];
    const lines = wrapText(c.t, textW, font);
    const h = Math.max(58, 26 + lines.length * 19);
    cardViews.push({ id: c.id, card: c, index: i, y: y, h: h, lines: lines });
    y += h + CARD_GAP;
  }
  const contentH = y - CARD_GAP;
  scrollMax = Math.max(0, contentH - LIST.h + 4);
  scrollY = clamp(scrollY, 0, scrollMax);
  listOffset = contentH + 4 < LIST.h ? Math.min(34, (LIST.h - contentH) / 2) : 0;
}

function pickCard(id) {
  const i = picked.indexOf(id);
  if (i >= 0) {
    picked.splice(i, 1);
    playSfx('back');
    return;
  }
  picked.push(id);
  playSfx('pick');
}

function clearBoard() {
  if (!picked.length) return;
  picked = [];
  playSfx('back');
}

function submit() {
  const lv = level();
  const ans = lv.answer;
  if (!picked.length) { toast('推理板上还什么都没有'); playSfx('back'); return; }

  const setOk = picked.length === ans.length && ans.every(function (id) { return picked.indexOf(id) >= 0; });
  if (setOk) {
    let orderOk = true;
    for (let i = 0; i < ans.length; i++) {
      if (picked[i] !== ans[i]) { orderOk = false; break; }
    }
    if (orderOk) { onClear(); return; }
  }

  chances--;
  playSfx('err');
  shakeT = 0.45;

  let extra = false, missing = false;
  for (let i = 0; i < picked.length; i++) if (ans.indexOf(picked[i]) < 0) extra = true;
  for (let i = 0; i < ans.length; i++) if (picked.indexOf(ans[i]) < 0) missing = true;

  let hint;
  if (!extra && !missing) hint = '碎片都是真的，但排列的次序不对。顺序本身就是一段记忆。';
  else if (extra && !missing) hint = '有虚假的记忆混进了推理板。真话卡不会自相矛盾。';
  else if (!extra && missing) hint = '你漏掉了真正发生过的事。有些碎片藏得很浅。';
  else hint = '既有遗漏，也有混进来的假货。先找出彼此冲突的两张卡。';

  if (chances <= 0) {
    overlay = { type: 'reset', hint: hint, t: 0 };
  } else {
    overlay = { type: 'fail', hint: hint, t: 0 };
  }
}

function onClear() {
  const lv = level();
  const stars = Math.max(1, chances);
  const old = save.stars[curIdx] | 0;
  if (stars > old) save.stars[curIdx] = stars;
  if (curIdx + 1 > save.unlocked && curIdx + 1 < LEVELS.length) save.unlocked = curIdx + 1;
  writeSave();
  playSfx('win');
  overlay = { type: 'clear', t: 0, stars: stars };
}

function nextLevel() {
  overlay = null;
  if (curIdx + 1 >= LEVELS.length) {
    scene = SCENE.HOME;
    return;
  }
  initLevel(curIdx + 1, false);
}

function restartLevel() {
  overlay = null;
  initLevel(curIdx, false);
}

function doReset() {
  overlay = null;
  initLevel(curIdx, false);
  toast('记忆已重构，卡片重新排列');
}

/* ==================== 渲染 ==================== */
function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, C.bg2);
  g.addColorStop(0.55, C.bg1);
  g.addColorStop(1, C.bg3);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 漂浮的记忆碎片
  ctx.save();
  for (let i = 0; i < shards.length; i++) {
    const s = shards[i];
    const x = s.x + Math.sin(time * s.v * 2 + i) * 14;
    const y = s.y - ((time * s.v * 12) % (H + 200)) + 100;
    ctx.save();
    ctx.translate(x, ((y % (H + 200)) + H + 200) % (H + 200) - 100);
    ctx.rotate(s.a + time * s.vr);
    ctx.globalAlpha = s.o * 2.2;
    ctx.fillStyle = i % 2 ? C.cyan : C.violet;
    ctx.beginPath();
    ctx.moveTo(0, -s.s * 0.5);
    ctx.lineTo(s.s * 0.45, s.s * 0.3);
    ctx.lineTo(-s.s * 0.35, s.s * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // 顶部柔光（用横向渐变淡出左右边缘，避免出现硬边光柱）
  const rg = ctx.createRadialGradient(W * 0.5, H * 0.1, 10, W * 0.5, H * 0.1, Math.max(W, H) * 0.62);
  rg.addColorStop(0, 'rgba(94,231,224,0.10)');
  rg.addColorStop(0.45, 'rgba(120,110,240,0.05)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);
}

function drawHeart(x, y, r, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, r * 0.75);
  ctx.bezierCurveTo(-r * 1.5, -r * 0.35, -r * 0.65, -r * 1.2, 0, -r * 0.35);
  ctx.bezierCurveTo(r * 0.65, -r * 1.2, r * 1.5, -r * 0.35, 0, r * 0.75);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = C.pink;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,139,203,0.32)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud() {
  // 音效开关
  ctx.save();
  ctx.beginPath();
  ctx.arc(BTN_SOUND.x, BTN_SOUND.y, BTN_SOUND.r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,175,255,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = soundOn ? C.cyan : C.faint;
  ctx.font = '13px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(soundOn ? '♪' : '×', BTN_SOUND.x, BTN_SOUND.y + 0.5);
  ctx.restore();

  // 关卡号
  const lv = level();
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '600 13px ' + FONT;
  ctx.fillStyle = C.text;
  ctx.fillText('碎片 ' + (curIdx + 1 < 10 ? '0' : '') + (curIdx + 1) + ' / ' + LEVELS.length, 50, BTN_SOUND.y);
  ctx.restore();

  // 机会
  const hx = W - 104 - 3 * 18 + 9;
  for (let i = 0; i < 3; i++) {
    drawHeart(hx + i * 18, BTN_SOUND.y + 1, 6, i < chances);
  }
}

function drawStoryAndGoal() {
  const lv = level();

  // 剧情
  ctx.save();
  rr(STORY_BOX.x, STORY_BOX.y, STORY_BOX.w, STORY_BOX.h, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,175,255,0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '11px ' + FONT;
  ctx.fillStyle = '#B9A6FF';
  ctx.fillText('「' + lv.title + '」 · ' + lv.tag, STORY_BOX.x + 10, STORY_BOX.y + 6);

  ctx.font = '11.5px ' + FONT;
  ctx.fillStyle = 'rgba(233,237,255,0.72)';
  for (let i = 0; i < storyLines.length; i++) {
    ctx.fillText(storyLines[i], STORY_BOX.x + 10, STORY_BOX.y + 22 + i * 15);
  }
  ctx.restore();

  // 目标
  ctx.save();
  rr(GOAL_BOX.x, GOAL_BOX.y, GOAL_BOX.w, GOAL_BOX.h, 10);
  const gg = ctx.createLinearGradient(GOAL_BOX.x, GOAL_BOX.y, GOAL_BOX.x + GOAL_BOX.w, GOAL_BOX.y);
  gg.addColorStop(0, 'rgba(94,231,224,0.12)');
  gg.addColorStop(1, 'rgba(167,139,250,0.08)');
  ctx.fillStyle = gg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(94,231,224,0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 左侧竖条
  ctx.fillStyle = C.cyan;
  ctx.fillRect(GOAL_BOX.x + 0.5, GOAL_BOX.y + 9, 2.5, GOAL_BOX.h - 18);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '10px ' + FONT;
  ctx.fillStyle = C.cyan;
  ctx.fillText('判定条件', GOAL_BOX.x + 11, GOAL_BOX.y + 5);

  ctx.font = '11.5px ' + FONT;
  ctx.fillStyle = C.text;
  for (let i = 0; i < goalLines.length; i++) {
    ctx.fillText(goalLines[i], GOAL_BOX.x + 11, GOAL_BOX.y + 21 + i * 15);
  }
  ctx.restore();
}

function drawCards() {
  ctx.save();
  ctx.beginPath();
  ctx.rect(LIST.x, LIST.y, LIST.w, LIST.h);
  ctx.clip();

  for (let i = 0; i < cardViews.length; i++) {
    const v = cardViews[i];
    const y = LIST.y + listOffset + v.y - scrollY;
    if (y > LIST.y + LIST.h + 20 || y + v.h < LIST.y - 20) continue;

    const isPicked = picked.indexOf(v.id) >= 0;
    const isExcluded = !!excluded[v.id];
    const order = isPicked ? picked.indexOf(v.id) + 1 : 0;

    ctx.save();
    ctx.globalAlpha = isExcluded ? 0.32 : 1;

    // 卡底
    rr(CARD_X, y, CARD_W, v.h, 12);
    const cg = ctx.createLinearGradient(CARD_X, y, CARD_X + CARD_W, y + v.h);
    if (isPicked) {
      cg.addColorStop(0, 'rgba(94,231,224,0.20)');
      cg.addColorStop(1, 'rgba(94,231,224,0.05)');
    } else {
      cg.addColorStop(0, 'rgba(255,255,255,0.065)');
      cg.addColorStop(1, 'rgba(255,255,255,0.028)');
    }
    ctx.fillStyle = cg;
    ctx.fill();

    ctx.strokeStyle = isPicked ? 'rgba(94,231,224,0.85)' : C.cardEdge;
    ctx.lineWidth = isPicked ? 1.6 : 1;
    ctx.stroke();

    // 左竖条
    ctx.fillStyle = isPicked ? C.cyan : 'rgba(167,139,250,0.45)';
    ctx.fillRect(CARD_X + 1, y + 12, 2.5, v.h - 24);

    // 折叠角（碎片感）
    ctx.beginPath();
    ctx.moveTo(CARD_X + CARD_W - 18, y);
    ctx.lineTo(CARD_X + CARD_W - 1, y);
    ctx.lineTo(CARD_X + CARD_W - 1, y + 17);
    ctx.closePath();
    ctx.fillStyle = isPicked ? 'rgba(94,231,224,0.22)' : 'rgba(167,139,250,0.12)';
    ctx.fill();

    // 序号徽标
    if (order > 0) {
      ctx.beginPath();
      ctx.arc(CARD_X + 20, y + 16, 9, 0, Math.PI * 2);
      ctx.fillStyle = C.cyan;
      ctx.fill();
      ctx.fillStyle = '#06121A';
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(order), CARD_X + 20, y + 16.5);
    }

    // 文本
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '13.5px ' + FONT;
    ctx.fillStyle = isPicked ? '#FFFFFF' : C.text;
    const textX = CARD_X + (order > 0 ? 34 : 16);
    const startY = y + v.h / 2 - ((v.lines.length - 1) * 19) / 2 + (order > 0 ? 7 : 0);
    for (let k = 0; k < v.lines.length; k++) {
      ctx.fillText(v.lines[k], textX, startY + k * 19);
    }

    if (isExcluded) {
      ctx.beginPath();
      ctx.moveTo(textX, startY);
      ctx.lineTo(textX + Math.min(160, ctx.measureText(v.lines[0] || '').width), startY);
      ctx.strokeStyle = C.bad;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // 排除按钮
    const bx = CARD_X + CARD_W - 24;
    const by = y + v.h / 2;
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fillStyle = isExcluded ? 'rgba(255,122,138,0.22)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = isExcluded ? 'rgba(255,122,138,0.6)' : 'rgba(255,255,255,0.13)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = isExcluded ? C.bad : 'rgba(233,237,255,0.5)';
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isExcluded ? '↺' : '✕', bx, by + 0.5);

    ctx.restore();
  }

  ctx.restore();

  // 上下渐隐，暗示还能继续滚动
  if (scrollY > 4) {
    const ftg = ctx.createLinearGradient(0, LIST.y, 0, LIST.y + 18);
    ftg.addColorStop(0, 'rgba(8,9,18,0.92)');
    ftg.addColorStop(1, 'rgba(8,9,18,0)');
    ctx.fillStyle = ftg;
    ctx.fillRect(LIST.x, LIST.y, LIST.w, 18);
  }
  if (scrollMax > 0 && scrollY < scrollMax - 2) {
    const fbg = ctx.createLinearGradient(0, LIST.y + LIST.h - 26, 0, LIST.y + LIST.h);
    fbg.addColorStop(0, 'rgba(8,9,18,0)');
    fbg.addColorStop(1, 'rgba(8,9,18,0.94)');
    ctx.fillStyle = fbg;
    ctx.fillRect(LIST.x, LIST.y + LIST.h - 26, LIST.w, 26);
  }

  // 滚动提示
  if (scrollMax > 0) {
    const p = scrollY / scrollMax;
    const barH = Math.max(30, LIST.h * (LIST.h / (LIST.h + scrollMax)));
    const barY = LIST.y + p * (LIST.h - barH);
    ctx.fillStyle = 'rgba(150,175,255,0.12)';
    rr(W - 5, LIST.y + 4, 2.5, LIST.h - 8, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(94,231,224,0.5)';
    rr(W - 5, barY, 2.5, barH, 2);
    ctx.fill();
  }
}

function drawBoard() {
  // 标题
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '600 11px ' + FONT;
  ctx.fillStyle = 'rgba(233,237,255,0.6)';
  ctx.fillText('推理板 · ' + picked.length + ' 块碎片', 16, BOARD_LABEL_Y + 9);

  // 清空
  if (picked.length) {
    rr(BTN_CLEAR.x, BTN_CLEAR.y, BTN_CLEAR.w, BTN_CLEAR.h, 11);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(233,237,255,0.72)';
    ctx.font = '11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('清空', BTN_CLEAR.x + BTN_CLEAR.w / 2, BTN_CLEAR.y + BTN_CLEAR.h / 2 + 0.5);
  }
  ctx.restore();

  // 板槽
  ctx.save();
  rr(14, PILL_Y, W - 28, PILL_H, 12);
  ctx.fillStyle = 'rgba(10,9,20,0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,175,255,0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (!picked.length) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '11.5px ' + FONT;
    ctx.fillStyle = 'rgba(233,237,255,0.3)';
    ctx.fillText('点击卡片拾取 · 按顺序拼出真相', W / 2, PILL_Y + PILL_H / 2);
  } else {
    const n = picked.length;
    const gap = n > 4 ? 5 : 7;
    const pw = Math.min(96, (W - 28 - 12 - (n - 1) * gap) / n);
    const totalW = n * pw + (n - 1) * gap;
    let px = 14 + (W - 28 - totalW) / 2;
    for (let i = 0; i < n; i++) {
      const id = picked[i];
      let text = '';
      for (let k = 0; k < cards.length; k++) {
        if (cards[k].id === id) { text = cards[k].t; break; }
      }
      const ph = PILL_H - 10;
      const ptop = PILL_Y + 5;
      rr(px, ptop, pw, ph, 8);
      const pg = ctx.createLinearGradient(px, PILL_Y, px + pw, PILL_Y + ph);
      pg.addColorStop(0, 'rgba(94,231,224,0.26)');
      pg.addColorStop(1, 'rgba(167,139,250,0.14)');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(94,231,224,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 序号
      ctx.beginPath();
      ctx.arc(px + 10, ptop + 10, 7, 0, Math.PI * 2);
      ctx.fillStyle = C.cyan;
      ctx.fill();
      ctx.fillStyle = '#06121A';
      ctx.font = 'bold 9px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), px + 10, ptop + 10.5);

      // 文案（最多两行，垂直居中）
      const label = wrapText(text, pw - 10, '9px ' + FONT).slice(0, 2);
      ctx.textAlign = 'center';
      ctx.font = '9px ' + FONT;
      ctx.fillStyle = '#FFFFFF';
      if (label.length === 1) {
        ctx.fillText(label[0], px + pw / 2, ptop + 27);
      } else {
        ctx.fillText(label[0], px + pw / 2, ptop + 21);
        ctx.fillText(label[1], px + pw / 2, ptop + 32);
      }
      px += pw + gap;
    }
  }
  ctx.restore();

  // 提交按钮
  ctx.save();
  const canGo = picked.length > 0;
  rr(BTN_SUBMIT.x, BTN_SUBMIT.y, BTN_SUBMIT.w, BTN_SUBMIT.h, 14);
  const sg = ctx.createLinearGradient(BTN_SUBMIT.x, BTN_SUBMIT.y, BTN_SUBMIT.x + BTN_SUBMIT.w, BTN_SUBMIT.y + BTN_SUBMIT.h);
  if (canGo) {
    sg.addColorStop(0, '#5EE7E0');
    sg.addColorStop(1, '#8FB8FF');
  } else {
    sg.addColorStop(0, 'rgba(255,255,255,0.10)');
    sg.addColorStop(1, 'rgba(255,255,255,0.06)');
  }
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.fillStyle = canGo ? '#05131A' : 'rgba(233,237,255,0.35)';
  ctx.font = '600 15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('提交判定', W / 2, BTN_SUBMIT.y + BTN_SUBMIT.h / 2 + 0.5);
  ctx.restore();
}

function drawToast() {
  if (toastT <= 0) return;
  const a = Math.min(1, toastT * 2.2);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = '12px ' + FONT;
  const tw = ctx.measureText(toastText).width + 28;
  const tx = (W - tw) / 2;
  const ty = LIST.y + 12;
  rr(tx, ty, tw, 32, 16);
  ctx.fillStyle = 'rgba(12,16,30,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(94,231,224,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = C.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(toastText, W / 2, ty + 16.5);
  ctx.restore();
}

// 弹层布局：绘制与点击共用，保证命中区域一致
function overlayLayout() {
  const type = overlay.type;
  const hasAd = type === 'reset' && adUsable();
  const boxH = type === 'clear' ? 330 : (type === 'reset' ? (hasAd ? 300 : 250) : 260);
  const boxY = (H - boxH) / 2 - 20;
  const main = { x: 40, y: boxY + boxH - 62, w: W - 80, h: 46 };
  const ad = hasAd ? { x: 40, y: main.y - 58, w: W - 80, h: 46 } : null;
  return { type: type, hasAd: hasAd, boxH: boxH, boxY: boxY, main: main, ad: ad };
}

function drawOverlay() {
  if (!overlay) return;
  const p = ease(clamp(overlay.t / 0.32, 0, 1));
  ctx.save();
  ctx.fillStyle = 'rgba(4,4,10,' + (0.72 * p) + ')';
  ctx.fillRect(0, 0, W, H);

  const L = overlayLayout();
  const isClear = overlay.type === 'clear';
  const isReset = overlay.type === 'reset';
  const boxH = L.boxH;
  const boxY = L.boxY - 20 * (1 - p);

  ctx.globalAlpha = p;
  rr(20, boxY, W - 40, boxH, 18);
  const bg = ctx.createLinearGradient(20, boxY, W - 20, boxY + boxH);
  bg.addColorStop(0, 'rgba(24,22,48,0.98)');
  bg.addColorStop(1, 'rgba(12,14,28,0.98)');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = isClear ? 'rgba(107,232,168,0.55)' : 'rgba(255,122,138,0.5)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (isClear) {
    ctx.font = '600 19px ' + FONT;
    ctx.fillStyle = C.good;
    ctx.fillText('记忆已还原', W / 2, boxY + 36);
    ctx.font = '11px ' + FONT;
    ctx.fillStyle = 'rgba(233,237,255,0.5)';
    ctx.fillText(level().title, W / 2, boxY + 58);

    // 星星
    for (let i = 0; i < 3; i++) {
      const on = i < (overlay.stars || 1);
      ctx.save();
      ctx.translate(W / 2 + (i - 1) * 30, boxY + 88);
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const rr2 = k % 2 === 0 ? 11 : 4.6;
        const ang = (Math.PI * k) / 5 - Math.PI / 2;
        const px2 = Math.cos(ang) * rr2;
        const py2 = Math.sin(ang) * rr2;
        if (k === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
      }
      ctx.closePath();
      ctx.fillStyle = on ? '#FFD479' : 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.restore();
    }

    // 真相文本
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = 'rgba(233,237,255,0.86)';
    const tl = wrapText(level().truth, W - 90, '12px ' + FONT);
    ctx.textAlign = 'left';
    for (let i = 0; i < tl.length; i++) {
      ctx.fillText(tl[i], 45, boxY + 128 + i * 19);
    }

    // 下一关按钮
    const bx = L.main.x, bw = L.main.w, by = boxY + (L.main.y - L.boxY), bh = L.main.h;
    rr(bx, by, bw, bh, 14);
    const g2 = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    g2.addColorStop(0, '#5EE7E0');
    g2.addColorStop(1, '#8FB8FF');
    ctx.fillStyle = g2;
    ctx.fill();
    ctx.fillStyle = '#05131A';
    ctx.font = '600 15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(curIdx + 1 >= LEVELS.length ? '回到裂痕入口' : '下一段记忆', W / 2, by + bh / 2 + 0.5);
  } else {
    ctx.font = '600 19px ' + FONT;
    ctx.fillStyle = C.bad;
    ctx.fillText(isReset ? '记忆崩解' : '记忆错乱', W / 2, boxY + 38);
    ctx.font = '11px ' + FONT;
    ctx.fillStyle = 'rgba(233,237,255,0.5)';
    ctx.fillText(isReset ? '机会已耗尽 · 本段记忆需要重组' : '剩余机会 ' + chances + ' / 3', W / 2, boxY + 62);

    // 方向提示
    const hl = wrapText(overlay.hint, W - 104, '12px ' + FONT);
    const hLines = Math.min(3, hl.length);
    const hintH = 38 + hLines * 18;
    rr(38, boxY + 82, W - 76, hintH, 12);
    ctx.fillStyle = 'rgba(255,198,109,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,198,109,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '11px ' + FONT;
    ctx.fillStyle = C.warn;
    ctx.fillText('方向提示', 52, boxY + 101);
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = 'rgba(233,237,255,0.86)';
    for (let i = 0; i < hLines; i++) {
      ctx.fillText(hl[i], 52, boxY + 121 + i * 18);
    }

    // 无痕广告入口（仅"记忆崩解"时出现，未配置广告位则不占位）
    if (L.ad) {
      const ax = L.ad.x, aw = L.ad.w, ay = boxY + (L.ad.y - L.boxY), ah = L.ad.h;
      rr(ax, ay, aw, ah, 14);
      const ag = ctx.createLinearGradient(ax, ay, ax + aw, ay + ah);
      ag.addColorStop(0, 'rgba(255,198,109,0.22)');
      ag.addColorStop(1, 'rgba(255,140,190,0.14)');
      ctx.fillStyle = ag;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,198,109,0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFDCA6';
      ctx.font = '600 14px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('▶  看视频 · 再记一次', ax + aw / 2, ay + ah / 2 - 5);
      ctx.font = '9.5px ' + FONT;
      ctx.fillStyle = 'rgba(255,220,166,0.55)';
      ctx.fillText('看完广告，推理板和卡片顺序原地保留', ax + aw / 2, ay + ah - 11);
    }

    const bx = L.main.x, bw = L.main.w, by = boxY + (L.main.y - L.boxY), bh = L.main.h;
    rr(bx, by, bw, bh, 14);
    ctx.fillStyle = isReset ? 'rgba(94,231,224,0.16)' : 'rgba(255,255,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = isReset ? 'rgba(94,231,224,0.55)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = isReset ? C.cyan : C.text;
    ctx.font = '600 15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(isReset ? '重新开始这一段' : '调整推理板', W / 2, by + bh / 2 + 0.5);
  }

  ctx.restore();
}

function drawHome() {
  drawBackground();

  const cx = W / 2;
  const ty = H * 0.26;

  // 标题
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 裂痕装饰
  ctx.strokeStyle = 'rgba(94,231,224,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 70, ty - 54);
  ctx.lineTo(cx - 18, ty - 30);
  ctx.lineTo(cx - 34, ty + 6);
  ctx.lineTo(cx + 22, ty + 26);
  ctx.lineTo(cx + 62, ty + 58);
  ctx.stroke();

  ctx.font = '700 34px ' + FONT;
  const tg = ctx.createLinearGradient(cx - 80, ty, cx + 80, ty);
  tg.addColorStop(0, C.cyan);
  tg.addColorStop(1, C.violet);
  ctx.fillStyle = tg;
  ctx.fillText('记忆裂痕', cx, ty);

  ctx.font = '12px ' + FONT;
  ctx.fillStyle = 'rgba(233,237,255,0.5)';
  ctx.fillText('你记得的，不一定是真的', cx, ty + 36);

  // 分隔
  ctx.strokeStyle = 'rgba(150,175,255,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 60, ty + 58);
  ctx.lineTo(cx + 60, ty + 58);
  ctx.stroke();

  // 进度
  const done = Object.keys(save.stars).length;
  ctx.font = '11.5px ' + FONT;
  ctx.fillStyle = 'rgba(233,237,255,0.45)';
  ctx.fillText('已还原 ' + done + ' / ' + LEVELS.length + ' 段记忆 · 共 ' + totalStars() + ' 星', cx, ty + 82);
  ctx.restore();

  // 玩法说明
  const infoY = H * 0.44;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const rows = [
    ['✓', C.good, '真线索', '必须全部选上'],
    ['✕', C.bad, '谎言卡', '整条都是假的'],
    ['!', C.warn, '半伪卡', '一半真一半假，最危险']
  ];
  for (let i = 0; i < rows.length; i++) {
    const y = infoY + i * 30;
    ctx.beginPath();
    ctx.arc(52, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = rows[i][1];
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = rows[i][1];
    ctx.font = 'bold 10px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(rows[i][0], 52, y + 0.5);

    ctx.textAlign = 'left';
    ctx.font = '12.5px ' + FONT;
    ctx.fillStyle = C.text;
    ctx.fillText(rows[i][2], 70, y);
    ctx.font = '11px ' + FONT;
    ctx.fillStyle = 'rgba(233,237,255,0.42)';
    ctx.fillText(rows[i][3], 148, y);
  }
  ctx.restore();

  // 三步玩法示意
  const stepsCy = Math.max(infoY + 124, Math.min(H * 0.665, HOME_BTN.y - 66));
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 分隔线
  ctx.strokeStyle = 'rgba(150,175,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(40, stepsCy - 52);
  ctx.lineTo(W - 40, stepsCy - 52);
  ctx.stroke();

  ctx.font = '11px ' + FONT;
  ctx.fillStyle = 'rgba(233,237,255,0.4)';
  ctx.fillText('每关 3 次机会 · 记错一次扣一次', W / 2, stepsCy - 30);

  const steps = ['拾取卡片', '排好顺序', '提交判定'];
  const cellW = (W - 50) / 3;
  for (let i = 0; i < 3; i++) {
    const cx = 25 + cellW * i + cellW / 2;
    ctx.beginPath();
    ctx.arc(cx, stepsCy, 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(94,231,224,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(94,231,224,0.42)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = C.cyan;
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText(String(i + 1), cx, stepsCy + 0.5);

    ctx.fillStyle = 'rgba(233,237,255,0.6)';
    ctx.font = '10.5px ' + FONT;
    ctx.fillText(steps[i], cx, stepsCy + 28);

    if (i < 2) {
      ctx.fillStyle = 'rgba(233,237,255,0.2)';
      ctx.font = '15px ' + FONT;
      ctx.fillText('›', cx + cellW / 2, stepsCy - 2);
    }
  }
  ctx.restore();

  // 主按钮
  const bx = HOME_BTN.x, bw = HOME_BTN.w, by = HOME_BTN.y, bh = HOME_BTN.h;
  ctx.save();
  rr(bx, by, bw, bh, 16);
  const g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  g.addColorStop(0, '#5EE7E0');
  g.addColorStop(1, '#8FB8FF');
  ctx.fillStyle = g;
  ctx.fill();

  // 扫光
  const sp = (time * 0.5) % 1;
  ctx.save();
  rr(bx, by, bw, bh, 16);
  ctx.clip();
  const lg = ctx.createLinearGradient(bx + sp * bw - 60, by, bx + sp * bw + 60, by + bh);
  lg.addColorStop(0, 'rgba(255,255,255,0)');
  lg.addColorStop(0.5, 'rgba(255,255,255,0.28)');
  lg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(bx, by, bw, bh);
  ctx.restore();

  ctx.fillStyle = '#05131A';
  ctx.font = '600 16px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    !!save.stars[LEVELS.length - 1] ? '重新回溯' : (done > 0 ? '继续回溯' : '进入裂痕'),
    W / 2, by + bh / 2 + 0.5
  );
  ctx.restore();

  // 音效开关
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '11px ' + FONT;
  ctx.fillStyle = 'rgba(233,237,255,0.35)';
  ctx.fillText(soundOn ? '♪ 音效开' : '× 音效关', W / 2, HOME_SOUND.y + 11);
  ctx.restore();
}

function render() {
  if (!ctx) return;
  if (scene === SCENE.HOME) {
    drawHome();
    return;
  }

  const sx = shakeT > 0 ? (Math.random() - 0.5) * 8 * shakeT : 0;
  ctx.save();
  ctx.translate(sx, 0);
  drawBackground();
  drawHud();
  drawStoryAndGoal();
  drawCards();
  drawBoard();
  ctx.restore();
  drawToast();
  drawOverlay();
}

/* ==================== 交互 ==================== */
const HOME_BTN = { x: 30, y: H - 148 - BOTTOM_PAD, w: W - 60, h: 52 };
const HOME_SOUND = { x: W / 2 - 40, y: H - 148 - BOTTOM_PAD + 52 + 14, w: 80, h: 24 };

function onTap(x, y) {
  if (adShowing) return;
  if (scene === SCENE.HOME) {
    if (inside(x, y, HOME_BTN)) {
      playSfx('tap');
      const allDone = !!save.stars[LEVELS.length - 1];
      const start = allDone ? 0 : clamp(save.unlocked, 0, LEVELS.length - 1);
      initLevel(start, false);
      scene = SCENE.PLAY;
      return;
    }
    if (inside(x, y, HOME_SOUND)) {
      soundOn = !soundOn;
      save.sound = soundOn;
      writeSave();
      playSfx('tap');
      return;
    }
    return;
  }

  // 弹层优先
  if (overlay) {
    const L = overlayLayout();
    if (L.ad && inside(x, y, L.ad)) {
      playSfx('tap');
      tryAdRevive();
      return;
    }
    if (inside(x, y, L.main)) {
      if (L.type === 'clear') { playSfx('tap'); nextLevel(); }
      else if (L.type === 'reset') { playSfx('tap'); doReset(); }
      else { playSfx('back'); overlay = null; }
      return;
    }
    return;
  }

  // 音效
  if (circleHit(x, y, BTN_SOUND.x, BTN_SOUND.y, BTN_SOUND.r + 6)) {
    soundOn = !soundOn;
    save.sound = soundOn;
    writeSave();
    playSfx('tap');
    return;
  }

  // 提交
  if (inside(x, y, BTN_SUBMIT)) {
    submit();
    return;
  }

  // 清空
  if (picked.length && inside(x, y, BTN_CLEAR)) {
    clearBoard();
    return;
  }

  // 推理板芯片：点击移除
  if (picked.length && y >= PILL_Y && y <= PILL_Y + PILL_H) {
    const n = picked.length;
    const gap = n > 4 ? 5 : 7;
    const pw = Math.min(96, (W - 28 - 12 - (n - 1) * gap) / n);
    const totalW = n * pw + (n - 1) * gap;
    const startX = 14 + (W - 28 - totalW) / 2;
    for (let i = 0; i < n; i++) {
      const px = startX + i * (pw + gap);
      if (x >= px && x <= px + pw) {
        picked.splice(i, 1);
        playSfx('back');
        return;
      }
    }
    return;
  }

  // 卡片区
  if (y >= LIST.y && y <= LIST.y + LIST.h) {
    const localY = y - LIST.y - listOffset + scrollY;
    for (let i = 0; i < cardViews.length; i++) {
      const v = cardViews[i];
      if (localY >= v.y && localY <= v.y + v.h) {
        // 排除按钮
        const bx = CARD_X + CARD_W - 24;
        const byC = LIST.y + listOffset + v.y - scrollY + v.h / 2;
        if (circleHit(x, y, bx, byC, 15)) {
          const pi = picked.indexOf(v.id);
          if (pi >= 0) picked.splice(pi, 1);
          if (excluded[v.id]) delete excluded[v.id];
          else excluded[v.id] = true;
          playSfx('back');
          return;
        }
        if (excluded[v.id]) delete excluded[v.id];
        pickCard(v.id);
        return;
      }
    }
  }
}

function onDrag(y) {
  if (overlay || scene !== SCENE.PLAY) return;
  if (y >= LIST.y - 20 && y <= LIST.y + LIST.h + 20) {
    scrollY = clamp(scrollY - dragDy, 0, scrollMax);
  }
}

let dragDy = 0;

/* ==================== 事件绑定 ==================== */
let lastTouchY = 0;
let dragMode = false;
let tapX = 0, tapY = 0;

function bindEvents() {
  if (!T || !T.onTouchStart) return;

  T.onTouchStart(function (e) {
    const t = e.touches && e.touches[0];
    if (!t) return;
    tapX = t.clientX;
    tapY = t.clientY;
    lastTouchY = t.clientY;
    dragMode = false;
  });

  T.onTouchMove(function (e) {
    const t = e.touches && e.touches[0];
    if (!t) return;
    dragDy = t.clientY - lastTouchY;
    if (Math.abs(t.clientY - tapY) > 8) dragMode = true;
    if (dragMode) onDrag(t.clientY);
    lastTouchY = t.clientY;
  });

  T.onTouchEnd(function (e) {
    const t = (e.changedTouches && e.changedTouches[0]) || null;
    const x = t ? t.clientX : tapX;
    const y = t ? t.clientY : tapY;
    if (!dragMode) onTap(x, y);
    dragMode = false;
  });

  T.onTouchCancel(function () { dragMode = false; });
}

/* ==================== 主循环 ==================== */
let last = 0;
function loop(ts) {
  const now = ts || 0;
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
  last = now;
  time += dt;

  if (overlay) overlay.t += dt;
  if (shakeT > 0) shakeT = Math.max(0, shakeT - dt * 1.6);
  if (toastT > 0) toastT -= dt;

  render();
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(loop);
}

/* ==================== 启动 ==================== */
function boot() {
  loadSave();
  soundOn = save.sound !== false;
  initLevel(clamp(save.unlocked, 0, LEVELS.length - 1), false);
  scene = SCENE.HOME;
  bindEvents();
  prepareAd();   // 预加载激励视频（未配置广告位时为空操作）

  // 调试探针（只读）
  if (T) {
    T.__riftDebug = function () {
      return {
        scene: scene,
        idx: curIdx,
        id: LEVELS[curIdx].id,
        title: LEVELS[curIdx].title,
        chances: chances,
        picked: picked.slice(),
        excluded: Object.keys(excluded),
        answer: LEVELS[curIdx].answer.slice(),
        overlay: overlay ? overlay.type : null,
        hint: overlay ? overlay.hint : '',
        overlayButtons: overlay ? (function () {
          const L = overlayLayout();
          return {
            mainY: L.main.y + L.main.h / 2,
            adY: L.ad ? L.ad.y + L.ad.h / 2 : null
          };
        })() : null,
        ad: { enabled: AD_ENABLED, usable: adUsable(), ready: !!rewardedAd, revives: adRevives },
        unlocked: save.unlocked,
        stars: save.stars,
        scrollY: scrollY,
        scrollMax: scrollMax,
        listY: LIST.y,
        listH: LIST.h,
        layout: {
          listY: LIST.y,
          listH: LIST.h,
          pillY: PILL_Y,
          clearY: BTN_CLEAR.y + BTN_CLEAR.h / 2,
          submitY: BTN_SUBMIT.y + BTN_SUBMIT.h / 2,
          homeY: HOME_BTN.y + HOME_BTN.h / 2,
          safeBottom: SAFE_BOTTOM
        },
        cards: cardViews.map(function (v) {
          const top = LIST.y + listOffset + v.y - scrollY;
          return { id: v.id, t: v.card.t, k: v.card.k, y: top, h: v.h, exY: top + v.h / 2, exX: CARD_X + CARD_W - 24 };
        }),
        submitY: BTN_SUBMIT.y + BTN_SUBMIT.h / 2
      };
    };
    // 测试用：直接跳关
    T.__riftGoto = function (i) {
      scene = SCENE.PLAY;
      overlay = null;
      initLevel(i, false);
    };
  }

  if (T && T.onShow) T.onShow(function () { last = 0; });

  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(loop);
  else setInterval(function () { loop(Date.now()); }, 16);
}

boot();
