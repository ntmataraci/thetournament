import { STAKE } from '../core/wallet.js';
import * as T from 'three';
import { createMatchPool, price, insufficient } from './wagers.js';
import { holes, holeNames, slope, cup, teeX } from './golf.js';
import { Tennis, courtCenter, strokes } from './tennis.js';
import { GolfMatch } from './matches.js';
import { versus, createBoard } from './scoreboard.js';
import './sports.css';

const PI=Math.PI;
function group(parent,x=0,y=0,z=0) {
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
function mesh(parent,geometry,color,x=0,y=0,z=0,lit=true) {
  const mat=lit?new T.MeshStandardMaterial({color}):new T.MeshBasicMaterial({color,toneMapped:false});
  const o=new T.Mesh(geometry,mat);
  o.position.set(x,y,z);parent.add(o);return o;
}
function sphere(parent,r,color,x,y,z,lit=true) {
  return mesh(parent,new T.SphereGeometry(r,20,14),color,x,y,z,lit);
}
function ring(parent,r,width,color) {
  const o=mesh(parent,new T.RingGeometry(r-width,r,48),color,0,0,0,false);
  o.rotation.x=-PI/2;
  return o;
}
function shadow(parent,r) {
  const disk=mesh(parent,new T.CircleGeometry(r,32),0x122328,0,.006,0,false);
  disk.rotation.x=-PI/2;
  disk.material.transparent=true;disk.material.opacity=.48;disk.material.depthWrite=false;
  return disk;
}
function athlete(parent,index) {
  const root=group(parent);
  root.rotation.y=index?-PI/2:PI/2;
  const top=index?0xf25836:0x128ebc, skin=index?0x945b3f:0xd5996b, navy=0x142638;
  shadow(root,.36);
  const torso=group(root,0,.92,0);
  mesh(torso,new T.CylinderGeometry(.226,.166,.55,20),top,0,.275,0).scale.z=.72;
  sphere(torso,.175,skin,0,.735,.035);
  mesh(torso,new T.SphereGeometry(.185,20,10,0,2*PI,0,PI*.52),navy,0,.755,.025);
  mesh(torso,new T.CylinderGeometry(.184,.184,.028,20),top,0,.759,.105).scale.z=1.26;
  const legs=[], arms=[];
  for(const s of [-1,1]) {
    const leg=group(root,s*.113,.94,0);
    mesh(leg,new T.CylinderGeometry(.116,.095,.32,12),navy,0,-.14,0);
    mesh(leg,new T.CapsuleGeometry(.072,.48,5,10),skin,0,-.548,0);
    mesh(leg,new T.CylinderGeometry(.076,.063,.175,12),0xffffff,0,-.756,0);
    sphere(leg,.104,0xffffff,0,-.86,.045).scale.set(.92,.72,1.68);
    legs.push(leg);
    const arm=group(torso,s*.205,.45,0);
    mesh(arm,new T.CapsuleGeometry(.063,.46,5,10),skin,0,-.26,0);
    mesh(arm,new T.CapsuleGeometry(.083,.11,5,10),top,0,-.067,0);
    sphere(arm,.073,skin,0,-.546,0);
    arms.push(arm);
  }
  const bat=group(arms[index],0,-.55,0);
  mesh(bat,new T.CylinderGeometry(.024,.023,.32),navy,0,-.12,0);
  mesh(bat,new T.TorusGeometry(.18,.019,8,32),0xffdf64,0,-.423,0).scale.y=1.32;
  const strings=mesh(bat,new T.CircleGeometry(.18,24),0xffffff,0,-.423,0);
  strings.scale.y=1.32;strings.material.side=T.DoubleSide;strings.material.transparent=true;strings.material.opacity=.42;
  return (a,p,toss,opponent)=>{
    if(index) {
      root.visible=!opponent?.actor;
      if(!root.visible) {
        Object.assign(opponent.actor,{x:courtCenter[0]+a.x,y:.03,z:courtCenter[1]+a.z,yaw:-PI/2,
          pose:'tennis',running:!!a.run,swing:Math.sin(Math.min(1,a.swing/.32)*PI)});
        return;
      }
    }
    root.position.set(a.x,0,a.z);
    const swing=Math.sin(Math.min(1,a.swing/.32)*PI);
    const back=!index && a.stroke==='backhand' && a.swing>0;
    const lob=!index && a.stroke==='lob' && a.swing>0;
    const side=index?(p.z>a.z?-1:1):back?1:-1;
    const stride=Math.sin(a.run)*.48;
    legs[0].rotation.x=stride;legs[1].rotation.x=-stride;
    torso.position.y=.92+.05*Math.abs(stride);
    torso.rotation.y=side*swing*.64;
    arms[1-index].rotation.set(toss?-2.7:-.48-stride*.35,0,index?-.35:.35);
    arms[index].rotation.set(toss?-2.96:-.6-swing*(lob ? 1.95 : back ? .75 : 1.1),0,side*(.86+.42*swing));
    bat.rotation.set(lob ? -.65 : back ? .28 : 0,0,side*.36);
  };
}

export function createSports(scene,camera,audio,wallet,saves) {
  const pool=createMatchPool(wallet,saves,'sports');
  let golf, tennis, match, opponent, entry;
  const course=group(scene),court=group(scene,courtCenter[0],.03,courtCenter[1]);
  const resting=holes.map(([x,z],i)=>sphere(scene,.027,0xffffff,x+(i<3?1:-1)*teeX[i],.071,z+(i<3?1:-1)*2.72));
  const white=sphere(course,.035,0xffffff,0,0,0,false);
  const other=sphere(course,.042,0xffc548,0,0,0,false);
  const halo=ring(course,.105,.014,0xf8ed98);
  const flagRing=ring(course,.148,.015,0xffda75);
  const putter=group(course);
  mesh(putter,new T.BoxGeometry(.19,.056,.045),0xd5dbe1,0,.028,0);
  mesh(putter,new T.CylinderGeometry(.012,.012,.85),0x38434b,.19,.408,0).rotation.z=-.32;
  const path=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xffefa4,dashSize:.085,gapSize:.053,toneMapped:false}));
  course.add(path);
  const yellow=sphere(court,.112,0xe5ff36,0,0,0,false);
  const shade=shadow(court,.15), target=ring(court,.37,.072,0xffe482), landing=ring(court,.32,.06,0xebff62);
  const people=[athlete(court,0),athlete(court,1)];
  const hud=document.createElement('section');
  hud.id='sports';hud.hidden=true;
  hud.innerHTML='<header><section></section><span></span><progress max="1"></progress></header><footer></footer>';
  document.body.append(hud);
  const board=createBoard(hud.querySelector('section')), note=hud.querySelector('span'), meter=hud.querySelector('progress');
  let mode=null,previousPath='';
  court.visible=course.visible=false;
  function nearby(p) {
    if(p.y<-.35 || p.y>.65) return;
    if(p.x>=-46 && p.x<=-24 && p.z>=28 && p.z<=48) return 'Mini golf';
    if((p.x>=26 && p.x<=56 && p.z>=32 && p.z<=48.5) || (Math.abs(p.x-41)<2 && p.z>=30 && p.z<32)) return 'Tenis';
  }
  function enter(name,guest=null) {
    const isGolf=name==='Mini golf';
    const next=pool.enter(name,guest,()=>isGolf?new GolfMatch(guest??{name:'Rakip',skill:.65}):new Tennis());
    if(!next) return false;
    entry=next;
    match=isGolf?entry.game:null;
    golf=match?.active;
    if(golf) golf.charge=null;
    tennis=isGolf?null:entry.game;
    opponent=guest??match?.opponent;
    if(tennis) tennis.opponent=guest;
    mode=name;
    course.visible=name==='Mini golf';court.visible=!course.visible;
    document.body.classList.add('sporting');hud.hidden=false;board.clear();
    hud.querySelector('footer').textContent=course.visible?
      'Fare veya ← → nişan · Shift hassas ayar · Sol tık / Boşluk basılı tut ve bırak · E ayrıl':
      'WASD hareket · Fare / oklar hedef · Sol tık / Boşluk forehand · Sağ tık / B backhand · Shift + vuruş aşırtma · E ayrıl';
    return true;
  }
  function exit() {
    if(golf) golf.charge=null;
    mode=match=opponent=golf=tennis=entry=null;
    course.visible=court.visible=false;
    resting.forEach(o=>o.visible=true);
    hud.hidden=true;document.body.classList.remove('sporting');
    camera.zoom=1;camera.updateProjectionMatrix();
  }
  function zoom(value) {
    if(camera.zoom!==value) {camera.zoom=value;camera.updateProjectionMatrix();}
  }
  function drawGolf() {
    const {i,x,z,angle,state,charge}=golf;
    const [cx,cz]=holes[i], sign=i<3?1:-1;
    resting.forEach((o,j)=>o.visible=j!==i);
    course.position.set(cx,0,cz);course.rotation.y=sign===1?0:PI;
    camera.position.set(cx+(i===1?1.25:0),7.8,cz);
    camera.rotation.set(-PI/2,course.rotation.y,0,'YXZ');
    zoom(2*7.8*Math.tan(camera.fov*PI/360)/Math.max(10.1,(i===1?5.6:3.2)/camera.aspect));
    const y=.046+slope(i,x,z);
    white.position.set(x,y+.035,z);white.visible=state!=='cup';
    white.material.color.setHex(match?.turn?0xffc548:0xffffff);
    other.visible=false;
    if(match) {
      const b=match.games[1-match.turn];
      const putting=match.turn && golf.state==='aim';
      if(opponent.actor) Object.assign(opponent.actor,{x:cx+sign*(putting?x-.57:-1.68),y:putting?y:0,z:cz+sign*(putting?z:1.35),
        yaw:sign*PI/2,pose:putting?'golf':null,swing:putting?Math.max(0,1-match.wait):0});
      other.visible=b.state!=='cup' && Math.hypot(b.x-x,b.z-z)>.06;
      other.material.color.setHex(match.turn?0xffffff:0xffc548);
      other.position.set(b.x,.085+slope(i,b.x,b.z),b.z);
    }
    halo.position.set(x,y+.008,z);
    const [hx,hz]=cup(i);
    flagRing.position.set(hx,.051,hz);
    putter.visible=path.visible=state==='aim';
    const pull=.105+(charge??0)*.33;
    putter.position.set(x-Math.sin(angle)*pull,y,z+Math.cos(angle)*pull);
    putter.rotation.y=-angle;
    const key=[i,x,z,angle].join();
    if(path.visible && previousPath!==key) {
      previousPath=key;
      path.geometry.dispose();
      path.geometry=new T.BufferGeometry().setFromPoints(golf.preview().map(([a,b])=>new T.Vector3(a,.065+slope(i,a,b),b)));
      path.computeLineDistances();
    }
    meter.hidden=state!=='aim';meter.value=charge??0;
    const [a,b]=match.games;
    const stage=match.playoff?'Uzatma '+match.playoff:(i+1)+'/'+holes.length;
    board.draw(versus({rival:opponent.name,points:[a.total,b.total],low:true,turn:match.complete?null:match.turn,colors:['#ffffff','#f5d020'],
      title:holeNames[i]+' · '+stage,detail:'Az vuruş kazanır · '+entry.bet.label}));
    if(match.finished) {
      entry.finish(match.winner===0?1:-1);
      note.textContent=match.winner===0?'Kazandın!':opponent.name+' kazandı';
    }
    else if(match.roundComplete) note.textContent='Eşitlik · Boşluk ile uzatma · İlk farkta maç biter';
    else if(match.complete) note.textContent='Bu delik '+a.strokes+' – '+b.strokes+' · Boşluk ile devam';
    else if(match.turn) note.textContent=opponent.name+' oynuyor · Sarı top';
    else if(state==='aim' && charge===null) note.textContent=(golf.message||'Beyaz sende')+' · Delik başına en fazla 10 vuruş';
    else if(charge!==null) note.textContent='Güç %'+Math.round(charge*100);
    else note.textContent='Top hareket ediyor';
  }
  function drawTennis() {
    const {players,phase,ball,server,landing:spot,games}=tennis;
    camera.position.set(20.5,14.5,40.25);
    camera.lookAt(36.6,.55,40.25);
    zoom(Math.min(1.34,1.34*camera.aspect));
    people.forEach((animate,i)=>animate(players[i],ball,phase==='toss' && server===i,opponent));
    yellow.position.set(ball.x,ball.y,ball.z);shade.position.set(ball.x,.009,ball.z);
    target.visible=phase==='play'||(tennis.serveAim && !server);
    target.position.set(tennis.serveAim?5:tennis.depth,.014,tennis.target);
    target.material.color.setHex(tennis.validAim?0xffe482:0xff4c3b);
    landing.visible=phase==='play' && !tennis.bounces;
    if(landing.visible) landing.position.set(spot.x,.012,spot.z);
    meter.hidden=true;
    board.draw(versus({rival:opponent?.name??'Rakip',points:games,turn:phase==='over'?null:server,notes:phase==='over'?[]:server?['','Servis']:['Servis'],
      title:phase==='over'?'Set bitti':tennis.pointLabel,detail:'İlk 6 oyun · '+entry.bet.label}),games);
    const ready=server?'Rakip servisi · Boşluk ile başlat':'Servis sende · Boşluk ile başlat';
    note.textContent=phase==='over'?(tennis.winner?'Seti Rakip kazandı':'Seti kazandın!'):
      phase==='ready'?[tennis.message,ready].filter(Boolean).join('   /   '):
      phase==='point'?tennis.message:phase==='toss'?'Servis':
      (tennis.hitter?(tennis.swingTime>0?strokes[tennis.pending].name:Math.abs(ball.x-players[0].x)<4.3?'Şimdi vur!':'Topu karşıla'):strokes[tennis.stroke].name)+' · Ralli '+tennis.rally;
    if(target.visible && !tennis.validAim) note.textContent+=' · Hedef dışarıda';
    if(opponent) note.textContent=note.textContent.replace('Rakibin sırası',opponent.name+' oynuyor').replaceAll('Rakip',opponent.name);
  }
  const sound=kind=>audio.tableSound(kind);
  function update(dt,keys) {
    const key=k=>Number(keys.has(k));
    const aim=key('ArrowRight')-key('ArrowLeft');
    if(course.visible) {
      if(!match?.turn) golf.aim(dt*aim*(keys.has('ShiftLeft') || keys.has('ShiftRight') ? .15 : 1.85));
      match.update(dt,sound);golf=match.active;
      drawGolf();
    } else {
      tennis.update(dt,{aim,depth:key('ArrowUp')-key('ArrowDown'),right:key('KeyD')-key('KeyA'),forward:key('KeyW')-key('KeyS')},sound);
      drawTennis();
      if(tennis.winner!==null) entry.finish(tennis.winner?-1:1);
    }
    if(!entry.bet.active) note.textContent+=' · '+(wallet.cash>=STAKE?'R rövanş · '+price:insufficient);
  }
  return {
    get active(){return !!mode;},get mode(){return mode;},nearby,enter,exit,update,hint:pool.hint,refund:pool.refund,
    get tennisActive(){return court.visible;},
    aim(dx,dy=0){
      if(course.visible && !match?.turn) golf.aim(dx*.003);
      else if(court.visible) tennis.aim(dx*.019,-dy*.021);
    },
    press(stroke){if(match) match.press();else tennis.press(stroke);},
    release(){if(course.visible && !match?.turn && golf.charge!==null){golf.release();sound('putt');}},
    cancel(){if(match && !match.turn) golf.charge=null;},
    reset(){if(entry && !entry.bet.active) enter(mode,opponent?.actor?opponent:null);}
  };
}
