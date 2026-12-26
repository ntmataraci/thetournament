import { STAKE } from '../core/wallet.js';
import { price, insufficient } from './wagers.js';
import { Blackjack, Poker, rank, suit, total, categories, best } from './cards.js';
import { Domino } from './domino.js';
import { TableMatch } from './matches.js';
import { pack, revive } from '../core/saves.js';
import { mirror, accept } from '../net/mirror.js';
import { Tavla, BAR, OFF, legal } from './tavla.js';
import './salon.css';

const games={blackjack:Blackjack,poker:Poker,domino:Domino,tavla:Tavla};
const names={blackjack:'Blackjack',poker:'Texas Hold’em',domino:'Domino',tavla:'Tavla'};
const range=n=>Array.from({length:n},(_,i)=>i);
const button=(id,text,cls='',disabled=false)=>`<button data-id="${id}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
const row=html=>`<div class="row">${html}</div>`;
const label=text=>`<div class="caption">${text}</div>`;
function cards(hand,shown=hand.length,slots=hand.length) {
  return row(range(slots).map(i=>{
    if(i>=hand.length) return '<span class="card empty"></span>';
    if(i>=shown) return '<span class="card back">✦</span>';
    const r=rank(hand[i]), s=suit(hand[i]);
    return `<span class="card ${s===1||s===2?'red':''}">${r<11?r:'JQKA'[r-11]}<b>${'♠♥♦♣'[s]}</b></span>`;
  }).join(''));
}
function cardView(g,chips) {
  if(g instanceof Blackjack) return {
    board:label('Krupiye · '+(g.done?total(g.dealer):total(g.dealer.slice(0,1))+' + ?'))+
      cards(g.dealer,g.done?g.dealer.length:1)+label('Bahis · '+g.bet+' çip')+
      cards(g.player)+label('Sen · '+total(g.player)),
    note:'21’i geçmeden krupiyeyi yen. Krupiye 17’de durur. Blackjack 3’e 2 öder.',
    actions:g.actions.map(a=>button(a,{hit:'Kart al',stand:'Dur',double:'İkiye katla'}[a],'',a==='double'&&g.bet>chips)).join('')
  };
  const reveal=!!g.showdown, cost=a=>a==='call'?g.due:a==='raise'?g.due+g.unit:0;
  const handName=i=>g.board.length>=3?' · '+categories[best([...g.hands[i],...g.board]).category]:'';
  return {
    board:label('Rakip'+(g.button?' · Dağıtan':'')+(reveal?handName(1):''))+cards(g.hands[1],reveal?2:0)+
      label(['Başlangıç','Flop','Turn','River'][g.street]+' · Pot '+g.pot+' çip')+cards(g.board,g.board.length,5)+
      cards(g.hands[0])+label('Sen'+(g.button?'':' · Dağıtan')+handName(0)),
    note:[g.log.at(-1),'Kör bahisler '+g.blind+' / '+2*g.blind,'Sabit limit '+2*g.blind+' / '+4*g.blind,'Tur başına en fazla 3 artış'].filter(Boolean).join(' · '),
    actions:g.actions.map(a=>button(a,{fold:'Çekil',check:'Pas',call:'Gör · '+g.due,raise:(g.due?'Artır':'Bahis')+' · '+(g.due+g.unit)}[a],'',cost(a)>chips)).join('')
  };
}
const dots=['','5','19','159','1379','13579','134679'];
function pip(n) {
  const spots=Array.from(dots[n],k=>`<b style="grid-area:${Math.ceil(k/3)}/${(k-1)%3+1}"></b>`).join('');
  return `<i aria-label="${n}">${spots}</i>`;
}
const tile=([a,b])=>`<span class="tile">${pip(a)}${pip(b)}</span>`;
function dominoView(g,selected) {
  const moves=g.moves;
  const rack=g.hands[0].map((t,i)=>button('tile'+i,tile(t),'piece '+(selected===i?'chosen':''),g.done||g.turn||!moves.some(m=>m.index===i))).join('');
  const ends=g.ends;
  const actions=moves.length ? moves.filter(m=>m.index===selected).map(m=>button('end'+m.end,(m.end?'Sağa':'Sola')+' · '+ends[m.end])).join('') : button('draw',g.stock.length?'Taş çek':'Pas geç');
  return {
    board:label('Rakip · '+g.hands[1].length+' taş   /   Yerde '+g.stock.length)+
      (g.done?row(g.hands[1].map(tile).join('')):'')+
      '<div class="chain">'+(g.line.map(tile).join('')||'İlk taş en büyük çift olmalı')+'</div>'+
      label(g.line.length?'Sol uç '+ends[0]+'   /   Sağ uç '+ends[1]:(g.turn?'Rakip açıyor':'Sen açıyorsun')+' · En büyük çift')+row(rack),
    note:g.done?'Kalan puanlar · Sen '+g.sums[0]+' / Rakip '+g.sums[1]:[g.message,g.turn||!g.line.length?'':!moves.length?'Oynanabilir taş yok.':selected===null?'Uçlardan biriyle eşleşen taşı seç.':'Taşın yerleşeceği ucu seç.'].filter(Boolean).join(' · '),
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
const staked=g=>g instanceof Blackjack?g.bet:(g.pot+g.paid[0]-g.paid[1])/2;
export function createSalon(tables,onExit,audio,wallet,saves,onHand=()=>{}) {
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
    Object.assign(s,rest,{game:revive(new games[t.type](),game)});
    if(bet) s.bet=wallet.resume(guest);
    if(series) {
      s.series=revive(new TableMatch(t.type),series);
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
    const g=table.game=table.type==='blackjack'?new Blackjack(table.opponent):new games[table.type](first);
    if(table.type==='blackjack' && !g.done) g.turn=first;
    g.opponent=table.opponent;
    selected=null;
    push('deal');
    sound(table.type==='tavla'?'dice':table.type==='domino'?'domino':'card',4);
  }
  // Bahis masadayken bırakan kaybeder; eller arasında para iade edilir
  const forfeit=()=>!!table.bet?.active && !!table.game && (table.series?table.series.winner===null:!table.game.done);
  function receive(m) {
    const d=table?.duel;
    if(!d) return;
    if(m.k==='ready') {d.theirs=true;dealDuel();}
    else if(m.k==='quit') {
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
        table.game=revive(new games[table.type](),state);
        table.game.done=!!state.done;
        table.game.opponent=table.opponent;
        selected=null;
        sound(table.type==='tavla'?'dice':table.type==='domino'?'domino':'card',4);
      } else if(m.k==='move') moveWithSound(table.game,()=>revive(table.game,state));
      else return;
    }
    render();
  }
  function abandon() { // bağlantı koptu ya da oyun kapanıyor: para iade
    if(!table?.duel) return;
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
  const waiting=()=>table.duel.mine?table.opponent.name+' bekleniyor…':'';
  function deal() {
    if(cashGame(table) && !table.bet?.active) {
      table.bet=wallet.wager(table.opponent?.id);
      if(!table.bet) return;
    }
    table.booked=0;
    if(!need[table.type] && (!table.series || table.series.winner!==null)) {
      table.series=new TableMatch(table.type);
      table.round=0;
    }
    const first=table.round++%2;
    table.game=table.type==='blackjack'?new Blackjack(table.opponent,table.stake):new games[table.type](first,table.stake);
    table.game.opponent=table.opponent;
    if(table.type==='tavla') sound('dice');
    else if(table.type==='domino') sound('domino',5);
    else sound('card',4);
    selected=null;
  }
  // Compare the actual state change, including automatic dealer and bot moves.
  function moveWithSound(g,act) {
    const bot=g.turn===1, opponent=bot ? 0 : 1;
    const deck=g.deck?.length, pot=g.pot, bet=g.bet;
    const line=g.line?.length, stock=g.stock?.length;
    const dice=g.dice?.length, points=g.points, broken=g.bar?.[opponent];
    act();
    if(g instanceof Blackjack) {
      if(g.bet>bet) sound('chips');
      const draws=deck-g.deck.length;
      if(draws || g.done) sound('card',draws+Number(!!g.done),false,g.bet>bet ? .1 : 0);
    } else if(g instanceof Poker) {
      if(g.pot>pot) sound('chips',1,bot);
      const cards=deck-g.deck.length+(g.showdown || g.folded!==undefined ? 2 : 0);
      if(cards) sound('card',cards,bot,g.pot>pot ? .12 : 0);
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
    if(!g) return cashGame(table)?broke():chooseStake();
    settle();
    const isCard=g instanceof Blackjack || g instanceof Poker;
    const view=isCard?cardView(g,table.opponent?Infinity:wallet.chips):g instanceof Domino?dominoView(g,selected):tavlaView(g,selected);
    if(g instanceof Blackjack && table.opponent) {
      view.note='21’e en yakın el kazanır. Nakit iddia sabittir.';
      if(g.turn===1 && (!table.duel || g.stood)) view.board=label('Rakip · '+total(g.dealer))+cards(g.dealer)+label('Sen · '+total(g.player))+cards(g.player);
    }
    let actions=view.actions, note=view.note;
    if(g.done && series) {
      series.record(g);
      const over=series.winner!==null;
      const reason=g instanceof Domino?note:series.award===2?'Mars':'';
      const hand=g.result?(g.result>0?'Sen':'Rakip')+' +'+series.award+' puan':'El berabere';
      const outcome=over?(series.winner?'Maçı Rakip kazandı':'Maçı kazandın!'):'';
      note=[reason,hand,outcome].filter(Boolean).join(' · ');
      if(over && table.paid!==g) table.bet.finish(series.winner?-1:1); // rövanş bahsi eski elle kapanmasın
      if(over) table.paid=g;
      if(!over && !table.duel && !g.felt && g.result) onHand(table.opponent,-g.result);
      g.felt=true;
      actions=button('next',over?'Yeni maç · '+price:'Sonraki el','',short(table));
    } else if(g.done) {
      if(!g.counted) {table.score+=g.result;g.counted=true;}
      const result=g.result>0?'Kazandın':g.result<0?'Kaybettin':'Berabere';
      const reason=g.folded!==undefined?(g.folded?'Rakip çekildi':'Çekildin'):'';
      note=[reason,result+(g.result?' · '+(g.result>0?'+':'')+g.result+(isCard?' çip':' puan'):'')].filter(Boolean).join(' — ');
      if(table.paid!==g) table.bet?.finish(g.result);
      table.paid=g;
      actions=button('next',table.bet?'Yeni el · '+price:'Yeni el · Bahis seç','',short(table));
      if(!table.bet && short(table)) note+=' · Yeni el için '+need[type]+' çip gerekir, kasadan alabilirsin.';
    } else if(g.turn===1) {
      actions='<span>Rakip oynuyor…</span>';
      if(!table.duel) timer=setTimeout(()=>{
        moveWithSound(g,()=>g instanceof Poker ? g.play(g.bot()) : g.bot());
        render();
      },g instanceof Tavla?420:650);
    }
    if(g.done && table.duel?.mine) actions='<span>'+waiting()+'</span>';
    if(table.bet && short(table)) note+=' · '+insufficient;
    const scoreboard=series
      ? 'Sen '+series.points[0]+' – '+series.points[1]+' '+(table.opponent?.name??'Rakip')+' · Hedef '+series.goal+' puan'
      : (table.opponent?table.opponent.name:'Çiplerin · '+wallet.chips.toLocaleString('tr-TR'))+' / Masa skoru · '+table.score+(table.opponent?' puan':'');
    panel.innerHTML=`<article class="${type}">
      <header><h2>${names[type]}</h2><span>${scoreboard}${table.bet?' · '+table.bet.label:''}</span>${button('exit','Ayrıl · E','exit')}</header>
      <main>${view.board}</main>
      <footer><div class="${g.done?'result':''}">${note}</div>${row(actions)}</footer>
    </article>`;
    if(table.opponent) {
      for(const section of panel.querySelectorAll('main,footer')) {
        section.innerHTML=section.innerHTML.replaceAll('Krupiye',table.opponent.name).replaceAll('Rakip',table.opponent.name).replaceAll('çip','puan');
      }
    }
    saves?.save();
  }
  function chooseStake() {
    const poker=table.type==='poker';
    const min=poker?1:need.blackjack, step=poker?1:2;
    const max=Math.floor(wallet.chips/(poker?need.poker:step))*step;
    const options=poker?[1,2,5,10,25,50]:[10,20,50,100,250,500];
    const initial=table.stake<=max?table.stake:min;
    panel.innerHTML=`<article class="${table.type}">
      <header><h2>${names[table.type]}</h2><span>Çiplerin · ${wallet.chips.toLocaleString('tr-TR')}</span>${button('exit','Ayrıl · E','exit')}</header>
      <main class="stakes">
        <h2>${poker?'Küçük kör bahsi seç':'Bahsini seç'}</h2>
        ${row(options.map(n=>button('stake'+n,n,'token',n>max)).join(''))}
        <label>Çip <input type="number" min="${min}" step="${step}" max="${max}" value="${initial}"></label>
        <output aria-live="polite"></output>
      </main>
      <footer>${poker?'Masa için küçük kör bahsin 40 katı bakiye gerekir. Yalnızca oynadığın çipler düşülür.':'En az 10 çip. Blackjack 3’e 2 ödediği için çift sayı seç.'}
      ${row(button('deal','Kartları dağıt'))}</footer>
    </article>`;
    const input=panel.querySelector('input'), start=panel.querySelector('[data-id="deal"]');
    function preview() {
      const n=input.valueAsNumber;
      start.disabled=!input.validity.valid || !Number.isSafeInteger(n) || n<min || n>max;
      for(const chip of panel.querySelectorAll('.token')) chip.setAttribute('aria-pressed',chip.dataset.id==='stake'+n);
      panel.querySelector('output').textContent=max<min?'En az '+need[table.type]+' çip gerekiyor. Kasadan çip alabilirsin.':
        start.disabled?'Geçerli bir tutar seç · '+min+' – '+max+' çip':
        poker?'Kör bahisler '+n+' / '+2*n+' · Artışlar '+2*n+' / '+4*n+' · Bu el senin kör bahsin '+(table.round%2?2:1)*n+' çip':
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
      else if(cashGame(table)) deal();
      else table.game=null;
    }
    else if(g.done || g.turn===1) return;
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
    get active() {return !!table;},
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
        if(cashGame(table) && !short(table)) deal();
      }
      panel.hidden=false;
      document.body.classList.add('seated');
      render();
    }
  };
}
