// Minispiel „Klotzregen“ (alle gegen alle, 2–8 Spieler, Idee von Claude): Riesige Klötze fallen vom Himmel und stapeln sich. Über dem Untersten hängt eine Gewitterwolke,
// alle paar Sekunden schlägt der Blitz ein. Wer platt gedrückt wird, vom Blitz getroffen wird oder in den Schleim neben dem Feld fällt, ist raus. Jede Gruppe zerfällt beim Landen in einzelne Würfel, darum gibt es keine Hohlräume:
// Die Welt ist ein Feld aus N × N Säulen mit einer Höhe (this.h), das hält alles einfach und online überall gleich.
import * as THREE from 'three';
import { Basis, klemm, hyp, winkel } from './basis.js';
import { V, rnd, pick, TAU, neon, stoff, klotz, teil, fuege, mat4 } from './kulisse.js';
import { weltBau, kacheln, Sammler } from './welt.js';

export const INFO = {
  id:'klotzregen', name:'Klotzregen', kategorie:'Alle gegen alle', spieler:[2,8], ort:'Klotzberg im Schleimtank', akzent:'#8dff5a', musik:'klotzregen', karten:['mond','turbo','mini','flummi'],
  regeln:'Klötze fallen vom Himmel und werden zum Berg. Der Blitz trifft den Untersten, also bleib oben!',
  tempo:6.6, sprung:9.2, schwer:23, tod:-1e9, keinFall:true, neigung:0.62, sicht:64, zoom:{ start:10.5, max:26 }, flug:{ r:26, h:15, blick:3 }, staub:'#fff2d8',
  tasten:{ d:'Schubsen', D:'SCHUBS' }, geist:{ text:'Schockkugel', cd:3, kreis:11, weit:15, ebene:0 },
  hilfe:'WASD: Laufen · Leertaste: Springen · Linksklick: Schubsen',
  anleitung:[ { title:'Nach oben', text:'Spring auf die gelandeten Klötze. Eine Stufe schaffst du, zwei nicht.' }, { title:'Rote Schatten', text:'Wo der Boden rot wird, landet gleich ein Klotz. Weg da!' }, { title:'Gewitterwolke', text:'Sie hängt über dem Untersten. Kletter höher als jemand anders, dann zieht sie weiter.' } ],
};
const N = 7, B = 2.3, H = 1.55, HALB = N*B/2, CD = 0.85;
const FORM = [ [[0,0]], [[0,0],[1,0]], [[0,0],[0,1]], [[0,0],[1,0],[0,1]], [[0,0],[1,0],[2,0]], [[0,0],[0,1],[0,2]], [[0,0],[1,0],[0,1],[1,1]], [[1,0],[0,1],[1,1]], [[0,0],[1,0],[1,1],[2,1]], [[0,0],[1,0],[2,0],[1,1]] ];
const FARBE = ['#ff5f7e','#ffb02e','#43d9ff','#a873ff','#57e88a','#ff7ad1','#4f8dff'];
const mx = i=>(i+0.5)*B-HALB;

