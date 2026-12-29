// Minispiel „Abfahrt“ (alle gegen alle, 2–8 Spieler, Idee von Claude): Hoverboardrennen (Jans ION) den Berg hinunter, jede Runde eine neue Piste.
// Pfeile geben Schub, Schanzen werfen in die Luft: Leertaste macht dort einen Salto. Sauber gelandet gibt es Turbo, sonst einen Sturz. Linksklick rempelt.
import * as THREE from 'three';
import { klemm, hyp, eingabe } from './basis.js';
import { Schiene, zu } from './schiene.js';
import { V, rnd, pick, TAU, neon, stoff, teil, fuege, klotz, mat4 } from './kulisse.js';
import { modellTeil } from './modell.js';
import ION from './ion-modell.js';
import { weltBau, weltMit, kacheln, Sammler, rennLeiste } from './welt.js';

export const INFO = {
  id:'abfahrt', name:'Abfahrt', kategorie:'Alle gegen alle', spieler:[2,8], ort:'Polarberg', akzent:'#6fe0ff', musik:'abfahrt', ausscheiden:false, finale:false, geist:null, stupsen:false, tod:-1e9, keinFall:true, karten:[], freieMaus:true, springen:false, du:true, maxStoss:60,
  regeln:'Fahr den Berg hinunter. Wer zuerst unten ist, gewinnt.', handy:{ stick:true, t:[['SPRUNG',0],['REMPELN',7]] },
  hilfe:'A und D: Lenken · Leertaste: Springen, in der Luft Salto · Linksklick: Rempeln', rundenText:'Jede Runde eine neue Piste.', eigeneTasten:[['A / D','Lenken'],['Leertaste','Springen, in der Luft: Salto'],['Linksklick','Rempeln'],['Pfeile + Enter','Spieler 2 (Pfeil hoch rempelt)']],
  anleitung:[ { title:'Lenken', text:'Weiche Felsen und Bäumen aus und nimm die blauen Pfeile mit.' }, { title:'Salto', text:'Drück in der Luft die Leertaste. Wer fertig gedreht landet, bekommt Turbo.' }, { title:'Rempeln', text:'Linksklick schubst, wer direkt neben dir fährt.' } ],
};
const ION_K = 0.4, SCHWEBE = 0.3;      // Größe des Hoverboards, Höhe über dem Schnee
const L = 760, B = 7.2, ZEIT = 45, V0 = 23, PLATZ = [10,7,5,4,3,2,1,0];

