// Minispiel „Elfmeter“ (1 gegen 1, 2–8 Spieler, Idee von Claude): Abwechselnd schießen und halten, alle Paare gleichzeitig, jeder sieht das Tor aus seiner Sicht.
// Beim Schießen pulsiert ein Kreis: Je kleiner er beim Klick ist, desto genauer der Schuss. Im Tor zeigt ein Ring kurz, wo der Ball ankommt.
import * as THREE from 'three';
import { klemm, hyp } from './basis.js';
import { Schiene, zu } from './schiene.js';
import { rnd, TAU, neon, leinwand, mat4, zuschauer } from './kulisse.js';
import { weltBau, Sammler } from './welt.js';
import { mitPaaren, DF } from './duelle.js';

export const INFO = {
  id:'elfmeter', name:'Elfmeter', kategorie:'1 gegen 1', spieler:[2,8], ort:'Stadion über den Wolken', akzent:'#5ce07a', musik:'elfmeter', runden:3, abstand:27, bis:99, zeit:95,
  regeln:'Schieß deine Elfmeter rein und halte die vom Gegner!', handy:{ stick:false, t:[] }, springen:false, geist:null, stupsen:false, freieMaus:true, tod:-1e9, keinFall:true, flug:{ r:18, h:8, blick:1 }, css:'.mg.elfmeter{cursor:crosshair}',
  hilfe:'Linksklick ins Tor: Schießen oder Hechten', rundenText:'Jede Runde ein neuer Gegner.', eigeneTasten:[['Linksklick','Schießen und Hechten'],['WASD + Leertaste','Zielen und los'],['Pfeile + Enter','Spieler 2']],
  anleitung:[ { title:'Schießen', text:'Klick ins Tor, wenn der Kreis klein ist. Dann geht der Ball genau dorthin.' }, { title:'Halten', text:'Sobald der Ball fliegt, klick dorthin, wo er ankommt.' }, { title:'Sieg', text:'Jeder schießt viermal. Steht es dann gleich, geht es Schuss um Schuss weiter.' } ],
};
const TZ = -7, HW = 3.6, HT = 2.75, BZ = 4, BR = 0.27, SCH = 2, LAUF = 0.42, FLUG = 0.95, ZIELZEIT = 5, HT0 = 11;

