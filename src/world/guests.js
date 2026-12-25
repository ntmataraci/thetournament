import { WING, F1 } from './layout.js';

const north=Math.PI, east=north/2, west=-east;
const profiles=[
  {
    name:'Ada Ergin', room:101, model:'coat', style:'Vişne rengi palto', colors:['#902746','#421e39'], height:1.69,
    voice:'Meraklı, görsel ayrıntılara dikkat eder', interests:'Sokak fotoğrafçılığı, eski makineler', favorite:'Üç top bilardo',
    location:'Lobi · Bilardo', path:[[-4.2,-1.4,west],[-4.2,1.8,0]],
    lines:['Bir saniye… Omzundaki ışık tam yerinde. Fotoğrafını çekebilir miyim?', 'Dedem fotoğraf makinesini bana verdiğinde içinde yarım kalmış bir film buldum. İlk on iki kare onun, son on iki benim.', 'Bilardoda ıstakayı doğrultmadan önce bir gözümü kapatırım. Kadraj kurar gibi. Sen de denesene!']
  },
  {
    name:'Bora Alkan', room:102, model:'man', style:'Çizgili denizci tişörtü', colors:['#245779','#d6c5a4'], pattern:'stripe', height:1.86,
    voice:'Rahat, denizci tabirleri kullanır', interests:'Yelken, deniz haritaları', favorite:'Tavla',
    location:'Lobi · Deniz cephesi', path:[[-2.8,6.8,0],[-7.5,6.8,0]],
    lines:['Selam kaptan! Koy sütliman. Böyle havada teknenin gölgesi bile kıpırdamaz.', 'Eski haritalarda şu burnun üç ayrı adı var. Üçünü de seyir defterime yazdım.', 'Tavlada rüzgârı zar belirler, rotayı sen. Ben önce kapıları alırım, gerisi kolay.']
  },
  {
    name:'Lale Soylu', room:103, model:'glasses', style:'Safran bluz ve koyu etek', colors:['#d58a20','#322446'], height:1.61,
    voice:'Ölçülü, nazik ve resmî', interests:'Opera, sahne kostümleri', favorite:'Texas Hold’em',
    location:'Lobi · Resepsiyon', path:[[5.8,-4.6,north],[9.6,-4.6,north]],
    lines:['İyi akşamlar diyecektim, kusura bakmayın. Provalardan kalma bir alışkanlık.', 'Operada kostüm dikiyorum. Sahnenin en arkasından bile seçilecek düğmeyi bulmak bazen günler alır.', 'Texas Hold’em masasında elleri izlerim. Yüzünüze hâkim olabilirsiniz, fakat parmaklarınız pekâlâ sizi ele verebilir.']
  },
  {
    name:'Mert Aras', room:104, model:'man', style:'Kiremit tişört ve kep', colors:['#bd5030','#3e454b'], hat:'cap', height:1.74,
    voice:'Hızlı, rekabetçi, kısa cümleler', interests:'Basketbol, spor istatistikleri', favorite:'Blackjack',
    location:'Gazino · Blackjack', path:[[-18,-4.8,north],[-22.4,-4.8,north]],
    lines:['Mert ben. Seri yapıyoruz. Sen de var mısın?', 'Üçlük atıyorum. Her gün yüz tane. Dün yetmiş üç isabet. Bugün hedef seksen!', 'Blackjack. Tek el, hızlı karar. Krupiyenin açık kartını görmeden hamle yapmam.']
  },
  {
    name:'İdil Eren', room:109, model:'blonde', style:'Mor atlet ve açık kot', colors:['#9342c6','#688db2'], height:1.66,
    voice:'Şakacı ve kendisiyle dalga geçer', interests:'Seramik, minyatürler', favorite:'Domino',
    location:'Gazino · Domino', path:[[-34.1,7.8,0],[-31.6,7.8,north]],
    lines:['Sana güzel bir fincan yapardım ama sonuncusu saksı olmaya karar verdi.', 'Şu otelin küçüğünü kilden yapıyorum. Minik havuzuna su koydum, bir de baktım lobiye akmış!', 'Domino taşlarımı da kendim yaptım. Hepsi farklı boyda. Kapalıyken bile altı altıyı buluyorum, o yüzden burada hazır takımla oynuyoruz.']
  },
  {
    name:'Selin Uçar', room:106, model:'leather', style:'Zümrüt deri ceket', colors:['#16705a','#192934'], height:1.79,
    voice:'Sakin, hesaplı ve doğrudan', interests:'Satranç problemleri, mantık bulmacaları', favorite:'Tavla',
    location:'Gazino · Tavla', path:[[-22.8,7.35,0],[-21.1,7.35,west]],
    lines:['Selin. Kalabalık seni de yoruyorsa şu köşe iyi.', 'Her sabah bir satranç problemi çözerim. Bugünkü iki hamlede mattı. İlk hamleyi bulmam yarım saat sürdü.', 'Tavlada açık vermeden önce beni kaç zarın kıracağını sayarım. Bazen açık bırakmak doğru hamledir.']
  },
  {
    name:'Nil Aydın', room:107, model:'coat', style:'Ekose desenli gri palto', colors:['#8c929b','#262e3a'], pattern:'check', height:1.76,
    voice:'Nükteli, sorularla konuşur', interests:'Polisiye romanlar, sahaflar', favorite:'Texas Hold’em',
    location:'Gazino · Poker', path:[[-20,1.5,east],[-20,-1.7,west]],
    lines:['Sence de herkes bu otelde biraz şüpheli görünmüyor mu? Özellikle de elinde defterle gezen ben.', 'Bir sahaftan aldığım kitabın son sayfası kopuktu. Katili kendim seçtim. Yazar itiraz edebilir mi?', 'Hold’em’de biri bütün gece susup birden konuşmaya başlarsa ne düşünürsün? Ben o elde kartlardan çok hikâyeye bakarım.']
  },
  {
    name:'Duru Tan', room:108, model:'glasses', style:'Gül kurusu bluz', colors:['#b25570','#503138'], height:1.72,
    voice:'Yumuşak, kokular ve tatlarla anlatır', interests:'Pastacılık, narenciye', favorite:'Domino',
    lines:['Hoş geldin. Biraz bergamot kokuyor, değil mi? Reçel kavanozunu yeni açtım.', 'Anneannemin limonlu kurabiyesini tutturmaya çalışıyorum. Meğer kabuğunu şekerle ovuyormuş.', 'Domino bana fırındaki tepsileri hatırlatır. Taşları bir güzel dizerim, sonra en ağırını ilk fırsatta çıkarırım.']
  },
  {
    name:'Can Keskin', room:201, model:'man', style:'Orman yeşili tişört ve fötr', colors:['#216446','#a57d4e'], hat:'straw', height:1.81,
    voice:'Samimi, ritim tutarak konuşur', interests:'Perküsyon, plak koleksiyonculuğu', favorite:'Üç top bilardo',
    location:'Üst galeri · Korkuluk', path:[[-6.6,-1.2,0],[-2.8,-1.2,0]],
    lines:['Tak, tak, tık! Duydun mu? Aşağıdan geliyor. Şu masanın akustiği şahane.', 'Evde dört yüz plağım var. Komşum da hepsini ezbere bilir. Duvarlar ince tabii.', 'Üç top bilardoda iki temasın arasındaki sessizlik var ya… İşte o, en sevdiğim ölçü.']
  },
  {
    name:'Aslı Sezer', room:202, model:'blonde', style:'Mercan atlet ve koyu kot', colors:['#e34637','#243953'], pattern:'stripe', height:1.73,
    voice:'Coşkulu, arkadaşça ve teşvik edici', interests:'Açık su yüzme, dalış', favorite:'Blackjack',
    location:'Üst galeri · Oturma alanı', path:[[3.9,-5.3,north],[8.9,-5.3,north]],
    lines:['Hey! Sabah yüzüşüne bir kişi daha lazım. Erken kalkabilirsen gel!', 'Koyun ucunda bir ahtapot gördüm. Yanımdan geçip rengi bir anda kum gibi oldu. İnanılmazdı!', 'Blackjack’te ilk öğrendiğim şey durmak oldu. Yüzmede de öyle. Nefesin yetiyor diye açılmayacaksın!']
  },
  {
    name:'Ece Akın', room:203, model:'leather', style:'Kobalt mavisi ceket', colors:['#3259b4','#151b30'], pattern:'stripe', height:1.68,
    voice:'Teknik, kısa ve kesin', interests:'Robotik, mekanik saatler', favorite:'Domino',
    location:'Yemek salonu · Büfe', path:[[-32,-7.25,north],[-28,-7.25,north]],
    lines:['Merhaba. Saatin kaç? Benimki günde dört saniye ileri gidiyor. Ölçüyorum.', 'Bir saat mekanizmasını söküp toplamak en iyi dinlenme yöntemim. Yedek vida artmadıysa başarılıyım.', 'Domino. Yirmi sekiz taş. Her sayı yedi taşta geçiyor. Takip edersen rakibin elini daraltabilirsin.']
  },
  {
    name:'Melis Kurt', room:204, model:'coat', style:'Petrol mavisi palto', colors:['#146474','#07364b'], pattern:'pin', height:1.62,
    voice:'Betimleyici ve düşünceli', interests:'Suluboya, kıyı mimarisi', favorite:'Tavla',
    location:'Deniz terası · Korkuluk', path:[[-30.55,11.15,0],[-27.95,11.15,0]],
    lines:['Biraz yana geçer misin? Teşekkürler. Gölgemiz tam defterin üzerine düşmüştü.', 'Kıyıdaki evleri çiziyorum. Güneş çekilince beyaz duvarların içinde kaç çeşit mavi var, görsen…', 'Tavlayı dedemden öğrendim. Pulları toplarken tahtada kalan boş üçgenlere hâlâ onun çizdiği yelkenler gibi bakarım.']
  },
  {
    name:'Yasemin Şen', room:205, model:'glasses', style:'Turkuaz puantiyeli bluz', colors:['#188b89','#25474e'], pattern:'dot', height:1.77,
    voice:'Sıcakkanlı, karşısındakine takılır', interests:'Karaoke, dans', favorite:'Blackjack',
    lines:['Aaa, sonunda biri geldi! Söyle bakalım, düet yapar mısın yoksa alkış ekibinden misin?', 'Karaokede yüksek notayı kaçırınca hemen dansa geçerim. Denendi, kimse fark etmiyor.', 'Blackjack’te yirmiyi buldum mu ellerimi masadan çekerim. Geçen sefer heyecandan bir kart daha istedim, sorma!']
  },
  {
    name:'Defne Yalçın', room:208, model:'blonde', style:'Adaçayı atlet ve keten tonları', colors:['#608344','#947051'], pattern:'dot', height:1.59,
    voice:'Alçak sesli, gözlemci', interests:'Kuş gözlemi, doğa yürüyüşü', favorite:'Üç top bilardo',
    location:'Üst galeri · Doğu kanadı', path:[[6.7,-1.2,0],[10.5,-1.2,0]],
    lines:['Psst… Az önce korkuluğa bir kırlangıç kondu. Biraz beklersek yine gelir.', 'Yanımda hep küçük bir dürbün var. Bu sabah koyda ilk kez bir yalıçapkını gördüm.', 'Üç top oynamaya sabah erken inerim. Salon sessizken topun banda sürtünmesini bile duyabiliyorsun.']
  },
  {
    name:'Sera Polat', room:207, model:'leather', style:'Bordo ceket ve ince çizgiler', colors:['#8d2541','#431830'], pattern:'pin', height:1.73,
    voice:'Kendinden emin, teatral duraklamalar yapar', interests:'Doğaçlama tiyatro, illüzyon', favorite:'Texas Hold’em',
    lines:['Tam zamanında geldin. Perde açılmak üzere… Aslında sadece balkona çıkıyordum.', 'Doğaçlama sahnede biri bana bir kelime verir. İki dakika sonra kendimi bir denizaltının kaptanı olarak bulurum.', 'Texas Hold’em. En iyi blöfümü mü soruyorsun? Anlatırdım ama… Bir sonraki masada karşılaşabiliriz.']
  }
];

export const playerRooms=new Set([105,206]);
export const GUESTS=profiles.map((p,i)=>{
  if(playerRooms.has(p.room)) throw new Error('Oyuncuya ayrılmış oda: '+p.room);
  const y=p.room>=200?F1:0;
  const x=WING.x0+(p.room%100-1)*WING.roomW+3.04;
  const path=p.path??[[x,3.3,0],[x,6.9,0]];
  return {...p,id:'guest-'+p.room,y,location:p.location??'Oda '+p.room,
    stops:path.map(([a,b,yaw],j)=>[a,b,yaw,12+(i*7+j*5)%15])};
}).sort((a,b)=>a.room-b.room);
export const guestByRoom=new Map(GUESTS.map(g=>[g.room,g]));
