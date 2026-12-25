export const TAVLA_START = { 0: [2, 1], 5: [5, 0], 7: [3, 0], 11: [5, 1], 12: [5, 0], 16: [3, 1], 18: [5, 1], 23: [2, 0] };
// Positive checkers move toward 0. The bar and tray are outside the board.
export const BAR=24, OFF=25;
const die=()=>1+Math.floor(Math.random()*6);
export function applyMove(state,{from,to,die}) {
  const {turn}=state, sign=turn?-1:1;
  const points=state.points.slice(), bar=state.bar.slice(), off=state.off.slice(), dice=state.dice.slice();
  dice.splice(dice.indexOf(die),1);
  if(from===BAR) bar[turn]--;
  else points[from]-=sign;
  if(to===OFF) off[turn]++;
  else {
    if(points[to]===-sign) {bar[1-turn]++;points[to]=0;}
    points[to]+=sign;
  }
  return {points,bar,off,dice,turn};
}

function candidates({points,bar,turn,dice}) {
  const sign=turn?-1:1, moves=[];
  const index=distance=>turn?24-distance:distance-1;
  const sources=[];
  if(bar[turn]) sources.push(25);
  else for(let d=24;d>0;d--) if(points[index(d)]*sign>0) sources.push(d);
  for(const die of new Set(dice)) {
    for(const d of sources) {
      const from=d===25?BAR:index(d);
      if(d>die) {
        const to=index(d-die);
        if(points[to]*sign>=-1) moves.push({from,to,die});
      } else if(sources[0]<=6 && (d===die || d===sources[0])) moves.push({from,to:OFF,die});
    }
  }
  return moves;
}

// Retain moves that can use the maximum number of dice, including doubles.
export function legal(state) {
  const memo=new Map();
  function depth(s) {
    if(!s.dice.length) return 0;
    const key=[...s.points,...s.bar,...s.dice].join();
    if(memo.has(key)) return memo.get(key);
    let max=0;
    for(const m of candidates(s)) {
      max=Math.max(max,1+depth(applyMove(s,m)));
      if(max===s.dice.length) break;
    }
    memo.set(key,max);
    return max;
  }
  const max=depth(state);
  const choices=candidates(state).filter(m=>1+depth(applyMove(state,m))===max);
  if(max!==1) return choices;
  const high=Math.max(...choices.map(m=>m.die));
  return choices.filter(m=>m.die===high);
}

export class Tavla {
  constructor() {
    this.points=Array(24).fill(0);
    for(const [i,[n,c]] of Object.entries(TAVLA_START)) this.points[i]=c?-n:n;
    this.bar=[0,0]; this.off=[0,0];
    let a=die(),b=die();
    while(a===b) b=die();
    this.turn=Number(b>a);
    this.dice=[a,b];
    this.message='Açılış zarı · Sen '+a+' · Rakip '+b;
  }
  roll() {
    if(this.done || this.dice.length) return;
    const a=die(),b=die();
    this.dice=a===b?[a,a,a,a]:[a,b];
    this.message=(this.turn?'Rakip':'Sen')+' · '+a+' ve '+b;
  }
  play(move) {
    if(this.done || !this.dice.length) return;
    const moves=legal(this);
    if(moves.length) {
      const chosen=moves.find(m=>m.from===move?.from && m.to===move?.to && m.die===move?.die);
      if(!chosen) return;
      Object.assign(this,applyMove(this,chosen));
      const label=i=>i===BAR?'Kırık':i===OFF?'Dışarı':i+1;
      this.message=(this.turn?'Rakip':'Sen')+' · '+label(chosen.from)+' → '+label(chosen.to);
    } else {
      this.message=this.turn?'Rakip oynayamadı':'Hamle yok';
      this.dice=[];
    }
    if(this.off[this.turn]===15) {
      this.done=true;
      this.result=(this.turn?-1:1)*(this.off[1-this.turn]?1:2);
    } else if(!this.dice.length) this.turn=1-this.turn;
  }
  bot() {
    if(!this.dice.length) return this.roll();
    const risk=this.opponent?.risk??.5;
    const rating=m=>(m.to===OFF?12:this.points[m.to]===1?5+10*risk:this.points[m.to]===-1?8-6*risk:0)
      +(this.points[m.from]===-1?3:this.points[m.from]===-2?-3:0)+m.die*.2+Math.random();
    const options=legal(this).map(move=>({move,value:rating(move)}));
    this.play(options.sort((a,b)=>b.value-a.value)[0]?.move);
  }
}
