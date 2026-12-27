// Minispiel „Vier gewinnt“ (1 gegen 1, 2–8 Spieler): Riesige Leuchtwand, abwechselnd fallen Scheiben hinein. Alle Paare spielen gleichzeitig.
// Bedenkzeit nur wenige Sekunden, danach fällt die Scheibe in eine zufällige Spalte. Neben der Wand stehen die beiden Gegner.
import * as THREE from 'three';
import { klemm, hyp } from './basis.js';
import { Schiene, zu } from './schiene.js';
import { V, rnd, pick, TAU, neon, stoff, teil, mat4, klotz } from './kulisse.js';
import { weltBau, Sammler, kacheln } from './welt.js';
import { mitPaaren, DF } from './duelle.js';

export const INFO = {
  id:'viergewinnt', name:'Vier gewinnt', kategorie:'1 gegen 1', spieler:[2,8], ort:'Leuchtwand über der Stadt', akzent:'#ffd23f', musik:'viergewinnt', runden:3, abstand:26, bis:1, zeit:150,
  regeln:'Vier eigene Scheiben in einer Reihe gewinnen.', handy:{ stick:false, t:[] }, springen:false, geist:null, stupsen:false, freieMaus:true, tod:-1e9, keinFall:true, flug:{ r:22, h:8, blick:3 },
  hilfe:'Linksklick: Spalte wählen · oder A, D und Leertaste', rundenText:'Jede Runde ein neuer Gegner und weniger Bedenkzeit.', eigeneTasten:[['Linksklick','Scheibe in die Spalte werfen'],['A / D, Leertaste','Wählen und fallen lassen'],['Pfeile + Enter','Spieler 2']],
  anleitung:[ { title:'Einwerfen', text:'Klick auf eine Spalte. Deine Scheibe fällt nach unten.' }, { title:'Vier in einer Reihe', text:'Waagerecht, senkrecht oder schräg.' }, { title:'Beeil dich', text:'Läuft die Zeit ab, fällt deine Scheibe irgendwohin.' } ],
};
const SP = 7, ZE = 6, G = 1.12, UN = 1.0, DENK = [8,6.5,5];
const px = c=>(c-3)*G, py = r=>UN+0.62+r*G;
/** Vier in einer Reihe um das zuletzt gelegte Feld? Gibt die Felder zurück */
function vier(F, c, r){ const s = F[c][r]; for(const [a,b] of [[1,0],[0,1],[1,1],[1,-1]]){ const L = [[c,r]]; for(const q of [1,-1]) for(let i=1;i<4;i++){ const x = c+a*i*q, y = r+b*i*q; if(F[x]?.[y]!==s || y<0) break; L.push([x,y]); } if(L.length>=4) return L; } return null; }
const DR = (()=>{ const L = []; for(let c=0;c<SP;c++) for(let r=0;r<ZE;r++) for(const [a,b] of [[1,0],[0,1],[1,1],[1,-1]]){ const x = c+a*3, y = r+b*3; if(x<SP && y<ZE && y>=0) L.push([0,1,2,3].map(i=>[c+a*i,r+b*i])); } return L; })();
function wert(F, s){ let w = 0; for(const L of DR){ let a = 0, b = 0; for(const [c,r] of L){ const f = F[c][r]; if(f===s) a++; else if(f!=null) b++; } if(a && b) continue; w += a===3 ? 9 : a===2 ? 2 : 0; w -= b===3 ? 10 : b===2 ? 2 : 0; } for(let r=0;r<ZE;r++) w += F[3][r]===s ? 1.5 : F[3][r]!=null ? -1.5 : 0; return w; }
function suche(F, s, am, tief, al, be){ if(!tief) return wert(F,s); let b = am===s ? -1e6 : 1e6, voll = true; for(const c of [3,2,4,1,5,0,6]){ const r = F[c].length; if(r>=ZE) continue; voll = false; F[c].push(am); const w = vier(F,c,r) ? (am===s ? 1e4+tief : -1e4-tief) : suche(F,s,1-am,tief-1,al,be); F[c].pop(); if(am===s){ if(w>b) b = w; if(b>al) al = b; } else { if(w<b) b = w; if(b<be) be = b; } if(al>=be) break; } return voll ? 0 : b; }

