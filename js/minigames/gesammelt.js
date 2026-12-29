// Was wurde wirklich gesammelt? (Jan, 29.12.2026) Punkte gibt es weiter nach Platz, aber neben dem Namen steht klein, wie viele
// Sterne, Münzen oder Tore jeder hatte. So sieht man, wie knapp es war: nach jeder Runde (tafel.js) und zusammen in der Siegerehrung (common.js).
//
// Neues Spiel, in dem gezählt wird: hier eintragen. wert(p, g) liefert die Zahl der Runde, bei Teamspielen die des ganzen Teams.
//   eins, viele   Wort dahinter, einzeln und mehrfach
//   komma         Stellen nach dem Komma (Vorgabe 0)
//   ende          'summe' (Vorgabe), 'schnitt' oder false (in der Siegerehrung nicht zeigen)
//   text(p)       eigener Text statt Zahl und Wort
// Spiele, deren Tabelle schon genau das Gesammelte zeigt (sparkregen, nah, memory, wasfehlt), brauchen das nicht.
const N = p=>p.n, TP = (p,g)=>g.tp?.[p.team], PKT = (p,g)=>g.pkt?.[p.team], DU = p=>p.q?.s[p.a.seite];
const G = (wert, viele='Punkte', eins=viele==='Punkte' ? 'Punkt' : viele, mehr)=>({ wert, viele, eins, ...mehr });
const SAMMEL = {
  angeln:G(N), eisstock:G(N), fallschirm:G(N), gebot:G(N), greifer:G(N), kabel:G(N), korb:G(N), maler:G(N), maulwurf:G(N), pakete:G(N), schatz:G(N), schiessbude:G(N), tauchen:G(N), trampolin:G(N), voll:G(N),
  gier:G(N,'Münzen','Münze'), kueken:G(N,'Küken'), schafe:G(N,'Tröge','Trog'), geister:G(p=>p.pkt_), krone:G(p=>Math.floor(p.kz)), schaetzen:G(p=>p.sum),
  minigolf:G(p=>p.schlag,'Schläge','Schlag',{ ende:false, text:p=>p.drin ? null : 'nicht drin' }), strecke:G(p=>p.ab,'m daneben','m daneben',{ komma:1 }),
  tuch:G(TP,'gerettet'), volleyball:G(TP), flipper:G(TP,'Kugeln','Kugel'), labyrinth:G(TP,'Bretter','Brett'), fussball:G(TP,'Tore','Tor'), fahne:G(TP,'Fahnen','Fahne'), rohre:G(TP,'Leitungen','Leitung'),
  kanonen:G(PKT), rhythmus:G(PKT), kochen:G((p,g)=>g.k?.[p.team].n,'Gerichte','Gericht'), unterschied:G((p,g)=>g.feh?.filter(f=>f.w[p.team]).length,'gefunden'), erobern:G((p,g)=>g.zahlT[p.team]/g.frei*100,'%','%',{ komma:1, ende:'schnitt' }),
  hockey:G(DU,'Tore','Tor'), elfmeter:G(DU,'Tore','Tor'), duell:G(DU,'Treffer'), panzer:G(DU,'Treffer'), schwerter:G(DU,'Treffer'), sumo:G(DU), stapel:G(DU,'Klötze','Klotz'),
};
const zahl = (v, S)=>{ const k = S.komma || 0, t = v.toLocaleString('de-DE',{ minimumFractionDigits:k, maximumFractionDigits:k }); return `${t} ${t==='1' ? S.eins : S.viele}`; };

/** Am Rundenende einmal rufen: merkt sich je Person die Zahl der Runde und die Summe. spiel._gesammelt lebt über alle Runden */
export function sammle(spiel){
  const S = SAMMEL[spiel.I.id]; if(!S) return; if(spiel.runde===1 || !spiel._gesammelt) spiel._gesammelt = new Map();
  for(const p of spiel.players){ const v = +S.wert(p,spiel); if(!Number.isFinite(v)) continue; const z = spiel._gesammelt.get(p.m.id) || { summe:0, n:0 }; z.summe += v; z.n++; z.runde = S.text?.(p) ?? zahl(v,S); spiel._gesammelt.set(p.m.id,z); }
}
/** Text für die Tabelle nach der Runde, z. B. „12 Sterne“ */
export const rundeGesammelt = (spiel, id)=>SAMMEL[spiel.I.id] ? spiel._gesammelt?.get(id)?.runde : undefined;
/** Text für die Siegerehrung: alles aus dem ganzen Spiel */
export function allesGesammelt(spiel, id){ const S = SAMMEL[spiel.I.id], z = S && spiel._gesammelt?.get(id); if(!z || S.ende===false) return undefined; return S.ende==='schnitt' ? 'im Schnitt '+zahl(z.summe/z.n,S) : zahl(z.summe,S); }
