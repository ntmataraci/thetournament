import { STAKE } from '../core/wallet.js';
import { price, insufficient } from './wagers.js';
import { Blackjack, BlackjackTable, Poker, PokerTable, rank, suit, total, categories, best } from './cards.js';
import { blank, full, partial, step as dealStep } from './dealing.js';
import { Domino } from './domino.js';
import { TableMatch } from './matches.js';
import { pack, revive } from '../core/saves.js';
import { mirror, accept } from '../net/mirror.js';
import { Tavla, BAR, OFF, legal } from './tavla.js';
import { versus, tally, flash } from './scoreboard.js';
import './salon.css';

const names={blackjack:'Blackjack',poker:'Texas Hold’em',domino:'Domino',tavla:'Tavla'};
const range=n=>Array.from({length:n},(_,i)=>i);
const button=(id,text,cls='',disabled=false)=>`<button data-id="${id}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
const row=html=>`<div class="row">${html}</div>`;
const label=text=>`<div class="caption">${text}</div>`;
// fresh: o anda masaya gelen (ya da çevrilen) kart
function cards(hand,shown=hand.length,slots=hand.length,fresh=null) {
  return row(range(slots).map(i=>{
    if(i>=hand.length) return '<span class="card empty"></span>';
    const move=fresh?.at===i?(fresh.flip?' flip':' dealt'):'';
    if(i>=shown) return `<span class="card back${move}">✦</span>`;
    const r=rank(hand[i]), s=suit(hand[i]);
    return `<span class="card ${s===1||s===2?'red':''}${move}">${r<11?r:'JQKA'[r-11]}<b>${'♠♥♦♣'[s]}</b></span>`;
  }).join(''));
}
function cardView(g,chips,seen,fresh) {
  const got=seat=>fresh?.seat===seat?fresh:null, hand=(list,shown,seat)=>cards(list,shown,Math.max(2,list.length),got(seat));
  // Kalabalık masada bir misafirin koltuğu
  const seat=(name,list,i,{info='',badge='',cls=''}={})=>`<div class="seat ${cls}"><div class="name">${name}${badge?`<i>${badge}</i>`:''}</div>${hand(list,seen.up[i],i)}<small>${info||'&nbsp;'}</small></div>`;
  if(g instanceof Blackjack) return {
    board:label('Krupiye'+(seen.up.at(-1)?' · '+total(g.dealer.slice(0,seen.up.at(-1))):'')+(seen.up.at(-1)<g.dealer.length?' + ?':''))+
      hand(g.dealer,seen.up.at(-1),seen.up.length-1)+
      (g.others?`<div class="seats">${g.others.map((o,i)=>{
        const over=g.done && !fresh, value=total(o.hand);
        return seat(g.rivals[i].name,o.hand,i+1,{info:!o.hand.length?'':value+(over?' · '+(o.result>0?'Kazandı':o.result<0?(value>21?'Battı':'Kaybetti'):'Berabere'):value>21?' · Battı':''),cls:over?(o.result>0?'won':o.result<0?'out':''):''});
      }).join('')}</div>`:label('Bahis · '+g.bet+' çip'))+
      hand(g.player,g.player.length,0)+label('Sen'+(g.player.length?' · '+total(g.player):'')),
    note:'21’i geçmeden krupiyeyi yen. Krupiye 17’de durur. Blackjack 3’e 2 öder.',
    actions:g.actions.map(a=>button(a,{hit:'Kart al',stand:'Dur',double:'İkiye katla'}[a],'',a==='double'&&g.bet>chips)).join('')
  };
  const crowd=g instanceof PokerTable, reveal=!!g.showdown && !fresh, cost=a=>a==='call'?g.due:a==='raise'?g.due+g.unit:0;
  const handName=i=>g.board.length>=3?' · '+categories[best([...g.hands[i],...g.board]).category]:'';
  const over=g.done && !fresh, small=g.hands.length===2?g.button:(g.button+1)%g.hands.length;
  return {
    board:(crowd?`<div class="seats">${g.rivals.map((r,k)=>{
      const i=k+1, won=over && g.winners?.includes(i);
      return seat(r.name,g.hands[i],i,{badge:g.button===i?'D':'',cls:g.out[i]?'out':won?'won':g.turn===i && !g.done && !fresh?'now':'',
        info:reveal && !g.out[i]?handName(i).slice(3):g.acts[i]||(g.paid[i]?(i===small?'Küçük kör ':'Büyük kör ')+g.paid[i]:'')});
    }).join('')}</div>`:label('Rakip'+(g.button?' · Dağıtan':'')+(reveal?handName(1):''))+hand(g.hands[1],seen.up[1],1))+
      label(['Başlangıç','Flop','Turn','River'][g.street]+' · Pot '+g.pot+' çip')+cards(g.board,g.board.length,5,got('board'))+
      hand(g.hands[0],2,0)+label('Sen'+(g.button?'':' · Dağıtan')+handName(0)),
    note:[g.log.at(-1),'Kör bahisler '+g.blind+' / '+2*g.blind,'Sabit limit '+2*g.blind+' / '+4*g.blind,'Tur başına en fazla 3 artış'].filter(Boolean).join(' · '),
    actions:g.actions.map(a=>button(a,{fold:'Çekil',check:'Pas',call:'Gör · '+g.due,raise:(g.due?'Artır':'Bahis')+' · '+(g.due+g.unit)}[a],'',cost(a)>chips)).join('')
  };
}
const dots=['','5','19','159','1379','13579','134679'];
function pip(n) {
  const spots=Array.from(dots[n],k=>`<b style="grid-area:${Math.ceil(k/3)}/${(k-1)%3+1}"></b>`).join('');
  return `<i aria-label="${n}">${spots}</i>`;
}
// Zincirde çiftler hatta dik durur
const tile=([a,b],chain=false)=>`<span class="tile${chain && a===b?' across':''}">${pip(a)}${pip(b)}</span>`;
function dominoView(g,selected) {
  const moves=g.moves;
  const rack=g.hands[0].map((t,i)=>button('tile'+i,tile(t),'piece '+(selected===i?'chosen':''),g.done||g.turn||!moves.some(m=>m.index===i))).join('');
  const ends=g.ends;
  const actions=moves.length ? moves.filter(m=>m.index===selected).map(m=>button('end'+m.end,(m.end?'Sağa':'Sola')+' · '+ends[m.end])).join('') : button('draw',g.stock.length?'Taş çek':'Pas geç');
  return {
    board:(g.rivals?`<div class="seats">${g.rivals.map((r,i)=>`<div class="seat ${g.done?(g.winner===i+1?'won':''):g.turn===i+1?'now':''}"><div class="name">${r.name}</div><small>${g.hands[i+1].length} taş</small>${g.done?row(g.hands[i+1].map(t=>tile(t)).join('')):''}</div>`).join('')}</div>`+label('Yerde '+g.stock.length+' taş'):
      label('Rakip · '+g.hands[1].length+' taş   /   Yerde '+g.stock.length)+(g.done?row(g.hands[1].map(t=>tile(t)).join('')):''))+
      '<div class="chain">'+(g.line.map(t=>tile(t,true)).join('')||'İlk taş en büyük çift olmalı')+'</div>'+
      label(g.line.length?'Sol uç '+ends[0]+'   /   Sağ uç '+ends[1]:(g.turn?g.name(g.turn)+' açıyor':'Sen açıyorsun')+' · En büyük çift')+row(rack),
    note:g.done?'Kalan puanlar · '+g.sums.map((s,i)=>(i?g.name(i):'Sen')+' '+s).join(' / '):[g.message,g.turn||!g.line.length?'':!moves.length?'Oynanabilir taş yok.':selected===null?'Uçlardan biriyle eşleşen taşı seç.':'Taşın yerleşeceği ucu seç.'].filter(Boolean).join(' · '),
    actions
  };
}

function tavlaView(g,selected) {
  const moves=g.turn||g.done?[]:legal(g);
  const starts=new Set(moves.map(m=>m.from));
  const targets=moves.filter(m=>m.from===selected);
  function point(i) {
    const n=g.points[i], count=Math.abs(n), target=targets.some(m=>m.to===i);
    const stack=range(Math.min(count,5)).map(j=>`<i class="${n<0?'dark':''}">${j===4 && count>5?count:''}</i>`).join('');
    return button('p'+i,`<small>${i+1}</small>${stack}`,'point '+(target?'target':selected===i?'chosen':starts.has(i)?'start':''),!target&&!starts.has(i));
  }
  const board=range(12).map(i=>point(12+i)).join('')+range(12).map(i=>point(11-i)).join('');
  let actions='';
  if(!g.dice.length) actions=button('roll','Zar at');
  else if(!moves.length) actions=button('pass','Hamle yok · Geç');
  else {
    if(starts.has(BAR)) actions+=button('p'+BAR,'Kırık pul · '+g.bar[0],selected===BAR?'chosen':'');
    if(targets.some(m=>m.to===OFF)) actions+=button('p'+OFF,'Pul topla');
  }
  if(g.canUndo) actions+=button('undo','↶ Geri al','undo');
  return {
    board:label('Rakip · Siyah   /   Kırık '+g.bar[1]+'   /   Toplanan '+g.off[1])+
      '<div class="board">'+board+'</div>'+label('Sen · Beyaz   /   Kırık '+g.bar[0]+'   /   Toplanan '+g.off[0])+
      '<div class="dice">'+g.dice.map(pip).join(' ')+'</div>',
    note:g.message+' · '+(selected!==null?'İşaretli hedefi seç.':'Beyaz pulları 24’ten 1’e doğru ilerlet.'),
    actions
  };
}

// El başlatmak için gereken çip (pokerde bir elde en çok 38 çip yatırılabilir)
const need={blackjack:10,poker:40};
// Bu elde şu ana kadar masaya koyduğum çip
// Masaya E ile oturunca seçilebilen rakip sayısı: en az, en çok, ilk öneri
const company={poker:[1,5,3],blackjack:[0,3,2],domino:[1,2,2]};
// Oyunu kurar; rivals varsa misafirlerle kalabalık masa
function make(type,{first=0,stake,rivals}={}) {
  if(type==='poker') return rivals?new PokerTable(first,stake,rivals):new Poker(first,stake);
  if(type==='blackjack') return rivals?.length?new BlackjackTable(rivals,stake):new Blackjack(null,stake);
  return type==='domino'?new Domino(rivals):new Tavla();
}
const staked=g=>g instanceof PokerTable?g.put[0]:g instanceof Blackjack?g.bet:(g.pot+g.paid[0]-g.paid[1])/2;
export function createSalon(tables,onExit,audio,wallet,saves,onHand=()=>{},{company:invite=()=>[],deal:pay=()=>{}}={}) {
  const sound=audio.tableSound;
  const panel=document.createElement('section');
  panel.id='salon';
  panel.hidden=true;
  document.body.append(panel);
  let table=null, selected=null, timer;
  const states=t=>[t,...(t.matches?.values()??[])];
  const live=s=>s.bet ? s.bet.active : !!s.game && !s.game.done && !!need[s.type];
  const stored=saves?.part('salon',()=>tables.flatMap((t,at)=>states(t).filter(s=>s.game && live(s)).map(s=>
    ({at,guest:s.opponent?.id,bet:!!s.bet,...pack({game:s.game,series:s.series,score:s.score,round:s.round,stake:s.stake,booked:s.booked})}))));
  for(const {at,guest,bet,game,series,...rest} of stored??[]) {
    const t=tables[at];
    if(!t) continue;
    let s=t;
    if(guest) (t.matches??=new Map()).set(guest,s={type:t.type,opponent:{id:guest}});
    Object.assign(s,rest,{game:revive(make(t.type,{rivals:game.rivals}),game),rivals:game.rivals});
    if(bet) s.bet=wallet.resume(guest??s.rivals?.map(r=>r.id));
    if(series) {
      s.series=revive(new TableMatch(t.type,series.points.length),series);
      if(series.last && s.game.done) s.series.last=s.game; // aynı el iki kez sayılmasın
    }
  }
  // Turnuva bitti: masada kalan nakit ve çipler iade edilir
  function refund() {
    for(const t of tables) for(const s of states(t)) {
      if(!live(s)) continue;
      if(s.bet) s.bet.finish(0); else wallet.change(-(s.booked??0));
      s.game=s.series=null;
    }
    saves?.save();
  }
  function nearby(p) {
    let closest, distance=1.45;
    for(const t of tables) {
      if(Math.abs(t.y-p.y)>.6) continue;
      const x=Math.abs(t.x-p.x), z=Math.abs(t.z+(t.type==='blackjack' ? .5 : 0)-p.z);
      const [w,h]=t.type==='poker'?[1.4,.75]:t.type==='blackjack'?[1.15,.6]:[.45,.45];
      const d=Math.hypot(Math.max(0,(t.rotation?z:x)-w),Math.max(0,(t.rotation?x:z)-h));
      if(d<distance) {closest=t;distance=d;}
    }
    return closest;
  }
  const cashGame=t=>!!t.opponent || !need[t.type];
  const short=t=>cashGame(t)?!t.bet?.active && wallet.cash<STAKE:wallet.chips<need[t.type];
  // Masadaki çiple cüzdanı eşitle: bahis yatınca düşer, el bitince kazanç eklenir
  function settle() {
    const g=table.game;
    if(table.opponent || !need[table.type]) return;
    const now=g.done?g.result:-staked(g);
    wallet.change(now-table.booked);
    table.booked=now;
  }
  /* ---- Arkadaşla maç: durum yalnız hamleden sonra, aynalanmış olarak gönderilir ---- */
  const push=k=>table.duel.send({k,type:table.type,game:mirror(table.type,pack(table.game))});
  function newSeries() {
    if(need[table.type] || (table.series && table.series.winner===null)) return;
    table.series=new TableMatch(table.type);
  }
  function ready() {
    const d=table.duel;
    if(d.mine) return;
    if(!table.bet?.active && !(table.bet=wallet.wager())) return;
    d.mine=true;
    d.send({k:'ready'});
    dealDuel();
  }
  function dealDuel() { // kartları daveti gönderen dağıtır
    const d=table.duel;
    if(!d.dealer || !d.mine || !d.theirs) return;
    d.mine=d.theirs=false;
    newSeries();
    const first=table.round++%2;
    const g=table.game=table.type==='blackjack'?new Blackjack(table.opponent):make(table.type,{first});
    if(table.type==='blackjack' && !g.done) g.turn=first;
    g.opponent=table.opponent;
    selected=null;
    push('deal');
    dealt();
  }
  // Bahis masadayken bırakan kaybeder; eller arasında para iade edilir
  const forfeit=()=>!!table.bet?.active && !!table.game && (table.series?table.series.winner===null:!table.game.done);
  function receive(m) {
    const d=table?.duel;
    if(!d) return;
    if(m.k==='ready') {d.theirs=true;dealDuel();}
    else if(m.k==='quit') {
      hurry();
      const won=m.forfeit===true && forfeit(), name=table.opponent.name;
      if(table.bet?.active) table.bet.finish(won?1:0);
      close();
      d.ended(won?name+' maçı bıraktı. Bahis senin!':name+' masadan kalktı.');
      return;
    }
    else {
      const state=accept(table.type,m.game);
      if(!state || (m.k==='move' && !(table.game?.turn===1 && !table.game.done))) return;
      if(m.k==='deal') {
        if(d.dealer) return;
        d.mine=d.theirs=false;
        newSeries();
        table.game=revive(make(table.type),state);
        table.game.done=!!state.done;
        table.game.opponent=table.opponent;
        selected=null;
        dealt();
      } else if(m.k==='move') moveWithSound(table.game,()=>revive(table.game,state));
      else return;
    }
    render();
  }
  function abandon() { // bağlantı koptu ya da oyun kapanıyor: para iade
    if(!table?.duel) return;
    hurry();
    table.duel.send({k:'quit',forfeit:false});
    if(table.bet?.active) table.bet.finish(0);
    close();
  }
  function duel({type,opponent,dealer,send,ended}) {
    table={type,opponent,score:0,round:0,duel:{dealer,send,ended,mine:false,theirs:false}};
    selected=null;
    panel.hidden=false;
    document.body.classList.add('seated');
    ready();
    render();
  }
  // Misafirlerle oynanan masa: koltuk sayısı seçilir, maç sürdükçe aynı kişiler oturur
  const crowded=()=>!table.opponent && !table.duel && !!company[table.type];
  function gather() {
    const [least,,usual]=company[table.type], n=table.seats??usual;
    if(table.rivals?.length!==n) table.rivals=invite(table,n);
    if(table.rivals.length<least) table.rivals=[...table.rivals,{name:'Rakip'}];
  }
  const waiting=()=>table.duel.mine?table.opponent.name+' bekleniyor…':'';
  function deal() {
    const running=table.series?.winner===null, crowd=crowded() && (!running || !!table.rivals); // eski kayıtta adsız rakiple başlamış maç öyle biter
    if(crowd && !running) gather();
    if(cashGame(table) && !table.bet?.active) {
      table.bet=wallet.wager(table.opponent?.id??(crowd?table.rivals.map(r=>r.id):null));
      if(!table.bet) return;
    }
    table.booked=0;
    if(!need[table.type] && (!table.series || table.series.winner!==null)) {
      table.series=new TableMatch(table.type,crowd && table.type==='domino'?table.rivals.length+1:2);
      table.round=0;
    }
    const first=table.round++%(crowd?table.rivals.length+1:2);
    table.game=crowd?make(table.type,{first,stake:table.stake,rivals:table.rivals}):
      table.type==='blackjack'?new Blackjack(table.opponent,table.stake):make(table.type,{first,stake:table.stake});
    table.game.opponent=table.opponent;
    dealt();
    selected=null;
  }
  // Yeni el: kartlar render içinde tek tek gelir, zar ve taşların sesi hemen duyulur
  function dealt() {
    table.seen=need[table.type]?blank(table.game):null;
    if(!table.seen) sound(table.type==='tavla'?'dice':'domino',table.type==='tavla'?1:5);
  }
  // Rakibin kartları açık mı: el bitti ya da gerçek rakip kendi elini oynuyor
  const open=g=>g instanceof Poker?!!g.showdown:!!g.done || !!table.opponent && g.turn===1 && (!table.duel || !!g.stood);
  // Dağıtım sürerken masadan kalkılırsa el sonucuyla kapanır
  function hurry() {
    const g=table?.game;
    if(!g || !table.seen || !need[table.type] || !dealStep(g,structuredClone(table.seen),open(g))) return;
    table.seen=full(g,open(g));
    render();
  }
  // Compare the actual state change, including automatic dealer and bot moves.
  function moveWithSound(g,act) {
    const bot=g.turn>0, opponent=bot ? 0 : 1;
    const pot=g.pot, bet=g.bet, out=g.out?.slice();
    const line=g.line?.length, stock=g.stock?.length;
    const dice=g.dice?.length, points=g.points, broken=g.bar?.[opponent];
    act();
    if(g instanceof Blackjack) {
      if(g.bet>bet) sound('chips');
    } else if(g instanceof Poker) {
      if(g.pot>pot) sound('chips',1,bot);
      if(g.folded!==undefined || g.out?.some((o,i)=>o && !out[i])) sound('card',2,bot);
    } else if(g instanceof Domino) {
      if(g.line.length>line) sound('domino',1,bot);
      if(g.stock.length<stock) sound('draw',1,bot);
    } else if(g.dice.length>dice) sound('dice',1,bot);
    else if(g.points!==points) sound('checker',g.bar[opponent]>broken ? 2 : 1,bot);
  }
  function render() {
    clearTimeout(timer);
    const {game:g,type,series}=table;
    if(!g && table.duel) {
      panel.innerHTML=`<article class="${type}"><header><h2>${names[type]}</h2>${button('exit','Ayrıl · E','exit')}</header><main>${label(waiting()||insufficient)}</main></article>`;
      return;
    }
    if(!g) return !cashGame(table)?chooseStake():crowded() && !short(table)?chooseSeats():broke();
    settle();
    const isCard=g instanceof Blackjack || g instanceof Poker;
    let fresh=null, pace=360; // kalabalık masada ilk kartlar daha hızlı dağıtılır
    if(isCard) {
      table.seen??=full(g,open(g));
      fresh=dealStep(g,table.seen,open(g));
      if(fresh) pace=fresh.flip?(g.hands?.length>2?330:520):fresh.seat==='board'?420:fresh.first?Math.max(170,440-40*table.seen.hands.length):360;
      if(fresh) sound('card',1,fresh.seat!==0);
    }
    const view=isCard?cardView(fresh?partial(g,table.seen):g,table.opponent?Infinity:wallet.chips,table.seen,fresh):g instanceof Domino?dominoView(g,selected):tavlaView(g,selected);
    if(g instanceof Blackjack && table.opponent) {
      view.note='21’e en yakın el kazanır. Nakit iddia sabittir.';
    }
    let actions=view.actions, note=view.note;
    if(fresh) { // sonuç ve düğmeler son karttan sonra gelir
      actions='<span>Kartlar dağıtılıyor…</span>';
      timer=setTimeout(render,pace);
    } else if(g.done && series) {
      series.record(g);
      const over=series.winner!==null;
      const reason=g instanceof Domino?note:series.award===2?'Mars':'';
      const hand=g.result?(g.result>0?'Sen':g.rivals?g.name(g.winner):'Rakip')+' +'+series.award+' puan':'El berabere';
      const outcome=over?(series.winner?'Maçı '+(g.rivals?g.name(series.winner):'Rakip')+' kazandı':'Maçı kazandın!'):'';
      note=[reason,hand,outcome].filter(Boolean).join(' · ');
      if(over && table.paid!==g) table.bet.finish(series.winner?-1:1,table.rivals?.[series.winner-1]?.id); // rövanş bahsi eski elle kapanmasın
      if(over) table.paid=g;
      const felt=table.opponent??g.rivals?.[(g.winner||1)-1]; // elin kazananı, ben kazandıysam ilk rakip
      if(!over && !table.duel && !g.felt && g.result && felt?.id) onHand(felt,-g.result);
      g.felt=true;
      actions=button('next',over?crowded()?'Yeni maç':'Yeni maç · '+price:'Sonraki el','',short(table));
    } else if(g.done) {
      if(!g.counted) {
        table.score+=g.result;g.counted=true;
        if(g.gains) { // masadaki misafirlerin kazancı turnuva sıralamasına işlenir
          g.rivals.forEach((r,i)=>{if(r.id && g.gains[i+1]) pay(r.id,g.gains[i+1]);});
          const most=g.rivals.map((r,i)=>[r,g.gains[i+1]]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0];
          if(most[0].id && most[1]) onHand(most[0],most[1]);
        }
      }
      const result=g.result>0?'Kazandın':g.result<0?'Kaybettin':'Berabere';
      const reason=g.folded!==undefined?(g.folded?'Rakip çekildi':'Çekildin'):g instanceof PokerTable?
        g.showdown?g.winners.map(i=>g.name(i)).join(', ')+' · '+categories[g.showdown[g.winners[0]].category]:'Herkes çekildi':'';
      note=[reason,result+(g.result?' · '+(g.result>0?'+':'')+g.result+(isCard?' çip':' puan'):'')].filter(Boolean).join(' — ');
      if(table.paid!==g) table.bet?.finish(g.result);
      table.paid=g;
      actions=button('next',table.bet?'Yeni el · '+price:'Yeni el · Bahis seç','',short(table));
      if(!table.bet && short(table)) note+=' · Yeni el için '+need[type]+' çip gerekir, kasadan alabilirsin.';
    } else if(g.turn) {
      actions='<span>'+(g.rivals?g.name(g.turn):'Rakip')+' oynuyor…</span>';
      if(!table.duel) timer=setTimeout(()=>{
        moveWithSound(g,()=>g instanceof Poker ? g.play(g.bot()) : g.bot());
        render();
      },g instanceof Tavla?420:g.hands?.length>2?520:650);
    }
    if(!fresh && g.done && table.duel?.mine) actions='<span>'+waiting()+'</span>';
    if(table.bet && short(table)) note+=' · '+insufficient;
    const signed=n=>(n>0?'+':n<0?'−':'')+Math.abs(n).toLocaleString('tr-TR'), rival=table.opponent?.name??'Rakip';
    const points=series?series.points:table.opponent?[table.score,-table.score||0]:null, turn=g.done||fresh?null:g.turn??0;
    const scoreboard=points
      ? versus({rival:g.rivals?g.rivals.map(r=>r.name):rival,points,turn,title:series?series.goal+' puana':'Masa skoru',detail:table.bet?.label,show:series?String:signed,colors:type==='tavla'?['#fff3d6','#26282c']:undefined})
      : tally([['Çiplerin',(wallet.chips-(fresh && g.done?g.result+staked(g):0)).toLocaleString('tr-TR')],
        g instanceof Poker?['Pot',g.pot]:['Bahis',g.bet],['Bu masada',signed(table.score),table.score>0?'up':table.score<0?'down':'']]);
    panel.innerHTML=`<article class="${type}" style="--pace:${Math.min(300,pace-40)}ms">
      <header><h2>${names[type]}</h2>${scoreboard}${button('exit','Ayrıl · E','exit')}</header>
      <main>${view.board}</main>
      <footer><div class="${g.done && !fresh?'result '+(g.result>0?'win':g.result<0?'lose':''):''}">${note}</div>${row(actions)}</footer>
    </article>`;
    if(points) flash(panel,table.flash??={},points);
    if(table.opponent) {
      for(const section of panel.querySelectorAll('main,footer')) {
        section.innerHTML=section.innerHTML.replaceAll('Krupiye',table.opponent.name).replaceAll('Rakip',table.opponent.name).replaceAll('çip','puan');
      }
    }
    saves?.save();
  }
  // Rakip sayısı düğmeleri; seçim masada kalır
  function seatPicker() {
    const [from,to,usual]=company[table.type], n=table.seats??=usual;
    return `<div class="caption">${table.type==='blackjack'?'Masadaki öbür oyuncular':'Rakip sayısı'}</div>`+row(range(to-from+1).map(i=>`<button data-id="seats${from+i}" class="count" aria-pressed="${from+i===n}">${from+i||'Yok'}</button>`).join(''));
  }
  function pickSeats(id) {
    table.seats=Number(id.slice(5));
    for(const b of panel.querySelectorAll('.count')) b.setAttribute('aria-pressed',b.dataset.id===id);
    panel.querySelector('.stakes').dispatchEvent(new Event('seats'));
  }
  function chooseSeats() {
    panel.innerHTML=`<article class="${table.type}"><header><h2>${names[table.type]}</h2>${button('exit','Ayrıl · E','exit')}</header>
      <main class="stakes"><h2>Kaç kişiyle oynayacaksın?</h2>${seatPicker()}<output aria-live="polite"></output></main>
      <footer>50 puana ilk ulaşan kazanır. Eli bitiren, ötekilerin elinde kalan puanları toplar.${row(button('deal','Oyuna başla · '+price))}</footer></article>`;
    const show=()=>{panel.querySelector('output').textContent='Herkes '+price+' yatırır · Kazanırsan +'+STAKE*table.seats+' $';};
    panel.querySelector('.stakes').addEventListener('seats',show);
    show();
  }
  function chooseStake() {
    const poker=table.type==='poker';
    const min=poker?1:need.blackjack, step=poker?1:2;
    const max=Math.floor(wallet.chips/(poker?need.poker:step))*step;
    const options=poker?[1,2,5,10,25,50]:[10,20,50,100,250,500];
    const initial=table.stake<=max?table.stake:min;
    panel.innerHTML=`<article class="${table.type}">
      <header><h2>${names[table.type]}</h2>${tally([['Çiplerin',wallet.chips.toLocaleString('tr-TR')]])}${button('exit','Ayrıl · E','exit')}</header>
      <main class="stakes">
        <h2>${poker?'Küçük kör bahsi seç':'Bahsini seç'}</h2>
        ${row(options.map(n=>button('stake'+n,n,'token',n>max)).join(''))}
        <label>Çip <input type="number" min="${min}" step="${step}" max="${max}" value="${initial}"></label>
        ${seatPicker()}
        <output aria-live="polite"></output>
      </main>
      <footer>${poker?'Masa için küçük kör bahsin 40 katı bakiye gerekir. Yalnızca oynadığın çipler düşülür.':'En az 10 çip. Blackjack 3’e 2 ödediği için çift sayı seç.'}
      ${row(button('deal','Kartları dağıt'))}</footer>
    </article>`;
    const input=panel.querySelector('input'), start=panel.querySelector('[data-id="deal"]');
    function blindOf(n) { // sıradaki eldeki yerime göre
      const size=table.seats+1, small=size===2?table.round%2:(table.round%size+1)%size;
      return small===0?n+' çip':(small+1)%size===0?2*n+' çip':'yok';
    }
    panel.querySelector('.stakes').addEventListener('seats',()=>preview());
    function preview() {
      const n=input.valueAsNumber;
      start.disabled=!input.validity.valid || !Number.isSafeInteger(n) || n<min || n>max;
      for(const chip of panel.querySelectorAll('.token')) chip.setAttribute('aria-pressed',chip.dataset.id==='stake'+n);
      panel.querySelector('output').textContent=max<min?'En az '+need[table.type]+' çip gerekiyor. Kasadan çip alabilirsin.':
        start.disabled?'Geçerli bir tutar seç · '+min+' – '+max+' çip':
        poker?'Kör bahisler '+n+' / '+2*n+' · Artışlar '+2*n+' / '+4*n+' · Bu el kör bahsin '+blindOf(n):
        'Bahis '+n+' çip · Doğal blackjack kazancı +'+1.5*n+' çip';
    }
    input.oninput=preview;
    input.onkeydown=e=>{if(e.key==='Enter') start.click();};
    preview();
  }
  function broke() {
    panel.innerHTML=`<article class="${table.type}"><header><h2>${names[table.type]}</h2>${button('exit','Ayrıl · E','exit')}</header><main>${label(insufficient)}</main></article>`;
  }
  function leave(force=false) {
    hurry();
    if(table?.duel) {
      if(force===true) return abandon();
      const lose=forfeit();
      if(lose && !confirm('Maçı bırakırsan bahsi '+table.opponent.name+' kazanır. Bırakılsın mı?')) return;
      if(!table?.duel) return;
      table.duel.send({k:'quit',forfeit:lose});
      if(table.bet?.active) table.bet.finish(lose?-1:0);
    }
    close();
  }
  function close() {
    clearTimeout(timer);
    audio.stopTable();
    panel.hidden=true;
    if(!live(table) && !table.opponent) table.rivals=null; // sonraki oturuşta masada başkaları olabilir
    table=null;
    document.body.classList.remove('seated');
    onExit();
  }
  panel.onclick=e=>{
    const id=e.target.closest('button')?.dataset.id;
    if(!id) return;
    if(id==='exit') return leave();
    const g=table.game;
    if(!g) {
      if(id.startsWith('seats')) return pickSeats(id);
      if(id==='deal' && cashGame(table)) {deal();return render();}
      const input=panel.querySelector('.stakes input');
      if(!input) return;
      if(id.startsWith('stake')) {
        input.value=id.slice(5);
        input.oninput();
        return;
      }
      if(id!=='deal') return;
      input.oninput();
      if(panel.querySelector('[data-id="deal"]').disabled) return;
      table.stake=input.valueAsNumber;
      sound('chips');
      deal();
      return render();
    }
    const before=table.duel && JSON.stringify(pack(g));
    if(id==='next') {
      if(!g.done || short(table)) return;
      if(table.duel) ready();
      else if(cashGame(table) && !(crowded() && table.series?.winner!==null)) deal();
      else table.game=null;
    }
    else if(g.done || g.turn>0) return;
    else if(g instanceof Domino) {
      if(id.startsWith('tile')) {
        selected=Number(id.slice(4));
        const options=g.moves.filter(m=>m.index===selected);
        if(options.length===1 || g.ends[0]===g.ends[1]) {
          moveWithSound(g,()=>g.play(selected,options[0].end));
          selected=null;
        }
      } else {
        moveWithSound(g,()=>g.play(selected,Number(id.slice(3))));
        selected=null;
      }
    } else if(g instanceof Tavla) {
      if(id==='roll') moveWithSound(g,()=>g.roll());
      else if(id==='pass') g.play();
      else if(id==='undo') {moveWithSound(g,()=>g.undo());selected=null;}
      else {
        const i=Number(id.slice(1));
        const move=legal(g).find(m=>m.from===selected && m.to===i);
        if(move) {moveWithSound(g,()=>g.play(move));selected=null;}
        else selected=selected===i?null:i;
      }
    } else moveWithSound(g,()=>g.play(id));
    if(table.duel && table.game===g && JSON.stringify(pack(g))!==before) push('move');
    render();
  };
  return {
    get active() {return !!table;}, get type() {return table?.type ?? null;},
    get opponent() {return table?.opponent ?? null;},
    nearby,leave,refund,duel,receive,abandon,
    get dueling() {return !!table?.duel;},
    hint:t=>'E · '+names[t.type]+(t.bet?.active || (t.game && !t.game.done)?' · Devam et':cashGame(t)?' · '+price+' iddia':' oyna'),
    enter(t,opponent=null) {
      if(opponent) {
        t.matches??=new Map();
        if(!t.matches.has(opponent.id)) t.matches.set(opponent.id,{type:t.type,opponent});
        table=t.matches.get(opponent.id);
        table.opponent=opponent;
        if(table.game) table.game.opponent=opponent;
      } else table=t;
      selected=null;
      if(!table.game) {
        table.score??=0;
        table.round??=0;
        if(cashGame(table) && !crowded() && !short(table)) deal();
      }
      panel.hidden=false;
      document.body.classList.add('seated');
      render();
    }
  };
}
