// Alle Minispiele an einer Stelle: Liste + Starter fürs Hauptspiel (js/main.js).
//
// Neues Minispiel hinzufügen: Klasse mit start({players,difficulty,onFinish,onAgain,onExit}), update(dt,camera), stop()
// und .scene schreiben und unten in MINISPIELE eintragen. Geladen wird ein Spiel erst, wenn es gestartet wird.
import * as THREE from 'three';
import { getFx, helfer } from './common.js';
import { NetzLauf } from './netz.js';
import { serie } from './serie.js';
import { haengeStechen } from './wuerfeln.js';
import { KURZ } from './kurz.js';
import { istTouch } from './neu.js';

const kulisse = g=>g.arena.world;
// einzeln: Das Spiel hat von sich aus nur eine Partie. Mit runden (Party-Mix) läuft es über serie.js mehrmals.
export const MINISPIELE = [
  { id:'kartoffel', einzeln:true, name:'Hot Potato', min:2, max:8,
    lade:()=>import('./kartoffel.js').then(m=>m.HotPotato) },
  { id:'jerusalem', einzeln:true, name:'Reise nach Jerusalem', min:2, max:8,
    lade:()=>import('./jerusalem.js').then(m=>m.MusicalSeats) },
  { id:'glasbruecke', einzeln:true, name:'Glass Bridge', min:2, max:8,
    lade:()=>import('./glasbruecke.js').then(m=>m.GlassBridge), ausblenden:g=>[g.bridge?.group, kulisse(g)] },
  { id:'rotlicht', einzeln:true, name:'Red Light, Green Light', min:2, max:8,
    lade:()=>import('./rotlicht.js').then(m=>m.RedLightGuard), ausblenden:g=>[g.w?.world] },
  { id:'bikeline', name:'Bike Cut', min:2, max:8,
    lade:()=>import('./bikeline.js').then(m=>m.BikeLine), ausblenden:g=>[kulisse(g)], hoehe:6 },
  { id:'huetchen', name:'Guess the Ball', min:2, max:8,
    lade:()=>import('./huetchen.js').then(m=>m.ShellGame), ausblenden:g=>[kulisse(g)] },
  { id:'buzzershot', name:'Buzzer Shot', min:2, max:8,
    lade:()=>import('./buzzershot.js').then(m=>m.BuzzerShot), ausblenden:g=>[kulisse(g)] },
  { id:'eisscholle', name:'Ice Punch', min:2, max:8,
    lade:()=>import('./eisscholle.js').then(m=>m.IceFloe), ausblenden:g=>[kulisse(g)] },
  { id:'lavarun', name:'Lava Run', min:2, max:8,
    lade:()=>import('./lavarun.js').then(m=>m.LavaRun), ausblenden:g=>[kulisse(g)], hoehe:60 },
  { id:'treppenlauf', name:'Treppenlauf', min:2, max:8,
    lade:()=>import('./treppenlauf.js').then(m=>m.StairRun), ausblenden:g=>[kulisse(g)] },
  { id:'sniperrun', einzeln:true, name:'Sniper Run', min:2, max:8,
    lade:()=>import('./sniperrun.js').then(m=>m.SniperRun), hoehe:6 },
  // ---- seit 24.12.2026, alle auf basis.js und kulisse.js aufgebaut ----
  { id:'sparkregen', name:'Spark-Regen', min:2, max:8,
    lade:()=>import('./sparkregen.js').then(m=>m.SparkRain), ausblenden:g=>[kulisse(g)] },
  { id:'parcours', name:'Hindernislauf', min:2, max:8,
    lade:()=>import('./parcours.js').then(m=>m.Parcours), ausblenden:g=>[kulisse(g)] },
  { id:'raketen', name:'Raketenhagel', min:2, max:8,
    lade:()=>import('./raketen.js').then(m=>m.RocketRain), ausblenden:g=>[kulisse(g)] },
  { id:'boxen', name:'Boxhandschuh', min:2, max:8,
    lade:()=>import('./boxen.js').then(m=>m.BoxingArena), ausblenden:g=>[kulisse(g)] },
  { id:'farben', name:'Farbboden', min:2, max:8,
    lade:()=>import('./farben.js').then(m=>m.ColorFloor), ausblenden:g=>[kulisse(g)] },
  { id:'wasfehlt', name:'Was fehlt?', min:2, max:8,
    lade:()=>import('./wasfehlt.js').then(m=>m.MissingThing), ausblenden:g=>[kulisse(g)] },
  { id:'wand', name:'Hole in the Wall', min:2, max:8,
    lade:()=>import('./wand.js').then(m=>m.HoleWall), ausblenden:g=>[kulisse(g)] },
  { id:'autochaos', name:'Autochaos', min:2, max:8,
    lade:()=>import('./autochaos.js').then(m=>m.CarChaos), ausblenden:g=>[kulisse(g)] },
  { id:'tueren', name:'Türchaos', min:2, max:8,
    lade:()=>import('./tueren.js').then(m=>m.DoorChaos), ausblenden:g=>[kulisse(g)] },
  { id:'nah', name:'Nah dran', min:2, max:8,
    lade:()=>import('./nah.js').then(m=>m.CloseUp), ausblenden:g=>[kulisse(g)] },
  { id:'strecke', name:'Blindlauf', min:2, max:8,
    lade:()=>import('./strecke.js').then(m=>m.BlindRun), ausblenden:g=>[kulisse(g)] },
  { id:'hantel', name:'Muskelprobe', min:2, max:8,
    lade:()=>import('./hantel.js').then(m=>m.DumbbellHold), ausblenden:g=>[kulisse(g)] },
  { id:'rundlauf', name:'Rundlauf', min:2, max:8,
    lade:()=>import('./rundlauf.js').then(m=>m.RoundTheTable), ausblenden:g=>[kulisse(g)] },
  { id:'verstecken', name:'Verstecken', min:2, max:8,
    lade:()=>import('./verstecken.js').then(m=>m.HideAndSeek), ausblenden:g=>[kulisse(g)] },
  { id:'parkour', name:'Parkour', min:2, max:8,
    lade:()=>import('./parkour.js').then(m=>m.Parkour), ausblenden:g=>[kulisse(g)] },
  { id:'memory', name:'Memory', min:2, max:8,
    lade:()=>import('./memory.js').then(m=>m.PatternMemory), ausblenden:g=>[kulisse(g)] },
  { id:'draht', name:'Heißer Draht', min:2, max:8,
    lade:()=>import('./draht.js').then(m=>m.HotWire), ausblenden:g=>[kulisse(g)] },
  { id:'krone', name:'Krone klauen', min:2, max:8,
    lade:()=>import('./krone.js').then(m=>m.CrownGrab), ausblenden:g=>[kulisse(g)] },
  { id:'geister', name:'Geisterjäger', min:2, max:8,
    lade:()=>import('./geister.js').then(m=>m.GhostHunt), ausblenden:g=>[kulisse(g)] },
  { id:'schaetzen', name:'Augenmaß', min:2, max:8,
    lade:()=>import('./schaetzen.js').then(m=>m.TruthKing), ausblenden:g=>[kulisse(g)] },
  { id:'erobern', name:'Farbe erobern', min:2, max:8,
    lade:()=>import('./erobern.js').then(m=>m.PaintWar), ausblenden:g=>[kulisse(g)] },
  { id:'fussball', name:'Fußball', min:2, max:8,
    lade:()=>import('./fussball.js').then(m=>m.NeonSoccer), ausblenden:g=>[kulisse(g)] },
  { id:'kanonen', name:'Kanonen-Festung', min:2, max:8,
    lade:()=>import('./kanonen.js').then(m=>m.CannonFort), ausblenden:g=>[kulisse(g)] },
  { id:'dreibein', name:'Dreibein-Lauf', min:2, max:8,
    lade:()=>import('./dreibein.js').then(m=>m.ThreeLegged), ausblenden:g=>[kulisse(g)] },
  { id:'huckepack', name:'Huckepack-Rennen', min:2, max:8,
    lade:()=>import('./huckepack.js').then(m=>m.PiggyBack), ausblenden:g=>[kulisse(g)] },
  { id:'rhythmus', name:'Rhythmus', min:2, max:8,
    lade:()=>import('./rhythmus.js').then(m=>m.RhythmDuel), ausblenden:g=>[kulisse(g)] },
  { id:'kochen', name:'Kochduell', min:2, max:8,
    lade:()=>import('./kochen.js').then(m=>m.CookOff), ausblenden:g=>[kulisse(g)] },
  { id:'pilot', name:'Blinder Pilot', min:2, max:8,
    lade:()=>import('./pilot.js').then(m=>m.BlindPilot), ausblenden:g=>[kulisse(g)] },
  { id:'unterschied', name:'Finde den Unterschied', min:2, max:8,
    lade:()=>import('./unterschied.js').then(m=>m.SpotDiff), ausblenden:g=>[kulisse(g)] },
  { id:'hockey', name:'Neon-Hockey', min:2, max:8,
    lade:()=>import('./hockey.js').then(m=>m.NeonHockey), ausblenden:g=>[kulisse(g)] },
  { id:'duell', name:'Neon-Duell', min:2, max:8,
    lade:()=>import('./duell.js').then(m=>m.NeonDuel), ausblenden:g=>[kulisse(g)] },
  { id:'sumo', name:'Kugel-Sumo', min:2, max:8,
    lade:()=>import('./sumo.js').then(m=>m.BallSumo), ausblenden:g=>[kulisse(g)] },
  { id:'stapel', name:'Stapelturm', min:2, max:8,
    lade:()=>import('./stapel.js').then(m=>m.StackTower), ausblenden:g=>[kulisse(g)] },
  { id:'panzer', name:'Prallpanzer', min:2, max:8,
    lade:()=>import('./panzer.js').then(m=>m.BounceTanks), ausblenden:g=>[kulisse(g)] },
  { id:'klotzregen', name:'Klotzregen', min:2, max:8,
    lade:()=>import('./klotzregen.js').then(m=>m.BlockRain), ausblenden:g=>[kulisse(g)] },
  { id:'wirbel', name:'Wirbelbalken', min:2, max:8,
    lade:()=>import('./wirbel.js').then(m=>m.SpinBars), ausblenden:g=>[kulisse(g)] },
  { id:'minigolf', name:'Minigolf', min:2, max:8,
    lade:()=>import('./minigolf.js').then(m=>m.MiniGolf), ausblenden:g=>[kulisse(g)] },
  { id:'kueken', name:'Kükenklau', min:2, max:8,
    lade:()=>import('./kueken.js').then(m=>m.ChickThief), ausblenden:g=>[kulisse(g)] },
  { id:'schneeball', name:'Schneeballschlacht', min:2, max:8,
    lade:()=>import('./schneeball.js').then(m=>m.SnowFight), ausblenden:g=>[kulisse(g)] },
  { id:'jetpack', name:'Jetpack', min:2, max:8,
    lade:()=>import('./jetpack.js').then(m=>m.JetRun), ausblenden:g=>[kulisse(g)] },
  { id:'tauchen', name:'Schatztaucher', min:2, max:8,
    lade:()=>import('./tauchen.js').then(m=>m.TreasureDive), ausblenden:g=>[kulisse(g)] },
  { id:'angeln', name:'Angelduell', min:2, max:8,
    lade:()=>import('./angeln.js').then(m=>m.FishOff), ausblenden:g=>[kulisse(g)] },
  { id:'abfahrt', name:'Abfahrt', min:2, max:8,
    lade:()=>import('./abfahrt.js').then(m=>m.Downhill), ausblenden:g=>[kulisse(g)] },
  { id:'korb', name:'Korbjagd', min:2, max:8,
    lade:()=>import('./korb.js').then(m=>m.HoopShot), ausblenden:g=>[kulisse(g)] },
  { id:'viergewinnt', name:'Vier gewinnt', min:2, max:8,
    lade:()=>import('./viergewinnt.js').then(m=>m.ConnectFour), ausblenden:g=>[kulisse(g)] },
  { id:'volleyball', name:'Beachvolleyball', min:2, max:8,
    lade:()=>import('./volleyball.js').then(m=>m.BeachVolley), ausblenden:g=>[kulisse(g)] },
  { id:'voelkerball', name:'Völkerball', min:2, max:8,
    lade:()=>import('./voelkerball.js').then(m=>m.DodgeBall), ausblenden:g=>[kulisse(g)] },
  { id:'eisstock', name:'Eisstock', min:2, max:8,
    lade:()=>import('./eisstock.js').then(m=>m.IceCurl), ausblenden:g=>[kulisse(g)] },
  { id:'gier', name:'Gierschlund', min:2, max:8,
    lade:()=>import('./gier.js').then(m=>m.GreedyMaw), ausblenden:g=>[kulisse(g)] },
  { id:'maler', name:'Malmeister', min:2, max:8,
    lade:()=>import('./maler.js').then(m=>m.PaintMaster), ausblenden:g=>[kulisse(g)] },
  { id:'schwerter', name:'Lichtschwerter', min:2, max:8,
    lade:()=>import('./schwerter.js').then(m=>m.SaberDuel), ausblenden:g=>[kulisse(g)] },
  { id:'labyrinth', name:'Kugel-Labyrinth', min:2, max:8,
    lade:()=>import('./labyrinth.js').then(m=>m.TiltMaze), ausblenden:g=>[kulisse(g)] },
  { id:'fahne', name:'Fahnenklau', min:2, max:8,
    lade:()=>import('./fahne.js').then(m=>m.FlagRush), ausblenden:g=>[kulisse(g)] },
  { id:'seeschlacht', name:'Seeschlacht', min:2, max:8,
    lade:()=>import('./seeschlacht.js').then(m=>m.SeaBattle), ausblenden:g=>[kulisse(g)] },
  { id:'greifer', name:'Greifautomat', min:2, max:8,
    lade:()=>import('./greifer.js').then(m=>m.ClawMachine), ausblenden:g=>[kulisse(g)] },
  { id:'tuch', name:'Rettungstuch', min:2, max:8,
    lade:()=>import('./tuch.js').then(m=>m.RescueSheet), ausblenden:g=>[kulisse(g)] },
  { id:'rohre', name:'Rohrbruch', min:2, max:8,
    lade:()=>import('./rohre.js').then(m=>m.PipeRush), ausblenden:g=>[kulisse(g)] },
  { id:'schafe', name:'Schaf im Schafspelz', min:2, max:8,
    lade:()=>import('./schafe.js').then(m=>m.SheepSpy), ausblenden:g=>[kulisse(g)] },
  { id:'schatz', name:'Schatzsuche', min:2, max:8,
    lade:()=>import('./schatz.js').then(m=>m.TreasureHunt), ausblenden:g=>[kulisse(g)] },
  { id:'lianen', name:'Lianenschwung', min:2, max:8,
    lade:()=>import('./lianen.js').then(m=>m.VineSwing), ausblenden:g=>[kulisse(g)] },
  { id:'maulwurf', name:'Maulwurfjagd', min:2, max:8,
    lade:()=>import('./maulwurf.js').then(m=>m.MoleHunt), ausblenden:g=>[kulisse(g)] },
  { id:'fallschirm', name:'Zielspringen', min:2, max:8,
    lade:()=>import('./fallschirm.js').then(m=>m.SkyDrop), ausblenden:g=>[kulisse(g)] },
  { id:'schiessbude', name:'Schießbude', min:2, max:8,
    lade:()=>import('./schiessbude.js').then(m=>m.ShootingGallery), ausblenden:g=>[kulisse(g)] },
  { id:'pakete', name:'Paketchaos', min:2, max:8,
    lade:()=>import('./pakete.js').then(m=>m.ParcelRush), ausblenden:g=>[kulisse(g)] },
  { id:'trampolin', name:'Sternenhüpfer', min:2, max:8,
    lade:()=>import('./trampolin.js').then(m=>m.StarBounce), ausblenden:g=>[kulisse(g)] },
  { id:'kabel', name:'Kabelsalat', min:2, max:8,
    lade:()=>import('./kabel.js').then(m=>m.WireCutters), ausblenden:g=>[kulisse(g)] },
  { id:'elfmeter', name:'Elfmeter', min:2, max:8,
    lade:()=>import('./elfmeter.js').then(m=>m.PenaltyDuel), ausblenden:g=>[kulisse(g)] },
  { id:'gebot', name:'Höchstgebot', min:2, max:8,
    lade:()=>import('./gebot.js').then(m=>m.BlindAuction), ausblenden:g=>[kulisse(g)] },
  { id:'rutsche', name:'Riesenrutsche', min:2, max:8,
    lade:()=>import('./rutsche.js').then(m=>m.GiantSlide), ausblenden:g=>[kulisse(g)] },
  { id:'flipper', name:'Flipperduell', min:2, max:8,
    lade:()=>import('./flipper.js').then(m=>m.PinballDuel), ausblenden:g=>[kulisse(g)] },
];
/** Gruppen der Spielauswahl, sortiert wie in Jans Liste. Was in keiner Teamgruppe steht, ist „Alle gegen alle“. */
const TEAMGROESSE = {
  1:['hockey','duell','sumo','stapel','panzer','viergewinnt','schwerter','seeschlacht','elfmeter'],
  2:['rhythmus','kochen','huckepack','pilot','erobern','unterschied','volleyball','labyrinth','tuch','flipper'],
  3:['kanonen','dreibein','fussball','voelkerball','fahne','rohre','rutsche'],
};
export const GRUPPEN = [{ id:0, name:'Alle gegen alle' }, { id:1, name:'1 gegen 1' }, { id:2, name:'2 gegen 2' }, { id:3, name:'3 gegen 3' }];
export const gruppeVon = id => +(Object.keys(TEAMGROESSE).find(k=>TEAMGROESSE[k].includes(id)) || 0);
/** Pausiert: taucht nirgends auf und wird nie ausgelost, der Code bleibt aber da. Zum Zurückholen die Zeilen nach MINISPIELE verschieben. (Russisch Roulette: Jan, 25.12.2026; Überfüllt: Jan, 28.12.2026) */
export const PAUSIERT = [
  { id:'roulette', name:'Russisch Roulette', min:2, max:8,
    lade:()=>import('./roulette.js').then(m=>m.Roulette), ausblenden:g=>[kulisse(g)] },
  { id:'voll', name:'Überfüllt', min:2, max:8,
    lade:()=>import('./voll.js').then(m=>m.Overcrowd), ausblenden:g=>[kulisse(g)] },
];
for(const m of [...MINISPIELE, ...PAUSIERT]) m.text = KURZ[m.id].ziel;
export const minispiel = id => MINISPIELE.find(m=>m.id===id) || PAUSIERT.find(m=>m.id===id);

