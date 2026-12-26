import * as THREE from 'three';

// The shoe vertices were authored with straight toes but the imported bind
// transforms fold the forefoot inwards. Fit each shoe to its own ankle.
export function fitShoes(mesh) {
  const { position, normal, skinWeight, skinIndex } = mesh.geometry.attributes;
  const { bones, boneInverses } = mesh.skeleton;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (const [side, sign] of [['Left',1],['Right',-1]]) {
    const index = bones.findIndex(b => b.name === 'mixamorig'+side+'Foot');
    const foot = bones[index], ankle = foot.getWorldPosition(new THREE.Vector3());
    const inverse = new THREE.Matrix4().multiplyMatrices(foot.matrixWorld,boneInverses[index]).invert();
    for (let i=0;i<position.count;i++) {
      v.fromBufferAttribute(position,i);
      if (v.y > .112 || v.x*sign < 0) continue;
      const front = v.z + .065;
      v.x += ankle.x - sign*.051 + sign*front*.09;
      v.y += .004;
      v.applyMatrix4(inverse);
      position.setXYZ(i,v.x,v.y,v.z);
      n.fromBufferAttribute(normal,i).transformDirection(inverse);
      normal.setXYZ(i,n.x,n.y,n.z);
      skinIndex.setXYZW(i,index,0,0,0);
      skinWeight.setXYZW(i,1,0,0,0);
    }
  }
}

export const blood = { value: 0 }; // 1: çizmelerde kan lekeleri
export function dressReceptionist(body) {
  body.updateMatrixWorld(true);
  const mesh = body.getObjectByProperty('isSkinnedMesh',true);
  fitShoes(mesh);
  // Mask by skinning region so the fabric tint stays off the face and fingers.
  const { skinIndex } = mesh.geometry.attributes;
  const regions = new Float32Array(skinIndex.count);
  for (let i=0;i<regions.length;i++) {
    const name = mesh.skeleton.bones[skinIndex.getX(i)].name;
    if (/Head|Eye|Hand|Bip01/.test(name)) regions[i] = 1;
    else if (/Arm/.test(name)) regions[i] = 2;
  }
  mesh.geometry.setAttribute('region',new THREE.BufferAttribute(regions,1));
  const material = mesh.material;
  material.customProgramCacheKey = () => 'reception-uniform';
  material.onBeforeCompile = shader => {
    shader.uniforms.blood = blood;
    shader.vertexShader = 'attribute float region; varying float part; varying vec3 tailoring;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntailoring = position; part = region;');
    shader.fragmentShader = `uniform float blood; varying float part; varying vec3 tailoring;
      float bh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      float bn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z); }
` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float h = tailoring.y, width = abs(tailoring.x);
      vec3 fabric = diffuseColor.rgb;
      float lightness = dot(fabric,vec3(.35,.5,.15));
      bool skin = part > .45 && part < 1.55 && (h > 1.37 || h < .79);
      if (h < .565) {
        diffuseColor.rgb = lightness * vec3(.46,.52,.69);
        float splash = bn(tailoring*vec3(34.,24.,34.))*.65 + bn(tailoring*vec3(95.,70.,95.))*.35;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30,.006,.008), blood*smoothstep(.0,.05,splash-.5-h*.42));
      } else if (!skin && h < 1.431) {
        bool shirt = h > 1.11 && width < .075 && tailoring.z > 0. && fabric.b > fabric.r*.44;
        if (shirt) {
          diffuseColor.rgb = h > 1.335 ? lightness*vec3(.024,.38,.41) : vec3(lightness*1.42);
        } else if (h < .875 && part < 1.5) {
          diffuseColor.rgb = lightness*vec3(.075,.11,.19);
        } else {
          diffuseColor.rgb = lightness*vec3(.092,.19,.37);
          if (h > .875 && h < .880 && part < 1.5) diffuseColor.rgb = lightness*vec3(2.5,1.6,.6);
        }
      }
    `);
  };

  const chest = body.getObjectByName('mixamorigSpine2');
  const badge = new THREE.Group();
  badge.position.set(.099,1.263,.083);
  badge.rotation.set(-.5,.27,0);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(.074,.025,.003),
    new THREE.MeshStandardMaterial({color:0xe6bf76,metalness:.45,roughness:.38}));
  badge.add(plate);
  const canvas = document.createElement('canvas');
  canvas.width=384; canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#19283a'; ctx.textAlign='center'; ctx.font='bold 57px Georgia';
  ctx.fillText('MAVİ KOY',192,65);
  ctx.font='bold 31px Arial'; ctx.fillText('RESEPSİYON',192,109);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(.072,.024),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true}));
  label.position.z=.0016;
  badge.add(label);
  chest.attach(badge);
}
