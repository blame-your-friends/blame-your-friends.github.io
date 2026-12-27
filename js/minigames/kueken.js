// Minispiel „Kükenklau“ (alle gegen alle, 2–8 Spieler, Idee von Claude): Küken laufen einem im Gänsemarsch nach, wenn man sie berührt. Im eigenen Nest zählen sie.
// Aus fremden Nestern darf man klauen. Wer angerempelt wird, verliert seine ganze Reihe. Der wilde Hahn rennt dazwischen und jagt den mit der längsten Reihe.
import * as THREE from 'three';
import { Basis, klemm, hyp, winkel, rundGrenze } from './basis.js';
import { V, rnd, pick, TAU, neon, stoff, teil, fuege, mat4, plattformRund, bodenkarte, schild } from './kulisse.js';
import { weltBau, kacheln, Sammler } from './welt.js';

export const INFO = {
  id:'kueken', name:'Kükenklau', kategorie:'Alle gegen alle', spieler:[2,8], ort:'Schwebender Hühnerhof', akzent:'#ffe14a', musik:'kueken', karten:['turbo','kopf','flummi'],
  regeln:'Fang Küken und führ sie in dein Nest. Aus fremden Nestern darfst du klauen!',
  tempo:7, sprung:8, schwer:22, ausscheiden:false, finale:false, keinFall:true, tod:-1e9, geist:null, neigung:0.55, sicht:62, zoom:{ start:10, max:24 }, flug:{ r:28, h:17 }, staub:'#f0ffd0',
  tasten:{ d:'Rempeln' , D:'REMPELN' }, hilfe:'WASD: Laufen · Linksklick: Rempeln · Leertaste: Springen', rundenText:'Am Ende zählt nur, was im Nest sitzt.',
  anleitung:[ { title:'Küken führen', text:'Berühr ein Küken, dann läuft es dir nach. Höchstens sechs auf einmal.' }, { title:'Nest', text:'Lauf durch dein Nest in deiner Farbe, dann sind sie sicher. Fast sicher.' }, { title:'Klauen', text:'Stell dich in ein fremdes Nest und hol dir die Küken heraus.' } ],
};
const R = 17.5, NR = 13.6, NW = 1.85, ZEIT = 60, MAX = 6, CD = 1.5;

