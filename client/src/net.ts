// WebSocket client: reconnect with seat token, clock sync, snapshot buffer for interpolation.
import { decodeFrame, type SquadView, type HitView } from '../../shared/protocol';

type Handler = (m: any) => void;
export interface Frame { time: number; at: number; squads: Map<number, SquadView>; hits: HitView[] }
export class Net {
  ws: WebSocket | null = null; handlers: Handler[] = []; frames: Frame[] = []; open = false;
  offset = 0; haveOffset = false; rtt = 0.1; tries = 0; want: any = null; closedByUs = false;
  room = ''; token = ''; bytesIn = 0; bytesWindow: number[] = [];
  connect() {
    this.closedByUs = false;
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.binaryType = 'arraybuffer'; this.ws = ws;
    ws.onopen = () => { this.open = true; this.tries = 0; if (this.want) this.send(this.want); this.emit({ t: 'net', up: true }); };
    ws.onclose = () => { this.open = false; this.emit({ t: 'net', up: false }); if (!this.closedByUs) setTimeout(() => this.reconnect(), Math.min(4000, 300 * 2 ** this.tries++) * (0.7 + Math.random() * 0.6)); };
    ws.onmessage = (e) => {
      const now = performance.now() / 1000;
      if (typeof e.data !== 'string') {
        this.bytesIn += (e.data as ArrayBuffer).byteLength;
        const f = decodeFrame(e.data); if (!f) return;
        // smooth clock: offset maps local time to server time
        const off = f.time - now;
        if (!this.haveOffset || Math.abs(off - this.offset) > 1) { this.offset = off; this.haveOffset = true; } else this.offset += (off - this.offset) * (off > this.offset ? 0.05 : 0.3);
        this.frames.push({ time: f.time, at: now, squads: new Map(f.squads.map(s => [s.id, s])), hits: f.hits });
        if (this.frames.length > 40) this.frames.splice(0, this.frames.length - 40);
        if (f.hits.length) this.emit({ t: 'hits', hits: f.hits });
        return;
      }
      this.bytesIn += e.data.length;
      const m = JSON.parse(e.data);
      if (m.t === 'joined') { this.room = m.code; this.token = m.token; try { localStorage.setItem('warhost.seat.' + m.code, m.token); localStorage.setItem('warhost.lastRoom', m.code); } catch {} }
      if (m.t === 'pong') this.rtt = this.rtt * 0.8 + (performance.now() / 1000 - m.ct) * 0.2;
      this.emit(m);
    };
  }
  reconnect() {
    if (this.room) { let tok = ''; try { tok = localStorage.getItem('warhost.seat.' + this.room) || ''; } catch {} this.want = { t: 'join', code: this.room, token: tok, name: '' }; }
    this.connect();
  }
  send(m: any) { if (this.ws && this.open) this.ws.send(JSON.stringify(m)); else if (m.t !== 'cmd' && m.t !== 'ping') this.want = m; }
  cmd(c: any) { this.send({ t: 'cmd', c }); }
  on(h: Handler) { this.handlers.push(h); }
  emit(m: any) { for (const h of this.handlers) h(m); }
  serverNow() { return performance.now() / 1000 + this.offset; }
  // interpolated squads ~100 ms behind (adaptive with rtt jitter)
  view(delay = 0.1): { squads: SquadView[]; time: number } {
    const t = this.serverNow() - delay, F = this.frames;
    if (!F.length) return { squads: [], time: t };
    let i = F.length - 1; while (i > 0 && F[i - 1].time > t) i--;
    const b = F[i], a = F[Math.max(0, i - 1)];
    if (a === b || t >= b.time) return { squads: [...b.squads.values()], time: b.time };
    const k = Math.max(0, Math.min(1, (t - a.time) / (b.time - a.time || 1)));
    const out: SquadView[] = [];
    for (const s of b.squads.values()) {
      const p = a.squads.get(s.id);
      if (p && Math.hypot(p.x - s.x, p.y - s.y) < 80) out.push({ ...s, x: p.x + (s.x - p.x) * k, y: p.y + (s.y - p.y) * k });
      else out.push(s);
    }
    return { squads: out, time: t };
  }
  reset() { this.frames = []; this.haveOffset = false; }
  leave() { this.send({ t: 'leave' }); this.room = ''; this.want = null; try { localStorage.removeItem('warhost.lastRoom'); } catch {} }
}
