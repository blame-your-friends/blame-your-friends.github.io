// Leuchtende Umrandung für die eigene Figur, damit man sich im Getümmel sofort findet. Treppenlauf und alle Spiele mit INFO.du nutzen sie.
import * as THREE from 'three';

const UMRISS = 0.0052;                   // Dicke der Umrandung (Anteil am Kameraabstand)
// Leuchtende Umrandung in Spielerfarbe: jedes Teil der Figur bekommt eine etwas größere Hülle, die nach hinten geschoben
// wird. So bleibt nur der Rand um die ganze Figur sichtbar, keine Linien innerhalb.
const HUELLEN = new WeakMap();
function huelle(geo){
  let h = HUELLEN.get(geo); if(h) return h;
  const P = geo.attributes.position, N = geo.attributes.normal, S = new Map(), k = i=>`${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`, out = new Float32Array(P.count*3);
  for(let i=0;i<P.count;i++){ const q = k(i); let v = S.get(q); if(!v) S.set(q, v = new THREE.Vector3()); v.x += N.getX(i); v.y += N.getY(i); v.z += N.getZ(i); }   // an Kanten gemittelt, sonst reißt die Hülle auf
  for(let i=0;i<P.count;i++) S.get(k(i)).clone().normalize().toArray(out,i*3);
  h = new THREE.BufferGeometry(); h.setAttribute('position',P); h.setAttribute('normal', new THREE.BufferAttribute(out,3)); h.setIndex(geo.index); h.boundingSphere = geo.boundingSphere; HUELLEN.set(geo,h); return h;
}
export const umrissMaterial = farbe=>new THREE.ShaderMaterial({ side:THREE.BackSide, uniforms:{ uF:{ value:new THREE.Color(farbe).multiplyScalar(1.7) }, uD:{ value:UMRISS } },
  vertexShader:`uniform float uD; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vec3 n=normalMatrix*normal; m.xyz+=n/max(length(n),1e-5)*uD*-m.z; gl_Position=projectionMatrix*m; vec4 q=projectionMatrix*(m-vec4(0.,0.,.45,0.)); gl_Position.z=q.z/q.w*gl_Position.w; }`,
  fragmentShader:`uniform vec3 uF; void main(){ gl_FragColor=vec4(uF,1.); }` });
/** Umrandung um alle festen Teile unter „wurzel“; gibt die Hüllen zurück */
export function umranden(wurzel, mat){
  const teile = []; wurzel.updateWorldMatrix(true,true); wurzel.traverse(o=>{ if(o.isMesh && o.castShadow && !o.material.transparent) teile.push(o); });
  return teile.map(o=>{ const m = new THREE.Mesh(huelle(o.geometry), mat); m.name = 'umriss'; o.add(m); return m; });
}
