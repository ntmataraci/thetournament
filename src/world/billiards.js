import { createMatchPool, price, insufficient } from '../games/wagers.js';
import { STAKE } from '../core/wallet.js';
import { CaromMatch } from '../games/matches.js';
import * as THREE from 'three';
import { M } from '../core/materials.js';
import { versus, tally, createBoard } from '../games/scoreboard.js';
import { Carom, X, Z, A, B, R } from '../core/carom.js';

export function buildBilliards(b) {
  b.zone('lobby');
  b.at(X, 0, Z, 0, () => {
    b.collide(-1.57,1.57,0,.84,-.86,.86);
    for (const x of [-1.15,1.15]) for (const z of [-.52,.52]) {
      b.cyl(M.brass,.12,.13,.05,x,0,z);
      b.cyl(M.walnut,.155,.11,.51,x,.05,z);
      b.cyl(M.brass,.15,.15,.025,x,.43,z);
    }
    b.soft(M.walnut,3.06,.25,1.64,0,.5,0,.04);
    b.soft(M.brass,3.08,.018,1.66,0,.7,0,.009);
    b.box(M.felt,2*A,.05,2*B,0,.74,0);
    for (const s of [-1,1]) {
      b.box(M.felt,2*A,.05,.05,0,.79,s*(B+.025));
      b.box(M.felt,.05,.05,2*B+.1,s*(A+.025),.79,0);
      b.soft(M.walnut,3.14,.12,.1,0,.72,s*.81,.012);
      b.soft(M.walnut,.1,.12,1.52,s*1.52,.72,0,.012);
      for (let i=-3;i<=3;i++) b.cyl(M.white,.009,.009,.002,i*A/4,.84,s*.81);
      for (let i=-1;i<=1;i++) b.cyl(M.white,.009,.009,.002,s*1.52,.84,i*B/2);
    }
  });
  b.at(X,0,-5.29,0, () => {
    b.soft(M.walnut,.85,1.68,.045,0,.32,.02,.02);
    for (const y of [.38,1.57]) {
      b.soft(M.walnut,.94,.065,.16,0,y,.08,.015);
      b.box(M.brass,.9,.012,.005,0,y+.03,.161);
    }
    for (let i=-3;i<=3;i++) {
      const x = i*.105;
      b.cyl(i%2 ? M.black : M.walnut,.014,.019,.56,x,.445,.095);
      b.cyl(M.brass,.015,.015,.03,x,1.005,.095);
      b.cyl(M.oak,.007,.014,.88,x,1.035,.095);
      b.cyl(M.white,.007,.007,.015,x,1.915,.095);
    }
    b.collide(-.47,.47,.32,2,0,.16);
  });
}

