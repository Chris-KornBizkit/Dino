'use strict';
/* 음악과 효과음 재생. 소리 파일은 audio/*.js 에 있으며 필요한 곡만 그때 불러온다 */
var AUD = window.AUD || {};
const Snd = {
  ctx: null, on: true, music: true, mood: 'village', cur: null, bufs: new Map(), pos: {}, busy: '', fail: {},
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => { }); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { this.ctx = new A(); } catch (e) { return; }
    const c = this.ctx; this.out = c.createDynamicsCompressor(); this.out.threshold.value = -12; this.out.ratio.value = 4; this.out.connect(c.destination); this.fxg = c.createGain(); this.fxg.gain.value = .8; this.fxg.connect(this.out); this.mg = c.createGain(); this.mg.gain.value = .5; this.mg.connect(this.out);
    this.load('sfx').then(b => { this.sfx = b; }).catch(e => console.warn('[audio]', e)); this.timer = setInterval(() => this.tick(), 200); this.tick();
  },
  /** 소리 파일(script)을 붙여 읽고 디코딩한다 */
  async load(k) {
    if (!AUD[k]) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `audio/${k}.js`; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); no(new Error('소리 파일 없음: ' + k)); }; document.head.append(s); });
    const b = atob(AUD[k]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, d = k === 'sfx' ? this.ctx : new O(2, 1, 32000); return new Promise((ok, no) => { const p = d.decodeAudioData(a.buffer, ok, no); if (p && p.catch) p.catch(no); });
  },
  play(n, vol = 1, rate = 1) { if (!this.ctx || !this.on || !this.sfx || document.hidden) return; const i = AUD.idx[n === 'skill' ? 'cast' : n]; if (!i) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.sfx; s.playbackRate.value = rate * (n === 'step' || n === 'hit' || n === 'stomp' ? rand(.88, 1.12) : 1); g.gain.value = vol; s.connect(g); g.connect(this.fxg); s.start(0, i[0], i[1]); s.onended = () => { s.disconnect(); g.disconnect(); }; },
  stopCur(f = 1.1) { const q = this.cur; if (!q) return; this.cur = null; const c = this.ctx, t = c.currentTime; this.pos[q.k] = (t - q.t0) % q.len; q.g.gain.cancelScheduledValues(t); q.g.gain.setValueAtTime(q.g.gain.value, t); q.g.gain.linearRampToValueAtTime(0, t + f); setTimeout(() => { for (const s of q.src) try { s.stop(); s.disconnect(); } catch (e) { } q.g.disconnect(); }, f * 1000 + 200); },
  /** 곡 끝의 여운이 다음 반복의 시작과 겹치도록 이어 붙여 끊김 없이 반복한다 */
  tick() {
    const c = this.ctx; if (!c) return; if (!this.on2()) { this.stopCur(.3); return; } const k = this.mood, q = this.cur;
    if (q && q.k === k) { if (c.currentTime > q.next - 1) { this.loop(q, q.next, 0); q.next += q.len; if (q.src.length > 3) q.src.shift(); } return; }
    if (this.busy === k || this.fail[k] > 2) return; const b = this.bufs.get(k); if (!b) { this.busy = k; this.load(k).then(b => { this.bufs.set(k, b); for (const x of this.bufs.keys()) if (this.bufs.size > 2 && x !== k && x !== 'battle') this.bufs.delete(x); }).catch(e => { this.fail[k] = (this.fail[k] || 0) + 1; console.warn('[audio]', e); }).then(() => { this.busy = ''; }); return; }
    this.stopCur(); const g = c.createGain(), len = AUD['len_' + k] || b.duration, off = k === 'battle' ? 0 : (this.pos[k] || 0), t = c.currentTime + .06; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (k === 'battle' ? .15 : 1.4)); g.connect(this.mg); const n = this.cur = { k, g, len, src: [], buf: b, t0: t - off, next: t - off + len }; this.loop(n, t, off);
  },
  on2() { return this.music && !document.hidden; },
  loop(q, t, off) { const s = this.ctx.createBufferSource(); s.buffer = q.buf; s.connect(q.g); s.start(t, off); q.src.push(s); }
};
