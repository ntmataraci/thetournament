import { shuffle } from './cards.js';

const weight=t=>t[0]+t[1];
// Eldeki en büyük çiftin değeri; çift yoksa -1
const topDouble=hand=>Math.max(-1,...hand.filter(t=>t[0]===t[1]).map(t=>t[0]));
export class Domino {
  // Eli en büyük çift kimdeyse o açar. İki elde de çift yoksa taşlar yeniden dağıtılır.
  // rivals: masadaki misafirler (1 ya da 2); verilmezse adsız tek rakip
  constructor(rivals=null) {
    if(rivals) this.rivals=rivals;
    const n=rivals?rivals.length+1:2;
    let doubles;
    do {
      this.stock=[];
      for(let a=0;a<=6;a++) for(let b=a;b<=6;b++) this.stock.push([a,b]);
      shuffle(this.stock);
      this.hands=Array.from({length:n},()=>this.stock.splice(0,7));
      doubles=this.hands.map(topDouble);
    } while(Math.max(...doubles)<0);
    this.turn=doubles.indexOf(Math.max(...doubles));
    this.line=[];
    this.passes=0;
    this.message='';
  }
  name(i) {return this.rivals?.[i-1]?.name??'Rakip';}
  get ends() { return [this.line[0]?.[0],this.line.at(-1)?.[1]]; }
  get moves() {
    const moves=[], opening=this.line.length?-1:topDouble(this.hands[this.turn]);
    this.hands[this.turn].forEach((tile,index)=>{
      if(!this.line.length) {
        // İlk taş en büyük çift olmak zorunda (eski kayıtta çift yoksa her taş açar)
        if(opening<0 || (tile[0]===opening && tile[1]===opening)) moves.push({index,end:0});
      }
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
        this.message=this.turn?this.name(this.turn)+' taş çekti':'Taş çektin';
        return;
      }
      this.passes++;
      this.message=this.turn?this.name(this.turn)+' pas geçti':'Pas geçtin';
    } else {
      if(!moves.some(m=>m.index===index && m.end===end)) return;
      const [tile]=hand.splice(index,1);
      if(this.line.length && tile[1-end]!==this.ends[end]) tile.reverse();
      this.line[end?'push':'unshift'](tile);
      this.passes=0;
      this.message=this.turn?this.name(this.turn)+' '+tile.join(' · ')+' oynadı':'Taşını oynadın';
    }
    if(!hand.length || this.passes===this.hands.length) {
      this.done=true;
      this.sums=this.hands.map(h=>h.reduce((s,t)=>s+weight(t),0));
      // Kapanan oyunda en az puanı olan kazanır; en az puan iki kişideyse el berabere
      const least=Math.min(...this.sums), lows=this.sums.flatMap((s,i)=>s===least?[i]:[]);
      const winner=!hand.length?this.turn:lows.length===1?lows[0]:null;
      this.result=winner===null?0:winner?-1:1;
      if(this.rivals) this.winner=winner;
    }
    this.turn=(this.turn+1)%this.hands.length;
  }
  bot() {
    const h=this.hands[this.turn], who=this.rivals?.[this.turn-1]??this.opponent;
    const rate=m=>{
      const tile=h[m.index];
      if(!who) return weight(tile);
      const next=tile[0]===this.ends[m.end]?tile[1]:tile[0];
      const support=h.filter(t=>t.includes(next)).length-1;
      return weight(tile)+support*who.skill*3+(tile[0]===tile[1]?who.risk*4:0);
    };
    const [m]=this.moves.sort((a,b)=>rate(b)-rate(a));
    this.play(m?.index,m?.end);
  }
}
