// Herkesin bir derdi, bir sırrı ve kendine has bir sevinme / üzülme biçimi var.
// win / lose: [hareket, sözler]. story: yakınlaştıkça açılan üç katman. choice: ikinci katmandan sonra verilen cevap, [düğme, karşılık].
// feel: [gündüz, gece]. night: 20:00-05:00 arası oyununa etkisi. tilt: oyuncuya son yenilgisinden sonra artan risk. gait: yürüyüş.
export const CHARACTERS = {
  'guest-101': {
    secret: 'Dedesinin son telefonunu açmadı.', win: ['cheer', ['Dur, bu anı çekmem lazım!', 'Kazandım mı? Kimse kıpırdamasın, fotoğraf!']], lose: ['cry', ['Bir şey yok… Gözüme ışık kaçtı.', 'Dedem olsa bu eli bana kaybettirmezdi.']],
    feel: ['İyiyim. Işık güzelken hep iyiyim. Bulut gelince konuşuruz.', 'Akşamları telefonuma bakmamaya çalışıyorum. Pek beceremiyorum.'],
    story: ['Bu makinede bir film daha var. Üç haftadır takılı duruyor, çıkarmadım.', 'Dedem üç hafta önce öldü. O akşam beni aradı. Gün batımını çekiyordum, sonra ararım dedim.', 'Filmi yıkatmaktan korkuyorum. Son karede dedem varsa bir daha yeni karesi olmayacak. Galiba onu bitirmek istemiyorum.'],
    choice: [['Seni sevdiğini biliyordu.', 'Biliyordu, evet. O gün batımını da ona gösterecektim zaten. Sağ ol.'], ['Açsaydın keşke.', 'Bunu her gün kendime söylüyorum. Senden duymaya ihtiyacım yoktu.']],
  },
  'guest-102': {
    secret: 'İçkiyi bırakmaya çalışıyor. Teknesini sarhoşken kayaya oturttu.', win: ['laugh', ['Ha ha ha! Pupa yelken kaptan, pupa yelken!', 'Hah hah ha! Limana bayrakları çekin!']], lose: ['rage', ['Lanet olsun! Yine karaya oturdum!', 'Bir kadeh olsaydı… Yok. Yok! Dağıt şunu.']], night: [-.22, .3], gait: 'sway',
    feel: ['Bugün on dokuzuncu gün, kaptan. Neyin mi? Boş ver. Denize bakıyorum, geçiyor.', 'Ellerime bakma, rüzgârdandır. İçeride rüzgâr yok mu diyorsun… Akşamları zor oluyor işte.'],
    story: ['Bir teknem vardı, Martı. Şimdi yok. Uzun hikâye.', 'Martı’yı kayaya ben oturttum. Hava açıktı, deniz çarşaf gibiydi. Ben değildim. Üç kişi vardı güvertede, şükür hepsi yüzdü.', 'Tayfam bir daha telefonuma çıkmadı. On dokuz gündür ağzıma sürmüyorum. Barın önünden geçerken nefesimi tutuyorum, dalgıç gibi. Kenan görüyor, hiçbir şey demeden limonata koyuyor.'],
    choice: [['Bu akşam birlikte limonata içelim.', 'Limonata ha… Olur kaptan. Yanımda biri olunca yirminci gün daha kolay gelir.'], ['Bir kadehten bir şey olmaz.', 'O cümleyi ben de çok kurdum. Martı’nın dibinde yazıyor.']],
  },
  'guest-103': {
    secret: 'Gözleri zayıflıyor, artık iğneye iplik geçiremiyor.', win: ['bow', ['Çok naziksiniz. Alkışınızı kabul ediyorum.', 'Perde kapandı efendim. Zarif bir oyundu.']], lose: ['shrug', ['Tebrik ederim. Hanımefendiler yenilgiyi de ütülü taşır.', 'Kartı yanlış okumuşum. Işık… ışıktan olmalı.']],
    feel: ['Teşekkür ederim, gayet iyiyim. Yalnız şu tabelada ne yazıyor, okur musunuz?', 'Akşamları lambaların etrafında haleler görüyorum. Pek zarifler, doğrusu.'],
    story: ['Son kostümümün düğmelerini bir çırağa diktirdim. İlk kez.', 'Doktorum “kademeli” dedi. Ne kibar bir sözcük. Merkezden başlayıp kenarlara doğru kararıyormuş.', 'Kimseye söylemedim, siz ilksiniz. Kumaşları parmak uçlarımla ezberliyorum. İpeğin sesi varmış, bunca yıl duymamışım.'],
    choice: [['Çıraklarınıza öğretin, elleriniz yaşasın.', 'Bunu düşünmemiştim… Benim gözüm, onların eli. Çok zarif bir fikir.'], ['Artık bırakma vakti gelmiş.', 'Vakti ben ilan ederim efendim. İyi akşamlar.']],
  },
  'guest-104': {
    secret: 'Dizi yüzünden basketbolu bıraktı, ağabeyine kumar borcu var.', win: ['cheer', ['İşte bu! Seri başladı! Bir daha!', 'Gördün mü? Gördün mü! Ateş ediyorum!']], lose: ['rage', ['Hayır! Hayır, hayır! Bir el daha. Hemen!', 'Olmaz öyle şey! Sayılmaz bu!']], tilt: .35, gait: 'bounce',
    feel: ['Süper. Antrenman, maç, antrenman. Durursam düşünüyorum, o yüzden durmuyorum.', 'Geceleri diz zonkluyor. Kaybettiğim eller de.'],
    story: ['Yirmi iki yaşında profesyoneldim. Formam hâlâ bavulda.', 'Bir sıçrayış. Diz çapraz gitti. Tribün sustu. O sessizliği susturmak için masaya oturdum, bir daha da kalkmadım.', 'Ağabeyimden aldığım parayı kaybettim. Dükkânının parasıydı. Aslı her maçtan sonra “ara onu” diyor. Numarayı çeviriyorum, çalmadan kapatıyorum.'],
    choice: [['Ara onu. Para için değil, ağabeyin olduğu için.', 'Yarın. Yok, yarın deme Mert. Bugün. Tamam. Bugün.'], ['Önce parayı kazan, sonra ararsın.', 'İşte kafamdaki ses de aynen böyle diyor. Nereye getirdiğini de gördüm.']],
  },
  'guest-106': {
    secret: 'Babasının satranç projesiydi. Altı yıldır konuşmuyorlar.', win: ['nod', ['Beklenen sonuç.', 'Üç hamle önce bitmişti.']], lose: ['tremble', ['Hata yapmadım. Hata… yapmamış olmam lazım.', 'Bir dakika. Tahtayı kaldırma. Nerede olduğunu bulmam gerek.']],
    feel: ['Dengeli. Uykum yedi saat, kahvem bir fincan.', 'Gece on birde eski partileri oynuyorum. Hep aynı yerde duruyorum.'],
    story: ['Dokuz yaşında bölge şampiyonuydum. Kupayı babam taşıdı.', 'Kaybettiğim gün eve yürürdük. Konuşmadan, on iki kilometre. On altıma kadar yalnız üç kez yürüdüm.', 'Altı yıldır konuşmuyoruz. Geçen ay bir kart geldi, içinde yalnızca bir hamle yazıyordu: “Şah f1”. Geri çekilme hamlesi. Özür mü, taktik mi, çözemedim.'],
    choice: [['Belki yalnızca yeniden oynamak istiyordur.', 'Karşılık hamlesi göndermek… Kaybetmeyi göze alarak. İlginç. Düşüneceğim.'], ['Cevap verme, kazanmış say.', 'Rakipsiz galibiyet kayda geçmez. Yine de not ettim.']],
  },
  'guest-107': {
    secret: 'Çok satan ilk romanını aslında ev arkadaşı yazdı.', win: ['laugh', ['Hah! Katil bendim, kimse anlamadı!', 'Ha ha! Finali tahmin edebilmiş miydin?']], lose: ['shrug', ['Demek ipucunu kaçırmışım. Hangi elde yalan söyledin?', 'Güzel ters köşe. Bunu çalabilir miyim? Yani… ödünç alabilir miyim?']],
    feel: ['Beni sorgulayan ilk kişi sensin bugün. Neden acaba?', 'Gece yazıyorum. Yani boş sayfaya bakıyorum. Sayfa da bana bakıyor. Sence hangimiz suçlu?'],
    story: ['İlk kitabım kırk bin sattı. İkincisi dört yıldır “neredeyse bitti”.', 'Sana bir kurgu anlatayım mı? Bir yazar, ev arkadaşının çekmecede bıraktığı dosyayı bulur. Arkadaşı başka şehre taşınmıştır. Dosya çok iyidir. Sence ne yapar?', 'Kurgu değildi. Adı Pelin. Kitabı vitrinde görmüş, bir mesaj attı: “Kapağı güzel olmuş.” Keşke bağırsaydı. Defterimde dört yıldır onun ifadesi duruyor, altında imza yeri boş.'],
    choice: [['Ona adını geri ver.', 'Dedektif gerçeği açıklar, salon susar… Benim kitabımın finali bu olmalıydı, değil mi?'], ['Kimse öğrenmezse suç da olmaz.', 'Her katil öyle der. Son bölümde de hep yakalanır.']],
  },
  'guest-108': {
    secret: 'Pastanesi battı, ailesine hâlâ açık diyor.', win: ['clap', ['Ayy, kabardı! Resmen kabardı!', 'Oh, fırından yeni çıkmış gibi sıcacık bir el!']], lose: ['cry', ['Affedersin… Soğan doğramış gibi oldum yine.', 'Bunu da batırdım. Bunu da…']],
    feel: ['Biraz tarçın gibiyim bugün. Azı güzel, fazlası yakıyor.', 'Annem aradı, “Dükkân nasıl?” dedi. Mis gibi dedim. Mis gibi…'],
    story: ['Pastanemin adı Bergamot’tu. Yani… Bergamot.', 'Kapattım, iki ay oldu. Tabelayı ben söktüm, merdiveni komşu tuttu. Annem hâlâ her sabah “Hayırlı işler” yazıyor.', 'Buraya fırını sattığım parayla geldim. Kazanırsam küçük bir tezgâh açacağım, yalnız limonlu kurabiye. Bora’ya her akşam bir tane bırakıyorum. Tatlı bir şey tutunca eli titremiyor.'],
    choice: [['Annene anlat, o da seninle üzülsün.', 'Annem üzülünce börek açar. Belki de ikimiz için iyi olur, değil mi?'], ['Kazanana kadar saklasan da olur.', 'Olur… Saklanan hamur da ekşiyor ama.']],
  },
  'guest-109': {
    secret: 'Atölyesi yandı, paniğini şakayla örtüyor.', win: ['laugh', ['AHAHAHA! Ben mi? Ben kazandım mı? AHAHA!', 'Ha ha ha ha! Dur… karnım… ha ha ha!']], lose: ['laugh', ['Ha ha… Kaybetmekte bir numarayım. Kupasını da kendim yaparım.', 'Ahaha… ha… Bir dakika, nefes alayım.']],
    feel: ['Harikayım! Bir gözüm seğiriyor, o da selam veriyor.', 'Mumları sevmiyorum. Alerjim var. Şaka… değil aslında.'],
    story: ['Seramik fırını bin iki yüz derecede çalışır. Benim atölye bir gece daha sıcaktı. Bu bir şakaydı, gülebilirsin.', 'İki yıl önce atölyem yandı. Kapıda durup “En azından hepsi pişti” dedim. Herkes güldü. Ben o gün bugündür duramıyorum.', 'Bazen göğsüm sıkışıyor, ellerim uyuşuyor. O zaman bir şaka buluyorum, insanlar gülünce sesleri beni geri çekiyor. Otelin kilden küçüğünde yangın merdiveni var. Dört tane.'],
    choice: [['Yanımda gülmek zorunda değilsin.', '…Bak bu komik değildi. Çok teşekkür ederim. Ciddiyim, işaretleyelim takvime.'], ['Bence hâlâ komiksin.', 'Tabii, komiğim! Hep komiğim! Ha ha. Ha.']],
  },
  'guest-201': {
    secret: 'Perküsyoncu, işitmesini kaybediyor.', win: ['dance', ['Tak tak tık, işte ritim bu!', 'Bas yükseldi, kalk kalk, oynuyoruz!']], lose: ['sulk', ['Ritmi kaçırdım.', 'Es verdik. Uzun bir es.']],
    feel: ['İyidir, iyidir! Biraz bu tarafımdan konuşur musun? Öbürü bugün nazlı.', 'Sessizlik sandığın kadar sessiz değil. Benimki ince bir la sesi, hiç susmuyor.'],
    story: ['Masaya vuruyorum ya, alışkanlık değil o. Titreşimi parmağımdan duyuyorum.', 'Sol kulağım gitti, sağı da toparlanıyor gidiyor. Yirmi yıl zilin dibinde durursan zil de seninle kalıyormuş.', 'Dört yüz plağı sırayla dinliyorum, hepsini son bir kez. Üç yüz on ikideyim. Dans pistine de ondan çıkıyorum, bas ahşaptan ayağıma geliyor.'],
    choice: [['Kalan plakları birlikte dinleyelim.', 'Üç yüz on üç seninle o zaman. Sen duyduğunu anlatırsın, ben hatırladığımı.'], ['Müziği bırakmak zorundasın yani.', 'Beethoven’a da söylemişler onu. Tak. Tak. Tık.']],
  },
  'guest-202': {
    secret: 'Dalış arkadaşını denizde kaybetti.', win: ['cheer', ['Eveeet! Sen de harikaydın, gerçekten!', 'Yaşasın! Gel çak bir beşlik!']], lose: ['clap', ['Bravo sana! Hak ettin!', 'Çok iyi oynadın! Hadi, bir daha dene beni!']], gait: 'bounce',
    feel: ['Süperim! Su yirmi dört derece, daha ne olsun!', 'İyiyim iyiyim! Yani… akşam deniz kararınca yüzmüyorum, o kadar.'],
    story: ['Hiç yalnız dalmam. Kural bu, herkese de söylerim.', 'Emre’yle dalardık. Otuz iki metrede bana “iyiyim” işareti yaptı. Ben de ona. İkimizden biri yanılıyormuş.', 'O günden beri herkese neşeli davranıyorum, çünkü kimin “iyiyim” derken iyi olmadığını bilemiyorum. Mert’in peşini de o yüzden bırakmıyorum. Kızıyor ama bırakmıyorum.'],
    choice: [['Peki sen gerçekten iyi misin?', '…Bunu bana kimse sormuyor, biliyor musun? Değilim galiba. Ama şu an biraz daha iyiyim.'], ['Geçmişte kalmış, takılma.', 'Tabii! Takılmıyorum! Bak, gülümsüyorum!']],
  },
  'guest-203': {
    secret: 'Annesinin durmuş saatini tamir edemiyor.', win: ['nod', ['Olasılık yüzde elli dörttü. Yine de… hoş.', 'Sistem çalışıyor. Güzel bir ses bu.']], lose: ['tremble', ['Hesap doğruydu. Sonuç yanlış. Bu olamaz.', 'Bir parça eksik. Hep bir parça eksik.']],
    feel: ['İşlevsel. Teşekkürler.', 'Yirmi iki kırkta alarmım var. Bir şey yapmıyorum. Sadece saate bakıyorum.'],
    story: ['Kolumda iki saat var. Biri günde dört saniye ileri. Öbürü durmuş.', 'Duran saat annemindi. 22.40’ta durmuş. O gece hastaneye 22.52’de vardım. On iki dakika.', 'Tamir edebilirim. Bir yay, iki vida, yirmi dakikalık iş. Üç yıldır yapmadım. Öbür saat dört saniye ileri gidiyor ya… On iki dakikayı kapatması yüz seksen gün sürüyor. Hesaplamıştım.'],
    choice: [['Çalışırsa onu unutmuş olmazsın.', 'Bu… teknik olarak doğru. Vidaları çıkaracağım. Belki yarın.'], ['Durmuş saat de günde iki kez doğrudur.', 'Biliyorum. İkisinde de bakıyorum.']],
  },
  'guest-204': {
    secret: 'On bir yıllık eşinden yeni ayrıldı.', win: ['laugh', ['Ha ha… Kazandım. Bunu ona anlatmak… neyse. Kazandım!', 'Ha ha ha! Uzun zamandır böyle gülmemiştim.']], lose: ['cry', ['Kusura bakma… Oyundan değil. Oyundan değil.', 'Yine ben kaybettim. Bir şeyi de elimde tutsam…']], gait: 'slump',
    feel: ['Bugün denizi üç ayrı griyle boyadım. Sen maviyi gördün mü hiç?', 'Akşam yemeğinde hâlâ iki sandalyeli masaya oturuyorum. Garson ikinci tabağı kaldırıyor. Nazik çocuk.'],
    story: ['Parmağımdaki şu beyaz çizgi güneşte kapanır diyorlar. Bir haftadır güneşteyim.', 'On bir yıl evliydik. Bu odayı yıl dönümümüz için ayırtmıştık. İmzayı dört hafta önce attık, rezervasyonu iptal etmek ikimizin de aklına gelmedi.', 'Kavga etmedik. Bir sabah kahve yaparken “Sen kimi bekliyorsun?” diye sordu, cevap veremedim. Şimdi o evin pencerelerini çiziyorum hep. İçinde kimse yok ama ışığı yanıyor.'],
    choice: [['Bir sonraki resme kendini çiz.', 'Kendimi mi? Pencereden dışarı bakarken… Belki mavi bir elbiseyle. Olur.'], ['Belki barışırsınız.', 'Herkes böyle diyor. O evin ışığını hep başkaları açık bırakıyor.']],
  },
  'guest-205': {
    secret: 'Kardeşlerini büyütmek için konservatuvarı bıraktı, yalnızlıktan korkuyor.', win: ['dance', ['Laaa la laaa! Alkışları alayım!', 'Oooo, kim kazanmış? Ben kazanmışım!']], lose: ['sulk', ['Aşk olsun! Küstüm. Beş dakika.', 'Bana bunu yapacak insan mıydın sen?']], gait: 'bounce',
    feel: ['Seni gördüm daha iyi oldum canım! Otur otur, gitme hemen.', 'Oda çok sessiz. Televizyonu açıp altyazısını okuyorum, öyle uyuyorum.'],
    story: ['Üç kardeşi ben büyüttüm, hepsinin düğününde de ben söyledim!', 'Konservatuvarı kazanmıştım. Annem hastalanınca kayıt parasıyla okul çantası aldık. Pişman değilim. Yani… bazen sadece şan odasının kokusunu hatırlıyorum.', 'En küçüğü geçen ay evden çıktı. Yirmi yıl “Biraz susun!” diye bağırdım, şimdi susuyorlar. Karaokeye ses olsun diye çıkıyorum. Alkış bitene kadar evde biri varmış gibi oluyor.'],
    choice: [['Şan dersi almanın yaşı olmaz.', 'Canım, sen beni ağlatacaksın! Bu akşam ilk şarkı sana.'], ['Kendi hayatını harcamışsın.', 'Harcamadım tatlım, üç kişiye bölüştürdüm. Arada fark var.']],
  },
  'guest-207': {
    secret: 'Tiyatrodan çıkarıldı, anlattığı gala hiç olmadı.', win: ['bow', ['Ve… perde! Teşekkür ederim, teşekkür ederim!', 'Bu rolü yıllardır bekliyordum.']], lose: ['swoon', ['Ah! Vuruldum! Işıkları… kısın…', 'Demek böyle bitiyor… Beni sahneye gömün!']],
    feel: ['Muhteşem! Dün gece ayakta alkışlandım. Nerede mi? Uzak bir… şehirde.', 'Gece olunca makyaj ağırlaşıyor. Makyaj yapmıyorum gerçi.'],
    story: ['Gelecek ay galam var. Başrol. Davetiyeler basılıyor.', 'Tamam, yakaladın. Gala yok. Tiyatro beni mart ayında çıkardı. “Rolden çıkamıyorsun” dediler. Repliği iyiydi, kabul.', 'O kadar çok hikâye anlattım ki hangisi benim, karıştırıyorum. Nil’in gözünden kaçmıyor, defterine yazıyor. Bir tek dans ederken yalan söylemiyorum, orada replik yok.'],
    choice: [['Bu hâlin oynadığın rollerden daha güzel.', '(Uzun bir sessizlik.) …Bunu doğaçlama mı söyledin? Lütfen öyle olsun.'], ['Demek hepsi yalandı.', 'Seyirci ayağa kalkar ve salonu terk eder. Anlıyorum.']],
  },
  'guest-208': {
    secret: 'Yoğun bakım hemşiresiydi. Geceleri uyuyamıyor.', win: ['clap', ['Oh… Güzel. Çok güzel. Fazla ses yapmayalım.', 'Bak, kuş gibi hafifledim.']], lose: ['sulk', ['Olsun. Herkes elinden geleni yaptı.', 'Hıh… Tamam. Bir nefes alıp devam edelim.']],
    feel: ['İyiyim. Bugün iki kırlangıç, bir balıkçıl. Kötü haber yok.', 'Gece vardiyası bitti ama bedenim bilmiyor. Üçte uyanıp koridoru dinliyorum.'],
    story: ['Eskiden geceleri çalışırdım. Makine seslerini kuş sesine değiştim.', 'Yoğun bakımda dokuz yıl. Bir gece beş kişiyi uğurladık. Sabah kahvaltıda reçel mi bal mı diye sordular, cevap veremedim. O gün bıraktım.', 'Defterimde kuşların yanında isimler de var. Kimseye söylemedim. Yalıçapkınını gördüğüm sabahın yanına Hasan Bey’i yazdım, kuşları severdi. Böyle böyle hepsine bir kuş buluyorum.'],
    choice: [['Birini de kendin için ara.', 'Kendim için… Küçük, sesi çok çıkmayan bir şey olsun. Çıtkuşu belki.'], ['İşin buydu, alışmalıydın.', 'Alışanları da gördüm. Onlar da uyumuyordu.']],
  },
  // çalışanlar
  lobi: {
    alias: 'Derya', secret: 'Geceleri hukuk sınavına çalışıyor.', lines: ['Hoş geldiniz, ben Derya. Bir isteğiniz olursa buradayım. Sabah da buradayım, akşam da.', 'Deftere bakmayın, o rezervasyon değil. Medeni kanun.', 'Oynamıyorum, yasak. Ama kimin kazanacağını yürüyüşünden anlıyorum.'],
    feel: ['Çok iyiyim, teşekkür ederim. Bu cümleyi günde iki yüz kez söylüyorum. Sizinki gerçekti.', 'Vardiyam bitince kırk sayfa daha var. Kahve de var.'],
    story: ['Otuz sekiz yaşında üniversite sınavına girdim. Oğlumla aynı gün.', 'Boşanırken avukatım olmadı, imzaladığım kâğıdı anlamadım. Evi öyle kaybettim. Bir daha hiçbir kâğıdı anlamadan imzalamayacağım dedim.', 'Bu yıl mezun oluyorum. Cübbeyi oğlum ilk harçlığıyla almış, dolabın arkasına saklamış. Buldum. Bulmamış gibi yapıyorum.'],
    choice: [['İlk müvekkiliniz ben olayım.', 'O zaman danışma ücreti bir kahve. Yazılı sözleşmeyle.'], ['Bu yaştan sonra zor değil mi?', 'Zor, evet. Kolay olsaydı gençlere bırakırdım. Anahtarınız burada.']],
  },
  barmen: {
    alias: 'Kenan', secret: 'Sekiz yıldır içmiyor.', lines: ['Kenan. Ne içersin? Limonatam meşhurdur, söyleyeyim.', 'Bardak parlatmak düşünmenin kibar hâli.', 'Barın arkasından bakınca herkes aynı eli oynuyor. Az konuş, çok dinle.'],
    feel: ['Sakin. Sakin iyidir.', 'Gece uzadıkça insanlar kısa cümle kuruyor. Ben de.'],
    story: ['Kendi kokteyllerimin tadına bakmam. Burnumla ayarlarım.', 'Sekiz yıl önce son kadehimi bu tezgâhın öbür tarafında içtim. Ertesi gün bu tarafa geçtim. Herkes delirdiğimi düşündü.', 'Kaçarak bırakamadım, karşısında durarak bıraktım. Bora’ya baktıkça kendimi görüyorum. Nasihat etmem. Limonatayı koyarım, orada dururum. Bana da öyle yapmışlardı.'],
    choice: [['Ona anlatsan güç bulur.', 'Belki sormasını bekliyorum. Belki de sormaya utanıyordur. Haklısın, bu akşam ben açayım.'], ['Barda çalışmak hata bence.', 'Olabilir. Sekiz yıllık bir hata. Buz?']],
  },
  'bar-misafiri': {
    alias: 'Mine', secret: 'Her akşam ölen eşi için ikinci bir kadeh söylüyor.', lines: ['Mine. O tabure dolu… yani, oturabilirsin. Kimse gelmiyor aslında.', 'Yüzmeyi geç öğrendim. Kırkımdan sonra. İyi bir öğretmenim vardı.', 'Kumar oynamam canım. Hayatta bir kez büyük oynadım, tuttu. Yirmi iki yıl sürdü.'],
    feel: ['Güneş, deniz, kitap. Şikâyet etsem ayıp olur.', 'Bu saatte gelirdi. Geç kalırdı hep. Şimdi biraz fazla geç kaldı.'],
    story: ['Kenan bana hep iki kadeh koyar. Biri boş durur, sormaz.', 'Selim’le bu barda tanıştık. O gece yağmur vardı, elektrikler gitti. Yüzünü görmeden önce sesine âşık oldum.', 'İki yıl oldu. Her yaz aynı oda, aynı tabure. Kızım “Anne, yetmez mi?” diyor. Yetmez değil, bitmez. İkisi ayrı şey.'],
    choice: [['Bana Selim’i anlatsana.', 'Ah… Nereden başlasam? Dans edemezdi. Hiç! Ama her gece davet ederdi…'], ['Hayat devam ediyor.', 'Ediyor tabii canım. Ben de bu taburede devam ediyorum.']],
  },
  kasiyer: {
    alias: 'Nevin', secret: 'Eski matematik öğretmeni, eşinin borçlarını ödüyor.', lines: ['Nevin. Çip mi, nakit mi? Lütfen önce karar verin, sonra uzatın.', 'Yirmi yıl matematik öğrettim. Olasılık konusunu kimse dinlemezdi. Şimdi hepsi burada.', 'Kasa oynamaz. Kasa toplar.'],
    feel: ['Kasa denk. Kasa denkse ben de rahatım.', 'Son saatlerde ellerim sayıyor, ben dinleniyorum.'],
    story: ['Eski bir öğrencim geldi geçen gün, bin çip aldı. Beni tanımadı. İyi ki.', 'Eşim iyi adamdı. Kaybettiğini söylemeyi beceremezdi yalnızca. Öğrendiğimde ev de bileğimdeki saat de gitmişti.', 'On bir taksit kaldı. Her gece bozdurulan çiplere bakıp kimin durmayı bildiğini görüyorum. Mert bilmiyor. Bir akşam kasayı erken kapattım, sırf o uyusun diye.'],
    choice: [['On bir taksit sonra ne yapacaksınız?', 'Bir sınıf. Küçük bir sınıf, tebeşir kokan. Bunu ilk kez yüksek sesle söyledim.'], ['Yine de burada çalışmanız garip.', 'Garip değil, aritmetik. Buyurun, sıradaki.']],
  },
  karsilama: {
    alias: 'Rüya', secret: 'Pilot olmak istiyor ama uçaktan korkuyor.', lines: ['İyi eğlenceler, ben Rüya. Masalar sağda, umutlar solda.', 'Tüm uçuş numaralarını ezbere bilirim. Şu geçen, akşamın son uçağı.', 'Poker masasında kalkış da var iniş de. Çoğu kişi inişi unutuyor.'],
    feel: ['Ayaktayım! On saattir, tam anlamıyla.', 'Gece uçakların ışığını sayıyorum. Bugün dokuz.'],
    story: ['Çantamda bir pilotluk başvurusu var. Kenarları yıprandı.', 'Hiç uçağa binmedim. Biletim vardı, kapıya kadar yürüdüm. Hostes “Buyurun” dedi, bacaklarım “Hayır” dedi.', 'Annem uçuş görevlisiydi, bir sefer dönmedi. Kaza değil, başka bir şehirde kalmayı seçti. Ben uçaktan mı korkuyorum, gidenin dönmemesinden mi, bilmiyorum.'],
    choice: [['Sen gidip dönen kişi ol.', 'Gidip… dönen. Kalkış ve iniş. Bunu formun arkasına yazacağım.'], ['Korkuyorsan zorlama.', 'Doğru, güvenli olan bu. Güvenli olan hep bu.']],
  },
  'plaj-barmeni': {
    alias: 'Tuna', secret: 'İki haftalık bir kızı var, daha kucağına alamadı.', lines: ['Hoş geldin, Tuna ben! Esnersem bana bakma, güzel sebebim var.', 'Şu telefonun şarjı bitmesin diye buzdolabının fişini çektim. Kimseye söyleme.', 'Ben oynamam, benim piyangom vurdu bile.'],
    feel: ['Dünyanın en yorgun, en mutlu insanıyım!', 'Bu saatte görüntülü arıyorlar. Uyuyor. Uyurken izliyorum. Muhteşem uyuyor.'],
    story: ['Bir kızım oldu! İki hafta önce! Adı Deniz. Bak bak, bu eli. Bu da öbür eli.', 'Sezonu yarıda bırakamadım, hastane parası buradan çıktı. Doğumu telefondan izledim, buz makinesinin arkasında.', 'Daha hiç kucağıma almadım. Şu shaker var ya, tam onun ağırlığında. Üç kilo iki yüz, doldurup ölçtüm. Boş kalınca bununla çalışıyorum. Başını destekleyeceksin, böyle.'],
    choice: [['Çok iyi bir baba olacaksın.', '(Gözlerini siler.) Güneş kremi kaçtı. Sana benden bir limonata, hayat boyu.'], ['Doğumda orada olmalıydın.', 'Olmalıydım. O cümle her gece buzla birlikte geliyor.']],
  },
};
