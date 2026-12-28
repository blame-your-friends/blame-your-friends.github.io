// Minispiel „Minigolf“ (alle gegen alle, 2–8 Spieler, Idee von Claude): Alle spielen dieselbe Bahn gleichzeitig, die Bälle kicken sich gegenseitig weg.
// Maus zielt, Linksklick halten lädt den Schlag, loslassen schlägt. Weniger Schläge gewinnt, bei gleich vielen zählt die Zeit.
// Die Bahnen sind Textbilder (BAHN): . Boden, s Sand, w Wasser, # Klotz, o Prallpilz, M Windmühle, ^v<> Schubpfeile, 1–4 schräge Ecke, T Abschlag, H Loch.
import * as THREE from 'three';
import { klemm, hyp } from './basis.js';
import { Schiene, zu } from './schiene.js';
import { V, rnd, TAU, neon, stoff, mat4, klotz, schild } from './kulisse.js';
import { weltBau, Sammler } from './welt.js';
import { mische, nurAnzeige } from './netz.js';

export const INFO = {
  id:'minigolf', name:'Minigolf', kategorie:'Alle gegen alle', spieler:[2,8], ort:'Neon-Golf im Orbit', akzent:'#5cffd2', du:true, musik:'minigolf', ausscheiden:false, finale:false, geist:null, stupsen:false, freieMaus:true, springen:false, tod:-1e9, keinFall:true, karten:[],
  regeln:'Alle spielen gleichzeitig. Wer mit den wenigsten Schlägen einlocht, gewinnt die Bahn!', handy:{ stick:false, t:[] },
  hilfe:'Maus: Zielen · Linksklick halten: Kraft · Loslassen: Schlag', rundenText:'Jede Runde eine neue Bahn.', eigeneTasten:[['Maus','Zielen'],['Linksklick halten','Kraft laden'],['Loslassen','Schlagen'],['Spieler 2','Pfeile + Enter']],
  css:`.mg.bs .gk{position:absolute;left:50%;bottom:34px;width:min(380px,70vw);height:24px;margin-left:calc(min(380px,70vw)/-2);border-radius:14px;background:rgba(9,12,40,.72);border:2px solid rgba(255,255,255,.55);overflow:hidden;pointer-events:none;transition:opacity .2s;box-shadow:0 6px 24px rgba(0,0,0,.35)} .mg.bs .gk i{position:absolute;inset:3px auto 3px 3px;width:calc(100% - 6px);border-radius:10px;background:linear-gradient(90deg,#5dffa0,#ffe14a 55%,#ff5a4a);clip-path:inset(0 calc(100% - var(--k,0%)) 0 0 round 10px)} .mg.bs .gk b{position:absolute;inset:0;text-align:center;font:800 13px/20px Rubik,sans-serif;color:#fff;text-shadow:0 1px 4px #000;letter-spacing:.04em} .mg.bs .gk.aus{opacity:0}`,
  anleitung:[ { title:'Zielen und schlagen', text:'Maus zeigt die Richtung. Linksklick halten lädt, loslassen schlägt.' }, { title:'Alle zugleich', text:'Niemand wartet. Triffst du einen anderen Ball, kickst du ihn weg.' }, { title:'Wasser', text:'Ball im Wasser: zurück auf den alten Platz und ein Strafschlag.' } ],
};
const C = 2, NX = 9, BR = 0.21, LOCH = 0.4, ZEIT = 40, VMAX = 16.5, MAX = 9, HINTER = 1.05;
const BAHN = [
  ['  1...2  ','  ..H..  ','  .....  ','  s...s  ','  ..M..  ','  .....  ','  .#.#.  ','  .....  ','  ..T..  ','  4...3  '],
  ['1.......2','....s..H.','....s....','...      ','.o.      ','...      ','..^      ','...      ','.T.      ','4.3      '],
  [' 1.....2 ',' .H..... ',' ....... ',' ww...ww ',' www.www ',' ww...ww ',' ....... ',' ..o.o.. ',' ....... ',' ...T... ',' 4.....3 '],
  [' 1.....2 ',' ...H... ',' ....... ',' .o...o. ',' ...o... ',' .o...o. ',' ....... ',' s..#..s ',' ....... ',' ...T... ',' 4.....3 '],
  ['1......2 ','.H...... ','......s. ','     ... ','     .o. ','     ... ','..s..... ','.T...... ','4......3 '],
  [' 1.....2 ',' ...H... ',' ..sss.. ',' ....... ',' v.^.^.v ',' v.^.^.v ',' ....... ',' #..M..# ',' ....... ',' ...T... ',' 4.....3 '],
];
const ECKE = { 1:[1,1], 2:[-1,1], 3:[-1,-1], 4:[1,-1] }, SCHUB = { '^':[0,-1], v:[0,1], '<':[-1,0], '>':[1,0] }, W2 = Math.SQRT1_2;

