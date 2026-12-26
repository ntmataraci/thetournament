export function shuffle(items) {
  for (let i=items.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}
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

function equity(hand,board,samples) {
  const mine=[...hand,...board], unseen=[];
  for(let c=0;c<52;c++) if(!mine.includes(c)) unseen.push(c);
  const theirs=mine.slice(), known=mine.length;
  let wins=0;
  for(let i=0;i<samples;i++) {
    // Partial shuffle for two hole cards and the missing board.
    for(let j=0;j<9-known;j++) {
      const k=j+Math.floor(Math.random()*(unseen.length-j));
      [unseen[j],unseen[k]]=[unseen[k],unseen[j]];
      if(j<2) theirs[j]=unseen[j];
      else mine[known+j-2]=theirs[known+j-2]=unseen[j];
    }
    wins+=(1+Math.sign(best(mine).score-best(theirs).score))/2;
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

