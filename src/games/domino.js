import { shuffle } from './cards.js';

const weight=t=>t[0]+t[1];
export class Domino {
  constructor(first=0) {
    this.stock=[];
    for(let a=0;a<=6;a++) for(let b=a;b<=6;b++) this.stock.push([a,b]);
    shuffle(this.stock);
    this.hands=[this.stock.splice(0,7),this.stock.splice(0,7)];
    this.turn=first;
    this.line=[];
    this.passes=0;
    this.message='';
  }
  get ends() { return [this.line[0]?.[0],this.line.at(-1)?.[1]]; }
  get moves() {
    const moves=[];
    this.hands[this.turn].forEach((tile,index)=>{
      if(!this.line.length) moves.push({index,end:0});
      else this.ends.forEach((value,end)=>{
        if(tile.includes(value)) moves.push({index,end});
      });
    });
    return moves;
  }
  play(index,end) {
    if(this.done) return;
    const hand=this.hands[this.turn], moves=this.moves;
    if(!moves.length) {
      if(this.stock.length) {
        hand.push(this.stock.pop());
        this.message=this.turn?'Rakip taş çekti':'Taş çektin';
        return;
      }
      this.passes++;
      this.message=this.turn?'Rakip pas geçti':'Pas geçtin';
    } else {
      if(!moves.some(m=>m.index===index && m.end===end)) return;
      const [tile]=hand.splice(index,1);
      if(this.line.length && tile[1-end]!==this.ends[end]) tile.reverse();
      this.line[end?'push':'unshift'](tile);
      this.passes=0;
      this.message=this.turn?'Rakip '+tile.join(' · ')+' oynadı':'Taşını oynadın';
    }
    if(!hand.length || this.passes===2) {
      this.done=true;
      this.sums=this.hands.map(h=>h.reduce((s,t)=>s+weight(t),0));
      this.result=!hand.length ? (this.turn?-1:1) : Math.sign(this.sums[1]-this.sums[0]);
    }
    this.turn=1-this.turn;
  }
  bot() {
    const h=this.hands[1];
    const rate=m=>{
      const tile=h[m.index];
      if(!this.opponent) return weight(tile);
      const next=tile[0]===this.ends[m.end]?tile[1]:tile[0];
      const support=h.filter(t=>t.includes(next)).length-1;
      return weight(tile)+support*this.opponent.skill*3+(tile[0]===tile[1]?this.opponent.risk*4:0);
    };
    const [m]=this.moves.sort((a,b)=>rate(b)-rate(a));
    this.play(m?.index,m?.end);
  }
}