export class ChickThief extends Basis {
  constructor(o){ super(o, INFO); this.R = R; this.kk = []; this.ballen = []; this._welt(); }
  _welt(){
    weltBau(this, { welt:'inseln', farben:['#ffe14a','#ff9a5a','#6dff8a'], nebel:'#8ac0ff', dichte:0.0018, himmel:{ oben:'#2f6ae0', mitte:'#8ac8ff', glut:'#fff2c0', unten:'#b0dcff', sterne:0, wolken:'#ffffff', glutH:4 }, licht:{ oben:'#ffffff', unten:'#9ab070', hemi:1.45, sonne:'#fff2d0', stark:2.7, bereich:23, von:[-13,27,11] } });
    const karte = bodenkarte({ grund:'#6fce5a', grund2:'#54b84e', linie:'rgba(255,255,255,.07)', akzent:'#c8f08a', male:(g,W)=>{ const c = W/2; g.save(); g.translate(c,c); for(let i=0;i<260;i++){ const a = i*2.4, r = Math.sqrt(i/260)*c*0.94; g.fillStyle = ['rgba(255,255,255,.75)','rgba(255,225,90,.8)','rgba(40,130,50,.35)','rgba(200,255,150,.35)'][i%4]; const x = Math.cos(a)*r, y = Math.sin(a)*r; if(i%4<2) for(let k=0;k<5;k++){ g.beginPath(); g.arc(x+Math.cos(k*1.256)*3.2,y+Math.sin(k*1.256)*3.2,2.2,0,TAU); g.fill(); } else { g.beginPath(); g.ellipse(x,y,9,3,a,0,TAU); g.fill(); } } g.strokeStyle = 'rgba(214,170,110,.75)'; g.lineWidth = W*0.05; g.beginPath(); g.arc(0,0,c*0.3,0,TAU); g.stroke(); g.restore(); } });
    this.world.add(plattformRund(R+0.7,{ matt:true, karte, licht:'#ffe14a', licht2:'#ff9a5a', rand:'#a8693e', dick:2.2, glut:0.25 }));
    const S = new Sammler(); for(let i=0;i<44;i++){ const a = i/44*TAU, x = Math.cos(a)*(R+0.62), z = Math.sin(a)*(R+0.62); S.kiste(x,0,z,0.26,1.15,0.2,'#fff8ec',0.07,-a+Math.PI/2); } for(const y of [0.42,0.86]) S.geo(new THREE.TorusGeometry(R+0.62,0.075,6,120).rotateX(Math.PI/2),'#fff8ec',mat4(0,y,0)); S.rohr(0,-7,0,7,4.8,'#8a5a3a',14.5,18).rohr(0,-13,0,2,6,'#6a4530',7,12);
    // Hühnerhaus draußen am Rand
    S.kiste(0,0,-R-4.2,6,3.2,4,'#ff6a5a',0.15).kiste(0,3.1,-R-4.2,6.8,0.4,4.8,'#fff8ec',0.12).geo(new THREE.CylinderGeometry(0.1,3.4,2,4,1).rotateY(Math.PI/4).scale(1.35,1,0.95),'#e04a4a',mat4(0,4.5,-R-4.2)).kiste(0,0.1,-R-2.15,1.4,1.9,0.12,'#5a2a2a',0.08).glut(new THREE.CircleGeometry(0.5,24),'#ffe9a0',mat4(-1.9,2,-R-2.16),1.5).glut(new THREE.CircleGeometry(0.5,24),'#ffe9a0',mat4(1.9,2,-R-2.16),1.5).rohr(0,-1.5,-R-4.2,4.6,1.5,'#6fce5a',4.9,28); this.world.add(S.netz());
    // Küken: ein Netz für alle, die goldenen ein zweites
    const kg = (a,b)=>fuege([ teil(new THREE.SphereGeometry(0.3,16,12).scale(1,0.92,1.12),a,mat4(0,0.32,0)), teil(new THREE.SphereGeometry(0.22,16,12),a,mat4(0,0.66,0.16)), teil(new THREE.ConeGeometry(0.075,0.18,8).rotateX(Math.PI/2),'#ff8a1e',mat4(0,0.64,0.42)), ...[-1,1].flatMap(s=>[ teil(new THREE.SphereGeometry(0.04,8,6),'#1a1426',mat4(s*0.115,0.71,0.335)), teil(new THREE.SphereGeometry(0.17,10,8).scale(0.4,0.75,1),b,mat4(s*0.28,0.36,-0.02,0,0,s*0.3)), teil(new THREE.CylinderGeometry(0.025,0.025,0.14,6),'#ff8a1e',mat4(s*0.1,0.06,0)), teil(new THREE.SphereGeometry(0.07,8,6).scale(1,0.35,1.5),'#ff8a1e',mat4(s*0.1,0.02,0.05)) ]), teil(new THREE.ConeGeometry(0.05,0.15,6),b,mat4(0,0.92,0.12,-0.3)), teil(new THREE.ConeGeometry(0.1,0.22,8).rotateX(-1.9),b,mat4(0,0.42,-0.36)) ]);
    this.kn = kacheln(48,kg('#ffe23f','#ffc21e'),new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.6, emissive:'#ffb000', emissiveIntensity:0.12 })); this.gn = kacheln(6,kg('#ffc62a','#ff9a00'),new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.18, metalness:0.75, emissive:'#ff9a00', emissiveIntensity:0.6 })); for(const m of [this.kn,this.gn]){ m.castShadow = true; m.count = 0; this.buehne.add(m); }
    // Der Hahn
    const H = this.hahnO = new THREE.Group(); H.add(new THREE.Mesh(fuege([ teil(new THREE.SphereGeometry(0.62,20,14).scale(0.86,0.9,1.15),'#ffffff',mat4(0,0.95,0)), teil(new THREE.SphereGeometry(0.36,18,12),'#ffffff',mat4(0,1.72,0.42)), teil(new THREE.CylinderGeometry(0.28,0.42,0.7,16),'#ffffff',mat4(0,1.35,0.32,0.35)), teil(new THREE.ConeGeometry(0.13,0.36,10).rotateX(Math.PI/2),'#ffa51e',mat4(0,1.68,0.86)), ...[0,1,2].map(i=>teil(new THREE.SphereGeometry(0.14,10,8).scale(0.5,1.1,1),'#ff2f4a',mat4(0,2.1-Math.abs(i-1)*0.06,0.26+i*0.17))), teil(new THREE.SphereGeometry(0.12,10,8).scale(0.6,1.3,0.7),'#ff2f4a',mat4(0,1.45,0.76)), ...[-1,1].flatMap(s=>[ teil(new THREE.SphereGeometry(0.06,8,6),'#1a1426',mat4(s*0.2,1.8,0.68)), teil(new THREE.BoxGeometry(0.2,0.05,0.06),'#1a1426',mat4(s*0.2,1.9,0.7,0,0,s*-0.45)), teil(new THREE.SphereGeometry(0.42,14,10).scale(0.3,0.7,1),'#dfe6ff',mat4(s*0.56,1.0,-0.05)), teil(new THREE.CylinderGeometry(0.05,0.05,0.5,8),'#ffa51e',mat4(s*0.22,0.24,0)), teil(new THREE.BoxGeometry(0.2,0.05,0.34),'#ffa51e',mat4(s*0.22,0.03,0.08)) ]), ...['#ff5fa8','#4fb0ff','#ffd23f','#6dff8a'].map((f,i)=>teil(new THREE.TorusGeometry(0.42,0.07,8,16,2.2),f,mat4((i-1.5)*0.12,1.35+i%2*0.1,-0.72,0,Math.PI/2,0.4))) ]),stoff('#ffffff',{ vertexColors:true, roughness:0.5 }))); H.children[0].castShadow = true; H.scale.setScalar(1.25); this.hr = new THREE.Mesh(new THREE.RingGeometry(0.95,1.12,40).rotateX(-Math.PI/2),neon('#ff3a4a',2,{ transparent:true, depthWrite:false })); this.hr.position.y = 0.04; H.add(this.hr); this.buehne.add(H);
  }
  statistik(){ return { heim:0, klau:0, remp:0, verloren:0 }; }
  auszeichnungen(){ return [ { title:'Glucke', stat:'heim', min:8, text:v=>`${v} Küken heimgebracht` }, { title:'Nestplünderer', stat:'klau', min:4, text:v=>`${v} Küken aus Nestern geklaut` }, { title:'Rempler', stat:'remp', min:2, text:v=>`${v} Reihen gesprengt` }, { title:'Pechvogel', stat:'verloren', min:5, text:v=>`${v} Küken verloren` } ]; }
  aufbau(n){
    this.bau?.traverse(o=>{ o.geometry?.dispose(); }); this.bau?.removeFromParent(); const S = new Sammler(), g = this.bau = new THREE.Group(); this.kk = []; this.naechst = 9; this.hahn = { x:0, z:0, w:0, s:'pause', t:12, v:0 };
    // Heuballen: jede Runde anders verteilt
    this.ballen = []; const m = 3+this.runde%2; for(let i=0;i<m;i++){ const a = i/m*TAU+this.runde*0.8, r = 6.9; this.ballen.push({ x:Math.cos(a)*r, z:Math.sin(a)*r, r:1.15, h:1.5 }); } for(const [i,b] of this.ballen.entries()){ S.rohr(b.x,0,b.z,b.r,b.h,'#f2c14e',b.r,30).rohr(b.x,b.h,b.z,b.r-0.12,0.05,'#ffdf80',b.r-0.12,30); for(const y of [0.4,1.1]) S.geo(new THREE.TorusGeometry(b.r+0.01,0.05,6,40).rotateX(Math.PI/2),'#ff6a5a',mat4(b.x,y,b.z)); for(let q=0;q<4;q++) S.geo(new THREE.TorusGeometry(b.r*(0.2+q*0.2),0.02,5,30).rotateX(Math.PI/2),'#d8a030',mat4(b.x,b.h+0.055,b.z)); }
    this.nester = Array.from({ length:n },(_,i)=>{ const a = i/n*TAU+Math.PI/2, c = this._leute?.[i]?.color; return { x:Math.cos(a)*NR, z:Math.sin(a)*NR, a, n:0 }; }); g.add(S.netz()); this.buehne.add(g);
    const zahl = 12+n*2; for(let i=0;i<zahl;i++){ const a = rnd(0,TAU), r = rnd(1,8.5); this.kk.push(this._kueken(Math.cos(a)*r,Math.sin(a)*r,i<Math.max(1,Math.round(n/3)))); }
  }
  _kueken(x, z, gold){ return { x, z, y:0, w:rnd(0,TAU), gold, s:'frei', p:null, t:rnd(0,2), v:0, h:0, vy:0, sperre:0, ph:rnd(0,6) }; }
  platz(i, n){ const N = this.nester[i]; return { x:N.x*0.8, z:N.z*0.8 }; }
  bereitgestellt(){
    this.players.forEach((p,i)=>{ const N = this.nester[i], f = p.m.color; N.p = p; p.nest = N; p.kette = []; p.spur = []; p.cd = 0; p.klauT = 0; p.n = 0; this.stand(p,p.punkte); const S = new Sammler(); for(let k=0;k<4;k++) S.geo(new THREE.TorusGeometry(NW-0.06*k,0.17,8,44).rotateX(Math.PI/2),['#c8904a','#e0ac5c','#b87e3c','#efc070'][k],mat4(Math.cos(k*2)*0.05,0.12+k*0.12,Math.sin(k*2)*0.05,k%2 ? 0.03 : -0.03,k)); S.geo(new THREE.CircleGeometry(NW,40).rotateX(-Math.PI/2),'#e8bc6a',mat4(0,0.05,0)).glut(new THREE.RingGeometry(NW+0.28,NW+0.46,56).rotateX(-Math.PI/2),f,mat4(0,0.03,0),1.8);
      const o = N.o = new THREE.Group(); o.add(S.netz()); const s = N.s = schild(1.7,0.95,'0',f); s.position.y = 2.7; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,2.3,8),stoff('#fff8ec')); st.position.set(Math.cos(N.a)*(NW+0.2),1.15,Math.sin(N.a)*(NW+0.2)); s.position.set(st.position.x,2.6,st.position.z); o.add(s,st); o.position.set(N.x,0,N.z); this.bau.add(o); });
  }
  boden(x, z, p){ let h = hyp(x,z)<R+0.9 ? 0 : -Infinity; for(const b of this.ballen) if(hyp(x-b.x,z-b.z)<b.r+0.15 && p.y>=b.h-0.5) h = b.h; return h; }
  waende(p){ for(const b of this.ballen){ if(p.y>=b.h-0.5) continue; const dx = p.pos.x-b.x, dz = p.pos.z-b.z, d = hyp(dx,dz), m = b.r+0.42; if(d<m && d>1e-4){ p.pos.x = b.x+dx/d*m; p.pos.z = b.z+dz/d*m; } } rundGrenze(p,R); }
  wert(p){ let n = 0; for(const k of this.kk) if(k.s==='nest' && k.p===p) n += k.gold ? 3 : 1; return n; }

  // ----- Ablauf -----
  _fang(p, k){ k.s = 'folgt'; k.p = p; k.sperre = 0.4; k.vy = 3.4; p.kette.push(k); if(p.m.human!=null){ this.klang.ton(900+p.kette.length*90,0.07,{ vol:0.12 }); this.zahl({ x:k.x, y:1.2, z:k.z },k.gold ? 'Gold!' : `${p.kette.length}`,k.gold ? '#ffd23f' : '#fff3b0'); } }
  _spreng(p, w){ const n = p.kette.length; if(!n) return 0; for(const [i,k] of p.kette.entries()){ k.s = 'frei'; k.p = null; k.w = w+rnd(-1.4,1.4); k.v = rnd(5,9); k.vy = rnd(3,6); k.sperre = 0.7; k.t = rnd(0.6,1.2); } p.kette = []; p.stats.verloren += n; if(p.m.human!=null) this.banner('Küken weg!','',800,'#ff9a8b'); this.klang.schlecht(); return n; }
  aktion(p){
    if(p.cd>0) return false; p.cd = CD; p.armT = 0.3; const x = Math.sin(p.face), z = Math.cos(p.face); p.vel.x += x*7; p.vel.z += z*7; p.remT = 0.24; p.traf = null; this.klang.wusch(); this.effekt.hauch({ x:p.pos.x, y:p.y+0.8, z:p.pos.z },p.m.color,4,{ gross:0.7, add:0.6, leben:0.3 });
  }
  immer(dt){
    for(const p of this.players){ p.cd -= dt; if(p.remT>0 && this.phase==='play'){ p.remT -= dt; for(const o of this.players){ if(o===p || o===p.traf || Math.abs(o.y-p.y)>1.3) continue; const dx = o.pos.x-p.pos.x, dz = o.pos.z-p.pos.z, d = hyp(dx,dz)||1e-3; if(d>1.35 || (dx*Math.sin(p.face)+dz*Math.cos(p.face))/d<0.1) continue; p.traf = o; this.stoss(o,dx/d*11,dz/d*11,4,0.55); this.klang.treffer(0.6); this.effekt.funken({ x:o.pos.x, y:o.y+1, z:o.pos.z },['#fff3b0','#ffffff',p.m.color],16,{ v:5, hoch:4 }); if(this._spreng(o,Math.atan2(dx,dz))){ p.stats.remp++; this.feed(`${p.m.name} rempelt ${o.m.name} an`,p.m.color); } if(o.m.human!=null || p.m.human===0) this.ruettel(0.45); } }
      // Spur für den Gänsemarsch
      const s = p.spur, l = s[0]; if(!l || hyp(l.x-p.pos.x,l.z-p.pos.z)>0.22){ s.unshift({ x:p.pos.x, z:p.pos.z }); if(s.length>40) s.pop(); } }
    this._hahn(dt);
    for(const k of this.kk){
      k.sperre -= dt; k.vy -= 18*dt; k.h += k.vy*dt; if(k.h<=0){ k.h = 0; k.vy = 0; } let zx = null, zz = 0, v = 0;
      if(k.s==='folgt'){ const p = k.p, i = p.kette.indexOf(k), q = p.spur[Math.min(p.spur.length-1,3+i*3)] || { x:p.pos.x, z:p.pos.z }; zx = q.x; zz = q.z; v = Math.min(15,hyp(q.x-k.x,q.z-k.z)*9); if(k.h===0 && v>2 && Math.random()<dt*6) k.vy = 2.2; }
      else if(k.s==='nest'){ const N = k.p.nest, a = k.ph+k.i*2.4, r = Math.sqrt((k.i%14+0.5)/14)*(NW-0.45); zx = N.x+Math.cos(a)*r; zz = N.z+Math.sin(a)*r; v = Math.min(9,hyp(zx-k.x,zz-k.z)*7); if(k.h===0 && Math.random()<dt*0.7) k.vy = 2.4; }
      else { k.t -= dt; if(k.v>2.6) k.v -= dt*9; else if(k.t<=0){ k.t = rnd(0.6,2.2); k.v = Math.random()<0.3 ? 0 : rnd(0.8,1.9); k.w += rnd(-1.6,1.6); } let fx = 0, fz = 0; for(const p of this.players){ const dx = k.x-p.pos.x, dz = k.z-p.pos.z, d = hyp(dx,dz); if(d<2.6 && d>0.01 && k.sperre<=0){ fx += dx/d*(2.6-d); fz += dz/d*(2.6-d); } } if(fx || fz){ k.w = Math.atan2(fx,fz); k.v = Math.max(k.v,k.gold ? 4.9 : 2.7); if(k.h===0) k.vy = 1.6; } const r = hyp(k.x,k.z); if(r>10.6) k.w = Math.atan2(-k.x,-k.z)+rnd(-0.5,0.5); k.x += Math.sin(k.w)*k.v*dt; k.z += Math.cos(k.w)*k.v*dt; k.face = k.w; }
      if(zx!=null){ const dx = zx-k.x, dz = zz-k.z, d = hyp(dx,dz); if(d>0.06){ const s = Math.min(d,v*dt); k.x += dx/d*s; k.z += dz/d*s; if(d>0.15) k.face = Math.atan2(dx,dz); } }
      if(k.s!=='nest'){ for(const b of this.ballen){ const dx = k.x-b.x, dz = k.z-b.z, d = hyp(dx,dz), m = b.r+0.3; if(d<m && d>1e-4){ k.x = b.x+dx/d*m; k.z = b.z+dz/d*m; } } const r = hyp(k.x,k.z); if(r>R-0.4){ k.x *= (R-0.4)/r; k.z *= (R-0.4)/r; } }
      k.a = (k.a??k.face??0)+winkel((k.face??0)-(k.a??0))*Math.min(1,dt*12);
    }
  }
  _hahn(dt){
    const h = this.hahn; if(this.phase!=='play') return; h.t -= dt; const lang = this.players.reduce((a,p)=>p.kette.length>a.kette.length ? p : a);
    if(h.s==='pause'){ if(h.t<=0){ h.s = 'droht'; h.t = 1.3; h.z = lang.kette.length ? lang : pick(this.players); const a = Math.atan2(-h.z.pos.z,-h.z.pos.x); h.x = Math.cos(a)*(R-1); h.z0 = 0; h.zz = 0; h.zp = Math.sin(a)*(R-1); h.pz = h.zp; h.w = Math.atan2(h.z.pos.x-h.x,h.z.pos.z-h.pz); this.klang.alarm(); this.banner('Der Hahn kommt!','',900,'#ff9a8b'); } return; }
    const p = h.z, w = Math.atan2(p.pos.x-h.x,p.pos.z-h.pz); if(h.s==='droht'){ h.w += winkel(w-h.w)*Math.min(1,dt*8); if(h.t<=0){ h.s = 'jagt'; h.t = 4.2; h.v = 3; } return; }
    if(h.s==='jagt'){ h.v = Math.min(8.6,h.v+dt*7); h.w += klemm(winkel(w-h.w),-2.3*dt,2.3*dt); if(h.t<=0){ h.s = 'weg'; h.t = 3; } } else { h.v = 8; if(hyp(h.x,h.pz)>R-0.5 || h.t<=0){ h.s = 'pause'; h.t = rnd(7,11); return; } }
    h.x += Math.sin(h.w)*h.v*dt; h.pz += Math.cos(h.w)*h.v*dt; for(const b of this.ballen){ const dx = h.x-b.x, dz = h.pz-b.z, d = hyp(dx,dz), m = b.r+0.7; if(d<m && d>1e-4){ h.x = b.x+dx/d*m; h.pz = b.z+dz/d*m; } } const r = hyp(h.x,h.pz); if(r>R-0.3){ if(h.s==='weg'){ h.s = 'pause'; h.t = rnd(7,11); return; } h.x *= (R-0.3)/r; h.pz *= (R-0.3)/r; }
    if(h.s==='jagt') for(const o of this.players){ const dx = o.pos.x-h.x, dz = o.pos.z-h.pz, d = hyp(dx,dz)||1; if(d<1.35 && o.y<1.6){ this.stoss(o,dx/d*13,dz/d*13,6.5,0.7); this._spreng(o,Math.atan2(dx,dz)); this.klang.treffer(0.9); this.klang.boing(); this.effekt.funken({ x:o.pos.x, y:1, z:o.pos.z },['#ffffff','#ff5a6a'],24,{ v:6, hoch:6 }); this.ruettel(o.m.human!=null ? 0.8 : 0.2,o); h.s = 'weg'; h.t = 3; this.feed(`Der Hahn erwischt ${o.m.name}`,'#ff6a7a'); break; } }
  }
  regie(dt){
    for(const p of this.players){
      if(p.stun<=0 && p.kette.length<MAX) for(const k of this.kk) if(k.s==='frei' && k.sperre<=0 && hyp(k.x-p.pos.x,k.z-p.pos.z)<1.05 && p.y<1.4 && p.kette.length<MAX) this._fang(p,k);
      const N = p.nest; if(p.kette.length && hyp(N.x-p.pos.x,N.z-p.pos.z)<NW+0.35){ let w = 0; for(const k of p.kette){ k.s = 'nest'; k.i = this.kk.filter(q=>q.s==='nest' && q.p===p && q!==k).length; k.vy = 4.5; w += k.gold ? 3 : 1; } p.stats.heim += p.kette.length; p.kette = []; this.klang.muenze(Math.min(7,w)); this.effekt.funken({ x:N.x, y:0.8, z:N.z },['#ffe14a','#ffffff',p.m.color],10+w*4,{ v:4, hoch:6 }); this.effekt.welle({ x:N.x, y:0.06, z:N.z },p.m.color,3); if(p.m.human!=null) this.zahl({ x:N.x, y:2.4, z:N.z },'+'+w,'#ffe14a'); }
      // Klauen: im fremden Nest alle 0,45 s ein Küken
      let in_ = null; for(const M of this.nester) if(M.p && M.p!==p && hyp(M.x-p.pos.x,M.z-p.pos.z)<NW+0.1) in_ = M; if(in_ && p.stun<=0 && p.kette.length<MAX && this.wert(in_.p)){ p.klauT += dt; if(p.klauT>0.45){ p.klauT = 0; const l = this.kk.filter(k=>k.s==='nest' && k.p===in_.p), k = l.find(k=>k.gold) || l[l.length-1]; if(k){ this._fang(p,k); p.stats.klau++; if(in_.p.m.human!=null && !(in_.p.warnT>this.t)){ in_.p.warnT = this.t+4; this.banner(`${p.m.name} beklaut dich!`,'',1000,'#ff9a8b'); this.klang.alarm(); } if(!(p.feedT>this.t)){ p.feedT = this.t+5; this.feed(`${p.m.name} plündert das Nest von ${in_.p.m.name}`,p.m.color); } } } } else p.klauT = 0;
    }
    this.naechst -= dt; const frei = this.kk.filter(k=>k.s==='frei').length; if(this.naechst<=0 && this.kk.length<44){ this.naechst = frei<4 ? 2 : 5; const a = rnd(0,TAU), k = this._kueken(Math.cos(a)*2,Math.sin(a)*2,Math.random()<0.16 && this.kk.filter(k=>k.gold).length<6); k.h = 7; k.sperre = 0.7; this.kk.push(k); }
    for(const p of this.players){ p.n = this.wert(p); this.stand(p,p.n); } if(this.spiel>=ZEIT){ const m = Math.max(...this.players.map(p=>p.n)); this.rundeVorbei(this.players.filter(p=>p.n===m && m>0)); }
  }
  rundenPunkte(p){ return p.n ? this.players.filter(o=>o!==p && o.n<p.n).length : 0; }
  rundeText(w){ return [w.length===1 ? w[0].m.name : 'Gleichstand', w[0] ? `hat ${w[0].n} Küken im Nest`.replace('hat',w.length===1 ? 'hat' : 'je') : 'Alle Nester sind leer']; }
  statusText(me){ if(!me) return ''; const n = me.kette.length; return n>=MAX ? ['Voll! Ab ins Nest!',true] : n ? `${n===1 ? 'Ein Küken folgt' : n+' Küken folgen'} dir. Bring ${n===1 ? 'es' : 'sie'} heim!` : ZEIT-this.spiel<15 ? 'Letzte Chance: Klau aus fremden Nestern!' : 'Fang Küken!'; }
  spannung(){ return klemm(this.spiel/ZEIT,0,1); }

  // ----- Bots -----
  bot(p, dt){
    const A = p.ai, L = this.level, n = p.kette.length, rest = ZEIT-this.spiel; A.t -= dt; let akt = false, ziel = null;
    if(A.t<=0 || !A.z){ A.t = L.denk*rnd(0.6,1.3)+0.12; A.voll ??= Math.floor(rnd(2,5)); const N = p.nest, heim = hyp(N.x-p.pos.x,N.z-p.pos.z); let z = null;
      if(n>=A.voll || n && rest<heim/6+2.5){ z = { x:N.x, z:N.z, k:'heim' }; } else { let b = 1e9; for(const k of this.kk){ if(k.s!=='frei' || k.sperre>0.3) continue; const s = hyp(k.x-p.pos.x,k.z-p.pos.z)*(k.gold ? 0.55 : 1)+rnd(0,2)*L.fehler*3; if(s<b){ b = s; z = { x:k.x, z:k.z, q:k, k:'k' }; } } for(const M of this.nester){ if(M.p===p) continue; const w = this.wert(M.p); if(w<3) continue; const s = hyp(M.x-p.pos.x,M.z-p.pos.z)*0.9+(hyp(M.p.pos.x-M.x,M.p.pos.z-M.z)<4 ? 5 : 0)-w*0.45+(rest<25 ? -3 : 2.5); if(s<b){ b = s; z = { x:M.x, z:M.z, k:'klau' }; } } for(const o of this.players) if(o!==p && o.kette.length>=2 && o.stun<=0){ const s = 2+hyp(o.pos.x-p.pos.x,o.pos.z-p.pos.z)*1.5-o.kette.length*0.9*L.lust; if(s<b){ b = s; z = { k:'j', o }; } } }
      if(A.z?.k==='heim' && n===0) A.voll = null; A.z = z || { x:0, z:0, k:'mitte' }; A.voll ??= Math.floor(rnd(2,5)); }
    const z = A.z; let tx = z.o ? z.o.pos.x+z.o.vel.x*0.2 : z.q ? z.q.x : z.x, tz = z.o ? z.o.pos.z+z.o.vel.z*0.2 : z.q ? z.q.z : z.z; let dx = tx-p.pos.x, dz = tz-p.pos.z; const d = hyp(dx,dz)||1; dx /= d; dz /= d;
    if(p.cd<=0) for(const o of this.players){ if(o===p || o.stun>0) continue; const ex = o.pos.x-p.pos.x, ez = o.pos.z-p.pos.z, e = hyp(ex,ez)||1; if(e<2.1 && Math.random()<dt*(o.kette.length>1 ? 1.5 : this._inNest(o,p) ? 4 : 0.2)*L.lust){ akt = true; ziel = { x:ex/e, z:ez/e }; break; } }
    const h = this.hahn; if(h.s==='jagt' || h.s==='droht'){ const ex = p.pos.x-h.x, ez = p.pos.z-h.pz, e = hyp(ex,ez)||1; if(e<4.5){ dx = dx*0.4+ex/e; dz = dz*0.4+ez/e; } }
    for(const b of this.ballen){ const ex = b.x-p.pos.x, ez = b.z-p.pos.z, e = hyp(ex,ez)||1; if(e<b.r+1.5 && (ex*dx+ez*dz)/e>0.4 && hyp(tx-b.x,tz-b.z)>b.r+0.6){ const s = ex*dz-ez*dx>0 ? -1 : 1; dx += -ez/e*s*-1.1; dz += ex/e*s*-1.1; } } const l = Math.max(1,hyp(dx,dz)); return { x:dx/l, z:dz/l, aktion:akt, ziel };
  }
  _inNest(o, p){ return hyp(o.pos.x-p.nest.x,o.pos.z-p.nest.z)<NW+0.6; }

  // ----- Anzeige -----
  optik(dt){
    this.weltTick(dt); const t = this.t, M = this._M ||= new THREE.Matrix4(), Q = this._Q ||= new THREE.Quaternion(), E = this._E ||= new THREE.Euler(), P = this._P ||= V(), S = this._S ||= V(); let a = 0, b = 0;
    for(const k of this.kk){ const g = k.gold, wa = k.h===0 ? Math.sin(t*13+k.ph)*0.12 : 0; E.set(k.h>0 ? -0.25 : 0,k.a||0,wa*(k.s==='frei' && k.v<0.2 ? 0 : 1)); Q.setFromEuler(E); const s = g ? 1.35 : 1.05; S.set(s,s*(k.h>0 ? 1.1 : 1+Math.abs(wa)*0.3),s); const y = k.h+(k.s==='nest' ? 0.24 : 0); M.compose(P.set(k.x,y,k.z),Q,S); if(g){ if(b<6) this.gn.setMatrixAt(b++,M); if(Math.random()<dt*5) this.effekt.funken({ x:k.x, y:y+0.7, z:k.z },['#fff3b0','#ffd23f'],1,{ v:1, hoch:2, gross:0.12 }); } else if(a<48) this.kn.setMatrixAt(a++,M); }
    this.kn.count = a; this.gn.count = b; this.kn.instanceMatrix.needsUpdate = this.gn.instanceMatrix.needsUpdate = true;
    const h = this.hahn, H = this.hahnO; H.visible = h.s!=='pause' && this.phase!=='over'; if(H.visible){ H.position.set(h.x,h.s==='droht' ? Math.abs(Math.sin(t*10))*0.35 : Math.abs(Math.sin(t*16))*0.18,h.pz); H.rotation.set(h.s==='jagt' ? 0.25 : -0.1,h.w,Math.sin(t*16)*0.08); this.hr.material.opacity = h.s==='droht' ? 0.5+0.5*Math.sin(t*20) : 0.8; if(h.s==='jagt' && Math.random()<dt*18) this.effekt.hauch({ x:h.x, y:0.2, z:h.pz },'#f0ffd0',1,{ gross:0.8, hoch:1 }); }
    for(const N of this.nester) if(N.s && N.p){ N.s.userData.set(String(N.p.n||0),N.p.m.color); if(this._cam) N.s.quaternion.copy(this._cam.quaternion); }
    const me = this._me(), an = me && this.phase==='play'; this.koennen('r',an ? 'Rempeln' : null,1-Math.max(0,me?.cd||0)/CD,'Linksklick'); this.uhr(this.phase==='play' ? ZEIT-this.spiel : null,ZEIT); this.rand(an && h.s!=='pause' && h.z===me && h.s!=='weg' ? 0.6 : 0,'#ff3a4a');
  }
}