export class PenaltyDuel extends mitPaaren(Schiene) {
  constructor(o){ super(o, INFO); this.R = 16; this.weiterDanach = true; this._welt(); }
  mitte(){ return { x:this._schau()?.x || 0, y:1.5, z:-2, r:10 }; }
  paarPlatz(q, s){ const x = q?.x||0; return s ? { x, z:TZ+0.4, y:0, face:0 } : { x:x-1.1, z:BZ+2.4, y:0, face:Math.PI }; }
  _welt(){
    weltBau(this, { welt:'inseln', weltFarben:{ dunst:'#a8dcff' }, farben:['#5ce07a',...DF], nebel:'#9ad4ff', dichte:0.0016, himmel:{ oben:'#1f62d8', mitte:'#69b8ff', glut:'#fff0c0', unten:'#a8dcff', sterne:0, wolken:'#ffffff', glutH:4 }, licht:{ oben:'#ffffff', unten:'#7ac08a', hemi:1.2, sonne:'#fff4d8', stark:2.0, bereich:46, von:[-12,24,12], gegen1:DF[0], gegen2:DF[1] } });
    this.ballG = new THREE.SphereGeometry(BR,24,18); const bk = leinwand(512,256,(g,W,H)=>{ g.fillStyle = '#ffffff'; g.fillRect(0,0,W,H); g.fillStyle = '#1c2458'; for(let y=0;y<4;y++) for(let x=0;x<6;x++){ const r = 19; g.beginPath(); g.ellipse((x+(y%2)/2)*W/6+20,(y+0.5)*H/4,r/Math.max(0.45,Math.sin((y+0.5)/4*Math.PI)),r,0,0,TAU); g.fill(); } }); this.ballM = new THREE.MeshStandardMaterial({ map:bk, roughness:0.45 });
    const nt = leinwand(256,256,(g,W)=>{ g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.strokeRect(0,0,W,W); }); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; this.netzM = new THREE.MeshBasicMaterial({ map:nt, transparent:true, opacity:0.55, side:THREE.DoubleSide, depthWrite:false });
    this.ebene = new THREE.Mesh(new THREE.PlaneGeometry(26,16),new THREE.MeshBasicMaterial({ visible:false, side:THREE.DoubleSide })); this.ebene.position.set(0,3,TZ); this.world.add(this.ebene);
  }
  statistik(){ return { tore:0, gehalten:0, daneben:0, pfosten:0 }; }
  auszeichnungen(){ return [ { title:'Eiskalt', stat:'tore', min:5, text:v=>`${v} Elfmeter verwandelt` }, { title:'Krake', stat:'gehalten', min:3, text:v=>`${v} Bälle gehalten` }, { title:'Wolkenschießer', stat:'daneben', min:2, text:v=>`${v}× am Tor vorbei` } ]; }
  aufbau(){
    const n = this._p.length; if(this._bn===n) return; this._bn = n; this.bau?.traverse(o=>o.geometry?.dispose()); this.bau?.removeFromParent(); this.fans?.removeFromParent(); const S = new Sammler(), O = [], G = this.bau = new THREE.Group();
    for(let i=0;i<n;i++){ const x = this.mitteX(i); S.kiste(x,-0.8,0,19,0.75,38,'#e8eefc',1.6); for(let k=0;k<12;k++) S.kiste(x,-0.06,(k-5.5)*2.1,17,0.06,2.1,k%2 ? '#4cc466' : '#3db458',0.01); S.geo(new THREE.CylinderGeometry(9,2,8,10).scale(1,1,1.9),'#b89a86',mat4(x,-4.8,0));
      const w = (a,b,c,d)=>S.kiste(x+a,0.0,b,c,0.015,d,'#ffffff',0.004); w(0,TZ,13.5,0.13); w(0,TZ+5,9.6,0.12); w(-4.8,TZ+2.5,0.12,5); w(4.8,TZ+2.5,0.12,5); S.geo(new THREE.CircleGeometry(0.17,20).rotateX(-Math.PI/2),'#ffffff',mat4(x,0.02,BZ)); S.geo(new THREE.RingGeometry(3.4,3.52,40,1,0,Math.PI).rotateX(-Math.PI/2).rotateY(Math.PI),'#ffffff',mat4(x,0.02,TZ+5));
      for(const q of [-1,1]){ S.rohr(x+q*(HW+0.09),0,TZ,0.09,HT+0.09,'#ffffff',0.09,16); S.geo(new THREE.CylinderGeometry(0.05,0.05,2.0,8).rotateX(Math.PI/2),'#dfe6ff',mat4(x+q*(HW+0.09),0.06,TZ-1)); S.geo(new THREE.CylinderGeometry(0.05,0.05,3.05,8).rotateX(0.76),'#dfe6ff',mat4(x+q*(HW+0.09),HT/2,TZ-1.05)); } S.geo(new THREE.CylinderGeometry(0.09,0.09,HW*2+0.36,16).rotateZ(Math.PI/2),'#ffffff',mat4(x,HT+0.09,TZ));
      for(const q of [-1,1]) for(let r=0;r<3;r++){ const z = q<0 ? -13.2-r*1.7 : 12-(-r*1.7), h = 0.5+r*0.95; S.kiste(x,-0.1,z,17.4,h+0.1,1.7,['#3f7ae0','#2f66cc','#2456b4'][r],0.08); S.neon(x,h-0.06,z-q*0.86,17.2,0.07,0.05,q<0 ? DF[1] : DF[0],1.5); for(let k=0;k<13;k++) if(Math.random()<0.9) O.push({ x:x+(k-6)*1.27+rnd(-0.15,0.15), y:h, z:z+q*0.1, a:q<0 ? 0 : Math.PI }); }
      for(const q of [-1,1]){ for(let k=0;k<5;k++) S.kiste(x+q*8.9,-0.05,-8+k*4.2,0.25,0.85,4,k%2 ? '#ffffff' : ['#ff6a5a','#ffd23f'][k>>1&1],0.05); for(const z of [-11.4,10.4]) S.rohr(x+q*8.8,0,z,0.12,7.2,'#ffffff').kiste(x+q*8.8,7,z,1.9,1,0.3,'#e8eefc',0.1).glut(new THREE.BoxGeometry(1.6,0.7,0.1),'#fff6d0',mat4(x+q*8.8,7.5,z-Math.sign(z)*0.2),1.6); }
      const N = (w,h,m)=>{ const g = new THREE.PlaneGeometry(w,h), u = g.attributes.uv; for(let j=0;j<u.count;j++) u.setXY(j,u.getX(j)*w*3.4,u.getY(j)*h*3.4); const e = new THREE.Mesh(g,this.netzM); e.applyMatrix4(m); G.add(e); }; N(HW*2+0.18,3.45,mat4(x,HT/2,TZ-1.05,-Math.PI/2+0.92+Math.PI/2-0.27,0,0)); for(const q of [-1,1]){ const s = new THREE.Shape(); s.moveTo(0,0); s.lineTo(0,HT); s.lineTo(-2.1,0); s.closePath(); const g = new THREE.ShapeGeometry(s), u = g.attributes.uv; for(let j=0;j<u.count;j++) u.setXY(j,u.getX(j)*3.4,u.getY(j)*3.4); const e = new THREE.Mesh(g,this.netzM); e.position.set(x+q*(HW+0.09),0,TZ); e.rotation.y = -Math.PI/2; G.add(e); } }
    G.add(S.netz({ metalness:0.02, roughness:0.75 })); this.fans = zuschauer(O); this.jubel = k=>this.fans.userData.jubel(k); this.buehne.add(G,this.fans);
  }
  paarBereit(q){ Object.assign(q,{ nr:0, sch:[0,0], ph:'stell', t:0, bx:0, by:1, cu:0, h:null, aus:null, bz:BZ, blx:0, bly:BR, dreh:0, pkt:[[],[]] }); const b = q.ball = new THREE.Mesh(this.ballG,this.ballM); b.castShadow = true; q.ring = new THREE.Mesh(new THREE.RingGeometry(0.86,1,44),neon('#ffffff',1.8,{ transparent:true, depthTest:false, side:THREE.DoubleSide })); q.kern = new THREE.Mesh(new THREE.CircleGeometry(0.09,18),neon('#ffffff',2,{ transparent:true, depthTest:false, side:THREE.DoubleSide })); q.wo = new THREE.Mesh(new THREE.RingGeometry(0.34,0.46,36),neon('#ffd23f',2.2,{ transparent:true, depthTest:false, side:THREE.DoubleSide })); q.ring.renderOrder = q.kern.renderOrder = q.wo.renderOrder = 7; this.rb.add(b,q.ring,q.kern,q.wo); q.d.forEach(a=>Object.assign(a,{ zx:0, zy:1.3, ki:null })); this._stell(q); }
  /** Wer schießt gerade? */
  _sch(q){ return q.d[q.nr%2]; } _tw(q){ return q.d[1-q.nr%2]; }
  _stell(q){ q.ph = 'stell'; q.t = 0; q.h = null; q.aus = null; q.blx = 0; q.bly = BR; q.bz = BZ; for(const a of q.d){ a.ki = null; a.zx = 0; a.zy = 1.3; } }
  // ----- Eingabe -----
  _ringR(q){ return 0.14+0.92*(0.5+0.5*Math.cos(q.t*4.6)); }
  klick(x, y){ const p = this._me(); if(!p?.q || p.q.zu) return; this.ebene.position.x = p.q.x; this.ebene.updateMatrixWorld(); const t = this.strahl(x,y,[this.ebene]); if(t) this._los_(p,t.point.x-p.q.x,t.point.y); }
  druck(p, a){ if(a===0 && p.a && !p.q.zu) this._los_(p,p.a.zx,p.a.zy); }
  _los_(p, x, y){ const q = p.q, a = p.a; a.zx = klemm(x,-HW-1,HW+1); a.zy = klemm(y,0.2,HT+1); if(a===this._sch(q)){ if(q.ph!=='ziel' || q.t<0.3 || a.weg===q.nr) return; a.weg = q.nr; const r = this._ringR(q), w = performance.now()*0.0137%TAU, k = 0.35+performance.now()*0.0071%0.65; this.will(p,`s|${q.nr}|${(a.zx+Math.cos(w)*r*k).toFixed(3)}|${(a.zy+Math.sin(w)*r*k*0.8).toFixed(3)}|${(Math.sin(w*3.1)*0.55).toFixed(3)}`); } else if(q.ph==='flug' && !q.h) this.will(p,`h|${q.nr}|${a.zx.toFixed(3)}|${a.zy.toFixed(3)}|0`); else this.klang.tick(0.5); }
  tat(p, w){ const [art,n,x,y,c] = w.split('|'), q = p.q, X = +x, Y = +y; if(!q || q.zu || +n!==q.nr || !isFinite(X+Y+ +c)) return; if(art==='s' && p.a===this._sch(q) && q.ph==='ziel') this._schuss(q,X,Y,klemm(+c,-0.6,0.6)); else if(art==='h' && p.a===this._tw(q) && q.ph==='flug' && !q.h) this._hecht(q,X,Y); }
  _schuss(q, x, y, c){ q.bx = klemm(x,-HW-2.2,HW+2.2); q.by = klemm(y,BR,HT+2.2); q.cu = c; q.ph = 'lauf'; q.t = 0; }
  _hecht(q, x, y){ q.h = { x:klemm(x,-HW,HW), y:klemm(y,0.25,HT), t:q.t }; if(this._schau()===q) this.klang.wusch(); }
  _hand(q, t){ if(!q.h) return null; const d = hyp(q.h.x,q.h.y-1.3), k = klemm((t-q.h.t)*HT0/Math.max(0.4,d),0,1); return [q.h.x*k,1.3+(q.h.y-1.3)*k,k]; }
  // ----- Ablauf -----
  duell(q, dt, an){
    q.t += dt; const mein = this._schau()===q, A = this._sch(q), T = this._tw(q);
    if(q.ph==='stell'){ if(an && q.t>0.95){ q.ph = 'ziel'; q.t = 0; if(mein) this.klang.ton(1900,0.28,{ art:'square', vol:0.05, zu:0.96 }); } return; }
    if(q.ph==='ziel'){ if(!an) return; if(!A.p || A.p.bot){ const E = this.level, K = A.ki ||= { t:rnd(0.7,2)+E.denk }; if(q.t>=K.t){ const s = rnd(0,1)<0.5 ? -1 : 1, r = rnd(0.1,0.7)+E.fehler*rnd(0,0.9), w = rnd(0,TAU); this._schuss(q,s*rnd(1.1,3.15)+Math.cos(w)*r,rnd(0.35,2.25)+Math.sin(w)*r*0.8,rnd(-0.5,0.5)); } } else if(q.t>ZIELZEIT) this._schuss(q,rnd(-1.5,1.5),rnd(0.5,1.6),0); return; }
    if(q.ph==='lauf'){ if(q.t>=LAUF){ q.ph = 'flug'; q.t = 0; if(mein){ this.klang.ton(130,0.16,{ art:'triangle', vol:0.4, zu:0.5 }); this.klang.rausch(0.08,{ vol:0.2, f:1200, bis:300 }); } this.effekt.staub?.({ x:q.x, y:0.1, z:BZ }); } return; }
    if(q.ph==='flug'){ if(an && (!T.p || T.p.bot) && !q.h){ const E = this.level, K = T.ki ||= { t:rnd(0.48,0.8)+E.fehler*0.16, f:rnd(0.1,0.8)+E.fehler*rnd(0.1,1.2), w:rnd(0,TAU), aus:rnd(0,1)<0.24+E.fehler*0.25 }; if(q.t>=K.t) this._hecht(q,(K.aus ? -q.bx : q.bx)+Math.cos(K.w)*K.f,q.by+Math.sin(K.w)*K.f); }
      const u = Math.min(1,q.t/FLUG); q.blx = q.bx*u+Math.sin(u*Math.PI)*q.cu; q.bly = BR+(q.by-BR)*u+Math.sin(u*Math.PI)*0.45; q.bz = BZ+(TZ-BZ)*u; if(u>=1) this._an(q,mein); return; }
    if(q.ph==='nach'){ const v = q.v; q.blx += v[0]*dt; q.bly += v[1]*dt; q.bz += v[2]*dt; v[1] -= 14*dt; if(q.bly<BR){ q.bly = BR; v[1] = Math.abs(v[1])*0.45; v[0] *= 0.8; v[2] *= 0.8; } if(q.aus==='tor'){ const h = TZ-0.25-(1-klemm(q.bly/HT,0,1))*1.7; if(q.bz<h){ q.bz = h; v[2] = 0.4; v[0] *= 0.4; } q.blx = klemm(q.blx,-HW+BR,HW-BR); } if(q.t>1.5 && an) this._weiter(q); }
  }
  _an(q, mein){
    const A = this._sch(q), T = this._tw(q), x = q.bx, y = q.by, o = { x:q.x+x, y, z:TZ }, H = this._hand(q,FLUG); let d = 9; const seg = (ax,ay,bx,by)=>{ const vx = bx-ax, vy = by-ay, k = klemm(((x-ax)*vx+(y-ay)*vy)/Math.max(0.01,vx*vx+vy*vy),0,1); return hyp(x-ax-vx*k,y-ay-vy*k); }; if(H) d = seg(H[0]*0.45,0.45+(H[1]-0.6)*0.5,H[0],H[1]); else d = seg(0,0.2,0,1.9)+0.08;
    q.ph = 'nach'; q.t = 0; q.sch[q.nr%2]++; const im = Math.abs(x)<HW && y<HT, pf = !im && Math.abs(x)<HW+0.3 && y<HT+0.3; if(im && d<0.66){ q.aus = 'halt'; q.v = [Math.sign(x||1)*rnd(2,4),rnd(2,4.5),rnd(4,7)]; if(T.p) T.p.stats.gehalten++; this.effekt.welle?.({ ...o, y:Math.max(0.1,y) },'#ffffff',1.6); this.effekt.funken(o,['#ffffff',DF[T.seite]],24,{ v:6, hoch:3 }); this.zahl({ x:o.x, y:y+0.9, z:TZ+0.5 },'Gehalten!',DF[T.seite]); if(mein){ this.klang.treffer(0.7); this.ruettel(0.3); this.jubel(0.6); const me = this._me(); if(me?.a===T) this.klang.gut(); } }
    else if(im){ q.aus = 'tor'; q.v = [x*0.5,0.5,-9]; if(A.p) A.p.stats.tore++; this.punkt(q,A.seite); this.effekt.konfetti({ x:o.x, y:2, z:TZ-0.6 },36); this.zahl({ x:q.x, y:HT+0.8, z:TZ },'TOR!',DF[A.seite]); if(mein){ this.klang.knall(0.25); this.jubel(1); } }
    else if(pf){ q.aus = 'pfosten'; q.v = [-Math.sign(x)*rnd(1,3),rnd(1,3),rnd(5,8)]; if(A.p){ A.p.stats.pfosten++; A.p.stats.daneben++; } this.zahl({ x:o.x, y:y+0.7, z:TZ },y>HT ? 'Latte!' : 'Pfosten!','#ffffff'); if(mein){ this.klang.ton(620,0.4,{ art:'triangle', vol:0.3, zu:0.95 }); this.ruettel(0.3); } }
    else { q.aus = 'vorbei'; q.v = [x*1.1,2,-11]; if(A.p) A.p.stats.daneben++; this.zahl({ x:o.x, y:Math.min(y+0.6,4), z:TZ },'Vorbei!','#ffffff'); if(mein) this.klang.rausch(0.4,{ vol:0.12, f:900, bis:300 }); }
    q.pkt[A.seite].push(q.aus==='tor');
  }
  _weiter(q){ const [a,b] = q.sch, [x,y] = q.s, ra = Math.max(0,SCH-a), rb = Math.max(0,SCH-b); if(x>y+rb && (a===b || a<=SCH && b<=SCH)) return this._zu(q,0); if(y>x+ra && (a===b || a<=SCH && b<=SCH)) return this._zu(q,1); if(a===b && a>=SCH && x!==y) return this._zu(q,x>y ? 0 : 1); if(a===b && a>=SCH+2){ this.feed('Unentschieden, das Los entscheidet','#ffd23f'); return this._zu(q,rnd(0,1)<0.5 ? 0 : 1); } q.nr++; this._stell(q); }
  // ----- Figuren -----
  _roh(p){ const k = this.keys, zw = this.zweiMenschen(), h = p.m.human, an = (a,b)=>h===1 ? k.has(b) : k.has(a) || !zw && k.has(b); return { x:(an('KeyD','ArrowRight') ? 1 : 0)-(an('KeyA','ArrowLeft') ? 1 : 0), y:(an('KeyW','ArrowUp') ? 1 : 0)-(an('KeyS','ArrowDown') ? 1 : 0) }; }
  zug(p, dt){
    const a = p.a, q = p.q; p.vel.set(0,0,0); p.moving = false; if(!a || q.ph==null) return; if(p.m.human!=null){ const r = this._roh(p), s = this._hinten(q) ? -1 : 1; if(r.x || r.y){ a.zx = klemm(a.zx+r.x*s*5.5*dt,-HW,HW); a.zy = klemm(a.zy+r.y*4.5*dt,0.25,HT); a.tastet = true; } }
    const L = this._lage(q,a); p.pos.x = q.x+L.x; p.pos.z = L.z; p.y = L.y; p.face = this.phase==='end' ? 0 : L.f; p.moving = L.lauf; if(L.lauf) p.vel.set(3,0,-4); a.L = L;
  }
  /** Ort und Haltung eines Platzes: Schütze läuft an, Torwart hechtet */
  _lage(q, a){
    if(a===this._sch(q)){ const k = q.ph==='lauf' ? klemm(q.t/LAUF,0,1) : q.ph==='flug' || q.ph==='nach' ? 1 : 0; return { x:-1.1+k*0.7, z:BZ+2.4-k*1.75, y:q.ph==='nach' && q.aus==='tor' ? Math.abs(Math.sin(q.t*8))*0.5 : 0, f:q.ph==='nach' && q.t>0.4 ? 0 : Math.PI-0.35, lauf:q.ph==='lauf', th:0, frei:q.ph==='nach' ? q.aus==='tor' ? 1 : -1 : 0, tritt:q.ph==='flug' && q.t<0.35 ? 1-q.t/0.35 : 0 }; }
    const t = q.ph==='flug' ? q.t : FLUG+(q.ph==='nach' ? q.t : 0), H = q.h && (q.ph==='flug' || q.ph==='nach') ? this._hand(q,t) : null; if(!H) return { x:q.ph==='ziel' ? Math.sin(this.t*3.2+q.i)*0.28 : 0, z:TZ+0.4, y:0, f:0, th:0, hock:1, frei:0 };
    const s = Math.sign(H[0]) || 1, sinM = Math.min(1,Math.abs(H[0])/2.1), c = klemm(H[1]/2.1,0.05,1), th = Math.min(Math.asin(sinM),Math.acos(c)+0.1); let y = Math.max(0,H[1]-2.1*Math.cos(th)); if(q.ph==='nach') y = Math.max(0,y-Math.max(0,q.t*q.t*7)); return { x:H[0]-s*2.1*Math.sin(th), z:TZ+0.35, y:y+Math.sin(th)*0.3*(q.ph==='nach' ? 1 : 1), f:0, th:-s*th, hoch:1, frei:q.ph==='nach' && q.t>0.7 ? q.aus==='tor' ? -1 : 1 : 0 };
  }
  figur(p){ const L = p.a?.L, J = p.J, b = p.body; if(!L || !J?.ArmR || this.phase==='end' || this.phase==='over') return; b.rotation.z = L.th; if(L.hoch) J.ArmL.rotation.x = J.ArmR.rotation.x = -3; else if(L.hock){ J.ArmL.rotation.x = J.ArmR.rotation.x = -0.9; J.ArmL.rotation.z = 0.7; J.ArmR.rotation.z = -0.7; b.position.y -= 0.06+Math.sin(this.t*7)*0.04; } if(L.tritt){ J.LegR.rotation.x = -1.5*L.tritt; J.ArmL.rotation.x = -1.2*L.tritt; } if(L.frei>0 && !L.hoch) J.ArmL.rotation.x = J.ArmR.rotation.x = -2.9; else if(L.frei<0 && !L.hoch) b.rotation.x = 0.35; }
  _hinten(q){ if(this.zweiMenschen()) return false; const me = this._me(); return me?.q===q && !q.zu && me.a===this._tw(q); }
  optik(dt){
    this.weltTick(dt); this._dlNeu(); const t = this.t, S = this._schau(), me = this._me(); for(const q of this.paare){ if(!q.ball) continue; if(q.bz!==q._bz) q.dreh += dt*13; q._bz = q.bz; q.ball.position.set(q.x+q.blx,q.bly,q.bz); q.ball.rotation.set(-q.dreh,q.dreh*0.3,0); for(const a of q.d) if(a.rob){ const L = this._lage(q,a); a.rob.position.set(q.x+L.x,L.y,L.z); a.rob.rotation.set(0,L.f,L.th); }
      const an = S===q && this.phase==='play' && !q.zu, A = this._sch(q), T = this._tw(q), sch = an && A.p?.m.human!=null, tw = an && T.p?.m.human!=null; q.ring.visible = q.kern.visible = false; q.wo.visible = false; const z = sch && q.ph==='ziel' ? A : tw && (q.ph==='ziel' || q.ph==='flug' && !q.h) ? T : null;
      if(z){ if(z.p===me && this.mouse.inside && this._cam && !(z.p.m.human===1)){ const m = this.mouse.x*7+this.mouse.y; if(m!==this._mAlt){ this._mAlt = m; z.tastet = false; } if(!z.tastet){ this.ebene.position.x = q.x; this.ebene.updateMatrixWorld(); const s = this.strahl(this.mouse.x,this.mouse.y,[this.ebene]); if(s){ z.zx = klemm(s.point.x-q.x,-HW-1,HW+1); z.zy = klemm(s.point.y,0.2,HT+1); } } } const r = z===A ? this._ringR(q) : 0.42, gut = z===A && r<0.36; q.kern.visible = q.ring.visible = true; q.kern.position.set(q.x+z.zx,z.zy,TZ+0.1); q.ring.position.copy(q.kern.position); q.ring.scale.setScalar(r); q.ring.material.color.set(z===T ? '#ffffff' : gut ? '#6cff8a' : r<0.7 ? '#ffd23f' : '#ff6a5a').multiplyScalar(1.7); }
      if(tw && q.ph==='flug' && q.t>0.16){ const k = klemm((q.t-0.16)/0.3,0,1); q.wo.visible = true; q.wo.position.set(q.x+q.bx,q.by,TZ+0.05); q.wo.scale.setScalar(2.2-k*1.2); q.wo.material.opacity = 0.35+k*0.65; } }
    const q = me?.q, z = q && !q.zu && this.phase==='play' && q.ph==='ziel' && me.a===this._sch(q); this.koennen('s',z ? 'Schießen' : null,z ? 1-klemm((this._ringR(q)-0.14)/0.92,0,1) : 0,'Linksklick',z && this._ringR(q)<0.36 ? '#6cff8a' : '#ffd23f'); this.uhr(z ? ZIELZEIT-q.t : null,ZIELZEIT);
  }
  statusText(me){ const q = me?.q; if(!q) return ''; if(q.zu) return this.phase==='play' ? 'Du schaust zu' : ''; const n = Math.min(q.sch[0],q.sch[1])+1, k = n>SCH ? 'Entscheidung' : `Schuss ${n} von ${SCH}`; return me.a===this._sch(q) ? [`${k}: Du schießt!`,q.ph==='ziel'] : `${k}: Du hältst!`; }
  kamera(dt, cam){
    const q = this._schau(); if(!q) return true; const k = Math.max(1,1.45/cam.aspect); if(this.phase==='end'){ this._fov(cam,48); const w = this.t*0.4, sg = q.sieger!=null ? q.d[q.sieger] : null, L = sg ? this._lage(q,sg) : { x:0, z:0 }, x = q.x+L.x; cam.position.set(x+Math.sin(w)*2.5,2.3,L.z+(L.z<0 ? 5.5 : -5.5)*k); cam.lookAt(x,1.2,L.z); return true; }
    const H = this.players.filter(p=>p.m.human!=null); if(this.zweiMenschen() && H[0].q!==H[1].q){ const x = (H[0].q.x+H[1].q.x)/2, b = Math.abs(H[0].q.x-H[1].q.x); this._fov(cam,46); cam.position.set(x,7,14+b*0.55); cam.lookAt(x,1,TZ); return true; }
    if(this._hinten(q)){ const kh = Math.min(k,1.4); this._fov(cam,58+Math.min(34,(k-kh)*22)); cam.position.set(q.x+Math.sin(this.t*0.5)*0.05,2.5,TZ-5.6*kh); cam.lookAt(q.x,1.35,BZ); } else { const kh = Math.min(k,1.2); this._fov(cam,34+Math.min(18,(k-kh)*9)); cam.position.set(q.x+0.7,2.9,BZ+7.6*kh); cam.lookAt(q.x,1.15,TZ); } return true;
  }
}
