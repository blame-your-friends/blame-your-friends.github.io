// Minispiel „Beachvolleyball“ (zwei Teams, 2–8 Spieler, gedacht als 2 gegen 2): höchstens drei Kontakte, dann muss der Ball über das Netz.
// Wohin der Körper zeigt, entscheidet (Jan, 29.12.2026): zum Mitspieler oder ins eigene Feld ist es ein Pass, zum Netz geht der Ball hinüber, dort genau zum Zielkreuz der Kamera.
// Beim Aufschlag schiebt die Maus das Kreuz direkt über das Feld der Gegner, die Kamera steht dabei still. Kein Schmettern, die Leertaste ist ein normaler Sprung.
// Rechtsklick hechtet und rettet den Ball. Der Ring zeigt, wo der Ball landet.
import * as THREE from 'three';
import { Basis, klemm, hyp } from './basis.js';
import { V, rnd, pick, TAU, neon, stoff, klotz, leinwand, teil, fuege, mat4 } from './kulisse.js';
import { weltBau, Sammler } from './welt.js';
import { eingabe } from './netz.js';
import { istTouch } from './neu.js';
import { mitTeams, leibchen, TEAM } from './teams.js';

export const INFO = {
  id:'volleyball', name:'Beachvolleyball', kategorie:'2 gegen 2', spieler:[2,8], ort:'Sonnenstrand', akzent:'#ffcf4a', musik:'volleyball',
  regeln:'Der Ball darf nicht in euren Sand fallen. Fünf Punkte gewinnen die Runde.',
  tempo:7.4, sprung:9.6, schwer:23, keinFall:true, tod:-1e9, geist:null, neigung:0.36, sicht:64, zoom:{ start:8.5, max:20 }, flug:{ r:22, h:12, blick:1 }, staub:'#ffe2a8',
  figurZielt:true, zweiDreh:true, tasten:{ d:'Schlagen', D:'SCHLAG', b:'Hechten', B:'HECHT' }, hilfe:'Laufen: WASD · Schlagen: Linksklick, dorthin, wo dein Körper hinzeigt · Hechten: Rechtsklick · Springen: Leertaste', rundenText:'Fünf Punkte gewinnen die Runde.',
  anleitung:[ { title:'Lauf in den Ring', text:'Der Ring zeigt, wo der Ball landet. Klick, sobald er über dir ist.' }, { title:'Passen', text:'Dein Körper zeigt zum Mitspieler: Der Ball fliegt zu ihm. Er zeigt zum Netz: Der Ball fliegt hinüber zum roten Kreuz. Höchstens drei Kontakte.' }, { title:'Aufschlag', text:'Schieb das rote Kreuz mit der Maus dorthin, wo der Ball landen soll, dann klick.' }, { title:'Hechten', text:'Rechtsklick: Du springst in Laufrichtung und rettest den Ball.' } ],
};
const X = 9.2, Z = 5.2, NH = 2.55, RB = 0.46, GR = 13, ZIEL = 5;   // Satz bis 5, ohne Uhr (Wunsch von Jan, 28.12.2026)

