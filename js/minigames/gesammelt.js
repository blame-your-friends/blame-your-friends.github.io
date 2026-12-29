// Wie knapp war es? (Jan, 29.12.2026) Punkte gibt es weiter nach Platz, aber in JEDEM Spiel steht klein beim Namen, was jeder wirklich
// geschafft hat: gesammelte Sterne, Sekunden bis ins Ziel mit Abstand zum Ersten, Meter bis zum Ziel oder wie lange jemand überlebt hat.
// Nach jeder Runde (tafel.js) und zusammen in der Siegerehrung (common.js). Wer hier nichts einträgt, zeigt am Ende seine Punkte.
//
// Drei Arten von Spielen:
//   gezählt      G(wert, viele, eins, { … }): wert(p, g) liefert die Zahl der Runde, bei Teamspielen die des ganzen Teams
//   Rennen       Z(da): da(p, g) ist wahr, sobald jemand im Ziel ist. Die Zeit merkt sich merkeZeiten() selbst.
//                Hat das Spiel nochText(p), steht das bei allen, die nicht ankamen („noch 34 m“)
//   Überleben    UEBER: p.rausT sagt, wann jemand rausflog
// Zusätze: komma = Stellen nach dem Komma, ende = 'summe' (Vorgabe), 'schnitt' oder false (Siegerehrung zeigt Punkte), text(p, g) = eigener Text der Runde
// Spiele ohne basis.js rufen dieselben Funktionen und geben ihre Art mit: sammle(this, UEBER).
const N = p=>p.n, TP = (p,g)=>g.tp?.[p.team], PKT = (p,g)=>g.pkt?.[p.team], DU = p=>p.q?.s[p.a.seite];
const G = (wert, viele='Punkte', eins=viele==='Punkte' ? 'Punkt' : viele, mehr)=>({ wert, viele, eins, ...mehr });
export const UEBER = { ueber:true, wert:(p,g)=>Number.isFinite(p.rausT) ? p.rausT : g.spiel };
const Z = da=>({ rennen:true, da, wert:(p,g)=>g._zielT?.get(p.m.id) });
const komma = (v, k=2)=>v.toLocaleString('de-DE',{ minimumFractionDigits:k, maximumFractionDigits:k });
/** Sekunden mit Abstand zum Schnellsten: „33,10 s (+0,69)“ */
export const zeitText = (v, beste)=>`${komma(v)} s${v>beste+0.004 ? ` (+${komma(v-beste)})` : ''}`;
/** Längste eigene Reihe bei „Vier gewinnt“ */
const reihe = p=>{ const F = p.q?.F, s = p.a?.seite; let b = 0; if(F) for(let c=0;c<F.length;c++) for(let r=0;r<F[c].length;r++) if(F[c][r]===s) for(const [x,y] of [[1,0],[0,1],[1,1],[1,-1]]){ let n = 1; while(F[c+x*n]?.[r+y*n]===s) n++; b = Math.max(b,n); } return b; };
const SAMMEL = {
  angeln:G(N), eisstock:G(N), fallschirm:G(N), gebot:G(N), greifer:G(N), kabel:G(N), korb:G(N), maler:G(N), maulwurf:G(N), pakete:G(N), schatz:G(N), schiessbude:G(N), tauchen:G(N), trampolin:G(N), voll:G(N),
  gier:G(N,'Münzen','Münze'), kueken:G(N,'Küken'), schafe:G(N,'Tröge','Trog'), geister:G(p=>p.pkt_), krone:G(p=>Math.floor(p.kz)), schaetzen:G(p=>p.sum),
  minigolf:G(p=>p.schlag,'Schläge','Schlag',{ text:p=>p.drin ? `${p.schlag} ${p.schlag===1 ? 'Schlag' : 'Schläge'} · ${komma(p.zeit,1)} s` : 'nicht drin', fehlt:p=>!p.drin && 'nicht drin' }), strecke:G(p=>p.ab,'m daneben','m daneben',{ komma:1 }),
  tuch:G(TP,'gerettet'), volleyball:G(TP), flipper:G(TP,'Kugeln','Kugel'), labyrinth:G(TP,'Bretter','Brett'), fussball:G(TP,'Tore','Tor'), fahne:G(TP,'Fahnen','Fahne'), rohre:G(TP,'Leitungen','Leitung'),
  kanonen:G(PKT), rhythmus:G(PKT), kochen:G((p,g)=>g.k?.[p.team].n,'Gerichte','Gericht'), unterschied:G((p,g)=>g.feh?.filter(f=>f.w[p.team]).length,'gefunden'), erobern:G((p,g)=>g.zahlT[p.team]/g.frei*100,'%','%',{ komma:1, ende:'schnitt' }),
  hockey:G(DU,'Tore','Tor'), elfmeter:G(DU,'Tore','Tor'), duell:G(DU,'Treffer'), panzer:G(DU,'Treffer'), schwerter:G(DU,'Treffer'), sumo:G(DU), seeschlacht:G(DU,'Schiffe versenkt','Schiff versenkt'), viergewinnt:G(reihe,'in einer Reihe','in einer Reihe',{ ende:false }), voelkerball:G((p,g)=>g.team(p.team).filter(o=>!o.draus).length,'noch im Feld','noch im Feld',{ ende:false }),
  verstecken:G((p,g)=>p.sucht ? g.versteckte().filter(o=>o.gef).length : 0,'','',{ ende:false, da:p=>p.gef, start:g=>g.st!=='verstecken', text:(p,g)=>p.sucht ? `${g.versteckte().filter(o=>o.gef).length} von ${g.versteckte().length} gefunden` : p.gef ? `gefunden nach ${komma(g._zielT.get(p.m.id)-(g._zielT.get('start')||0),1)} s` : 'nicht gefunden' }),
  abfahrt:Z(p=>p.ziel_), lianen:Z(p=>p.ziel_), tueren:Z(p=>p.ankunft), parcours:Z(p=>p.ziel), parkour:Z(p=>p.ziel), draht:Z(p=>p.ziel), dreibein:Z((p,g)=>g.g[p.team].ziel), huckepack:Z((p,g)=>g.g[p.team].ziel), pilot:Z((p,g)=>g.g[p.team].ziel), rutsche:Z((p,g)=>g.B[p.team].ziel),
  raketen:UEBER, boxen:UEBER, farben:UEBER, wand:UEBER, autochaos:UEBER, hantel:UEBER, rundlauf:UEBER, klotzregen:UEBER, wirbel:UEBER, schneeball:UEBER, jetpack:UEBER, roulette:UEBER, stapel:G(DU,'Klötze','Klotz'),
};
const zahl = (v, S)=>{ const t = komma(v,S.komma || 0); return `${t} ${t==='1' ? S.eins : S.viele}`; };
const art = spiel=>spiel._knappArt || SAMMEL[spiel.I?.id];

