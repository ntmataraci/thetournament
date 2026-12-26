import { START } from './clock.js';

const SLOT = 'maviKoy.kayit.v1';

export function createCheckpoint(store = localStorage, number = 1) {
  if (![1, 2, 3].includes(number)) throw new RangeError('Geçersiz kayıt yuvası');
  const key = number === 1 ? SLOT : SLOT + '.' + number;
  const occupied = () => store.getItem(key) !== null;
  function read() {
    const raw = store.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const { pose, minutes, cash, chips, league, matches, open, date } = data;
    if (![pose.x, pose.y, pose.z, pose.yaw, pose.pitch, minutes, cash, chips, date].every(Number.isFinite)
        || minutes < START || cash < 0 || chips < 0 || !Number.isInteger(league.seed)
        || !Array.isArray(open) || !matches || !Object.values(matches).every(Array.isArray)) {
      throw new Error('Geçersiz kayıt');
    }
    return data;
  }

  function save(player, doors, clock, wallet, saves) {
    saves.save();
    const { x, y, z } = player.seat ? player.standing : player.pos;
    const { yaw, pitch, fly } = player;
    store.setItem(key, JSON.stringify({
      date: Date.now(), label: clock.text, minutes: clock.minutes,
      pose: { x, y, z, yaw, pitch, fly },
      open: doors.flatMap((door, i) => door.open ? [i] : []),
      cash: wallet.cash, chips: wallet.chips,
      league: JSON.parse(store.getItem('turnuva')),
      matches: JSON.parse(store.getItem('maclar')),
    }));
  }

  // Modüller yeniden kurulmadan önce otomatik kayıtları birlikte geri yükle.
  function restore(data) {
    const { cash, chips, minutes, league, matches } = data;
    const values = { cuzdan: { cash, chips }, zaman: minutes, turnuva: league, maclar: matches };
    const previous = new Map();
    try {
      for (const [key, value] of Object.entries(values)) {
        const old = store.getItem(key);
        store.setItem(key, JSON.stringify(value));
        previous.set(key, old);
      }
    } catch (error) {
      for (const [key, old] of [...previous].reverse()) {
        if (old === null) store.removeItem(key);
        else store.setItem(key, old);
      }
      throw error;
    }
  }
  return { read, save, restore, occupied };
}
