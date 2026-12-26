export const courtCenter=[41,40.25];
const G=9.81, R=.034, STEP=1/180;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const stepToward=(v,to,d)=>v+clamp(to-v,-d,d);
const height=(p,t)=>p.y+p.vy*t-G*t*t/2;
const runSpeed=skill=>3.6+2.7*skill;
export const strokes={
  serve:{name:'Servis',bounce:.7,pace:.79},
  forehand:{name:'Forehand',bounce:.72,pace:.84},
  backhand:{name:'Kesme backhand',bounce:.51,pace:.67},
  lob:{name:'Aşırtma',bounce:.68,pace:.74}
};

export class Tennis {
  constructor(random=Math.random) {
    this.random=random;
    this.reset();
  }
  reset(){
    this.second=false;
    this.score=[0,0];
    this.games=[0,0];
    this.winner=null;
    this.message='';
    this.time=0;
    this.rally=0;
    this.prepare();
  }
  prepare(){
    const n=this.score[0]+this.score[1];
    this.server=(this.games[0]+this.games[1])%2;
    this.side=n%2?-1:1;
    this.players=[0,1].map(i=>({x:(i?1:-1)*(i===this.server?12.08:10.8),z:(i?-1:1)*this.side*1.7,swing:0,run:0}));
    this.phase='ready';
    this.hitter=this.server;
    this.target=this.server===0?-2*this.side:0;
    this.depth=9.4;
    this.stroke='serve';
    this.pending='forehand';
    this.swingTime=this.cooldown=0;
    this.ball={x:this.players[this.server].x,y:1,z:this.players[this.server].z+.38};
  }
  get serveAim(){return this.phase==='ready'||this.phase==='toss';}
  aim(across,deep=0) {
    if(this.serveAim && this.server===1 || this.phase==='point' || this.phase==='over') return;
    this.target=clamp(this.target+across,-4.6,4.6);
    if(!this.serveAim) this.depth=clamp(this.depth+deep,3.5,11.65);
  }
  get validAim(){
    return Math.abs(this.target)<=4.115 && (!this.serveAim || this.target*this.side<=0);
  }
  press(stroke='forehand') {
    if(this.phase==='ready') {
      this.phase='toss';
      this.rally=0;
      this.message='';
      this.timer=0;
    } else if(this.phase==='play' && this.hitter===1 && this.cooldown<=0) {
      this.pending=stroke;
      this.players[0].stroke=stroke;
      this.swingTime=.32;
      this.cooldown=.38;
      this.players[0].swing=.32;
    }
  }
  hit(i,serve,sound) {
    const p=this.ball, dir=i?-1:1;
    const stroke=serve?'serve':i?'forehand':this.pending;
    this.stroke=stroke;
    this.players[i].stroke=stroke;
    const skill=this.opponent?.skill??.65;
    let targetZ=i ? (serve?this.side*(1.1+this.random()*2.3):(this.random()-.5)*7.65) : this.target;
    const userZ=this.players[0].z;
    if(i && !serve && userZ && this.random()<clamp((skill-.45)*2,0,1))
      targetZ=-Math.sign(userZ)*(2+Math.abs(targetZ)*.5);
    const targetX=dir*(serve?5:i?8.6+this.random()*1.55:this.depth);
    // Solve the launch velocity for the selected landing point. Flight time
    // controls the arc independently of the lateral angle and shot depth.
    const distance=Math.hypot(targetX-p.x,targetZ-p.z);
    let duration=clamp(distance/14,1.18,1.55);
    if(serve) duration=1.13;
    else if(stroke==='lob') duration=clamp(1.66+distance*.022,1.8,2.2);
    else if(stroke==='backhand') duration=clamp(distance/13,1.28,1.73);
    else if(!i) duration=clamp(distance/17,1.08,1.38);
    p.vx=(targetX-p.x)/duration;
    p.vz=(targetZ-p.z)/duration;
    p.vy=(R-p.y)/duration+G*duration/2;
    this.landing={x:targetX,z:targetZ};
    this.players[i].swing=.24;
    this.hitter=i;
    this.serving=serve;
    this.miss=false;
    this.bounces=0;
    this.phase='play';
    this.swingTime=0;
    this.reaction=.18+this.random()*.2+(.65-skill)*.44;
    if(!i) this.planReturn(duration,skill);
    this.rally++;
    if(!i && serve) this.target=0;
    sound('racket');
  }
  planReturn(duration,skill) {
    const cpu=this.players[1],p=this.ball,{bounce,pace}=strokes[this.stroke];
    const vy=(G*duration-p.vy)*bounce;
    const width=Math.min(1,Math.abs(this.landing.z)/4);
    const error=(this.random()*2-1)*(2.6-1.6*skill)*(.3+.7*width);
    let best=Infinity;
    // First playable intercept within running range, or the closest attempt.
    for(let t=.03;t<2*vy/G;t+=.02) {
      const y=R+vy*t-G*t*t/2;
      const x=this.landing.x+p.vx*pace*t;
      if(x>13.25) break;
      if(y<=.14 || y>=2.22) continue;
      const z=clamp(this.landing.z+p.vz*pace*t+error,-5.8,5.8);
      const gap=Math.hypot(x-cpu.x,z-cpu.z)-runSpeed(skill)*(duration+t-this.reaction);
      if(gap<best) {best=gap;this.intercept={x,z};}
      if(gap<=0) break;
    }
    if(best===Infinity) this.intercept=this.landing;
    const short=this.serving?0:clamp((7-this.landing.x)/3,0,1);
    this.missChance=Math.min(.9,.015+.012*this.rally+width*(.99-.88*skill+(.4-.32*skill)*short));
  }
  get pointLabel() {
    const [a,b]=this.score;
    if(a>=3 && b>=3) return a===b?'40 – 40 · Berabere':a>b?'AV – 40':'40 – AV';
    return this.score.map(n=>[0,15,30,40][n]).join(' – ');
  }
  point(i,why) {
    if(this.winner!==null) return;
    this.score[i]++;
    this.message=why+' · '+(i?'Rakip sayı aldı':'Sayı senin');
    this.phase='point';
    this.timer=1.35;
    if(this.score[i]>=4 && this.score[i]-this.score[1-i]>=2) {
      this.games[i]++;
      this.score=[0,0];
      this.message=i?'Oyunu Rakip kazandı':'Oyunu kazandın';
      if(this.games[i]===6) {
        this.winner=i;
        this.phase='over';
      }
    }
  }
  fault(reason) {
    if(this.serving && !this.second) {
      this.second=true;
      this.message=reason+' · İkinci servis';
      this.prepare();
    } else this.point(1-this.hitter,this.serving?'Çift hata':reason);
  }
  update(dt,input={},sound=()=>{}) {
    this.time+=dt;
    while(this.time>=STEP) {this.time-=STEP;this.tick(input,sound);}
  }
  tick(input,sound) {
    if(this.phase==='over') return;
    if(this.phase==='point') {
      if((this.timer-=STEP)<=0) {this.second=false;this.prepare();}
      return;
    }
    const [user,cpu]=this.players,p=this.ball;
    this.aim((input.aim||0)*STEP*6,(input.depth||0)*STEP*6);
    if(this.serveAim) {
      if(this.phase==='ready') return;
      this.timer+=STEP;
      const t=this.timer;
      p.y=1+5.48*t-G*t*t/2;
      if(t>=.57) this.hit(this.server,true,sound);
      return;
    }
    for(const a of this.players) a.swing=Math.max(0,a.swing-STEP);
    this.cooldown-=STEP;
    this.swingTime-=STEP;
    this.reaction-=STEP;
    const {forward=0,right=0}=input;
    const speed=STEP*6.8/Math.max(1,Math.hypot(forward,right));
    user.x=clamp(user.x+forward*speed,-13.25,-1.3);
    user.z=clamp(user.z+right*speed,-5.8,5.8);
    user.run=forward||right?user.run+STEP*13:0;
    const goal=this.hitter===0 ? (this.reaction<0?this.intercept:cpu) : {x:10.8,z:0};
    const depth=goal.x,destination=goal.z;
    const travel=Math.hypot(depth-cpu.x,destination-cpu.z);
    const speedCPU=STEP*runSpeed(this.opponent?.skill??.65);
    const fraction=Math.min(1,speedCPU/Math.max(.001,travel));
    cpu.x=stepToward(cpu.x,depth,Math.abs(depth-cpu.x)*fraction);
    cpu.z=stepToward(cpu.z,destination,Math.abs(destination-cpu.z)*fraction);
    cpu.run=travel<.02?0:cpu.run+STEP*11;
    const ground=height(p,STEP)<=R;
    const dt=ground?clamp((p.vy+Math.sqrt(p.vy*p.vy+2*G*(p.y-R)))/G,0,STEP):STEP;
    const net=-p.x/p.vx,z=p.z+p.vz*net;
    if(net>=0 && net<=dt && Math.abs(z)<6.4 && height(p,net)-R<.914+.156*(z/6.399)**2) {
      this.fault('File');return;
    }
    p.x+=p.vx*dt; p.z+=p.vz*dt;
    p.y=height(p,dt); p.vy-=G*dt;
    if(ground) {
      if(this.bounces) {this.point(this.hitter,'İkinci sekme');return;}
      const dir=this.hitter?-1:1;
      const eps=1e-9;
      if(p.x*dir<=0 || Math.abs(p.x)>(this.serving?6.4:11.885)+eps || Math.abs(p.z)>4.115+eps ||
        (this.serving && p.z*this.side*dir>eps)) {
        this.fault('Dışarı');return;
      }
      this.bounces++;
      this.serving=false;
      const {bounce,pace}=strokes[this.stroke];
      p.y=R;p.vy*=-bounce;p.vx*=pace;p.vz*=pace;
      const rest=STEP-dt;
      p.x+=p.vx*rest;p.z+=p.vz*rest;
      p.y=height(p,rest);p.vy-=G*rest;
      sound('bounce');
    }
    const receiver=1-this.hitter;
    const a=this.players[receiver];
    const gap=(p.x-a.x)*(receiver?-1:1);
    if(!this.serving && p.x*a.x>0 && gap>=-.45 && gap<1.22 && p.y<2.22 && p.y>.14 && Math.abs(p.z-a.z)<1.55) {
      if(receiver===0 && this.swingTime>0) this.hit(0,false,sound);
      else if(receiver===1 && this.bounces && gap<.74 && !this.miss) {
        if(this.random()<this.missChance) this.miss=true;
        else this.hit(1,false,sound);
      }
    }
    if(Math.abs(p.x)>14.4) this.point(this.hitter,'Karşılanamadı');
  }
}
