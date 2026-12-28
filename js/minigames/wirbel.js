// Minispiel „Wirbelbalken“ (alle gegen alle, 2–8 Spieler, Idee von Claude): Neonbalken drehen sich um den Turm in der Mitte.
// Blaue Balken sind tief (springen), orange sind hoch (ducken). Sie werden schneller, es kommen neue dazu, manche wechseln die Höhe, und der Rand bricht weg.
// Wer getroffen wird, fliegt. Erst der Sturz von der Plattform wirft einen raus.
import * as THREE from 'three';
import { Basis, klemm, hyp, winkel, weich } from './basis.js';
import { V, rnd, pick, TAU, neon, stoff, klotz, teil, fuege, mat4, plattformRund, bodenkarte } from './kulisse.js';
import { weltBau, Sammler } from './welt.js';

export const INFO = {
  id:'wirbel', name:'Wirbelbalken', kategorie:'Alle gegen alle', spieler:[2,8], ort:'Turbinenplattform', akzent:'#4fb0ff', musik:'wirbel', karten:['turbo','kopf','wucht','mond'],
  regeln:'Balken fegen über die Plattform. Spring über die blauen und duck dich unter den orangen!',
  tempo:6.4, sprung:8.3, schwer:23, ducken:true, tod:-7, neigung:0.5, sicht:64, zoom:{ start:9.5, max:24 }, flug:{ r:24, h:13 }, staub:'#cfe4ff',
  tasten:{ d:'Schubsen', D:'SCHUBS', duck:'Ducken' }, geist:{ text:'Anfeuern', cd:1.6, kreis:12, weit:15 },
  hilfe:'WASD: Laufen · Leertaste: Springen · Shift: Ducken · Linksklick: Schubsen',
  anleitung:[ { title:'Blau: springen', text:'Der tiefe Balken kommt auf Knöchelhöhe. Leertaste kurz bevor er da ist.' }, { title:'Orange: ducken', text:'Der hohe Balken kommt auf Kopfhöhe. Shift halten, bis er vorbei ist.' }, { title:'Innen oder außen?', text:'Innen sind die Balken langsamer, aber alle drängeln sich. Außen bricht der Rand weg.' } ],
};
const R0 = 10.2, R1 = 7.6, RI = 1.75, CD = 0.9, TIEF = 0.42, HOCH = 1.62, WARN = 2.2;
const BLAU = '#3fa8ff', ORANGE = '#ff9a3d';
// Jeder Balken hat sein eigenes Tempo (k) und wechselt es alle paar Sekunden: k wandert auf kz zu
// Wann ein neuer Balken dazukommt (Sekunden), seine Art und Drehrichtung
const PLAN = [[0.5,'tief',1],[7,'hoch',1],[15,'tief',-1],[24,'wechsel',1],[33,'hoch',-1]];

