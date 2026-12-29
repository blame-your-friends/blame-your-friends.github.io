// Minispiel „Kugel-Labyrinth“ (zwei Teams, 2–8 Spieler, gedacht als 2 gegen 2, Idee von Claude): Jedes Team kippt ein Brett, einer längs, einer quer. Die Kugel muss ins Ziel, an den Löchern vorbei.
// Nur wer sich abspricht, kommt durch. Wer allein im Team ist, kippt beide Richtungen. Wer zuerst alle drei Bretter schafft, gewinnt.
import * as THREE from 'three';
import { klemm, hyp, eingabe } from './basis.js';
import { Schiene, zu } from './schiene.js';
import { mische } from './netz.js';
import { V, rnd, pick, TAU, neon, stoff, teil, fuege, mat4, klotz } from './kulisse.js';
import { weltBau, Sammler } from './welt.js';
import { mitTeams, leibchen, TEAM } from './teams.js';

export const INFO = {
  id:'labyrinth', name:'Kugel-Labyrinth', kategorie:'2 gegen 2', spieler:[2,8], ort:'Riesiges Spielzimmer', akzent:'#ffb84a', musik:'labyrinth', tod:-1e9, keinFall:true, geist:null, stupsen:false, springen:false, freieMaus:true, karten:[], flug:{ r:26, h:17, blick:0 },
  regeln:'Kippt das Brett zusammen und rollt die Kugel ins Ziel.', handy:{ stick:true, t:[] },
  hilfe:'Einer kippt mit W und S, der andere mit A und D', rundenText:'Drei Bretter pro Runde.', eigeneTasten:[['W / S','Vor und zurück kippen'],['A / D','Seitlich kippen'],['Pfeile','Spieler 2']],
  css:`@media(pointer:coarse){.mg.bs .lb.lb{bottom:176px;font-size:15px;padding:8px 16px} .mg.bs .lb.lb b{display:none}} @media (max-height:520px) and (orientation:landscape){.mg.bs .lb.lb{bottom:10px;font-size:13px;padding:5px 14px}} .mg.bs .lb{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);display:flex;gap:10px;align-items:center;padding:10px 24px;border-radius:18px;background:rgba(20,10,40,.8);border:2px solid var(--c);font:900 19px Unbounded,Rubik,sans-serif;color:#fff;white-space:nowrap} .mg.bs .lb b{display:inline-block;min-width:34px;padding:5px 9px;border-radius:9px;background:#fff;color:#201040;text-align:center}`,
  anleitung:[ { title:'Geteilte Kontrolle', text:'Einer kippt vor und zurück, der andere nach links und rechts.' }, { title:'Löcher', text:'Fällt die Kugel, geht es am letzten Leuchtpunkt weiter.' }, { title:'Drei Bretter', text:'Wer zuerst alle drei schafft, gewinnt die Runde.' } ],
};
// # Wand, o Loch, S Start, Z Ziel, c Leuchtpunkt. 11 breit, 9 hoch
const BRETT = [
  ['S..#.......','...#...o...','...#..###..','...#..#....','...c..#..o.','##....#....','o.....#.###','...o..#....','......c...Z'],
  ['S....#....o','.....#.....','.###.#..##.','...#....#..','o..#..c.#..','...#....#.o','.###.##.#..','.....#o....','..o..#....Z'],
  ['S......o...','...........','######..##.','o......c...','......#....','..#####..o.','..o....#...','##.....###.','Z....c.....'],
  ['...o...#...','.S.....#.Z.','.......#...','####..##..#','.....c.....','.o.......o.','..####.....','..#..c.....','.....o..##.'],
  ['S.....o....','....#......','..o.#.###..','....#...#o.','###.#.c.#..','....###.#..','.o......#..','...##.o.#c.','...#......Z'],
  ['...S.......','.......o...','#####.####.','..o.....c..','...........','.####.##.#.','...c..o....','.o.........','....#.Z.#..'],
];
const NX = 11, NZ = 9, C = 0.92, RB = 0.27, G = 9.6, KIPP = 0.3, ZEIT = 55, SX = 7.4, BN = 3;   // BN: Bretter pro Runde
const wx = c=>(c-(NX-1)/2)*C, wz = r=>(r-(NZ-1)/2)*C;
/** Weg vom Ziel aus: Entfernung je Feld, Löcher und Wände gesperrt */
function weg(B){ const D = Array.from({ length:NZ },()=>Array(NX).fill(99)), Q = []; for(let r=0;r<NZ;r++) for(let c=0;c<NX;c++) if(B[r][c]==='Z'){ D[r][c] = 0; Q.push([c,r]); } while(Q.length){ const [c,r] = Q.shift(); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const x = c+a, z = r+b, f = B[z]?.[x]; if(!f || f==='#' || f==='o' || D[z][x]<=D[r][c]+1) continue; D[z][x] = D[r][c]+1; Q.push([x,z]); } } return D; }

