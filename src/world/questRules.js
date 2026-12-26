import { F1 } from './layout.js';

// Oyuncuya yol gösteren görevler (çizimsiz kısım). Aynı anda tek görev görünür.
// at: hedef; [x, y, z] ya da canlı hedefin adı ('blackjack' masası, 'bed', 'npc:lobi', 'guest' en yakın misafir)
// done(c): c = { where, swim, dive, game, sport, carom, cashier, talk, drink, seat, parasail, sleep, organ, heard, day, red, ... }
const LOBBY = [2, 0, -5], CASHIER = [-15.4, 0, -7.7], BAR = [9.5, 0, 41.3], STAGE = [-9.5, 0, 41], SEA = [0, -1, 82], DINING = [-24, F1, -3], WALL = [9.4, 0, 4.4], DOOR = [-10.7, 0, -1], DESK = [7.3, 0, -5], PIER = [37.1, -.5, 84], GOLF = [-27, 0, 40], TENNIS = [41, 0, 31], TERRACE = [-33.5, F1, 6.5], ORGAN = [-20, .45, 42.4], ROOMS = [16, 0, -1.2], POOL = [6, 0, 16];
const SEEN = ['Havuz', 'Gazino', 'Kumsal', 'Çim bahçe', 'Yemek salonu', 'Deniz terası & bar', 'Bahçe barı', 'Gösteri sahnesi', 'Tenis kortu', 'Mini golf'];
const dining = c => c.where === 'Yemek salonu' || c.where === 'Deniz terası & bar';
const q = (id, day, from, to, title, tip, at, done, more) => ({ id, day, from, to, title, tip, at, done, gift: 10, ...more });