/** Hält immer nur ein Minispiel im Speicher. */
export class MinispielStarter {
  constructor({ renderer, getVolume, uebersetze }){ helfer.uebersetze = uebersetze; this.renderer = renderer; this.getVolume = getVolume; this.spiel = null; this.pause = false; this._merkeShader();
    this._frei = false; addEventListener('keydown', e=>this._mausFang(e)); addEventListener('mousedown', ()=>{ this._frei = false; }, true);
    document.addEventListener('pointerlockchange', ()=>{ if(!document.pointerLockElement) this._frei = true; });
  }
  /**
   * Viele Effekte (Knall, Funken, Schilder) legen ihr Material neu an und werfen es weg. Mit dem letzten verschwindet auch der Shader,
   * und beim nächsten Mal wird er neu übersetzt: ein Ruckler. Darum bleibt je Shader ein Material bis zum Ende des Spiels am Leben.
   */
  _merkeShader(){
    const weg = THREE.Material.prototype.dispose, R = this.renderer, halt = this.halt = new Map();
    THREE.Material.prototype.dispose = function(){ const p = R.properties.has(this) && R.properties.get(this).currentProgram; if(p && (!halt.has(p.cacheKey) || halt.get(p.cacheKey)===this)){ halt.set(p.cacheKey,this); return; } weg.call(this); };
    this._loslassen = ()=>{ const l = [...halt.values()]; halt.clear(); l.forEach(m=>weg.call(m)); };
  }
  /**
   * Maus einfangen, sobald man losläuft. Sonst stößt der Zeiger beim Umschauen an den Bildrand,
   * und man kann sich weder als Spieler noch als Geist ganz umdrehen. Nach Esc bleibt sie frei, bis man klickt.
   */
  _mausFang(e){
    const g = this.spiel; if(!g?.active || this.pause || e.repeat || document.pointerLockElement || this._frei || istTouch() || !/^(Key[WASD]|Space|Arrow)/.test(e.code)) return;
    if(e.target?.closest?.('input,textarea') || document.querySelector('dialog[open]')) return;
    if(g.I?.freieMaus || g.pod || g.podium || !g.camYaw && g.camYaw!==0 || ['intro','bereit','end','ende','tafel'].includes(g.phase) || g._ichSchuetze?.() || !(g._third || g._thirdActive)?.call(g)) return;
    try{ const el = document.body, r = el.requestPointerLock?.({ unadjustedMovement:true }); r?.catch?.(()=>{ try{ el.requestPointerLock()?.catch?.(()=>{}); }catch(x){} }); }catch(x){}
  }
  get scene(){ return this.spiel?.scene; }
  get glow(){ return getFx().lights ? 0.35 : 0.15; }

