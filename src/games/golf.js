export const holes=[[-30.5,33],[-38.5,33],[-43,33],[-43,43],[-37.5,43],[-31,43]];
export const teeX=[0,0,-.22,.36,-.34,.32];
export const cup=i=>i===1?[2.88,-2.4]:[0,-2.72];
export const holeNames=['Düz parkur','Sağ viraj','Tepe','Değirmen','Taş kemer','Su ve kum'];
const R=.027, STEP=1/240;
export const slope=(i,x,z)=>i===2 && Math.abs(x)<.825 && Math.abs(z)<1.2 ? .32*Math.cos(z*Math.PI/2.4)**2 : 0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rails(i) {
  const right=i===1?3.6:1.1;
  const boxes=[[-2,-1.1,-4,4],[right,4,-4,4],[-2,4,-4,-3.5],[-2,4,3.5,4]];
  if(i===1) boxes.push([1.1,4,-1.3,4]);
  for(const s of [-1,1]) {
    if(i===2) boxes.push([s*.85-.035,s*.85+.035,-1.2,1.2]);
    if(i===3) boxes.push([s*.39-.14,s*.39+.14,-.37,.37]);
    if(i===4) boxes.push([s*.565-.115,s*.565+.115,-.6,.6]);
  }
  return boxes;
}
const walls=holes.map((_,i)=>rails(i));
function collide(p,[x0,x1,z0,z1]) {
  const dx=p.x-clamp(p.x,x0,x1), dz=p.z-clamp(p.z,z0,z1);
  const d=Math.hypot(dx,dz);
  if(d>=R || !d) return false;
  const nx=dx/d,nz=dz/d;
  p.x+=nx*(R-d); p.z+=nz*(R-d);
  const v=p.vx*nx+p.vz*nz;
  if(v>=0) return false;
  p.vx-=1.77*v*nx; p.vz-=1.77*v*nz;
  return v<-.3;
}
function advance(p,i) {
  const inPatch=s=>i===5 && ((p.x-s*.55)/.47)**2+((p.z-s)/.99)**2<1;
  if(inPatch(1)) return 'water';
  const hill=slope(i,p.x,p.z)>0;
  const grade=hill ? .32*Math.PI/2.4*Math.sin(p.z*Math.PI/1.2) : 0;
  p.vz+=grade*7*STEP;
  const speed=Math.hypot(p.vx,p.vz);
  const drag=(inPatch(-1)?4.2:.95)*STEP;
  const factor=speed>drag?1-drag/speed:0;
  p.vx*=factor;p.vz*=factor;
  p.x+=p.vx*STEP;p.z+=p.vz*STEP;
  let hit=false;
  for(const box of walls[i]) if(collide(p,box)) hit=true;
  const [cx,cz]=cup(i);
  if(Math.hypot(p.x-cx,p.z-cz)<.092 && speed<2.05) return 'cup';
  if(!factor && Math.abs(grade)*7<=.95) return 'rest';
  return hit?'rail':'roll';
}

export class MiniGolf {
  constructor(){this.reset();}
  reset(){
    this.scores=[];
    this.start();
  }
  start(index=this.scores.length) {
    this.i=index;
    this.x=teeX[this.i]; this.z=2.72;
    this.vx=this.vz=this.strokes=this.angle=this.time=0;
    this.charge=null;
    this.state='aim';
    this.message='';
  }
  get total(){return this.scores.reduce((a,b)=>a+b,0)+(this.state==='cup'?0:this.strokes);}
  get finished(){return this.scores.length===holes.length;}
  press(){
    if(this.state==='cup') {
      if(!this.finished) this.start();
    } else if(this.state==='aim' && this.charge===null) this.charge=0;
  }
  release(){
    if(this.charge===null) return;
    const speed=.35+4.85*this.charge;
    this.origin=[this.x,this.z];
    this.vx=Math.sin(this.angle)*speed;
    this.vz=-Math.cos(this.angle)*speed;
    this.charge=null;
    this.strokes++;
    this.state='roll';
    this.message='';
    this.time=0;
  }
  aim(d){if(this.state==='aim') this.angle+=d;}
  update(dt,sound=()=>{}) {
    if(this.charge!==null) this.charge=Math.min(1,this.charge+dt/1.45);
    if(this.state!=='roll') return;
    this.time+=dt;
    while(this.time>=STEP && this.state==='roll') {
      this.time-=STEP;
      const event=advance(this,this.i);
      if(event==='rail') sound('rail');
      if(event==='roll'||event==='rail') continue;
      this.vx=this.vz=0;
      this.state='aim';
      if(event==='water') {
        [this.x,this.z]=this.origin;
        this.strokes++;
        this.message='Suya düştü · +1 ceza';
        sound('water');
      } else if(event==='cup') {
        [this.x,this.z]=cup(this.i);
        this.state='cup';
        this.scores.push(this.strokes);
        sound('cup');
      } else {
        const [x,z]=cup(this.i);
        this.angle=Math.atan2(x-this.x,this.z-z);
      }
    }
  }
  preview(){
    const p={x:this.x,z:this.z,vx:Math.sin(this.angle)*4,vz:-Math.cos(this.angle)*4};
    const path=[[p.x,p.z]];
    for(let k=1;k<=165;k++) {
      const event=advance(p,this.i);
      if(k%4===0 || event!=='roll') path.push([p.x,p.z]);
      if(!['roll','rail'].includes(event)) break;
    }
    return path;
  }
}
