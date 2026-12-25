import * as T from 'three';
import { F1 } from './layout.js';

export function barAt({x,y,z}) {
  if(Math.abs(y-F1)<.45 && x>=-35.5 && x<=-33.6 && z>=3.1 && z<=9.95) return 'Mavi Bar';
  const dx=Math.abs(x-9.5), dz=Math.abs(z-38.5);
  if(Math.abs(y-.08)<.45 && ((dx<2.3 && dz>=1.8 && dz<3.85) ||
     (dz<2.3 && dx>=1.8 && dx<3.85))) return 'Bahçe Barı';
}

function occupied(s,npcs) {
  return npcs.list.some(n=>{
    const p=n.root.position;
    return n.root.visible && Math.abs(p.y-s.y)<.85 && Math.hypot(p.x-s.x,p.z-s.z)<.5;
  });
}

export function findSeat(player,seats,npcs) {
  if(player.fly || player.seat || player.swim || Math.abs(player.vel.y)>.3) return;
  const {x,y,z}=player.pos;
  let best, cost=Infinity;
  for(const s of seats) {
    const dx=s.x-x,dz=s.z-z;
    if(Math.abs(s.y-y)>.42 || Math.abs(dx)>1.6 || Math.abs(dz)>1.6) continue;
    const d=Math.hypot(dx,dz);
    const facing=-(dx*Math.sin(player.yaw)+dz*Math.cos(player.yaw))/(d||1);
    const score=d-facing*.85;
    if(d>1.6 || facing<.25 || score>=cost || occupied(s,npcs)) continue;
    let clear=true;
    for(let t=.1;t<1 && clear;t+=.09) {
      for(const c of player.ph.near(x+dx*t,z+dz*t,.04)) {
        if(c.y0<y+1.55 && c.y1>y+1.18) {clear=false;break;}
      }
    }
    if(clear) {best=s;cost=score;}
  }
  return best;
}

const menu=[
  ['Limonata',4,0xffca31],['Bira',6,0xdb8014],['Kırmızı şarap',9,0x8c1036],['Mavi Koy kokteyli',12,0x08bddb]
];

function tumbler(camera) {
  const root=new T.Group();
  root.visible=false;
  camera.add(root);
  function part(geo,color,y,opacity=1) {
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.23,transparent:opacity<1,opacity,depthWrite:opacity===1}));
    mesh.position.y=y;root.add(mesh);return mesh;
  }
  const cup=part(new T.CylinderGeometry(.046,.039,.142,36,1,true),0xdfffff,.071,.22);
  cup.material.side=T.DoubleSide;
  part(new T.CylinderGeometry(.04,.039,.01,36),0xe6ffff,.005,.55);
  part(new T.TorusGeometry(.046,.0016,8,36),0xf5ffff,.142,.8).rotation.x=Math.PI/2;
  const liquid=part(new T.CylinderGeometry(.043,.037,1,36),0xffbb22,0);
  const head=part(new T.CylinderGeometry(.043,.043,.009,36),0xffecc5,0);
  const lemon=part(new T.CylinderGeometry(.03,.03,.007,24),0xffeb70,.144);
  lemon.rotation.x=1.3; lemon.position.x=.04;
  return {root,liquid,head,lemon};
}

export function createLeisure(scene,player,seats,npcs,wallet) {
  const camera=player.cam;
  if(!camera.parent) scene.add(camera);
  const glass=tumbler(camera);
  const panel=document.createElement('aside'), status=document.createElement('aside');
  panel.id='barMenu';status.id='refreshment';
  panel.hidden=status.hidden=true;
  document.body.append(panel,status);
  let open=false,drink=null,left=0,sip=0;
  const bar=()=>!player.fly && !player.swim && barAt(player.pos);
  const seat=()=>findSeat(player,seats,npcs);
  function close() {open=false;panel.hidden=true;}
  function key(code) {
    const name=bar();
    if(open && !name) close();
    if(open) {
      if(['KeyB','KeyE','KeyX'].includes(code)) {close();return true;}
      const item=menu[Number(code.match(/^(?:Digit|Numpad)([1-4])$/)?.[1])-1];
      if(item) {
        if(!wallet.spend(item[1])) {panel.querySelector('small').textContent='Nakit yetersiz';return true;}
        drink=item;left=3;
        glass.liquid.material.color.setHex(item[2]);
        glass.head.visible=item===menu[1];
        glass.lemon.visible=item===menu[0] || item===menu[3];
        close();return true;
      }
      close();
    }
    if(code==='KeyH' && drink && !sip && !player.swim && !player.fly) {
      sip=1;return true;
    }
    if(player.seat && ['KeyE','KeyX','Space','KeyF'].includes(code)) {
      player.stand();return code!=='KeyF';
    }
    if(code==='KeyX' || code==='KeyE') {
      const s=seat();
      if(s) {player.sit(s);return true;}
    }
    if(name && (code==='KeyB'||code==='KeyE') && !drink) {
      open=true;panel.hidden=false;
      panel.innerHTML='<strong>'+name+'</strong>'+menu.map(([title,price],i)=>
        '<div><b>'+(i+1)+'</b>'+title+'<span>'+price+' $</span></div>').join('')+
        '<small>1 – 4 sipariş ver · B kapat</small>';
      return true;
    }
    return false;
  }
  function hint(target) {
    if(player.swim) return 'WASD yüz · Shift hızlan · C basılı tutarak dal';
    if(open) return '';
    const parts=[];
    if(player.seat) parts.push('E kalk');
    else if(target) parts.push('E otur');
    if(bar() && !drink) parts.push('B içki menüsü');
    return parts.join(' · ');
  }
  function update(dt,visible) {
    if(!visible || !bar()) close();
    if(player.seat && occupied(player.seat,npcs)) player.stand();
    if(sip>0) {
      sip=Math.max(0,sip-dt*1.3);
      if(!sip) { left--; if(!left) drink=null; }
    }
    const holding=visible && drink && !player.fly && !player.swim;
    glass.root.visible=!!holding;status.hidden=!holding;
    document.body.classList.toggle('submerged',!!(visible && player.swim && camera.position.y<player.waterY));
    if(!holding) return;
    const lift=Math.sin(Math.PI*sip)**2;
    const h=.038*left;
    glass.liquid.scale.y=h;glass.liquid.position.y=.01+h/2;glass.head.position.y=.01+h;
    glass.root.position.set(Math.min(.26,camera.aspect*.19)*(1-lift),-.245+.095*lift,-.48+.235*lift);
    glass.root.rotation.x=.88*lift;
    const text=drink[0]+' · H yudumla · '+left+'/3';
    if(status.textContent!==text) status.textContent=text;
  }
  return {key,hint,update,seat,close};
}