// ----- Durchscheinen: Wer im Bild vor der eigenen Figur steht oder die Kamera streift, wird als feines Punktraster gezeichnet -----
const _k = new THREE.Vector3(), WEG = { uAn:{ value:0 }, uT:{ value:5 }, uM:{ value:new THREE.Vector2() }, uR:{ value:new THREE.Vector2(1,1) } }, STOFFE = new WeakMap();
function durchscheinend(m){
  if(m.userData.weg) return m; let n = STOFFE.get(m); if(n) return n; n = m.clone(); n.userData.weg = true; const alt = m.onBeforeCompile, key = m.customProgramCacheKey();
  n.onBeforeCompile = (s,r)=>{ alt.call(m,s,r); Object.assign(s.uniforms,WEG);
    s.vertexShader = 'varying vec3 vWeg;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWeg = gl_Position.xyw;');
    s.fragmentShader = `varying vec3 vWeg; uniform float uAn, uT; uniform vec2 uM, uR;
      float raster(vec2 p){ vec2 a = mod(floor(p),2.), b = mod(floor(p*.5),2.); return (4.*mod(2.*a.x+3.*a.y,4.)+mod(2.*b.x+3.*b.y,4.)+.5)/16.; }\n`+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      if(uAn>.5){ float w = max(smoothstep(uT-.6,uT-1.3,vWeg.z)*mix(.7,.9,smoothstep(2.,1.1,length((vWeg.xy/vWeg.z-uM)/uR))),smoothstep(uT-1.2,uT-2.3,vWeg.z)); if(${m.side===THREE.BackSide ? 'w>.15' : 'raster(gl_FragCoord.xy)<w'}) discard; }`); };
  n.customProgramCacheKey = ()=>key+'|weg'+m.side; STOFFE.set(m,n); return n;
}

export class Downhill extends Schiene {
  constructor(o){ super(o, INFO); this.R = 14; this.K = [1,2,3,0.5,0.4]; this.felsen = []; this.pfeile = []; this.schanzen = []; this._welt(); }
  mitte(){ return { x:0, y:this._hy(10)+1, z:-12, r:12 }; }
  // Piste: Mittellinie x, Höhe y, je nach Strecke s
  _cx(s){ const K = this.K, a = klemm((s-20)/60,0,1); return a*(Math.sin(s*0.0125*K[3]*2+K[0])*15+Math.sin(s*0.031+K[1])*7*K[4]*2-(Math.sin(K[0])*15+Math.sin(K[1])*7*K[4]*2)*0.5); }
  _hy(s){ const f = klemm((s-4)/40,0,1), e = klemm((L+30-s)/60,0,1); return -(s*0.30)*1+(Math.sin(s*0.045+this.K[2])*1.1*f*e)+(1-f)*s*0.12; }
  _welt(){
    weltBau(this, { farben:['#6fe0ff','#ff7ad0','#ffd23f'], nebel:'#8a9ae8', dichte:0.0052, himmel:{ oben:'#1c1c6e', mitte:'#6a5ad0', glut:'#ffb0c8', unten:'#a8b8f4', glutH:4, sterne:0.8, wolken:'#ffb8e0', nordlicht:'#6affd8' }, licht:{ oben:'#eef4ff', unten:'#7a86d8', hemi:1.25, sonne:'#ffe0c8', stark:2.3, bereich:34, von:[-20,34,14], gegen1:'#6fe0ff', gegen2:'#ff7ad0' }, stadt:false, verkehr:false, kegel:false });
    { const S = new Sammler(); for(let i=0;i<26;i++){ const a = i/26*TAU, r = 210+(i*37%60), h = 70+(i*53%80); S.geo(new THREE.ConeGeometry(60+(i%4)*12,h,6),['#6a72c8','#5a62b8','#7a80d4'][i%3],mat4(Math.cos(a)*r,-60+h/2,Math.sin(a)*r,0,i,0)).geo(new THREE.ConeGeometry(21+(i%4)*4,h*0.35,6),'#f4f6ff',mat4(Math.cos(a)*r,-60+h*0.83,Math.sin(a)*r,0,i,0)); } const b = S.netz({ flatShading:true }); b.children[0].castShadow = b.children[0].receiveShadow = false; this.berge = b; this.ferne.add(b); }
{ const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const v = g.createRadialGradient(32,32,2,32,32,32); v.addColorStop(0,'rgba(255,255,255,.9)'); v.addColorStop(0.45,'rgba(255,255,255,.35)'); v.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0,0,64,64); this.scheinT = new THREE.CanvasTexture(c); this.scheinG = new THREE.PlaneGeometry(1.7,3.3).rotateX(-Math.PI/2); }
    this.sm = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.75, metalness:0 }); this.schnee = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06,6,5),new THREE.MeshBasicMaterial({ color:'#ffffff', transparent:true, opacity:0.85 }),220); this.schnee.frustumCulled = false; this._fl = Array.from({ length:220 },()=>[rnd(-22,22),rnd(-2,16),rnd(-34,8),rnd(1,3)]); this.world.add(this.schnee);
  }
  // ----- Runde -----
  statistik(){ return { salto:0, rempel:0, sturz:0, schub:0 }; }
  auszeichnungen(){ return [ { title:'Akrobat', stat:'salto', min:1, text:v=>`${v} saubere Saltos` }, { title:'Pistenrüpel', stat:'rempel', min:1, text:v=>`${v} Gegner weggerempelt` }, { title:'Schneemann', stat:'sturz', min:2, text:v=>`${v}× im Schnee gelandet` }, { title:'Pfeilschnell', stat:'schub', min:3, text:v=>`${v} Schubpfeile mitgenommen` } ]; }
  aufbau(){
    this.K = [rnd(0,6),rnd(0,6),rnd(0,6),rnd(0.45,0.8),rnd(0.35,0.7)]; this.felsen = []; this.pfeile = []; this.schanzen = []; let s = 62, k = 0; const weit = (s0,x,l=6)=>!this.schanzen.some(r=>s0>r.s-9 && s0<r.s+30 && Math.abs(r.x-x)<r.b+1.6);
    for(let t=120;t<L-70;t+=rnd(95,130)) this.schanzen.push({ s:t, x:rnd(-3.4,3.4), b:2.1 }); while(s<L-26){ const n = s<220 ? 1 : s<480 ? 2 : pick([2,2,3]), X = []; for(let i=0;i<n;i++) for(let j=0;j<9;j++){ const x = rnd(-B+1,B-1); if(X.some(o=>Math.abs(o-x)<3.4) || !weit(s,x)) continue; X.push(x); this.felsen.push({ s:s+rnd(-1.5,1.5), x, r:rnd(0.75,1.15), a:pick([0,0,1]) }); break; } if(++k%2===0){ for(let j=0;j<9;j++){ const x = rnd(-B+1.6,B-1.6), t = s+rnd(5,9); if(!weit(t,x) || X.some(o=>Math.abs(o-x)<1.6)) continue; this.pfeile.push({ s:t, x }); break; } } s += rnd(13,18)-Math.min(3,s/250); }
    this._piste();
  }
  /** Punkt der Piste mit seitlichem Abstand x, Ränder sind hochgezogen */
  _pt(s, x){ const u = Math.max(0,Math.abs(x)-B); return [this._cx(s)+x,this._hy(s)+(u<3.4 ? u*u*0.26 : 3.0+(u-3.4)*0.52+Math.sin(s*0.21+x)*0.5),-s]; }
  _piste(){
    this.bau?.traverse(o=>{ o.geometry?.dispose(); }); this.bau?.removeFromParent(); const G = this.bau = new THREE.Group(); this.buehne.add(G); const Q = [-34,-22,-15,-11.5,-9.4,-B,-4.6,-2.3,0,2.3,4.6,B,9.4,11.5,15,22,34], D = 2.5, N = Math.ceil((L+110)/D), P = new Float32Array((N+1)*Q.length*3), C = new Float32Array(P.length), I = [], a = new THREE.Color('#cfe0ff'), b = new THREE.Color('#b4caf8'), w = new THREE.Color('#e6ecff'), f = new THREE.Color(), blau = new THREE.Color('#6a9aff');
    for(let i=0;i<=N;i++) for(let j=0;j<Q.length;j++){ const s = -30+i*D, o = (i*Q.length+j)*3, [x,y,z] = this._pt(s,Q[j]); P[o] = x; P[o+1] = y; P[o+2] = z; f.copy(j>4 && j<12 ? (Math.floor(s/10)%2 ? a : b) : w); if(j===5 || j===11) f.copy(blau); if(j>4 && j<12 && s>L-1 && s<L+3) f.set('#ffffff'); C[o] = f.r; C[o+1] = f.g; C[o+2] = f.b; if(i<N && j<Q.length-1){ const e = i*Q.length+j, h = e+Q.length; I.push(e,e+1,h, e+1,h+1,h); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('color',new THREE.BufferAttribute(C,3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g,this.sm); m.receiveShadow = true; G.add(m);
    const M = (geo,mat,L_,setz,sch=true)=>{ if(!L_.length) return; const n = kacheln(L_.length,geo,mat); n.castShadow = sch; L_.forEach((l,i)=>n.setMatrixAt(i,setz(l,i))); G.add(n); return n; }, vc = o=>new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.7, ...o }), auf = (s,x,h=0)=>{ const p = this._pt(s,x); return [p[0],p[1]+h,p[2]]; };
    // Bäume: am Rand und als Hindernis
    const baum = fuege([ teil(new THREE.CylinderGeometry(0.16,0.22,0.9,8),'#7a4a3a',mat4(0,0.4,0)), ...[0,1,2].flatMap(i=>[ teil(new THREE.ConeGeometry(1.35-i*0.33,1.5,9),['#1f8a7a','#259a88','#2eac98'][i],mat4(0,1.35+i*0.85,0)), teil(new THREE.ConeGeometry(0.95-i*0.27,0.72,9),'#f4f8ff',mat4(0,1.82+i*0.85,0)) ]) ]), Bm = []; for(let i=0;i<230;i++){ const s = rnd(-20,L+60), q = pick([-1,1]), x = q*(B+rnd(3.4,21)); Bm.push([s,x,rnd(0.9,1.9)]); } this._bN = Bm.length; this._bH = this.felsen.filter(f=>f.a).map(f=>({ s:f.s, x:f.x, z:1, m:mat4(...auf(f.s,f.x,-0.15),0,f.s,0,0.92) })); this._bO = M(baum,vc({ flatShading:true }),[...Bm,...this.felsen.filter(f=>f.a).map(f=>[f.s,f.x,0.92])],l=>mat4(...auf(l[0],l[1],-0.15),0,l[0],0,l[2]));
    const fg = new THREE.IcosahedronGeometry(1,1); { const p = fg.attributes.position; for(let i=0;i<p.count;i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.85+0.22*Math.sin(Math.round(x*9)*5.1+Math.round(y*9)*3.3+Math.round(z*9)*7.7); p.setXYZ(i,x*k,y*k,z*k); } fg.computeVertexNormals(); } M(fuege([ teil(fg.clone(),'#5a5aa0',mat4(0,0.45,0)), teil(new THREE.SphereGeometry(0.8,12,6,0,TAU,0,1.1),'#f4f8ff',mat4(0,0.72,0,0,0,0,1,0.75,1)) ]),vc({ flatShading:true }),this.felsen.filter(f=>!f.a),l=>mat4(...auf(l.s,l.x),0,l.s,0,l.r));
    // Schubpfeile
    const pf = new THREE.Shape([[-1.1,0],[0,0.95],[1.1,0],[1.1,0.62],[0,1.6],[-1.1,0.62]].map(([x,y])=>new THREE.Vector2(x,y))), pg = new THREE.ShapeGeometry(pf).rotateX(-Math.PI/2); M(fuege([0,1.25,2.5].map((z,i)=>teil(pg.clone(),i===2 ? '#a8f4ff' : i ? '#4fd8ff' : '#2f9aff',mat4(0,0,1.9-z),1.6))),new THREE.MeshBasicMaterial({ vertexColors:true, side:THREE.DoubleSide }),this.pfeile,l=>{ const n = this._nei(l.s); return mat4(...auf(l.s,l.x,0.12),-n,-this._kurs(l.s),0); },false);
    // Schanzen
    const sg = new THREE.BufferGeometry(), W = 2.1, T = 4.4, H = 1.55; { const v = [[-W,0,T],[W,0,T],[-W,H,0],[W,H,0],[-W,-1,0],[W,-1,0],[-W,-1,T],[W,-1,T]], F = [[0,1,3,2],[2,3,5,4],[0,2,4,6],[3,1,7,5]], p = [], c = []; F.forEach((q,i)=>{ const f = new THREE.Color(i ? '#4a6ae0' : '#ff7ad0'); for(const k of [0,1,2,0,2,3]){ p.push(...v[q[k]]); c.push(f.r,f.g,f.b); } }); sg.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); sg.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); sg.computeVertexNormals(); } M(sg,vc({ side:THREE.DoubleSide, roughness:0.35 }),this.schanzen,l=>mat4(...auf(l.s,l.x,0.02),0,-this._kurs(l.s),0)); M(fuege([ teil(new THREE.BoxGeometry(4.2,0.12,0.16),'#ffffff',mat4(0,1.56,0),1.6), ...[-1,1].map(q=>teil(new THREE.CylinderGeometry(0.05,0.05,2.3,8),'#ffffff',mat4(q*2.25,1.6,0),1.4)), ...[-1,1].map(q=>teil(new THREE.ConeGeometry(0.3,0.75,4).rotateZ(-q*Math.PI/2),'#ffd23f',mat4(q*2.6,2.5,0),1.5)) ]),new THREE.MeshBasicMaterial({ vertexColors:true }),this.schanzen,l=>mat4(...auf(l.s,l.x,0.02),0,-this._kurs(l.s),0),false);
    // Start- und Zieltor, Slalomfahnen
    const S = new Sammler(); for(const [s,f] of [[6,'#6fe0ff'],[L,'#ffd23f']]){ const [x,y,z] = auf(s,0); for(const q of [-1,1]) S.kiste(x+q*(B+1.2),y-0.4,z,0.9,7.2,0.9,'#2a2a78',0.2).neon(x+q*(B+1.2),y+3.2,z+0.47,0.2,6,0.04,f); S.kiste(x,y+6.3,z,B*2+3.6,1.5,0.9,'#2a2a78',0.25).neon(x,y+7.86,z,B*2+3,0.07,0.5,f); for(let i=0;i<24;i++) S.neon(x+(i-11.5)*0.62,y+6.75+(i%2)*0.3,z+0.48,0.6,0.3,0.03,s===L ? '#ffffff' : f,s===L ? 1.2 : 1.5); if(s===L) for(let i=0;i<24;i++) for(let j=0;j<4;j++) if((i+j)%2) S.neon(x+(i-11.5)*0.6,this._pt(s+j*0.62,0)[1]+0.07,z-j*0.62,0.6,0.03,0.62,'#20206a',1); } for(let s=16;s<L;s+=16) for(const q of [-1,1]){ const [x,y,z] = auf(s,q*(B+0.5)); S.rohr(x,y,z,0.05,1.5,'#ffffff',0.05,6).neon(x+q*0.28,y+1.3,z,0.5,0.34,0.04,(s/16|0)%2 ? '#ff5a9a' : '#4fd8ff',1.5); } G.add(S.netz());
  }
  _kurs(s){ return Math.atan2(this._cx(s+1)-this._cx(s-1),2); } _nei(s){ return Math.atan2(this._hy(s-1)-this._hy(s+1),2); }
  platz(i, n){ const x = (i-(n-1)/2)*Math.min(1.9,13/n); return { x, y:this._hy(0), z:0, face:Math.PI }; }
  bereitgestellt(){ this._ziel = 0; this.players.forEach((p,i)=>{ Object.assign(p,{ s:0, bx:p.pos.x, v:0, vx:0, hh:0, vh:0, luft:false, salto:0, dreh:0, turbo:0, sturz:0, remT:0, remC:0, remR:1, ziel_:0, kiX:p.pos.x, kiT:0, ein:0, spr:false, rem:false, fPl:0 }); p.ring.visible = false; if(!p.brett){ const m = p.brett = this._ion(p.m.color); this.buehne.add(m); } this.stand(p,'Start'); }); }
  /** Jans Hoverboard ION: Deck in Spielerfarbe, zwei drehende Turbinen, Lichtschein auf dem Schnee */
  _ion(farbe){
    const g = new THREE.Group(), b = new THREE.Group(); b.rotation.y = Math.PI/2; b.scale.setScalar(ION_K); g.add(b); b.add(modellTeil(ION,'rumpf',farbe,1.7)); g.rotoren = ['rotorL','rotorR'].map(n=>{ const q = modellTeil(ION,n,farbe,1.7); q.position.fromArray(ION.orte[n]); q.traverse(o=>{ o.castShadow = false; }); b.add(q); return q; });
    const s = g.schein = new THREE.Mesh(this.scheinG,new THREE.MeshBasicMaterial({ map:this.scheinT, color:new THREE.Color('#35eaff').lerp(new THREE.Color(farbe),0.35).multiplyScalar(1.3), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending })); s.position.y = -0.27; g.add(s); return g;
  }
  // ----- Eingabe -----
  _roh(p){ const k = this.keys, h = p.m.human, T = this.touch, zwei = this.zweiMenschen(), an = (a,b)=>(k.has(a) || !zwei && k.has(b)) ? 1 : 0; return { x:h===1 ? an('ArrowRight')-an('ArrowLeft') : T.active ? klemm(T.x*1.3,-1,1) : an('KeyD','ArrowRight')-an('KeyA','ArrowLeft'), z:0 }; }
  netzLies(){ const p = this._me(); return p && this._roh(p); }
  druck(p, a){ if(a===0) this.will(p,'j'); else if(a===7 || a===2 && p.m.human===1) this.will(p,'r'); } klick(){ const p = this._me(); if(p) this.will(p,'r'); }
  tat(p, w){ if(w==='j') p.spr = true; else if(w==='r') p.rem = true; }
  _stuerz(p, wie){ if(p.sturz>0 || p.schutz>this.t) return; p.sturz = 1.05; p.schutz = this.t+2.1; p.v = Math.min(p.v,4); p.turbo = 0; p.luft = false; p.salto = 0; p.dreh = 0; p.hh = 0; p.stats.sturz++; const o = { x:p.pos.x, y:p.y+0.5, z:p.pos.z }; this.klang.oft('sturz',90) && this.klang.treffer(0.7); this.effekt.hauch(o,'#ffffff',9,{ gross:0.9, hoch:2.4 }); this.effekt.funken(o,['#ffffff','#bfe0ff'],20,{ v:6, hoch:4 }); if(p.m.human!=null){ this.ruettel(0.6,p); this.banner(wie,'',700,'#bfe8ff'); } }
  zug(p, dt){
    const los = this.phase==='play', N = p.bot ? null : eingabe(p); p.sturz -= dt; p.turbo -= dt; p.remC -= dt; p.remT -= dt; let x = los && !p.ziel_ && p.sturz<=0 ? klemm(p.bot ? this._ki(p,dt) : N ? N.x||0 : this._roh(p).x,-1,1) : 0; p.ein = zu(p.ein,x,9,dt);
    if(los || p.ziel_){
      const eng = this._vorn ? klemm((this._vorn-p.s)/60,0,1)*2.6 : 0, V = p.ziel_ ? Math.max(0,14-(p.s-L)*0.4) : p.sturz>0 ? 3 : p.turbo>0 ? 35 : V0+eng-Math.abs(p.ein)*1.2; p.v = zu(p.v,V,p.v>V ? 1.6 : p.turbo>0 ? 4 : 1.1,dt);
      if(p.spr && !p.ziel_ && p.sturz<=0){ if(!p.luft){ p.luft = true; p.vh = 7.2; p.salto = 0; p.dreh = 0; this.klang.sprung(); } else if(p.salto===0 && p.hh>0.5 && p.s>0){ p.salto = 1; this.klang.wusch(); } } p.spr = false;
      p.vx = zu(p.vx,p.ein*(p.luft ? 7 : 12.5),p.luft ? 2 : 6,dt); p.s += p.v*dt; p.bx += p.vx*dt-(this._cx(p.s)-this._cx(p.s-p.v*dt))*0.28; if(Math.abs(p.bx)>B-0.4){ p.bx = klemm(p.bx,-B+0.4,B-0.4); p.vx *= -0.3; if(!p.luft) p.v *= 1-0.7*dt; }
      if(p.luft){ p.vh -= 19*dt; p.hh += p.vh*dt; if(p.salto===1){ p.dreh += dt*(TAU/0.82); if(p.dreh>=TAU){ p.dreh = TAU; p.salto = 2; } } if(p.hh<=0){ p.hh = 0; p.luft = false; const m = p.m.human!=null; if(p.salto===1 && p.dreh<TAU*0.82){ this._stuerz(p,'Bruchlandung!'); } else if(p.salto){ p.turbo = 1.35; p.stats.salto++; if(m){ this.klang.gut(); this.banner('Salto!','Turbo',700,'#ffd23f'); } this.effekt.funken({ x:p.pos.x, y:p.y+0.3, z:p.pos.z },['#ffd23f','#ffffff'],18,{ v:5, hoch:4 }); } else if(m) this.klang.ton(150,0.12,{ vol:0.12, zu:0.6 }); p.salto = 0; p.dreh = 0; this.effekt.staub({ x:p.pos.x, y:p.y, z:p.pos.z },'#ffffff',5,2); } }
      if(p.rem && p.remC<=0 && p.sturz<=0 && !p.ziel_){ p.remC = 1.6; p.remT = 0.26; let z = null; for(const o of this.players) if(o!==p && !o.ziel_ && Math.abs(o.s-p.s)<3.4 && Math.abs(o.bx-p.bx)<4 && (!z || Math.abs(o.bx-p.bx)<Math.abs(z.bx-p.bx))) z = o; p.remR = z ? (Math.sign(z.bx-p.bx)||1) : (Math.sign(p.ein)||1); p.vx = p.remR*15; this.klang.wusch(); } p.rem = false;
    }
    p.pos.x = this._cx(p.s)+p.bx; p.pos.z = -p.s; p.y = this._hy(p.s)+p.hh; p.vel.set(0,0,0); p.moving = false; p.face = Math.PI-this._kurs(p.s)-klemm(p.vx*0.05,-0.6,0.6);
  }
  // ----- Ablauf -----
  regie(dt){
    this._vorn = Math.max(...this.players.map(p=>Math.min(p.s,L)));
    for(const p of this.players){
      if(p.ziel_) continue; if(p.s>=L){ p.ziel_ = ++this._ziel; p.zeit = this.spiel; this.stand(p,p.ziel_+'.'); const m = p.m.human!=null; this.effekt.konfetti({ x:p.pos.x, y:p.y+3, z:p.pos.z },p.ziel_===1 ? 90 : 30); if(m){ this.klang.gut(); this.banner(`Platz ${p.ziel_}`,`${p.zeit.toFixed(1).replace('.',',')} Sekunden`,1800,'#ffd23f'); } this.feed(`${p.m.name} ist unten`,p.m.color); if(p.ziel_===1) this._schluss = this.spiel+7; p.c.cheer(); continue; }
      if(!p.luft || p.hh<0.35) for(const f of this.pfeile) if(Math.abs(f.s-p.s)<2 && Math.abs(f.x-p.bx)<1.45 && !(p.pfT>this.t)){ p.pfT = this.t+0.5; p.turbo = Math.max(p.turbo,1.15); p.stats.schub++; if(p.m.human!=null) this.klang.ton(420,0.25,{ vol:0.14, zu:2.2 }); this.effekt.funken({ x:p.pos.x, y:p.y+0.3, z:p.pos.z },['#4fd8ff','#ffffff'],12,{ v:5, hoch:3 }); }
      for(const r of this.schanzen){ const d = r.s-p.s; if(!p.luft && d<4.2 && d>-0.4 && Math.abs(r.x-p.bx)<r.b+0.2){ p.hh = Math.max(0,(4.2-d)/4.2)*1.5; if(d<0.6){ p.hh = 1.55; p.luft = true; p.vh = 9.6; p.salto = 0; p.dreh = 0; if(p.m.human!=null) this.klang.boing(); } p.ramp = this.t; } } if(!p.luft && p.hh>0 && p.ramp<this.t-0.05) p.hh = 0;
      if(p.hh<1.15) for(const f of this.felsen) if(Math.abs(f.s-p.s)<(f.a ? 0.8 : f.r*0.85) && Math.abs(f.x-p.bx)<(f.a ? 0.85 : f.r+0.3)) this._stuerz(p,f.a ? 'Baum!' : 'Felsen!');
      for(const o of this.players) if(o!==p && !o.ziel_ && Math.abs(o.s-p.s)<1.7 && Math.abs(o.hh-p.hh)<1.4){ const d = o.bx-p.bx, a = Math.abs(d); if(a<1.05){ const q = Math.sign(d)||(o.i>p.i ? 1 : -1); if(p.remT>0 && o.sturz<=0){ p.remT = 0; o.vx = q*17; o.v *= 0.72; o.turbo = 0; p.vx = -q*3; p.stats.rempel++; o.von = p; this.klang.treffer(0.5); this.effekt.funken({ x:o.pos.x, y:o.y+0.8, z:o.pos.z },['#ffffff',p.m.color],16,{ v:6, hoch:3 }); if(o.m.human!=null){ this.ruettel(0.5,o); this.banner('Gerempelt!',p.m.name,600,'#ff9a8b'); } } else { o.vx += q*14*dt; p.vx -= q*14*dt; o.bx = klemm(o.bx+q*(1.05-a)*0.3,-B+0.4,B-0.4); } } }
    }
    const S = [...this.players].sort((a,b)=>(a.ziel_||99)-(b.ziel_||99) || b.s-a.s || a.i-b.i); S.forEach((p,i)=>{ p.fPl = i+1; if(!p.ziel_) this.stand(p,(i+1)+'.'); });
    if(this._ziel>=this.players.length || this._ziel && this.spiel>this._schluss || this.spiel>=ZEIT){ this._schluss = undefined; this.rundeVorbei([S[0]]); }
  }
  rundenPunkte(p){ return Math.max(0,(this.players.length>4 ? PLATZ : [5,3,1,0])[p.fPl-1] ?? 0); }
  rundeText(w){ return [w[0]?.m.name || 'Ziel',w[0]?.zeit ? `unten nach ${w[0].zeit.toFixed(1).replace('.',',')} Sekunden` : '']; }
  nochText(p){ return `noch ${Math.max(1,Math.round(L-p.s))} m`; }
  statusText(me){ return !me ? '' : me.ziel_ ? `Platz ${me.ziel_}` : `Platz ${me.fPl||1} · noch ${Math.max(0,Math.round(L-me.s))} m`; }
  spannung(){ return klemm((this._vorn||0)/L,0,1); }
  /** Bot: bewertet elf Spuren vor sich, meidet Hindernisse und nimmt Pfeile und Schanzen gern mit */
  _ki(p, dt){
    const E = this.level; p.kiT -= dt; if(p.kiT<=0){ p.kiT = 0.12+E.denk*0.3; let b = -1e9; const w = 32-E.fehler*10; for(let i=0;i<11;i++){ const x = -B+0.9+i*(B*2-1.8)/10; let n = -Math.abs(x-p.bx)*0.16-Math.abs(x)*0.03; for(const f of this.felsen){ const d = f.s-p.s; if(d>0.5 && d<w && Math.abs(f.x-x)<f.r+1.1) n -= 9*(1-d/w)+2; else if(d>0.5 && d<9 && (f.x-x)*(f.x-p.bx)<0) n -= 4; } for(const f of this.pfeile){ const d = f.s-p.s; if(d>1 && d<30 && Math.abs(f.x-x)<1.1) n += 1.7*(1-E.fehler*0.6); } for(const f of this.schanzen){ const d = f.s-p.s; if(d>1 && d<30 && Math.abs(f.x-x)<1.6) n += 0.6; } n += rnd(-1,1)*E.fehler*1.6; if(n>b){ b = n; p.kiX = x; } }
      for(const f of this.felsen){ const d = f.s-p.s; if(!f.a && !p.luft && d>2 && d<5.5 && Math.abs(f.x-p.bx)<f.r+0.5 && Math.random()<E.reflex*0.6) p.spr = true; } if(p.luft && p.vh>4.5 && p.hh>0.6 && !p.salto && Math.random()<0.25+E.lust*0.25) p.spr = true; if(p.remC<=0 && Math.random()<0.10*E.lust) for(const o of this.players) if(o!==p && !o.ziel_ && Math.abs(o.s-p.s)<1.8 && Math.abs(o.bx-p.bx)<2.8) p.rem = true; }
    return klemm((p.kiX-p.bx)*0.8,-1,1);
  }
  // ----- Anzeige -----
  hudBau(H){ this.leiste = rennLeiste(H); }
  figur(p){
    const b = p.body, k = p.brett, n = -this._nei(p.s)*(p.luft ? 0.3 : 1)+(p.ramp>this.t-0.05 ? 0.35 : 0), l = klemm(p.vx*0.045,-0.6,0.6); b.scale.multiplyScalar(0.9); b.rotation.order = 'YXZ'; const sw = SCHWEBE+Math.sin(this.t*4.5+p.i*1.7)*0.035; b.position.set(p.pos.x,p.y+sw+0.1,p.pos.z); let d = p.salto ? -p.dreh : 0; const st = klemm(p.sturz/1.05,0,1); if(st>0) d = -st*TAU; b.rotation.set(d-n*0.5+(p.luft ? 0 : 0.12),p.face+0.75,-l*0.6); if(d){ const c = Math.cos(d), s = Math.sin(d); b.position.y += 0.9*(1-c); b.position.x -= Math.sin(p.face)*0.9*s; b.position.z -= Math.cos(p.face)*0.9*s; }
    const J = p.J; if(J?.LegL){ J.LegL.rotation.x = 0.35; J.LegR.rotation.x = -0.35; const w = Math.sin(this.t*5+p.i)*0.15; J.ArmL.rotation.x = p.luft ? -2.2 : -0.9+w+l; J.ArmR.rotation.x = p.luft ? -2.2 : 0.7-w+l; if(p.remT>0) J.ArmL.rotation.x = J.ArmR.rotation.x = -1.6; }
    k.visible = p.c.root.visible; k.rotation.order = 'YXZ'; k.rotation.set(d-n,p.face,-l); k.position.copy(b.position); k.position.y -= 0.1; const dr = (this._dr ||= new Map()); dr.set(p,(dr.get(p)||0)+(this._fdt||0)*(9+(p.v||0)*0.9)); k.rotoren.forEach((q,i)=>{ q.rotation.y = dr.get(p)*(i ? -1 : 1); }); const ich = this._me(); k.schein.visible = !d && (!ich || p===ich || this.zweiMenschen() || p.s>ich.s-0.5); k.schein.material.opacity = klemm(1-p.hh*0.5,0,1)*(p.turbo>0 ? 1 : 0.7); p.ring.visible = false;
  }
  optik(dt){
    this._fdt = dt; this.weltTick(dt); const t = this.t, M = this._M ||= new THREE.Matrix4(), z = this.phase==='play', me = this._me() || this.players[0]; for(const p of this.players){ if(!z && !p.ziel_ || !p.v) continue; const f = p.v/30; if(!p.luft && Math.random()<dt*(14*f+Math.abs(p.vx)*3)) this.effekt.staub({ x:p.pos.x-p.vx*0.04, y:p.y+0.1, z:p.pos.z+0.8 },'#ffffff',1,2+Math.abs(p.vx)*0.1); if(p.turbo>0 && Math.random()<dt*40) this.effekt.funken({ x:p.pos.x, y:p.y+0.25, z:p.pos.z+0.9 },['#4fd8ff','#ffd23f'],1,{ v:2, hoch:2 }); }
    const c = this._cam?.position; if(c){ weltMit(this,c.x,c.z-10); this.ferne.position.y = c.y-6; this.himmel.position.y = c.y; const s = this.L.sonne; s.position.y = s.userData.v.y+(me?.y||0); s.target.position.set(me.pos.x,me.y,me.pos.z-6); s.position.x = me.pos.x+s.userData.v.x; s.position.z = me.pos.z-6+s.userData.v.z; const l = 1+(z ? me.v||0 : 0)*0.34*(me.turbo>0 ? 1.7 : 1), b = l>3 ? 0.45 : 1; /* Flocken ziehen mit dem Tempo Streifen */ this._fl.forEach((f,i)=>{ f[1] -= f[3]*dt; if(f[1]<-4) f[1] = 14; const zz = ((f[2]-c.z)%42+42)%42; this.schnee.setMatrixAt(i,M.set(b,0,0,c.x+f[0]+Math.sin(t+i)*0.6, 0,b,l*0.3,c.y+f[1]-6, 0,0,l,c.z-zz+6, 0,0,0,1)); }); this.schnee.instanceMatrix.needsUpdate = true; }
    this.leiste?.setze(this.players,p=>klemm(p.s/L,0,1)); this.rand(me?.turbo>0 && z ? 0.35 : 0,'#4fd8ff'); if(this.koennen && z){ this.koennen('r','Rempeln',1-klemm((this._me()?.remC||0)/1.6,0,1),'Linksklick'); this.koennen('j',me.luft && me.hh>0.4 ? 'Salto' : 'Springen',1,'Leertaste',me.luft && me.hh>0.4 && !me.salto ? '#ffd23f' : undefined); }
  }
  /** Bäume zwischen Kamera und eigener Figur machen kurz Platz, damit man sich immer sieht */
  _freieSicht(s, x, h){ const O = this._bO; if(!O) return; let neu = false; this._bH.forEach((b,i)=>{ const weg = b.s<s+1.1 && b.s>s-h-2.5 && Math.abs(b.x-x)<2.3 ? 0 : 1; if(weg===b.z) return; b.z = weg; O.setMatrixAt(this._bN+i,weg ? b.m : (this._bNull ||= new THREE.Matrix4().makeScale(0,0,0))); neu = true; }); if(neu) O.instanceMatrix.needsUpdate = true; }
  kamera(dt, cam){
    const me = this._me(), zw = this.zweiMenschen(); let p = me || [...this.players].sort((a,b)=>b.s-a.s)[0]; if(!p) return true; if(this.phase==='end' && this.sieger?.[0]) p = this.sieger[0]; const a = cam.aspect<1 ? 1.35 : 1; WEG.uAn.value = 0; for(const q of this.players) q.tag.style.visibility = '';
    if(this.phase==='end'){ this._fov(cam,58); const w = this.t*0.3; cam.position.set(p.pos.x+Math.sin(w)*7,p.y+3.2,p.pos.z-Math.cos(w)*7); cam.lookAt(p.pos.x,p.y+1,p.pos.z); return true; }
    if(zw){ const o = this.players.filter(q=>q.m.human!=null), s = Math.min(...o.map(q=>q.s)), x = o.reduce((w,q)=>w+q.bx,0)/o.length, sp = o.length>1 ? Math.abs(o[0].s-o[1].s) : 0; this._fov(cam,60); this._ks = this._ks==null || Math.abs(this._ks-s)>30 ? s : zu(this._ks,s,14,dt); this._kx = zu(this._kx??x,x*0.8,6,dt); const h = 8*a+klemm(sp*0.45,0,22), q = this._ks; cam.position.set(this._cx(q-h*0.6)+this._kx,this._hy(q)+6.2*a+klemm(sp*0.25,0,12),-q+h); cam.lookAt(this._cx(q+8)+this._kx*0.85,this._hy(q+8)+1.2,-q-8); return true; }
    // Dicht und tief genau hinter dem Board: legt sich mit in die Kurve, wird mit dem Tempo weiter und federt bei der Landung.
    // Wer dabei zwischen Kamera und eigener Figur fährt, wird durchscheinend (WEG), so bleibt man immer sichtbar (Jan, 29.12.2026)
    const los = this.phase==='play', neu = this._kp!==p || Math.abs(this._ks-p.s)>30, T = los && p.turbo>0 ? 1 : 0, v = klemm(p.v/V0,0,1.5), kurs = this._kurs(p.s+5)+klemm(p.vx*0.016,-0.2,0.2); this._kp = p; this._ks = p.s;
    if(neu){ this._kw = kurs; this._kh = this._kr = this._kd = this._kdv = this._kt = 0; this._kx = p.bx; } this._kw = zu(this._kw,kurs,5,dt); this._kx = zu(this._kx,p.bx,13,dt); this._kh = zu(this._kh,p.hh,7,dt); this._kr = zu(this._kr,klemm(p.vx*0.017,-0.2,0.2),6,dt); this._kt = zu(this._kt,T,T ? 6 : 2.5,dt);
    if(this._kl && !p.luft && p.sturz<=0) this._kdv -= 4.2; this._kl = p.luft; const sch = Math.min(dt,0.05); this._kdv += (-150*this._kd-13*this._kdv)*sch; this._kd += this._kdv*sch;
    const h = (4.7+this._kt*0.7+this._kh*0.35)*a, w = this._kw, X = this._cx(p.s)+this._kx, zit = this._kt*0.02, y0 = this._hy(p.s-h)+2.9*a+this._kh*0.72+this._kd; this._fov(cam,64+v*8+this._kt*12); this._freieSicht(p.s,p.bx,h);
    cam.position.set(X-Math.sin(w)*h+Math.sin(this.t*47)*zit,y0+Math.sin(this.t*61)*zit,-p.s+Math.cos(w)*h); cam.lookAt(X+Math.sin(w)*9,this._hy(p.s+9)+0.7+this._kh*0.8,-p.s-Math.cos(w)*9); cam.rotateZ(-this._kr);
    if(me){ this._durchsichtig(); cam.updateMatrixWorld(); const k = _k.set(p.body.position.x,p.body.position.y+0.85,p.body.position.z).applyMatrix4(cam.matrixWorldInverse), f = 1/Math.tan(cam.fov*Math.PI/360), t = -k.z; if(t>0.5){ WEG.uAn.value = 1; WEG.uT.value = t; WEG.uM.value.set(k.x*f/cam.aspect/t,k.y*f/t); WEG.uR.value.set(1.35*f/cam.aspect/t,1.6*f/t); } for(const q of this.players) if(q!==me && q.s<p.s-0.5) q.tag.style.visibility = 'hidden'; }
    return true;
  }
  /** Gibt den anderen Fahrern die durchscheinenden Stoffe (Figuren laden nach, darum wird immer wieder nachgesehen) */
  _durchsichtig(){ if((this._dsT||0)>this.t && this._dsT-this.t<2) return; this._dsT = this.t+0.5; for(const p of this.players) if(p!==this._me()) for(const w of [p.body,p.brett]) w?.traverse(o=>{ if(o.isMesh && !Array.isArray(o.material) && !o.material.isShaderMaterial) o.material = durchscheinend(o.material); }); }
}
