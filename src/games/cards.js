export function shuffle(items) {
  for (let i=items.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}
const range=n=>Array.from({length:n},(_,i)=>i);
const deck = () => shuffle(Array.from({length:52},(_,i)=>i));
export const rank = c => c%13+2;
export const suit = c => Math.floor(c/13);
function handValue(hand) {
  const values=hand.map(c=>rank(c)===14?1:Math.min(rank(c),10));
  const sum=values.reduce((a,b)=>a+b,0);
  const soft=sum<=11 && values.includes(1);
  return {value:sum+(soft?10:0),soft};
}
export function total(hand) {return handValue(hand).value;}

export class Blackjack {
  constructor(opponent=null,bet=10) {
    this.opponent=opponent;
    this.deck=deck();
    this.player=this.deck.splice(0,2);
    this.dealer=this.deck.splice(0,2);
    this.bet=bet;
    if(total(this.player)===21 || total(this.dealer)===21) this.finish();
  }
  get actions() {
    if(this.done) return [];
    return this.player.length===2 ? ['hit','stand','double'] : ['hit','stand'];
  }
  play(action) {
    if(!this.actions.includes(action)) return;
    if(action==='double') this.bet*=2;
    if(action!=='stand') this.player.push(this.deck.pop());
    if(action==='hit' && total(this.player)<21) return;
    // Gerçek rakiple: önce biri, sonra öbürü oynar; stood ilk oynayanın bittiğini söyler
    if(this.opponent && !this.stood && total(this.player)<=21) {this.turn=1;this.stood=true;return;}
    if(!this.opponent && total(this.player)<=21) while(total(this.dealer)<17) this.dealer.push(this.deck.pop());
    this.finish();
  }
  bot() {
    if(!this.opponent || this.done || this.turn!==1) return;
    const {value,soft}=handValue(this.dealer);
    const target=total(this.player), {skill=.65,risk=.5}=this.opponent;
    if(value>target || value===21) return this.finish();
    if(value===target) {
      const safe=soft || value<=11?1:(21-value)/13;
      if(skill*(safe-.5)+(risk-.5)*.3 < (Math.random()-.5)*(1-skill)) return this.finish();
    }
    this.dealer.push(this.deck.pop());
    if(total(this.dealer)>=21) this.finish();
  }
  finish() {
    const p=total(this.player), d=total(this.dealer);
    this.done=true;
    this.result=p>21 ? -this.bet : d>21 || p>d ? this.bet : p===d ? 0 : -this.bet;
    if(p===21 && this.player.length===2 && this.result>0) this.result*=1.5;
  }
}

export const categories=['Yüksek kart','Per','Döper','Üçlü','Kent','Renk','Ful','Kare','Sıralı renk'];
// Each rank occupies one bit. An ace also counts as low in a wheel.
const high=mask=>31-Math.clz32(mask);
function straight(mask) {
  if(mask&1<<14) mask|=2;
  const runs=mask & mask<<1 & mask<<2 & mask<<3 & mask<<4;
  const top=high(runs);
  return runs?(31<<(top-4))&~2:0;
}
export function best(cards) {
  if(cards.length<5) return;
  let all=0,pairs=0,trips=0,quads=0,flush=0;
  const suits=[0,0,0,0], counts=[0,0,0,0];
  for(const c of cards) {
    const bit=1<<rank(c), s=suit(c);
    quads|=trips&bit;
    trips|=pairs&bit;
    pairs|=all&bit;
    all|=bit;
    suits[s]|=bit;
    if(++counts[s]>=5) flush=suits[s];
  }
  // Five base-15 digits preserve kicker order after the leading groups.
  function value(category,mask,n,a=0,b=0) {
    let score=category;
    for(let i=0;i<5;i++) {
      const group=i===0?a:i===1?b:0;
      const digit=group || (i<n && mask?high(mask):0);
      score=score*15+digit;
      mask&=~(1<<digit);
    }
    return {score,category};
  }
  const run=straight(flush), three=high(trips), other=pairs&~(1<<three);
  if(run) return value(8,run,5);
  if(quads) return value(7,all,2,high(quads));
  if(trips && other) return value(6,all,2,three,high(other));
  if(flush) return value(5,flush,5);
  const line=straight(all);
  if(line) return value(4,line,5);
  if(trips) return value(3,all,3,three);
  const pair=high(pairs), second=pairs&~(1<<pair);
  if(second) return value(2,all,3,pair,high(second));
  return pairs?value(1,all,4,pair):value(0,all,5);
}

// Eldeki kartların kazanma payı: görünmeyen kartlar rivals kadar rakibe rastgele dağıtılır
function equity(hand,board,samples,rivals=1) {
  const mine=[...hand,...board], unseen=[];
  for(let c=0;c<52;c++) if(!mine.includes(c)) unseen.push(c);
  const known=mine.length, theirs=range(rivals).map(()=>mine.slice()), need=2*rivals+7-known;
  let wins=0;
  for(let i=0;i<samples;i++) {
    // Partial shuffle for the hole cards and the missing board.
    for(let j=0;j<need;j++) {
      const k=j+Math.floor(Math.random()*(unseen.length-j));
      [unseen[j],unseen[k]]=[unseen[k],unseen[j]];
      if(j<2*rivals) theirs[j>>1][j%2]=unseen[j];
      else {
        const at=known+j-2*rivals;
        mine[at]=unseen[j];
        for(const t of theirs) t[at]=unseen[j];
      }
    }
    const score=best(mine).score;
    let share=1;
    for(const t of theirs) {
      const other=best(t).score;
      if(other>score) {share=0;break;}
      if(other===score) share++;
    }
    if(share) wins+=1/share;
  }
  return wins/samples;
}

export class Poker {
  constructor(button=0,blind=1) {
    this.deck=deck();
    this.hands=[this.deck.splice(0,2),this.deck.splice(0,2)];
    this.board=[];
    this.button=button;
    this.turn=button;
    this.blind=blind;
    this.paid=button===0?[blind,2*blind]:[2*blind,blind];
    this.pot=3*blind;
    this.street=0;
    this.raises=0;
    this.acted=false;
    this.log=[];
  }
  get due() {return this.paid[1-this.turn]-this.paid[this.turn];}
  get unit() {return this.blind*(this.street<2?2:4);}
  get actions() {
    if(this.done) return [];
    const options=this.due?['fold','call']:['check'];
    if(this.raises<3) options.push('raise');
    return options;
  }
  play(action) {
    if(!this.actions.includes(action)) return;
    const i=this.turn;
    const cost=this.due+(action==='raise'?this.unit:0);
    const verb={fold:'çekildi',check:'pas geçti',raise:'artırdı',call:'gördü'}[action];
    if(i===1) this.log.push('Rakip '+verb);
    this.last=[i,verb];
    if(action==='fold') {
      this.done=true;
      this.folded=i;
      this.result=i===0 ? -this.potContribution : this.potContribution;
      return;
    }
    this.pot+=cost;
    this.paid[i]+=cost;
    this.turn=1-i;
    if(action==='raise') this.raises++;
    if(!this.acted || action==='raise') { this.acted=true; return; }
    if(this.street===3) {
      this.done=true;
      this.showdown=this.hands.map(h=>best([...h,...this.board]));
      this.result=Math.sign(this.showdown[0].score-this.showdown[1].score)*this.pot/2;
      return;
    }
    this.street++;
    this.board.push(...this.deck.splice(0,this.street===1?3:1));
    this.turn=1-this.button;
    this.acted=false;
    this.raises=0;
    this.paid=[0,0];
  }
  get potContribution() { return (this.pot-this.due)/2; }
  bot() {
    if(this.done) return;
    const {skill=.65,risk=.5}=this.opponent??{};
    const win=equity(this.hands[this.turn],this.board,Math.round(48+160*skill));
    const raises=Math.floor((this.raises+Number(this.due>0))/2);
    const estimate=win+(Math.random()-.5)*.45*(1-skill)-.035*raises*skill;
    const odds=this.due/(this.pot+this.due);
    if(!this.opponent && this.due && estimate<odds+.04*(1-risk)) return 'fold';
    const bluff=.09*risk*(1-skill/2)/(1+raises);
    if(this.actions.includes('raise') && (estimate>.66-.18*risk || Math.random()<bluff)) return 'raise';
    return this.due?'call':'check';
  }
}

// Krupiyeye karşı birkaç misafirle aynı masa. Herkes krupiyeyle ayrı ayrı yarışır.
export class BlackjackTable extends Blackjack {
  constructor(rivals=[],bet=10) {
    super(null,bet);
    this.rivals=rivals;
    this.others=rivals.map(()=>({hand:this.deck.splice(0,2)}));
    if(this.done) this.finish();
  }
  finish() {
    if(!this.others) {this.done=true;return;} // kurucu daha bitmedi
    super.finish(); // kendi sonucum krupiyenin o anki eliyle belli
    if(this.dealer.length>2 || total(this.dealer)<21) this.others.forEach((o,i)=>{
      while(this.wants(o.hand,this.rivals[i]?.skill)) o.hand.push(this.deck.pop());
    });
    if(this.others.some(o=>total(o.hand)<=21 && !natural(o.hand))) while(total(this.dealer)<17) this.dealer.push(this.deck.pop());
    const d=total(this.dealer);
    for(const o of this.others) {
      const p=total(o.hand);
      o.result=p>21?-1:natural(o.hand)?(natural(this.dealer)?0:1):natural(this.dealer)?-1:d>21?1:Math.sign(p-d);
    }
  }
  // Usta oyuncu krupiyenin açık kartına bakar, acemi arada bir fazla kart ister
  wants(hand,skill=.65) {
    const {value,soft}=handValue(hand), up=total(this.dealer.slice(0,1));
    if(value>=(soft?18:17)) return false;
    if(!soft && value>=12 && up>=2 && up<=6) return Math.random()>.5+skill/2;
    return true;
  }
}
const natural=hand=>hand.length===2 && total(hand)===21;

// 2-6 kişilik masa; koltuk 0 oyuncu, i. koltuk rivals[i-1]. Oyuncu çekilince el onun için biter.
export class PokerTable extends Poker {
  constructor(button=0,blind=1,rivals=[{},{}]) {
    super(0,blind);
    const n=rivals.length+1, small=n===2?button:(button+1)%n, big=(small+1)%n;
    Object.assign(this,{rivals,button,deck:deck(),turn:(big+1)%n,todo:n,out:Array(n).fill(false),acts:Array(n).fill('')});
    this.hands=range(n).map(()=>this.deck.splice(0,2));
    this.paid=Array(n).fill(0);
    this.paid[small]=blind;
    this.paid[big]=2*blind;
    this.put=this.paid.slice(); // el boyunca yatırılan
  }
  get due() {return Math.max(...this.paid)-this.paid[this.turn];}
  get alive() {return range(this.hands.length).filter(i=>!this.out[i]);}
  name(i) {return i?this.rivals[i-1].name??'Rakip':'Sen';}
  next(i) {
    do i=(i+1)%this.hands.length; while(this.out[i]);
    return i;
  }
  play(action) {
    if(!this.actions.includes(action)) return;
    const i=this.turn, cost=this.due+(action==='raise'?this.unit:0);
    this.acts[i]={fold:'Çekildi',check:'Pas',raise:(this.due?'Artırdı ':'Bahis ')+(this.paid[i]+cost),call:'Gördü'}[action];
    if(i) this.log=[this.name(i)+' '+{fold:'çekildi',check:'pas geçti',raise:'artırdı',call:'gördü'}[action]];
    if(action==='fold') {
      this.out[i]=true;
      if(i===0) this.folded=0;
      if(i===0 || this.alive.length===1) return this.settle();
      this.todo--;
    } else {
      this.pot+=cost;
      this.paid[i]+=cost;
      this.put[i]+=cost;
      if(action==='raise') {this.raises++;this.todo=this.alive.length-1;}
      else this.todo--;
    }
    if(this.todo) {this.turn=this.next(i);return;}
    if(this.street===3) {
      this.showdown=this.scores(this.board);
      return this.settle();
    }
    this.street++;
    this.board.push(...this.deck.splice(0,this.street===1?3:1));
    this.turn=this.next(this.button);
    this.todo=this.alive.length;
    this.raises=0;
    this.paid.fill(0);
    this.acts=this.acts.map((a,k)=>this.out[k]?a:'');
  }
  scores(board) {return this.hands.map((h,i)=>this.out[i]?null:best([...h,...board]));}
  // Oyuncu çekildiyse kalanların eli görünmeden sonuçlanır; gains toplamı hep sıfırdır
  settle() {
    const alive=this.alive;
    let winners=alive;
    if(alive.length>1) {
      const scores=this.showdown??this.scores([...this.board,...this.deck.slice(0,5-this.board.length)]);
      const top=Math.max(...alive.map(i=>scores[i].score));
      winners=alive.filter(i=>scores[i].score===top);
    }
    this.gains=this.put.map(n=>-n);
    const share=Math.floor(this.pot/winners.length);
    winners.forEach((i,k)=>{this.gains[i]+=k?share:this.pot-share*(winners.length-1);});
    if(!this.out[0]) this.winners=winners;
    this.done=true;
    this.result=this.gains[0];
  }
  bot() {
    if(this.done) return;
    const i=this.turn, {skill=.65,risk=.5}=this.rivals[i-1]??{}, rivals=this.alive.length-1, fair=1/(rivals+1);
    const win=equity(this.hands[i],this.board,Math.round(48+160*skill),rivals);
    const raises=Math.floor((this.raises+Number(this.due>0))/2);
    const estimate=win+((Math.random()-.5)*.9*(1-skill)-.07*raises*skill)*fair;
    const behind=this.alive.filter(k=>k!==i && this.paid[k]<Math.max(...this.paid)).length; // arkadan daha para gelebilir
    if(this.due && estimate<this.due/(this.pot+this.due*(1+.7*behind))+.08*(1-risk)*fair) return 'fold';
    if(this.actions.includes('raise') && (estimate>(1.32-.36*risk)*fair || Math.random()<.09*risk*(1-skill/2)/(1+raises))) return 'raise';
    return this.due?'call':'check';
  }
}