export class ConnectFour extends mitPaaren(Schiene) {
  constructor(o){ super(o, INFO); this.R = 18; this.weiterDanach = true; this._welt(); }
  mitte(){ return { x:this._schau()?.x || 0, y:3, z:0, r:11 }; }
  paarPlatz(q, s){ return { x:(q?.x||0)+(s ? 5.9 : -5.9), z:1.2, y:0, face:s ? -0.75 : 0.75 }; }
  _welt(){
    weltBau(this, { farben:['#ffd23f',...DF], nebel:'#1a1a5a', himmel:{ oben:'#0a0a38', mitte:'#3a2a9a', glut:'#ff8ad0', unten:'#140f40', wolken:'#7a6aff' }, licht:{ oben:'#eef0ff', unten:'#4a3a9a', hemi:1.45, stark:2.0, bereich:40, von:[-8,22,18] }, stadt:{ innen:80 } });
    const loch = new THREE.Shape(); loch.moveTo(-G/2,-G/2); loch.lineTo(G/2,-G/2); loch.lineTo(G/2,G/2); loch.lineTo(-G/2,G/2); loch.lineTo(-G/2,-G/2); const h = new THREE.Path(); h.absarc(0,0,0.43,0,TAU,true); loch.holes.push(h); this.zelle = new THREE.ExtrudeGeometry(loch,{ depth:0.2, bevelEnabled:false, curveSegments:28 }); this.schG = new THREE.CylinderGeometry(0.46,0.46,0.3,36).rotateX(Math.PI/2); this.klickM = new THREE.MeshBasicMaterial({ visible:false });
    this.wandM = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.28, metalness:0.25, emissive:'#2a3aff', emissiveIntensity:0.28 }); this.schM = DF.map(f=>new THREE.MeshStandardMaterial({ color:f, emissive:f, emissiveIntensity:0.65, roughness:0.25 }));
  }
  statistik(){ return { sieg:0, blitz:0, lahm:0 }; }
  auszeichnungen(){ return [ { title:'Stratege', stat:'sieg', min:2, text:v=>`${v} Partien gewonnen` }, { title:'Blitzdenker', stat:'blitz', min:4, text:v=>`${v} Züge in unter einer Sekunde` }, { title:'Grübler', stat:'lahm', min:1, text:v=>`${v}× war die Zeit schneller` } ]; }
  aufbau(){
    const n = this._p.length; if(this._bn===n) return; this._bn = n; this.bau?.traverse(o=>o.geometry?.dispose()); this.bau?.removeFromParent(); this.bau = new THREE.Group(); const S = new Sammler();
    for(let i=0;i<n;i++){ const x = this.mitteX(i); S.kiste(x,-0.9,0.4,16.4,0.9,7.4,'#e6e8ff',0.9).kiste(x,-1.8,0.4,14.8,0.9,6,'#5a4ac8',0.8).kiste(x,-20,0.4,5,18.3,4,'#3a2a8a',0.4).kiste(x,0,0,SP*G+1.5,0.95,1.7,'#3a38c8',0.3).kiste(x,UN+ZE*G+0.04,0,SP*G+0.9,0.28,0.95,'#3a38c8',0.12); S.neon(x,-0.45,4.12,15,0.09,0.06,'#ffd23f'); for(const q of [-1,1]) S.kiste(x+q*(SP*G/2+0.24),0.4,0,0.46,ZE*G+1.0,1.05,'#3a38c8',0.16).neon(x+q*(SP*G/2+0.24),UN+ZE*G/2,0.55,0.12,ZE*G-0.3,0.05,DF[q<0 ? 0 : 1],2).rohr(x+q*5.9,-0.02,1.2,1.05,0.07,DF[q<0 ? 0 : 1],1.05,40); for(const zz of [0.2,-0.4]) for(let c=0;c<SP;c++) for(let r=0;r<ZE;r++) S.geo(this.zelle.clone(),(c+r)%2 ? '#3d4cff' : '#4a58ff',mat4(x+px(c),py(r),zz)); }
    for(let i=0;i<n;i++) S.kiste(this.mitteX(i),UN-0.05,-0.62,SP*G+0.3,ZE*G+0.15,0.12,'#0d0f3a',0.05); const m = S.netz(); this.bau.add(m); this.buehne.add(this.bau);
  }
  paarBereit(q){
    q.F = Array.from({ length:SP },()=>[]); q.am = (this.runde+q.i)%2; q.t = 0; q.wahl = [3,3]; q.steine = []; q.pause = 0.6; q.reihe = null; q.z = 0; for(const a of q.d) a.kiT = null; const f = q.flaeche = new THREE.Mesh(new THREE.PlaneGeometry(SP*G+1.6,ZE*G+4),this.klickM); f.position.set(q.x,UN+ZE*G/2+0.8,0.45); this.rb.add(f); q.schw = this.schM.map(m=>{ const o = new THREE.Mesh(this.schG,m); o.visible = false; this.rb.add(o); return o; }); q.pfeil = new THREE.Mesh(new THREE.PlaneGeometry(G*0.94,ZE*G),new THREE.MeshBasicMaterial({ color:'#ffffff', transparent:true, opacity:0.13, depthWrite:false, blending:THREE.AdditiveBlending })); q.pfeil.position.set(q.x,UN+ZE*G/2+0.05,0.47); this.rb.add(q.pfeil); const u = q.uhr_ = new THREE.Mesh(new THREE.PlaneGeometry(SP*G,0.16).translate(SP*G/2,0,0),neon('#ffd23f',1.7)); u.position.set(q.x-SP*G/2,0.5,0.9); this.rb.add(u);
  }
  // ----- Eingabe -----
  _spalte(x, y){ const q = this._me()?.q, h = q && this.strahl(x,y,[q.flaeche]); return h ? klemm(Math.round((h.point.x-q.x)/G+3),0,SP-1) : null; }
  klick(x, y){ const p = this._me(), c = p && this._spalte(x,y); if(c!=null) this._setz(p,c); }
  druck(p, a){ if(a===0) this._setz(p,p.q.wahl[p.a.seite]); else if(a===1 || a===-1){ const w = p.q.wahl; w[p.a.seite] = klemm(w[p.a.seite]+a,0,SP-1); this.klang.tick(); this._mausC = null; } }
  _setz(p, c){ const q = p.q; if(q.zu || q.am!==p.a.seite || q.pause>0) return; if(q.F[c].length>=ZE){ this.klang.schlecht(); return; } this.will(p,`z${q.z},${c}`); }
  tat(p, w){ const m = /^z(\d+),(\d)$/.exec(w), q = p.q; if(m && q && !q.zu && q.am===p.a.seite && +m[1]===q.z && q.F[+m[2]]?.length<ZE) this._leg(q,+m[2]); }
  _leg(q, c, zufall){
    const s = q.am, r = q.F[c].length, a = q.d[s], mein = this._schau()===q; q.F[c].push(s); q.steine.push({ c, r, s, y:UN+ZE*G+1.1, vy:0, o:null, da:false }); q.z++; if(a.p){ if(q.t<1 && !zufall) a.p.stats.blitz++; if(zufall) a.p.stats.lahm++; } if(mein){ this.klang.wusch(); if(zufall && a.p?.m.human!=null) this.banner('Zu langsam!','',700,'#ff9a8b'); } q.t = 0; q.pause = 0.45; q.am = 1-s; for(const d of q.d) d.kiT = null; const V4 = vier(q.F,c,r); if(V4){ q.reihe = V4; if(a.p) a.p.stats.sieg++; q.sT = 0.7; q.gew = s; } else if(q.F.every(f=>f.length>=ZE)){ q.sT = 0.7; q.gew = null; }
  }
  duell(q, dt, an){
    for(const s of q.steine){ if(s.da) continue; s.vy -= 42*dt; s.y += s.vy*dt; const z = py(s.r); if(s.y<=z){ s.y = z; if(s.vy<-3){ s.vy *= -0.28; if(this._schau()===q) this.klang.ton(170+s.r*45,0.12,{ vol:0.16, zu:0.7 }); } else { s.vy = 0; s.da = true; } } }
    if(!an) return; if(q.sT!=null){ q.sT -= dt; if(q.sT<=0){ q.sT = null; if(q.gew==null) this._zu(q,null); else this.punkt(q,q.gew); } return; } if(q.pause>0){ q.pause -= dt; return; }
    q.t += dt; const a = q.d[q.am], D = DENK[this.runde-1] ?? 5; if(!a.p || a.p.bot){ if(a.kiT==null) a.kiT = rnd(0.7,1.9)+this.level.denk; if(q.t>=a.kiT) this._leg(q,this._ki(q)); } else if(q.t>D+0.25){ const L = q.F.map((f,i)=>f.length<ZE ? i : -1).filter(i=>i>=0); this._leg(q,pick(L),true); }
  }
  /** Bot: schaut vier Züge voraus, macht aber hin und wieder einen schwächeren Zug */
  _ki(q){ const s = q.am, E = this.level, tief = E.fehler>0.4 ? 1 : E.fehler>0.15 ? 2 : 4; let b = -1e9, w = 3; for(let c=0;c<SP;c++){ const r = q.F[c].length; if(r>=ZE) continue; q.F[c].push(s); const v = (vier(q.F,c,r) ? 1e5 : suche(q.F,s,1-s,tief,-1e7,1e7))+rnd(-1,1)*(3+E.fehler*22); q.F[c].pop(); if(v>b){ b = v; w = c; } } if(b<9e4 && Math.random()<E.fehler*0.35){ const L = q.F.map((f,i)=>f.length<ZE ? i : -1).filter(i=>i>=0); return pick(L); } return w; }
  zug(p){ p.moving = false; p.vel.set(0,0,0); if(!p.q) return; p.pos.x = p.a.x; p.pos.z = p.a.z; p.y = 0.05; p.face = this.phase==='end' ? 0 : p.a.face; }
  figur(p){ const J = p.J, q = p.q; if(!J?.ArmR || !q) return; if(q.zu && q.sieger===p.a.seite){ J.ArmL.rotation.x = J.ArmR.rotation.x = -2.9+Math.sin(this.t*10)*0.2; p.body.position.y += Math.abs(Math.sin(this.t*6))*0.3; } else if(!q.zu && q.am===p.a.seite) J[p.a.seite ? 'ArmR' : 'ArmL'].rotation.x = -1.7+Math.sin(this.t*4)*0.15; else if(!q.zu) J.ArmR.rotation.x = -0.4; }
  optik(dt){
    this.weltTick(dt); this._dlNeu(); const me = this._me(), z = this.phase==='play', D = DENK[this.runde-1] ?? 5; if(me?.q && this._mausN){ const c = this._spalte(...this._mausN); this._mausN = null; if(c!=null) me.q.wahl[me.a.seite] = c; }
    for(const q of this.paare){ if(!q.steine) continue; for(const s of q.steine){ if(!s.o){ s.o = new THREE.Mesh(this.schG,this.schM[s.s]); this.rb.add(s.o); } s.o.position.set(q.x+px(s.c),s.y,0); } if(q.reihe && q.sT==null) for(const s of q.steine){ const im = q.reihe.some(([c,r])=>c===s.c && r===s.r); s.o.scale.setScalar(im ? 1+Math.sin(this.t*9)*0.1 : 0.8); s.o.position.z = im ? 0.32 : 0; }
      const an = z && !q.zu && q.pause<=0 && q.sT==null, a = q.d[q.am], ich = a?.p && a.p.m.human!=null && !a.p.bot; q.schw.forEach((o,s)=>{ o.visible = an && s===q.am; if(!o.visible) return; const c = ich ? q.wahl[s] : 3+Math.sin(this.t*2.2)*2.4; o.position.x = zu(o.position.x||q.x,q.x+px(c),18,dt); o.position.y = UN+ZE*G+0.95+Math.sin(this.t*4)*0.07; o.position.z = 0; }); q.pfeil.visible = an && ich; if(ich) q.pfeil.position.x = q.x+px(q.wahl[q.am]); const r = an ? klemm(1-q.t/D,0,1) : 0; q.uhr_.scale.x = Math.max(0.001,r); q.uhr_.material.color.set(r<0.3 ? '#ff5a5a' : DF[q.am]).multiplyScalar(1.8); if(an && ich && a.p===me && D-q.t<2.2 && Math.floor((D-q.t)*2)!==this._tk){ this._tk = Math.floor((D-q.t)*2); this.klang.tick(); } }
  }
  statusText(me){ const q = me?.q; if(!q) return ''; if(q.zu) return this.phase==='play' ? 'Du schaust zu' : ''; if(q.reihe) return 'Vier in einer Reihe!'; return q.am===me.a.seite ? ['Du bist dran!',true] : `${this.name(me.gg)} ist dran`; }
  start(o){ super.start(o); addEventListener('pointermove',this._mm ||= e=>{ this._mausN = [e.clientX/innerWidth*2-1,-(e.clientY/innerHeight*2-1)]; }); }
  stop(){ removeEventListener('pointermove',this._mm); super.stop(); }
  kamera(dt, cam){ const q = this._schau(); if(!q) return true; const zw = this.zweiMenschen(), H = this.players.filter(p=>p.m.human!=null), g = !zw || H[0]?.q===H[1]?.q, k = Math.max(1,1.62/cam.aspect)*(g ? 1 : 2.1), x = g ? q.x : H.reduce((w,p)=>w+p.q.x,0)/H.length, me = this._me(), s = me?.q===q ? (me.a.seite ? 1 : -1) : 0, e = this.phase==='end'; this._cx = this._cx==null || Math.abs(this._cx-x)>60 ? x : zu(this._cx,x,4,dt); this._fov(cam,46); cam.position.set(this._cx+(zw ? 0 : s*2.2)+(e ? Math.sin(this.t*0.4)*2 : 0),5.6,15.6*k); cam.lookAt(this._cx,4.3,0); return true; }
}