export const QUESTS = [
  // Pazartesi: oteli tanı
  q('gez', 0, 7, 9.7, 'Saat 10:00’a kadar oteli gez', 'Dört ayrı yere uğra: havuz, gazino, kumsal, yemek salonu…', null, c => c.places.size >= 4, { count: c => `${Math.min(4, c.places.size)}/4`, first: true }),
  q('kahvalti', 0, 7, 10, 'Üst katta kahvaltı var', 'Yemek salonunda bir sandalyeye otur (E).', DINING, c => dining(c) && c.seat),
  q('toplan', 0, 9.7, 10, 'Lobiye dön', '10:00’da herkes toplanıyor. Geç kalma.', LOBBY, () => false, { first: true, gift: 0 }), // saat gelince kendiliğinden kapanır
  q('cip', 0, 10, 19, 'Kasadan çip al', 'Gazinodaki kart masaları çiple oynanır. Kasaya yaklaş, E’ye bas.', CASHIER, c => c.chips >= 50),
  q('blackjack', 0, 10, 24, 'Blackjack oyna', 'Gazinoda bir masaya yaklaş ve E’ye bas.', 'blackjack', c => c.game === 'blackjack', { gift: 20 }),
  q('yuz', 0, 10, 19, 'Denizde yüz', 'Kumsaldan suya gir. C’yi basılı tutarsan dalarsın.', SEA, c => c.sea),
  q('tanis', 0, 10, 23, 'Bir misafirle tanış', 'Birine yaklaş, ona bak ve Q’ya bas.', 'guest', c => c.talk?.startsWith('guest-')),
  q('yemek', 0, 19, 21.2, 'Akşam yemeğine çık', 'Herkes üst katta. Bir masaya otur, konuşulanları dinle.', DINING, c => dining(c) && c.seat),
  q('gosteri', 0, 21, 23.6, 'Bahçedeki gösteriyi izle', 'Dansçılar 21:00–00:00 arası sahnede.', STAGE, c => c.where === 'Gösteri sahnesi'),
  // Salı
  q('ayna', 1, 7, 11, 'Sabah denizine gir', 'Sabah denizi en sakin hâlinde.', SEA, c => c.sea),
  q('duvar', 1, 8, 20, 'Kazananlar duvarına bak', 'Lobide, kanepenin üstünde. Tanıdık biri var mı?', WALL, c => c.photos > 0),
  q('domino', 1, 9, 24, 'Domino oyna', 'İlk taş her zaman en büyük çift.', 'domino', c => c.game === 'domino', { gift: 20 }),
  q('parasail', 1, 9, 18.8, 'Paraşütle denizin üstünde uç', 'İskelenin ucunda E’ye bas. Ücretsiz.', PIER, c => c.parasail, { gift: 20 }),
  q('icki', 1, 12, 24, 'Bahçe barında bir şey iç', 'B menüyü açar, H yudumlatır.', BAR, c => c.drink),
  q('bilardo', 1, 10, 24, 'Üç top bilardo oyna', 'Masa lobide. V ile bir misafiri davet edebilirsin.', [-6.85, 0, .4], c => c.carom, { gift: 20 }),
  q('gece', 1, 23, 24, 'Gece lobide biraz bekle', 'Herkes yatınca otel başka türlü ses çıkarır.', LOBBY, c => c.heard >= 0),
  // Çarşamba
  q('havuz', 2, 8, 12, 'Havuzda serinle', 'Öğleye kadar kalabalık olmaz.', POOL, c => c.pool),
  q('tavla', 2, 9, 24, 'Tavla oyna', 'Gazinoda, pencere tarafında.', 'tavla', c => c.game === 'tavla', { gift: 20 }),
  q('polis', 2, 12, 14, 'Lobide iki polis var', 'Resepsiyona yaklaş, ne sorduklarını dinle.', DESK, c => c.police === 1, { first: true, gift: 20, when: c => !c.police }),
  q('sor', 2, 12.5, 22, 'Derya’ya polisleri sor', 'Resepsiyondaki görevliyle Q ile konuş.', 'npc:lobi', c => c.talk === 'lobi', { when: c => c.police === 1 }),
  q('golf', 2, 10, 20, 'Mini golf oyna', 'Altı delik. Boşluk’u basılı tutup bırak.', GOLF, c => c.sport === 'Mini golf', { gift: 20 }),
  q('teras', 2, 17, 21, 'Gün batımını terastan izle', 'Üst katta, Mavi Bar’ın önünde.', TERRACE, c => c.where === 'Deniz terası & bar'),
  q('telefon', 2, 0, 4.5, 'Resepsiyonda telefon çalıyor', 'Bu saatte orada kimse yok.', [10.2, 0, -4.8], c => c.calls > 0, { first: true, when: c => c.ring }),
  // Perşembe
  q('cizme', 3, 8, 22, 'Derya’nın çizmelerine bak', 'Tezgâhın arkasına geç ya da yemeğe çıkarken yakala.', 'npc:lobi', c => c.red, { when: c => c.heard === c.day, gift: 20 }),
  q('poker', 3, 10, 24, 'Texas Hold’em oyna', 'Finalistlerin masası ortadaki platformda.', 'poker', c => c.game === 'poker', { gift: 20 }),
  q('tenis', 3, 9, 20, 'Tenis kortuna çık', 'Sol tık düz, sağ tık ters vuruş.', TENNIS, c => c.sport === 'Tenis', { gift: 20 }),
  q('dertles', 3, 10, 23, 'Biriyle dertleş', 'Konuşurken 5’e bas. Yakınlaştıkça daha çok anlatırlar.', 'guest', c => c.stories > c.storiesAt),
  q('sahne', 3, 21, 23.8, 'Bu geceki gösteriye yetiş', 'Sahne 21:00’de açılıyor, gece yarısı kapanıyor.', STAGE, c => c.where === 'Gösteri sahnesi'),
  q('kapi', 3, 0, 4.8, 'Merdivenin altındaki kapı aralık', 'Demir kapı bu saatte kilitli olmalıydı.', DOOR, c => c.slammed === c.day, { first: true, gift: 20 }),
  // Cuma
  q('bora', 4, 13, 18, 'Bora’nın bavulu lobide', 'Gidiyor muydu? Yanına uğra.', 'npc:guest-102', c => c.talk === 'guest-102' || c.asides.has(3)),
  q('sira', 4, 8, 24, 'Sıralamana bak', 'L liderlik tablosunu açar. İki gün kaldı.', null, c => c.league, { gift: 0 }),
  q('org', 4, 10, 23, 'Bahçedeki orgu çal', 'Sahnenin üstünde. Dilediğin tuşa bas.', ORGAN, c => c.organ),
  q('dal', 4, 9, 19, 'Denizin dibine dal', 'Kıyıdan açıl, C’yi basılı tut. Dipte bir şeyler var.', [8, -1, 88], c => c.sea && c.dive > 1.2, { gift: 20 }),
  q('yen', 4, 10, 24, 'Bir misafiri yen', 'Masanın yanında V’ye bas, rakibini seç.', null, c => c.wins > c.winsAt, { gift: 20 }),
  // Cumartesi
  q('uniforma', 5, 8, 24, 'Resepsiyonda katlanmış bir şey var', 'Yakasındaki kâğıdı oku.', [5.5, 0, -4.9], c => c.look === 'uniforma'),
  q('bavul', 5, 9, 24, 'Bora’nın bavulunu bul', 'Dün pencerenin önündeydi.', DOOR, c => c.look === 'bavul'),
  q('ucus2', 5, 9, 18.8, 'Oteli bir de yukarıdan gör', 'Paraşütten yola bak. Nereye gidiyor?', PIER, c => c.parasail),
  q('yen2', 5, 10, 24, 'Liderle arayı kapat', 'Bir misafiri daha yen. V ile davet et.', null, c => c.wins > c.winsAt, { gift: 20 }),
  q('koridor', 5, 0, 4.8, 'Odana dön', 'Koridorda kimse yok. Yavaş yürü.', ROOMS, c => c.where.startsWith('Oda koridoru'), { gift: 0 }),
  // Pazar
  q('plaka', 6, 8, 20.6, 'Boş çerçevenin plakasını oku', 'Bu sabah kazımışlar.', WALL, c => c.photo === 6),
  q('sonyuz', 6, 9, 18, 'Son kez denize gir', 'Akşama kadar vaktin var.', SEA, c => c.sea),
  q('veda', 6, 10, 20.6, 'En sevdiğin misafirle konuş', 'Belki bir daha fırsat olmaz.', 'guest', c => c.talk?.startsWith('guest-')),
  q('yen3', 6, 9, 20.5, 'Son maçını oyna', 'Saat 21:00’de hesap kapanıyor.', null, c => c.wins > c.winsAt, { gift: 20 }),
  q('son', 6, 20.5, 21, 'Lobiye gel', 'Saat 21:00’e az kaldı. Herkes bekleniyor.', LOBBY, () => false, { first: true, gift: 0 }),
];
// Her gün geçerli olanlar; listedekiler bitince boşluk kalmaz
const nightly = [
  q('sofra', null, 7, 10.3, 'Kahvaltıya in', 'Üst katta. Masada kimin eksik olduğuna bak.', DINING, c => dining(c) && c.seat),
  q('uyu', null, 23, 24, 'Odana git ve uyu', 'Yatağa yaklaş, E’ye bas. Sabah 06:00’da kalkarsın.', 'bed', c => c.sleep, { gift: 0 }),
  q('uyu', null, 0, 5.5, 'Uyku vakti geçti', 'Yatağına git. Ya da gitme.', 'bed', c => c.sleep, { gift: 0 }),
  q('gunaydin', null, 5.5, 7, 'Güneş doğuyor, kumsala in', 'Otelin en sessiz saati.', [0, -.5, 66], c => c.where === 'Kumsal', { gift: 0 }),
];
const LAST = q('para', null, 0, 24, 'Paranı artır', 'Bir misafiri yen: masada V ile davet et. Her galibiyet 50 $.', null, () => false, { gift: 0, endless: true, count: c => c.gap > 0 ? `Lidere ${c.gap.toLocaleString('tr-TR')} $` : 'Öndesin' });