  /** online: Angaben für den NetzLauf (siehe netz.js). Dann rechnen alle Geräte dasselbe Spiel */
  async lade(id, online){
    const def = this.def = minispiel(id);
    if(!def) throw new Error('Unbekanntes Minispiel: '+id);
    const Klasse = await def.lade();
    this.weg();
    const netz = this.netz = online ? new NetzLauf(online) : null, bau = ()=>new Klasse({ getVolume:this.getVolume });
    const g = this.spiel = netz ? netz.rechne(bau) : bau();
    if(netz) await g.geladen;
    if(this.spiel!==g) return;
    // Umgebungslicht für glänzende Materialien. Manche Kulissen machen es schwarz und werden dafür kurz ausgeblendet.
    const hide = (def.ausblenden?.(g) || []).filter(Boolean); hide.forEach(o=>o.visible = false);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.env = pm.fromScene(g.scene, 0.04, 0.5, 3000, { position:new THREE.Vector3(0, def.hoehe||0, 0) });
    pm.dispose(); hide.forEach(o=>o.visible = true);
    g.scene.environment = this.env.texture; g.scene.environmentIntensity = 0.4;
  }
  /** opts: { players, difficulty, runden?, onFinish, onAgain?, onExit }. Ohne onAgain gibt es am Ende kein „Nochmal“. */
  start(opts, camera){
    const g = this.spiel, netz = this.netz; helfer.schnell = null; helfer.spiel = { id:this.def.id, gruppe:GRUPPEN.find(q=>q.id===gruppeVon(this.def.id)).name };
    g.serie = opts.runden>1 && this.def.einzeln ? serie(g, opts, opts.runden, f=>{ f(); netz?.leise(g); }) : null;
    haengeStechen(g, g.I?.akzent); this.pausiere(false); this._frei = false;
    // Die Spiele benutzen teils gleiche Klassennamen: nur das CSS des laufenden Spiels darf aktiv sein
    document.querySelectorAll('style[id^="mg-css"],#rl-css,#es-css,#sr-css').forEach(s=>s.remove());
    if(this.netz) this.netz.starte(this.spiel, ()=>this.spiel.start(opts), camera); else this.spiel.start(opts);
  }
  update(dt, camera){ if(this.netz) this.netz.bild(dt, camera); else if(!this.pause) this.spiel?.update(dt, camera); }
  _toene(){ return Object.values(this.spiel || {}).map(x=>x?.ctx).filter(c=>c instanceof AudioContext); }
  /** Online gibt es keine Pause, das Spiel läuft für die anderen weiter */
  pausiere(an){
    if(this.netz){ if(an) try{ document.exitPointerLock?.(); }catch(e){} return; }
    // Buzzer Shot misst mit der echten Uhr: Die Pause wird danach herausgerechnet
    if(an && !this.pause) this._seit = performance.now();
    if(!an && this.pause && typeof this.spiel?._start==='number') this.spiel._start += performance.now() - this._seit;
    this.pause = an;
    if(an) try{ document.exitPointerLock?.(); }catch(e){}
    this._toene().forEach(c=>(an ? c.suspend() : c.resume()).catch(()=>{}));
  }
  /** Spiel beenden und Grafikspeicher freigeben */
  weg(){
    const g = this.spiel; if(!g) return;
    this.pause = false; g.stop(); g.stechen?.weg(); this.netz?.ende(); this.netz = null;
    this._toene().forEach(c=>c.close().catch(()=>{}));
    document.body.classList.remove('nx-ohne-hilfe');
    g.scene.traverse(o=>{
      o.geometry?.dispose?.(); o.shadow?.map?.dispose?.();
      [].concat(o.material || []).forEach(m=>{ Object.values(m).forEach(t=>t?.isTexture && t.dispose()); m.dispose?.(); });
      if(o.isInstancedMesh) o.dispose();
    });
    this._loslassen();
    this.env?.dispose(); this.env = null; this.spiel = null;
  }
}
