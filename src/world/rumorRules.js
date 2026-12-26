// Olayların misafirlere yansıması (çizimsiz kısım). ctx: { day, minutes, heard, police }; police: 0 daha gelmedi, 1 görüldü, 2 kaçırıldı
const next = (m, from) => m >= from && m < from + 1440;
export const EVENTS = { // "Nasılsın?" sorusuna o gün verilen cevaplar
  boots: { on: c => c.heard === c.day, say: { 'guest-208': 'Resepsiyondakinin çizmelerini gördün mü? Vişne böyle kurumaz. Dokuz yıl baktım, bilirim.', 'guest-108': 'Vişneyle her gün çalışırım. Leke mor kalır, kahverengiye dönmez. Neden kimse sormuyor?', 'guest-107': 'Çizme. Üç leke solda, beş leke sağda. Defterime “vişne” diye yazdım, tırnak içinde.' } },
  police: { on: c => c.police && next(c.minutes, 2 * 1440 + 12.5 * 60), say: { 'guest-103': 'Polisler isimleri tek tek okudular. On altı isim. Biri benim terzimdi.', kasiyer: 'Çıkış defterini sordular mı? …Yok, merak ettim yalnızca. Kasa denk.', barmen: 'İki kahve koydum, içmediler. Doğru yapmışlar.', 'guest-104': 'Polis geldi, gitti. Beş dakika bile sürmedi. Normal mi bu?', 'guest-106': 'Arama izni için beş gün bekleyen polis görmedim. Biri hamleyi önceden biliyor.' } },
  knocks: { on: c => c.heard === c.day, say: { 'guest-201': 'Parmak uçlarım hâlâ titriyor. Üç vuruş, es, üç vuruş. Boru tempo tutmaz.', 'guest-203': 'Aralıkları ölçtüm. Hep aynı. Isınan bir borunun saati olmaz.', 'guest-102': 'Batan teknede, içeride kalan da böyle vurur kaptan.', 'guest-205': 'Dün gece alkış sandım. Kalkıp selam verdim. Karanlığa.' } },
};
export function rumor(id, ctx) { for (const e of Object.values(EVENTS)) if (e.say[id] && e.on(ctx)) return e.say[id]; return ''; }

// Yanından geçerken kendiliğinden söylenenler: [gün, saatten, saate, kim, söz, koşul]
export const ASIDES = [
  [1, 8, 22, 'guest-201', 'Dün gece masaya ben vurmadım. Zaten masadan da gelmiyordu.'],
  [2, 14.2, 22, 'guest-103', 'Görüşmeyi kaçırdınız. İki polis, on altı isim. Hiçbirini alkışlamadılar.', c => c.police === 2],
  [3, 8, 22, 'guest-208', 'Bu sabah kuş sesi yok. Bir tane bile.'],
  [4, 9, 22, 'guest-102', 'Sabah bavulumu alıp çıktım kaptan. Hep düz yürüdüm. Yol yine buraya çıktı.'],
  [4, 9, 22, 'karsilama', 'Bora Bey’i kapıda karşıladım. Giderken de ben karşılamıştım.'],
  [5, 9, 22, 'guest-107', 'Son sayfası kopuk kitap vardı ya. Kopan sayfayı bugün lobide buldum. Boş.'],
  [5, 9, 22, 'guest-103', 'Biri omuz ölçülerimi sordu. Kostüm için sandım. Garson yakasıymış.'],
  [6, 8, 20.5, 'lobi', 'Bugün çıkış yapan yok. Hiç olmadı zaten.'],
  [6, 8, 20.5, 'guest-101', 'Filmi yıkattım. Son karede lobi var. Hepimiz oturuyoruz.'],
  [6, 8, 20.5, 'plaj-barmeni', 'Müziği bu akşam erken kes dediler. Dokuzda.'],
];
export const asides = (ctx, said) => ASIDES.filter(([day, from, to, , , ok], i) => ctx.day === day && ctx.minutes % 1440 >= from * 60 && ctx.minutes % 1440 < to * 60 && !said.has(i) && (!ok || ok(ctx)));

// Finalde en yakın olduğun misafirin sana özel sözü
export const FAREWELL = {
  'guest-101': 'Sen misin? O kareyi çekmedim. Yemin ederim çekmedim.', 'guest-102': 'Kaptan… Ellerim titremiyor. İlk defa.', 'guest-103': 'Buradasınız. Göremiyorum ama sesinizi tanırım.', 'guest-104': 'Konuş benimle. Skoru say, ne olursa. Konuş.',
  'guest-106': 'Hamle kalmadı. Yanımda olduğuna sevindim ama.', 'guest-107': 'Katili kendim seçmiştim. Yanlış seçmişim.', 'guest-108': 'Limon kokusu alıyor musun? Ben almıyorum artık.', 'guest-109': 'Elimi bulabiliyor musun? Kilden değil bu sefer.',
  'guest-201': 'Vuracağım. Üç kere. Sen de vur, olur mu?', 'guest-202': 'Nefesini tut. Ben sayarım. Hep ben sayarım.', 'guest-203': 'Saat dokuzu altı geçiyor. Birinin bilmesi lazım.', 'guest-204': 'Buradan deniz duyulmuyor. Fark ettin mi?',
  'guest-205': 'Bu rol değil. Lütfen bunun rol olmadığını bil.', 'guest-207': 'Dans ederdik hani. Bacaklarımı çözebilsem.', 'guest-208': 'Yanındayım. Buna alışığım, sen bana bak yeter.',
};
export const PHONE = ['(Uzun bir nefes. Sonra üç vuruş.)', '“Oda servisi. Aşağıdan arıyoruz.”', '“Resepsiyon mu? On altı kişiyiz. Hâlâ buradayız.”', '(Hattın öbür ucunda kendi sesin.) “Sakın kazanma.”', '“Beden ölçünüzü teyit etmek için aramıştık.”', '(Kimse yok. Yalnızca lobinin sesi, bir saniye gecikmeli.)'];
