// Minispiel „Seeschlacht“ (1 gegen 1, 2–8 Spieler): Schiffe versenken in Ruhe (Umbau 28.12.2026, Wunsch von Jan). Erst setzt jeder seine drei Schiffe selbst,
// dann wird abwechselnd geschossen. Ein Treffer gibt noch einen Schuss. Keine Rundenuhr: Es ist vorbei, sobald alle Paare fertig sind. Nur wer lange nichts tut, wird weitergespielt.
import * as THREE from 'three';
import { klemm, hyp } from './basis.js';
import { Schiene, zu } from './schiene.js';
import { mische } from './netz.js';
import { V, rnd, pick, TAU, neon, stoff, teil, fuege, mat4 } from './kulisse.js';
import { weltBau, Sammler } from './welt.js';
import { mitPaaren, DF } from './duelle.js';

export const INFO = {
  id:'seeschlacht', name:'Seeschlacht', kategorie:'1 gegen 1', spieler:[2,8], ort:'Bucht bei Nacht', akzent:'#4fd0ff', musik:'seeschlacht', runden:1, abstand:30, bis:3, zeit:1e9, rechtsklick:true,
  regeln:'Setz deine drei Schiffe, dann schießt ihr abwechselnd.', handy:{ stick:false, t:[] }, springen:false, geist:null, stupsen:false, freieMaus:true, tod:-1e9, keinFall:true, flug:{ r:20, h:14, blick:0 },
  hilfe:'Linksklick: Schiff setzen, danach schießen · Rechtsklick oder R: Schiff drehen', rundenText:'Jede Runde ein neuer Gegner.', eigeneTasten:[['Linksklick','Schiff setzen, danach schießen'],['Rechtsklick / R','Schiff drehen'],['WASD, Leertaste','Feld wählen und schießen'],['Pfeile + Enter','Spieler 2']],
  anleitung:[ { title:'Flotte setzen', text:'Setz deine drei Schiffe ins vordere Gitter. Rechtsklick dreht sie.' }, { title:'Abwechselnd', text:'Bist du dran, klick auf ein Feld im hinteren Gitter.' }, { title:'Treffer', text:'Wer trifft, darf noch einmal. Alle drei Schiffe weg heißt gewonnen.' } ],
  css:`.mg.bs .sz{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);display:grid;justify-items:center;gap:10px;font:900 16px Unbounded,Rubik,sans-serif;color:#fff;--f:#4fd0ff} .mg.bs .sz>b{font-size:21px;padding:8px 24px;border-radius:14px;background:rgba(10,10,38,.86);border:2px solid var(--f);color:var(--f);white-space:nowrap} .mg.bs .sz>div{display:flex;gap:10px} .mg.bs .sz.kampf>div{display:none} .mg.bs .sz button{pointer-events:auto;touch-action:none;height:54px;padding:0 20px;border-radius:15px;border:2px solid rgba(255,255,255,.4);background:rgba(10,10,38,.84);color:#fff;font:inherit;font-size:14px;cursor:pointer} .mg.bs .sz button:hover{border-color:#fff} .mg.bs .sz button:disabled{opacity:.35} .mg.bs .sz button.los:not(:disabled){background:#1fbf6a;border-color:#b8ffd4;box-shadow:0 0 24px #1fbf6a}
@media (max-width:700px),(max-height:520px){.mg.bs .sz{bottom:12px;gap:7px} .mg.bs .sz>b{font-size:14px;padding:5px 14px} .mg.bs .sz button{height:46px;padding:0 13px;font-size:12px}}`,
};
const N = 6, G = 1.3, ZB = 4.7, FLUG = 0.62, LAENGEN = [3,3,2], SETZT = 60, ZUG = 20;   // SETZT, ZUG: So lange darf man nichts tun, danach hilft das Spiel nach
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
    const leer = ()=>Array.from({ length:N },()=>Array(N).fill(0)); q.B = [0,1].map(()=>({ F:leer().map(z=>z.fill(-1)), L:LAENGEN.map(l=>({ l, w:true, Z:null, hin:0, weg:false, t:0, o:null, x:0, z:0 })), S:leer() })); q.setzen = true; q.dran = null; q.wart = 0; q.zt = 0; q.geist = null;
    q.schuss = []; q.gr = []; q.d.forEach(a=>{ a.fertig = false; a.quer = true; a.wahl = [2,3]; a.schT = 0; a.serie = 0; a.kiT = rnd(0.6,1.4); a.rueck = 0; }); const M = f=>new THREE.MeshStandardMaterial({ color:f, roughness:0.35, metalness:0.1, emissive:f, emissiveIntensity:0.3 });
    q.felder = [0,1].map(s=>{ const m = new THREE.InstancedMesh(this.feldG,new THREE.MeshStandardMaterial({ roughness:0.55, emissive:'#1a4a9a', emissiveIntensity:0.35 }),N*N); for(let c=0;c<N;c++) for(let r=0;r<N;r++){ m.setMatrixAt(c*N+r,new THREE.Matrix4().makeTranslation(q.x+fx(c),-0.02,fz(s,r))); m.setColorAt(c*N+r,new THREE.Color((c+r)%2 ? '#2f7ad8' : '#2868c4')); } m.receiveShadow = true; this.rb.add(m); return m; });
    q.B.forEach(B=>B.L.forEach(L=>{ const o = L.o = new THREE.Mesh(this.sG[L.l],this.sM); o.castShadow = true; o.visible = false; this.rb.add(o); }));
    q.fl = [0,1].map(s=>{ const f = new THREE.Mesh(new THREE.PlaneGeometry(N*G+0.3,N*G+0.3).rotateX(-Math.PI/2),this.klickM); f.position.set(q.x,0,s ? -ZB : ZB); this.rb.add(f); return f; }); q.rahmen = q.d.map((a,s)=>{ const o = new THREE.Mesh(new THREE.RingGeometry(G*0.52,G*0.66,4,1,Math.PI/4).rotateX(-Math.PI/2),neon(DF[s],1.9,{ transparent:true, depthWrite:false })); o.visible = false; this.rb.add(o); return o; });
  }
  // ----- Schiffe setzen -----
  /** Zellen eines Schiffs mit der Mitte bei (c,r), am Rand hineingeschoben */
  _zellen(l, c, r, w){ const m = (l-1)>>1, a = klemm((w ? c : r)-m,0,N-l); return Array.from({ length:l },(_,k)=>w ? [a+k,r] : [c,a+k]); }
  /** Ist dort Platz? Schiffe dürfen sich nicht berühren */
  _platzFrei(B, i, Z){ return Z.every(([a,b])=>{ for(let x=-1;x<2;x++) for(let y=-1;y<2;y++){ const v = B.F[a+x]?.[b+y]; if(v>=0 && v!==i) return false; } return true; }); }
  _nimm(B, i){ for(const [a,b] of B.L[i].Z || []) B.F[a][b] = -1; B.L[i].Z = null; }
  _setz(q, s, i, c, r, w){ const B = q.B[s], L = B.L[i], Z = this._zellen(L.l,c,r,w); if(!this._platzFrei(B,i,Z)) return false; this._nimm(B,i); L.Z = Z; L.w = w; for(const [a,b] of Z) B.F[a][b] = i; this._lege(q,s,L.o,L); return true; }
  _lege(q, s, o, L){ const m = L.Z.reduce((a,[c,r])=>[a[0]+c/L.l,a[1]+r/L.l],[0,0]); L.x = q.x+fx(m[0]); L.z = fz(s,m[1]); o.position.set(L.x,0.08,L.z); o.rotation.set(0,L.w ? 0 : (s ? -1 : 1)*Math.PI/2,0); }
  /** Verteilt die Schiffe zufällig. rest: nur die, die noch fehlen */
  _wuerfle(q, s, rest){ const B = q.B[s]; for(let v=0;v<40;v++){ if(!rest || v>4) B.L.forEach((_,i)=>this._nimm(B,i)); let ok = true; B.L.forEach((L,i)=>{ if(L.Z) return; for(let n=0;n<50;n++) if(this._setz(q,s,i,Math.floor(rnd(0,N)),Math.floor(rnd(0,N)),Math.random()<0.5)) return; ok = false; }); if(ok) return; } }
  _naechstes(a){ return a.p.q.B[a.seite].L.findIndex(L=>!L.Z); }
  // ----- Eingabe -----
  _feld(x, y){ const p = this._me(), q = p?.q; if(!q?.B) return null; const g = q.setzen ? p.a.seite : 1-p.a.seite, h = this.strahl(x,y,[q.fl[g]]); return h ? [klemm(Math.round((h.point.x-q.x)/G+(N-1)/2),0,N-1),klemm(Math.round((h.point.z-(g ? -ZB : ZB))/G+(N-1)/2),0,N-1)] : null; }
  klick(x, y, e){ const p = this._me(); if(!p?.a) return; if(e?.button===2){ this._dreh(p); return; } const f = this._feld(x,y); if(f){ p.a.wahl = f; this._klickFeld(p); } }
  taste(e){ if(e.code==='KeyR' && this.phase==='play'){ const p = this._me(); if(p) this._dreh(p); return; } super.taste(e); }
  druck(p, a){ if(!p.a) return; if(a===0){ if(p.q.setzen && !p.a.fertig && this._naechstes(p.a)<0) this.will(p,'b'); else this._klickFeld(p); return; } const d = p.a.seite && !this.zweiMenschen() ? -1 : 1, w = p.a.wahl; if(a===1 || a===-1) w[0] = klemm(w[0]+a*d,0,N-1); else if(a===2 || a===3) w[1] = klemm(w[1]+(a===2 ? -1 : 1)*d,0,N-1); this.klang.tick(); }
  _dreh(p){ if(p.q?.setzen && !p.a.fertig){ p.a.quer = !p.a.quer; this.klang.tick(); } }
  /** Linksklick oder Leertaste auf dem gewählten Feld: Schiff setzen, wieder aufnehmen oder schießen */
  _klickFeld(p){
    const q = p.q, a = p.a, [c,r] = a.wahl; if(q.zu) return; if(!q.setzen){ if(q.dran!==a.seite || q.schuss.length || q.wart>0 || q.B[1-a.seite].S[c][r]){ this.klang.tick(); return; } this.will(p,`f${c},${r}`); return; }
    if(a.fertig) return; const B = q.B[a.seite], da = B.F[c][r], i = this._naechstes(a); if(da>=0){ a.quer = B.L[da].w; this.will(p,`n${da}`); return; } if(i<0) return; if(this._platzFrei(B,i,this._zellen(B.L[i].l,c,r,a.quer))) this.will(p,`s${i},${c},${r},${a.quer ? 1 : 0}`); else this.klang.schlecht();
  }
  tat(p, w){
    const q = p.q, a = p.a; if(!q?.B || q.zu) return; const mein = this._me()===p, n = w.slice(1).split(',').map(Number); if(!n.every(v=>Number.isInteger(v) && v>=0 && v<N)) return;
    if(q.setzen){ if(a.fertig) return; const B = q.B[a.seite]; if(w[0]==='s' && n.length===4 && B.L[n[0]]){ if(this._setz(q,a.seite,n[0],n[1],n[2],!!n[3]) && mein) this.klang.plopp?.(); } else if(w[0]==='n' && B.L[n[0]]) this._nimm(B,n[0]); else if(w[0]==='z') this._wuerfle(q,a.seite); else if(w[0]==='b' && B.L.every(L=>L.Z)){ a.fertig = true; if(mein) this.klang.gut(); } return; }
    if(w[0]==='f' && n.length===2 && q.dran===a.seite && !q.schuss.length && q.wart<=0 && !q.B[1-a.seite].S[n[0]][n[1]]) this._schiess(q,a,n[0],n[1]);
  }
  _schiess(q, a, c, r){ q.B[1-a.seite].S[c][r] = 1; a.schT = 0.4; a.rueck = 1; const P = this.paarPlatz(q,a.seite); q.schuss.push({ s:a.seite, c, r, t:0, x0:2*q.x-P.x, z0:P.z, o:null }); if(this._schau()===q) this.klang.wusch(); }
  // ----- Ablauf -----
  duell(q, dt, an){
    for(const a of q.d) a.schT -= dt; if(!an) return; q.zt += dt;
    if(q.setzen){
      for(const a of q.d){ if(a.fertig) continue; const bot = !a.p || a.p.bot; if(bot){ a.kiT -= dt; if(a.kiT<=-1.5){ this._wuerfle(q,a.seite,true); a.fertig = true; } } else if(q.zt>=SETZT){ this._wuerfle(q,a.seite,true); a.fertig = true; } }
      if(q.d.every(a=>a.fertig)){ q.setzen = false; this._dran(q,Math.random()<0.5 ? 0 : 1,1.3); } return;
    }
    q.wart -= dt; for(const f of q.schuss.slice()){ f.t += dt; if(f.t<FLUG) continue; q.schuss.splice(q.schuss.indexOf(f),1); f.o?.removeFromParent(); const traf = this._ein(q,f); if(q.zu) return; this._dran(q,traf ? f.s : 1-f.s,traf ? 0.35 : 0.6); } if(q.schuss.length || q.wart>0) return;
    const a = q.d[q.dran], bot = !a.p || a.p.bot; a.kiT -= dt; if(bot ? a.kiT<=0 : q.zt>=ZUG){ const f = this._ki(q,a); if(f) this._schiess(q,a,f[0],f[1]); }
  }
  _dran(q, s, wart){ const neu = q.dran!==s; q.dran = s; q.wart = wart; q.zt = 0; q.d[s].kiT = rnd(0.5,1.1)+this.level.denk*0.8; const me = this._me(); if(neu && me?.q===q && me.a.seite===s && !this.zweiMenschen()) this.klang.item?.(); }
  _ein(q, f){
    const g = 1-f.s, B = q.B[g], i = B.F[f.c][f.r], a = q.d[f.s], mein = this._schau()===q, o = { x:q.x+fx(f.c), y:0.2, z:fz(g,f.r) }; if(i<0){ B.S[f.c][f.r] = 2; a.serie = 0; if(a.p) a.p.stats.daneben++; q.gr.push({ g, c:f.c, r:f.r, da:0 }); this.effekt.funken(o,['#ffffff','#8ad8ff'],mein ? 18 : 6,{ v:2, hoch:7 }); if(mein) this.klang.rausch(0.3,{ vol:0.13, f:1400, bis:400 }); return false; }
    const L = B.L[i]; B.S[f.c][f.r] = 3; L.hin++; a.serie++; if(a.p){ a.p.stats.treffer++; a.p.stats.serie = Math.max(a.p.stats.serie,a.serie); } q.gr.push({ g, c:f.c, r:f.r, da:0, feuer:true }); this.effekt.ausbruch(o,'#ff8a3a',0.7); this.effekt.funken(o,['#ffd23f','#ff6a3a','#ffffff'],mein ? 26 : 10,{ v:5, hoch:7 }); const ich = this._me(); if(mein){ this.klang.knall(0.5); this.ruettel(ich?.q===q && ich.a.seite===g ? 0.6 : 0.25); }
    if(L.hin>=L.l){ L.weg = true; for(const [c,r] of L.Z) for(let x=-1;x<2;x++) for(let y=-1;y<2;y++) if(B.S[c+x]?.[r+y]===0){ B.S[c+x][r+y] = 2; q.gr.push({ g, c:c+x, r:r+y, da:0 }); } this.zahl({ x:L.x, y:1.8, z:L.z },'Versenkt!','#ffd23f'); this.effekt.ausbruch({ x:L.x, y:0.4, z:L.z },'#ff6a3a',1.3); this.punkt(q,f.s); } else if(mein) this.zahl({ x:o.x, y:1.2, z:o.z },'Treffer','#ff8a5a'); return true;
  }
  /** Bot: sucht im Schachbrettmuster und schießt nach einem Treffer rundherum weiter */
  _ki(q, a){ const B = q.B[1-a.seite], E = this.level, frei = []; for(let c=0;c<N;c++) for(let r=0;r<N;r++) if(!B.S[c][r]) frei.push([c,r]); if(!frei.length) return null; if(Math.random()>E.fehler*0.5+0.08){ const T = []; for(let c=0;c<N;c++) for(let r=0;r<N;r++) if(B.S[c][r]===3 && !B.L[B.F[c][r]].weg) for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]) if(B.S[c+x]?.[r+y]===0) T.push([c+x,r+y,B.S[c-x]?.[r-y]===3 ? 5 : 1]); if(T.length){ const m = Math.max(...T.map(t=>t[2])); return pick(T.filter(t=>t[2]===m)); } } const S = frei.filter(([c,r])=>(c+r)%2===0); return pick(S.length ? S : frei); }
  /** Eine Partie für alle: Sieger vor Verlierer, dazu zählt, wie viele Schiffe übrig sind oder versenkt wurden */
  rundenPunkte(p){ const q = p.q, s = p.a.seite; return q.sieger===s ? 3+LAENGEN.length-q.s[1-s] : q.s[s]; }
  spannung(){ const q = this._schau(); return q ? klemm(Math.max(...q.s)/LAENGEN.length,0,1) : 0; }
  zug(p){ p.moving = false; p.vel.set(0,0,0); if(!p.q) return; p.pos.x = p.a.x; p.pos.z = p.a.z; p.y = 0.32; p.face = this.phase==='end' ? (this._seite() ? Math.PI : 0) : p.a.face; }
  figur(p){ const J = p.J, q = p.q; if(!J?.ArmR || !q) return; if(q.zu && q.sieger===p.a.seite){ J.ArmL.rotation.x = J.ArmR.rotation.x = -2.9+Math.sin(this.t*10)*0.2; p.body.position.y += Math.abs(Math.sin(this.t*6))*0.3; } else if(!q.zu){ J.ArmR.rotation.x = p.a.schT>0 ? -2.6 : -0.9; } }
  // ----- Anzeige -----
  _seite(){ const me = this._me(), q = this._schau(); return me?.q===q ? me.a.seite : 0; }
  start(o){ super.start({ ...o, runden:1 });   /* auch im Party-Mix nur eine Partie, sie dauert länger als drei kurze Runden */
    addEventListener('pointermove',this._mm ||= e=>{ this._mausN = [e.clientX/innerWidth*2-1,-(e.clientY/innerHeight*2-1)]; }); }
  stop(){ removeEventListener('pointermove',this._mm); super.stop(); }
  optik(dt){
    this.weltTick(dt); this._dlNeu(); const me = this._me(), z = this.phase==='play', t = this.t, zw = this.zweiMenschen(), F = this._F ||= new THREE.Color(); if(z && zw) for(const p of this.players) if(p.m.human!=null && !p.bot && p.q?.setzen && !p.a.fertig && !(p.a.bitte>t)){ p.a.bitte = t+1; if(this._naechstes(p.a)>=0) this.will(p,'z'); this.will(p,'b'); }   /* zwei an einem Bildschirm: verdeckt auslosen, sonst sieht jeder alles */
    if(me?.q && this._mausN){ const f = this._feld(...this._mausN); this._mausN = null; if(f) me.a.wahl = f; }
    for(const q of this.paare){ if(!q.B) continue; q.B.forEach((B,s)=>{ const eig = me?.q===q ? !zw && me.a.seite===s : true; for(const L of B.L){ L.o.visible = !!L.Z && (eig || L.weg || q.zu || this.phase==='end'); if(L.weg){ L.t += dt; const k = klemm(L.t/1.4,0,1); L.o.position.y = 0.08-k*0.34; L.o.rotation.z = k*0.35; if(Math.random()<dt*3) this.effekt.staub({ x:L.x+rnd(-0.5,0.5), y:0.4, z:L.z },'#4a4a5a',1,0.6); } else L.o.position.y = 0.08+Math.sin(t*1.8+L.x+L.z)*0.04; } });
      for(const g of q.gr){ if(!g.da){ g.da = 1; F.set(g.feuer ? '#ff4a3a' : '#a8d8ff'); q.felder[g.g].setColorAt(g.c*N+g.r,F); q.felder[g.g].instanceColor.needsUpdate = true; } else if(g.feuer && this._schau()===q && Math.random()<dt*5) this.effekt.funken({ x:q.x+fx(g.c)+rnd(-0.2,0.2), y:0.35, z:fz(g.g,g.r) },['#ffb03a','#ff6a3a'],1,{ v:0.4, hoch:2.4 }); }
      for(const f of q.schuss){ if(!f.o){ f.o = new THREE.Mesh(this.raG,this.sM); this.rb.add(f.o); } const k = klemm(f.t/FLUG,0,1), x = f.x0+(q.x+fx(f.c)-f.x0)*k, zz = f.z0+(fz(1-f.s,f.r)-f.z0)*k, y = 1.1+Math.sin(k*Math.PI)*3.6-k; const o = f.o; o.lookAt(x,y,zz); o.rotateX(Math.PI/2); o.position.set(x,y,zz); if(Math.random()<dt*50) this.effekt.funken({ x, y, z:zz },['#ffd23f','#ffffff'],1,{ v:0.5 }); }
      q.d.forEach((a,s)=>{ const r = q.rahmen[s], ich = z && !q.zu && !q.setzen && q.dran===s && a.p && a.p.m.human!=null && !a.p.bot; r.visible = !!ich; if(!ich) return; const [c,w] = a.wahl, voll = q.B[1-s].S[c][w]; r.position.set(q.x+fx(c),0.06,fz(1-s,w)); r.scale.setScalar(1+Math.sin(t*8)*0.05); r.material.opacity = voll || q.schuss.length || q.wart>0 ? 0.25 : 1; }); }
    this._geistschiff(me,z && !zw); this._tafel(me,z && !zw); const q = me?.q, rest = z && q && !q.zu && !me.bot ? q.setzen ? me.a.fertig ? 99 : SETZT-q.zt : q.dran===me.a.seite && !q.schuss.length ? ZUG-q.zt : 99 : 99; this.uhr(rest<=8 ? rest : null,8,false);
  }
  /** Das Schiff an der Maus: grün passt, rot passt nicht */
  _geistschiff(me, an){
    const q = me?.q, i = an && q?.B && q.setzen && !me.a.fertig && !me.bot && q.B[me.a.seite].F[me.a.wahl[0]][me.a.wahl[1]]<0 ? this._naechstes(me.a) : -1, g = this._gs ||= (()=>{ const m = new THREE.Mesh(this.sG[3],new THREE.MeshBasicMaterial({ color:'#7cff9b', transparent:true, opacity:0.75, depthWrite:false })), k = Array.from({ length:3 },()=>new THREE.Mesh(this.feldG,neon('#7cff9b',1.2,{ transparent:true, opacity:0.55, depthWrite:false }))); this.buehne.add(m,...k); return { m, k }; })();
    g.m.visible = i>=0; g.k.forEach(k=>{ k.visible = false; }); if(i<0) return; const s = me.a.seite, B = q.B[s], l = B.L[i].l, Z = this._zellen(l,me.a.wahl[0],me.a.wahl[1],me.a.quer), ok = this._platzFrei(B,i,Z), f = ok ? '#7cff9b' : '#ff5a5a'; g.m.geometry = this.sG[l]; this._lege(q,s,g.m,{ l, w:me.a.quer, Z }); g.m.position.y = 0.3+Math.sin(this.t*5)*0.05; g.m.material.color.set(f); Z.forEach(([c,r],n)=>{ const k = g.k[n]; k.visible = true; k.position.set(q.x+fx(c),0.03,fz(s,r)); k.material.color.set(f); });
  }
  hudBau(H){ const d = document.createElement('div'), b = document.createElement('b'), z = document.createElement('div'); d.className = 'sz hidden'; const K = (t,f,c)=>{ const k = document.createElement('button'); k.className = 'bs-klick '+(c||''); k.textContent = t; k.addEventListener('pointerdown',e=>{ e.preventDefault(); const p = this._me(); if(p?.q?.setzen && !p.a.fertig && this.phase==='play') f(p); }); z.append(k); return k; }; K('Drehen',p=>this._dreh(p)); K('Zufall',p=>this.will(p,'z')); this.szF = K('Fertig',p=>this.will(p,'b'),'los'); d.append(b,z); H.extra.append(d); this.sz = d; }
  _tafel(me, an){
    const d = this.sz, q = me?.q; if(!d) return; an = an && q?.B && !q.zu && !me.bot; d.classList.toggle('hidden',!an); if(!an) return; const a = me.a, i = q.setzen ? this._naechstes(a) : -1, dr = q.dran===a.seite, wer = this.name(q.d[1-a.seite]); d.classList.toggle('kampf',!q.setzen || a.fertig); this.szF.disabled = i>=0;
    const [t,f] = q.setzen ? a.fertig ? [`${wer} setzt noch …`,'#aab0d8'] : i<0 ? ['Alles gesetzt? Dann Fertig!','#7cff9b'] : [`Setz Schiff ${LAENGEN.length-q.B[a.seite].L.filter(L=>!L.Z).length+1} von ${LAENGEN.length}`,'#4fd0ff'] : dr ? [q.schuss.length ? 'Feuer!' : a.serie ? 'Treffer! Noch ein Schuss' : 'Du bist dran!','#ffd23f'] : [`${wer} ist dran`,'#aab0d8']; if(d.firstChild.textContent!==t) d.firstChild.textContent = t; d.style.setProperty('--f',f);
  }
  statusText(me){ const q = me?.q; if(!q) return ''; if(q.zu) return this.phase==='play' ? 'Du schaust zu' : ''; return q.setzen ? 'Flotte aufstellen' : this.zweiMenschen() ? `${this.name(q.d[q.dran])} ist dran` : q.dran===me.a.seite ? ['Du bist dran!',true] : 'Gegner ist dran'; }
  kamera(dt, cam){ const q = this._schau(); if(!q) return true; const zw = this.zweiMenschen(), H = this.players.filter(p=>p.m.human!=null), gem = !zw || H[0]?.q===H[1]?.q, k = Math.max(1,0.95/cam.aspect); this._fov(cam,46); if(!gem || (zw && gem)){ const xs = H.map(p=>p.q.x), x = xs.reduce((a,b)=>a+b,0)/xs.length, w = gem ? 1 : 1.9; cam.position.set(x,19*k*w,11*k*w); cam.lookAt(x,0,0.8); return true; } const s = this._seite() ? -1 : 1, e = this.phase==='end'; this._cx = this._cx==null || Math.abs(this._cx-q.x)>60 ? q.x : zu(this._cx,q.x,4,dt); const me = this._me(), nah = this._nah = zu(this._nah||0,me?.q===q && q.setzen && !e ? 1 : 0,3.5,dt); cam.position.set(this._cx+(e ? Math.sin(this.t*0.4)*3 : 0),(21.6-nah*7.2)*k,s*(12.6*k-nah*0.5)); cam.lookAt(this._cx,0,s*(nah*4.9+0.25*(1-nah))); return true; }
}
