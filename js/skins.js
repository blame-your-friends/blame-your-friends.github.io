// Skins aus dem Neustadt-Kader (GLB mit Animationen: Stehen, Laufen, Schritt, Winken, Jubeln, Tanzen).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const SKINS = [
  { id:'kurier',     name:'Sky-Kurier' },
  { id:'pixelkatze', name:'Pixelkatze' },
  { id:'gartenbot',  name:'Gartenbot' },
  { id:'metro',      name:'Metro' },
  { id:'ninja',      name:'Ninja' },
  { id:'tv',         name:'TV' },
  { id:'tveis',      name:'Eis-TV' },
  { id:'geist',      name:'Geist' },
  { id:'disco',      name:'Disco' },
  { id:'eule',       name:'Eule' },
  { id:'eis',        name:'Eis' },
  { id:'fisch',      name:'Fisch' },
  { id:'hai',        name:'Hai' },
  { id:'kaktus',     name:'Kaktus' },
  { id:'pilz',       name:'Pilz' },
  { id:'topf',       name:'Topf' },
  { id:'wikinger',   name:'Wikinger' },
  { id:'lavagolem',  name:'Lava-Golem' },
  { id:'djbass',     name:'DJ Bass' },
  { id:'fuchs',      name:'Fuchs' },
  { id:'glitch',     name:'Glitch' },
];
export const SKIN_IDS = new Set(SKINS.map(s=>s.id));
export const skinName = id => SKINS.find(s=>s.id===id)?.name || id;
export const thumbUrl = id => `skins/thumbs/${id}.webp`;

const loader = new GLTFLoader();
const cache = new Map();
const TARGET_HEIGHT = 1.8;
const BEIN = .418;                 // von der Hüfte bis zur Sohle, bei allen Skins gleich

// ---------- Weniger Zeichenaufrufe ----------
// Eine Figur besteht aus rund 60 Einzelteilen. Alles, was am selben Knochen hängt, wird beim Laden zu einem Teil verschmolzen;
// Farbe, Rauheit, Metall, Leuchten und Klarlack stehen danach an den Ecken. Durchsichtiges und Teile mit Bildern bleiben eigen.
function lackStoff(m){
  m.onBeforeCompile = s=>{
    s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aRau; attribute vec3 aGlut; varying vec4 vRau; varying vec3 vGlut;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRau = aRau; vGlut = aGlut;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vRau; varying vec3 vGlut;').replace('#include <roughnessmap_fragment>','float roughnessFactor = vRau.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor = vRau.y;')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance += vGlut;')
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat = vRau.z; material.clearcoatRoughness = min(max(vRau.w,.0525)+geometryRoughness,1.);');
  };
  m.customProgramCacheKey = ()=>'skinlack';
  m.clone = function(){ return lackStoff(new THREE.MeshPhysicalMaterial().copy(this)); };
  return m;
}
const LACK = new Map();
const lack = seite=>{ if(!LACK.has(seite)) LACK.set(seite, lackStoff(new THREE.MeshPhysicalMaterial({ vertexColors:true, side:seite, clearcoat:1 }))); return LACK.get(seite); };
function verschmelzen(scene){
  const eltern = new Map();
  scene.traverse(o=>{
    if(!o.isMesh || o.isSkinnedMesh || o.children.length || Array.isArray(o.material) || o.morphTargetInfluences) return; const m = o.material;
    if(!m.isMeshStandardMaterial || m.transmission>0 || m.sheen>0 || m.iridescence>0 || m.clearcoatMap || m.transparent || m.vertexColors || m.map || m.normalMap || m.emissiveMap || m.roughnessMap || m.metalnessMap || m.alphaTest>0 || m.flatShading || !o.visible) return;
    if(!eltern.has(o.parent)) eltern.set(o.parent, new Map()); const g = eltern.get(o.parent); if(!g.has(m.side)) g.set(m.side, []); g.get(m.side).push(o);
  });
  for(const [knoten,gruppen] of eltern) for(const [seite,liste] of gruppen){
    const teile = liste.map(o=>{
      const q = o.geometry, n = q.attributes.position.count, m = o.material, g = new THREE.BufferGeometry(), voll = (werte)=>{ const a = new Float32Array(n*werte.length); for(let i=0;i<n;i++) a.set(werte, i*werte.length); return new THREE.BufferAttribute(a, werte.length); };
      g.setAttribute('position', q.attributes.position.clone()); g.setAttribute('normal', q.attributes.normal.clone());
      const e = m.emissive.clone().multiplyScalar(m.emissiveIntensity); g.setAttribute('color', voll([m.color.r,m.color.g,m.color.b])); g.setAttribute('aRau', voll([m.roughness,m.metalness,m.clearcoat||0,m.clearcoatRoughness||0])); g.setAttribute('aGlut', voll([e.r,e.g,e.b]));
      const I = q.index ? Array.from(q.index.array) : Array.from({ length:n },(_,i)=>i); o.updateMatrix(); if(o.matrix.determinant()<0) for(let i=0;i<I.length;i+=3){ const x = I[i]; I[i] = I[i+1]; I[i+1] = x; }
      g.setIndex(I); g.applyMatrix4(o.matrix); return g;
    });
    const ganz = mergeGeometries(teile); if(!ganz) continue;
    const mesh = new THREE.Mesh(ganz, lack(seite)); mesh.name = (knoten.name || 'teil')+'_lack'; for(const o of liste){ knoten.remove(o); o.geometry.dispose(); } knoten.add(mesh);
  }
}