export const keyOf = (quest, day) => quest.day === null ? quest.id + ':' + day : quest.id;
const open = (x, c) => (x.day === null || x.day === c.day) && c.hour >= x.from && c.hour < x.to && (!x.when || x.when(c));
// Sıradaki görev: önce kaçırılmayacak olan, sonra elde olan, sonra listedeki ilk açık görev
export function pick(c, done, current = null) {
  const free = [...QUESTS, ...nightly].filter(x => !done.has(keyOf(x, c.day)) && open(x, c)), urgent = free.find(x => x.first);
  if (urgent) return urgent; if (current && free.includes(current)) return current;
  const late = c.hour >= 23 || c.hour < 7; return (late && free.find(x => x.day === c.day)) || (late && free[0]) || free[0] || LAST;
}
// Hedefin yönü (derece; 0 tam karşı, + sağ), uzaklığı ve kat farkı
export function bearing(p, yaw, [x, y, z]) {
  const dx = x - p.x, dz = z - p.z, ahead = -dx * Math.sin(yaw) - dz * Math.cos(yaw), right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  return { angle: Math.atan2(right, ahead) * 180 / Math.PI, far: Math.hypot(dx, dz), floor: Math.abs(y - p.y) < 2.2 ? 0 : Math.sign(y - p.y) };
}
export const visited = where => SEEN.includes(where);
