// Minispiel „Völkerball“ (zwei Teams, 2–8 Spieler, gedacht als 3 gegen 3): Bälle aufheben, werfen, fangen.
// Wer getroffen wird, geht hinter das gegnerische Feld und wirft von dort weiter. Trifft man von dort jemanden, darf man zurück. Fangen wirft den Werfer raus und holt einen eigenen zurück.
import * as THREE from 'three';
import { Basis, klemm, hyp, winkel } from './basis.js';
import { V, rnd, pick, TAU, neon, stoff, klotz, leinwand, mat4 } from './kulisse.js';
import { weltBau, Sammler } from './welt.js';
import { mitTeams, leibchen, TEAM } from './teams.js';

export const INFO = {
  id:'voelkerball', name:'Völkerball', kategorie:'3 gegen 3', spieler:[2,8], ort:'Turnhalle der Zukunft', akzent:'#ff7a4a', musik:'voelkerball',
  regeln:'Werft alle Gegner ab. Wer fängt, wirft den Werfer raus.',
  tempo:7.6, sprung:8.4, schwer:22, keinFall:true, tod:-1e9, geist:null, neigung:0.34, sicht:66, zoom:{ start:8, max:18 }, flug:{ r:25, h:15, blick:0 }, staub:'#ffd8c0', fadenkreuz:true, zieltImmer:true,
  tasten:{ d:'Werfen', D:'WURF' }, hilfe:'Laufen: WASD · Werfen oder Fangen: Linksklick · Ausweichen: Leertaste', rundenText:'Eine Runde endet, wenn ein Team leer ist.',
  anleitung:[ { title:'Werfen', text:'Lauf über einen Ball, ziel und wirf mit Linksklick.' }, { title:'Zwei Leben', text:'Erst der zweite Treffer wirft dich raus.' }, { title:'Fangen', text:'Ohne Ball fängt der Linksklick. Dann ist der Werfer raus und einer von euch darf zurück.' }, { title:'Abgeworfen', text:'Du stehst jetzt hinter den Gegnern. Triff einen und du bist wieder drin.' } ],
};
const X = 11, Z = 6.6, AUS = 3.4, RB = 0.4, SCHLUSS = 60, STOPP = 180, WV = 20;

