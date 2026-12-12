// 生成《记忆裂痕》轻量音效：22050Hz / 16bit / mono WAV
const fs = require('fs');
const path = require('path');

const SR = 22050;
const OUT = path.join(__dirname, '..', 'audio');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const clamp = v => Math.max(-1, Math.min(1, v));

function writeWav(name, samples) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const v = clamp(samples[i]);
    buf.writeInt16LE(Math.round(v * 32000), 44 + i * 2);
  }
  fs.writeFileSync(path.join(OUT, name), buf);
  console.log(name, (n / SR * 1000).toFixed(0) + 'ms', (buf.length / 1024).toFixed(1) + 'KB');
}

function env(t, dur, a, d, s, r, sus) {
  // 简易 ADSR
  if (t < a) return t / a;
  if (t < a + d) return 1 - (1 - sus) * ((t - a) / d);
  if (t < dur - r) return sus;
  return Math.max(0, sus * (1 - (t - (dur - r)) / r));
}

function bell(t, freq, amp, decay) {
  // 钟形：基频 + 泛音，指数衰减
  const e = Math.exp(-t * decay);
  return amp * e * (
    Math.sin(2 * Math.PI * freq * t) * 1 +
    Math.sin(2 * Math.PI * freq * 2.01 * t) * 0.32 +
    Math.sin(2 * Math.PI * freq * 3.02 * t) * 0.14
  );
}

/* 1. tap：极短清脆点击 */
(() => {
  const dur = 0.07, n = Math.floor(SR * dur), out = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const e = Math.exp(-t * 70);
    out[i] = 0.42 * e * (Math.sin(2 * Math.PI * 1320 * t) + 0.4 * Math.sin(2 * Math.PI * 2640 * t));
  }
  writeWav('tap.wav', out);
})();

/* 2. pick：拾取，向上滑音 */
(() => {
  const dur = 0.13, n = Math.floor(SR * dur), out = new Array(n).fill(0);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, p = t / dur;
    const f = 480 + 680 * p * p;
    ph += 2 * Math.PI * f / SR;
    const e = Math.sin(Math.PI * Math.min(1, p * 1.15)) ** 0.7;
    out[i] = 0.30 * e * (Math.sin(ph) + 0.22 * Math.sin(ph * 2));
  }
  writeWav('pick.wav', out);
})();

/* 3. back：移出，向下滑音 */
(() => {
  const dur = 0.12, n = Math.floor(SR * dur), out = new Array(n).fill(0);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, p = t / dur;
    const f = 820 - 420 * p * p;
    ph += 2 * Math.PI * f / SR;
    const e = Math.exp(-p * 3.4);
    out[i] = 0.26 * e * (Math.sin(ph) + 0.18 * Math.sin(ph * 2));
  }
  writeWav('back.wav', out);
})();

/* 4. ok：判定通过的正反馈 */
(() => {
  const dur = 0.7, n = Math.floor(SR * dur), out = new Array(n).fill(0);
  const notes = [[0, 880], [0.10, 1174.66]];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let v = 0;
    notes.forEach(([st, f]) => { if (t >= st) v += bell(t - st, f, 0.26, 5.2); });
    out[i] = v;
  }
  writeWav('ok.wav', out);
})();

/* 5. err：记忆错乱，低频不安 */
(() => {
  const dur = 0.5, n = Math.floor(SR * dur), out = new Array(n).fill(0);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, p = t / dur;
    const vib = Math.sin(2 * Math.PI * 7.5 * t) * 10;
    const f = 232 - 78 * p + vib;
    ph += 2 * Math.PI * f / SR;
    const e = Math.exp(-p * 2.2) * Math.min(1, p * 40);
    const sq = Math.sin(ph) > 0 ? 1 : -1;
    out[i] = 0.16 * e * (Math.sin(ph) * 0.8 + sq * 0.22 + Math.sin(ph * 1.5) * 0.12);
  }
  writeWav('err.wav', out);
})();

/* 6. win：通关琶音 */
(() => {
  const dur = 1.15, n = Math.floor(SR * dur), out = new Array(n).fill(0);
  const notes = [[0, 523.25], [0.11, 659.25], [0.22, 783.99], [0.34, 1046.5]];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let v = 0;
    notes.forEach(([st, f]) => { if (t >= st) v += bell(t - st, f, 0.20, 3.4); });
    out[i] = v * 0.9;
  }
  writeWav('win.wav', out);
})();

console.log('done');