export class TiltMaze extends mitTeams(Schiene) {
  constructor(o){ super(o, INFO); this.R = 14; this._welt(); }
  mitte(){ return { x:0, y:0.5, z:0, r:13 }; }
  _welt(){
    weltBau(this, { farben:['#ffb84a',TEAM[0].f,TEAM[1].f], nebel:'#4a2a6a', dichte:0.004, himmel:{ oben:'#241058', mitte:'#7a3a9a', glut:'#ffc08a', unten:'#341a5a', sterne:0.6, wolken:'#ffb0d8' }, licht:{ oben:'#fff4e8', unten:'#7a5aa8', hemi:1.4, sonne:'#ffe8c8', stark:2.2, bereich:20, von:[-8,24,10], gegen1:TEAM[0].f, gegen2:TEAM[1].f }, stadt:false, verkehr:false, kegel:false });
    const S = new Sammler(); S.geo(new THREE.CylinderGeometry(17,17,1,72),'#5a3a8a',mat4(0,-1.9,0)).geo(new THREE.TorusGeometry(17,0.4,12,90).rotateX(Math.PI/2),'#ffb84a',mat4(0,-1.5,0)); const F = ['#ff6a7a','#ffb84a','#7cd86a','#4fb8ff','#b07aff','#ff8ad0']; for(let i=0;i<9;i++) for(let k=0;k<9;k++) if((i+k)%2 && hyp(i-4,k-4)<4.6) S.kiste((i-4)*3.4,-1.42,(k-4)*3.4,3.3,0.05,3.3,'#6a4a9e',0.1);
    // Spielzeug rundherum: Bauklötze, Buntstifte, Bälle, Ringpyramide
    for(let i=0;i<26;i++){ const a = i/26*TAU, r = 21+(i*7%5), x = Math.cos(a)*r, z = Math.sin(a)*r, f = F[i%6]; if(z>13 && Math.abs(x)<17) continue; if(i%4===0){ for(let k=0;k<4;k++) S.kiste(x+(k%2)*0.4,-3+k*2.7,z,2.6,2.6,2.6,F[(i+k)%6],0.35,k*0.5+i); } else if(i%4===1){ S.rohr(x,-3,z,1.0,11,f,1.0,6).geo(new THREE.ConeGeometry(1.0,2.2,6),'#ffe0b8',mat4(x,9.1,z)).geo(new THREE.ConeGeometry(0.36,0.8,6),f,mat4(x,9.9,z)); } else if(i%4===2) S.geo(new THREE.SphereGeometry(2.4,28,20),f,mat4(x,0,z)).geo(new THREE.TorusGeometry(2.42,0.16,8,40),'#ffffff',mat4(x,0,z,1.2,i,0)); else { for(let k=0;k<5;k++) S.geo(new THREE.TorusGeometry(2.3-k*0.38,0.55,14,36).rotateX(Math.PI/2),F[(i+k)%6],mat4(x,-2.2+k*1.05,z)); S.geo(new THREE.SphereGeometry(0.7,16,12),'#ffffff',mat4(x,3.4,z)); } } this.world.add(S.netz({ metalness:0.05, roughness:0.45 }));
    for(const t of [0,1]){ const s = t ? 1 : -1, U = new Sammler(); U.rohr(s*SX,-1.5,0,0.9,1.0,'#ffce8a',0.35,24).geo(new THREE.TorusGeometry(1.5,0.16,10,40).rotateX(Math.PI/2),TEAM[t].f,mat4(s*SX,-1.36,0)); this.world.add(U.netz()); }
    this.kM = new THREE.MeshStandardMaterial({ color:'#f4f8ff', metalness:0.85, roughness:0.12 }); this.kG = new THREE.SphereGeometry(RB,28,20);
  }
  // ----- Runde -----
  statistik(){ return { loch:0, ziel:0 }; }
  auszeichnungen(){ return [ { title:'Ruhige Hand', stat:'ziel', min:5, text:v=>`${v} Bretter geschafft` }, { title:'Loch an Loch', stat:'loch', min:3, text:v=>`${v} Kugeln versenkt` } ]; }
  aufbau(){ if(this.runde===1 || !this._folge) this._folge = mische([0,1,2,3,4,5]); const i = (this.runde-1)*BN; this.liste = Array.from({ length:BN },(_,k)=>this._folge[(i+k)%6]); for(const T of this.T||[]) this._weg_(T);   /* sonst stehen die Wände der Vorrunde noch im neuen Brett */
    this.T = [0,1].map(t=>({ t, nr:0, kx:0, kz:0, x:0, y:0, z:0, vx:0, vz:0, vy:0, tot:0, fertig:0 })); for(const T of this.T) this._brett(T); }
  _weg_(T){ T.o?.traverse(o=>{ if(o.geometry && o.geometry!==this.kG) o.geometry.dispose(); }); T.o?.removeFromParent(); T.o = null; }
  _brett(T){
    this._weg_(T); const B = T.B = BRETT[this.liste[T.nr]], s = T.t ? 1 : -1, f = TEAM[T.t].f, S = new Sammler(), W = NX*C, H = NZ*C, o = T.o = new THREE.Group(); T.D = weg(B); T.cp = null;
    // Brett aus Kacheln, Löcher bleiben als dunkle Trichter
    for(let r=0;r<NZ;r++) for(let c=0;c<NX;c++){ const x = wx(c), z = wz(r), k = B[r][c]; if(k!=='o') S.kiste(x,-0.2,z,C*0.995,0.2,C*0.995,(r+c)%2 ? '#fbe9c8' : '#f3dbb0',0.02); else { const L = new THREE.Shape([[-C/2,-C/2],[C/2,-C/2],[C/2,C/2],[-C/2,C/2]].map(q=>new THREE.Vector2(...q))), h = new THREE.Path(); h.absarc(0,0,0.37,0,TAU,true); L.holes.push(h); S.geo(new THREE.ExtrudeGeometry(L,{ depth:0.2, bevelEnabled:false, curveSegments:22 }).rotateX(Math.PI/2),(r+c)%2 ? '#fbe9c8' : '#f3dbb0',mat4(x,0,z)).geo(new THREE.CylinderGeometry(0.37,0.3,0.5,24,1,true),'#2a1430',mat4(x,-0.26,z)).geo(new THREE.CircleGeometry(0.31,24).rotateX(-Math.PI/2),'#120818',mat4(x,-0.48,z)).glut(new THREE.TorusGeometry(0.385,0.022,6,30).rotateX(Math.PI/2),'#ff5a6a',mat4(x,0.012,z),1.5); } if(k==='#'){ S.geo(new THREE.BoxGeometry(C,0.44,C),'#5a3fd0',mat4(x,0.22,z)).geo(new THREE.BoxGeometry(C,0.05,C),'#8d78ff',mat4(x,0.465,z)); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) if(B[r+b]?.[c+a] && B[r+b][c+a]!=='#') S.neon(x+a*(C/2-0.025),0.495,z+b*(C/2-0.025),a ? 0.05 : C,0.02,b ? 0.05 : C,'#d8d0ff',1.2); } if(k==='Z') S.glut(new THREE.CircleGeometry(0.42,28).rotateX(-Math.PI/2),'#5aff8a',mat4(x,0.012,z),1.5).glut(new THREE.TorusGeometry(0.44,0.03,6,30).rotateX(Math.PI/2),'#ffffff',mat4(x,0.02,z),1.5); if(k==='c') S.glut(new THREE.RingGeometry(0.24,0.36,26).rotateX(-Math.PI/2),'#4fd8ff',mat4(x,0.012,z),1.6); if(k==='S'){ T.sx = x; T.sz = z; S.geo(new THREE.RingGeometry(0.26,0.38,26).rotateX(-Math.PI/2),'#ffffff',mat4(x,0.012,z)); } }
    for(const q of [-1,1]){ S.kiste(0,-0.32,q*(H/2+0.17),W+0.68,0.86,0.34,'#8a4f2c',0.12).kiste(q*(W/2+0.17),-0.32,0,0.34,0.86,H,'#8a4f2c',0.12); S.neon(0,0.56,q*(H/2+0.17),W+0.3,0.03,0.08,f).neon(q*(W/2+0.17),0.56,0,0.08,0.03,H,f); } const k = T.k = new THREE.Mesh(this.kG,this.kM); k.castShadow = true; const zf = T.zf = new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.4,2.4,20,1,true).translate(0,1.2,0),new THREE.MeshBasicMaterial({ color:'#5aff8a', transparent:true, opacity:0.22, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending })); for(let r=0;r<NZ;r++) for(let c=0;c<NX;c++) if(B[r][c]==='Z') zf.position.set(wx(c),0,wz(r)); o.add(S.netz({ metalness:0.05, roughness:0.5 }),k,zf); o.position.set(s*SX,0.35,0); this.buehne.add(o); this._leg(T);
  }
  _leg(T){ const [x,z] = T.cp || [T.sx,T.sz]; Object.assign(T,{ x, z, y:1.6, vx:0, vz:0, vy:0, tot:0 }); }
  teamPlatz(t, k){ const s = t ? 1 : -1, P = [[0,1],[-s,0],[0,-1],[s,0]][k%4]; return { x:s*SX+P[0]*(NX*C/2+1.35), y:-1.4, z:P[1]*(NZ*C/2+1.35), face:Math.atan2(-P[0],-P[1]) }; }
  teamBereit(){ this.T.forEach(T=>{ const n = this.groesse[T.t]; this.team(T.t).forEach((p,i)=>{ p.ax = n===1 ? 'beide' : i%2 ? 'x' : 'z'; }); }); for(const p of this.players){ p.kx_ = p.kz_ = 0; leibchen(p); } }
  boden(){ return -1.4; }
  // ----- Eingabe -----
  _roh(p){ const k = this.keys, h = p.m.human, T = this.touch, zw = this.zweiMenschen(), an = (a,b)=>(k.has(a) || !zw && k.has(b)) ? 1 : 0; if(h===1) return { x:an('ArrowRight')-an('ArrowLeft'), z:an('ArrowDown')-an('ArrowUp') }; if(T.active) return { x:klemm(T.x*1.2,-1,1), z:klemm(T.z*1.2,-1,1) }; return { x:an('KeyD','ArrowRight')-an('KeyA','ArrowLeft'), z:an('KeyS','ArrowDown')-an('KeyW','ArrowUp') }; }
  netzLies(){ const p = this._me(); return p && this._roh(p); }
  zug(p, dt){ p.vel.set(0,0,0); p.moving = false; const P = this.teamPlatz(p.team,p.nr); p.pos.x = P.x; p.pos.z = P.z; p.y = -1.4; p.face = P.face; const i = this.phase!=='play' ? { x:0, z:0 } : p.bot ? this._ki(p,dt) : eingabe(p) || this._roh(p); p.kx_ = p.ax==='z' ? 0 : klemm(i.x||0,-1,1); p.kz_ = p.ax==='x' ? 0 : klemm(i.z||0,-1,1); }
  // ----- Kugel -----
  immer(dt){
    for(const T of this.T||[]){ const L = this.team(T.t); let x = 0, z = 0, nx = 0, nz = 0; for(const p of L){ if(p.ax!=='z'){ x += p.kx_; nx++; } if(p.ax!=='x'){ z += p.kz_; nz++; } } const a = this.phase==='play' && !T.fertig; T.kx = zu(T.kx,a && nx ? x/nx : 0,6,dt); T.kz = zu(T.kz,a && nz ? z/nz : 0,6,dt); if(this.phase!=='play') continue; if(T.fertig>0){ T.fertig -= dt; if(T.fertig<=0){ T.fertig = 0; T.nr++; if(T.nr<BN) this._brett(T); } continue; } if(T.nr>=BN) continue;
      if(T.tot>0){ T.tot -= dt; T.vy -= 14*dt; T.y += T.vy*dt; T.x = zu(T.x,T.hx,16,dt); T.z = zu(T.z,T.hz,16,dt); if(T.tot<=0) this._leg(T); continue; } if(T.y>RB){ T.vy -= 16*dt; T.y += T.vy*dt; if(T.y<=RB){ T.y = RB; T.vy = T.vy<-3 ? -T.vy*0.3 : 0; if(this._meins(T)) this.klang.ton(300,0.08,{ vol:0.1 }); } }
      const N = 3, h = dt/N; for(let k=0;k<N;k++){ T.vx += T.kx*KIPP*G*h; T.vz += T.kz*KIPP*G*h; const r = Math.exp(-h*0.95); T.vx *= r; T.vz *= r; T.x += T.vx*h; T.z += T.vz*h; const X = NX*C/2-RB, Z = NZ*C/2-RB; if(Math.abs(T.x)>X){ T.x = Math.sign(T.x)*X; this._tock(T,Math.abs(T.vx)); T.vx *= -0.3; } if(Math.abs(T.z)>Z){ T.z = Math.sign(T.z)*Z; this._tock(T,Math.abs(T.vz)); T.vz *= -0.3; } const c0 = Math.round(T.x/C+(NX-1)/2), r0 = Math.round(T.z/C+(NZ-1)/2); for(let r1=r0-1;r1<=r0+1;r1++) for(let c1=c0-1;c1<=c0+1;c1++) if(T.B[r1]?.[c1]==='#'){ const qx = klemm(T.x,wx(c1)-C/2,wx(c1)+C/2), qz = klemm(T.z,wz(r1)-C/2,wz(r1)+C/2), dx = T.x-qx, dz = T.z-qz, d = hyp(dx,dz); if(d<RB && d>1e-6){ T.x = qx+dx/d*RB; T.z = qz+dz/d*RB; const v = (T.vx*dx+T.vz*dz)/d; if(v<0){ this._tock(T,-v); T.vx -= dx/d*v*1.3; T.vz -= dz/d*v*1.3; } } } }
      const c = Math.round(T.x/C+(NX-1)/2), r = Math.round(T.z/C+(NZ-1)/2), f = T.B[r]?.[c], d = hyp(T.x-wx(c),T.z-wz(r)); if(f==='o' && d<0.31 && T.y<RB+0.05){ T.tot = 0.75; T.vy = -1; T.hx = wx(c); T.hz = wz(r); T.vx = T.vz = 0; for(const p of L) p.stats.loch++; if(this._meins(T)){ this.klang.schlecht(); this.ruettel(0.3); this.banner('Reingefallen!','',700,'#ff9a8b'); } } else if(f==='c' && d<0.45 && (!T.cp || hyp(T.cp[0]-wx(c),T.cp[1]-wz(r))>0.1)){ T.cp = [wx(c),wz(r)]; if(this._meins(T)) this.klang.ton(700,0.2,{ vol:0.14, zu:1.5 }); this.effekt.funken(this._ort(T,T.x,0.3,T.z),['#4fd8ff','#ffffff'],16,{ v:3, hoch:4 }); }
      else if(f==='Z' && d<0.4){ T.fertig = T.nr<BN-1 ? 1.1 : 0.01; for(const p of L) p.stats.ziel++; this.tp[T.t]++; this.teamStand(T.t,this.tp[T.t]); const o = this._ort(T,T.x,0.5,T.z); this.effekt.konfetti(o,70); this.effekt.funken(o,['#5aff8a','#ffffff'],30,{ v:6, hoch:7 }); this._meins(T) ? this.klang.gut() : this.klang.ton(400,0.2,{ vol:0.1 }); this.banner(`Brett ${T.nr+1} geschafft`,TEAM[T.t].name,1000,TEAM[T.t].f); for(const p of L) p.c.cheer(); } }
  }
  _meins(T){ return this.meinTeam()===T.t; }
  _tock(T, v){ if(v>0.9 && this._meins(T)) this.klang.oft('tock',70) && this.klang.ton(190,0.06,{ vol:Math.min(0.2,v*0.05), zu:0.7 }); }
  _ort(T, x, y, z){ return { x:(T.t ? SX : -SX)+x, y:0.35+y, z }; }
  regie(){ const T = this.T; for(const t of [0,1]) if(this.tp[t]>=BN){ this.teamVorbei(t); return; } if(this.spiel>=ZEIT){ const a = this.fort(T[0]), b = this.fort(T[1]); this.teamVorbei(a===b ? null : a>b ? 0 : 1); } }
  
  fort(T){ const c = klemm(Math.round(T.x/C+(NX-1)/2),0,NX-1), r = klemm(Math.round(T.z/C+(NZ-1)/2),0,NZ-1), d = T.D[r][c]; return T.nr*100+(d<99 ? 60-d : 0); }
  rundeText(w){ const [a,b] = super.rundeText(w); return [a, this.sieg==null ? b : `${this.tp[this.sieg]} zu ${this.tp[1-this.sieg]} Bretter`]; }
  statusText(me){ return me ? `Brett ${Math.min(BN,this.T[me.team].nr+1)} von ${BN}` : 'Kugel-Labyrinth'; }
  spannung(){ return klemm(Math.max(...(this.tp||[0]))/BN,0,1); }
  /** Bot: folgt dem kürzesten Weg und bremst vor Kurven. Jeder Bot kümmert sich nur um seine Achse */
  _ki(p, dt){ const T = this.T[p.team], E = this.level; if(!T || T.fertig>0 || T.tot>0 || T.nr>=BN) return { x:0, z:0 }; const K = p.ki ||= { t:0, x:0, z:0 }; K.t -= dt; if(K.t>0) return { x:K.x, z:K.z }; K.t = 0.12+E.denk*0.35; let c = klemm(Math.round(T.x/C+(NX-1)/2),0,NX-1), r = klemm(Math.round(T.z/C+(NZ-1)/2),0,NZ-1), zc = c, zr = r, dir = null; for(let i=0;i<3;i++){ let b = T.D[zr][zc], n = null; for(const [a,e] of [[1,0],[-1,0],[0,1],[0,-1]]){ const d = T.D[zr+e]?.[zc+a]; if(d!=null && d<b){ b = d; n = [a,e]; } } if(!n || dir && (n[0]!==dir[0] || n[1]!==dir[1])) break; dir = n; zc += n[0]; zr += n[1]; }
    const tx = wx(zc)-T.x, tz = wz(zr)-T.z, u = E.fehler*0.8+0.3, wk = this.t*0.9+p.i; const quer = dir ? (dir[0] ? 'z' : 'x') : ''; const q = (e,v,ist)=>klemm(e*(quer===ist ? 2.6 : 1.15)-v*1.15,-0.72,0.72); K.x = klemm(q(tx,T.vx,'x')+Math.sin(wk*2.3)*u*0.6,-1,1); K.z = klemm(q(tz,T.vz,'z')+Math.cos(wk*1.9)*u*0.6,-1,1); return { x:K.x, z:K.z }; }
  // ----- Anzeige -----
  hudBau(H){ const d = document.createElement('div'); d.className = 'lb hidden'; H.extra.append(d); this.lb = d; }
  figur(p){ const J = p.J; if(!J?.ArmR) return; const T = this.T?.[p.team]; if(!T) return; const s = Math.max(Math.abs(p.kx_),Math.abs(p.kz_)); J.ArmL.rotation.x = J.ArmR.rotation.x = -1.75-Math.sin(this.t*3+p.i)*0.05; const f = Math.sin(p.face)*p.kx_+Math.cos(p.face)*p.kz_; p.lehn = zu(p.lehn||0,f*0.3,8,1/60); p.body.rotation.x = p.lehn; if(s>0.3){ J.LegL.rotation.x = 0.25; J.LegR.rotation.x = -0.25; } }
  optik(dt){
    this.weltTick(dt); const Q = this._Q ||= new THREE.Quaternion(), A = this._A ||= V(); for(const T of this.T||[]){ if(!T.o) continue; T.o.rotation.set(T.kz*KIPP*0.75,0,-T.kx*KIPP*0.75); T.k.position.set(T.x,T.y,T.z); T.k.visible = !(T.fertig>0) && T.y>-0.6; const v = hyp(T.vx,T.vz); if(v>0.05){ Q.setFromAxisAngle(A.set(T.vz/v,0,-T.vx/v),v*dt/RB); T.k.quaternion.premultiply(Q); } T.zf.material.opacity = 0.2+Math.sin(this.t*5)*0.08; if(T.nr>=BN) T.k.visible = false; }
    const me = this._me(), z = this.phase==='play'; if(this.lb){ const an = z && me && !this.zweiMenschen(); this.lb.classList.toggle('hidden',!an); if(an && this._lbA!==me.ax+me.team){ this._lbA = me.ax+me.team; this.lb.style.setProperty('--c',TEAM[me.team].f); this.lb.innerHTML = me.ax==='beide' ? '<b>WASD</b> Du kippst alles' : me.ax==='x' ? '<b>A</b><b>D</b> Du kippst nach links und rechts' : '<b>W</b><b>S</b> Du kippst vor und zurück'; } } this.uhr(z ? ZEIT-this.spiel : null,ZEIT);
  }
  kamera(dt, cam){ const me = this._me(), zw = this.zweiMenschen(), H = this.players.filter(p=>p.m.human!=null), gem = me && (!zw || H[0].team===H[1].team), k = Math.max(1,1.5/cam.aspect); this._fov(cam,46); if(this.phase==='end' || !gem){ cam.position.set(0,19*k,15.5*k); cam.lookAt(0,-0.5,0.4); return true; } const x = me.team ? SX : -SX; this._cx = zu(this._cx??x,x*1.0,4,dt); cam.position.set(this._cx*0.93,12.8*k,8.8*k); cam.lookAt(this._cx*0.96,-0.3,-0.35); return true; }
}
