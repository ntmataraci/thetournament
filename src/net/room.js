// Oda kuralları. Bağlantının kendisi (PeerJS) dışarıda; burada yalnız kim kime ne diyebilir belli olur.
// Yıldız düzeni: herkes oda sahibine ('h') bağlanır, sahibi iletileri dağıtır ve göndereni damgalar.
export const VERSION = 1, MAX = 8, SILENT = 20000;
const FROM_HOST = new Set(['time', 'table', 'final', 'open']);                    // yalnız oda sahibinden
const RELAY = new Set(['state', 'chat', 'door', 'invite', 'answer', 'duel']); // misafirden misafire geçebilenler
const UP = new Set(['purse', 'deal']);                                       // yalnız oda sahibine
export const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 16) || 'Oyuncu';
export const cleanLook = n => Number.isInteger(n) && n >= 0 && n < 5 ? n : 0;
const person = p => ({ name: cleanName(p?.name), look: cleanLook(p?.look) });

export class Room {
  constructor(me, host, now = () => Date.now()) {
    this.me = person(me); this.host = host; this.now = now; this.id = host ? 'h' : null; this.players = new Map(); this.links = new Map(); this.on = {}; this.next = 1; this.closed = false;
  }
  emit(type, ...a) { this.on[type]?.(...a); }
  names() { return new Set([this.me.name, ...[...this.players.values()].map(p => p.name)]); }
  // ---- oda sahibi
  accept(link) {
    let id = null; link.seen = this.now();
    link.onmessage = m => {
      if (this.closed || !m || typeof m !== 'object') return; link.seen = this.now();
      if (!id) {
        if (m.t !== 'hello') return;
        const no = m.v !== VERSION ? 'version' : this.players.size + 1 >= MAX ? 'full' : null; if (no) { link.send({ t: 'sorry', why: no }); return; }
        const p = person(m), base = p.name; for (let i = 2; this.names().has(p.name); i++) p.name = base.slice(0, 13) + ' ' + i;
        id = 'p' + this.next++; link.send({ t: 'welcome', id, name: p.name, players: [['h', this.me], ...this.players] });
        this.players.set(id, p); this.links.set(id, link); this.spread({ t: 'join', id, ...p }, id); this.emit('join', id, p); return;
      }
      if (m.t === 'bye') { link.onclose(); return; }
      if (UP.has(m.t)) { this.emit(m.t, { ...m, from: id }); return; }
      if (!RELAY.has(m.t)) return; const out = { ...m, from: id };
      if (m.to && m.to !== 'h') { this.links.get(m.to)?.send(out); return; }
      if (!m.to) this.spread(out, id); this.emit(m.t, out);
    };
    link.onclose = () => { if (!id) return; const gone = id; id = null; this.drop(gone); };
  }
  spread(m, but) { for (const [id, l] of this.links) if (id !== but) l.send(m); }
  drop(id) { const p = this.players.get(id); if (!p) return; this.players.delete(id); const l = this.links.get(id); this.links.delete(id); l?.close(); this.spread({ t: 'left', id }); this.emit('left', id, p); }
  // ---- misafir
  attach(link) {
    this.link = link; link.seen = this.now();
    link.onmessage = m => {
      if (this.closed || !m || typeof m !== 'object') return; link.seen = this.now();
      if (m.t === 'welcome' && !this.id) { this.id = String(m.id); this.me.name = cleanName(m.name); for (const [id, p] of m.players ?? []) this.players.set(String(id), person(p)); this.emit('ready'); return; }
      if (m.t === 'sorry') { this.end(m.why === 'full' ? 'full' : 'version'); return; }
      if (!this.id) return;
      if (m.t === 'join') { const p = person(m); this.players.set(String(m.id), p); this.emit('join', String(m.id), p); return; }
      if (m.t === 'left') { const p = this.players.get(m.id); this.players.delete(m.id); if (p) this.emit('left', m.id, p); return; }
      if (m.t === 'ping') return; if (m.t === 'bye') { this.end('host'); return; }
      if (m.from ? RELAY.has(m.t) && this.players.has(m.from) : RELAY.has(m.t) || FROM_HOST.has(m.t)) this.emit(m.t, { ...m, from: m.from ?? 'h' }); // damgasız ileti sahibindendir
    };
    link.onclose = () => this.end('host');
    link.send({ t: 'hello', v: VERSION, ...this.me });
  }
  // ---- ortak
  send(m) { if (this.closed) return; if (!this.host) this.link?.send(m); else if (m.to) this.links.get(m.to)?.send(m); else this.spread(m); }
  tick() { // birkaç saniyede bir: yaşıyorum de, sesi çıkmayanı düşür
    if (this.closed) return; const t = this.now();
    if (this.host) { this.spread({ t: 'ping' }); for (const [id, l] of [...this.links]) if (t - l.seen > SILENT) this.drop(id); }
    else if (this.link) { if (this.id) this.link.send({ t: 'ping' }); if (t - this.link.seen > SILENT) this.end('host'); }
  }
  end(why = 'me') { if (this.closed) return; if (why === 'me') this.host ? this.spread({ t: 'bye' }) : this.link?.send({ t: 'bye' }); this.closed = true; this.emit('end', why); const all = [...this.links.values(), this.link]; setTimeout(() => all.forEach(l => l?.close()), 150); }
}