export class DodgeBall extends mitTeams(Basis) {
  constructor(o){ super(o, INFO); this.R = X+3; this.B = []; this._welt(); }
  mitte(){ return { x:0, y:0.5, z:0, r:13 }; }
  kameraGrenze(p){ p.y = Math.max(p.y,0.6); p.x = klemm(p.x,-X-AUS-3.6,X+AUS+3.6); p.z = klemm(p.z,-Z-3,Z+3); }
  _welt(){
    weltBau(this, { farben:['#ff7a4a',TEAM[0].f,TEAM[1].f], nebel:'#2a1a5a', himmel:{ oben:'#120a3a', mitte:'#5a2a8a', glut:'#ff9a6a', unten:'#241448', wolken:'#a86aff' }, licht:{ oben:'#fff4ee', unten:'#6a4a9a', hemi:1.55, stark:2.3, bereich:20, von:[-9,26,10], gegen1:TEAM[0].f, gegen2:TEAM[1].f }, stadt:{ innen:70, haus:['#241a58','#341f66'], dunst:'#6a3a8a' }, fans:{ r:22, y:0, stufen:4, bogen:[[0.55,2.59],[3.69,5.73]], farbe:'#3a2a78', licht:'#ff7a4a' } });
    const W0 = (X+AUS)*2, bod = leinwand(1536,768,(g,W,H)=>{ const s = W/W0, cx = W/2, cy = H/2; g.fillStyle = '#d9a468'; g.fillRect(0,0,W,H); for(let y=0;y<H;y+=24){ for(let x=-(y*7%160);x<W;x+=160){ g.fillStyle = `rgba(${(x+y)%3 ? '120,60,20' : '255,220,170'},${0.05+((x*7+y*13)%10)/90})`; g.fillRect(x,y,158,22); } } for(const t of [0,1]){ g.fillStyle = TEAM[t].d; g.globalAlpha = 0.62; g.fillRect(t ? cx : cx-X*s,cy-Z*s,X*s,Z*2*s); g.globalAlpha = 0.3; g.fillStyle = TEAM[1-t].f; g.fillRect(t ? cx+X*s : 0,0,AUS*s,H); g.globalAlpha = 1; } g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(cx-X*s,cy-Z*s,X*2*s,Z*2*s); g.beginPath(); g.moveTo(cx,cy-Z*s); g.lineTo(cx,cy+Z*s); g.stroke(); g.lineWidth = 6; for(const q of [-1,1]){ g.beginPath(); g.arc(cx,cy,2.4*s,0,TAU); g.stroke(); g.setLineDash([26,18]); g.beginPath(); g.moveTo(cx+q*X*0.55*s,cy-Z*s); g.lineTo(cx+q*X*0.55*s,cy+Z*s); g.stroke(); g.setLineDash([]); } });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(W0,W0/2).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:bod, roughness:0.72, metalness:0.05 })); b.receiveShadow = true; this.world.add(b); const S = new Sammler(), D = W0/4; S.kiste(0,-1.3,0,W0+2.4,1.28,W0/2+2.4,'#efe6ff',0.9).kiste(0,-2.4,0,W0,1.1,W0/2,'#5a3aa8',0.8); for(const q of [-1,1]){ S.kiste(0,0,q*(D+0.3),W0+1,0.55,0.35,'#5a3aa8').neon(0,1.9,q*(D+0.3),W0+0.8,0.07,0.1,'#ff7a4a').kiste(q*(W0/2+0.3),0,0,0.35,0.55,W0/2+1,'#5a3aa8').neon(q*(W0/2+0.3),0.58,0,0.1,0.07,W0/2+0.8,TEAM[q<0 ? 0 : 1].f,2); for(let i=0;i<11;i++) S.rohr((i-5)*W0/10,0.5,q*(D+0.3),0.05,1.4,'#c8b8ff',0.05,8);
      S.kiste(q*(W0/2+5.2),-0.4,0,0.4,6.4,8,'#3a2a78',0.15).neon(q*(W0/2+4.95),5.7,0,0.06,0.14,7.4,TEAM[q<0 ? 0 : 1].f,2); for(let k=0;k<3;k++) S.glut(new THREE.TorusGeometry(0.8,0.09,8,30).rotateY(Math.PI/2),TEAM[q<0 ? 0 : 1].f,mat4(q*(W0/2+4.92),3.4,(k-1)*2.3),1.8); }
    this.world.add(S.netz()); const glas = new THREE.MeshBasicMaterial({ color:'#ffe0d0', transparent:true, opacity:0.08, side:THREE.DoubleSide, depthWrite:false }); for(const q of [-1,1]){ const w = new THREE.Mesh(new THREE.PlaneGeometry(W0+0.6,1.4),glas); w.position.set(0,1.2,q*(D+0.3)); this.world.add(w); const v = new THREE.Mesh(new THREE.PlaneGeometry(W0/2+0.6,1.4).rotateY(Math.PI/2),glas); v.position.set(q*(W0/2+0.3),1.2,0); this.world.add(v); } this.D = D;
    this.bM = [0,1,2].map(i=>{ const m = new THREE.MeshStandardMaterial({ color:i===2 ? '#ffffff' : TEAM[i].f, roughness:0.35, emissive:i===2 ? '#ffb090' : TEAM[i].f, emissiveIntensity:i===2 ? 0.25 : 0.7 }); return m; }); this.bG = new THREE.SphereGeometry(RB,24,18); this.bR = new THREE.TorusGeometry(RB*1.01,0.035,8,30);
  }
  statistik(){ return { treff:0, fang:0, zurueck:0 }; }
  auszeichnungen(){ return [ { title:'Kanonenarm', stat:'treff', min:2, text:v=>`${v} Gegner abgeworfen` }, { title:'Klebehände', stat:'fang', min:1, text:v=>`${v} Bälle gefangen` }, { title:'Stehaufmännchen', stat:'zurueck', min:1, text:v=>`${v}× zurück ins Feld gekämpft` } ]; }
  aufbau(n){ for(const b of this.B) b.o?.removeFromParent(); this.B = []; const m = n<4 ? 2 : n<7 ? 3 : 4; for(let i=0;i<m;i++) this._ball(0,(i-(m-1)/2)*2.6); this.mehr = 14; this.ernst = false; }
  _ball(x, z){ const o = new THREE.Group(), k = new THREE.Mesh(this.bG,this.bM[2]), r = new THREE.Mesh(this.bR,stoff('#ff7a4a')); k.castShadow = true; o.add(k,r); this.buehne.add(o); this.B.push({ x, y:RB, z, vx:0, vy:0, vz:0, p:null, von:null, scharf:false, o, k }); }
  teamPlatz(t, k, von){ const s = t ? 1 : -1; return { x:s*(5+k%2*3), z:(k-(von-1)/2)*Math.min(3.6,10/von), y:0, face:-s*Math.PI/2 }; }
  teamBereit(){ for(const p of this.players){ Object.assign(p,{ ball:null, draus:false, cd:0, fang:0, fcd:0, wurf:0, leben:(this.players.length>6 ? 2 : 3)+(p.nr===0 ? Math.max(0,this.groesse[1-p.team]-this.groesse[p.team]) : 0), schutz:0 }); leibchen(p); this._zeig(p); } this._feldZahl(); }
  _zeig(p){ this.stand(p,p.draus ? 'draußen' : p.leben>1 ? '♥'.repeat(p.leben) : '♥'); }
  _feldZahl(){ for(const t of [0,1]) this.teamStand(t,this.team(t).filter(p=>!p.draus).length); }
  boden(){ return 0; }
  waende(p){ const s = p.team ? 1 : -1; if(p.draus){ p.pos.x = -s*klemm(-p.pos.x*s,X+0.5,X+AUS-0.4); p.pos.z = klemm(p.pos.z,-this.D+0.5,this.D-0.5); } else { p.pos.x = s*klemm(p.pos.x*s,0.35,X-0.25); p.pos.z = klemm(p.pos.z,-Z+0.25,Z-0.25); } }
  // ----- Werfen und Fangen -----
  aktion(p){
    if(p.cd>0) return false; const b = p.ball; if(!b){ if(p.fcd>0 || p.draus) return false; p.fang = 0.42; p.fcd = 1.1; this.klang.oft('fang',80) && this.klang.wusch(); return false; } p.cd = 0.35; p.wurf = 0.3; p.ball = null; const x = Math.sin(p.face), z = Math.cos(p.face); let zx = x, zz = z, bw = p.bot ? 2 : 0.985; for(const o of this.players) if(o.team!==p.team && !o.draus){ const dx = o.pos.x+o.vel.x*0.12-p.pos.x, dz = o.pos.z+o.vel.z*0.12-p.pos.z, d = hyp(dx,dz)||1, w = (dx*x+dz*z)/d; if(w>bw){ bw = w; zx = x+(dx/d-x)*0.7; zz = z+(dz/d-z)*0.7; } } const l = hyp(zx,zz)||1; Object.assign(b,{ p:null, von:p, scharf:true, x:p.pos.x+x*0.7, y:p.y+1.35, z:p.pos.z+z*0.7, vx:zx/l*WV, vz:zz/l*WV, vy:1.5, t:0 }); this.klang.rausch(0.16,{ vol:0.2, f:2200, bis:500 }); return true;
  }
  _raus(p, w, wie){
    const o = { x:p.pos.x, y:p.y+1, z:p.pos.z }; this.klang.treffer(1); this.effekt.ausbruch(o,TEAM[p.team].f,0.9); this.effekt.funken(o,['#ffffff',TEAM[p.team].f],26,{ v:7, hoch:5 }); this.ruettel(p.m.human!=null ? 0.8 : 0.2); if(p.ball){ Object.assign(p.ball,{ p:null, scharf:false, vx:rnd(-2,2), vz:rnd(-2,2), vy:3 }); p.ball = null; } if(--p.leben>0){ p.schutz = 1.5; this._zeig(p); this.stoss(p,(p.team ? 1 : -1)*7,rnd(-2,2),5,0.4); return; }
    p.draus = true; p.leben = 0; p.schutz = 0; p.fang = 0; const s = p.team ? 1 : -1; p.pos.x = -s*(X+1.8); p.pos.z = klemm(p.pos.z,-4,4); p.y = 0; p.vel.set(0,0,0); p.face = s*Math.PI/2; if(p.m.human===0){ this.camYaw = p.face; this.banner(wie==='fang' ? 'Gefangen!' : 'Abgeworfen!',this.ernst ? 'Hilf deinem Team von hinten' : 'Triff einen Gegner von hinten, dann darfst du zurück',1700,'#ff9a8b'); } this.effekt.blitz({ x:p.pos.x, y:1, z:p.pos.z },TEAM[p.team].f,3); this.klang.raus(); this.feed(w ? wie==='fang' ? `${w.m.name} fängt den Ball von ${p.m.name}` : `${w.m.name} trifft ${p.m.name}` : `${p.m.name} ist raus`,w ? TEAM[w.team].f : '#ffffff'); this._zeig(p); this._feldZahl(); this.jubel?.(0.8);
  }
  _rein(p){ if(!p.draus || this.ernst) return; p.draus = false; p.leben = 1; p.schutz = 1.6; p.stats.zurueck++; if(p.ball){ p.ball.p = null; p.ball = null; } const o = this.teamPlatz(p.team,p.nr,this.groesse[p.team]); p.pos.x = o.x; p.pos.z = o.z; p.y = 0; p.vel.set(0,0,0); p.face = o.face; if(p.m.human===0) this.camYaw = o.face; if(p.m.human!=null) this.banner('Wieder drin!','',900,'#7cff9b'); this.feed(`${p.m.name} ist wieder drin`,TEAM[p.team].f); this.effekt.blitz({ x:o.x, y:1, z:o.z },TEAM[p.team].f,3); this.klang.item(); this._zeig(p); this._feldZahl(); }
  immer(dt){
    for(const p of this.players){ p.cd -= dt; p.fang -= dt; p.fcd -= dt; p.wurf -= dt; if(p.schutz>0) p.schutz -= dt; } if(this.phase!=='play' && this.phase!=='end') return; const W = X+AUS-RB+0.1, D = this.D-RB+0.1;
    for(const b of this.B){
      if(b.p){ const p = b.p, x = Math.sin(p.face), z = Math.cos(p.face); b.x = p.pos.x+z*-0.42+x*0.35; b.y = p.y+1.15; b.z = p.pos.z+x*0.42+z*0.35; continue; } b.t = (b.t||0)+dt; b.vy -= (b.scharf ? 5 : 20)*dt; b.x += b.vx*dt; b.y += b.vy*dt; b.z += b.vz*dt; if(b.y<RB){ b.y = RB; if(b.vy<-2) this.klang.oft('auf',90) && this.klang.ton(140,0.08,{ vol:0.09, zu:0.7 }); b.vy = b.vy<-1.5 ? -b.vy*0.55 : 0; b.scharf = false; } if(!b.scharf){ const r = Math.exp(-dt*(b.y<RB+0.05 ? 0.9 : 0.2)); b.vx *= r; b.vz *= r; }
      if(Math.abs(b.x)>W && b.vx*b.x>0){ b.x = Math.sign(b.x)*W; b.vx *= -0.5; b.scharf = false; this.klang.oft('band',90) && this.klang.ton(220,0.09,{ vol:0.08 }); } if(Math.abs(b.z)>D && b.vz*b.z>0){ b.z = Math.sign(b.z)*D; b.vz *= -0.5; b.scharf = false; } if(!b.scharf && Math.abs(b.z)>Z && b.y<0.6) b.vz -= Math.sign(b.z)*6*dt;
      if(this.phase!=='play') continue;
      if(b.scharf){ const w = b.von; for(const p of this.players){ if(p.team===w.team || p.draus || p.schutz>0 || hyp(b.x-p.pos.x,b.z-p.pos.z)>RB+0.5 || b.y<p.y-0.05 || b.y>p.y+2.1) continue; const vorn = -(b.vx*Math.sin(p.face)+b.vz*Math.cos(p.face))/WV; if(p.fang>0 && !p.ball && vorn>-0.1){ p.fang = 0; p.ball = b; b.p = p; b.scharf = false; p.stats.fang++; this.klang.item(); this.effekt.funken({ x:b.x, y:b.y, z:b.z },['#7cff9b','#ffffff'],24,{ v:5 }); this.zahl({ x:p.pos.x, y:2.6, z:p.pos.z },'Gefangen!','#7cff9b'); if(!w.draus) this._raus(w,p,'fang'); const h = this.team(p.team).filter(q=>q.draus)[0]; if(h) this._rein(h); } else { b.vx *= -0.25; b.vz *= -0.25; b.vy = 4; b.scharf = false; w.stats.treff++; this._raus(p,w); if(w.draus) this._rein(w); } break; } }
      else if(b.y<1.2 && b.t>0.25) for(const p of this.players) if(!p.ball && p.cd<=0 && hyp(b.x-p.pos.x,b.z-p.pos.z)<1.05 && p.y<1){ p.ball = b; b.p = p; b.von = p; p.halt = 0; if(p.m.human!=null) this.klang.muenze(2); break; }
    }
  }
  regie(dt){
    this._feldZahl();
    for(const p of this.players) if(p.ball){ p.halt = (p.halt||0)+dt; if(p.halt>7){ const b = p.ball; p.ball = null; Object.assign(b,{ p:null, scharf:false, vx:(p.team ? -1 : 1)*(p.draus ? -9 : 9), vz:0, vy:4, t:0 }); p.cd = 1; if(p.m.human!=null) this.banner('Zu lange gehalten!','',800,'#ff9a8b'); } }
    if(this.spiel>this.mehr && this.B.length<7){ this.mehr += 8; this._ball(0,rnd(-4,4)); const b = this.B[this.B.length-1]; b.y = 9; this.banner('Noch ein Ball!','',800,'#ff7a4a'); this.klang.alarm(); }
    if(!this.ernst && this.spiel>=SCHLUSS){ this.ernst = true; this.banner('Jetzt zählt’s!','Wer raus ist, bleibt draußen',1900,'#ff7a4a'); this.klang.finale(); }   // ohne Uhr, aber ohne endloses Rein und Raus
    const N = [0,1].map(t=>this.team(t).filter(p=>!p.draus).length); if(!N[0] || !N[1]) this.teamVorbei(N[0] ? 0 : N[1] ? 1 : null); else if(this.spiel>=STOPP) this.teamVorbei(N[0]===N[1] ? null : N[0]>N[1] ? 0 : 1);
  }
  rundeText(w){ const [a,b] = super.rundeText(w); return [a, this.sieg==null ? b : `noch ${this.team(this.sieg).filter(p=>!p.draus).length} im Feld`]; }
  statusText(me){ if(!me) return 'Völkerball'; return me.draus ? [this.ernst ? 'Hilf deinem Team von hinten' : 'Triff einen Gegner, um zurückzukommen',true] : me.ball ? me.halt>4.5 ? ['Wirf!',true] : 'Du hast einen Ball' : TEAM[me.team].name; }
  spannung(){ return klemm(this.spiel/SCHLUSS,0,1); }
  bot(p, dt){
    const E = this.level, A = p.ai, s = p.team ? 1 : -1; A.t -= dt; const G = this.players.filter(o=>o.team!==p.team && !o.draus); let zx = p.pos.x, zz = p.pos.z, ziel = null, akt = false, spr = false;
    if(A.t<=0){ A.t = rnd(0.6,1.4); A.wx = p.draus ? -s*(X+rnd(0.8,2.6)) : s*rnd(4,9.5); A.wz = rnd(-Z+0.8,Z-0.8); }
    // Anfliegende Bälle: fangen, springen oder zur Seite
    if(!p.draus) for(const b of this.B) if(b.scharf && b.von.team!==p.team){ const dx = p.pos.x-b.x, dz = p.pos.z-b.z, d = hyp(dx,dz), v = hyp(b.vx,b.vz)||1, n = (dx*b.vx+dz*b.vz)/v, q = Math.abs(dx*b.vz-dz*b.vx)/v; if(n<0 || n>9 || q>1.1) continue; if(b.reak!==p){ b.reak = p; const r = Math.random(); A.tu = r<0.2-E.fehler*0.2 ? 'fang' : r<0.7-E.fehler*0.5 ? 'weg' : r<0.88-E.fehler*0.45 ? 'spring' : ''; } if(A.tu==='fang'){ ziel = { x:-b.vx/v, z:-b.vz/v }; if(n<5.5) akt = !p.ball; } else if(A.tu==='spring'){ if(n<5) spr = true; } if(A.tu==='weg'){ const k = (dx*b.vz-dz*b.vx)>0 ? 1 : -1; return { x:b.vz/v*k, z:-b.vx/v*k, sprung:false }; } }
    if(p.ball){ if(A.ball!==p.ball){ A.ball = p.ball; A.w = rnd(0.9,2.6)+E.denk*2; A.zi = null; } A.w -= dt; if(!A.zi || A.zi.draus) A.zi = G.length ? pick(G) : null; const o = A.zi; if(o){ const d = hyp(o.pos.x-p.pos.x,o.pos.z-p.pos.z), T = d/WV; A.f ??= 0; const x = o.pos.x+o.vel.x*T*0.8-p.pos.x, z = o.pos.z+o.vel.z*T*0.8-p.pos.z, l = hyp(x,z)||1, f = A.f; ziel = { x:x/l+z/l*f, z:z/l-x/l*f }; if(A.w<=0 && Math.abs(winkel(Math.atan2(ziel.x,ziel.z)-p.face))<0.12){ akt = true; A.f = rnd(-1,1)*(0.13+E.fehler*0.35); } } if(!p.draus && A.w>0.4){ zx = s*2; zz = A.wz; } else { zx = A.wx; zz = A.wz; } }
    else if(!akt){ let b = null, bd = 1e9; for(const k of this.B){ if(k.p || k.scharf) continue; const mein = p.draus ? -k.x*s>X-0.2 : k.x*s>-0.7 && k.x*s<X+0.6; if(!mein) continue; const d = hyp(k.x-p.pos.x,k.z-p.pos.z)+(this.team(p.team).some(o=>o!==p && !o.ball && o.draus===p.draus && hyp(o.pos.x-k.x,o.pos.z-k.z)<hyp(p.pos.x-k.x,p.pos.z-k.z)) ? 6 : 0); if(d<bd){ bd = d; b = k; } } if(b){ zx = b.x; zz = b.z; } else { zx = A.wx; zz = A.wz; } const g = G[0]; if(!ziel && g) ziel = null; }
    let x = zx-p.pos.x, z = zz-p.pos.z; const e = hyp(x,z); if(e<0.3) x = z = 0; else { x /= e; z /= e; } return { x, z, ziel, aktion:akt, sprung:spr };
  }
  figur(p){ const J = p.J; if(!J?.ArmR) return; if(p.wurf>0) J.ArmR.rotation.x = -2.8+(1-p.wurf/0.3)*2.4; else if(p.fang>0){ J.ArmL.rotation.x = J.ArmR.rotation.x = -1.6; } else if(p.ball) J.ArmR.rotation.x = -1.3; if(p.schutz>0) p.body.visible = Math.sin(this.t*30)>-0.4; else p.body.visible = true; }
  optik(dt){
    this.weltTick(dt); for(const b of this.B){ b.o.position.set(b.x,b.y,b.z); if(!b.p){ b.o.rotation.x += b.vz*dt*1.8; b.o.rotation.z -= b.vx*dt*1.8; } b.k.material = b.scharf || b.p ? this.bM[(b.p||b.von).team] : this.bM[2]; if(b.scharf) this.effekt.hauch({ x:b.x, y:b.y, z:b.z },TEAM[b.von.team].f,1,{ gross:0.7, a:0.6, leben:0.28, add:0.6 }); else if(!b.p && b.y<0.6 && Math.random()<dt*2.5) this.effekt.funken({ x:b.x, y:b.y+0.3, z:b.z },'#ffffff',1,{ v:1, hoch:2 }); }
    for(const p of this.players) if(p.fang>0.38) this.effekt.welle({ x:p.pos.x, y:p.y+1, z:p.pos.z },'#7cff9b',1.2,0.25);
    const me = this._me(); if(me && this.phase==='play'){ this.koennen('s',me.ball ? 'Werfen' : 'Fangen',me.ball ? 1 : me.draus ? 0 : 1-klemm(me.fcd/1.1,0,1),'Linksklick',me.ball ? '#ff7a4a' : '#7cff9b'); } else this.koennen('s',null);
  }
}