export class BeachVolley extends mitTeams(Basis) {
  constructor(o){ super(o, INFO); this.R = X+2; this._welt(); }
  mitte(){ return { x:0, y:1, z:0, r:11 }; }
  kameraGrenze(p){ p.y = Math.max(p.y,0.7); }
  _welt(){
    weltBau(this, { welt:'strand', farben:['#ffcf4a',TEAM[0].f,TEAM[1].f], nebel:'#9ad8f0', dichte:0.0022, himmel:{ oben:'#2f8ae8', mitte:'#7ac8ff', glut:'#ffe8c0', unten:'#8ad8f0', glutH:5, sterne:0, wolken:'#ffffff', sonne:{ d:[-0.5,0.5,-1], r:0.09, farbe:'#fff6d8' } }, licht:{ oben:'#f4fbff', unten:'#d8b070', hemi:1.35, sonne:'#fff0d0', stark:2.6, bereich:20, von:[-10,24,8], gegen1:'#ffd890', gegen2:'#8ae0ff' } });
    const sand = leinwand(1024,640,(g,W,H)=>{ g.fillStyle = '#e4bd78'; g.fillRect(0,0,W,H); for(let i=0;i<9000;i++){ g.fillStyle = `rgba(${Math.random()<0.5 ? '255,236,190' : '150,104,50'},${0.05+Math.random()*0.1})`; g.fillRect(Math.random()*W,Math.random()*H,2+Math.random()*5,2); } for(let i=0;i<70;i++){ g.strokeStyle = 'rgba(160,110,60,.13)'; g.lineWidth = 3; g.beginPath(); const x = Math.random()*W, y = Math.random()*H; g.ellipse(x,y,20+Math.random()*30,8,Math.random()*3,0,Math.PI); g.stroke(); } const s = W/(2*(X+3.4)), cx = W/2, cy = H/2; for(const t of [0,1]){ g.fillStyle = TEAM[t].f; g.globalAlpha = 0.17; g.fillRect(t ? cx : cx-X*s,cy-Z*s,X*s,Z*2*s); g.globalAlpha = 1; g.strokeStyle = TEAM[t].d; g.lineWidth = 8; g.strokeRect(t ? cx : cx-X*s,cy-Z*s,X*s,Z*2*s); } });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(2*(X+3.4),2*(X+3.4)*0.625).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:sand, roughness:0.95 })); b.position.y = 0.02; b.receiveShadow = true; this.world.add(b); const S = new Sammler(), D = (X+3.4)*0.625; S.geo(new THREE.CylinderGeometry(19,24,2.4,56),'#e4bd78',mat4(0,-1.24,0));
    for(const q of [-1,1]){ S.rohr(0,0,q*(Z+0.75),0.11,3.1,'#ffffff',0.1,16).geo(new THREE.CylinderGeometry(0.21,0.21,1.7,18),'#ff7a5a',mat4(0,0.95,q*(Z+0.75))).geo(new THREE.SphereGeometry(0.17,16,12),'#ffd23f',mat4(0,3.15,q*(Z+0.75))); for(const r of [-1,1]) S.geo(new THREE.CylinderGeometry(0.025,0.025,3.6,6),'#fff4d8',mat4(r*1.25,1.4,q*(Z+0.95),0,0,r*0.72)); }
    // Rundherum: Schirme, Liegen, Palmen, Kühlbox, Surfbretter
    [[-9,-9.2,'#ff5a7a'],[-3.6,-9.8,'#4fd8ff'],[3.8,-9.6,'#ffd23f'],[9.4,-9,'#8a6aff'],[-7,10.4,'#7cff9b'],[7,10.6,'#ff9a3a']].forEach(([x,z,f],i)=>{ S.rohr(x,0,z,0.06,2.9,'#fff4e0',0.05,8); for(let k=0;k<8;k++) S.geo(new THREE.ConeGeometry(1.9,0.75,3,1,true,k/8*TAU,TAU/8),k%2 ? '#ffffff' : f,mat4(x,2.85,z)); S.kiste(x+1.3,0.25,z+0.4,0.85,0.14,2.1,f,0.1,0.15).kiste(x+1.45,0.3,z-0.65,0.85,0.12,0.8,'#ffffff',0.1,0.15); for(const q of [-0.3,0.3]) S.rohr(x+1.3+q,0,z+1.1,0.04,0.3,'#ffffff').rohr(x+1.3+q,0,z-0.2,0.04,0.3,'#ffffff'); });
    [[-8,-13.5],[8.2,-13.8],[-13.6,-12],[14,-11.6],[-10,13],[10.5,13.2]].forEach(([x,z],i)=>{ for(let k=0;k<7;k++) S.geo(new THREE.CylinderGeometry(0.21-k*0.012,0.25-k*0.012,0.85,10),k%2 ? '#a8784a' : '#b88654',mat4(x+k*k*0.03*(x>0 ? -1 : 1),0.4+k*0.8,z)); const tx = x+36*0.03*(x>0 ? -1 : 1); for(let k=0;k<8;k++){ const a = k/8*TAU+i; S.geo(new THREE.SphereGeometry(1,10,6).scale(1.5,0.07,0.36).translate(1.35,0,0),k%2 ? '#2fae5a' : '#3ac46a',mat4(tx,5.9,z,0,a,-0.42)); } for(let k=0;k<3;k++) S.geo(new THREE.SphereGeometry(0.2,12,8),'#8a5a30',mat4(tx+Math.cos(k*2.1)*0.25,5.65,z+Math.sin(k*2.1)*0.25)); });
    for(let i=0;i<4;i++) S.geo(new THREE.SphereGeometry(1,18,10).scale(0.38,1.45,0.09),['#ff5a9a','#4fd8ff','#ffd23f','#7a6aff'][i],mat4(-1.6+i*1.0,1.3,-12,0.14,0,0)); S.kiste(-6.4,0,-9.4,1.1,0.7,0.7,'#4fb8ff',0.12).kiste(-6.4,0.7,-9.4,1.14,0.16,0.74,'#ffffff',0.1); this.world.add(S.netz({ roughness:0.9, metalness:0 }));
    const nt = leinwand(1024,192,(k,W,H)=>{ k.clearRect(0,0,W,H); k.strokeStyle = 'rgba(255,255,255,.95)'; k.lineWidth = 4; for(let i=0;i<=42;i++){ k.beginPath(); k.moveTo(i*W/42,0); k.lineTo(i*W/42,H); k.stroke(); } for(let i=0;i<=8;i++){ k.beginPath(); k.moveTo(0,i*H/8); k.lineTo(W,i*H/8); k.stroke(); } k.fillStyle = '#ffd23f'; k.fillRect(0,0,W,22); k.fillStyle = '#ff7a5a'; k.fillRect(0,H-18,W,18); }); this.netz_ = new THREE.Mesh(new THREE.PlaneGeometry((Z+0.75)*2,1.3,24,4).rotateY(Math.PI/2),new THREE.MeshBasicMaterial({ map:nt, transparent:true, side:THREE.DoubleSide, depthWrite:false })); this.netz_.position.y = NH-0.62; this.world.add(this.netz_);
    const bk = leinwand(512,256,(g,W,H)=>{ const F = ['#ffffff','#ffd23f','#ff6a8a','#4fb8ff']; for(let i=0;i<8;i++){ g.fillStyle = F[i%4]; g.beginPath(); g.moveTo(i*W/8,0); for(let y=0;y<=H;y+=8) g.lineTo(i*W/8+Math.sin(y/H*Math.PI*2)*18,y); for(let y=H;y>=0;y-=8) g.lineTo((i+1)*W/8+Math.sin(y/H*Math.PI*2)*18,y); g.fill(); } }); this.ball = new THREE.Mesh(new THREE.SphereGeometry(RB,28,20),new THREE.MeshStandardMaterial({ map:bk, roughness:0.4, emissive:'#ffffff', emissiveMap:bk, emissiveIntensity:0.25 })); this.ball.castShadow = true; this.buehne.add(this.ball);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.82,1,44).rotateX(-Math.PI/2),neon('#ffffff',1.5,{ transparent:true, opacity:0.95, depthWrite:false })); this._kreuz(); this.innen = new THREE.Mesh(new THREE.CircleGeometry(1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ transparent:true, opacity:0.4, depthWrite:false })); this.ring.position.y = 0.06; this.innen.position.y = 0.05; this.buehne.add(this.ring,this.innen);
  }
  /** Zielkreuz am Boden und gepunktete Flugbahn, nur für den eigenen Bildschirm */
  _kreuz(){
    this.kr = new THREE.Mesh(fuege([ teil(new THREE.RingGeometry(0.6,0.84,40).rotateX(-Math.PI/2),'#ffffff'), teil(new THREE.CircleGeometry(0.17,18).rotateX(-Math.PI/2),'#ffffff'), ...[0,1,2,3].map(i=>teil(new THREE.PlaneGeometry(0.2,0.56).rotateX(-Math.PI/2),'#ffffff',mat4(Math.sin(i*Math.PI/2)*0.7,0,Math.cos(i*Math.PI/2)*0.7,0,i*Math.PI/2,0))) ]),new THREE.MeshBasicMaterial({ color:'#ff2a1a', transparent:true, depthWrite:false, depthTest:false, toneMapped:false, fog:false })); this.kr.position.y = 0.09; this.kr.renderOrder = 6; this.kr.visible = false;
    this.bahn = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1,10,8),new THREE.MeshBasicMaterial({ color:'#ff2a1a', transparent:true, opacity:0.9, depthWrite:false, toneMapped:false, fog:false }),22); this.bahn.frustumCulled = false; this.bahn.visible = false; this.buehne.add(this.kr,this.bahn);
  }
  statistik(){ return { punkte_:0, rett:0, hecht:0 }; }
  auszeichnungen(){ return [ { title:'Punktesammler', stat:'punkte_', min:2, text:v=>`${v} Punkte gemacht` }, { title:'Hechtrolle', stat:'hecht', min:2, text:v=>`${v} Bälle im Hechten gerettet` }, { title:'Sandfloh', stat:'rett', min:6, text:v=>`${v} Bälle im Spiel gehalten` } ]; }
  aufbau(){ this.b = { x:0, y:2, z:0, vx:0, vy:0, vz:0 }; this.kon = 0; this.seite = 0; this.letzt = null; this.pause = 0; this.aufT = null; this.ballw = 0; }
  teamPlatz(t, k, von){ const s = t ? 1 : -1; return { x:s*(k%2 ? 3.4 : 6.6), z:von===1 ? 0 : (k-(von-1)/2)*Math.min(4.6,8/von), y:0, face:-s*Math.PI/2 }; }
  teamBereit(){ for(const p of this.players){ p.cd = 0; p.hau = 0; p.tk = 0; p.hecht = 0; p.hcd = 0; p.liegT = 0; leibchen(p); } if(this.phase!=='play'){ this._gab = [0,0]; this._aufschlag((this.runde+1)%2); } }
  boden(){ return 0; }
  /** Wer aufschlägt, bleibt hinter der Grundlinie */
  waende(p){ const s = p.team ? 1 : -1; p.pos.x = s*klemm(p.pos.x*s,this.auf===p ? X+0.5 : 0.55,X+2.6); p.pos.z = klemm(p.pos.z,-Z-1.6,Z+1.6); }
  /** Aufschlag: ein Spieler steht hinten mit dem Ball. Bots schlagen nach gut einer Sekunde auf, für Menschen geht es nach sechs Sekunden von selbst los */
  _aufschlag(t){
    const L = this.team(t); if(!L.length) return; const p = L[this._gab[t]++%L.length], s = t ? 1 : -1; this.auf = p; this.aufT = p.bot ? 3.2 : 6; this.aufV = this.aufT-0.5; this.aufNr = (this.aufNr||0)+1; this.kon = 0; this.seite = t; this.letzt = null; this.schnell = 0; Object.assign(this.b,{ vx:0, vy:0, vz:0 }); this.players.forEach((q,i)=>{ const o = this.platz(q.i,this.players.length); if(q===p){ o.x = s*(X+0.7); o.z = klemm(o.z,-3,3); } q.pos.x = o.x; q.pos.z = o.z; q.y = 0; q.vel.set(0,0,0); q.face = o.face; if(q.m.human===0) this.camYaw = o.face; }); if(p.m.human!=null && this.phase==='play') this.klang.item();
  }
  // ----- Schlagen -----
  _wohin(p, tief){ const s = p.team ? -1 : 1, x = Math.sin(p.face), z = Math.cos(p.face), tx = s*tief; let tz = p.pos.z; if(x*s>0.15) tz += z/x*(tx-p.pos.x); return [tx,klemm(tz,-Z+0.5,Z-0.5)]; }
  /** Beim eigenen Aufschlag bewegt die Maus nicht die Kamera, sondern das Kreuz: links, rechts, weiter, kürzer. Es bleibt immer im Feld der Gegner */
  _aufziel(p, dt=0){
    let A = this._az; const s = p.team ? 1 : -1; if(!A || A.nr!==this.aufNr){ this.camYaw = -s*Math.PI/2; this.camPitch = 0.46; A = this._az = { nr:this.aufNr, tief:5.6, quer:0, yaw:this.camYaw, pitch:this.camPitch }; }
    const dy = this.camYaw-A.yaw, dp = this.camPitch-A.pitch; this.camYaw = A.yaw; this.camPitch = A.pitch; A.quer = klemm(A.quer-dy*6.5,-Z+0.5,Z-0.5); A.tief = klemm(A.tief-dp*8.5,2,X-0.5); if(dt && this.touch.active){ A.quer = klemm(A.quer+this.touch.x*dt*6,-Z+0.5,Z-0.5); A.tief = klemm(A.tief-this.touch.z*dt*6,2,X-0.5); } return [-s*A.tief,-s*A.quer];
  }
  /** Eigenes Zielkreuz: Blickrichtung und Neigung der Kamera an diesem Gerät */
  _blickziel(p){ if(this.auf===p) return this._aufziel(p); const w = klemm(15-(this.camPitch-0.1)*16,2,16), f = this._camFwd(); return [klemm(p.pos.x+f.x*w,-X+0.5,X-0.5),klemm(p.pos.z+f.z*w,-Z+0.5,Z-0.5)]; }
  netzMehr(p){ if(!this._third()) return {}; const [x,z] = this._blickziel(p); return { zi:1, tx:x, tz:z }; }
  _zielVon(p){ if(p.bot) return null; const N = eingabe(p); if(N) return N.zi ? [N.tx||0,N.tz||0] : null; return p.m.human===0 && this._third() ? this._blickziel(p) : null; }
  /** Wohin fliegt der Schlag eines Menschen? Der Körper zeigt die Richtung, die Kamera muss man nicht drehen. drueber: Er muss über das Netz (Aufschlag, dritter Kontakt) */
  _schlag(p, drueber){
    if(p.bot) return null; const s = p.team ? 1 : -1, fx = Math.sin(p.face), fz = Math.cos(p.face);
    if(!drueber){
      let w = null, best = 0.72; for(const q of this.team(p.team)){ if(q===p) continue; const dx = q.pos.x-p.pos.x, dz = q.pos.z-p.pos.z, d = hyp(dx,dz), c = d>0.8 ? (dx*fx+dz*fz)/d : -1; if(c>best){ best = c; w = q; } }
      if(w) return { x:s*klemm(w.pos.x*s-0.4,1.3,X-0.6), z:klemm(w.pos.z,-Z+0.6,Z-0.6), rueber:false, an:w };
      if(fx*s>-0.4) return { x:s*klemm((p.pos.x+fx*4)*s,1.3,X-0.6), z:klemm(p.pos.z+fz*4,-Z+0.6,Z-0.6), rueber:false };
    }
    const q = this._zielVon(p) || this._wohin(p,5.6); return { x:-s*klemm(-q[0]*s,2,X-0.5), z:q[1], rueber:true };
  }
  /** Bogen über das Netz: so hoch, dass der Ball sicher darüber geht, auch von weit hinten auf ein kurzes Ziel */
  _rueber(x, z, h){ const b = this.b; for(let i=0;i<12;i++){ this._bogen(x,z,h); if(b.x*x>0) return; const u = -b.x/b.vx; if(b.y+b.vy*u-0.5*GR*u*u>NH+RB+0.15) return; h += 0.4; } }
  /** Wurfbahn in hohem Bogen, h = Scheitel */
  _bogen(x, z, h){ const b = this.b, H = Math.max(h,b.y+0.6), vy = Math.sqrt(2*GR*(H-b.y)), T = vy/GR+Math.sqrt(2*(H-RB)/GR); b.vy = vy; b.vx = (x-b.x)/T; b.vz = (z-b.z)/T; }
  _dran(p){ const b = this.b; return hyp(b.x-p.pos.x,b.z-p.pos.z)<2.05*Math.sqrt(this.ausgleich(p.team)) && b.y-p.y<3.05 && b.y-p.y>0.1; }
  aktion(p){
    if(this.pause>0 || this.phase!=='play') return false; if(this.auf){ if(this.auf===p && this.aufT<this.aufV) this._serve(p); return false; } if(p.cd>0) return false; p.cd = 0.28; p.hau = 0.28; if(!this._dran(p) || this.b.x*(p.team ? 1 : -1)<-0.3) return false; return this._kontakt(p,false);
  }
  /** Ein Spieler berührt den Ball. hecht: im Hechten, dann geht er hoch und zurück in die Mitte des eigenen Felds */
  _kontakt(p, hecht){
    const b = this.b, s = p.team ? 1 : -1, m = p.m.human!=null; if(this.seite!==p.team){ this.kon = 0; this.seite = p.team; } this.kon++; this.letzt = p; p.stats.rett++; p.cd = 0.45; const o = { x:b.x, y:b.y, z:b.z }; this.ballw++; if(this.kon>3){ this.zahl(o,'Vier Kontakte!','#ff9a8b'); this._punkt(1-p.team,p,'Zu viele Kontakte'); return true; }
    if(hecht){ p.stats.hecht++; p.hau = 0; b.y = Math.max(b.y,0.8); if(this.kon===3){ const Q = this._schlag(p,true), [x,z] = Q ? [Q.x,Q.z] : this._wohin(p,rnd(3,6)); this._rueber(x,z,5.2); } else this._bogen(s*rnd(2.2,3.4),klemm(p.pos.z*0.5+rnd(-0.6,0.6),-Z+1,Z-1),6.2); this._klatsch(o,p); this.effekt.welle({ x:o.x, y:0.1, z:o.z },TEAM[p.team].f,2.4); this.zahl({ x:o.x, y:o.y+0.8, z:o.z },'Gerettet!','#7cff9b'); }
    else { const Q = this._schlag(p,this.kon===3); if(Q) Q.rueber ? this._rueber(Q.x,Q.z,4.7) : this._bogen(Q.x,Q.z,5.3); else if(this.kon===3){ const [x,z] = this._wohin(p,rnd(4,7.4)); this._rueber(x,z,4.6); } else { const w = this.team(p.team).filter(q=>q!==p).sort((a,q)=>hyp(a.pos.x-s*2.4,a.pos.z-p.pos.z)-hyp(q.pos.x-s*2.4,q.pos.z-p.pos.z) || a.i-q.i)[0] || p; this._bogen(s*rnd(1.7,2.5),klemm(p.pos.z+(w.pos.z-p.pos.z)*0.7,-Z+1,Z-1),this.kon===1 ? 5.6 : 5.0); } this._klatsch(o,p); }
    this.schnell = (this.schnell||0)+1; return true;
  }
  /** Rechtsklick: flach in Laufrichtung springen, ohne Richtung zum Landepunkt des Balls */
  extra(p, inp){
    if(this.pause>0 || this.auf || this.phase!=='play' || p.hcd>0) return; let x = inp?.x||0, z = inp?.z||0, l = hyp(x,z); if(l<0.2){ const f = this._fall(); x = f.x-p.pos.x; z = f.z-p.pos.z; l = hyp(x,z)||1; } x /= l; z /= l;
    p.hcd = 1.5; p.hecht = 0.5; p.liegT = 0.8; p.stun = Math.max(p.stun,0.72); p.vel.x = x*10; p.vel.z = z*10; p.face = Math.atan2(x,z); if(p.am){ p.vy = 3.4; p.y += 0.02; p.am = false; } this.klang.wusch(); this.effekt.staub({ x:p.pos.x, y:0.1, z:p.pos.z },'#ffe2a8',6,1.6);
  }
  _klatsch(o, p){ this.klang.ton(240,0.12,{ art:'sine', vol:0.26, zu:0.55 }); this.klang.rausch(0.06,{ vol:0.14, f:2600, bis:700 }); this.effekt.funken(o,['#ffffff',TEAM[p.team].f],9,{ v:3, hoch:2 }); }
  _serve(p){ const b = this.b, Q = this._schlag(p,true); this.auf = null; this.aufT = null; this.ballw++; b.x = p.pos.x; b.y = 2.3; b.z = p.pos.z; const [x,z] = Q ? [Q.x,Q.z] : this._wohin(p,rnd(4.4,7.4)); this._rueber(x,z,5.2); this.letzt = p; this.kon = 3; this.seite = p.team; p.hau = 0.3; p.cd = 0.5; this._klatsch({ x:b.x, y:b.y, z:b.z },p); }
  _fall(){ const b = this.b, T = (b.vy+Math.sqrt(Math.max(0,b.vy*b.vy+2*GR*Math.max(0,b.y-RB))))/GR; return { x:b.x+b.vx*T, z:b.z+b.vz*T, T }; }
  immer(dt){
    const b = this.b; for(const p of this.players){ p.cd -= dt; p.hau -= dt; p.hcd -= dt; p.liegT -= dt; if(p.hecht>0){ p.hecht -= dt; if(this.phase==='play' && !this.auf && !(this.pause>0) && p.cd<=0 && b.x*(p.team ? 1 : -1)>-0.2 && b.y<2.6 && hyp(b.x-p.pos.x-Math.sin(p.face)*0.7,b.z-p.pos.z-Math.cos(p.face)*0.7)<1.55*Math.sqrt(this.ausgleich(p.team))){ p.hecht = 0; this._kontakt(p,true); } } } if(this.auf && this.phase!=='end'){ const p = this.auf, s = p.team ? 1 : -1; b.x = p.pos.x-s*0.5; b.y = p.y+1.55+Math.sin(this.t*5)*0.08; b.z = p.pos.z; return; } if(this.phase!=='play' && this.phase!=='end') return;
    b.vy -= GR*dt; const x0 = b.x; b.x += b.vx*dt; b.y += b.vy*dt; b.z += b.vz*dt; if(x0*b.x<=0 && x0!==b.x && b.y<NH+RB*0.4 && b.y>0.8 && Math.abs(b.z)<Z+0.8){ b.x = Math.sign(x0)*0.3; b.vx *= -0.18; b.vz *= 0.4; this.nT = 0.5; if(!(this.pause>0)) this.klang.rausch(0.15,{ vol:0.14, f:900, bis:300 }); }
    if(b.x*(this.seite ? 1 : -1)<-0.1 && this.kon && !(this.pause>0)){ this.seite = 1-this.seite; this.kon = 0; }
    if(b.y<RB){ b.y = RB; if(!(this.pause>0) && this.phase==='play'){ const t = b.x<0 ? 0 : 1, drin = Math.abs(b.x)<X+0.3 && Math.abs(b.z)<Z+0.3, wer = drin ? 1-t : 1-(this.letzt?.team ?? t); this.effekt.staub({ x:b.x, y:0.1, z:b.z },'#ffe2a8',10,3); this.effekt.hauch({ x:b.x, y:0.2, z:b.z },'#ffe2a8',6,{ gross:0.8, hoch:2 }); this._punkt(wer,this.letzt,drin ? '' : 'Aus!'); } b.vy = b.vy<-2 ? -b.vy*0.45 : 0; b.vx *= 0.6; b.vz *= 0.6; }
  }
  _punkt(t, p, grund){
    if(this.pause>0) return; this.dbgP = [t,grund,this.kon,this.seite,this.letzt?.team]; this.tp[t]++; this.teamStand(t,this.tp[t]); this.pause = 1.7; this.nach = t; if(p && p.team===t){ p.stats.punkte_++; p.c.cheer(); } this.banner(`Punkt für ${TEAM[t].kurz}`,grund || (p && p.team===t ? p.m.name : ''),1300,TEAM[t].f); const me = this._me(); me?.team===t ? this.klang.gut() : this.klang.schlecht(); this.effekt.konfetti({ x:t ? 5 : -5, y:3, z:0 },40); if(this.tp[t]>=ZIEL){ if(this.runde===1) this.saetze = [0,0]; if(++this.saetze[t]===2) this.runden = this.runde;   /* zwei Sätze gewonnen: kein dritter mehr */
      this.teamVorbei(t); }
  }
  regie(dt){
    if(this.aufT!=null && this.auf){ this.aufT -= dt; const p = this.auf; if(this.aufT<=0 || p.bot && this.aufT<2) this._serve(p); } if(this.pause>0){ this.pause -= dt; if(this.pause<=0) this._aufschlag(this.nach); return; }
  }
  rundeText(w){ const [a,b] = super.rundeText(w); return [a, this.sieg==null ? b : `gewinnt ${this.tp[this.sieg]} zu ${this.tp[1-this.sieg]}`]; }
  statusText(me){ if(!me) return 'Beachvolleyball'; if(this.auf) return this.auf===me ? [istTouch() ? 'Dein Aufschlag! Schieb das Kreuz mit dem Stick' : 'Dein Aufschlag! Schieb das Kreuz mit der Maus',true] : `${this.auf.m.name} schlägt auf`; return this.seite===me.team && this.kon ? `Kontakt ${this.kon} von 3` : TEAM[me.team].name; }
  spannung(){ return klemm(Math.max(...(this.tp||[0]))/ZIEL,0,1); }
  bot(p, dt){
    const b = this.b, s = p.team ? 1 : -1, E = this.level, A = p.ai; if(this.pause>0 || this.auf) return { x:0, z:0, ziel:{ x:-s, z:0 } }; const f = this._fall(), hier = f.x*s>-0.2, L = this.team(p.team), d = q=>hyp(q.pos.x-f.x,q.pos.z-f.z)+(q===this.letzt && this.kon && L.length>1 ? 3.5 : 0), nah = L.reduce((a,q)=>d(q)<d(a) ? q : a,L[0]);
    if(A.b!==this.ballw){ A.b = this.ballw; const u = (0.3+E.fehler*1.6)*0.85*(1+(this.schnell||0)*0.5); A.rt = this.spiel+rnd(0.08,0.3)+E.denk*0.6; A.ox = rnd(-u,u); A.oz = rnd(-u,u); A.zz = rnd(-Z+0.7,Z-0.7); A.spaet = rnd(0,0.12+E.denk*0.4); A.he = Math.random()<0.6-E.fehler*0.8; } let zx, zz, akt = false, he = false; const ziel = { x:-s*6.5-p.pos.x, z:A.zz-p.pos.z }, l = hyp(ziel.x,ziel.z)||1; ziel.x /= l; ziel.z /= l;
    if(hier && nah===p){ zx = f.x+A.ox*0.6; zz = f.z+A.oz*0.6; if(b.vy<0 && b.y<2.3-A.spaet*3 && this._dran(p) && hyp(b.x-p.pos.x,b.z-p.pos.z)<1.25) akt = true; }
    else if(hier){ zx = s*(this.kon>=1 ? 2.4 : 4.5); zz = klemm(f.z>0 ? f.z-3.4 : f.z+3.4,-Z+1,Z-1); } else { const o = this.teamPlatz(p.team,p.nr,L.length); zx = L.length===1 ? s*5 : o.x*0.92; zz = o.z; }
    let x = zx-p.pos.x, z = zz-p.pos.z; const e = hyp(x,z); if(A.he && hier && nah===p && b.vy<0 && f.T<0.42 && e>1.7 && e<4.4 && p.am && this.spiel>=A.rt){ he = true; A.he = false; } if(e<0.25 || this.spiel<A.rt) x = z = 0; else { const k = Math.max(e,1); x /= k; z /= k; } return { x, z, ziel, aktion:akt, extra:he };
  }
  figur(p){ const J = p.J; if(!J?.ArmR) return; if(p.liegT>0){ const k = klemm(p.liegT/0.22,0,1); p.body.rotation.x = 1.38*k; p.body.position.y += 0.22*k; J.ArmL.rotation.x = J.ArmR.rotation.x = -3.0*k; J.LegL.rotation.x = 0.15; J.LegR.rotation.x = -0.1; return; } if(p.hau>0){ const k = p.hau/0.28, a = -0.6-(1-k)*1.4; J.ArmR.rotation.x = J.ArmL.rotation.x = a; } else if(this.auf===p){ J.ArmL.rotation.x = -1.5; J.ArmR.rotation.x = -2.5; } }
  /** Eigener Aufschlag: Kamera hoch über der Grundlinie, damit das Feld der Gegner und das Kreuz groß im Bild sind. Danach gleitet sie zurück hinter die Figur */
  kamera(dt, cam){
    const me = this._me(), an = me && this._third() && this.auf===me && (this.phase==='play' || this.phase==='bereit'); if(!an){ if(this._ak){ this._ak = 0; (this._haltP ||= V()).copy(cam.position); (this._haltL ||= V()).copy(this._akL); this._halt = 1; } return false; }
    const s = me.team ? 1 : -1, a = cam.aspect<1 ? 1.5 : 1, P = this._akP ||= V(), L = this._akL ||= V(), zp = me.pos.z*0.35; if(!this._ak){ this._ak = 1; P.copy(cam.position); L.set(me.pos.x-s*4,1.4,me.pos.z); } const k = 1-Math.exp(-dt*5); P.lerp(V(s*(X+(a-1)*12),10*a,zp),k); L.lerp(V(-s*5,0,zp*0.3),k); this.zoom.zeigen(me.body); this._fov(cam,46); cam.position.copy(P); cam.lookAt(L); return true;
  }
  optik(dt){
    this.weltTick(dt); const b = this.b, B = this.ball, t = this.t, me = this._me(); B.position.set(b.x,b.y,b.z); B.rotation.x += b.vz*dt*0.8; B.rotation.z -= b.vx*dt*0.8;
    const an = !this.auf && !(this.pause>0) && this.phase==='play', f = this._fall(), sx = f.x<0 ? 0 : 1; this.ring.visible = this.innen.visible = an; if(an){ this.ring.position.x = this.innen.position.x = f.x; this.ring.position.z = this.innen.position.z = f.z; const k = 1+f.T*0.9; this.ring.scale.set(k,1,k); this.innen.scale.set(0.8,1,0.8); this.ring.material.color.set(me && this._dran(me) ? '#ffe14a' : TEAM[sx].f).multiplyScalar(1.6); this.innen.material.color.set(TEAM[sx].f); }
    this.nT = Math.max(0,(this.nT||0)-dt); const P = this.netz_.geometry.attributes.position; for(let i=0;i<P.count;i++) P.setX(i,Math.sin(P.getZ(i)*1.1+t*1.6)*0.05+Math.sin(t*26)*this.nT*0.3*Math.cos(P.getZ(i)*0.35)); P.needsUpdate = true;
    { this._pass = 0; if(me && this.auf===me && this._third()) this._aufziel(me,dt); const dran = me && (this.auf===me || this._dran(me) && b.x*(me.team ? 1 : -1)>-0.3), z = me && !me.bot && this.phase==='play' && !(this.pause>0) && this._third() && (dran || !this.auf && f.x*(me.team ? 1 : -1)>-0.2); this.kr.visible = !!z; this.bahn.visible = !!(z && dran); if(z){ const Q = this._schlag(me,this.auf===me || this.seite===me.team && this.kon===2); if(Q){ this.kr.position.x = Q.x; this.kr.position.z = Q.z; this.kr.rotation.y = t*1.2; this.kr.scale.setScalar(dran ? 1.15+Math.sin(t*10)*0.1 : 0.9); this.kr.material.opacity = dran ? 1 : 0.55; this.kr.material.color.set(Q.rueber ? '#ff2a1a' : '#0a9a3c'); this.bahn.material.color.copy(this.kr.material.color);
      if(dran){ const o = { ...b }; if(this.auf===me) b.y = 2.3; if(this.auf===me) b.x = me.pos.x; if(Q.rueber) this._rueber(Q.x,Q.z,this.auf===me ? 5.2 : 4.7); else this._bogen(Q.x,Q.z,5.3); this._pass = Q.rueber ? 0 : Q.an ? 2 : 1; const M = this._bM ||= new THREE.Matrix4(), T = (b.vy+Math.sqrt(Math.max(0,b.vy*b.vy+2*GR*(b.y-RB))))/GR; for(let i=0;i<22;i++){ const u = ((i+t*3%1)/22)*T; this.bahn.setMatrixAt(i,M.makeTranslation(b.x+b.vx*u,b.y+b.vy*u-GR/2*u*u,b.z+b.vz*u)); } this.bahn.instanceMatrix.needsUpdate = true; Object.assign(b,o); } } } }
    if(me && this.phase==='play' && !(this.pause>0) && !this.auf) this.koennen('h','Hechten',1-klemm(me.hcd/1.5,0,1),'Rechtsklick','#7cff9b'); else this.koennen('h',null);
    if(me && this.phase==='play' && !(this.pause>0)) this.koennen('s',this.auf===me ? 'Aufschlag' : this._pass===2 ? 'Pass zum Mitspieler' : this._pass ? 'Pass' : 'Schlagen',this.auf===me || this._dran(me) ? 1 : 0.15,'Linksklick',this._pass ? '#7cff9b' : '#ffcf4a'); else this.koennen('s',null);
  }
}
