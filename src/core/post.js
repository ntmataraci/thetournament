import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';

const vs = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

// Sahne + derinlikten ortam gölgesi (SSAO)
class ScenePass extends Pass {
  constructor(scene, camera) {
    super(); this.scene = scene; this.camera = camera; this.needsSwap = true;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
    this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    const o = { type: THREE.UnsignedByteType, format: THREE.RGBAFormat };
    this.a = new THREE.WebGLRenderTarget(4, 4, o); this.b = new THREE.WebGLRenderTarget(4, 4, o);
    this.ao = new THREE.ShaderMaterial({
      vertexShader: vs, depthTest: false, depthWrite: false,
      uniforms: { tD: { value: this.rt.depthTexture }, res: { value: new THREE.Vector2() }, pi: { value: new THREE.Matrix4() }, p: { value: new THREE.Matrix4() } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tD; uniform vec2 res; uniform mat4 pi,p;
        vec3 pos(vec2 uv){ float z=textureLod(tD,uv,0.).x; vec4 q=pi*vec4(uv*2.-1.,z*2.-1.,1.); return q.xyz/q.w; }
        void main(){
          vec3 P=pos(vUv); if(-P.z>90.){ gl_FragColor=vec4(1.); return; }
          vec2 e=1./res;
          vec3 l=P-pos(vUv-vec2(e.x,0.)), r=pos(vUv+vec2(e.x,0.))-P, d=P-pos(vUv-vec2(0.,e.y)), u=pos(vUv+vec2(0.,e.y))-P;
          vec3 N=normalize(cross(abs(l.z)<abs(r.z)?l:r, abs(d.z)<abs(u.z)?d:u));
          float a=6.2831*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          float R=.75, o=0.; float sr=clamp(R*p[1][1]*.5/-P.z,0.,.22);
          for(int i=0;i<9;i++){
            float t=(float(i)+.5)/9.; float an=a+float(i)*2.39996;
            vec2 s=vec2(cos(an),sin(an))*sqrt(t)*sr*vec2(res.y/res.x,1.);
            vec3 v=pos(vUv+s)-P; float dd=dot(v,v);
            o+=max(dot(v,N)-.012+P.z*.0012,0.)/(dd+.03)*smoothstep(R*R*1.6,0.,dd);
          }
          float k=clamp(1.-o*.19,0.,1.); gl_FragColor=vec4(mix(k,1.,smoothstep(50.,90.,-P.z)));
        }`,
    });
    this.blur = new THREE.ShaderMaterial({
      vertexShader: vs, depthTest: false, depthWrite: false,
      uniforms: { t: { value: this.a.texture }, tD: { value: this.rt.depthTexture }, res: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D t,tD; uniform vec2 res,nf;
        float lz(vec2 u){ float z=texture2D(tD,u).x*2.-1.; return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)); }
        void main(){ float c=lz(vUv),s=0.,w=0.; for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){ vec2 u=vUv+vec2(x,y)/res; float k=1./(1.+abs(lz(u)-c)*60./(1.+c*.3)); s+=texture2D(t,u).r*k; w+=k; } gl_FragColor=vec4(s/w); }`,
    });
    this.mix = new THREE.ShaderMaterial({
      vertexShader: vs, depthTest: false, depthWrite: false,
      uniforms: { t: { value: this.rt.texture }, o: { value: this.b.texture }, k: { value: 1 } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D t,o; uniform float k; void main(){ vec4 c=texture2D(t,vUv); float a=mix(1.,texture2D(o,vUv).r,k); c.rgb*=mix(vec3(a),vec3(1.),.12*(1.-a)); gl_FragColor=c; }`,
    });
    this.q = new FullScreenQuad();
  }
  setSize(w, h) {
    this.rt.setSize(w, h); w = Math.ceil(w / 2); h = Math.ceil(h / 2); this.a.setSize(w, h); this.b.setSize(w, h);
    this.ao.uniforms.res.value.set(w, h); this.blur.uniforms.res.value.set(w, h);
  }
  draw(r, m, rt) { this.q.material = m; r.setRenderTarget(rt); this.q.render(r); }
  render(r, write) {
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.camera);
    this.ao.uniforms.pi.value.copy(this.camera.projectionMatrixInverse); this.ao.uniforms.p.value.copy(this.camera.projectionMatrix);
    this.blur.uniforms.nf.value.set(this.camera.near, this.camera.far);
    this.draw(r, this.ao, this.a); this.draw(r, this.blur, this.b); this.draw(r, this.mix, write);
  }
}

export function createPost(renderer, scene, camera) {
  const comp = new EffectComposer(renderer);
  const sp = new ScenePass(scene, camera); comp.addPass(sp);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .16, .5, 1.0);
  comp.addPass(bloom);
  comp.addPass(new OutputPass());
  return { render: () => comp.render(), resize(w, h, pr) { comp.setPixelRatio(pr); comp.setSize(w, h); }, bloom, sp };
}
