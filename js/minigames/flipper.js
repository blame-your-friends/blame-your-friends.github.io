// Minispiel „Flipperduell“ (zwei Teams, 2–8 Spieler, gedacht als 2 gegen 2, Idee von Claude): ein riesiger Flippertisch mit zwei Enden. Jeder bedient einen Flipperarm seines Teams.
// Rollt eine Kugel ins eigene Loch, punktet der Gegner. Wer den Stern trifft, bringt eine weitere Kugel ins Spiel. Der Tisch ist in der Mitte am höchsten, jede Runde stehen die Pilze anders.
import * as THREE from 'three';
import { klemm, hyp, eingabe, istMensch } from './basis.js';
import { Schiene, zu } from './schiene.js';
import { V, rnd, TAU, neon, teil, fuege, mat4, leinwand } from './kulisse.js';
import { weltBau, Sammler } from './welt.js';
import { mitTeams, TEAM } from './teams.js';

export const INFO = {
  id:'flipper', name:'Flipperduell', kategorie:'2 gegen 2', spieler:[2,8], ort:'Neon-Arcade', akzent:'#ff5ad0', musik:'flipper', karten:[], geist:null, stupsen:false, tod:-1e9, keinFall:true, freieMaus:true, springen:false,
  regeln:'Schießt die Kugel ins Loch der anderen. Jeder hat einen Flipperarm.', handy:{ stick:false, t:[['◀','KeyA'],['▶','KeyD']] },
  hilfe:'Leertaste oder Linksklick: dein Flipperarm · Allein im Team: A links, D rechts', rundenText:'Jede Runde stehen die Pilze anders.', eigeneTasten:[['Leertaste / Linksklick','Flippern'],['A / D','Links / rechts, wenn du allein bist'],['Enter oder Pfeile','Spieler 2']],
  anleitung:[ { title:'Flippern', text:'Drück im richtigen Moment, dann saust die Kugel zurück.' }, { title:'Loch', text:'Rollt sie zwischen euren Armen durch, punkten die anderen.' }, { title:'Stern', text:'Wer den Stern trifft, bekommt eine zweite Kugel ins Spiel.' } ],
};
const W = 7, LZ = 11, PX = 3.7, PZ = 8.4, LEN = 3.0, RF = 0.28, RB = 0.42, RUH = 0.42, HUB = 0.95, G = 8.2, VM = 21, ZIEL = 7, ZEIT = 38, NACH = 12;
/** Pilze je Runde: x, z, Radius. Der Tisch ist punktsymmetrisch, damit beide Seiten dasselbe haben */
const PILZE = [ [[3.1,2.5,0.85],[-3.1,2.5,0.85],[-3.1,-2.5,0.85],[3.1,-2.5,0.85],[0,0,1.0]], [[0,3.3,0.95],[0,-3.3,0.95],[4.7,1.3,0.75],[-4.7,-1.3,0.75],[-4.7,2.6,0.6],[4.7,-2.6,0.6]], [[2.3,0,1.05],[-2.3,0,1.05],[4.9,3.4,0.65],[-4.9,-3.4,0.65],[-1.6,3.8,0.65],[1.6,-3.8,0.65]], [[1.7,2.0,0.8],[-1.7,-2.0,0.8],[-4.3,0.6,0.9],[4.3,-0.6,0.9],[-2.0,4.2,0.6],[2.0,-4.2,0.6]] ], PF = ['#ff5ad0','#ffd23f','#5ce08a','#8a7aff','#ff8a3a','#3fd0ff'];
/** Banden als Strecken: Seiten und die vier Schrägen zu den Flipperarmen */
const BANDE = []; for(const q of [-1,1]){ BANDE.push([q*W,-5.6,q*W,5.6]); for(const e of [-1,1]) BANDE.push([q*W,e*5.6,q*PX,e*PZ],[q*PX,e*PZ,q*PX,e*LZ]); }

