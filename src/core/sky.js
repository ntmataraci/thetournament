import * as THREE from 'three';

const c = h => new THREE.Color(h);
const dir = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
const day = { sunColor: c('#fff1da'), sunIntensity: 3.3, zenith: c('#2f7fd0'), horizon: c('#bfdcec'), ground: c('#b8a88c'), hemi: .55, env: .5, night: 0, exposure: .82, lamps: .35, indoor: .04, bulbs: 1.2, fog: .0011 };
const sunset = { sunColor: c('#ff9a52'), sunIntensity: 3.0, zenith: c('#4a6a9e'), horizon: c('#f6b687'), ground: c('#8a6a58'), hemi: .5, env: .55, night: .25, exposure: .9, lamps: .8, indoor: .16, bulbs: 2.2, fog: .0014 };
const night = { sunColor: c('#8fb0e6'), sunIntensity: .5, zenith: c('#050b1c'), horizon: c('#18294a'), ground: c('#0c0f18'), hemi: .5, env: .9, night: 1, exposure: 1.05, lamps: 1.25, indoor: .42, bulbs: 3.4, fog: .0014 };
const dawn = { ...sunset, sunColor: c('#ffb27a'), sunIntensity: 1.9, zenith: c('#6c8abb'), horizon: c('#f3c3a4') };
const morning = { ...day, sunColor: c('#ffe0b8'), sunIntensity: 2.9, horizon: c('#d6dfe2'), lamps: .45, indoor: .07 };
const dusk = { ...sunset, sunIntensity: 1.4, zenith: c('#1f2c52'), horizon: c('#a8685f'), ground: c('#3a3034'), env: .7, night: .65, exposure: .98, lamps: 1.05, indoor: .3, bulbs: 3 };
// Saat -> ışık; aradaki saatler yumuşak geçer. 20:00'de hava tamamen kararır.
const KEYS = [[0, night], [5.2, night], [6.2, dawn], [7.4, morning], [9.5, day], [16.5, day], [18.7, sunset], [19.5, dusk], [20, night], [24, night]];
const MOON = dir(-.4, .62, .6), RISE = 5.7, SET = 19.6;
export function sampleSky(h, out) {
  let i = 0; while (h >= KEYS[i + 1][0] && i < KEYS.length - 2) i++;
  const [a, A] = KEYS[i], [b, B] = KEYS[i + 1], k = Math.min(1, (h - a) / (b - a));
  for (const n in A) if (A[n].isColor) (out[n] ??= new THREE.Color()).copy(A[n]).lerp(B[n], k); else out[n] = A[n] + (B[n] - A[n]) * k;
  out.sunDir ??= new THREE.Vector3();
  if (h >= RISE && h < SET) { const t = Math.PI * (h - RISE) / (SET - RISE); out.sunDir.set(Math.cos(t), Math.sin(t) * .95 + .06, .5).normalize(); } // doğudan (+X) batıya
  else out.sunDir.copy(MOON);
  out.sunIntensity *= Math.min(1, Math.abs(h - RISE) / .35, Math.abs(h - SET) / .3); // güneş/ay değişimi ışık sıfırken olur
  return out;
}

export function createSky(scene, renderer) {
  const u = { sunDir: { value: dir(0, 1, 0) }, sunColor: { value: c('#fff') }, zenith: { value: c('#fff') }, horizon: { value: c('#fff') }, ground: { value: c('#fff') }, night: { value: 0 }, time: { value: 0 }, disc: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `
      varying vec3 vD; uniform vec3 sunDir,sunColor,zenith,horizon,ground; uniform float night,time,disc;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.1+3.7; a*=.5; } return s; }
      void main(){
        vec3 d=normalize(vD); float y=max(d.y,0.);
        vec3 col=mix(horizon,zenith,1.-exp(-y*4.2));
        float s=max(dot(d,sunDir),0.);
        col+=sunColor*(pow(s,6.)*.10+pow(s,60.)*.22)*(1.-night*.75);
        if(d.y>.015){
          vec2 p=d.xz/(d.y+.12)*1.1+time*.004;
          float cl=smoothstep(.50,.82,fb(p*vec2(.8,1.5)))*smoothstep(.015,.2,d.y)*(1.-smoothstep(.5,.95,d.y));
          vec3 cc=mix(vec3(1.),sunColor,.35)*mix(1.0,.10,night)+horizon*.15;
          col=mix(col,cc,cl*.75);
          vec2 g=floor(d.xz/(d.y+.35)*260.); float st=step(.9975,h(g))*h(g+7.);
          col+=st*smoothstep(.4,1.,night)*smoothstep(.05,.3,d.y)*(1.-cl);
        }
        col+=sunColor*smoothstep(.9994,.9997,s)*mix(12.,3.,night)*disc;
        if(d.y<0.) col=mix(horizon,ground,smoothstep(0.,-.12,d.y));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  scene.add(mesh);
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(mesh.geometry, mat));
  const pm = new THREE.PMREMGenerator(renderer);
  let rt;
  return {
    set(p) {
      for (const k of ['sunColor', 'zenith', 'horizon', 'ground']) u[k].value.copy(p[k]);
      u.sunDir.value.copy(p.sunDir); u.night.value = p.night;
    },
    // yansıma haritası (pahalı): seyrek çağrılır
    bakeEnv() {
      u.disc.value = 0; const old = rt; rt = pm.fromScene(envScene, 0, .1, 10); u.disc.value = 1;
      scene.environment = rt.texture; old?.dispose();
    },
    update(t) { u.time.value = t; },
  };
}