export function createBilliards(scene, camera, addIndoor, wallet, saves, audio) {
  const pool=createMatchPool(wallet,saves,'carom');
  let entry,guest;
  function enter(opponent) {
    const next=pool.enter('carom',opponent,()=>new CaromMatch(opponent??{name:'Rakip',skill:.65}));
    if(!next) return false;
    guest=opponent;
    entry=next;
    game=entry.game;
    angle=initial(); side=follow=0; active=true; hud.hidden=false;
    document.body.classList.add('billiards');
    return true;
  }
  const solo = new Carom(), hud = document.getElementById('carom'), board = createBoard(hud.querySelector('section'));
  let game=solo;
  // Çarpma sesleri yalnız oynanan oyunda; rakibin aklından denediği vuruşlar sessizdir
  const knock=(kind,force)=>{ if(active && force>.015) audio?.sample('bilardo-'+kind,{volume:Math.min(1,.12+force)*.55,rate:.95+Math.random()*.1}); };
  const heard=run=>{ const g=game; g.knock=knock; try { run(); } finally { delete g.knock; } };
  const allowed=()=>game===solo || game.canShoot;
  const table = new THREE.Group();
  table.position.set(X,.79,Z);
  scene.add(table);
  function mesh(parent, geometry, material) {
    const o = new THREE.Mesh(geometry, material);
    parent.add(o);
    addIndoor(material);
    return o;
  }
  const balls = [0xfff9ea,0xffbd00,0xe41b23].map(color => {
    const group = new THREE.Group();
    table.add(group);
    mesh(group,new THREE.SphereGeometry(R,32,20),new THREE.MeshStandardMaterial({color,roughness:.2})).position.y = R;
    const shadow = mesh(group,new THREE.CircleGeometry(.034,32),new THREE.MeshBasicMaterial({color:0x001914,transparent:true,opacity:.45}));
    shadow.rotation.x = -Math.PI/2;
    shadow.position.y = .001;
    return group;
  });
  const cue = new THREE.Group();
  table.add(cue);
  function shaft(start,length,r1,r2,mat) {
    const o = mesh(cue,new THREE.CylinderGeometry(r1,r2,length,16),mat);
    o.rotation.z = -Math.PI/2;
    o.position.x = -start-length/2;
  }
  shaft(0,.02,.007,.007,M.white);
  shaft(.02,.9,.007,.014,M.oak);
  shaft(.92,.04,.014,.014,M.brass);
  shaft(.96,.49,.014,.019,M.black);
  const guide = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(1,0,0)]),
    new THREE.LineDashedMaterial({color:0xfff4cd,dashSize:.028,gapSize:.022,transparent:true,opacity:.8}));
  guide.computeLineDistances();
  table.add(guide);
  const marker = document.querySelector('#strike b');
  let side = 0, follow = 0;
  const contact = mesh(table,new THREE.CircleGeometry(.012,24),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,toneMapped:false}));
  const outline = mesh(contact,new THREE.RingGeometry(.012,.017,24),new THREE.MeshBasicMaterial({color:0x102f29,depthTest:false}));
  outline.renderOrder = 6;
  const ghost = mesh(contact,new THREE.RingGeometry(R-.003,R+.003,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.76,depthTest:false}));
  contact.rotation.x = -Math.PI/2;
  contact.renderOrder = 5;
  const initial = () => Math.atan2(-.18,1.42);
  let active = false, angle = initial(), charge = null;
  function exit() {
    active = false;
    game=solo;
    hud.querySelector('#strike').style.display='';
    charge = null;
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    contact.visible = cue.visible = guide.visible = false;
    hud.hidden = true;
    document.body.classList.remove('billiards');
  }
  function update(dt, keys) {
    const rival=game.opponent;
    const lastTurn=game.turn;
    heard(()=>game.update(dt));
    if(rival && lastTurn!==game.turn) {
      side=follow=0;
      charge=null;
      if(!game.turn) {
        const [p,,q]=game.balls;
        angle=Math.atan2(q.z-p.z,q.x-p.x);
      }
    }
    if(rival && game.turn && game.plan) angle=game.plan.angle;
    balls.forEach((o,i) => {const p=rival?game.ball(i):game.balls[i];o.position.set(p.x,0,p.z);});
    cue.visible = guide.visible = active && !game.moving;
    contact.visible = false;
    if (!active) return;
    const ended=rival && game.winner!==null;
    hud.querySelector('#strike').style.display=allowed()?'':'none';
    if(ended) cue.visible=guide.visible=false;
    camera.position.set(X-(rival ? .32 : 0),3.35,Z);
    camera.rotation.set(-Math.PI/2,0,0);
    const zoom = 2*2.56*Math.tan(camera.fov*Math.PI/360)/Math.max(2.54,(rival?4.65:3.65)/camera.aspect);
    if (camera.zoom !== zoom) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
    if (!game.moving && !ended) {
      if(allowed()) {
      const adjust = dt * 1.6;
      side += adjust * (Number(keys.has('KeyD')) - Number(keys.has('KeyA')));
      follow += adjust * (Number(keys.has('KeyW')) - Number(keys.has('KeyS')));
      const limit = Math.max(1,Math.hypot(side,follow));
      side /= limit;
      follow /= limit;
      if (keys.has('KeyC')) side = follow = 0;
      marker.style.left = (50 + 32*side)+'%';
      marker.style.top = (50 - 32*follow)+'%';
      angle += dt*(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*(keys.has('ShiftLeft') ? .08 : 1.4);
      if (charge !== null) charge = Math.min(1,charge+dt/1.4);
      }
      const p = game.balls[0], x = Math.cos(angle), z = Math.sin(angle);
      const gap = .045 + .2*(game.turn ? Math.max(0,1-game.wait)*game.plan.power : charge ?? 0);
      const offset = R*.64*side;
      cue.position.set(p.x-gap*x-offset*z,R+R*.64*follow,p.z-gap*z+offset*x);
      cue.rotation.order = 'YXZ';
      cue.rotation.z = -.075;
      cue.rotation.y = guide.rotation.y = -angle;
      guide.position.set(p.x,.035,p.z);
      let length = Math.min((A-R-Math.sign(x)*p.x)/Math.abs(x),(B-R-Math.sign(z)*p.z)/Math.abs(z));
      let target;
      for (const q of game.balls.slice(1)) {
        const dx = q.x-p.x, dz = q.z-p.z, along = dx*x+dz*z;
        const disc = 4*R*R-(dx*z-dz*x)**2;
        if (along>0 && disc>=0 && along-Math.sqrt(disc)<length) {
          length = along-Math.sqrt(disc);
          target = q;
        }
      }
      if (target) {
        contact.visible = true;
        contact.position.set((p.x+x*length+target.x)/2,R,(p.z+z*length+target.z)/2);
        ghost.position.set(contact.position.x-target.x,target.z-contact.position.z,0);
      }
      guide.scale.x = Math.max(.001,length);
      guide.material.scale = guide.scale.x;
    }
    const status = game.moving ? 'Toplar hareket ediyor' : charge !== null ? 'Güç %'+Math.round(charge*100) :
      !game.shots ? 'Beyazla iki renkli topa da dokun' : game.hits === 3 ? 'Karambol  +1' : 'İsabet  '+Number(!!game.hits)+' / 2';
    hud.querySelector('div>strong').textContent = status;
    if(!rival) board.draw(tally([['Puan',game.score],['Vuruş',game.shots]]));
    if(rival) {
      if(ended) entry.finish(game.winner?-1:1);
      const turn=ended?(game.winner?rival.name+' kazandı':'Kazandın!')+' · '+(wallet.cash>=STAKE?'R rövanş · '+price:insufficient):
        game.turn?'Sarı oynuyor':charge!==null?status:game.moving?'Beyaz oynuyor':'Beyaz sende';
      hud.querySelector('div>strong').textContent=turn;
      board.draw(versus({rival:rival.name,points:game.points,turn:ended?null:game.turn,colors:['#ffffff','#f5d020'],title:'İlk '+game.goal+' puan',detail:entry.bet.label}),game.points);
    }
    hud.querySelector('progress').value = charge ?? 0;
  }
  update(0);
  return {
    get active() { return active; }, refund: pool.refund,
    near: p => Math.abs(p.y)<.45 && Math.hypot(Math.max(0,Math.abs(p.x-X)-1.57),Math.max(0,Math.abs(p.z-Z)-.86)) < 1.2,
    enter, hint:()=>pool.hint('carom'),
    aim(dx) { if (allowed() && !game.moving) angle += dx*.003; },
    press() { if (allowed() && !game.moving && charge === null) charge = 0; },
    release() { if (allowed() && charge !== null) heard(()=>game.shoot(angle,charge,side,follow)); charge = null; },
    cancel() { charge = null; },
    reset() { if(active && !entry.bet.active) enter(guest); },
    update, exit
  };
}