export class SpinBars extends Basis {
  constructor(o){ super(o, INFO); this.R = R0; this.balken = []; this._welt(); }
  _welt(){
    weltBau(this, { farben:['#4fb0ff','#ff9a3d','#b46aff'], nebel:'#141f5c', himmel:{ oben:'#050a30', mitte:'#1c2f90', glut:'#ff8a4a', unten:'#0c1650', glutH:7, wolken:'#4f7aff' }, licht:{ oben:'#e6efff', unten:'#4a48b8', hemi:1.45, stark:2.5, bereich:16, von:[-10,26,12] }, stadt:{ haus:['#0e1a50','#1c1c5e'], dunst:'#243a94' }, fans:{ r:R0+8.5, y:-1.2, stufen:3, licht:'#4fb0ff', farbe:'#26358c' }, feuer:true });
    const karte = bodenkarte({ grund:'#3a50c8', grund2:'#26348e', linie:'rgba(170,200,255,.3)', akzent:'#6ac0ff', male:(g,W)=>{ const c = W/2; g.save(); g.translate(c,c); for(let i=0;i<12;i++){ g.rotate(TAU/12); g.fillStyle = i%2 ? 'rgba(79,176,255,.30)' : 'rgba(255,154,61,.26)'; g.beginPath(); g.moveTo(0,-c*0.28); g.quadraticCurveTo(c*0.26,-c*0.42,c*0.12,-c*0.9); g.quadraticCurveTo(c*0.06,-c*0.5,0,-c*0.28); g.fill(); } g.restore(); } });
    this.platte = plattformRund(R1,{ karte, licht:'#4fb0ff', licht2:'#ff9a3d', rand:'#2c3a9c', dick:1.8, glut:0.4 }); this.world.add(this.platte);
    // Äußerer Ring aus Segmenten, bricht später weg
    const SEG = 24; this.seg = Array.from({ length:SEG },(_,i)=>{ const w = TAU/SEG-0.02, s = new THREE.Shape(); s.absarc(0,0,R0,0,w,false); s.absarc(0,0,R1+0.42,w,0,true); const g = new THREE.ExtrudeGeometry(s,{ depth:0.6, bevelEnabled:true, bevelSize:0.03, bevelThickness:0.04, bevelSegments:1, curveSegments:5 }).rotateX(Math.PI/2).translate(0,-0.04,0), m = new THREE.Mesh(g,stoff(i%2 ? '#4a62e0' : '#6a4ad8',{ emissive:'#ff2a3a', emissiveIntensity:0 })); m.receiveShadow = m.castShadow = true; m.rotation.y = i/SEG*TAU; m.userData = { a:-(i+0.5)/SEG*TAU, i }; this.buehne.add(m); return m; });
    this.kante = new THREE.Mesh(new THREE.TorusGeometry(R0+0.02,0.08,8,110).rotateX(Math.PI/2),neon('#ffd23f',2.2)); this.buehne.add(this.kante);
    // Turbine in der Mitte: Sockel, drehende Köpfe
    const S = new Sammler(); S.rohr(0,0,0,RI,0.35,'#1c2468',RI-0.1,40).rohr(0,0.35,0,1.25,2.6,'#dfe8ff',1.05,36).rohr(0,2.95,0,1.5,0.4,'#2c3a9c',1.2,36).glut(new THREE.TorusGeometry(RI-0.04,0.07,8,60).rotateX(Math.PI/2),'#4fb0ff',mat4(0,0.36,0),2.4).glut(new THREE.TorusGeometry(1.36,0.08,8,60).rotateX(Math.PI/2),'#ff9a3d',mat4(0,3.2,0),2.4).geo(new THREE.SphereGeometry(1.0,28,14,0,TAU,0,Math.PI/2),'#4a5ce0',mat4(0,3.35,0)).glut(new THREE.SphereGeometry(0.3,18,14),'#ffffff',mat4(0,4.5,0),2); this.world.add(S.netz());
    this.bm = { tief:neon(BLAU,1.7), hoch:neon(ORANGE,1.7) }; this.dunkel = stoff('#1a2058',{ metalness:0.6, roughness:0.3 });
  }
  _stange(){
    const g = new THREE.Group(), L = R0-0.2-1.2, stab = new THREE.Mesh(new THREE.CapsuleGeometry(0.2,L,8,18).rotateZ(Math.PI/2).translate(1.2+L/2,0,0),this.bm.tief), nabe = new THREE.Mesh(new THREE.CylinderGeometry(1.42,1.42,0.5,32),this.dunkel), kopf = new THREE.Mesh(new THREE.SphereGeometry(0.4,20,14),stoff('#ffffff')); kopf.position.x = 1.2+L; const T = []; for(let i=0;i<5;i++) T.push(teil(new THREE.TorusGeometry(0.24,0.06,8,20).rotateY(Math.PI/2),'#ffffff',mat4(2.4+i*1.6,0,0))); const r = new THREE.Mesh(fuege(T),stoff('#ffffff',{ vertexColors:true })); stab.castShadow = true;
    const sp = new THREE.Mesh(new THREE.RingGeometry(1.9,R0-0.1,40,1,0,0.55).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, uniforms:{ f:{ value:new THREE.Color() }, s:{ value:1 } }, vertexShader:'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader:'varying vec3 p; uniform vec3 f; uniform float s; void main(){ float a=atan(-p.z,p.x)/.55; gl_FragColor=vec4(f*(1.-a)*(1.-a)*.5*s,1.); }' })); sp.renderOrder = 2;
    g.add(stab,nabe,kopf,r); this.buehne.add(g); this.buehne.add(sp); return { g, stab, sp };
  }
  // ----- Runde -----
  statistik(){ return { aus:0, treffer:0 }; }
  auszeichnungen(){ return [ { title:'Seilspringprofi', stat:'aus', min:6, text:v=>`${v} Balken ausgewichen` }, { title:'Prügelknabe', stat:'treffer', min:3, text:v=>`${v}× vom Balken erwischt` }, { title:'Türsteher', stat:'kicks', min:1, text:v=>`${v}× jemanden runtergeschubst` } ]; }
  aufbau(){ for(const b of this.balken){ b.o.g.removeFromParent(); b.o.sp.removeFromParent(); b.o.sp.material.dispose(); } this.balken = []; this.plan = 0; this.R = R0; this.bruch = 19+rnd(0,3); this.richt = Math.random()<0.5 ? 1 : -1; for(const m of this.seg){ m.visible = true; m.position.set(0,0,0); m.rotation.set(0,m.userData.i/this.seg.length*TAU,0); m.material.emissiveIntensity = 0; } this.kante.visible = true; }
  platz(i, n){ const a = this.dreh+i/n*TAU; return { x:Math.cos(a)*6, z:Math.sin(a)*6 }; }
  bereitgestellt(){ for(const p of this.players){ p.cd = 0; p.triff = 0; } }
  boden(x, z){ return hyp(x,z)<this.R+0.12 ? 0 : -Infinity; }
  waende(p){ const d = hyp(p.pos.x,p.pos.z), m = RI+0.4; if(d<m){ const l = d>1e-4 ? 1/d : 0, x = p.pos.x*l, z = p.pos.z*l; p.pos.x = x*m; p.pos.z = z*m; const v = p.vel.x*x+p.vel.z*z; if(v<0){ p.vel.x -= x*v; p.vel.z -= z*v; } } }
  spannung(){ return klemm(this.spiel/38,0,1); }
  statusText(){ return `${this.balken.length===1 ? 'Ein Balken' : this.balken.length+' Balken'} · Noch ${this.lebende().length} auf der Plattform`; }
  rausText(p, g, k){ return [k ? `${k.m.name} schubst ${p.m.name} runter` : `${p.m.name} wurde weggefegt`, 'Weggefegt!']; }
  /** Neues Tempo für einen Balken: deutlich anders als sein altes und als das der anderen */
  _neuK(b, dir){ let best = 1, bd = -1; for(let i=0;i<5;i++){ const k = dir<0 ? rnd(0.45,0.95) : rnd(0.6,1.6), d = Math.min(b ? Math.abs(k-b.kz) : 1,...this.balken.filter(o=>o!==b).map(o=>Math.abs(k-o.kz))); if(d>bd){ bd = d; best = k; } } return best; }
  /** Grundtempo für alle Balken: steigt mit der Zeit */
  _tempo(){ return Math.min(2.9,1.1+this.spiel*0.032)*(this.players.length<3 ? 1.12 : 1); }
  immer(dt){
    if(this.phase!=='play' && this.phase!=='end') return; const v = this._tempo()*(this.phase==='end' ? Math.max(0,1-this.phaseT*0.8) : 1);
    for(const b of this.balken){
      b.t += dt; const alt = b.a, dw = b.dir*b.k*v*dt*weich(b.t/1.6); b.a += dw; if(b.art==='wechsel'){ b.w -= dt; if(b.w<=0){ b.w = rnd(3.4,5); b.ist = b.ist==='tief' ? 'hoch' : 'tief'; this.klang.alarm(); } } const soll = b.ist==='tief' ? TIEF : HOCH; b.y += klemm(soll-b.y,-2.4*dt,2.4*dt); if(b.t<1.3 || this.phase!=='play') continue;
      for(const p of this.players){ if(!p.alive || p.faellt || p.geist) continue; const d = hyp(p.pos.x,p.pos.z), pa = Math.atan2(-p.pos.z,p.pos.x); if(d>R0+0.4) continue; const br = 0.42/Math.max(1.8,d), q = winkel(pa-alt)*b.dir, r = winkel(pa-b.a)*b.dir;     // vorher vor, jetzt hinter dem Balken?
        if(!(q>-br && r<br && q<1.2 && r>-1.2)) continue; if(p.triff>this.t) continue; const kopf = p.y+(p.duck>0 ? 1.02 : 1.78)*(this.karte?.gross||1), hit = b.y+0.2>p.y+0.06 && b.y-0.2<kopf; if(!hit){ if(b.zu?.get(p)!==1){ (b.zu ||= new Map()).set(p,1); } if(r<0 && q>=0){ p.stats.aus++; if(p.m.human===0 && this.klang.oft('aus',200)) this.klang.tick(1.4); } continue; }
        const vt = Math.max(6,Math.abs(b.dir*b.k*v)*d), tx = Math.sin(b.a)*-b.dir, tz = Math.cos(b.a)*-b.dir, k = Math.min(15,5.5+vt*0.62), ax = p.pos.x/(d||1), az = p.pos.z/(d||1); p.triff = this.t+0.7; p.stats.treffer++; this.stoss(p,tx*k+ax*4.2,tz*k+az*4.2,5.4,0.62);
        const P = { x:p.pos.x, y:b.y, z:p.pos.z }; this.klang.treffer(0.9); this.klang.boing(); this.effekt.funken(P,[b.ist==='tief' ? BLAU : ORANGE,'#ffffff'],20,{ v:7, hoch:5 }); this.effekt.blitz(P,'#ffffff',3); this.ruettel(p.m.human!=null ? 0.8 : 0.3,p); this.jubel?.(0.4); if(p.m.human!=null) this.banner(b.ist==='tief' ? 'Springen!' : 'Ducken!','',650,b.ist==='tief' ? '#8fd0ff' : '#ffc48a'); }
    }
  }
  regie(dt){
    for(const p of this.players) p.cd -= dt; const P = PLAN[this.plan]; if(P && this.spiel>=P[0]){ this.plan++; const [,art,dir] = P, frei = this.balken.length ? this.balken[0].a+Math.PI*(this.plan%2 ? 0.66 : 1) : this.dreh+0.5, b = { a:frei, art, ist:art==='hoch' ? 'hoch' : 'tief', dir:dir*this.richt, k:0.8, kz:this._neuK(null,dir), kt:rnd(4,6), gegen:dir<0, y:0, t:0, w:5, o:this._stange() }; b.y = art==='hoch' ? HOCH : TIEF; this.balken.push(b); if(this.plan>1) this.banner(art==='wechsel' ? 'Achtung, er wechselt!' : art==='hoch' ? 'Orange: ducken!' : 'Noch ein Balken!','',1200,art==='hoch' ? '#ffc48a' : '#8fd0ff'); this.klang.item(); }
    if(this.bruch>0){ const vor = this.bruch; this.bruch -= dt; if(vor>WARN && this.bruch<=WARN){ this.banner('Der Rand bricht!','Ab nach innen',1300,'#ff9a8b'); this.klang.alarm(); } if(this.bruch<=0){ this.R = R1+0.3; this.kante.visible = false; this.klang.knall(0.9); this.ruettel(0.6); } }
    for(const b of this.balken){ b.k += klemm(b.kz-b.k,-0.9*dt,0.9*dt); b.kt -= dt; if(b.kt<=0){ const alt = b.kz; b.kt = rnd(3.2,5.5); b.kz = this._neuK(b,b.gegen ? -1 : 1); if(b.kz>alt+0.3) this.klang.ton(180,0.5,{ art:'sawtooth', vol:0.05, zu:3 }); } }
  }
  aktion(p){
    if(p.cd>0) return false; p.cd = CD; p.armT = 0.28; const x = Math.sin(p.face), z = Math.cos(p.face); p.vel.x += x*2.6; p.vel.z += z*2.6; this.klang.wusch(); this.effekt.hauch({ x:p.pos.x+x, y:p.y+1, z:p.pos.z+z },p.m.color,3,{ gross:0.7, add:0.6, leben:0.25 });
    for(const o of this.players){ if(o===p || !o.alive || o.faellt || Math.abs(o.y-p.y)>1.4) continue; const dx = o.pos.x-p.pos.x, dz = o.pos.z-p.pos.z, d = hyp(dx,dz)||1e-3; if(d>2.05 || (dx*x+dz*z)/d<0.3 && d>0.9) continue; if(this.stoss(o,x*8.5,z*8.5,2,0.26)){ o.von = p; o.vonT = 2.6; this.klang.treffer(0.45); this.effekt.funken({ x:o.pos.x, y:o.y+1, z:o.pos.z },[p.m.color,'#ffffff'],10); if(o.m.human!=null || p.m.human===0) this.ruettel(0.35); } }
  }
  /** Geister feuern nur an und greifen nicht ein (Wunsch von Jan, 28.12.2026): Hier zählt allein das eigene Können */
  geistTat(p){ p.c.cheer(); this.effekt.konfetti({ x:p.pos.x, y:p.y+2.2, z:p.pos.z },26,{ v:3.4, hoch:5 }); this.klang.ton(620,0.14,{ art:'triangle', vol:0.05, zu:1.6 }); this.jubel?.(0.25); }
  // ----- Bots -----
  bot(p, dt){
    const A = p.ai, L = this.level, d = hyp(p.pos.x,p.pos.z)||1, pa = Math.atan2(-p.pos.z,p.pos.x), v = this._tempo(); let na = null, nt = 9; for(const b of this.balken){ const w = winkel(pa-b.a)*b.dir, t = (w<-0.12 ? w+TAU : w)/(v*b.k); if(t<nt){ nt = t; na = b; } }
    A.t -= dt; if(A.t<=0){ A.t = rnd(0.7,1.8); const rs = (this.bruch<4 ? 4.7 : 5.6)+rnd(-1.1,1.1), a = Math.atan2(p.pos.z,p.pos.x)+rnd(-0.5,0.5); A.x = Math.cos(a)*rs; A.z = Math.sin(a)*rs; }
    let sprung = false, duck = false; if(na){ if(A.b!==na || nt>(A.nt||0)+0.5){ A.b = na; A.patz = Math.random()<L.fehler*(0.07+Math.min(0.32,this.spiel*0.007)); A.vor = 0.26+rnd(-0.05,0.05)*(1+L.fehler*2); } A.nt = nt; const tief = na.y<1; if(!A.patz){ if(tief && nt<A.vor && nt>0.02) sprung = p.am; if(!tief && nt<0.32) duck = true; } else if(tief && nt<A.vor-0.17) sprung = p.am; else if(!tief && nt<0.03) duck = true; }
    for(const b of this.balken) if(b.y>1){ const w = winkel(pa-b.a)*b.dir; if(!A.patz && w>-0.16 && w<0.05) duck = true; }
    let akt = false, ziel = null; if(p.cd<=0 && nt>0.6 && Math.random()<dt*1.3*L.lust) for(const o of this.lebende()) if(o!==p){ const ex = o.pos.x-p.pos.x, ez = o.pos.z-p.pos.z, e = hyp(ex,ez); if(e<1.8 && (hyp(o.pos.x,o.pos.z)>d-0.3 || Math.random()<0.3)){ akt = true; ziel = { x:ex/e, z:ez/e }; break; } }
    const dx = (A.x??0)-p.pos.x, dz = (A.z??0)-p.pos.z, e = hyp(dx,dz), k = e<0.25 ? 0 : Math.min(1,e/1.2); return { x:e ? dx/e*k : 0, z:e ? dz/e*k : 0, sprung, duck, aktion:akt, ziel };
  }
  // ----- Anzeige -----
  optik(dt){
    this.weltTick(dt); const t = this.t; for(const b of this.balken){ const o = b.o, f = b.ist==='tief' ? BLAU : ORANGE, auf = weich(b.t/1.2); o.g.position.y = b.y+(1-auf)*4; o.g.rotation.y = b.a; o.stab.material = b.ist==='tief' ? this.bm.tief : this.bm.hoch; if(b.art==='wechsel' && b.w<0.8) o.stab.material = Math.sin(t*30)>0 ? this.bm.tief : this.bm.hoch; o.sp.position.y = 0.05; o.sp.material.uniforms.f.value.set(f); o.sp.material.uniforms.s.value = auf*(0.7+b.k); o.sp.scale.set(1,1,b.dir>0 ? 1 : -1); o.sp.rotation.y = b.a; }
    const w = this.bruch<WARN && this.bruch>0, weg = this.bruch<=0; this._wegT = weg ? (this._wegT||0)+dt : 0; for(const m of this.seg){ const i = m.userData.i; m.material.emissiveIntensity = w ? 0.7+0.7*Math.sin(t*16+i) : 0; if(weg){ const s = Math.max(0,this._wegT-(i*7%24)*0.02); m.position.y = -9*s*s; m.rotation.x = s*0.5; m.visible = s<1.8; } }
    const me = this._me(), an = me?.alive && this.phase==='play'; this.koennen('d',an ? 'Schubsen' : null,1-Math.max(0,me?.cd||0)/CD,'Linksklick'); this.koennen('u',an ? 'Ducken' : null,1,'Shift',ORANGE);
  }
}
