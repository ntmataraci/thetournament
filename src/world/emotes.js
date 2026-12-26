import * as THREE from 'three';
import { POSES, turn } from './poses.js';

// Kazanınca / kaybedince yapılan hareketler. Üst gövde oynar, o yüzden otururken de çalışır. e: başlangıçtan beri saniye.
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const { sin, max, min, abs, PI } = Math;
const both = (n, f) => { f('l', 1); f('r', -1); };
export const EMOTES = {
  laugh: { text: 'kahkaha atıyor', dur: 5, pose(n, w, e) {
    const s = sin(e * 21) * (.6 + .4 * sin(e * 2.3)), back = .5 + .5 * sin(e * 1.6);
    turn(n, 'spine', X, (-.16 * back + .3 * (1 - back) + .035 * s) * w); turn(n, 'head', X, (-.34 * back + .05 * s) * w);
    both(n, (q, d) => { turn(n, q + 'a', X, -.42 * w); turn(n, q + 'a', Z, d * .12 * w); turn(n, q + 'f', Y, -d * 1.05 * w); turn(n, q + 'f', X, -1.05 * w); });
    n.body.position.y += .012 * s * w;
  } },
  cry: { text: 'ağlıyor', dur: 7, pose(n, w, e) {
    const s = max(0, sin(e * 9)) * (.5 + .5 * sin(e * 1.3));
    turn(n, 'spine', X, (.24 + .07 * s) * w); turn(n, 'head', X, (.38 + .06 * s) * w);
    both(n, (q, d) => { turn(n, q + 'a', X, -.95 * w); turn(n, q + 'f', X, -1.6 * w); turn(n, q + 'f', Z, d * .62 * w); });
  } },
  rage: { text: 'öfkeden köpürüyor', dur: 4.5, pose(n, w, e) {
    const s = abs(sin(e * 7));
    turn(n, 'spine', X, .16 * w); turn(n, 'head', Y, .3 * sin(e * 10) * w);
    both(n, (q, d) => { turn(n, q + 'a', X, (-.75 - .75 * (d > 0 ? s : 1 - s)) * w); turn(n, q + 'f', X, -1.35 * w); });
  } },
  cheer: { text: 'havalara uçuyor', dur: 4.5, pose(n, w, e) {
    const s = abs(sin(e * 6));
    both(n, (q, d) => { turn(n, q + 'a', X, (-2.55 - .2 * s) * w); turn(n, q + 'a', Z, d * .32 * w); turn(n, q + 'f', X, -.3 * (1 - s) * w); });
    turn(n, 'head', X, -.2 * w); if (n.shown !== 'sit') n.body.position.y += .13 * s * w;
  } },
  sulk: { text: 'surat asıyor', dur: 6, pose(n, w, e) {
    turn(n, 'spine', X, .2 * w); turn(n, 'head', X, .42 * w); turn(n, 'head', Y, .14 * sin(e * 1.1) * w);
    both(n, (q, d) => { turn(n, q + 'a', X, -.55 * w); turn(n, q + 'f', X, -.95 * w); turn(n, q + 'f', Y, -d * 1.15 * w); });
  } },
  bow: { text: 'reverans yapıyor', dur: 5, pose(n, w, e) {
    const b = max(0, sin(e * PI / 2.5)) ** .7;
    turn(n, 'spine', X, .78 * b * w); turn(n, 'head', X, .16 * b * w);
    turn(n, 'ra', X, -.55 * w); turn(n, 'rf', X, -1.05 * w); turn(n, 'rf', Y, 1.1 * w); turn(n, 'la', Z, .85 * b * w);
  } },
  shrug: { text: 'omuz silkiyor', dur: 3.5, pose(n, w, e) {
    const s = max(0, sin(e * 2.4));
    turn(n, 'head', Z, .17 * s * w); both(n, (q, d) => { turn(n, q + 'a', Z, d * (.22 + .16 * s) * w); turn(n, q + 'f', X, -1.3 * w); turn(n, q + 'f', Y, d * .75 * w); });
  } },
  clap: { text: 'alkışlıyor', dur: 4.5, pose(n, w, e) {
    const s = .5 + .5 * sin(e * 24);
    turn(n, 'head', X, .06 * w); both(n, (q, d) => { turn(n, q + 'a', X, -.8 * w); turn(n, q + 'f', X, -.8 * w); turn(n, q + 'f', Y, -d * (.3 + .32 * s) * w); });
  } },
  dance: { text: 'dans ediyor', dur: 6.5, pose(n, w, e) { if (n.shown === 'sit') EMOTES.cheer.pose(n, w, e); else POSES.dance(n, w, e); } },
  tremble: { text: 'elleri titriyor', dur: 5.5, pose(n, w, e) {
    const s = sin(e * 47) * .035;
    turn(n, 'spine', X, .12 * w); turn(n, 'head', X, .3 * w); turn(n, 'head', Y, s * w);
    both(n, (q, d) => { turn(n, q + 'a', X, (-.62 + s) * w); turn(n, q + 'f', X, (-1.25 - s * 2) * w); turn(n, q + 'f', Y, -d * .62 * w); });
  } },
  swoon: { text: 'bayılır gibi yapıyor', dur: 6, pose(n, w, e) {
    const s = sin(e * 1.4);
    turn(n, 'spine', X, (-.26 - .06 * s) * w); turn(n, 'spine', Z, .13 * s * w); turn(n, 'head', X, -.36 * w);
    turn(n, 'ra', X, -1.55 * w); turn(n, 'rf', X, -1.35 * w); turn(n, 'rf', Z, -.95 * w); turn(n, 'la', Z, (.7 + .15 * s) * w);
  } },
  nod: { text: 'başını sallıyor', dur: 3, pose(n, w, e) { turn(n, 'head', X, (.1 + .16 * sin(e * 5)) * w); turn(n, 'la', X, -.3 * w); turn(n, 'lf', X, -1.1 * w); turn(n, 'lf', Y, -1.1 * w); turn(n, 'ra', X, -.3 * w); turn(n, 'rf', X, -1.1 * w); turn(n, 'rf', Y, 1.1 * w); } },
};
export const emoteWeight = (t, dur) => { const k = max(0, min(1, t / .45, (dur - t) / .7)); return k * k * (3 - 2 * k); };
export function applyEmote(n, dt) {
  const e = n.emote; if (!e) return; e.t += dt;
  if (e.t >= e.dur) { n.emote = null; return; }
  EMOTES[e.act].pose(n, emoteWeight(e.t, e.dur), e.t);
}
// Karakterin yürüyüşü: sway akşam yalpalar, slump omuzları düşük, bounce yaylanır
export function applyGait(n, gait) {
  const k = n.k ?? 0;
  if (gait === 'sway') { n.body.rotation.z += .075 * sin(n.t * 1.9 + n.seed) * (.35 + .65 * k); turn(n, 'spine', Z, .1 * sin(n.t * 1.3) * (.35 + .65 * k)); turn(n, 'head', X, .14); }
  else if (gait === 'slump') { turn(n, 'spine', X, .11); turn(n, 'head', X, .2); }
  else if (gait === 'bounce') { n.body.position.y += .03 * abs(sin(n.t * 5.2)) * k; turn(n, 'head', X, -.07); }
}
