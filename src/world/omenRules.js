import { LOBBY } from './layout.js';

// Finali sezdiren ipuçlarının kuralları ve sözleri (çizimsiz kısım)
export const DOOR = { x: -11.2, z: .4, w: .95, h: 2.1, cx: -10.725 };       // lobide, merdivenin altındaki demir kapı
export const WALL = { x: 11.88, y: 1.86, z: 4.4, step: .8 };                // kazananlar duvarı
export const PHOTOS = [ // [yıl, ad, çalışanın kimliği, resim]
  ['2018', 'Kenan', 'barmen', 'kenan'], ['2020', 'Nevin', 'kasiyer', 'nevin'], ['2021', 'Derya', 'lobi', 'derya'], ['2023', 'Rüya', 'karsilama', 'ruya'],
  ['2024', 'Selim', 'bar-misafiri', null], ['2025', 'Tuna', 'plaj-barmeni', 'tuna'], ['BU HAFTA', '', null, null],
];
export const photoZ = i => WALL.z + (i - (PHOTOS.length - 1) / 2) * WALL.step;
export const caption = i => { const [year, name, , img] = PHOTOS[i]; return !name ? 'Bu haftanın kazananı · Çerçeve hazır, içi boş' : `Haftanın kazananı ${year} · ${name}${img ? '' : ' · Fotoğrafı sökülmüş'}`; };

export const dayOf = m => Math.floor(m / 1440), late = m => m % 1440 >= 23 * 60 || m % 1440 < 5 * 60;
export const inLobby = p => Math.abs(p.y) < 1 && p.x > LOBBY.x0 && p.x < LOBBY.x1 && p.z > LOBBY.z0 && p.z < LOBBY.z1;
// Dördüncü günden sonra gece yarısı kapı aralık durur; o gece bir kez yaklaşınca kapanır
export const ajar = (m, slammed) => dayOf(m) >= 3 && m % 1440 < 5 * 60 && dayOf(m) !== slammed;
// Vuruşların duyulduğu geceyi izleyen gün resepsiyondakinin çizmeleri lekelidir (heard: o günün sırası, -1 hiç)
export const morning = m => dayOf(m + 60), stained = (m, heard) => heard >= 0 && m >= heard * 1440 + 5 * 60 && m < (heard + 1) * 1440 + 60;
export const BOOTS = 'Çizmelerinde kurumuş kırmızı lekeler var', ASK_BOOTS = ['Çizmenizdeki lekeler… kan mı?', 'Vişne suyu. Kahvaltıda döküldü. (Ayağını tezgâhın arkasına çeker.) Bu otelde çok vişne suyu dökülür.'];
export const ASK_POLICE = ['Polisler ne istiyordu?', 'Rutin bir ziyaret. Pazartesi yine gelecekler. Siz pazar akşamını düşünün.'];
export const RATTLE = ['Kilitli. Demir buz gibi.', 'Kilitli. Anahtar deliğinden nem ve pas kokusu geliyor.', 'Kilitli. Kapının bu yüzünde sürgü var, öbür yüzünde tırnak izi olmalı.'];

// Yakınlaştığın çalışanın ağzından kaçanlar: ilki 4. günden, ikincisi 6. günden sonra
export const SLIPS = {
  lobi: ['Kazanana bir kâğıt imzalatıyorlar. Ben okumadan imzalamıştım. …Pardon, dalmışım. Bir isteğiniz mi vardı?', 'Pazar akşamına taksi isteyen çok olur. Hiç çağırmadım. Hiç gerek kalmadı.'],
  barmen: ['O hafta ben kazandım, biliyor musun? Ertesi sabah önlüğüm hazırdı. Tam bedenime göre.', 'Kazanırsan kutlamam, kusura bakma. Kaybedersen de bir limonata koyarım. Elimden o kadarı geliyor.'],
  'bar-misafiri': ['O hafta Selim kazanmıştı. Ne çok sevinmiştik. Fotoğrafını duvardan kim söktü, bilmiyorum.', 'Papyonunu hiç çıkarttırmadılar canım. Denize bile onunla girdi.'],
  kasiyer: ['On bir taksit kaldı. Geçen yıl da on birdi. Hesap hatası değil, denetledim.', 'Giriş defterini ben tutuyorum. Çıkış sütunu hep boş. Kasa denk, ama defter hiç denk gelmiyor.'],
  karsilama: ['Uçağa binemedim demiştim ya… Havaalanına da varamadım. Yol hep otele çıkıyor.', 'Keşke kazanmasaydım. …Şey, masalar sağda, umutlar solda. İyi eğlenceler.'],
  'plaj-barmeni': ['Geçen yıl ben kazandım! Kızımın odasını yapacaktım o parayla. “Önce sezonu bitir” dediler.', 'Valizim hâlâ kapının yanında. Sezon bitince gideceğim. Sezon bir bitsin…'],
};
export const slipFor = (id, minutes, trust, said) => { const i = said + 1; return SLIPS[id]?.[i] && dayOf(minutes) >= [3, 5][i] && trust >= [1, 2][i] ? i : -1; };

// Duvardaki fotoğrafa baktıktan sonra sorulabilen soru ve cevabı
export const ASK_PHOTO = {
  lobi: ['Duvardaki fotoğraf siz misiniz?', 'Benziyor, değil mi? Herkes öyle söylüyor. (Gülümsemesi bir saniye fazla sürer.)'],
  barmen: ['Duvardaki kazanan sen misin?', '…Eski bir fotoğraf. O adam hâlâ gidebileceğini sanıyordu.'],
  'bar-misafiri': ['Duvardaki Selim, sizin Selim mi?', 'Çerçevesini her hafta silerim. İçi boş bile olsa.'],
  kasiyer: ['Duvardaki kazanan siz misiniz?', 'Olasılık on altıda birdi. O gün şanslı olduğumu düşünmüştüm. Buyurun, sıradaki.'],
  karsilama: ['Duvardaki kazanan sen misin?', 'O elbise benimdi! Valizimle birlikte aşağıya indirdiler. Yani… depoya.'],
  'plaj-barmeni': ['Duvardaki kazanan sen misin?', 'Evet! O şapkayı çok severdim. Yanındaki boş çerçeveyi de yeni sildim, haberin olsun.'],
};
export const ASK_NOISE = ['Geceleri yerden ses geliyor…', ['Eski borular.', 'Eski borular, efendim. Gece soğuyunca vururlar. Üç kez, durup üç kez.', '(Sesini alçaltır.) Lütfen o kapıya vurmayın. Vurunca cevap verebileceklerini sanıyorlar.']];