export class MiniGolf extends Schiene {
  constructor(o){
    super(o, INFO); this.R = 14; this._lok = {}; this._welt();
    this._hoch = e=>{ if(e.type==='pointerup' && e.pointerType!=='touch') return; for(const p of this.players||[]) if(p.m.human===0 && this._lok[p.i]?.maus) this._abschlag(p); };
    this._tasteHoch = e=>{ for(const p of this.players||[]) if(p.m.human!=null && this.tasteVon(p,e.code)===0) this._abschlag(p); }; this._zeig = e=>{ if(e.pointerType==='touch') this._f = { x:e.clientX/innerWidth*2-1, y:1-e.clientY/innerHeight*2 }; };
  }
  start(o){ super.start(o); addEventListener('mouseup',this._hoch); addEventListener('pointerup',this._hoch); addEventListener('keyup',this._tasteHoch); addEventListener('pointermove',this._zeig); addEventListener('pointerdown',this._zeig); }
  stop(){ removeEventListener('mouseup',this._hoch); removeEventListener('pointerup',this._hoch); removeEventListener('keyup',this._tasteHoch); removeEventListener('pointermove',this._zeig); removeEventListener('pointerdown',this._zeig); super.stop(); }
  mitte(){ return { x:0, y:0, z:0, r:12 }; }
  _welt(){
    weltBau(this, { welt:'orbit', farben:['#5cffd2','#ff5fd0','#ffd23f'], nebel:'#1a1450', dichte:0.0016, himmel:{ oben:'#070524', mitte:'#2a1a78', glut:'#ff5fb8', unten:'#120a3c', sterne:1.4, wolken:'#7a5aff', glutH:6 }, licht:{ oben:'#eef0ff', unten:'#6a4ad8', hemi:1.35, sonne:'#fff0ff', stark:2.3, bereich:18, von:[-10,24,8], gegen1:'#ff6ad0', gegen2:'#5cffe0' } });
    this.ebene = new THREE.Mesh(new THREE.PlaneGeometry(400,400).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ visible:false })); this.world.add(this.ebene);
    // Fahne, Windmühlen, Zielpunkte
    this.fahne = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.045,3.2,12).translate(0,1.6,0),stoff('#ffffff')), fg = new THREE.PlaneGeometry(1.25,0.75,14,4).translate(0.63,0,0); this.tuch = new THREE.Mesh(fg,new THREE.MeshStandardMaterial({ color:'#ff4a6a', emissive:'#ff2a4a', emissiveIntensity:0.35, side:THREE.DoubleSide, roughness:0.6 })); this.tuch.position.set(0.02,2.75,0); this.tb = fg.attributes.position.array.slice(); this.fahne.add(st,this.tuch,new THREE.Mesh(new THREE.SphereGeometry(0.09,14,10).translate(0,3.24,0),neon('#ffd23f',2))); this.buehne.add(this.fahne);
    this.punkte = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13,10,8),new THREE.MeshBasicMaterial({ toneMapped:false }),34); this.punkte.frustumCulled = false; this.punkte.renderOrder = 4; this.buehne.add(this.punkte);
    const tx = document.createElement('canvas'); tx.width = 128; tx.height = 64; const c = tx.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0,0,128,64); c.fillStyle = 'rgba(30,30,60,.35)'; c.fillRect(0,28,128,8); c.fillStyle = 'rgba(30,30,60,.16)'; for(let y=5;y<64;y+=9) for(let x=(y%2)*5;x<128;x+=11){ c.beginPath(); c.arc(x,y,2.2,0,TAU); c.fill(); } this.bt = new THREE.CanvasTexture(tx); this.bt.colorSpace = THREE.SRGBColorSpace;
  }
  statistik(){ return { schlaege:0, asse:0, wasser:0, kick:0, bande:0 }; }
  auszeichnungen(){ return [ { title:'Hole-in-one', stat:'asse', min:1, text:v=>v>1 ? `${v}× mit einem Schlag drin` : 'mit einem Schlag drin' }, { title:'Billardspieler', stat:'kick', min:2, text:v=>`${v} Bälle weggekickt` }, { title:'Tiefseetaucher', stat:'wasser', min:1, text:v=>`${v}× im Wasser` }, { title:'Bandenkönig', stat:'bande', min:12, text:v=>`${v}× an die Bande` } ]; }

  // ----- Bahn -----
  _c(i, k){ return k<0 || k>=this.nz || i<0 || i>=NX ? ' ' : this.map[k][i] || ' '; }
  _x(i){ return (i-(NX-1)/2)*C; } _z(k){ return (k-(this.nz-1)/2)*C; }
  _ort(x, z){ return this._c(Math.round(x/C+(NX-1)/2),Math.round(z/C+(this.nz-1)/2)); }
  aufbau(n){
    if(this.runde===1) this.folge = [Math.floor(rnd(0,2))*2,...mische([1,3,4,5])]; this.map = BAHN[this.folge[(this.runde-1)%5]]; this.nz = this.map.length; this.ziel = null; this.pilze = []; this.muehlen = []; this.fertig = 0; this.rest = ZEIT; this.map.forEach((r,k)=>[...r].forEach((c,i)=>{ const x = this._x(i), z = this._z(k); if(c==='H') this.loch = { x, z }; if(c==='T') this.tee = { x, z }; if(c==='o') this.pilze.push({ x, z, t:0 }); if(c==='M') this.muehlen.push({ x, z, w:rnd(0,3) }); }));
    // Weglänge jeder Zelle zum Loch (für die Bots und die Reihenfolge am Ende)
    const D = this.weg = this.map.map(()=>Array(NX).fill(1e3)), q = []; this.map.forEach((r,k)=>[...r].forEach((c,i)=>{ if(c==='H'){ D[k][i] = 0; q.push([i,k]); } })); while(q.length){ const [i,k] = q.shift(); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const c = this._c(i+a,k+b); if(' #ow'.includes(c) || D[k+b][i+a]<=D[k][i]+1) continue; D[k+b][i+a] = D[k][i]+1; q.push([i+a,k+b]); } }
    this._bauBahn();
  }
  _bauBahn(){
    this.bahn?.traverse(o=>o.geometry?.dispose()); this.bahn?.removeFromParent(); const S = new Sammler(), g = this.bahn = new THREE.Group(), fest = c=>c!==' ', wasser = [];
    this.map.forEach((r,k)=>[...r].forEach((c,i)=>{
      if(c===' ') return; const x = this._x(i), z = this._z(k), hell = (i+k)%2;
      if(c==='w'){ S.kiste(x,-0.75,z,C,0.3,C,'#0e4a8a',0.01); wasser.push([x,z]); } else S.kiste(x,-0.5,z,C,0.5,C,c==='s' ? (hell ? '#d8c2ff' : '#cbb2fa') : hell ? '#3a34b4' : '#2d2896',0.004);
      S.kiste(x,-1.5,z,C,0.98,C,'#1a1450',0.004); if(c==='s') for(let q=0;q<5;q++) S.geo(new THREE.TorusGeometry(0.2+q*0.17,0.018,5,26,Math.PI*0.8).rotateX(-Math.PI/2),'#a98ae8',mat4(x-0.1,0.002,z+0.3,0,0.4,0));
      if(c==='#') S.kiste(x,0,z,C-0.24,0.85,C-0.24,'#6a3ae8',0.16).kiste(x,0.85,z,C-0.6,0.12,C-0.6,'#2a1a78',0.1).neon(x,0.985,z,C-0.95,0.02,C-0.95,'#ff5fd0',1.7).neon(x,0.04,z,C-0.18,0.05,C-0.18,'#ff5fd0',1.7);
      if(SCHUB[c]){ const [a,b] = SCHUB[c], w = Math.atan2(-b,a)-Math.PI/2; const s = new THREE.Shape([[-0.6,-0.2],[0,0.35],[0.6,-0.2],[0.6,-0.5],[0,0.05],[-0.6,-0.5]].map(([u,v])=>new THREE.Vector2(u,v))); for(const o of [-0.42,0.42]) S.glut(new THREE.ShapeGeometry(s).rotateX(-Math.PI/2),'#4fe3ff',mat4(x+a*o,0.012,z+b*o,0,w,0),1.7); }
      const e = ECKE[c]; if(e){ const w = Math.atan2(e[1],e[0]); S.kiste(x,0,z,C*1.42,0.42,0.26,'#e8e6ff',0.08,Math.PI/2-w).neon(x,0.42,z,C*1.3,0.03,0.09,'#5cffd2',2,Math.PI/2-w); const s = new THREE.Shape([[-1,-1],[1,-1],[-1,1]].map(([u,v])=>new THREE.Vector2(u*C/2,v*C/2))); { const q = { 1:0, 2:-Math.PI/2, 3:Math.PI, 4:Math.PI/2 }[c]; S.geo(new THREE.ExtrudeGeometry(s,{ depth:0.7, bevelEnabled:false }).rotateX(Math.PI/2),'#4a2ac0',mat4(x,0.34,z,0,q,0)); S.geo(new THREE.IcosahedronGeometry(0.3,0),'#5cffd2',mat4(x-e[0]*0.52,0.52,z-e[1]*0.52,0.4,q,0.3)); } /* Füllung genau in der Außenecke hinter der schrägen Bande */ }
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) if(!fest(this._c(i+a,k+b))) S.kiste(x+a*(C/2+0.14),-0.6,z+b*(C/2+0.14),a ? 0.28 : C+0.5,1.02,b ? 0.28 : C+0.5,'#e8e6ff',0.07).neon(x+a*(C/2+0.14),0.42,z+b*(C/2+0.14),a ? 0.09 : C,0.03,b ? 0.09 : C,'#5cffd2',2);
    }));
    const T = this.tee, L = this.loch; S.kiste(T.x,-0.02,T.z,C*1.5,0.03,C*0.8,'#ff5fd0',0.01).neon(T.x,0.005,T.z-C*0.42,C*1.4,0.02,0.07,'#ffffff',1.6); S.glut(new THREE.RingGeometry(LOCH,LOCH+0.09,40).rotateX(-Math.PI/2),'#ffffff',mat4(L.x,0.014,L.z),1.6).geo(new THREE.CircleGeometry(LOCH,36).rotateX(-Math.PI/2),'#05070f',mat4(L.x,0.012,L.z)); S.glut(new THREE.RingGeometry(0.95,1.02,48).rotateX(-Math.PI/2),'#ffd23f',mat4(L.x,0.01,L.z),1.2);
    for(const p of this.pilze) S.rohr(p.x,0,p.z,0.72,0.16,'#ffffff',0.66,30); g.add(S.netz());
    for(const p of this.pilze){ p.o = new THREE.Mesh(new THREE.SphereGeometry(0.74,28,14,0,TAU,0,Math.PI/2).scale(1,0.85,1),new THREE.MeshStandardMaterial({ color:'#ff5a8a', emissive:'#ff2a6a', emissiveIntensity:0.35, roughness:0.25 })); p.o.position.set(p.x,0.2,p.z); p.o.castShadow = true; const r = new THREE.Mesh(new THREE.TorusGeometry(0.72,0.07,8,40).rotateX(Math.PI/2),neon('#ffd23f',2)); r.position.y = 0.02; p.o.add(r); g.add(p.o); }
    for(const m of this.muehlen){ const o = new THREE.Group(), s = new Sammler(); s.rohr(0,0,0,0.42,0.9,'#ffffff',0.34,24).rohr(0,0.9,0,0.4,0.22,'#ff7a9a',0.1,24); for(let i=0;i<4;i++){ const a = i*Math.PI/2; s.kiste(Math.cos(a)*1.0,0.08,Math.sin(a)*1.0,1.5,0.5,0.16,i%2 ? '#ffd23f' : '#4fb0ff',0.05,-a); } o.add(s.netz()); o.position.set(m.x,0,m.z); m.o = o; g.add(o); }
    if(wasser.length){ const m = this.wm ||= new THREE.ShaderMaterial({ transparent:true, uniforms:{ t:{ value:0 } }, vertexShader:'varying vec2 p; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); p=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader:'varying vec2 p; uniform float t; void main(){ float a=sin(p.x*3.+t*1.4+sin(p.y*2.3+t)*1.2)*sin(p.y*3.4-t*1.1+sin(p.x*1.9-t)*1.3); vec3 f=mix(vec3(.05,.42,.85),vec3(.25,.80,1.),.5+.5*a)+vec3(.9)*smoothstep(.82,1.,a); gl_FragColor=vec4(f,.9); }' }), w = new THREE.InstancedMesh(new THREE.PlaneGeometry(C,C).rotateX(-Math.PI/2),m,wasser.length), M = new THREE.Matrix4(); wasser.forEach(([x,z],i)=>w.setMatrixAt(i,M.makeTranslation(x,-0.2,z))); w.frustumCulled = false; g.add(w); }
    // Raumstation darunter: Scheibe mit Leuchtringen und Wabenfeldern, außen kleine Planeten und Leuchtpilze
    const E = new Sammler(); E.rohr(0,-2.7,0,13,1.2,'#2a2280',13.4,48).rohr(0,-4.2,0,9,1.5,'#1c1660',12.6,48).rohr(0,-7.4,0,3.4,3.2,'#2a2280',8,32).glut(new THREE.TorusGeometry(13.35,0.13,8,110).rotateX(Math.PI/2),'#ff5fd0',mat4(0,-1.6,0),2.2).glut(new THREE.TorusGeometry(9.2,0.12,8,90).rotateX(Math.PI/2),'#5cffd2',mat4(0,-4.25,0),2.2).glut(new THREE.SphereGeometry(2.6,24,14).scale(1,0.55,1),'#8a6aff',mat4(0,-7.7,0),1.5);
    for(let q=-7;q<=7;q++) for(let r=-7;r<=7;r++){ const x = q*1.95+(r&1)*0.97, z = r*1.7; if(hyp(x,z)>12.2 || Math.abs(x)<NX+0.2 && Math.abs(z)<this.nz+0.2 && this._ort(x,z)!==' ') continue; E.geo(new THREE.CylinderGeometry(0.98,0.98,0.07,6),(q*3+r*5)%4 ? '#352c9c' : '#4436b8',mat4(x,-1.47,z)); if((q*7+r*3)%11===0) E.glut(new THREE.RingGeometry(0.62,0.74,6).rotateX(-Math.PI/2),(q+r)%2 ? '#5cffd2' : '#ff5fd0',mat4(x,-1.42,z),1.5); }
    const FP = ['#ff8a5c','#5cc8ff','#ffd23f','#ff5fa8','#8dff8a','#b47aff']; for(let i=0;i<14;i++){ const a = i/14*TAU+0.2, r = 11.5+(i%2)*0.5, x = Math.cos(a)*r, z = Math.sin(a)*r; let frei = true; for(const [u,v] of [[0,0],[1.4,0],[-1.4,0],[0,1.4],[0,-1.4]]) if(this._ort(x+u,z+v)!==' ') frei = false; if(!frei) continue; const f = FP[i%6]; if(i%3){ E.rohr(x,-1.5,z,0.12,1.1+(i%4)*0.25,'#e8e6ff',0.09,10).geo(new THREE.SphereGeometry(0.72,22,16),f,mat4(x,0.3+(i%4)*0.25,z)); if(i%2) E.geo(new THREE.TorusGeometry(1.05,0.075,6,44).scale(1,1,0.4),'#fff0c8',mat4(x,0.3+(i%4)*0.25,z,1.2,0.3,0)); } else { E.rohr(x,-1.5,z,0.26,1.2,'#f2ecff',0.18,14).geo(new THREE.SphereGeometry(0.85,24,12,0,TAU,0,Math.PI/2).scale(1,0.75,1),f,mat4(x,-0.4,z)).glut(new THREE.TorusGeometry(0.82,0.06,6,36).rotateX(Math.PI/2),'#ffffff',mat4(x,-0.38,z),1.8); } }
    g.add(E.netz()); this.world.add(g);
    this.fahne.position.set(this.loch.x,0,this.loch.z);
  }

  // ----- Bälle -----
  platz(i, n){ return { x:this.tee.x+(i-(n-1)/2)*0.5, z:this.tee.z, y:0, face:Math.PI }; }
  bereitgestellt(){
    this.rb?.traverse(o=>{ o.geometry?.dispose(); }); this.rb?.removeFromParent(); this.rb = new THREE.Group(); this.buehne.add(this.rb); const n = this.players.length;
    this.players.forEach((p,i)=>{
      const x = this.tee.x+(i-(n-1)/2)*Math.min(0.55,(C*1.9)/n), b = p.b = { x, z:this.tee.z, vx:0, vz:0, ax:x, az:this.tee.z, roll:0, lx:x, lz:this.tee.z, naß:0 }; Object.assign(p,{ schlag:0, drin:0, zeit:0, fx:x, fz:this.tee.z+HINTER, hx:x, hz:this.tee.z+HINTER, huepf:1, sw:Math.PI, holt:0, kiT:rnd(1.8,3.8) }); this._lok[p.i] = { w:Math.PI, k:0, t:0 }; this.stand(p,0);
      b.o = new THREE.Mesh(new THREE.SphereGeometry(BR,22,16),new THREE.MeshStandardMaterial({ map:this.bt, color:new THREE.Color(p.m.color).lerp(new THREE.Color('#fff'),0.25), roughness:0.3, emissive:p.m.color, emissiveIntensity:0.28 })); b.o.castShadow = true; b.r = new THREE.Mesh(new THREE.RingGeometry(0.34,0.42,36).rotateX(-Math.PI/2),neon(p.m.color,1.8,{ transparent:true, opacity:0.95, depthWrite:false })); b.o.position.set(x,BR,b.z); this.rb.add(b.o,b.r);
      const s = p.club = new THREE.Group(), stiel = new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.03,1.05,8).translate(0,-0.5,0),stoff('#e8ecff',{ metalness:0.8, roughness:0.2 })), kopf = new THREE.Mesh(klotz(0.34,0.13,0.15,0.04,0.02).translate(0.1,-1.08,0),stoff(p.m.color,{ metalness:0.4, roughness:0.3 })); s.add(stiel,kopf); this.rb.add(s);
    });
  }
  /** Ein Rechenschritt eines Balls. Gibt true zurück, wenn er im Loch liegt. sim = nur Vorschau, ohne Klang und Windmühle */
  _roll(b, h, sim, p){
    const c = this._ort(b.x,b.z), v = hyp(b.vx,b.vz); if(v>0){ const br = (c==='s' ? 13 : 2.1)+v*(c==='s' ? 1.5 : 0.42), n = Math.max(0,v-br*h)/v; b.vx *= n; b.vz *= n; } const s = SCHUB[c]; if(s && v>0.05){ b.vx += s[0]*26*h; b.vz += s[1]*26*h; }
    const lx = this.loch.x-b.x, lz = this.loch.z-b.z, l = hyp(lx,lz); if(l<LOCH*1.75 && v<7){ b.vx += lx/(l||1)*9*h; b.vz += lz/(l||1)*9*h; } if(l<LOCH && v<9.5 || l<LOCH*0.45 && v<13) return true;
    b.x += b.vx*h; b.z += b.vz*h; let t = 0; const i0 = Math.round(b.x/C+(NX-1)/2), k0 = Math.round(b.z/C+(this.nz-1)/2);
    for(let k=k0-1;k<=k0+1;k++) for(let i=i0-1;i<=i0+1;i++){ const d = this._c(i,k); if(d!==' ' && d!=='#') continue; const m = d==='#' ? 0.88 : 1, X = this._x(i), Z = this._z(k), qx = klemm(b.x,X-m,X+m), qz = klemm(b.z,Z-m,Z+m); let nx = b.x-qx, nz = b.z-qz, a = hyp(nx,nz); if(a>=BR) continue; if(a<1e-5){ nx = b.x-X; nz = b.z-Z; if(Math.abs(nx)>Math.abs(nz)){ nz = 0; nx = Math.sign(nx)||1; } else { nx = 0; nz = Math.sign(nz)||1; } b.x = nx ? X+nx*(m+BR) : b.x; b.z = nz ? Z+nz*(m+BR) : b.z; a = 1; } else { nx /= a; nz /= a; b.x = qx+nx*BR; b.z = qz+nz*BR; } t = Math.max(t,this._prall(b,nx,nz,0.76)); }
    const e = ECKE[this._c(i0,k0)]; if(e){ const nx = e[0]*W2, nz = e[1]*W2, d = (b.x-this._x(i0))*nx+(b.z-this._z(k0))*nz-0.13; if(d<BR){ b.x += nx*(BR-d); b.z += nz*(BR-d); t = Math.max(t,this._prall(b,nx,nz,0.86)); } }
    for(const q of this.pilze){ const nx = b.x-q.x, nz = b.z-q.z, a = hyp(nx,nz); if(a<0.74+BR && a>1e-4){ b.x = q.x+nx/a*(0.74+BR); b.z = q.z+nz/a*(0.74+BR); const n = this._prall(b,nx/a,nz/a,1); if(n>0.3){ const z = Math.max(3.2,n*0.25); b.vx += nx/a*z; b.vz += nz/a*z; if(!sim){ q.t = 0.3; this.klang.boing(); this.effekt.funken({ x:b.x, y:0.4, z:b.z },['#ffd23f','#ff7ab0'],8,{ v:4, hoch:3 }); } } } }
    if(!sim) for(const q of this.muehlen){ const dx = b.x-q.x, dz = b.z-q.z, r = hyp(dx,dz); if(r>1.95) continue; if(r<0.42+BR && r>1e-4){ b.x = q.x+dx/r*(0.42+BR); b.z = q.z+dz/r*(0.42+BR); this._prall(b,dx/r,dz/r,0.8); } for(let i=0;i<4;i++){ const a = q.w+i*Math.PI/2, ax = Math.cos(a), az = Math.sin(a), u = dx*ax+dz*az, s = dx*-az+dz*ax; if(u<0.2 || u>1.76+BR*0.5 || Math.abs(s)>0.08+BR) continue; const g = s>=0 ? 1 : -1, nx = -az*g, nz = ax*g, wv = 1.35*u*g; b.x += nx*(0.08+BR-Math.abs(s)); b.z += nz*(0.08+BR-Math.abs(s)); const vn = b.vx*nx+b.vz*nz-Math.max(0,wv); if(vn<0){ b.vx -= nx*vn*1.7; b.vz -= nz*vn*1.7; if(vn<-1) this.klang.ton(260,0.07,{ vol:0.1 }); } } }
    if(t>0.8 && !sim){ if(p) p.stats.bande++; if(this.klang.oft('bande',50)) this.klang.ton(420+t*22,0.05,{ vol:Math.min(0.14,0.03+t*0.012) }); } return false;
  }
  _prall(b, nx, nz, e){ const v = b.vx*nx+b.vz*nz; if(v>=0) return 0; b.vx -= nx*v*(1+e); b.vz -= nz*v*(1+e); return -v; }
  _ruhig(p){ return !p.drin && hyp(p.b.vx,p.b.vz)<1e-6 && p.holt<=0; }

  // ----- Eingabe -----
  _zielW(p){ const l = this._lok[p.i]; if(!this.zweiMenschen() && p.m.human===0 && this._cam){ const m = this._f || this.mouse, t = this.strahl(m.x,m.y,[this.ebene]); if(t && hyp(t.point.x-p.b.x,t.point.z-p.b.z)>0.12) l.w = Math.atan2(t.point.x-p.b.x,t.point.z-p.b.z); } return l.w; }
  _lade(p, maus){ const l = this._lok[p.i]; if(!this._ruhig(p) || l.an || this.phase!=='play') return; l.an = true; l.t = 0; l.k = 0; l.maus = maus; }
  _abschlag(p){ const l = this._lok[p.i]; if(!l?.an) return; l.an = false; if(!this._ruhig(p) || this.phase!=='play') return; if(l.k<0.03){ l.k = 0; return; } this.will(p,`s${Math.round((this._zielW(p)+10)*1000)},${Math.round(l.k*1000)}`); }
  klick(){ const p = this._me(); if(p) this._lade(p,true); }
  druck(p, a, e){ if(a===0 && !e?.repeat) this._lade(p,false); }
  tat(p, w){ if(w[0]!=='s') return; const [a,k] = w.slice(1).split(',').map(Number); if(Number.isFinite(a) && Number.isFinite(k)) this._schlag(p,a/1000-10,klemm(k/1000,0.02,1)); }
  _schlag(p, w, k){ if(!this._ruhig(p) || this.phase!=='play') return; const b = p.b, v = 1.6+k*(VMAX-1.6); b.lx = b.x; b.lz = b.z; b.vx = Math.sin(w)*v; b.vz = Math.cos(w)*v; p.schlag++; p.stats.schlaege++; p.armT = 0.3; p.schwung = 0.35; p.face = p.sw = w; p.fx = b.x-Math.sin(w)*HINTER; p.fz = b.z-Math.cos(w)*HINTER; p.huepf = 1; this.stand(p,p.schlag); this.klang.ton(520+k*200,0.06,{ vol:0.16, art:'triangle' }); if(k>0.7) this.klang.wusch(); this.effekt.funken({ x:b.x, y:0.15, z:b.z },['#ffffff',p.m.color],6+k*12,{ v:2+k*3, hoch:2 }); }

  // ----- Ablauf -----
  /** Nach dem Ausrollen: genau hinter den Ball, Blick zum Loch. Beim Zielen wandert die eigene Figur um den Ball herum (figur) */
  _naechsterPlatz(p){ const b = p.b, l = this.loch, w = p.sw = Math.atan2(l.x-b.x,l.z-b.z); p.hx = p.pos.x; p.hz = p.pos.z; p.fx = b.x-Math.sin(w)*HINTER; p.fz = b.z-Math.cos(w)*HINTER; p.huepf = 0; }
  /** Worauf man an dieser Stelle steht: Bahn, Bande oder Klotz */
  _stufe(x, z){ const c = this._ort(x,z); return c==='#' ? 0.98 : c===' ' ? 0.44 : c==='w' ? -0.1 : 0; }
  immer(dt){
    if(this.phase!=='play' && this.phase!=='end') return; for(const m of this.muehlen) m.w += 1.35*dt; for(const q of this.pilze) q.t -= dt; const N = 4, h = dt/N;
    for(let s=0;s<N;s++){
      for(const p of this.players){ const b = p.b; if(p.drin || p.holt>0) continue; const v = hyp(b.vx,b.vz); if(v<1e-6 && !(this.muehlen.some(m=>hyp(m.x-b.x,m.z-b.z)<2.1))) continue; if(this._roll(b,h,false,p)){ this._ein(p); continue; }
        const n = hyp(b.vx,b.vz); if(n<0.16 && n>0 && !SCHUB[this._ort(b.x,b.z)] && hyp(b.x-this.loch.x,b.z-this.loch.z)>LOCH*1.75){ b.vx = b.vz = 0; this._naechsterPlatz(p); }
        if(this._ort(b.x,b.z)==='w'){ p.holt = 1.1; b.vx = b.vz = 0; b.naß = 1.1; p.schlag++; p.stats.wasser++; this.stand(p,p.schlag); this.klang.rausch(0.4,{ vol:0.25, f:1600, bis:200 }); this.effekt.funken({ x:b.x, y:0, z:b.z },['#bfeaff','#ffffff'],24,{ v:4, hoch:7 }); this.effekt.welle({ x:b.x, y:-0.15, z:b.z },'#bfeaff',2); if(p.m.human!=null) this.banner('Platsch!','Ein Strafschlag',1000,'#8fd8ff'); } }
      const P = this.players; for(let i=0;i<P.length;i++) for(let j=i+1;j<P.length;j++){ const p = P[i], q = P[j], a = p.b, b = q.b; if(p.drin || q.drin || p.holt>0 || q.holt>0 || !p.schlag || !q.schlag) continue; const dx = b.x-a.x, dz = b.z-a.z, d = hyp(dx,dz); if(d>=BR*2 || d<1e-5) continue; const nx = dx/d, nz = dz/d, e = (BR*2-d)/2; a.x -= nx*e; a.z -= nz*e; b.x += nx*e; b.z += nz*e; const v = (a.vx-b.vx)*nx+(a.vz-b.vz)*nz; if(v<=0) continue; const k = v*0.96; a.vx -= nx*k; a.vz -= nz*k; b.vx += nx*k; b.vz += nz*k; if(v>1.5){ const t = hyp(a.vx,a.vz)>hyp(b.vx,b.vz) ? q : p; t.stats.kick++; this.klang.ton(900,0.05,{ vol:0.14 }); this.effekt.funken({ x:(a.x+b.x)/2, y:0.3, z:(a.z+b.z)/2 },['#ffffff',p.m.color,q.m.color],10,{ v:3, hoch:3 }); } }
    }
    for(const p of this.players) if(p.holt>0){ p.holt -= dt; if(p.holt<=0){ p.b.x = p.b.lx; p.b.z = p.b.lz; this._naechsterPlatz(p); } }
  }
  _ein(p){
    const b = p.b; p.drin = ++this.fertig; p.zeit = this.spiel; b.vx = b.vz = 0; b.x = this.loch.x; b.z = this.loch.z; b.fall = 0; const L = this.loch, P = { x:L.x, y:0.3, z:L.z }, as = p.schlag===1; if(as) p.stats.asse++; this.klang.gut(); this.effekt.konfetti({ x:L.x, y:1, z:L.z },as ? 80 : 30); this.effekt.welle({ x:L.x, y:0.05, z:L.z },p.m.color,3); this.feed(`${p.m.name}: ${as ? 'Hole-in-one!' : `drin mit ${p.schlag} Schlägen`}`,p.m.color); if(p.m.human!=null) this.banner(as ? 'Hole-in-one!' : 'Drin!',as ? '' : `${p.schlag} Schläge`,1400,'#6dff8a'); p.c.cheer(); this.jubel?.(as ? 1.4 : 0.6);
    p.hx = p.pos.x; p.hz = p.pos.z; const a = p.i/this.players.length*TAU+0.4; p.fx = L.x+Math.cos(a)*2.1; p.fz = L.z+Math.sin(a)*2.1; if(' w'.includes(this._ort(p.fx,p.fz))){ p.fx = L.x+Math.cos(a)*1.2; p.fz = L.z+Math.sin(a)*1.2; } p.huepf = 0; const o = this.players.filter(q=>!q.drin).length; if(o && this.fertig>=Math.ceil(this.players.length/2) && this.rest>22){ this.rest = 22; this.banner('Noch 22 Sekunden!','',1100,'#ffd23f'); }
  }
  _note(p){ const i = klemm(Math.round(p.b.x/C+(NX-1)/2),0,NX-1), k = klemm(Math.round(p.b.z/C+(this.nz-1)/2),0,this.nz-1); return p.drin ? p.schlag*1000+p.zeit : 1e6+this.weg[k][i]*10+hyp(p.b.x-this.loch.x,p.b.z-this.loch.z); }
  regie(dt){
    this.rest -= dt; for(const p of this.players) if(p.bot && this._ruhig(p)){ p.kiT -= dt; if(p.kiT<=0){ p.kiT = rnd(1.7,3.2)+this.level.denk; this._kiSchlag(p); } }
    if(this.players.every(p=>p.drin || p.schlag>=MAX && this._ruhig(p)) || this.rest<=0){ const m = Math.min(...this.players.map(p=>this._note(p))); this.rundeVorbei(this.players.filter(p=>this._note(p)===m && p.drin)); }
  }
  rundenPunkte(p){ return p.drin ? this.players.filter(o=>o!==p && this._note(o)>this._note(p)).length+(p.schlag===1 ? 1 : 0) : 0; }
  rundeText(w){ return [w.length ? w[0].m.name : 'Zeit vorbei', w.length ? (w[0].schlag===1 ? 'locht mit einem einzigen Schlag ein!' : `gewinnt mit ${w[0].schlag} Schlägen`) : 'Keiner hat eingelocht']; }
  statusText(me){ return !me ? '' : me.drin ? `Drin mit ${me.schlag} ${me.schlag===1 ? 'Schlag' : 'Schlägen'}` : me.schlag>=MAX ? 'Alle Schläge verbraucht' : `Schlag ${me.schlag+1}`; }
  spannung(){ return klemm(1-this.rest/ZEIT,0,1); }
  /** Bot: probiert Richtungen und Kräfte in Gedanken durch und nimmt die beste, dann mit etwas Wackeln */
  _kiSchlag(p){
    if(p.schlag>=MAX) return; const b = p.b, L = this.level; let best = 1e9, bw = 0, bk = 0.4; const w0 = rnd(0,TAU), lw = Math.atan2(this.loch.x-b.x,this.loch.z-b.z);
    for(let i=0;i<19;i++) for(const k of [0.22,0.42,0.66,0.9]){ const w = i<18 ? w0+i/18*TAU : lw, v = 1.6+k*(VMAX-1.6), s = { x:b.x, z:b.z, vx:Math.sin(w)*v, vz:Math.cos(w)*v }; let n = 0; for(let q=0;q<170;q++){ if(this._roll(s,0.022,true)){ n = -50; break; } if(this._ort(s.x,s.z)==='w'){ n = 400; break; } if(hyp(s.vx,s.vz)<0.16) break; } const X = klemm(Math.round(s.x/C+(NX-1)/2),0,NX-1), Z = klemm(Math.round(s.z/C+(this.nz-1)/2),0,this.nz-1); n += this.weg[Z][X]*2+hyp(s.x-this.loch.x,s.z-this.loch.z)*0.4+(this._ort(s.x,s.z)==='s' ? 1.5 : 0); if(n<best){ best = n; bw = w; bk = k; } }
    const f = 0.025+L.fehler*0.17; this._schlag(p,bw+rnd(-1,1)*f,klemm(bk*(1+rnd(-1,1)*f*1.2),0.05,1));
  }
  zug(p, dt){
    if(p.huepf<1){ p.huepf = Math.min(1,p.huepf+dt/0.55); const k = p.huepf; p.pos.x = p.hx+(p.fx-p.hx)*k; p.pos.z = p.hz+(p.fz-p.hz)*k; p.y = Math.sin(k*Math.PI)*Math.min(2.2,0.5+hyp(p.fx-p.hx,p.fz-p.hz)*0.2); if(k>=1 && p.drin) p.c.cheer(); } else { p.pos.x = p.fx; p.pos.z = p.fz; p.y = this._stufe(p.fx,p.fz); } p.moving = false; p.vel.set(0,0,0); p.schwung = Math.max(0,(p.schwung||0)-dt);
    if(!p.drin && p.huepf>=1){ const w = p.sw, d = Math.atan2(Math.sin(w-p.face),Math.cos(w-p.face)); p.face += d*Math.min(1,dt*9); } else if(p.drin) p.face += Math.atan2(Math.sin(-p.face),Math.cos(-p.face))*Math.min(1,dt*5);
  }

  // ----- Anzeige -----
  hudBau(H){ const d = document.createElement('div'); d.className = 'gk aus'; d.innerHTML = '<i></i><b>Halten und loslassen</b>'; H.extra.append(d); this.gk = d; }
  figur(p, dt){
    const b = p.body; b.scale.multiplyScalar(0.64); const s = p.club; if(!s) return; s.visible = !p.drin && this.phase!=='over' && this.phase!=='end'; const l = this._lok[p.i]; let w = p.face;
    // Eigene Figur beim Zielen: immer hinter dem Ball, Blick in Schlagrichtung
    if(p.m.human!=null && !p.bot && this.phase==='play' && this._ruhig(p) && p.huepf>=1 && p.schlag<MAX){ p.zw = (p.zw??w)+Math.atan2(Math.sin(l.w-(p.zw??w)),Math.cos(l.w-(p.zw??w)))*Math.min(1,dt*16); w = p.zw; const x = p.b.x-Math.sin(w)*HINTER, z = p.b.z-Math.cos(w)*HINTER; b.position.set(x,this._stufe(x,z),z); b.rotation.y = w; p.ring.position.set(x,b.position.y+0.04,z); } else p.zw = null;
    const z = p.schwung>0 ? Math.sin(p.schwung/0.35*Math.PI)*0.95 : l?.an ? -0.15-l.k*1.05 : -0.05+0.04*Math.sin(this.t*3+p.i); s.position.set(b.position.x+Math.sin(w)*0.3,b.position.y+1.12,b.position.z+Math.cos(w)*0.3); s.rotation.set(0,w-Math.PI/2,0); s.rotateZ(z+0.2); if(p.J?.ArmL && !p.drin){ p.J.ArmL.rotation.x = p.J.ArmR.rotation.x = -0.8-z*0.35; }
  }
  optik(dt){
    this.weltTick(dt); const t = this.t; if(this.wm) this.wm.uniforms.t.value = t; for(const m of this.muehlen) if(m.o) m.o.rotation.y = -m.w; for(const q of this.pilze) if(q.o){ const k = Math.max(0,q.t)/0.3; q.o.scale.set(1+k*0.25,1-k*0.25,1+k*0.25); q.o.material.emissiveIntensity = 0.35+k*2; }
    { const P = this.tuch.geometry.attributes.position, B = this.tb; for(let i=0;i<P.count;i++) P.setZ(i,Math.sin(B[i*3]*4-t*6)*0.11*B[i*3]); P.needsUpdate = true; } const nah = this.players.some(p=>!p.drin && p.b && hyp(p.b.x-this.loch.x,p.b.z-this.loch.z)<2.2); this.fahne.position.y = zu(this.fahne.position.y,nah ? 1.5 : 0,5,dt);
    for(const p of this.players){ const b = p.b, o = b?.o; if(!o) continue; if(p.drin){ b.fall += dt; o.position.set(this.loch.x,BR-b.fall*2.2,this.loch.z); o.visible = b.fall<0.4; b.r.visible = false; continue; } if(p.holt>0){ o.position.y -= dt*1.2; b.r.visible = false; continue; } const dx = b.x-o.position.x, dz = b.z-o.position.z, d = hyp(dx,dz); if(d>1e-4 && d<2) o.rotateOnWorldAxis(this._a1 ||= V(),0), o.rotateOnWorldAxis(this._a1.set(dz/d,0,-dx/d),d/BR); o.position.set(b.x,BR,b.z); b.r.visible = true; b.r.position.set(b.x,0.02,b.z); const r = this._ruhig(p); b.r.scale.setScalar(r ? 1+0.12*Math.sin(t*5) : 0.8); if(hyp(b.vx,b.vz)>5 && Math.random()<dt*40) this.effekt.hauch({ x:b.x, y:0.2, z:b.z },p.m.color,1,{ gross:0.35, add:1, leben:0.4 }); }
    // Kraft und Ziellinie am eigenen Gerät
    let n = 0; const M = this._M ||= new THREE.Matrix4(), c = this._c1 ||= new THREE.Color(), an = this.phase==='play'; for(const p of this.players){ if(p.m.human==null || p.bot || !an || !this._ruhig(p) || p.schlag>=MAX) continue; const l = this._lok[p.i]; if(this.zweiMenschen()){ const h = p.m.human===1, k = this.keys; l.w += ((k.has(h ? 'ArrowLeft' : 'KeyA') ? 1 : 0)-(k.has(h ? 'ArrowRight' : 'KeyD') ? 1 : 0))*dt*1.8; } else this._zielW(p); if(l.an){ l.t += dt; const u = l.t/1.05%2; l.k = u<1 ? u : 2-u; }
      const v = 1.6+(l.an ? l.k : 0.5)*(VMAX-1.6), s = { x:p.b.x, z:p.b.z, vx:Math.sin(l.w)*v, vz:Math.cos(l.w)*v }; let weg = 0, stop = false; for(let q=0;q<150 && !stop && n<34 && weg<6.8;q++){ const X = s.x, Z = s.z; stop = this._roll(s,0.012,true) || this._ort(s.x,s.z)==='w' || hyp(s.vx,s.vz)<0.3; const e = hyp(s.x-X,s.z-Z), alt = Math.floor(weg/0.4); weg += e; if(Math.floor(weg/0.4)!==alt && weg>0.4){ const g = 1.15-weg*0.11; this.punkte.setMatrixAt(n,M.makeScale(g,g,g).setPosition(s.x,0.12,s.z)); this.punkte.setColorAt(n++,c.set(l.an ? (l.k>0.8 ? '#ff6a4a' : l.k>0.45 ? '#ffe14a' : '#6dffa0') : '#ffffff').multiplyScalar(1.5)); } } }
    this.punkte.count = n; this.punkte.instanceMatrix.needsUpdate = true; if(this.punkte.instanceColor) this.punkte.instanceColor.needsUpdate = true;
    const me = this._me(), l = me && this._lok[me.i], zeig = an && me && !me.bot && this._ruhig(me) && me.schlag<MAX; if(this.gk){ this.gk.classList.toggle('aus',!zeig); this.gk.style.setProperty('--k',(l?.an ? l.k*100 : 0).toFixed(1)+'%'); this.gk.classList.toggle('laedt',!!l?.an); const tx = l?.an ? 'Loslassen!' : 'Halten und loslassen'; if(this._gt!==tx){ this._gt = tx; this.gk.lastChild.textContent = tx; } } this.uhr(an ? this.rest : null,ZEIT);
  }
  kamera(dt, cam){
    const me = this._me(), hoch = Math.max(1,1.15/cam.aspect), ganz = !me || me.drin || this.phase==='intro' || this.phase==='bereit' || this.zweiMenschen(), L = this.loch; this._fov(cam,46); const q = this._kz ||= { x:0, z:4, h:22, n:0 }; let x = 0, z = 0, h = this.nz*1.72; if(this.phase==='end'){ x = L.x; z = L.z+0.5; h = 8.5; } else if(!ganz){ const b = me.b; x = b.x*0.62+L.x*0.16; z = b.z*0.8+L.z*0.2; h = 15.5; } if(this.phase==='bereit' && this._kn!==this.runde){ this._kn = this.runde; Object.assign(q,{ x:L.x, z:L.z, h:9 }); }
    q.x = zu(q.x,x,2.6,dt); q.z = zu(q.z,z,2.6,dt); q.h = zu(q.h,h,2.2,dt); cam.position.set(q.x,q.h*hoch*0.9,q.z+q.h*hoch*0.62); cam.lookAt(q.x,0,q.z-0.6); return true;
  }
}