// ---------- Farben und Umriss ----------
// Die Skin-Dateien speichern ihre Farben als sRGB-Werte im linearen Feld; ohne Umrechnung wirkt alles milchig und blass.
const lin = c=>c<=0.04045 ? c/12.92 : Math.pow((c+0.055)/1.055, 2.4);
function echteFarben(scene){
  const fertig = new Set();
  scene.traverse(o=>{
    if(!o.isMesh) return;
    for(const m of Array.isArray(o.material) ? o.material : [o.material]){
      if(fertig.has(m)) continue; fertig.add(m);
      for(const k of ['color','emissive','sheenColor','attenuationColor','specularColor']) if(m[k]?.isColor) m[k].setRGB(lin(m[k].r), lin(m[k].g), lin(m[k].b));
    }
  });
}
// Wangen: flacher, weicher und halb durchsichtig, damit sie auf der Haut liegen statt darauf zu kleben.
function weicheWangen(scene){
  scene.traverse(o=>{
    if(!o.isMesh || o.parent?.name!=='Head' || !o.material.transparent) return;
    const c = o.material.color; if(!(c.r>0.6 && c.r>c.g*1.15 && c.r>c.b*1.15 && o.position.z>0.2)) return;
    o.material = o.material.clone();
    o.material.opacity = 0.42; o.material.depthWrite = false; o.material.clearcoat = 0; o.material.roughness = 0.9;
    o.material.polygonOffset = true; o.material.polygonOffsetFactor = -2;
    const k = 0.985; o.position.set(o.position.x*k, o.position.y, o.position.z*k);
    o.scale.set(o.scale.x*1.25, o.scale.y*1.15, o.scale.z*0.45);
  });
}
// Feiner dunkler Umriss (Rückseiten etwas aufgeblasen), wie bei Comic-Spielen.
const UMRISS = new THREE.MeshBasicMaterial({ color:0x140f26, side:THREE.BackSide });
UMRISS.onBeforeCompile = s=>{ s.vertexShader = s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed += normalize(normal) * 0.013;'); };
UMRISS.customProgramCacheKey = ()=>'skinumriss';
function umriss(scene){
  const liste = [];
  scene.traverse(o=>{ if(o.isMesh && !o.isSkinnedMesh && !o.userData.umriss && !o.material.transparent && o.material.side===THREE.FrontSide && o.visible) liste.push(o); });
  for(const o of liste){
    o.geometry.computeBoundingSphere(); if(o.geometry.boundingSphere.radius < 0.035) continue;
    const u = new THREE.Mesh(o.geometry, UMRISS); u.userData.umriss = true; u.castShadow = false; u.receiveShadow = false; u.raycast = ()=>{}; u.name = 'umriss'; o.add(u);
  }
}

/** Wie hoch ist die Figur über der Mitte, dort wo jemand auf ihrem Kopf steht? Ohren, Hörner und Antennen daneben zählen nicht */
function kopfhoehe(scene, oben, s, minY){
  const r = new THREE.Raycaster(), ab = new THREE.Vector3(0,-1,0), o = new THREE.Vector3(); let y = -1e9; scene.updateMatrixWorld(true);
  const l = []; scene.traverse(x=>{ if(x.isMesh && !x.userData.umriss && x.visible) l.push(x); });
  for(const [a,b] of [[0,0],[.1,0],[-.1,0],[.1,.08],[-.1,.08]]){ const t = r.set(o.set(a/s,oben+1,b/s),ab) || r.intersectObjects(l,false)[0]; if(t) y = Math.max(y,t.point.y); }
  return y>-1e8 ? (y-minY)*s : TARGET_HEIGHT;
}

/** Lädt ein Skin-Modell einmal und liefert danach immer dieselbe Vorlage. */
export function loadSkin(id){
  if(!SKIN_IDS.has(id)) id = SKINS[0].id;
  if(!cache.has(id)){
    cache.set(id, loader.loadAsync(`skins/${id}.glb`).then(gltf=>{
      const scene = gltf.scene;
      scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(scene);
      const h = Math.max(0.01, box.max.y - box.min.y);
      echteFarben(scene); weicheWangen(scene);
      verschmelzen(scene);
      umriss(scene);
      scene.traverse(o=>{ if(o.isMesh && !o.userData.umriss){ o.castShadow = !/^Eye/.test(o.parent?.name||'') && !/^Eye/.test(o.name) && !o.material.transparent; o.receiveShadow = false; } });
      return { scene, clips:gltf.animations, scale:TARGET_HEIGHT/h, minY:box.min.y, kopf:kopfhoehe(scene, box.max.y, TARGET_HEIGHT/h, box.min.y) };
    }).catch(e=>{ cache.delete(id); throw e; }));
  }
  return cache.get(id);
}

/** Eine eigene Kopie mit eigenem Animations-Mixer. */
export async function instantiateSkin(id){
  const t = await loadSkin(id);
  const model = cloneSkeleton(t.scene);
  const holder = new THREE.Group();
  model.scale.setScalar(t.scale);
  model.position.y = -t.minY * t.scale;
  holder.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  t.clips.forEach(c=>{ actions[c.name] = mixer.clipAction(c); });
  let current = null, dauer = 0;
  // Überblenden mit eigenen Gewichten, die zusammen immer 1 ergeben. crossFadeFrom beginnt jedes Mal bei voll/leer:
  // schnell nacheinander gerufen (laufen, stehen, jubeln) springt die Haltung, und zweimal dieselbe Bewegung zeigt kurz die Rohhaltung.
  const laeuft = new Map(), doppel = {}, huefte = t.scene.getObjectByName('Hips')?.position.y ?? 0;
  const mische = dt=>{
    if(laeuft.size<2) return; const alt = laeuft.get(current), neu = dauer>0 ? Math.min(1, alt+dt/dauer) : 1, rest = alt<1 ? (1-neu)/(1-alt) : 0;
    for(const [a,w] of laeuft){ const v = a===current ? neu : w*rest; if(a!==current && v<.001){ a.stop(); laeuft.delete(a); } else { laeuft.set(a,v); a.setEffectiveWeight(v); } }
  };
  // Von Hand gestellte Knochen (Drachenritt, Spitzhacke, Sprung): vor der nächsten Bewegung zurück, der Mixer schreibt nur, was sich geändert hat
  const gestellt = new Map(), stelle = n=>{ const k = teil(n); if(k && !gestellt.has(k)) gestellt.set(k,[k.quaternion.clone(), k.scale.clone()]); return k; };
  const weiter = mixer.update.bind(mixer);
  mixer.update = dt=>{ gestellt.forEach(([q,s],k)=>{ k.quaternion.copy(q); k.scale.copy(s); }); gestellt.clear(); mische(dt); weiter(dt); hocke(); return mixer; };
  // Beim Jubeln und Tanzen geht die Hüfte in die Hocke, die Beine sind aber starr: Sie werden so viel kürzer, dass die Füße auf dem Boden bleiben
  const hocke = ()=>{ let w = 0; for(const [a,v] of laeuft) if(/^(Jubeln|Tanzen)/.test(a.getClip().name)) w += v; const h = teil('Hips'); if(!w || !h) return; const tief = huefte-h.position.y; if(tief<=0) return; for(const n of ['LegL','LegR']){ const b = stelle(n); if(b) b.scale.y *= 1-Math.min(.5, tief/BEIN)*w; } };
  function play(name, { once=false, fade=0.25, then='Stehen' } = {}){
    let a = actions[name]; if(!a) return;
    if(current === a && !once) return;
    if(current === a){ a = doppel[name] ??= mixer.clipAction(a.getClip().clone()); doppel[name] = current; actions[name] = a; }      // dieselbe noch einmal: Zwilling, damit weich übergeblendet wird
    a.reset();
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = once;
    if(!laeuft.has(a)) laeuft.set(a, current ? 0 : 1);
    a.setEffectiveWeight(laeuft.get(a)); dauer = fade;
    a.play();
    current = a;
    if(once){
      const onDone = e=>{ if(e.action===a){ mixer.removeEventListener('finished', onDone); if(current===a) play(then); } };
      mixer.addEventListener('finished', onDone);
    }
  }
  const teile = {}, teil = n=>teile[n] ??= model.getObjectByName(n);
  play('Stehen', { fade:0 });
  return { id, holder, mixer, play, teil, stelle, kopf:t.kopf };
}
