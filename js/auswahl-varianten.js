// Nur zum Aussuchen in der Vorschau: drei Fassungen der Minispielauswahl, umschaltbar oben im Fenster (Jan, 29.12.2026, 17:50).
// A = Tabs links (live), B = Themenkarten als Startseite, C = großes Vorschaubild mit kleiner Liste. Dieselben Knöpfe, nur anders angeordnet.
import { auswahlTabs } from './spielauswahl.js';
import { minispiel } from './minigames/index.js';

const $ = id=>document.getElementById(id), neu = (tag, klasse, text)=>{ const e = document.createElement(tag); if(klasse) e.className = klasse; if(text) e.textContent = text; return e; };
const HELD = { rennen:'parkour', schubsen:'autochaos', ueberleben:'lavarun', sammeln:'tauchen', geschick:'korb', kopf:'huetchen', g1:'schwerter', g2:'volleyball', g3:'voelkerball' };

export function auswahlArten({ spielbild, waehle, knopfText, zeigeTab }){
  const karte = document.querySelector('.card.auswahl'), kopf = karte.querySelector('.aus-kopf'), grid = $('minispielGrid'), tabs = $('minispielTabs'), suche = $('minispielSuche');
  let art = 'a', start = true, wahl = null; try{ art = localStorage.getItem('skynest-auswahlart') || 'a'; }catch(e){}
  const wechsel = neu('div','aus-art'); wechsel.setAttribute('role','group'); wechsel.setAttribute('aria-label','Version der Auswahl'); wechsel.append(neu('span','','Version'));
  for(const x of ['a','b','c']){ const k = neu('button','',x.toUpperCase()); k.type = 'button'; k.dataset.art = x; k.addEventListener('click', ()=>{ art = x; try{ localStorage.setItem('skynest-auswahlart', x); }catch(e){} start = true; suche.value = ''; zeigeTab(aktiv()); }); wechsel.append(k); }
  kopf.insertBefore(wechsel, suche);
  // B: Zurück zu den Themen
  const zurueck = neu('button','aus-zurueck'); zurueck.type = 'button'; zurueck.append(neu('span','','←'), 'Alle Themen'); const titel = neu('b','aus-thema');
  const leiste = neu('div','aus-pfad'); leiste.append(zurueck, titel); karte.insertBefore(leiste, tabs);
  zurueck.addEventListener('click', ()=>{ start = true; suche.value = ''; zeigeTab(aktiv()); tabs.querySelector('.an')?.focus(); });
  // C: Bühne mit großem Bild
  const buehne = neu('div','aus-buehne'), bild = neu('img'), name = neu('b'), text = neu('p'), los = neu('button','haupt'); los.type = 'button'; bild.alt = '';
  const unten = neu('div'), worte = neu('div'); worte.append(name, text); unten.append(worte, los); buehne.append(bild, unten); karte.insertBefore(buehne, karte.querySelector('.aus-liste'));
  los.addEventListener('click', ()=>wahl && waehle(wahl));
  const aktiv = ()=>tabs.querySelector('.an')?.dataset.tab || localStorage.getItem('skynest-spieltab') || 'rennen';
  function zeige(id){ wahl = id; const m = minispiel(id); bild.src = spielbild(id); name.textContent = m.name; text.textContent = m.text; los.textContent = knopfText(); for(const b of grid.querySelectorAll('[data-spiel]')) b.classList.toggle('gewaehlt', b.dataset.spiel===id); }
  const vonKnopf = e=>{ const b = e.target.closest?.('[data-spiel]'); if(b && art==='c' && b.dataset.spiel!==wahl) zeige(b.dataset.spiel); };
  grid.addEventListener('pointerover', e=>{ if(e.pointerType==='mouse') vonKnopf(e); });
  grid.addEventListener('focusin', e=>{ if(e.target.matches(':focus-visible')) vonKnopf(e); });
  return {
    /** Nach dem Bauen der Tabs einmal: Bild und Spielnamen für die Themenkarten */
    baue(){ for(const t of auswahlTabs()){ const k = tabs.querySelector(`[data-tab="${t.id}"]`), i = neu('img','held'); i.alt = ''; i.src = spielbild(HELD[t.id] || t.spiele[0].id); k.prepend(i); k.append(neu('small','', t.spiele.map(m=>m.name).join(', '))); } },
    oeffne(){ start = true; },
    /** true = Tippen wählt erst aus (C auf dem Handy), gespielt wird mit dem Knopf oder beim zweiten Tippen */
    nurWaehlen(id){ if(art!=='c' || wahl===id) return false; zeige(id); return true; },
    tab(){ start = false; stand(); },
    stand,
  };
  function stand(){
    const s = suche.value.trim();
    for(const x of ['a','b','c']) karte.classList.toggle('art-'+x, art===x); for(const k of wechsel.querySelectorAll('button')){ k.classList.toggle('an', k.dataset.art===art); k.setAttribute('aria-pressed', String(k.dataset.art===art)); }
    karte.classList.toggle('themen', art==='b' && start && !s);
    const t = auswahlTabs().find(t=>t.id===aktiv()); titel.textContent = s ? 'Suche' : t ? `${t.bild} ${t.name}` : '';
    if(art==='c'){ const da = [...grid.querySelectorAll('[data-spiel]:not(.hidden)')]; buehne.classList.toggle('leer', !da.length); if(da.length) zeige(da.some(b=>b.dataset.spiel===wahl) ? wahl : da[0].dataset.spiel); }
    grid.classList.toggle('mehr', grid.scrollTop + grid.clientHeight < grid.scrollHeight - 8);
  }
}