export class PinballDuel extends mitTeams(Schiene) {
  constructor(o){ super(o, INFO); this.R = 12; this.kug = []; this.arme = []; this.pilz = []; this._welt(); }
  mitte(){ return { x:0, y:0.5, z:0, r:13 }; }
  _welt(){
    weltBau(this, { farben:['#ff5ad0',TEAM[0].f,TEAM[1].f], nebel:'#2a145a', himmel:{ oben:'#0c0630', mitte:'#3a1a7a', glut:'#ff6ac0', unten:'#1a0f44', wolken:'#a05aff' }, licht:{ oben:'#fff0fa', unten:'#5a3aa8', hemi:1.4, stark:2.1, bereich:20, von:[-9,24,8], gegen1:TEAM[0].f, gegen2:TEAM[1].f }, stadt:{ innen:66, haus:['#2a1a62','#3e1f70'], dunst:'#8a3a9a' }, fans:{ r:22, y:0, stufen:4, bogen:[[-0.75,0.75],[2.39,3.89]], farbe:'#3a2478', licht:'#ff5ad0' } });
    const S = new Sammler(); S.kiste(0,-1.5,0,26,1.0,30,'#3a2478',0.4).kiste(0,-0.95,0,W*2+2.6,0.6,LZ*2+2.2,'#1c1048',0.35); for(const e of [-1,1]) for(const q of [-1,1]) S.rohr(q*9.6,-0.5,e*9.4,1.3,0.2,TEAM[e>0 ? 0 : 1].d,1.3,30);
    for(const [a,b,c,d] of BANDE){ const l = hyp(c-a,d-b), w = Math.atan2(c-a,d-b), nx = Math.cos(w), nz = -Math.sin(w), o = Math.sign((a+c)/2)*Math.sign(nx||1)*0.36; S.kiste((a+c)/2+nx*o,-0.35,(b+d)/2+nz*o,0.7,0.95,l+0.3,'#4a2f9a',0.12,w); S.glut(new THREE.CapsuleGeometry(0.09,l,4,10).rotateX(Math.PI/2),Math.abs(d)>6 || Math.abs(b)>6 ? TEAM[d+b>0 ? 0 : 1].f : '#ff8ae0',mat4((a+c)/2+nx*o*0.25,0.62,(b+d)/2+nz*o*0.25,0,w,0),1.5); }
    // Füllung der Ecken neben den Armen und das Loch
    for(const e of [-1,1]) for(const q of [-1,1]){ const s = new THREE.Shape([[W,5.9],[W+0.9,5.9],[W+0.9,LZ+0.8],[PX+0.3,LZ+0.8],[PX+0.3,PZ+0.25]].map(([x,z])=>new THREE.Vector2(q*x,-e*z))); S.geo(new THREE.ExtrudeGeometry(s,{ depth:0.62, bevelEnabled:false }).rotateX(-Math.PI/2),TEAM[e>0 ? 0 : 1].d,mat4(0,-0.35,0)); for(let i=0;i<3;i++) S.glut(new THREE.CylinderGeometry(0.2,0.2,0.08,20),i%2 ? '#ffffff' : TEAM[e>0 ? 0 : 1].f,mat4(q*(5.0+i*0.8),0.3,e*(9.2-i*0.45)),1.2); }
    for(const e of [-1,1]) S.kiste(0,-0.35,e*(LZ+0.75),PX*2+1.4,0.9,0.5,TEAM[e>0 ? 0 : 1].d,0.15);
    this.buehne.add(S.netz({ metalness:0.05, roughness:0.45 }));
    const bk = leinwand(700,1100,(g,w,h)=>{ const f = g.createLinearGradient(0,0,0,h); f.addColorStop(0,'#5a1450'); f.addColorStop(0.32,'#3a1a78'); f.addColorStop(0.5,'#4a2a9a'); f.addColorStop(0.68,'#1f2a88'); f.addColorStop(1,'#0c4a78'); g.fillStyle = f; g.fillRect(0,0,w,h); g.save(); g.translate(w/2,h/2); for(let i=0;i<24;i++){ g.rotate(TAU/24); g.fillStyle = i%2 ? 'rgba(255,255,255,.045)' : 'rgba(255,120,220,.05)'; g.beginPath(); g.moveTo(0,0); g.lineTo(700,-92); g.lineTo(700,92); g.fill(); } g.restore();
      for(let i=0;i<90;i++){ g.fillStyle = `rgba(255,255,255,${0.1+Math.random()*0.35})`; g.beginPath(); g.arc(Math.random()*w,Math.random()*h,1+Math.random()*2.4,0,TAU); g.fill(); } g.lineWidth = 5; for(const r of [95,125]){ g.strokeStyle = r>100 ? 'rgba(255,210,63,.75)' : 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(w/2,h/2,r,0,TAU); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.4)'; g.setLineDash([18,14]); g.beginPath(); g.moveTo(0,h/2); g.lineTo(w,h/2); g.stroke(); g.setLineDash([]);
      for(const e of [0,1]){ g.save(); if(e){ g.translate(w,h); g.rotate(Math.PI); } g.fillStyle = TEAM[e].f; for(let i=0;i<3;i++){ g.globalAlpha = 0.25+i*0.2; g.beginPath(); const y = h/2+215+i*52; g.moveTo(w/2-42,y); g.lineTo(w/2,y+34); g.lineTo(w/2+42,y); g.lineTo(w/2+42,y+20); g.lineTo(w/2,y+54); g.lineTo(w/2-42,y+20); g.fill(); } g.globalAlpha = 1; const r = g.createRadialGradient(w/2,h,20,w/2,h,190); r.addColorStop(0,'#05020f'); r.addColorStop(0.55,'rgba(5,2,15,.9)'); r.addColorStop(1,'rgba(5,2,15,0)'); g.fillStyle = r; g.fillRect(0,h-190,w,190); g.restore(); } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W*2,LZ*2+1).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:bk, roughness:0.32, metalness:0.1, emissive:'#ffffff', emissiveMap:bk, emissiveIntensity:0.28 })); m.position.y = -0.3; m.receiveShadow = true; this.buehne.add(m);
    this.vM = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.3, metalness:0.05 }); this.kM = new THREE.MeshStandardMaterial({ color:'#f4f6ff', roughness:0.16, metalness:0.35, emissive:'#9ab4ff', emissiveIntensity:0.25 }); this.kG = new THREE.SphereGeometry(RB,26,18);
    // Ein Flipperarm zeigt entlang +x vom Drehpunkt weg
    const arm = f=>{ const s = new THREE.Shape(); s.absarc(0,0,0.42,Math.PI/2,Math.PI*1.5,false); s.lineTo(LEN,-0.24); s.absarc(LEN,0,0.24,-Math.PI/2,Math.PI/2,false); s.lineTo(0,0.42); return fuege([teil(new THREE.ExtrudeGeometry(s,{ depth:0.5, bevelEnabled:true, bevelSize:0.05, bevelThickness:0.05, bevelSegments:3, curveSegments:18 }).rotateX(-Math.PI/2),'#ffffff',mat4(0,-0.2,0)),teil(new THREE.CapsuleGeometry(0.13,LEN-0.7,4,10).rotateZ(Math.PI/2),f,mat4(LEN/2+0.15,0.37,0),1.6),teil(new THREE.CylinderGeometry(0.27,0.27,0.16,22),f,mat4(0,0.42,0),1.6)]); };
    this.armO = [0,1].map(t=>[0,1].map(()=>{ const o = new THREE.Mesh(arm(TEAM[t].f),this.vM), r = new THREE.Mesh(new THREE.RingGeometry(0.62,0.82,36).rotateX(-Math.PI/2),neon('#ffffff',1.8,{ transparent:true, opacity:0.9, depthWrite:false })); o.castShadow = true; this.buehne.add(o,r); r.visible = false; o.userData.r = r; return o; }));
    const st = new THREE.Shape(); for(let i=0;i<10;i++){ const a = i/10*TAU+Math.PI/2, r = i%2 ? 0.34 : 0.78; st[i ? 'lineTo' : 'moveTo'](Math.cos(a)*r,Math.sin(a)*r); } this.sternO = new THREE.Mesh(new THREE.ExtrudeGeometry(st,{ depth:0.2, bevelEnabled:true, bevelSize:0.07, bevelThickness:0.07, bevelSegments:2 }).translate(0,0,-0.1),new THREE.MeshStandardMaterial({ color:'#ffd23f', emissive:'#ffb21f', emissiveIntensity:0.7, roughness:0.3 })); this.sternO.castShadow = true; this.buehne.add(this.sternO);
  }
  // ----- Runde -----
  statistik(){ return { tore:0, treffer:0, sterne:0 }; }
  auszeichnungen(){ return [ { title:'Flipperkönig', stat:'tore', min:2, text:v=>`${v} Kugeln versenkt` }, { title:'Schnelle Finger', stat:'treffer', min:8, text:v=>`${v} Kugeln zurückgeschlagen` }, { title:'Sternjäger', stat:'sterne', min:1, text:v=>v===1 ? '1 Stern getroffen' : `${v} Sterne getroffen` } ]; }
  aufbau(){
    for(const k of this.kug) k.o?.removeFromParent(); this.kug = []; this.arme = [0,1].map(()=>[0,1].map(()=>({ th:0, an:false, halt:0, wer:null, w:0 }))); if(this.runde===1 || this._ly==null) this._ly = Math.floor(rnd(0,PILZE.length)); else this._ly = (this._ly+1)%PILZE.length; this.pilz = PILZE[this._ly].map(([x,z,r])=>({ x, z, r, plop:0 })); this.stern = { t:0, zu:6, x:0, z:0 }; const e = rnd(0,1)<0.5 ? 1 : -1; this.neu = [{ t:0, r:e },{ t:1.6, r:-e }]; this.nachK = 22;
    this.pO?.forEach(o=>o.removeFromParent()); this.pO = this.pilz.map((b,i)=>{ const f = PF[i%PF.length], o = new THREE.Mesh(fuege([teil(new THREE.CylinderGeometry(b.r*0.72,b.r*0.85,0.7,30),'#ffffff',mat4(0,0.05,0)),teil(new THREE.SphereGeometry(b.r*1.08,30,14,0,TAU,0,Math.PI/2).scale(1,0.62,1),f,mat4(0,0.36,0)),...[0,1,2,3,4].map(k=>teil(new THREE.SphereGeometry(b.r*0.2,12,8).scale(1,0.45,1),'#ffffff',mat4(Math.cos(k/5*TAU)*b.r*0.62,0.36+b.r*0.5,Math.sin(k/5*TAU)*b.r*0.62))),teil(new THREE.TorusGeometry(b.r*1.02,0.09,8,40).rotateX(Math.PI/2),f,mat4(0,0.3,0),1.8)]),this.vM); o.position.set(b.x,0,b.z); o.castShadow = true; this.buehne.add(o); return o; });
  }
  teamPlatz(t, k){ const s = t ? -1 : 1; return { x:s*(k%2 ? 1 : -1)*9.6, y:-0.3, z:s*(9.4-Math.floor(k/2)*2.4), face:t ? 0 : Math.PI }; }
  teamBereit(){ for(const p of this.players){ Object.assign(p,{ tip:0, L:false, R:false, ki:{}, druckT:0 }); p.pos0 = { x:p.pos.x, z:p.pos.z }; } this.teamStand(0,0); this.teamStand(1,0); }
  /** Welche Arme bedient p? Allein beide, sonst abwechselnd links und rechts */
  _seiten(p){ return this.groesse[p.team]<2 ? [0,1] : [p.nr%2]; }
  // ----- Eingabe -----
  _roh(p){ const k = this.keys, h = p.m.human, zw = this.zweiMenschen(), an = (...l)=>l.some(c=>k.has(c)) ? 1 : 0; return h===1 ? { x:an('ArrowLeft','Enter'), z:an('ArrowRight','Enter') } : zw ? { x:an('KeyA','Space'), z:an('KeyD','Space') } : { x:an('KeyA','ArrowLeft','Space'), z:an('KeyD','ArrowRight','Space') }; }
  netzLies(){ const p = this._me(); return p && this._roh(p); }
  druck(p, a){ if(a===0) this.will(p,'f'); } klick(){ const p = this._me(); if(p) this.will(p,'f'); } tat(p, w){ if(w==='f'){ p.tip = 0.16; p.tipS = null; } }
  // ----- Ablauf -----
  zug(p, dt){
    p.vel.set(0,0,0); p.moving = false; if(p.pos0){ p.pos.x = p.pos0.x; p.pos.z = p.pos0.z; } p.y = -0.3; p.face = this.phase==='end' && this.sieg===p.team || p.team===1 ? 0 : Math.PI; if(this.phase!=='play'){ p.L = p.R = false; return; }
    if(p.bot) this._ki(p,dt); const i = p.bot ? null : eingabe(p) || this._roh(p), S = this._seiten(p); p.tip -= dt; let l = i ? i.x>0.5 : false, r = i ? i.z>0.5 : false; if(p.tip>0){ if(p.tipS==null) l = r = true; else if(p.tipS) r = true; else l = true; } if(S.length===1){ const a = l || r; l = a && S[0]===0; r = a && S[0]===1; } p.L = l; p.R = r;
  }
  regie(dt){
    for(const t of [0,1]) for(const q of [0,1]){ const A = this.arme[t][q], P = this.team(t).filter(p=>this._seiten(p).includes(q) && (q ? p.R : p.L)); if(!P.length){ A.an = false; A.halt = 0; } else { if(!A.halt){ A.wer = P[0]; for(const p of P) p.druckT = 0.2; if(t===this.meinTeam()) this.klang.ton(150,0.05,{ vol:0.09, zu:0.7 }); } A.halt += dt; A.an = A.halt<0.75; } }
    for(const n of this.neu) if((n.t -= dt)<=0) this._kugel(n.r); this.neu = this.neu.filter(n=>n.t>0); if((this.nachK -= dt)<=0){ this.nachK = 25; if(this.kug.length+this.neu.length<3) this.neu.push({ t:0.01, r:rnd(0,1)<0.5 ? 1 : -1 }); }
    const s = this.stern; s.t += dt; s.zu -= dt; s.x = 4.6*Math.sin(s.t*0.7); s.z = 1.6*Math.sin(s.t*1.1); const n = Math.max(1,Math.ceil(dt*240-1e-6)), h = dt/n; for(let i=0;i<n;i++) this._kugelschritt(h);
    for(const k of [...this.kug]){ const e = Math.abs(k.z)>LZ-0.35 ? (k.z>0 ? 0 : 1) : null; if(e!=null){ this._tor(k,e); continue; } if(hyp(k.vx,k.vz)<0.7) k.ruh += dt; else k.ruh = 0; if(k.ruh>1.1){ k.ruh = 0; k.vx = rnd(-5,5); k.vz = -Math.sign(k.z||1)*rnd(6,9); } if(s.zu<=0 && hyp(k.x-s.x,k.z-s.z)<1.05){ s.zu = 13; const p = k.wer; if(p){ p.stats.sterne++; this.feed(`${p.m.name} trifft den Stern`,'#ffd23f'); } this.effekt.funken({ x:s.x, y:0.8, z:s.z },['#ffd23f','#ffffff'],26,{ v:6, hoch:6 }); this.klang.item(); if(this.kug.length+this.neu.length<3){ this.neu.push({ t:0.5, r:Math.sign(k.vz)||1 }); this.banner('Extrakugel!','',900,'#ffd23f'); } } }
    if(this.phase!=='play') return; const [a,b] = this.tp; if(a>=ZIEL || b>=ZIEL) this.teamVorbei(a===b ? null : a>b ? 0 : 1); else if(this.spiel>=ZEIT && a!==b) this.teamVorbei(a>b ? 0 : 1); else if(this.spiel>=ZEIT+NACH) this.teamVorbei(null); else if(this.spiel>=ZEIT && !this._nach){ this._nach = true; this.banner('Letzte Kugel!','Das nächste Tor entscheidet',1500,'#ffd23f'); } if(this.spiel<1) this._nach = false;
  }
  /** Neue Kugel: Ihr Weg wird vorausgerechnet. Sie kommt nur so ins Spiel, dass sie von selbst auf einem Arm landet und nie glatt durch die Mitte rollt */
  _kugel(r){
    let k = null, best = -1; for(let i=0;i<24 && best<1;i++){ const w = rnd(-1.1,1.1), n = { x:rnd(-1.6,1.6), z:r*rnd(1.5,2.1), vx:Math.sin(w)*4, vz:r*1.6 }, g = this._haltbar(n); if(g>best){ best = g; k = n; } } this.kug.push({ ...k, wer:null, ruh:0, wart:0.5, o:null });   /* liegt kurz still, damit man sie kommen sieht */
    if(this.klang.oft('neu',200)) this.klang.ton(520,0.15,{ vol:0.1, zu:1.6 }); this.effekt.funken({ x:k.x, y:0.6, z:k.z },['#ffffff','#ff5ad0'],10,{ v:3, hoch:3 }); }
  /** Rollt k bei ruhenden Armen auf einen Arm? 1: ja, gut zu treffen. Kleiner: weniger gut, 0: ins Loch */
  _haltbar(n){
    const k = { ...n }, h = 1/240, frei = (x,z)=>this.pilz.every(b=>hyp(x-b.x,z-b.z)>b.r+RB+0.05); if(!frei(k.x,k.z)) return -0.5; const s0 = Math.sign(k.z);
    for(let i=0;i<1400;i++){ this._rolle(k,h); for(const b of this.pilz) this._pilzstoss(k,b); const s = k.z>0 ? 1 : -1, z = k.z*s; if(z>LZ-0.6) return 0; if(z<PZ-4) continue;
      for(const g of [-1,1]){ const dx = -g*Math.cos(RUH), dz = Math.sin(RUH), x = k.x*s-g*PX, zz = z-PZ, u = klemm(x*dx+zz*dz,0,LEN); if(hyp(x-dx*u,zz-dz*u)<RB+RF+(1-u/LEN)*0.12) return (u>0.5 && u<LEN-0.5 ? 0.6 : 0.2)+(i*h>0.9 ? 0.2 : 0)+(k.vz*s<12.5 ? 0.1 : 0)+(s===s0 ? 0.1 : 0); } }
    return 0.1;
  }
  _rolle(k, h){ k.vz += (k.z>=0 ? 1 : -1)*G*h; const f = 1-0.1*h; k.vx *= f; k.vz *= f; const v = hyp(k.vx,k.vz); if(v>VM){ k.vx *= VM/v; k.vz *= VM/v; } k.x += k.vx*h; k.z += k.vz*h;
    for(const [a,b,c,d] of BANDE){ const ex = c-a, ez = d-b, u = klemm(((k.x-a)*ex+(k.z-b)*ez)/(ex*ex+ez*ez),0,1); this._prall(k,a+ex*u,b+ez*u,RB+0.02,0.5,0,0); } }
  /** Pilz stößt die Kugel weg. Liefert die Richtung oder null */
  _pilzstoss(k, b){ const dx = k.x-b.x, dz = k.z-b.z, e = hyp(dx,dz); if(!(e<b.r+RB && e>1e-4)) return null; const nx = dx/e, nz = dz/e; k.x = b.x+nx*(b.r+RB); k.z = b.z+nz*(b.r+RB); const vn = k.vx*nx+k.vz*nz, neu = Math.max(8.5,-vn*0.9); if(vn<neu){ k.vx += (neu-vn)*nx; k.vz += (neu-vn)*nz; } return [nx,nz]; }
  _tor(k, e){ const t = 1-e, p = k.wer && k.wer.team===t ? k.wer : null; this.kug.splice(this.kug.indexOf(k),1); k.o?.removeFromParent(); this.tp[t]++; this.teamStand(t,this.tp[t]); if(p){ p.stats.tore++; this.feed(`${p.m.name} versenkt die Kugel`,TEAM[t].f); } else this.feed(`Punkt für ${TEAM[t].kurz}`,TEAM[t].f); const wir = this.meinTeam()===t; this.effekt.konfetti({ x:0, y:0.6, z:(e ? -1 : 1)*LZ },wir ? 60 : 24); wir ? this.klang.gut() : this.klang.schlecht(); this.ruettel(0.3); if(this.kug.length+this.neu.length<2) this.neu.push({ t:0.9, r:e ? 1 : -1 }); for(const o of this.team(t)) o.freu = 0.9; }
  _kugelschritt(h){
    for(const t of [0,1]) for(const A of this.arme[t]){ const v = A.th; A.th = klemm(A.th+(A.an ? 8.4 : -6)*h,0,1); A.w = (A.th-v)/h*HUB; }
    for(const k of this.kug){ if(k.wart>0){ k.wart -= h; continue; } this._rolle(k,h);
      for(const b of this.pilz){ const n = this._pilzstoss(k,b); if(n){ const [nx,nz] = n; b.plop = 1; if(this.klang.oft('pilz',70)) this.klang.ton(640+b.r*260,0.09,{ vol:0.09, zu:1.3 }); this.effekt.funken({ x:b.x+nx*b.r, y:0.5, z:b.z+nz*b.r },['#ffffff','#ffd23f'],5,{ v:3, hoch:2 }); } }
      for(const p of this.kug) if(p!==k && !(p.wart>0)){ const dx = k.x-p.x, dz = k.z-p.z, e = hyp(dx,dz); if(e<RB*2 && e>1e-4){ const nx = dx/e, nz = dz/e, u = (RB*2-e)/2, w = (k.vx-p.vx)*nx+(k.vz-p.vz)*nz; k.x += nx*u; k.z += nz*u; p.x -= nx*u; p.z -= nz*u; if(w<0){ k.vx -= w*0.95*nx; k.vz -= w*0.95*nz; p.vx += w*0.95*nx; p.vz += w*0.95*nz; } } }
      const t = k.z>0 ? 0 : 1, s = t ? -1 : 1; if(k.z*s>PZ-4) for(const q of [0,1]){ const A = this.arme[t][q], g = q ? 1 : -1, w = RUH-A.th*HUB, dx = -g*Math.cos(w), dz = Math.sin(w), x = k.x*s-g*PX, z = k.z*s-PZ, u = klemm(x*dx+z*dz,0,LEN), vx = g*Math.sin(w)*-A.w*u, vz = -Math.cos(w)*A.w*u; if(this._prall(k,s*(g*PX+dx*u),s*(PZ+dz*u),RB+RF+(1-u/LEN)*0.12,A.w>0 ? 0.35 : 0.3,-s*vx,s*vz) && A.w>1 && A.wer && u>0.5){ if(k.wer!==A.wer || k.hit<this.spiel-0.3){ A.wer.stats.treffer++; if(this.klang.oft('arm',80)) this.klang.treffer(0.35); this.effekt.funken({ x:k.x, y:0.5, z:k.z },[TEAM[t].f,'#ffffff'],8,{ v:4, hoch:3 }); } k.wer = A.wer; k.hit = this.spiel; } } }
  }
  /** Kugel gegen den Punkt (x,z) einer Kante, die sich mit (wx,wz) bewegt */
  _prall(k, x, z, r, e, wx, wz){ const dx = k.x-x, dz = k.z-z, d = hyp(dx,dz); if(d>=r || d<1e-5) return false; const nx = dx/d, nz = dz/d; k.x = x+nx*r; k.z = z+nz*r; const v = (k.vx-wx)*nx+(k.vz-wz)*nz; if(v<0){ k.vx -= v*(1+e)*nx; k.vz -= v*(1+e)*nz; } return true; }
  rundeText(w){ const [a,b] = super.rundeText(w); return [a, this.sieg==null ? b : `${Math.max(...this.tp)} zu ${Math.min(...this.tp)}`]; }
  statusText(me){ if(!me) return ''; const S = this._seiten(me), z = this.spiel>ZEIT-15 && this.spiel<ZEIT ? `Noch ${Math.ceil(ZEIT-this.spiel)} s · ` : ''; return z+(S.length>1 ? 'Beide Arme' : `Dein Arm: ${S[0] ? 'rechts' : 'links'}`); }
  spannung(){ return klemm(Math.max(this.spiel/ZEIT,Math.max(...this.tp)/ZIEL),0,1); }
  /** Bots drücken, kurz bevor die Kugel auf ihrem Arm ankommt, mal zu früh, mal zu spät und manchmal gar nicht */
  _ki(p, dt){ const E = this.level, s = p.team ? -1 : 1; for(const k of this.kug){ const x = k.x*s, z = k.z*s, vz = k.vz*s; k.ki ||= {}; if(z<4){ k.ki[p.i] = null; continue; } if(vz<-1){ k.ki[p.i] = null; continue; } for(const q of this._seiten(p)){ const g = q ? 1 : -1, u = PX-g*x; if(u<0.35 || u>LEN+0.45) continue; const o = k.ki[p.i] ||= { v:rnd(-0.03,0.055)*(0.6+E.fehler*2.2), aus:rnd(0,1)<0.08+E.fehler*0.35, n:0 }; const d = PZ+u*Math.tan(RUH)-z-RB-RF; if(o.aus || o.n) continue; if(d/Math.max(vz,1.5)<0.055-o.v){ o.n = 1; p.tip = 0.2; p.tipS = q; } } } }
  // ----- Anzeige -----
  figur(p, dt){ const J = p.J; if(!J?.ArmL) return; p.druckT -= dt||0.016; if(p.freu>0){ p.freu -= dt||0.016; J.ArmL.rotation.x = J.ArmR.rotation.x = -2.9; p.body.position.y += Math.abs(Math.sin(this.t*12))*0.3; return; } if(this.phase==='end') return; const a = p.druckT>0 ? -0.7 : -1.35; J.ArmL.rotation.x = J.ArmR.rotation.x = a; if(J.Head) J.Head.rotation.x = 0.15; }
  optik(dt){
    this.weltTick(dt); const t = this.t, me = this._me(); this.arme.forEach((T,i)=>T.forEach((A,q)=>{ const s = i ? -1 : 1, g = q ? 1 : -1, w = RUH-A.th*HUB, o = this.armO[i][q], dx = -g*Math.cos(w)*s, dz = Math.sin(w)*s; o.position.set(s*g*PX,0,s*PZ); o.rotation.y = Math.atan2(-dz,dx); const m = me && this.phase!=='end' && me.team===i && this._seiten(me).includes(q), r = o.userData.r; r.visible = !!m; r.position.set(s*g*PX,0.62,s*PZ); r.scale.setScalar(1+Math.sin(t*5)*0.08); }));
    for(const k of this.kug){ if(!k.o){ k.o = new THREE.Mesh(this.kG,this.kM); k.o.castShadow = true; const h = new THREE.Mesh(this.hG ||= new THREE.RingGeometry(RB*0.9,RB*1.4,30).rotateX(-Math.PI/2),this.hM ||= neon('#ffffff',1.2,{ transparent:true, opacity:0.35, depthWrite:false })); h.position.y = -0.36; k.o.add(h); this.buehne.add(k.o); } k.o.position.set(k.x,RB-0.3,k.z); const v = hyp(k.vx,k.vz); if(v>7 && Math.random()<dt*70) this.effekt.staub({ x:k.x, y:0.15, z:k.z },k.wer ? TEAM[k.wer.team].f : '#ffffff',1,0.6); }
    this.pilz.forEach((b,i)=>{ b.plop = Math.max(0,b.plop-dt*4); const o = this.pO[i]; o.scale.set(1+b.plop*0.22,1-b.plop*0.2+Math.sin(t*3+i)*0.02,1+b.plop*0.22); }); const s = this.stern, o = this.sternO; o.visible = !!s && s.zu<=0 && this.phase==='play'; if(o.visible){ o.position.set(s.x,0.95+Math.sin(t*3)*0.12,s.z); o.rotation.y = t*2.4; }
    this.koennen('f',this.phase==='play' && me && this.spiel<7 ? (this._seiten(me).length>1 ? 'Linker und rechter Arm' : 'Dein Arm') : null,1,this._seiten(me||this.players[0]||{ team:0 }).length>1 ? 'A und D' : 'Leertaste');
  }
  kamera(dt, cam){ const H = this.players.filter(p=>p.m.human!=null), zw = H.length>1 && H[0].team!==H[1].team, s = this.meinTeam() ? -1 : 1, a = cam.aspect<1 ? klemm(1/cam.aspect*0.95,1,2) : 1; this._fov(cam,53); if(zw){ cam.position.set(23*a,24*a,0.01); cam.lookAt(1,0,0); return true; } if(this.phase==='end'){ const e = this.sieg==null ? s : this.sieg ? -1 : 1; cam.position.set(Math.sin(this.t*0.3)*4,6.5,e*(LZ+10)); cam.lookAt(0,0.4,e*6); return true; } cam.position.set(0,20.5*a,s*(LZ+6*a)); cam.lookAt(0,0,s*(a>1 ? 0.6 : -0.7)); return true; }
}