/** In jedem Rechenschritt rufen (basis.js): merkt sich, wann jemand ins Ziel kam */
export function merkeZeiten(spiel){
  const S = art(spiel); if(!S?.da) return; const T = spiel._zielT ||= new Map(); if(S.start && !T.has('start') && S.start(spiel)) T.set('start',spiel.spiel);
  for(const p of spiel.players) if(!T.has(p.m.id) && S.da(p,spiel)) T.set(p.m.id,spiel.spiel);
}
/** Am Rundenende einmal rufen: merkt sich je Person die Zahl der Runde und die Summe. spiel._gesammelt lebt über alle Runden */
export function sammle(spiel, eigen){
  if(eigen) spiel._knappArt = eigen; const S = art(spiel); if(!S) return; merkeZeiten(spiel); if((spiel.runde || 1)===1 || !spiel._gesammelt) spiel._gesammelt = new Map();
  const W = new Map(spiel.players.map(p=>[p,Number(S.wert(p,spiel) ?? NaN)])), da = [...W.values()].filter(Number.isFinite), beste = Math.min(...da);
  for(const p of spiel.players){
    const v = W.get(p), gut = Number.isFinite(v), z = spiel._gesammelt.get(p.m.id) || { summe:0, n:0, fehlt:0 }; if(!gut && !S.rennen) continue;
    const f = S.rennen ? !gut : S.fehlt?.(p); if(gut) z.summe += v; z.n++; if(f) z.fehlt++;
    z.runde = S.rennen ? gut ? zeitText(v,beste) : spiel.nochText?.(p) || 'nicht im Ziel' : S.ueber ? Number.isFinite(p.rausT) ? `raus nach ${komma(v,1)} s` : 'überlebt' : S.text?.(p,spiel) ?? zahl(v,S); spiel._gesammelt.set(p.m.id,z);
  }
}
/** Text für die Tabelle nach der Runde, z. B. „12 Sterne“ */
export const rundeGesammelt = (spiel, id)=>spiel._gesammelt?.get(id)?.runde;
/** Text für die Siegerehrung: alles aus dem ganzen Spiel. punkte: Ersatz für Spiele, bei denen eine Summe nichts sagt */
export function allesGesammelt(spiel, id, punkte){
  const S = art(spiel), z = S && spiel._gesammelt?.get(id), P = punkte==null ? undefined : `${punkte} ${spiel.I?.id==='sparkregen' ? punkte===1 ? 'Spark' : 'Sparks' : punkte===1 ? 'Punkt' : 'Punkte'}`;
  if(!z || S.ende===false) return z && z.n===1 ? z.runde : P;
  if(S.rennen) return z.n===1 ? z.runde : z.fehlt===z.n ? 'nie im Ziel' : z.fehlt ? `${z.n-z.fehlt} von ${z.n}× im Ziel · ${komma(z.summe)} s` : `zusammen ${komma(z.summe)} s`;
  if(S.ueber) return z.n===1 ? z.runde : `${komma(z.summe,1)} s überlebt`;
  return (S.ende==='schnitt' && z.n>1 ? 'im Schnitt '+zahl(z.summe/z.n,S) : zahl(z.summe,S))+(z.fehlt ? ` · ${z.fehlt}× nicht drin` : '');
}
