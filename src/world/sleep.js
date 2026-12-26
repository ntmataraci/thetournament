import { WING, F1 } from './layout.js';
import { DAYS, hhmm } from '../core/clock.js';
import { playerRooms } from './guests.js';
import './sleep.css';

export const WAKE = 6; // uyanma saati
const DARK = .9, HOLD = 1.3; // kararma ve karanlıkta bekleme (sn)
// Oyuncunun odalarındaki yataklar; ölçüler rooms.js'teki çarpışma kutusuyla aynı
export const BEDS = [...playerRooms].map(no => { const x = WING.x0 + (no % 100 - 1) * WING.roomW; return { no, x, y: no >= 200 ? F1 : 0, x0: x + .22, x1: x + 2.3, z0: 3.23, z1: 5.07 }; });

export function bedNear({ pos: p, yaw, fly, seat, swim }) {
  if (fly || seat || swim) return;
  return BEDS.find(b => {
    if (Math.abs(p.y - b.y) > .6 || p.x < b.x || p.x > b.x + WING.roomW) return false; // yan odadan duvar arkası sayılmaz
    if (Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.z0 - p.z, 0, p.z - b.z1)) > .9) return false;
    const dx = (b.x0 + b.x1) / 2 - p.x, dz = (b.z0 + b.z1) / 2 - p.z;
    return -(dx * Math.sin(yaw) + dz * Math.cos(yaw)) > .4 * Math.hypot(dx, dz);
  });
}
// Bir sonraki 06:00'nın günü
export const wakeDay = minutes => DAYS[Math.floor((minutes - WAKE * 60) / 1440 + 1) % 7];

export function createSleep(player, clock) {
  const panel = document.createElement('section'), night = document.createElement('div');
  panel.id = 'sleep'; night.id = 'night'; panel.hidden = night.hidden = true; document.body.append(night, panel);
  let bed = null, t = -1, woke = false;
  function cancel() { if (t >= 0) return; bed = null; panel.hidden = true; }
  function sleep() { if (!bed || t >= 0) return; panel.hidden = true; night.hidden = false; night.textContent = ''; night.style.opacity = 0; t = 0; woke = false; }
  panel.onclick = e => { const a = e.target.closest('button')?.dataset.act; if (a === 'sleep') sleep(); else if (a) cancel(); };
  return {
    get active() { return !!bed; },
    near: () => bedNear(player), cancel,
    open() {
      bed = bedNear(player); if (!bed) return;
      player.keys.clear(); player.vel.set(0, 0, 0);
      panel.innerHTML = `<h2>Uyumak ister misin?</h2><p>${wakeDay(clock.minutes)} ${hhmm(WAKE)}’da uyanırsın. Turnuva sen uyurken de sürer.</p>
        <button data-act="sleep">E · Sonraki gün</button><button data-act="no">X · Vazgeç</button>`;
      panel.hidden = false;
    },
    key(code) { if (code === 'KeyE' || code === 'Enter') sleep(); else if (code === 'KeyX' || code === 'Escape') cancel(); },
    update(dt) {
      if (t < 0) return; t += dt;
      if (!woke && t >= DARK) {
        woke = true; clock.normal(); clock.skipTo(WAKE); night.textContent = clock.text;
        player.teleport({ x: bed.x1 + .45, y: bed.y, z: 4.6, yaw: Math.PI }); // yatağın yanında, denize dönük
      }
      night.style.opacity = t < DARK ? t / DARK : Math.max(0, Math.min(1, (2 * DARK + HOLD - t) / DARK));
      if (t >= 2 * DARK + HOLD) { t = -1; bed = null; night.hidden = true; }
    },
  };
}
