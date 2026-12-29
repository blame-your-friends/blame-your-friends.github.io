// Tabs der Minispielauswahl (Jan, 29.12.2026: nicht mehr ewig scrollen). „Alle gegen alle“ ist nach Themen aufgeteilt, höchstens
// zwölf Spiele je Tab, dann passt alles ohne Scrollen auf den Bildschirm. Ein neues Spiel für alle gegen alle hier eintragen,
// sonst landet es bei „Geschick“. Teamspiele kommen von selbst aus TEAMGROESSE (js/minigames/index.js). Nur Anzeige, kein Spielstand nötig.
import { MINISPIELE, GRUPPEN, gruppeVon } from './minigames/index.js';

const THEMEN = [
  { id:'rennen', bild:'🏁', name:'Rennen', spiele:['abfahrt','lianen','parcours','parkour','tueren','draht','glasbruecke','rotlicht','sniperrun'] },
  { id:'schubsen', bild:'🥊', name:'Kloppen', spiele:['schneeball','kartoffel','jerusalem','bikeline','eisscholle','boxen','autochaos','krone'] },
  { id:'ueberleben', bild:'🔥', name:'Überleben', spiele:['klotzregen','wirbel','jetpack','lavarun','treppenlauf','raketen','farben','wand'] },
  { id:'sammeln', bild:'⭐', name:'Sammeln', spiele:['kueken','tauchen','angeln','trampolin','schatz','gier','greifer','schafe','sparkregen','geister'] },
  { id:'geschick', bild:'🎯', name:'Geschick', spiele:['minigolf','korb','eisstock','fallschirm','schiessbude','maler','maulwurf','pakete','buzzershot','strecke','hantel','rundlauf'] },
  { id:'kopf', bild:'🧠', name:'Köpfchen', spiele:['kabel','gebot','huetchen','wasfehlt','nah','memory','schaetzen','verstecken'] },
];
const TEAMBILD = ['','⚔️','🤝','👥'];

/** Alle Tabs mit ihren Spielen: [{ id, bild, name, teil, spiele:[Spiel…] }], jedes Spiel steht in genau einem */
export function auswahlTabs(){
  const frei = MINISPIELE.filter(m=>gruppeVon(m.id)===0), wo = id=>THEMEN.find(t=>t.spiele.includes(id)) || THEMEN[4], platz = (t,m)=>{ const i = t.spiele.indexOf(m.id); return i<0 ? -1 : i; };
  return [
    ...THEMEN.map(t=>({ id:t.id, bild:t.bild, name:t.name, teil:'Alle gegen alle', spiele:frei.filter(m=>wo(m.id)===t).sort((a,b)=>platz(t,a)-platz(t,b)) })),
    ...GRUPPEN.filter(g=>g.id>0).map(g=>({ id:'g'+g.id, bild:TEAMBILD[g.id], name:g.name, teil:'Duelle und Teams', spiele:MINISPIELE.filter(m=>gruppeVon(m.id)===g.id) })),
  ].filter(t=>t.spiele.length);
}