export class BlockRain extends Basis {
  constructor(o){ super(o, INFO); this.R = HALB; this.I.geist = { ...INFO.geist }; this.h = new Int16Array(N*N); this.fall = []; this.steine = []; this.pegel = -2; this._welt(); }
  mitte(){ return { x:0, y:Math.max(0,this.pegel+1), z:0, r:HALB }; }
  _welt(){
    weltBau(this, { welt:'inseln', farben:['#8dff5a','#ffd23f','#ff7ad1'], nebel:'#6a86e0', dichte:0.0022, himmel:{ oben:'#1c3aa8', mitte:'#5a8af0', glut:'#ffd0a0', unten:'#8ab4ff', sterne:0, wolken:'#ffffff', glutH:5 }, licht:{ oben:'#ffffff', unten:'#7a9a6a', hemi:1.5, sonne:'#fff2dc', stark:2.7, bereich:17, von:[-9,26,11], gegen1:'#ffa8d8', gegen2:'#9affb0' } });
    // Der Tank: Glasring mit Metallreifen, in dem der Schleim steigt
    const S = new Sammler(), RT = 13.6; S.geo(new THREE.CylinderGeometry(RT+0.5,RT-1.5,4,64,1,true),'#4a5ac8',mat4(0,-6,0)).geo(new THREE.CircleGeometry(RT,64).rotateX(-Math.PI/2),'#26306e',mat4(0,-5,0)); for(let i=0;i<8;i++){ const a = i/8*TAU+0.2; S.rohr(Math.cos(a)*(RT+0.35),-5,Math.sin(a)*(RT+0.35),0.32,36,'#e8ecff',0.26,14).glut(new THREE.SphereGeometry(0.5,16,12),i%2 ? '#8dff5a' : '#ffd23f',mat4(Math.cos(a)*(RT+0.35),31.3,Math.sin(a)*(RT+0.35)),1.8); } for(let y=-4;y<34;y+=7) S.geo(new THREE.TorusGeometry(RT+0.3,0.2,8,90).rotateX(Math.PI/2),'#dfe5ff',mat4(0,y,0)).glut(new THREE.TorusGeometry(RT+0.1,0.06,6,90).rotateX(Math.PI/2),'#8dff5a',mat4(0,y+0.3,0),1.8); this.world.add(S.netz());
    const glas = new THREE.Mesh(new THREE.CylinderGeometry(RT+0.2,RT+0.2,38,64,1,true), new THREE.MeshBasicMaterial({ color:'#d8ffe0', transparent:true, opacity:0.07, side:THREE.DoubleSide, depthWrite:false })); glas.position.y = 14; this.world.add(glas);
    // Schleim: Oberfläche und Körper
    const sm = this.sm = new THREE.ShaderMaterial({ transparent:true, uniforms:{ uT:{ value:0 } }, vertexShader:'varying vec2 v; varying float b; uniform float uT; void main(){ v=position.xz; vec3 p=position; b=sin(p.x*.9+uT*1.6)*.5+sin(p.z*1.1-uT*1.3)*.5; p.y+=b*.12; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader:'varying vec2 v; varying float b; uniform float uT; float bl(vec2 p,float s){ vec2 i=floor(p),f=fract(p)-.5; float h=fract(sin(dot(i,vec2(12.9,78.2)))*437.5); float r=fract(uT*(.35+h*.4)+h*7.)*.42; return smoothstep(.05,.0,abs(length(f)-r))*step(.55,h)*(1.-r*2.2); } void main(){ vec2 p=v*.42; float a=sin(p.x*1.3+uT*.8+sin(p.y*1.7-uT*.5)*1.4), c=sin(p.y*1.5-uT*.7+sin(p.x*1.1+uT*.4)*1.6), k=smoothstep(.55,1.,abs(a*c)); vec3 f=mix(vec3(.12,.58,.16),vec3(.40,1.,.26),.5+.5*a*c); f+=vec3(.5,1.,.4)*k*.6; f+=vec3(.8,1.,.6)*(bl(v*.55,1.)+bl(v*.9+4.,1.)); gl_FragColor=vec4(f*1.05,.95); }' });
    this.schleim = new THREE.Group(); const of = new THREE.CircleGeometry(13.7,72,0,TAU); of.rotateX(-Math.PI/2); const fl = new THREE.Mesh(new THREE.PlaneGeometry(27.4,27.4,40,40).rotateX(-Math.PI/2),sm); { const g = fl.geometry, P = g.attributes.position; for(let i=0;i<P.count;i++){ const x = P.getX(i), z = P.getZ(i), r = hyp(x,z), m = Math.max(Math.abs(x),Math.abs(z)); if(r>1e-5) P.setXYZ(i,x*m/r,0,z*m/r); } } of.dispose(); const ko = new THREE.Mesh(new THREE.CylinderGeometry(13.6,13.6,1,64,1,true).translate(0,-0.5,0),new THREE.MeshBasicMaterial({ color:'#3fbf3a', side:THREE.DoubleSide })); this.schleim.add(fl,ko); this.world.add(this.schleim); this.ko = ko;
    // Würfel: abgerundeter Block mit hellem Deckel und Kerbe an jeder Seite
    const g = fuege([ teil(klotz(B-0.05,H-0.02,B-0.05,0.3,0.09,4),'#ffffff'), teil(klotz(B-0.62,0.05,B-0.62,0.26,0.02,4),'#ffffff',mat4(0,H-0.04,0),1.28), ...[0,1,2,3].map(i=>teil(klotz(B-0.9,H-0.62,0.08,0.03,0.02,2),'#ffffff',mat4(Math.sin(i*Math.PI/2)*(B/2-0.03),0.3,Math.cos(i*Math.PI/2)*(B/2-0.03),0,i*Math.PI/2,0),0.82)) ]);
    this.block = kacheln(620,g,new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.32, metalness:0.06, emissive:'#ffffff', emissiveIntensity:0.0 })); this.block.castShadow = this.block.receiveShadow = true; this.buehne.add(this.block);
    // Gewitterwolke und Blitz
    const wo = []; for(const [x,y,z,r] of [[0,0,0,0.62],[0.6,-0.05,0.1,0.46],[-0.6,-0.06,0,0.48],[0.25,0.28,-0.1,0.46],[-0.28,0.22,0.16,0.42],[0.1,-0.06,0.42,0.42]]) wo.push(teil(new THREE.SphereGeometry(r,18,12),'#ffffff',mat4(x,y,z))); this.wolke = new THREE.Group(); this.wm = new THREE.MeshStandardMaterial({ vertexColors:true, color:'#5a5f8c', roughness:0.8, emissive:'#ffe36a', emissiveIntensity:0 }); this.wolke.add(new THREE.Mesh(fuege(wo),this.wm)); const zs = new THREE.Shape([[0,0],[-0.26,-0.44],[-0.04,-0.42],[-0.16,-0.86],[0.26,-0.3],[0.04,-0.32],[0.18,0]].map(([x,y])=>new THREE.Vector2(x,y))); this.zack = new THREE.Mesh(new THREE.ExtrudeGeometry(zs,{ depth:0.1, bevelEnabled:false }).translate(0,-0.35,-0.05),neon('#ffe36a',2.2)); this.wolke.add(this.zack); this.buehne.add(this.wolke);
    this.strahlen = [0,1,2].map(i=>{ const m = new THREE.Mesh(new THREE.BufferGeometry(),neon(i ? '#bfe0ff' : '#fff6c0',3)); m.frustumCulled = false; m.visible = false; this.buehne.add(m); return m; });
    // Warnfelder am Boden
    this.warn = kacheln(80,new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ transparent:true, opacity:0.62, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3 })); this.warn.renderOrder = 2; this.buehne.add(this.warn); this.rahmen = kacheln(80,new THREE.RingGeometry(0.6,0.7071,4,1,Math.PI/4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4 })); this.rahmen.renderOrder = 3; this.buehne.add(this.rahmen);
  }
  // ----- Runde -----
  statistik(){ return { stufen:0, schubs:0, knapp:0, wolke:0 }; }
  auszeichnungen(){ return [ { title:'Bergziege', stat:'stufen', min:6, text:v=>`${v} Stufen geklettert` }, { title:'Haarscharf', stat:'knapp', min:2, text:v=>`${v}× um ein Haar platt` }, { title:'Wolkenschieber', stat:'wolke', min:2, text:v=>`${v}× der Gewitterwolke entkommen` }, { title:'Drängler', stat:'kicks', min:1, text:v=>`${v}× jemanden runtergeschubst` } ]; }
  aufbau(){
    this.h.fill(1); this.fall = []; this.steine = []; for(let i=0;i<N*N;i++){ const x = i%N, z = i/N|0; this.steine.push({ x, z, y:0, f:'#7f8fe6' }); if((x+z)%2) this.steine[i].f = '#6a78d8'; } this.pegel = -1.6; this.naechste = 0.7; this.unten = null; this.blitzT = this.blitzV = 11; this.gewarnt = false; this.nr = 0; this.zuletzt = -1;
    // Ab Runde 2 startet man auf einem Hügel oder in einer Mulde
    if(this.runde>1) for(let i=0;i<N*N;i++){ const x = i%N, z = i/N|0, m = Math.max(Math.abs(x-3),Math.abs(z-3)); if(this.runde%2 ? m===3 : m<=1){ this.h[i] = 2; this.steine.push({ x, z, y:1, f:FARBE[(x*3+z*5+this.runde)%7] }); } }
  }
  platz(i, n){ const a = this.dreh+i/n*TAU, r = B*2; const x = Math.cos(a)*r, z = Math.sin(a)*r; return { x, z, y:this._hoehe(x,z) }; }
  bereitgestellt(){ for(const p of this.players){ p.cd = 0; p.stufe = p.y; p.ziel_ = null; } }
  _zelle(x, z){ const i = Math.floor((x+HALB)/B), k = Math.floor((z+HALB)/B); return i<0 || k<0 || i>=N || k>=N ? -1 : k*N+i; }
  _hoehe(x, z){ const c = this._zelle(klemm(x,-HALB+0.01,HALB-0.01),klemm(z,-HALB+0.01,HALB-0.01)); return this.h[c]*H; }
  boden(x, z, p){
    if(!p) return this._hoehe(x,z); let b = -Infinity; const R = 0.28;     // ein Fuß auf der Kante reicht
    for(const [dx,dz] of [[0,0],[R,0],[-R,0],[0,R],[0,-R]]){ const c = this._zelle(x+dx,z+dz); if(c<0) continue; const h = this.h[c]*H; if(h<=p.y+0.5 && h>b) b = h; } return b;
  }
  waende(p){
    const r = 0.44, c = this._zelle(p.pos.x,p.pos.z); if(c>=0 && this.h[c]*H>p.y+0.5) return this._raus(p,c);
    const i0 = Math.floor((p.pos.x-r+HALB)/B), i1 = Math.floor((p.pos.x+r+HALB)/B), k0 = Math.floor((p.pos.z-r+HALB)/B), k1 = Math.floor((p.pos.z+r+HALB)/B);
    for(let k=k0;k<=k1;k++) for(let i=i0;i<=i1;i++){ if(i<0 || k<0 || i>=N || k>=N || this.h[k*N+i]*H<=p.y+0.5) continue; const dx = p.pos.x-mx(i), dz = p.pos.z-mx(k), ox = B/2+r-Math.abs(dx), oz = B/2+r-Math.abs(dz); if(ox<=0 || oz<=0) continue; if(ox<oz){ p.pos.x += (dx<0 ? -1 : 1)*ox; if(p.vel.x*dx<0) p.vel.x = 0; } else { p.pos.z += (dz<0 ? -1 : 1)*oz; if(p.vel.z*dz<0) p.vel.z = 0; } }
  }
  /** Steckt jemand in einer Säule, dann obenauf setzen (kommt nur bei Gleichzeitigkeit vor) */
  _raus(p, c){ p.y = this.h[c]*H; p.vy = 0; p.am = true; }
  spannung(){ return klemm(this.spiel/55,0,1); }
  statusText(me){ const n = this.lebende().length; if(this.unten && this.phase==='play') return me===this.unten ? [`Blitz in ${Math.ceil(this.blitzT)}: Kletter höher!`,true] : `Blitz in ${Math.ceil(this.blitzT)} · Ganz unten: ${this.unten.m.name}`; return `Noch ${n} auf dem Berg`; }
  rausText(p, g, k){ return [g==='blitz' ? `Der Blitz trifft ${p.m.name}` : g==='platt' ? `${p.m.name} wurde platt gemacht` : k ? `${k.m.name} schubst ${p.m.name} in den Schleim` : `${p.m.name} ist in den Schleim gefallen`, g==='blitz' ? 'Zapp!' : g==='platt' ? 'Platt!' : 'Blubb!']; }
  ausgeschieden(p, g){ const P = { x:p.pos.x, y:g==='platt' ? p.y+0.3 : this.pegel, z:p.pos.z }; if(g==='blitz'){ this.klang.knall(1); this.effekt.funken({ x:P.x, y:p.y+1, z:P.z },['#fff6b0','#8fd0ff','#ffffff'],50,{ v:11, hoch:8 }); this.effekt.welle({ x:P.x, y:p.y+0.1, z:P.z },'#ffe36a',5); this.effekt.blitz({ x:P.x, y:p.y+1, z:P.z },'#ffffff',9); this.ruettel(0.9); } else if(g==='platt'){ this.klang.knall(0.6); this.effekt.funken(P,[p.m.color,'#ffffff'],26,{ v:8, hoch:3 }); } else { this.effekt.funken(P,['#5fe83a','#b8ff7a'],34,{ v:5, hoch:9, gross:0.24 }); this.effekt.welle(P,'#8dff5a',3.2); this.klang.rausch(0.5,{ vol:0.3, f:1400, bis:140 }); } }

  // ----- Klötze -----
  _neu(){
    // Von mehreren zufälligen Stellen die niedrigste nehmen, damit der Turm nicht zu schief wird. Manchmal zielt der Himmel auf einen Spieler
    const F = FORM[this.nr<3 ? pick([1,2,6]) : (Math.random()*FORM.length)|0], lb = this.lebende(), T = Math.max(1.15,2.5-this.nr*0.028); let best = null, bn = 1e9; const auf = Math.random()<0.34 && lb.length ? pick(lb) : null, unter = new Set(this.fall.map(f=>f.c));
    for(let q=0;q<9;q++){ let ox = (Math.random()*N)|0, oz = (Math.random()*N)|0; if(auf && q<4){ ox = klemm(Math.floor((auf.pos.x+HALB)/B)-(q&1),0,N-1); oz = klemm(Math.floor((auf.pos.z+HALB)/B)-(q>>1),0,N-1); } const z = F.map(([a,b])=>[ox+a,oz+b]); if(z.some(([a,b])=>a>=N || b>=N || unter.has(b*N+a))) continue; let s = 0, hi = 0; for(const [a,b] of z){ s += this.h[b*N+a]; hi = Math.max(hi,this.h[b*N+a]); } const note = s/z.length+hi*0.7+(auf && q<4 ? -0.9 : 0)+Math.random()*0.8; if(note<bn){ bn = note; best = z; } }
    if(!best) return; const f = pick(FARBE); this.nr++; const oben = Math.max(...best.map(([a,b])=>this.h[b*N+a]))*H; for(const [x,z] of best) this.fall.push({ x, z, c:z*N+x, f, t:T, T, oben:oben+26, y:oben+26 });
  }
  immer(dt){
    if(this.phase!=='play' && this.phase!=='end') return;
    for(let i=this.fall.length-1;i>=0;i--){
      const f = this.fall[i]; f.t -= dt; const u = Math.max(0,f.t/f.T), hh = this.h[f.c]*H; f.y = hh+(f.oben-hh)*(1-(1-u)*(1-u));     // wird schneller, je näher er kommt
      for(const p of this.players){ if(!p.alive || p.geist || this.phase!=='play') continue; const dx = Math.abs(p.pos.x-mx(f.x)), dz = Math.abs(p.pos.z-mx(f.z)); if(dx<B/2+0.1 && dz<B/2+0.1 && f.y<p.y+1.75*(this.karte?.gross||1) && f.y+H>p.y){
          if(dx<B/2-0.34 && dz<B/2-0.34){ p.y = Math.min(p.y,hh); this.raus(p,'platt'); } else { const s = dx>dz; if(s) p.pos.x += Math.sign(p.pos.x-mx(f.x))*(B/2+0.45-dx); else p.pos.z += Math.sign(p.pos.z-mx(f.z))*(B/2+0.45-dz); if(!(p.knappT>this.t)){ p.stats.knapp++; if(p.m.human!=null) this.banner('Knapp!','',600,'#ffd23f'); } p.knappT = this.t+1; } } }
      if(f.t<=0){ this.fall.splice(i,1); this.steine.push({ x:f.x, z:f.z, y:this.h[f.c], f:f.f, neu:0.22 }); this.h[f.c]++; const P = { x:mx(f.x), y:hh, z:mx(f.z) }; this.effekt.hauch({ x:P.x, y:hh+0.1, z:P.z },'#fff4dc',5,{ gross:1, v:3.4, hoch:0.6, streu:0.9, a:0.5 }); if(this.klang.oft('bums',70)) this.klang.treffer(0.55); this.ruettel(0.42,{ pos:P }); }
    }
    for(let i=this.steine.length-1;i>=0;i--) if((this.steine[i].y+1)*H<this.pegel-1.2) this.steine.splice(i,1);
  }
  regie(dt){
    this.naechste -= dt; if(this.naechste<=0){ this._neu(); if(this.nr>14 && Math.random()<0.5) this._neu(); this.naechste = Math.max(0.34,0.95-this.nr*0.012); }
    // Der Schleim bleibt immer ein gutes Stück unter dem Berg, er ist nur der Abgrund neben dem Feld
    let s = 0; for(const h of this.h) s += h; this.pegel += klemm(s/(N*N)*H-3.6-this.pegel,0,1.2)*dt; this.I.geist.ebene = Math.max(0,this.pegel);
    // Die Wolke hängt immer an genau einem: Sie zieht erst weiter, wenn ein anderer wirklich tiefer steht. Mitten im Sprung zählt der letzte Boden
    const lb = this.lebende(), ho = p=>Math.round((p.am ? p.y : Math.min(p.y,p.boden_??p.y))/H*2)/2; for(const p of lb) if(p.am) p.boden_ = p.y;
    if(lb.length>1 && this.spiel>3){
      if(!this.unten?.alive){ this.unten = lb.reduce((a,b)=>ho(b)<ho(a) ? b : a); this._wolkt(); } else { let t = null, th = ho(this.unten)-0.4, td = 1e9; for(const p of lb){ if(p===this.unten) continue; const h = ho(p), d = hyp(p.pos.x-this.unten.pos.x,p.pos.z-this.unten.pos.z); if(h<th-0.1 || t && Math.abs(h-ho(t))<0.1 && d<td){ t = p; th = h; td = d; } } if(t){ this.unten.stats.wolke++; this.unten = t; this._wolkt(); } }
      this.blitzT -= dt; if(this.blitzT<2.4 && !this.gewarnt){ this.gewarnt = true; this.klang.alarm(); } if(this.blitzT<=0){ const o = this.unten; this.blitzV = this.blitzT = Math.max(5.5,this.blitzV-0.9); this.gewarnt = false; this.schlag = { x:o.pos.x, y:o.y, z:o.pos.z, t:0.45 }; this.raus(o,'blitz'); }
    }
    for(const p of this.lebende()){ p.cd -= dt; if(p.y<this.pegel-0.25) this.raus(p,'schleim'); else if(p.am && p.y>p.stufe+H*0.6){ p.stats.stufen += Math.round((p.y-p.stufe)/H); p.stufe = p.y; } }
  }
  _wolkt(){ const p = this.unten; this.klang.schlecht?.(); if(p.m.human!=null) this.banner('Du bist ganz unten!','Kletter höher als jemand anders',1300,'#ffe36a'); }
  aktion(p){
    if(p.cd>0) return false; p.cd = CD; p.armT = 0.28; const x = Math.sin(p.face), z = Math.cos(p.face); p.vel.x += x*3; p.vel.z += z*3; this.klang.wusch(); this.effekt.hauch({ x:p.pos.x+x, y:p.y+1, z:p.pos.z+z },p.m.color,3,{ gross:0.7, add:0.6, leben:0.25 });
    for(const o of this.players){ if(o===p || !o.alive || Math.abs(o.y-p.y)>1.5) continue; const dx = o.pos.x-p.pos.x, dz = o.pos.z-p.pos.z, d = hyp(dx,dz)||1e-3; if(d>2.1 || (dx*x+dz*z)/d<0.3 && d>0.9) continue; if(this.stoss(o,x*10.5,z*10.5,3.4,0.32)){ o.von = p; o.vonT = 3; p.stats.schubs++; this.klang.treffer(0.5); this.effekt.funken({ x:o.pos.x, y:o.y+1, z:o.pos.z },[p.m.color,'#ffffff'],10); if(o.m.human!=null || p.m.human===0) this.ruettel(0.4); } }
  }

  // ----- Bots -----
  _gefahr(c){ let t = 9; for(const f of this.fall) if(f.c===c && f.t<t) t = f.t; return t; }
  bot(p, dt){
    const A = p.ai, L = this.level; A.t -= dt; const c = this._zelle(p.pos.x,p.pos.z); if(c<0) return { x:-Math.sign(p.pos.x), z:-Math.sign(p.pos.z), sprung:p.am };
    if(A.t<=0 || A.z==null){
      A.t = L.denk*rnd(0.7,1.4); const cx = c%N, cz = c/N|0; let b = -1e9; const jetzt = this._gefahr(c), merkt = jetzt<9 && (A.sieht===c || Math.random()<L.reflex*0.75); A.sieht = merkt ? c : -1;
      for(let k=-1;k<=1;k++) for(let i=-1;i<=1;i++){ const X = cx+i, Z = cz+k; if(X<0 || Z<0 || X>=N || Z>=N) continue; const q = Z*N+X, dh = this.h[q]-this.h[c]; if(dh>1) continue; if(i && k){ const a = this.h[cz*N+X]-this.h[c], d = this.h[Z*N+cx]-this.h[c]; if(a>dh+0 && a>0 || d>dh && d>0) continue; }
        const g = this._gefahr(q), unten = this.h[q]*H-this.pegel; let s = dh*(dh<0 ? 1.6 : p===this.unten ? 2.6 : 1.7)-(X===0 || Z===0 || X===N-1 || Z===N-1 ? 0.7 : 0)+rnd(0,1.2)*L.fehler*3+(q===c ? 0.6 : 0); if(g<2.2 && (merkt || q!==c)) s -= 7; if(unten<1.6) s -= (1.6-unten)*3; for(let e=0;e<4;e++){ const EX = X+[1,-1,0,0][e], EZ = Z+[0,0,1,-1][e]; if(EX>=0 && EZ>=0 && EX<N && EZ<N && this.h[EZ*N+EX]===this.h[q]+1) s += 0.16; } if(s>b){ b = s; A.z = q; } }
      A.ox = rnd(-0.35,0.35); A.oz = rnd(-0.35,0.35);
    }
    const tx = mx(A.z%N)+A.ox, tz = mx(A.z/N|0)+A.oz, dx = tx-p.pos.x, dz = tz-p.pos.z, d = hyp(dx,dz), hoch = this.h[A.z]*H>p.y+0.4; let akt = false, ziel = null;
    if(p.cd<=0 && this.spiel>4 && Math.random()<dt*1.1*L.lust) for(const o of this.lebende()) if(o!==p && Math.abs(o.y-p.y)<1.2){ const ex = o.pos.x-p.pos.x, ez = o.pos.z-p.pos.z, e = hyp(ex,ez); if(e<1.8){ akt = true; ziel = { x:ex/e, z:ez/e }; break; } }
    const v = d<0.15 ? 0 : Math.min(1,d/0.6); return { x:d ? dx/d*v : 0, z:d ? dz/d*v : 0, sprung:hoch && d<B*1.25 && p.am, aktion:akt, ziel };
  }

  // ----- Anzeige -----
  optik(dt){
    this.weltTick(dt); const t = this.t, M = this._M ||= new THREE.Matrix4(), Q = this._Q ||= new THREE.Quaternion(), P = this._P ||= V(), S = this._S ||= V(), c = this._c ||= new THREE.Color(); this.sm.uniforms.uT.value = t; this.schleim.position.y = (this.pegelV = (this.pegelV??this.pegel)+(this.pegel-(this.pegelV??this.pegel))*Math.min(1,dt*6)); this.ko.scale.y = Math.max(0.1,this.pegelV+5);
    let n = 0; for(const s of this.steine){ if(n>=620) break; let k = 1, y = s.y*H; if(s.neu>0){ s.neu -= dt; k = 1-Math.sin(klemm(s.neu/0.22,0,1)*Math.PI)*0.14; } const nah = y+H-this.pegelV<0.7; this.block.setMatrixAt(n,M.compose(P.set(mx(s.x),y,mx(s.z)),Q,S.set(2-k,k,2-k))); c.set(s.f); if(nah) c.lerp(_g,0.25+0.12*Math.sin(t*7)); this.block.setColorAt(n++,c); }
    let w = 0; const kp = this._cam.position; for(const f of this.fall){ if(n<620 && !(hyp(mx(f.x)-kp.x,mx(f.z)-kp.z)<3.4 && f.y<kp.y+3 && f.y>kp.y-4)){ this.block.setMatrixAt(n,M.compose(P.set(mx(f.x),f.y,mx(f.z)),Q,S.setScalar(1))); this.block.setColorAt(n++,c.set(f.f)); } if(w<80){ const u = 1-f.t/f.T, y = this.h[f.c]*H+0.03, puls = 0.75+0.35*Math.sin(t*(8+u*18)); this.warn.setMatrixAt(w,M.compose(P.set(mx(f.x),y,mx(f.z)),Q,S.setScalar((B-0.12)*(0.25+0.75*u)))); this.warn.setColorAt(w,c.set('#ff2a3a').multiplyScalar(puls*(0.7+u))); this.rahmen.setMatrixAt(w,M.compose(P.set(mx(f.x),y+0.01,mx(f.z)),Q,S.setScalar((B-0.1)*1.0))); this.rahmen.setColorAt(w++,c.set('#ff6a4a').multiplyScalar(1.6)); } }
    this.block.count = n; this.warn.count = this.rahmen.count = w; for(const m of [this.block,this.warn,this.rahmen]){ m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    const u = this.unten, wz = this.wolke; wz.visible = !!u?.alive && this.phase==='play'; if(wz.visible){ const z = P.set(u.pos.x,u.y+3.5+Math.sin(t*2)*0.08,u.pos.z); if(this._wn){ wz.position.copy(z); this._wn = false; } else wz.position.lerp(z,Math.min(1,dt*7)); const e = klemm(1-this.blitzT/3,0,1); wz.scale.setScalar(0.9+e*0.35); wz.rotation.y = Math.atan2(this._cam.position.x-wz.position.x,this._cam.position.z-wz.position.z); this.wm.emissiveIntensity = e*(0.35+0.35*Math.sin(t*(14+e*20))); this.zack.scale.setScalar(0.8+0.25*Math.sin(t*(5+e*14))); } else this._wn = true;
    const sl = this.schlag; if(sl && (sl.t-=dt)>0){ if(!(sl.n>t)){ sl.n = t+0.06; for(const [i,m] of this.strahlen.entries()){ const pk = [], hh = 24; for(let q=0;q<=9;q++){ const k = q===0 ? 0 : 1; pk.push(V(sl.x+rnd(-1,1)*k*(q/9*1.6+0.3+i*0.5),sl.y+q/9*hh,sl.z+rnd(-1,1)*k*(q/9*1.6+0.3+i*0.5))); } m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pk,false,'catmullrom',0),18,i ? 0.05 : 0.16,6); m.visible = true; } } } else for(const m of this.strahlen) m.visible = false;
    const l = this.L.sonne, y = Math.max(0,this.pegel); l.position.set(-9,26+y,11); l.target.position.set(0,y,0); if(Math.random()<dt*4){ const a = rnd(0,TAU), r = rnd(2,12.5); this.effekt.hauch({ x:Math.cos(a)*r, y:this.pegelV, z:Math.sin(a)*r },'#a8ff7a',1,{ gross:0.8, hoch:1.4, leben:0.9, a:0.5 }); }
    const me = this._me(), an = me?.alive && this.phase==='play'; this.koennen('d',an ? 'Schubsen' : null,1-Math.max(0,me?.cd||0)/CD,'Linksklick'); const zc = an ? this._zelle(me.pos.x,me.pos.z) : -1, g = zc>=0 && this._gefahr(zc)<2 && me.y<this.h[zc]*H+4; this.rand(g ? 0.75 : an && me===this.unten ? 0.3+0.4*klemm(1-this.blitzT/4,0,1) : 0,g ? '#ff2a3a' : '#ffe36a');
  }
  kameraGrenze(pos, h){
    const d = hyp(pos.x,pos.z); if(d>12.9){ pos.x *= 12.9/d; pos.z *= 12.9/d; } pos.y = Math.max(pos.y,this.pegel+0.8);
    // Kein Klotz zwischen Kamera und Figur: so weit anheben, dass die Sichtlinie über alle Säulen geht
    let hoch = pos.y; for(let k=0.2;k<1.01;k+=0.1){ const c = h ? this._zelle(h.x+(pos.x-h.x)*k,h.z+(pos.z-h.z)*k) : this._zelle(pos.x,pos.z); if(c<0) continue; const o = this.h[c]*H+0.35; if(h ? h.y+(pos.y-h.y)*k<o : pos.y<o) hoch = Math.max(hoch,h ? h.y+(o-h.y)/k : o); } const z = Math.min(hoch,pos.y+7)-pos.y; this._heb = (this._heb||0)+(z-(this._heb||0))*0.12; pos.y += this._heb;
  }
}
const _g = new THREE.Color('#4fe83a');
