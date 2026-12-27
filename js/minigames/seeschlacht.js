// Minispiel „Seeschlacht“ (1 gegen 1, 2–8 Spieler): Schiffe versenken ohne Warten. Beide schießen gleichzeitig, nach jedem Schuss wird kurz nachgeladen.
// Ein Treffer lädt sofort nach. Drei Schiffe je Seite, wer zuerst alle versenkt, gewinnt. Die Schiffe werden jede Runde neu verteilt.
import * as THREE from 'three';
import { klemm, hyp } from './basis.js';
import { Schiene, zu } from './schiene.js';
import { mische } from './netz.js';
import { V, rnd, pick, TAU, neon, stoff, teil, fuege, mat4 } from './kulisse.js';
import { weltBau, Sammler } from './welt.js';
import { mitPaaren, DF } from './duelle.js';

export const INFO = {
  id:'seeschlacht', name:'Seeschlacht', kategorie:'1 gegen 1', spieler:[2,8], ort:'Bucht bei Nacht', akzent:'#4fd0ff', musik:'seeschlacht', runden:3, abstand:30, bis:3, zeit:100,
  regeln:'Finde und versenke alle drei Schiffe des Gegners.', handy:{ stick:false, t:[] }, springen:false, geist:null, stupsen:false, freieMaus:true, tod:-1e9, keinFall:true, flug:{ r:20, h:14, blick:0 },
  hilfe:'Linksklick auf ein Feld: Feuer · oder WASD und Leertaste', rundenText:'Jede Runde ein neuer Gegner.', eigeneTasten:[['Linksklick','Feld beschießen'],['WASD, Leertaste','Feld wählen und schießen'],['Pfeile + Enter','Spieler 2']],
  anleitung:[ { title:'Feuer!', text:'Klick auf ein Feld im hinteren Gitter. Beide schießen gleichzeitig.' }, { title:'Treffer', text:'Rot heißt Treffer, und du darfst sofort noch einmal.' }, { title:'Versenken', text:'Drei Schiffe, ein großes und zwei kleinere. Alle weg heißt gewonnen.' } ],
};
const N = 6, G = 1.3, ZB = 4.7, LADEN = 1.35, SCHNELL = 0.45, FLUG = 0.62, LAENGEN = [3,3,2];
const fx = c=>(c-(N-1)/2)*G, fz = (s,r)=>(s ? -ZB : ZB)+(r-(N-1)/2)*G;

