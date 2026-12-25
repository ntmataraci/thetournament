import * as T from 'three';
import { canvasTexture, grain, rng } from '../core/textures.js';
import { landHeight, shoreZ, inPool, noise2, fbm } from './layout.js';

const { sin, cos, PI } = Math;
const tau = 2 * PI;
const wind = { value: 0 };
const standard = (color, opts = {}) => new T.MeshStandardMaterial({
  color, roughness: 0.92, metalness: 0, ...opts
});

export function updateGarden(elapsed) {
  wind.value = elapsed;
}

function surface(points, uv, indices, normals) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  if (normals) g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  else g.computeVertexNormals();
  return g;
}

// Yaprakların iki yüzünde de taçtan dışarı bakan normal kullan.
function foliage(map, color = 0xffffff) {
  const m = standard(color, { map, side: T.DoubleSide, alphaTest: 0.5 });
  m.onBeforeCompile = shader => {
    shader.uniforms.gardenTime = wind;
    shader.vertexShader = 'uniform float gardenTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 anchor = vec3(0.);
      #ifdef USE_INSTANCING
        anchor = instanceMatrix[3].xyz;
      #endif
      float phase = gardenTime * 1.65 + dot(anchor + position, vec3(.37,.63,.52));
      transformed.xz += vec2(.032,.015) * uv.y * min(1.,max(0.,position.y)) *
        (sin(phase) + .36 * sin(phase*2.31));`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
  };
  return m;
}

function spray(flowers = false) {
  return canvasTexture(256, 256, c => {
    const r = rng(17);
    for (let i = 0; i < 670; i++) {
      const a = tau*r(), d = Math.sqrt(r()) * 115;
      const x = 128 + cos(a)*d, y = 128 + sin(a)*d;
      const pink = flowers && noise2(x/44, y/44) > .34;
      c.fillStyle = pink ? ['#a01651','#e22c79','#ff5798','#fa82ae'][i%4]
        : `hsl(${77+r()*28},${35+r()*32}%,${20+r()*31-y*.03}%)`;
      c.beginPath();
      c.ellipse(x,y,5+r()*9,3+r()*4,a+r()*2,0,tau);
      c.fill();
    }
  });
}

function blade(feather) {
  return canvasTexture(256, 512, c => {
    const r = rng(41);
    c.fillStyle = '#a9b854';
    c.fillRect(125, 4, 6, 508);
    for (const sign of [-1,1]) {
      const count = feather ? 52 : 125;
      for (let i = 0; i < count; i++) {
        const f = i/count, y = 475-f*431;
        const w = sign * Math.pow(sin(PI*f),.62) * (feather ? 94+r()*30 : 112);
        const tip = y - (feather ? 38+r()*45 : 36);
        c.fillStyle = `hsl(${feather?84:103},58%,${(sign>0?32:25)+r()*(feather?20:9)+9*f}%)`;
        c.beginPath();
        c.moveTo(128,y);
        c.quadraticCurveTo(128+w*.68,y-9,128+w,tip);
        c.quadraticCurveTo(128+w*.56,y-25,128,y-(feather?11:6));
        c.fill();
      }
    }
  });
}

// Eğik kartlar, kubbe tepesi için yatay kartlarla tamamlanır.
function crown(b, mat, r, x,y,z, w,h,d, count) {
  const p=[], uv=[], ix=[], n=[];
  for (let i=0; i<count; i++) {
    const a=i*2.4+r()*.3, t=r()*1.6-.8, rad=Math.sqrt(1-t*t);
    const flat=i%5===0, radius=.32+r()*.39;
    const cx=cos(a)*rad*radius, cz=sin(a)*rad*radius;
    const j=p.length/3;
    for (const v of [-1,1]) for (const u of [-1,1]) {
      const lateral = u*.65, depth = flat ? v*.62 : v*.16;
      const dx=cx-sin(a)*lateral+cos(a)*depth;
      const dz=cz+cos(a)*lateral+sin(a)*depth;
      const dy=t*.67+v*(flat?.12:.6);
      p.push(x+w*dx,y+h*dy,z+d*dz);
      n.push(...new T.Vector3(dx,dy+.24,dz).normalize().toArray());
      uv.push((u+1)/2,(v+1)/2);
    }
    ix.push(j,j+1,j+2,j+2,j+1,j+3);
  }
  b.geo(mat,surface(p,uv,ix,n));
}

// Orta damar boyunca katlanıp uçta sarkan yapraklar.
function fronds(b, mat, r, palm, x, y, size) {
  const p=[], uv=[], ix=[], n=[];
  for (let i=0; i<(palm?30:18); i++) {
    const a=i*2.4, f=i/(palm?30:18);
    const reach=size*(palm?1.2+1.45*sin(f*PI):.34+.85*f)*(.88+r()*.22);
    const rise=size*(palm?2.45-2.9*f:2.15-.55*f);
    const bend=size*(palm?1.05+1.35*f:.24+.48*f);
    for (let k=0; k<=8; k++) {
      const v=k/8, radius=reach*v, height=rise*v+bend*v*(1-2*v);
      for (let u=-1; u<=1; u++) {
        const width=u*size*(palm?.62:.24);
        const dx=cos(a)*radius-sin(a)*width, dz=sin(a)*radius+cos(a)*width;
        const dy=height-Math.abs(width)*.42*sin(PI*v);
        const j=p.length/3;
        p.push(x+dx,y+dy,dz);
        n.push(...new T.Vector3(dx,dy+size*.72,dz).normalize().toArray());
        uv.push((u+1)/2,v);
        if (k && u>-1) ix.push(j-4,j-3,j,j-4,j,j-1);
      }
    }
  }
  b.geo(mat,surface(p,uv,ix,n));
}

function textured(color, size, draw, amount=26) {
  return standard(color,{map:canvasTexture(256,256,(c,w,h)=>{
    c.fillStyle='#eee8dd';
    c.fillRect(0,0,w,h);
    draw(c,rng(37));
    grain(c,w,h,amount);
  },size)});
}

export function definePlants(b) {
  const leaves=spray(), green=foliage(leaves), flowers=foliage(spray(true));
  const silver=foliage(leaves,0xd0e3ff), dark=foliage(leaves,0x769a85);
  const palmLeaf=foliage(blade(true)), bananaLeaf=foliage(blade(false));
  const bark=textured(0x987154,[1,1],(c,r)=>{
    for(let y=0;y<256;y+=16) {
      c.fillStyle='rgba(65,39,19,.44)';
      c.fillRect(0,y,256,3);
      for(let x=0;x<256;x+=8) c.fillRect(x,y,4,r()*10);
    }
  },65);
  const wood=standard(0x655140), clay=standard(0xd27b4d), white=standard(0xfffdf6);
  for (const [name,s] of [['palm',1],['palmSmall',.54]]) b.define(name,q=>{
    q.at(0,0,0,0,()=>{
      for(let i=0;i<6;i++) {
        const x=.62*sin(i*.37), end=.62*sin((i+1)*.37);
        q.cyl(bark,.19,.21+(i===0?.12:0),1.13,(x+end)/2,i*1.08,0,10,
          {open:true,rz:-Math.atan((end-x)/1.08)});
        const radius=i===0?.27:.21;
        q.collide(Math.min(x,end)-radius,Math.max(x,end)+radius,i*1.08,i*1.08+1.1,-radius,radius);
      }
      q.cyl(bark,.38,.19,.55,.51,6,0,10);
      fronds(q,palmLeaf,rng(7),true,.5,6.47,1);
    },s);
  });
  b.define('banana',q=>fronds(q,bananaLeaf,rng(16),false,0,0,1.06));
  b.define('bush',q=>crown(q,green,rng(33),0,.44,0,.66,.46,.59,54));
  b.define('gardenFlowers',q=>crown(q,flowers,rng(19),0,.32,0,.54,.36,.49,38));
  b.define('hedge',q=>{
    const r=rng(11);
    for(let i=-2;i<=2;i++) crown(q,green,r,i*.39,.52,0,.37,.56,.34,18);
  });
  b.define('cypress',q=>{
    const r=rng(26);
    q.cyl(wood,.065,.17,6,0,0,0,8,{solid:true});
    for(let i=0;i<12;i++) {
      const w=.94*(1-(i/12)**2);
      crown(q,dark,r,0,1.36+i*.66,0,w,i===11?.53:1,w,39);
    }
  });
  for(const [name,pine] of [['pine',true],['olive',false]]) b.define(name,q=>{
    const r=rng(46), h=pine?4.1:1.34;
    q.cyl(wood,.14,pine?.32:.23,h,0,0,0,10,{solid:true});
    for(let i=0;i<10;i++) {
      const a=i*2.4, rad=(pine?2.25:1.25)*Math.sqrt(i/10);
      const x=cos(a)*rad,z=sin(a)*rad,y=h+(pine?2.35:1.94)-i*.089+r()*.38;
      q.rod(wood,[0,h*.77,0],[x*.5,h+.48,z*.5],.095,6);
      q.rod(wood,[x*.5,h+.48,z*.5],[x,y,z],.06,6);
      const w=pine?1.56:.91;
      crown(q,pine?dark:silver,r,x,y,z,w,pine?.94:.86,w,56);
    }
  });

  for(const name of ['potIndoor','potOlive','potBougainvillea']) b.define(name,q=>{
    const indoor=name==='potIndoor', pink=name==='potBougainvillea', r=rng(31);
    const s=indoor?.55:pink?1:.83;
    q.at(0,0,0,0,()=>{
      const profile=[[.23,0],[.25,.04],[.23,.07]];
      for(let i=1;i<=8;i++){
        const w=.23+.245*sin(i*.31);
        profile.push([w,i*.12],[w+.012,i*.12+.014],[w,i*.12+.029]);
      }
      profile.push([.39,1],[.41,1.04],[.35,1.04],[.34,.94]);
      q.lathe(indoor?white:clay,profile,0,0,0,18);
      q.cyl(wood,.35,.34,.04,0,.94,0);
      q.collide(-.39,.39,0,1.04,-.39,.39);
    },s);
    if(indoor) fronds(q,bananaLeaf,r,false,0,.53,.54);
    else if(pink) {
      q.rod(wood,[0,.97,0],[.06,2.58,0],.032);
      for(let i=0;i<6;i++) crown(q,flowers,r,.085*sin(i*2),1.16+i*.26,0,.21+i*.052,.39,.32,27);
    } else crown(q,green,r,0,1.19,0,.49,.46,.48,57);
  });
  defineFurniture(b,white);
  definePaths(b);
}

function defineFurniture(b,white) {
  const fabric=standard(0xf6f0df), pole=standard(0x492e26);
  const wicker=textured(0x493834,[.24,.24],c=>{
    c.fillStyle='#998b80';
    for(let i=0;i<256;i+=8) {
      c.fillRect(i,0,2,256);
      c.fillRect(0,i,256,2);
    }
  });
  b.define('sideTable',q=>{
    q.box(wicker,.45,.36,.45,0,.09,0,{solid:true});
    for(const x of [-.19,.19]) for(const z of [-.19,.19]) q.box(pole,.05,.09,.05,x,0,z);
  });
  b.define('lounger',q=>{
    q.seat(.4,0,-.2);
    for(const x of [-.34,.34]) {
      q.box(white,.065,.075,2,x,.305,0);
      for(const z of [-.68,.68]) {
        q.box(white,.062,.39,.061,x,-.025,z,{rx:.6});
        q.box(white,.062,.39,.061,x,-.025,z-.22,{rx:-.6});
        q.box(white,.072,.045,.28,x,0,z-.11);
      }
      q.box(white,.054,.06,.78,x,.54,-.605,{rx:.56});
      q.box(white,.048,.42,.044,x,.34,-.83,{rx:-.3});
    }
    for(const z of [-.89,-.27,.3,.92]) q.box(white,.7,.058,.088,0,.31,z);
    q.box(fabric,.67,.087,1.26,0,.38,.355);
    q.box(fabric,.67,.087,.78,0,.58,-.63,{rx:.56});
    q.box(white,.56,.049,.17,0,.795,-.842,{rx:.56});
    q.collide(-.37,.37,0,.47,-.3,1);
    q.collide(-.37,.37,0,.83,-1,-.3);
  });
  const straw=standard(0xffffff,{
    side:T.DoubleSide,alphaTest:.5,
    map:canvasTexture(512,256,c=>{
      const r=rng(74);
      c.fillStyle='#9c6235';
      c.fillRect(0,0,512,185);
      for(let i=0;i<1450;i++) {
        const x=r()*512, end=180+76*r();
        c.strokeStyle=`hsl(${25+r()*17},${39+r()*29}%,${32+44*r()}%)`;
        c.lineWidth=1+3*r();
        c.beginPath();
        c.moveTo(x,0);
        c.lineTo(x+14*r()-7,155);
        c.lineTo(x+29*r()-14,end);
        c.stroke();
      }
      grain(c,512,256,28);
    })
  });
  b.define('strawUmbrella',q=>{
    q.cyl(pole,.037,.047,2.67,0,0,0,10,{solid:true});
    q.cyl(white,.061,.062,.38,0,0,0,10);
    q.cyl(white,.043,.043,.085,0,1.1,0,10);
    q.cyl(pole,.066,.08,.12,0,2.64,0,10);
    for(let i=0;i<8;i++) q.rod(pole,[0,2.55,0],[1.42*cos(i*PI/4),2.14,1.42*sin(i*PI/4)],.019,5);
    const p=[],uv=[],ix=[],r=rng(3);
    // Üst üste binen saz saçakları.
    for(const [inner,top,outer,edge,drop] of [[.01,2.71,1.45,2.19,.3],[.55,2.59,1.5,2.25,.24],[.02,2.735,1.12,2.43,.18]]) {
      for(let i=0;i<=32;i++) {
        const a=i*tau/32;
        for(const [rad,y,v] of [[inner,top,1],[outer,edge,.37],[outer+.027,edge-drop-r()*.039,0]]) {
          const j=p.length/3;
          p.push(rad*sin(a),y,rad*cos(a));
          uv.push(i/4,v);
          if(i && v<1) ix.push(j-4,j-3,j,j-4,j,j-1);
        }
      }
    }
    q.geo(straw,surface(p,uv,ix));
  });
}

function definePaths(b) {
  const iron=standard(0x393735), glow=standard(0xffecd2,{emissive:0xffbd72,emissiveIntensity:1.6});
  b.define('gardenLight',q=>{
    q.cyl(iron,.068,.081,.52,0,0,0,10);
    q.cyl(glow,.069,.069,.135,0,.52,0,10);
    q.cyl(iron,.078,.084,.034,0,.655,0,10);
    q.lamp(0,.62,0,0xffd29a,4,6);
  });
  const plank=textured(0xc49063,[2.4,.25],(c,r)=>{
    for(let i=0;i<190;i++) {
      c.fillStyle='rgba(84,48,25,.12)';
      c.fillRect(r()*256,r()*256,90,r()*4);
    }
  });
  b.define('gardenBoard',q=>q.box(plank,2.4,.078,.244,0,0,0,{solid:true}));
  const stone=standard(0xab957b,{flatShading:true});
  b.define('gardenRock',q=>q.geo(stone,new T.DodecahedronGeometry(1),0,.18,0,.16,0,.22,[1,.58,.79]));
}

function driveway(b) {
  const paving=textured(0xd0bfaa,[2,2],c=>{
    c.fillStyle='#9f9386';
    for(let i=0;i<8;i++) {
      c.fillRect(0,i*32,256,2);
      for(let j=-1;j<4;j++) c.fillRect(j*64+i%2*32,i*32,2,32);
    }
  });
  // Yol ağızları çemberin kirişlerinde biter.
  const p=[],uv=[],ix=[],a=Math.asin(.4), dz=Math.sqrt(84);
  for(let i=0;i<=80;i++){
    const step=i%40;
    const angle=Math.floor(i/40)*PI+(step<=5 ? a*step/5 :
      step>=35 ? PI-a*(40-step)/5 : a+(PI-2*a)*(step-5)/30);
    const x=10*sin(angle), z=10*cos(angle);
    p.push(4*sin(angle),0,4*cos(angle),x,0,Math.max(-dz,Math.min(dz,z)));
    uv.push(4*sin(angle),4*cos(angle),x,Math.max(-dz,Math.min(dz,z)));
    const j=i*2;
    if(i) ix.push(j-2,j-1,j,j,j-1,j+1);
  }
  b.geo(paving,surface(p,uv,ix),0,0,-32);
  b.slab(paving,-4,4,-.04,0,-60,-32-dz,false);
  b.slab(paving,-4,4,-.04,0,-32+dz,-15,false);
  b.lathe(paving,[[4,-.04],[4,.12],[3.84,.12],[3.84,-.04]],0,0,-32,64);
}

const smooth = (a,b,x) => T.MathUtils.smoothstep(x,a,b);
function terrain(scene) {
  const detail=textured(0xffffff,[3.7,3.7],(c,r)=>{
    for(let i=0;i<18500;i++) {
      c.fillStyle=i%2?'rgba(58,57,31,.17)':'rgba(255,255,244,.55)';
      c.fillRect(r()*256,r()*256,1,r()*3);
    }
  },58);
  detail.vertexColors=true;
  const lawn=new T.Color(0x7ebb36),grass=new T.Color(0x51a032);
  const sand=new T.Color(0xffda97),wet=new T.Color(0xba8858);
  const rock=new T.Color(0xb6a38c), scrub=new T.Color(0x73763b),shade=new T.Color(0x435834);
  const col=new T.Color(), dry=new T.Color();
  function grid(near) {
    const p=[],uv=[],ix=[],colors=[];
    function point(x,z) {
      const edge=Math.max(-110-x,x-130,-75-z,z-130);
      let y=landHeight(x,z);
      if(!near && edge<0) y-=20;
      if(near && inPool(x,z,2)) y=-2.2;
      p.push(x,y,z);
      uv.push(x+.23*sin(z*.69),z+.19*sin(x*.81));
      const coast=shoreZ(x)-z, n=noise2(x*.27,z*.27);
      const field=fbm(x*.055,z*.055,3);
      const border=Math.max(-60-x,x-80,-60-z);
      col.copy(lawn).lerp(grass,.22+.46*field+.08*n);
      dry.copy(scrub).lerp(shade,smooth(.34,.78,field))
        .lerp(rock,smooth(.47,.8,field*.58+n*.28+Math.max(0,y)*.004));
      col.lerp(dry,smooth(-1,12,border+field*4));
      col.lerp(sand,1-smooth(20,24,coast+(field-.45)*5+(n-.5)*1.55));
      col.lerp(wet,1-smooth(.25,3.4,coast+n*.5));
      col.multiplyScalar(.94+n*.12);
      colors.push(col.r,col.g,col.b);
      return p.length/3-1;
    }
    // Uzak ağın sınır hücrelerini birer metrelik kenarlara böl.
    function axis(lo,hi) {
      const values=[];
      for(let i=lo;i<=hi;i+=near?1:5) values.push(i);
      if(!near) {
        while(values[0]>-1000) values.unshift(values[0]-(values[0]>-260?5:12));
        while(values.at(-1)<1000) values.push(values.at(-1)+(values.at(-1)<260?5:12));
      }
      return values;
    }
    const xs=axis(-110,130), zs=axis(-75,130), stride=xs.length;
    for(const z of zs) for(const x of xs) point(x,z);
    for(let j=1;j<zs.length;j++) for(let i=1;i<stride;i++) {
      const k=j*stride+i, x=xs[i-1], z=zs[j-1], X=xs[i], Z=zs[j];
      const west=X===-110 && z>=-75 && Z<=130, east=x===130 && z>=-75 && Z<=130;
      const north=Z===-75 && x>=-110 && X<=130, south=z===130 && x>=-110 && X<=130;
      if(!near && (west||east||north||south)) {
        const ring=[k-stride-1];
        if(east) for(let t=1;t<5;t++) ring.push(point(x,z+t));
        ring.push(k-1);
        if(north) for(let t=1;t<5;t++) ring.push(point(x+t,Z));
        ring.push(k);
        if(west) for(let t=1;t<5;t++) ring.push(point(X,Z-t));
        ring.push(k-stride);
        if(south) for(let t=1;t<5;t++) ring.push(point(X-t,z));
        const center=point((x+X)/2,(z+Z)/2);
        ring.forEach((v,l)=>ix.push(center,v,ring[(l+1)%ring.length]));
      } else if(near || !(x>=-110 && X<=130 && z>=-75 && Z<=130 &&
        (x===-110 || X===130 || z===-75 || Z===130))) {
        ix.push(k-stride-1,k-1,k,k-stride-1,k,k-stride);
      }
    }
    const g=surface(p,uv,ix);
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.Mesh(g,detail);
    mesh.name=near?'garden-terrain':'garden-hills';
    mesh.receiveShadow=true;
    scene.add(mesh);
  }
  grid(true);
  grid(false);
}

export function createGarden(b,scene) {
  terrain(scene);
  const r=rng(195), place=(name,x,z,angle=0,s=1)=>b.place(name,x,landHeight(x,z),z,angle,s);
  const plant=(name,x,z,s=1)=>place(name,x,z,r()*tau,s);
  b.zone('garden-arrival');
  driveway(b);
  plant('palm',0,-32);
  for(let i=0;i<20;i++){
    const a=tau*i/20;
    plant('gardenFlowers',3.23*cos(a),-32+3.23*sin(a));
    if(i%2===0) plant('bush',2.09*cos(a),-32+2.09*sin(a),1.3);
    if(i%5===0) plant('banana',cos(a),-32+sin(a));
  }
  for(const side of [-1,1]) {
    for(const z of [-56,-50,-44,-20]) plant('cypress',side*7,z,.83+r()*.21);
    for(const z of [-47,-36,-27,-16]) plant('palm',side*(z<-25 && z>-42?12:9),z);
    for(const z of [-57,-55,-53,-51,-49,-47,-45,-19,-17]) place('hedge',side*5.4,z,PI/2);
    for(const z of [-52,-41,-22,-16]) place('gardenLight',side*4.48,z);
    for(let i=0;i<12;i++) plant('olive',side*(16+i%4*7+r()*2),-51+Math.floor(i/4)*13+r()*5,.82+r()*.32);
  }
  for(let x=-39;x<=56;x+=1.36) {
    if(Math.abs(x)<6) continue;
    plant('bush',x,-11.84,.91+r()*.32);
    plant('gardenFlowers',x,-12.65,.78);
    if(Math.floor((x+39)/1.36)%5===0) plant('banana',x,-12.1);
  }

  b.zone('garden-pool');
  for(const [x,z] of [[-43,15],[-37,20],[-25,19],[-15,21],[-15,29],[37,23],[49,23],[59,24],[64,14],[64,5]]) {
    plant('palm',x,z,.89+r()*.23);
    plant('banana',x+1,z+.7);
    plant('bush',x-.9,z+.39);
  }
  for(const x of [-32,-21,42,54]) plant('palmSmall',x,25);
  for(const x of [-42,59]) for(let z=-8;z<=6;z+=1.55) plant(z%3<1?'banana':'bush',x,z);

  b.zone('garden-walk');
  for(let i=0;i<124;i++) {
    const z=31+(i+.5)*.25;
    b.place('gardenBoard',0,landHeight(0,z)-.025,z);
  }
  for(const z of [33,42,51,60]) for(const x of [-1.72,1.72]) place('gardenLight',x,z);

  for(const side of [-1,1]) {
    b.zone(side<0?'garden-west':'garden-east');
    const border=side<0?-60:80;
    for(let z=-59;z<=51;z+=2) place('hedge',border,z,PI/2);
    for(let z=-56;z<=48;z+=6) {
      plant('cypress',border-side*3,z,.76+r()*.39);
      plant('pine',border-side*(8+3*r()),z+2,.83+r()*.34);
    }
    for(let i=0;i<42;i++) {
      const x=border+side*(r()*19-2);
      plant('gardenRock',x,shoreZ(x)-r()*13,.29+r()*1.32);
    }
    for(let i=0;i<(side<0?9:12);i++) {
      const x=side*(4.6+5*i);
      for(const row of [54,60]) { // yalnızca kumsal; çim alan boş
        const beach=row>50;
        if(beach && x>51) continue;
        const z=row+(beach?Math.min(4,(shoreZ(x)-72)*.75):0);
        const a=beach?-.0037*(x-5):0;
        const seat=(name,u,v)=>place(name,x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a),a);
        seat('strawUmbrella',0,0);
        seat('lounger',-.95,.52);
        seat('lounger',.95,.52);
        seat('sideTable',0,.55);
      }
    }
  }
  b.zone('garden-scrub');
  for(let i=0;i<850;i++){
    const a=r()*tau, distance=96+r()*154;
    const x=cos(a)*distance,z=sin(a)*distance;
    if(z>shoreZ(x)-24 || (x>-84 && x<95 && z>-69)) continue;
    plant(i%4?'bush':'gardenRock',x,z,1.1+r()*2.7);
  }
  b.zone('main');
}
