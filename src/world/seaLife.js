import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../core/textures.js';
import { landHeight, shoreZ, SEA_Y } from './layout.js';

function blade() {
  const g = new T.PlaneGeometry(1, 1, 1, 7);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) + .5;
    p.setXYZ(i, p.getX(i) * .085 * (1 - h ** 3) + .04 * Math.sin(8*h), h, .34*h*h);
  }
  g.computeVertexNormals();
  return g;
}

function fishShape() {
  function oval(x,y,z,w,h,d,color) {
    const g = new T.SphereGeometry(1, 10, 6).scale(w,h,d).translate(x,y,z);
    const tint = new T.Color(color), p = g.attributes.position;
    const colors = new T.BufferAttribute(new Float32Array(p.count*3), 3);
    for (let i=0; i<p.count; i++) {
      const light = 1 - .46 * (p.getY(i)-y)/h;
      colors.setXYZ(i,tint.r*light,tint.g*light,tint.b*light);
    }
    g.setAttribute('color', colors);
    return g;
  }
  const tail = oval(-.19,0,0,.075,.083,.012,0xffce76);
  const p = tail.attributes.position;
  for (let i=0; i<p.count; i++) {
    const t = (-p.getX(i)-.115)/.15;
    p.setY(i,p.getY(i)*(.16+1.55*t));
  }
  tail.computeVertexNormals();
  return mergeGeometries([
    oval(0,0,0,.164,.068,.046,0xffffff), tail,
    oval(-.032,.06,0,.055,.025,.007,0xc5e3ee),
    ...[-1,1].map(side => oval(.105,.014,side*.034,.012,.012,.006,0x101821)),
  ]);
}

export function createSeaLife(scene) {
  const random = rng(518), time = { value: 0 };
  const group = new T.Group();
  group.name = 'Mavi Koy';
  scene.add(group);
  const dummy = new T.Object3D();
  function batch(geometry, count, options = {}) {
    const mesh = new T.InstancedMesh(geometry, new T.MeshLambertMaterial(options), count);
    group.add(mesh);
    return mesh;
  }
  const patches = 220;
  const rocks = batch(new T.DodecahedronGeometry(1), patches*4, { flatShading:true });
  const grass = batch(blade(), patches*18, { side:T.DoubleSide });
  grass.material.onBeforeCompile = shader => {
    shader.uniforms.currentTime = time;
    shader.vertexShader = 'uniform float currentTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      transformed.x += .14 * position.y * position.y * sin(currentTime*1.6 + instanceMatrix[3].x + instanceMatrix[3].z);`);
  };
  for (let i=0; i<patches; i++) {
    const x = i<4 ? i*3-5 : random()*200-90;
    const z = shoreZ(x) + (i<4 ? 6+i*2 : 4+random()**1.6*41);
    for (let j=0; j<22; j++) {
      const stone = j<4, mesh = stone ? rocks : grass;
      const index = stone ? i*4+j : i*18+j-4;
      const a = random()*Math.PI*2, radius = random()*(stone ? .85 : 1.45);
      const u = x+radius*Math.cos(a), v = z+radius*Math.sin(a);
      dummy.position.set(u,landHeight(u,v)-.035,v);
      dummy.rotation.set(0, random()*6.28, 0);
      if (stone) {
        const size = .13 + random()**2*.46;
        dummy.scale.set(size,size*(.35+random()*.42),size*(.58+random()*.6));
      } else dummy.scale.set(.55+random()*.7,.24+random()*.54,.45+random()*.7);
      dummy.updateMatrix();
      mesh.setMatrixAt(index,dummy.matrix);
      mesh.setColorAt(index, new T.Color().setHSL(stone ? .09 : .19+random()*.18,
        stone ? .12 : .54, .12+random()*.23));
    }
  }

  const schools = [{ x:0, z:shoreZ(0)+11, phase:1.15, color:.2 }];
  for (let x=-85; x<=105; x+=10) {
    for (const depth of [9,20,35]) {
      const z = shoreZ(x)+depth;
      if (z>127) continue;
      schools.push({ x,z, phase:random()*6.28, color:random() });
    }
  }
  const fish = batch(fishShape(), schools.length*5, {vertexColors:true});
  fish.instanceMatrix.setUsage(T.DynamicDrawUsage);
  fish.frustumCulled = false;
  const sizes = schools.flatMap(({color}) => Array.from({length:5}, () => {
    const tint = color<.32 ? 0xffae45 : color<.7 ? 0x60cee0 : 0xc0d6de;
    return { tint, scale:.65+random()*.6 };
  }));
  sizes.forEach(({tint},i) => fish.setColorAt(i,new T.Color(tint)));
  return function updateSeaLife(t, camera) {
    group.visible = camera.position.z > 42;
    if (!group.visible) return;
    time.value = t;
    schools.forEach(({x,z,phase},i) => {
      for (let j=0; j<5; j++) {
        const k=i*5+j, angle=t*.31+phase+j*.19, r=2.6+(j%3)*.54;
        const u=x+Math.cos(angle)*r, v=z+Math.sin(angle)*r*.55;
        const y=SEA_Y-.82-(j%4)*.28+.13*Math.sin(t+k);
        dummy.position.set(u,Math.max(y,landHeight(u,v)+.32),v);
        dummy.rotation.y=Math.atan2(-.55*Math.cos(angle),-Math.sin(angle))+.13*Math.sin(9*t+k);
        dummy.scale.setScalar(sizes[k].scale);
        dummy.updateMatrix();
        fish.setMatrixAt(k,dummy.matrix);
      }
    });
    fish.instanceMatrix.needsUpdate=true;
  };
}