export class SeaBattle extends mitPaaren(Schiene) {
  constructor(o){ super(o, INFO); this.R = 18; this.weiterDanach = true; this._welt(); }
  mitte(){ return { x:this._schau()?.x || 0, y:0, z:0, r:12 }; }
  paarPlatz(q, s){ const z = s ? -1 : 1; return { x:(q?.x||0)-z*(N*G/2+1.9), z:z*(ZB+1.2), y:0.35, face:s ? 0 : Math.PI }; }
  _welt(){
    weltBau(this, { welt:'strand', farben:['#4fd0ff',...DF], nebel:'#1c3a7a', dichte:0.004, himmel:{ oben:'#081038', mitte:'#24489a', glut:'#ffb08a', unten:'#10285a', glutH:4, sterne:1, wolken:'#6a8aff', sonne:{ d:[0.4,0.22,-1], r:0.05, farbe:'#fff4d8' } }, licht:{ oben:'#e8f2ff', unten:'#3a5aa8', hemi:1.35, sonne:'#ffe8d0', stark:2.0, bereich:36, von:[-10,24,8], gegen1:DF[0], gegen2:DF[1] } });
    const schiff = l=>{ const L = l*G-0.35, T = [], h = new THREE.Shape(); h.moveTo(-L/2+0.12,-0.3); h.lineTo(L/2-0.55,-0.3); h.quadraticCurveTo(L/2-0.1,-0.2,L/2,0); h.quadraticCurveTo(L/2-0.1,0.2,L/2-0.55,0.3); h.lineTo(-L/2+0.12,0.3); h.quadraticCurveTo(-L/2,0,-L/2+0.12,-0.3); T.push(teil(new THREE.ExtrudeGeometry(h,{ depth:0.34, bevelEnabled:true, bevelSize:0.05, bevelThickness:0.05, bevelSegments:2 }).rotateX(-Math.PI/2),'#aebcd8',mat4(0,-0.05,0)),teil(new THREE.BoxGeometry(L*0.62,0.06,0.44),'#e8d8b8',mat4(-L*0.06,0.36,0)),teil(new THREE.BoxGeometry(0.62,0.34,0.36),'#f4f8ff',mat4(-0.1,0.54,0)),teil(new THREE.BoxGeometry(0.42,0.24,0.3),'#dfe8fa',mat4(-0.06,0.82,0)),teil(new THREE.BoxGeometry(0.3,0.1,0.32),'#1a2a5a',mat4(0.04,0.84,0)),teil(new THREE.CylinderGeometry(0.03,0.03,0.6,8),'#8a9ac0',mat4(-0.18,1.2,0))); for(let i=0;i<l-1;i++) T.push(teil(new THREE.CylinderGeometry(0.12,0.14,0.34,14),'#ff6a5a',mat4(-0.55-i*0.34,0.56,0)),teil(new THREE.CylinderGeometry(0.13,0.13,0.08,14),'#1a2a5a',mat4(-0.55-i*0.34,0.75,0))); T.push(teil(new THREE.CylinderGeometry(0.15,0.17,0.16,14),'#7a8ab0',mat4(L/2-0.75,0.42,0)),teil(new THREE.CylinderGeometry(0.045,0.045,0.5,8).rotateZ(-Math.PI/2),'#7a8ab0',mat4(L/2-0.5,0.47,0))); return fuege(T); };
    this.sG = { 2:schiff(2), 3:schiff(3) }; this.sM = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.45, metalness:0.15 }); this.feldG = new THREE.PlaneGeometry(G*0.93,G*0.93).rotateX(-Math.PI/2); this.raG = fuege([ teil(new THREE.CapsuleGeometry(0.13,0.4,5,12),'#ffffff',mat4(0,0,0)), teil(new THREE.ConeGeometry(0.13,0.24,12),'#ff5a6a',mat4(0,0.4,0)), teil(new THREE.BoxGeometry(0.42,0.18,0.04),'#ff5a6a',mat4(0,-0.24,0)), teil(new THREE.BoxGeometry(0.04,0.18,0.42),'#ff5a6a',mat4(0,-0.24,0)) ]); this.klickM = new THREE.MeshBasicMaterial({ visible:false }); this.kreuzG = fuege([ teil(new THREE.TorusGeometry(0.3,0.05,8,28).rotateX(Math.PI/2),'#ffffff',mat4(0,0,0)) ]);
  }
  statistik(){ return { treffer:0, daneben:0, serie:0 }; }
  auszeichnungen(){ return [ { title:'Admiral', stat:'treffer', min:6, text:v=>`${v} Treffer auf See` }, { title:'Wasserverdränger', stat:'daneben', min:12, text:v=>`${v}× ins Wasser geschossen` } ]; }
  aufbau(){
    const n = this._p.length; if(this._bn===n) return; this._bn = n; this.bau?.traverse(o=>o.geometry?.dispose()); this.bau?.removeFromParent(); const S = new Sammler(), W = N*G;
    for(let i=0;i<n;i++){ const x = this.mitteX(i); S.kiste(x,-0.9,0,W+5.6,0.8,ZB*2+W+2.6,'#dfe8ff',0.8).kiste(x,-2.6,0,W+3.8,1.8,ZB*2+W+0.6,'#3a5ab0',0.8); S.neon(x,-0.4,ZB+W/2+1.32,W+5,0.09,0.06,DF[0]).neon(x,-0.4,-ZB-W/2-1.32,W+5,0.09,0.06,DF[1]); for(const s of [0,1]){ const z = s ? -ZB : ZB; S.kiste(x,-0.16,z,W+0.34,0.12,W+0.34,'#0e2a6a',0.06); for(const q of [-1,1]) S.kiste(x+q*(W/2+0.2),-0.12,z,0.22,0.26,W+0.62,DF[s],0.09).kiste(x,-0.12,z+q*(W/2+0.2),W+0.2,0.26,0.22,DF[s],0.09); const P = this.paarPlatz({ x },s); S.rohr(P.x,-0.12,P.z,0.95,0.42,'#c8d8ff',0.95,32).geo(new THREE.TorusGeometry(0.95,0.06,8,40).rotateX(Math.PI/2),DF[s],mat4(P.x,0.32,P.z)); S.rohr(-P.x+2*x,-0.12,P.z,0.75,0.5,'#5a78c8',0.6,24).geo(new THREE.CylinderGeometry(0.24,0.3,1.1,16).rotateX(s ? 0.7 : -0.7),'#dfe8ff',mat4(-P.x+2*x,0.75,P.z)); } }
    this.bau = S.netz(); this.buehne.add(this.bau);
  }
  paarBereit(q){
    q.B = [0,1].map(s=>{ for(;;){ const F = Array.from({ length:N },()=>Array(N).fill(-1)), L = []; let ok = true; LAENGEN.forEach((l,i)=>{ let v = 0; for(;v<60;v++){ const w = Math.random()<0.5, c = Math.floor(rnd(0,w ? N-l+1 : N)), r = Math.floor(rnd(0,w ? N : N-l+1)), Z = Array.from({ length:l },(_,k)=>[c+(w ? k : 0),r+(w ? 0 : k)]); if(Z.some(([a,b])=>{ for(let x=-1;x<2;x++) for(let y=-1;y<2;y++) if(F[a+x]?.[b+y]>=0) return true; return false; })) continue; for(const [a,b] of Z) F[a][b] = i; L.push({ l, w, Z, hin:0, weg:false, t:0, o:null }); break; } if(v>=60) ok = false; }); if(ok) return { F, L, S:Array.from({ length:N },()=>Array(N).fill(0)) }; } });
    q.schuss = []; q.gr = []; q.d.forEach(a=>{ a.cd = 0.8; a.wahl = [2,3]; a.serie = 0; a.kiT = rnd(0.6,1.4); a.rueck = 0; }); const M = f=>new THREE.MeshStandardMaterial({ color:f, roughness:0.35, metalness:0.1, emissive:f, emissiveIntensity:0.3 });
    q.felder = [0,1].map(s=>{ const m = new THREE.InstancedMesh(this.feldG,new THREE.MeshStandardMaterial({ roughness:0.55, emissive:'#1a4a9a', emissiveIntensity:0.35 }),N*N); for(let c=0;c<N;c++) for(let r=0;r<N;r++){ m.setMatrixAt(c*N+r,new THREE.Matrix4().makeTranslation(q.x+fx(c),-0.02,fz(s,r))); m.setColorAt(c*N+r,new THREE.Color((c+r)%2 ? '#2f7ad8' : '#2868c4')); } m.receiveShadow = true; this.rb.add(m); return m; });
    q.B.forEach((B,s)=>B.L.forEach(L=>{ const o = L.o = new THREE.Mesh(this.sG[L.l],this.sM); o.castShadow = true; const m = L.Z.reduce((a,[c,r])=>[a[0]+c/L.l,a[1]+r/L.l],[0,0]); L.x = q.x+fx(m[0]); L.z = fz(s,m[1]); o.position.set(L.x,0.08,L.z); o.rotation.y = L.w ? 0 : (s ? -1 : 1)*Math.PI/2; this.rb.add(o); }));
    q.fl = [0,1].map(s=>{ const f = new THREE.Mesh(new THREE.PlaneGeometry(N*G+0.3,N*G+0.3).rotateX(-Math.PI/2),this.klickM); f.position.set(q.x,0,s ? -ZB : ZB); this.rb.add(f); return f; }); q.rahmen = q.d.map((a,s)=>{ const o = new THREE.Mesh(new THREE.RingGeometry(G*0.52,G*0.66,4,1,Math.PI/4).rotateX(-Math.PI/2),neon(DF[s],1.9,{ transparent:true, depthWrite:false })); o.visible = false; this.rb.add(o); return o; });
  }
  // ----- Eingabe -----
  _feld(x, y){ const p = this._me(), q = p?.q, g = q && 1-p.a.seite, h = q && this.strahl(x,y,[q.fl[g]]); return h ? [klemm(Math.round((h.point.x-q.x)/G+(N-1)/2),0,N-1),klemm(Math.round((h.point.z-(g ? -ZB : ZB))/G+(N-1)/2),0,N-1)] : null; }
  klick(x, y){ const p = this._me(), f = p && this._feld(x,y); if(f){ p.a.wahl = f; this._feuer(p,f); } }
  druck(p, a){ if(!p.a) return; if(a===0){ this._feuer(p,p.a.wahl); return; } const d = p.a.seite && !this.zweiMenschen() ? -1 : 1, w = p.a.wahl; if(a===1 || a===-1) w[0] = klemm(w[0]+a*d,0,N-1); else if(a===2 || a===3) w[1] = klemm(w[1]+(a===2 ? -1 : 1)*d,0,N-1); this.klang.tick(); }
  _feuer(p, [c,r]){ const q = p.q, a = p.a; if(q.zu || a.cd>0) return; if(q.B[1-a.seite].S[c][r]){ this.klang.tick(); return; } this.will(p,`f${c},${r}`); }
  tat(p, w){ const m = /^f(\d),(\d)$/.exec(w), q = p.q; if(!m || !q || q.zu || p.a.cd>0.15) return; const c = +m[1], r = +m[2]; if(c<N && r<N && !q.B[1-p.a.seite].S[c][r]) this._schiess(q,p.a,c,r); }
  _schiess(q, a, c, r){ q.B[1-a.seite].S[c][r] = 1; a.cd = LADEN; a.rueck = 1; const P = this.paarPlatz(q,a.seite); q.schuss.push({ s:a.seite, c, r, t:0, x0:2*q.x-P.x, z0:P.z, o:null }); if(this._schau()===q) this.klang.wusch(); }
  // ----- Ablauf -----
  duell(q, dt, an){
    for(const a of q.d) a.cd -= dt; for(const f of q.schuss.slice()){ f.t += dt; if(f.t<FLUG || !an) continue; q.schuss.splice(q.schuss.indexOf(f),1); f.o?.removeFromParent(); this._ein(q,f); if(q.zu) return; } if(!an) return;
    for(const a of q.d){ if(a.p && !a.p.bot || a.cd>0) continue; a.kiT -= dt; if(a.kiT<=0){ a.kiT = rnd(0.35,1.1)+this.level.denk*1.3; const f = this._ki(q,a); if(f) this._schiess(q,a,f[0],f[1]); } }
  }
  _ein(q, f){
    const g = 1-f.s, B = q.B[g], i = B.F[f.c][f.r], a = q.d[f.s], mein = this._schau()===q, o = { x:q.x+fx(f.c), y:0.2, z:fz(g,f.r) }; if(i<0){ B.S[f.c][f.r] = 2; a.serie = 0; if(a.p) a.p.stats.daneben++; q.gr.push({ g, c:f.c, r:f.r, da:0 }); this.effekt.funken(o,['#ffffff','#8ad8ff'],mein ? 18 : 6,{ v:2, hoch:7 }); if(mein) this.klang.rausch(0.3,{ vol:0.13, f:1400, bis:400 }); return; }
    const L = B.L[i]; B.S[f.c][f.r] = 3; L.hin++; a.serie++; a.cd = Math.min(a.cd,SCHNELL-0.3); if(a.p){ a.p.stats.treffer++; a.p.stats.serie = Math.max(a.p.stats.serie,a.serie); } q.gr.push({ g, c:f.c, r:f.r, da:0, feuer:true }); this.effekt.ausbruch(o,'#ff8a3a',0.7); this.effekt.funken(o,['#ffd23f','#ff6a3a','#ffffff'],mein ? 26 : 10,{ v:5, hoch:7 }); const ich = this._me(); if(mein){ this.klang.knall(0.5); this.ruettel(ich?.q===q && ich.a.seite===g ? 0.6 : 0.25); }
    if(L.hin>=L.l){ L.weg = true; for(const [c,r] of L.Z) for(let x=-1;x<2;x++) for(let y=-1;y<2;y++) if(B.S[c+x]?.[r+y]===0){ B.S[c+x][r+y] = 2; q.gr.push({ g, c:c+x, r:r+y, da:0 }); } this.zahl({ x:L.x, y:1.8, z:L.z },'Versenkt!','#ffd23f'); this.effekt.ausbruch({ x:L.x, y:0.4, z:L.z },'#ff6a3a',1.3); this.punkt(q,f.s); } else if(mein) this.zahl({ x:o.x, y:1.2, z:o.z },'Treffer','#ff8a5a');
  }
  /** Bot: sucht im Schachbrettmuster und schießt nach einem Treffer rundherum weiter */
  _ki(q, a){ const B = q.B[1-a.seite], E = this.level, frei = []; for(let c=0;c<N;c++) for(let r=0;r<N;r++) if(!B.S[c][r]) frei.push([c,r]); if(!frei.length) return null; if(Math.random()>E.fehler*0.5+0.08){ const T = []; for(let c=0;c<N;c++) for(let r=0;r<N;r++) if(B.S[c][r]===3 && !B.L[B.F[c][r]].weg) for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]) if(B.S[c+x]?.[r+y]===0) T.push([c+x,r+y,B.S[c-x]?.[r-y]===3 ? 5 : 1]); if(T.length){ const m = Math.max(...T.map(t=>t[2])); return pick(T.filter(t=>t[2]===m)); } } const S = frei.filter(([c,r])=>(c+r)%2===0); return pick(S.length ? S : frei); }
  zug(p){ p.moving = false; p.vel.set(0,0,0); if(!p.q) return; p.pos.x = p.a.x; p.pos.z = p.a.z; p.y = 0.32; p.face = this.phase==='end' ? (this._seite() ? Math.PI : 0) : p.a.face; }
  figur(p){ const J = p.J, q = p.q; if(!J?.ArmR || !q) return; if(q.zu && q.sieger===p.a.seite){ J.ArmL.rotation.x = J.ArmR.rotation.x = -2.9+Math.sin(this.t*10)*0.2; p.body.position.y += Math.abs(Math.sin(this.t*6))*0.3; } else if(!q.zu){ J.ArmR.rotation.x = p.a.cd>LADEN-0.4 ? -2.6 : -0.9; } }
  // ----- Anzeige -----
  _seite(){ const me = this._me(), q = this._schau(); return me?.q===q ? me.a.seite : 0; }
  start(o){ super.start(o); addEventListener('pointermove',this._mm ||= e=>{ this._mausN = [e.clientX/innerWidth*2-1,-(e.clientY/innerHeight*2-1)]; }); }
  stop(){ removeEventListener('pointermove',this._mm); super.stop(); }
  optik(dt){
    this.weltTick(dt); this._dlNeu(); const me = this._me(), z = this.phase==='play', t = this.t, zw = this.zweiMenschen(), F = this._F ||= new THREE.Color(); if(me?.q && this._mausN){ const f = this._feld(...this._mausN); this._mausN = null; if(f) me.a.wahl = f; }
    for(const q of this.paare){ if(!q.B) continue; q.B.forEach((B,s)=>{ const eig = me?.q===q ? !zw && me.a.seite===s : true; for(const L of B.L){ L.o.visible = eig || L.weg || q.zu || this.phase==='end'; if(L.weg){ L.t += dt; const k = klemm(L.t/1.4,0,1); L.o.position.y = 0.08-k*0.34; L.o.rotation.z = k*0.35; if(Math.random()<dt*3) this.effekt.staub({ x:L.x+rnd(-0.5,0.5), y:0.4, z:L.z },'#4a4a5a',1,0.6); } else L.o.position.y = 0.08+Math.sin(t*1.8+L.x+L.z)*0.04; } });
      for(const g of q.gr){ if(!g.da){ g.da = 1; F.set(g.feuer ? '#ff4a3a' : '#a8d8ff'); q.felder[g.g].setColorAt(g.c*N+g.r,F); q.felder[g.g].instanceColor.needsUpdate = true; } else if(g.feuer && this._schau()===q && Math.random()<dt*5) this.effekt.funken({ x:q.x+fx(g.c)+rnd(-0.2,0.2), y:0.35, z:fz(g.g,g.r) },['#ffb03a','#ff6a3a'],1,{ v:0.4, hoch:2.4 }); }
      for(const f of q.schuss){ if(!f.o){ f.o = new THREE.Mesh(this.raG,this.sM); this.rb.add(f.o); } const k = klemm(f.t/FLUG,0,1), x = f.x0+(q.x+fx(f.c)-f.x0)*k, zz = f.z0+(fz(1-f.s,f.r)-f.z0)*k, y = 1.1+Math.sin(k*Math.PI)*3.6-k; const o = f.o; o.lookAt(x,y,zz); o.rotateX(Math.PI/2); o.position.set(x,y,zz); if(Math.random()<dt*50) this.effekt.funken({ x, y, z:zz },['#ffd23f','#ffffff'],1,{ v:0.5 }); }
      q.d.forEach((a,s)=>{ const r = q.rahmen[s], ich = z && !q.zu && a.p && a.p.m.human!=null && !a.p.bot; r.visible = !!ich; if(!ich) return; const [c,w] = a.wahl, voll = q.B[1-s].S[c][w]; r.position.set(q.x+fx(c),0.06,fz(1-s,w)); r.scale.setScalar(a.cd>0 ? 0.8 : 1+Math.sin(t*8)*0.05); r.material.opacity = voll ? 0.25 : a.cd>0 ? 0.5 : 1; }); }
    if(z && me?.a && !me.q.zu) this.koennen('s','Feuer',1-klemm(me.a.cd/LADEN,0,1),'Linksklick',DF[me.a.seite]); else this.koennen('s',null); this.uhr(z ? INFO.zeit-this.spiel : null,INFO.zeit);
  }
  statusText(me){ const q = me?.q; if(!q) return ''; if(q.zu) return this.phase==='play' ? 'Du schaust zu' : ''; return me.a.cd<=0 ? ['Feuer frei!',true] : 'Lädt nach'; }
  kamera(dt, cam){ const q = this._schau(); if(!q) return true; const zw = this.zweiMenschen(), H = this.players.filter(p=>p.m.human!=null), gem = !zw || H[0]?.q===H[1]?.q, k = Math.max(1,1.6/cam.aspect); this._fov(cam,46); if(!gem || (zw && gem)){ const xs = H.map(p=>p.q.x), x = xs.reduce((a,b)=>a+b,0)/xs.length, w = gem ? 1 : 1.9; cam.position.set(x,19*k*w,11*k*w); cam.lookAt(x,0,0.8); return true; } const s = this._seite() ? -1 : 1, e = this.phase==='end'; this._cx = this._cx==null || Math.abs(this._cx-q.x)>60 ? q.x : zu(this._cx,q.x,4,dt); cam.position.set(this._cx+(e ? Math.sin(this.t*0.4)*3 : 0),20.4*k,s*11.6*k); cam.lookAt(this._cx,0,-s*0.75); return true; }
}
