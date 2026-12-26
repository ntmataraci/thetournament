import { names, rival } from './matches.js';
import { X,Z } from '../core/carom.js';
import { courtCenter } from './tennis.js';
import { hhmm } from '../core/clock.js';
import { spotsFor } from '../world/schedule.js';

// Measure from the edge of the playing area, including both entrances.
const venues=[
  {type:'carom',x:X,z:Z,w:1.57,h:.86},
  {type:'golf',x:-36,z:38,w:10,h:10},
  {type:'tennis',x:courtCenter[0],z:courtCenter[1],w:15,h:8.25}
];
function distance(p,v) {
  if(Math.abs(p.y)>.7) return Infinity;
  return Math.hypot(Math.max(0,Math.abs(p.x-v.x)-(v.w??0)),Math.max(0,Math.abs(p.z-v.z)-(v.h??0)));
}
export function createInvites(npcs,player,tables,billiards,sports,salon,clock,canPay=()=>true,{temper=()=>undefined,taken=()=>false}={}) {
  let playing=null;
  function near() {
    if(player.fly) return;
    const p=player.pos;
    if(billiards.near(p)) return venues[0];
    const sport=sports.nearby(p);
    if(sport) return venues.find(v=>names[v.type]===sport);
    return salon.nearby(p);
  }
  function inArea(p,v) {
    if(tables.includes(v)) return p.x<-12 && p.z<12 && distance(p,v)<17;
    if(v.type==='carom' && (p.x<-12 || p.z>9 || p.z< -10)) return false;
    return distance(p,v)<10;
  }
  function availability(v) {
    let next;
    for(const n of npcs.list) {
      if(!n.room) continue;
      for(const slot of n.plan) {
        if(!['home','golf','tennis'].includes(slot.act)) continue;
        const spot=spotsFor(n.def,slot.act)[0];
        if(!inArea(spot,v)) continue;
        const wait=(slot.arrive-clock.minutes%1440+1440)%1440;
        if(!next || wait<next.wait) next={wait,name:n.name,time:hhmm(slot.arrive%1440/60)};
      }
    }
    return next?'Programda sıradaki misafir '+next.name+' · Yaklaşık '+next.time+' · T ile zamanı hızlandırabilirsin.':'Misafirlerin konumuna N ile bakabilirsin.';
  }
  function candidates(v) {
    if(!v) return [];
    return npcs.list.filter(n=>{
      if(!n.room || !n.root.visible || n.asleep || n.swim || n.act==='room' || n.act==='gather' || n.act==='sleep' || taken(n.id) || !canPay(n.id)) return false;
      return inArea(n.root.position,v);
    }).sort((a,b)=>distance(a.root.position,v)-distance(b.root.position,v));
  }
  function choices(guest) {
    if(player.fly) return [];
    const sorted=[...venues,...tables].filter(v=>distance(player.pos,v)<(tables.includes(v)?6:4))
      .sort((a,b)=>distance(player.pos,a)-distance(player.pos,b));
    const seen=new Set();
    return sorted.filter(v=>{
      if(seen.has(v.type) || !candidates(v).includes(guest)) return false;
      seen.add(v.type);return true;
    });
  }
  function start(guest,v) {
    const opponent=rival(guest,v.type,temper(guest.id));
    if(v.type==='carom' && !billiards.enter(opponent)) return false;
    if((v.type==='tennis'||v.type==='golf') && !sports.enter(names[v.type],opponent)) return false;
    clock.normal();
    playing=guest;
    if(!tables.includes(v)) {
      guest.savedPosition=guest.root.position.clone();
      guest.savedYaw=guest.root.rotation.y;
      guest.match=opponent.actor={x:X-2.1,y:0,z:Z,yaw:Math.PI/2,pose:null,swing:0};
    }
    guest.talking=true;
    player.keys.clear();player.vel.set(0,0,0);
    if(tables.includes(v)) salon.enter(v,opponent);
    return true;
  }
  function finish(){
    if(playing) {
      playing.talking=false;
      if(playing.match) {
        playing.root.position.copy(playing.savedPosition);
        playing.root.rotation.y=playing.savedYaw;
        playing.match=null;
        playing.swing=0;
        playing.shown=null;
      }
    }
    playing=null;
  }
  // Masaya E ile oturunca boş koltuklara gelenler: önce yakındakiler, sonra oteldeki öbür misafirler
  function company(v,n) {
    const near=candidates(v), rest=npcs.list.filter(g=>g.room && !near.includes(g) && !taken(g.id) && canPay(g.id)).sort(()=>Math.random()-.5);
    return [...near,...rest].slice(0,n).map(g=>rival(g,v.type,temper(g.id)));
  }
  return {company,get guest(){return playing;},near,candidates,choices,start,finish,availability};
}
