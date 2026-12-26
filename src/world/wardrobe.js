import * as THREE from 'three';
import { fitShoes } from './receptionist.js';

const heights={coat:1.72,man:1.79,glasses:1.74,leather:1.74,blonde:1.70};
function headwear(body,def) {
  const head=body.getObjectByName('mixamorigHead');
  const hat=new THREE.Group(); hat.name='headwear';
  const straw=def.hat==='straw';
  const fabric=new THREE.MeshStandardMaterial({color:straw?0xcead75:0x293344,roughness:.9});
  const trim=new THREE.MeshStandardMaterial({color:def.colors[0]});
  const crown=new THREE.Mesh(new THREE.CylinderGeometry(straw ? .076:.066,.101,.09,32),fabric);
  crown.position.y=.044;
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(straw ? .164:.093,straw ? .164:.093,.007,40),fabric);
  brim.position.z=straw?0:.091;
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.098,.103,.018,32),trim);
  band.position.y=.012;
  hat.add(crown,brim,band);
  hat.scale.z=1.12;
  hat.position.copy(head.getWorldPosition(new THREE.Vector3()));
  hat.position.y=1.722;
  hat.position.z+=.01;
  head.attach(hat);
}

export function dressGuest(body,def) {
  body.updateMatrixWorld(true);
  const mesh=body.getObjectByProperty('isSkinnedMesh',true);
  if(def.model==='coat') {
    mesh.geometry=mesh.geometry.clone();
    fitShoes(mesh);
  }
  if(!mesh.geometry.hasAttribute('isHand')) {
    const idx=mesh.geometry.attributes.skinIndex;
    const flags=Float32Array.from({length:idx.count},(_,i)=>Number(mesh.skeleton.bones[idx.getX(i)].name.includes('Hand')));
    mesh.geometry.setAttribute('isHand',new THREE.BufferAttribute(flags,1));
  }
  if(def.hat) headwear(body,def);
  const scale=def.height/heights[def.model];
  const width=scale*(.95+.045*(def.room%4));
  body.scale.set(width,scale,width);
  const mat=mesh.material=mesh.material.clone();
  const colors=def.colors.map(c=>new THREE.Color(c));
  const pattern=['stripe','check','pin','dot'].indexOf(def.pattern)+1;
  const model=['man','blonde','glasses','leather','coat'].indexOf(def.model);
  mat.customProgramCacheKey=()=>'guest-fabric';
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{shirt:{value:colors[0]},bottom:{value:colors[1]},printId:{value:pattern},cutId:{value:model},longLeg:{value:def.trousers?1:0}});
    shader.vertexShader='attribute float isHand; varying float hand; varying vec3 clothPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclothPos=position; hand=isHand;');
    shader.fragmentShader='varying float hand; varying vec3 clothPos; uniform vec3 shirt,bottom; uniform int printId,cutId; uniform float longLeg;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 tex=diffuseColor.rgb;
      float y=clothPos.y, x=abs(clothPos.x), lum=dot(tex,vec3(.3,.55,.15));
      bool neutral=tex.r<tex.b*1.85+.018 && tex.r<tex.g*1.6+.015;
      bool top=false, lower=false;
      float shade=1.;
      if(cutId==0){
        top=y>.87 && y<1.51 && neutral && x<.35 && (y>.95 || tex.b>tex.r*.84);
        lower=y>.46 && y<.95 && x<.25 && !top && (y>.55 || tex.r<tex.b*2.25);
        shade=top?lum*28.:lum*3.1;
      } else if(cutId==1){
        top=y>.96 && y<1.38 && neutral && lum>.08 && x<.22 && (y>1.03 || tex.b<tex.r*1.1);
        lower=y>.74 && y<1.02 && neutral && x<.22 && !top;
        shade=top?lum*1.55:lum*5.;
      } else if(cutId==2){
        top=y>1.095 && y<1.47 && neutral && lum>.12 && (y>1.28 || x<.185);
        lower=y>.77 && y<1.12 && x<.21 && lum<.16 && neutral;
        shade=top?lum*1.4:lum*10.;
      } else if(cutId==3){
        top=y>.85 && y<1.46 && neutral && x<.5;
        lower=y>.73 && y<=.85;
        shade=lum*22.;
      } else {
        top=y>.565 && y<1.39 && hand<.5 && !(y>1.1 && x<.082 && clothPos.z>0. && tex.b>tex.r*.44);
        lower=y>.16 && y<.56;
        shade=top?lum*3.5:lum*4.;
      }
      if(longLeg>.5 && !top && y>.085 && y<.62 && x<.3 && hand<.5){ lower=true; shade=.75+.5*min(1.,lum*2.); }
      if((top || lower) && hand<.5){
        vec3 dye=top?shirt:bottom;
        if(top){
          vec2 uv=vec2(clothPos.x+clothPos.z*.38,y);
          if(printId==1 && fract(y*17.)<.23) dye=mix(dye,vec3(.93,.87,.75),.72);
          if(printId==2) dye*=.58+.26*step(.5,fract(uv.x*28.))+.24*step(.5,fract(uv.y*28.));
          if(printId==3 && fract(uv.x*31.)<.085) dye+=vec3(.095,.077,.045);
          if(printId==4 && length(fract(uv*22.)-.5)<.16) dye=mix(dye,vec3(.95,.88,.75),.75);
        }
        diffuseColor.rgb=dye*min(1.6,shade)+vec3(lum*.085);
      }
    `);
  };
}
