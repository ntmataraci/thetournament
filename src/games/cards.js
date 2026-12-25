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
export function total(hand) {
  const values=hand.map(c=>rank(c)===14?1:Math.min(rank(c),10));
  const sum=values.reduce((a,b)=>a+b,0);
  return sum+(sum<=11 && values.includes(1)?10:0);
}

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
    if(this.opponent && total(this.player)<=21) {this.turn=1;return;}
    if(total(this.player)<=21) while(total(this.dealer)<17) this.dealer.push(this.deck.pop());
    this.finish();
  }
  bot() {
    if(!this.opponent || this.done || this.turn!==1) return;
    const value=total(this.dealer);
    const threshold=16+Math.round(2*this.opponent.risk);
    if(value<threshold) this.dealer.push(this.deck.pop());
    if(value>=threshold || total(this.dealer)>=21) this.finish();
  }
  finish() {
    const p=total(this.player), d=total(this.dealer);
    this.done=true;
    this.result=p>21 ? -this.bet : d>21 || p>d ? this.bet : p===d ? 0 : -this.bet;
    if(p===21 && this.player.length===2 && this.result>0) this.result*=1.5;
  }
}

export const categories=['Yüksek kart','Per','Döper','Üçlü','Kent','Renk','Ful','Kare','Sıralı renk'];
// Five base-15 digits preserve kicker order when comparing hands.
function five(hand) {
  const counts=new Map();
  for(const c of hand) counts.set(rank(c),(counts.get(rank(c))||0)+1);
  const order=[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a)||b-a);
  const flush=hand.every(c=>suit(c)===suit(hand[0]));
  const straight=order.length===5 && (order[0]-order[4]===4 || order.join()==='14,5,4,3,2');
  const a=counts.get(order[0]), b=counts.get(order[1]);
  const category=straight && flush?8:a===4?7:a===3 && b===2?6:flush?5:straight?4:a===3?3:b===2?2:a===2?1:0;
  if(straight && order[0]===14 && order[1]===5) order.shift();
  let score=category;
  for(let i=0;i<5;i++) score=score*15+(order[i]||0);
  return {score,category};
}
export function best(cards) {
  if(cards.length===5) return five(cards);
  let winner;
  for(let i=0;i<cards.length;i++) {
    const value=best(cards.filter((_,j)=>j!==i));
    if(!winner || value.score>winner.score) winner=value;
  }
  return winner;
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
    const [a,b]=this.hands[1].map(rank);
    const strength=this.board.length ? best([...this.board,...this.hands[1]]).category : a===b?2:(a+b>=21?1:0);
    const roll=Math.random();
    const risk=this.opponent?.risk??.5;
    if(this.actions.includes('raise') && roll<Math.min(.75,.02+.12*risk+.2*strength)) return 'raise';
    if(this.due && roll>.68+.2*risk+.12*strength) return 'fold';
    return this.due?'call':'check';
  }
}

