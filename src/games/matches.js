import { Carom, R } from '../core/carom.js';
import { MiniGolf, cup, holes } from './golf.js';

export const names={blackjack:'Blackjack',poker:'Texas Hold’em',domino:'Domino',tavla:'Tavla',carom:'Üç top bilardo',golf:'Mini golf',tennis:'Tenis'};
// temper: karakterin o anki ruh hâli; gece içen, yenilince hırslanan...
export function rival(guest,type,{skill=0,risk=0}={}) {
  const favorite=guest.favorite===names[type];
  return {id:guest.id,name:guest.name,color:guest.colors[0],favorite,
    skill:Math.max(.2,(favorite ? .88 : .45+(guest.room%5)*.075)+skill), risk:Math.min(1,((guest.room*7)%11)/10+risk)};
}

export class TableMatch {
  constructor(type,seats=2) {
    this.goal=type==='domino'?50:3;
    this.points=Array(seats).fill(0);
    this.winner=null;
  }
  record(hand) {
    if(!hand.done || this.last===hand || this.winner!==null) return;
    this.last=hand;
    // In a blocked domino hand only the difference in remaining pips counts.
    if(!hand.result) {this.award=0;return;}
    const i=hand.winner??(hand.result>0?0:1);
    this.award=hand.sums ? Math.abs(hand.sums.reduce((a,b)=>a+b,0)-2*hand.sums[i]) : Math.abs(hand.result);
    this.points[i]+=this.award;
    if(this.points[i]>=this.goal) this.winner=i;
  }
}

export class CaromMatch extends Carom {
  constructor(opponent,random=Math.random) {
    super();
    this.goal=5;
    this.opponent=opponent;
    this.random=random;
  }
  reset() {
    super.reset();
    this.turn=0;
    this.points=[0,0];
    this.winner=null;
    this.plan=null;
  }
  get canShoot(){return !this.moving && !this.turn && this.winner===null;}
  // The engine expects the striker at index 0. Restore the visible ball
  // colours through this mapping when yellow has the turn.
  ball(i){return this.balls[this.turn && i<2 ? 1-i : i];}
  planShot() {
    const [p,...targets]=this.balls;
    let choice;
    for(let k=0;k<6+this.opponent.skill*14;k++) {
      const q=targets[k%2], dx=q.x-p.x,dz=q.z-p.z;
      const arc=Math.asin(Math.min(1,2*R/Math.hypot(dx,dz)));
      const angle=Math.atan2(dz,dx)+(this.random()-.5)*arc*1.86;
      const power=.27+this.random()*.44;
      const trial=new Carom();
      trial.balls=this.balls.map(b=>({...b}));
      trial.shoot(angle,power);
      trial.update(12);
      const merit=trial.hits===3?3:trial.hits?1:0;
      if(!choice || merit>choice.merit) choice={angle,power,merit};
      if(merit===3) break;
    }
    choice.angle+=(this.random()-.5)*.052*(1-this.opponent.skill);
    this.plan=choice;
    this.wait=1.25;
  }
  update(dt) {
    if(this.winner!==null) return;
    if(!this.moving) {
      if(this.turn && (this.wait-=dt)<=0) this.shoot(this.plan.angle,this.plan.power);
      return;
    }
    super.update(dt);
    if(this.moving) return;
    if(this.hits===3) {
      if(++this.points[this.turn]>=this.goal) {this.winner=this.turn;return;}
    } else {
      this.turn=1-this.turn;
      [this.balls[0],this.balls[1]]=[this.balls[1],this.balls[0]];
    }
    if(this.turn) this.planShot();
  }
}

export class GolfMatch {
  constructor(opponent,random=Math.random) {
    this.opponent=opponent;
    this.random=random;
    this.reset();
  }
  reset(){
    this.games=[new MiniGolf(),new MiniGolf()];
    this.playoff=0;
    this.turn=0;
    this.wait=0;
  }
  get active(){return this.games[this.turn];}
  get complete(){return this.games.every(g=>g.state==='cup');}
  get roundComplete(){return this.complete && this.games[0].scores.length>=holes.length;}
  get winner(){
    if(!this.roundComplete) return null;
    const [a,b]=this.games;
    return a.total===b.total?null:a.total<b.total?0:1;
  }
  get finished(){return this.winner!==null;}
  press(){
    if(this.complete && !this.finished) {
      if(this.roundComplete) this.playoff++;
      const index=this.playoff?(this.playoff-1)%holes.length:this.games[0].scores.length;
      this.games.forEach(g=>g.start(index));
      this.turn=0;
    } else if(!this.turn && !this.complete) this.active.press();
  }
  planShot() {
    const g=this.active;
    let [x,z]=cup(g.i);
    if(g.i===1 && g.z>-1.45) [x,z]=[0,-2.4];
    if(g.i===5 && g.z>2 && g.x>.05) [x,z]=[0,2.3];
    if((g.i===3 || g.i===4) && g.z>.65 && Math.abs(g.x)>.44) [x,z]=[0,.85];
    const distance=Math.hypot(x-g.x,z-g.z);
    const error=(this.random()-.5)*(1-this.opponent.skill);
    g.angle=Math.atan2(x-g.x,g.z-z)+error*.22;
    this.power=Math.max(.015,Math.min(1,(Math.sqrt(1.9*(distance+.06))-.35)/4.85+error*.08));
    this.wait=1.1;
  }
  update(dt,sound) {
    if(this.complete) return;
    const g=this.active;
    if(this.turn && g.state==='aim') {
      this.wait-=dt;
      g.charge=this.power*Math.min(1,1-this.wait/1.1);
      if(this.wait<=0){g.release();sound('putt');}
      return;
    }
    const rolling=g.state==='roll';
    g.update(dt,sound);
    if(!rolling || g.state==='roll') return;
    if(g.strokes>=10 && g.state!=='cup') {
      g.strokes=10;g.scores.push(10);g.state='cup';
    }
    if(this.complete) {this.turn=0;return;}
    if(this.games[1-this.turn].state!=='cup') this.turn=1-this.turn;
    if(this.turn) this.planShot();
  }
}
