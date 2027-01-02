// GENERATO da supabase/scripts/estrai_motore.py a partire da index.html.
// NON modificare a mano: cambia le regole in index.html e rilancia lo script.
/* eslint-disable */
var TYPES = {
    attacco:    { name:"Attacco",    top:"Supernova", art:"la", beats:"resistenza", color:"#ff5a3c" },
    difesa:     { name:"Difesa",     top:"Fortezza", art:"la", beats:"attacco",    color:"#3ee08a" },
    resistenza: { name:"Resistenza", top:"Vortice",  art:"il", beats:"difesa",     color:"#ffd23e" }
  };

var PARTS = {
    lame: [
      { id:"squalo",    name:"Supernova", type:"attacco",    a:9, d:2, s:3, w:35, icon:"💥" },
      { id:"dran",      name:"Cometa",    type:"attacco",    a:8, d:4, s:3, w:34, icon:"☄️" },
      { id:"hells",     name:"Meteora",   type:"attacco",    a:6, d:3, s:6, w:33, icon:"🌠" },
      { id:"mago",      name:"Nebulosa",  type:"resistenza", a:2, d:4, s:9, w:32, icon:"🌌" },
      { id:"cavaliere", name:"Titano",    type:"difesa",     a:3, d:9, s:3, w:36, icon:"🪐" },
      { id:"unicorno",  name:"Luna",      type:"difesa",     a:5, d:6, s:4, w:34, icon:"💫" }
    ],
    ratchet: [
      { id:"3-60", name:"Orbita Bassa 3", type:"resistenza", a:2, d:3, s:5, w:6, h:"basso", icon:"👽" },
      { id:"4-60", name:"Orbita Bassa 4", type:"difesa",     a:1, d:5, s:4, w:6, h:"basso", icon:"🛸" },
      { id:"5-70", name:"Orbita Media 5", type:"attacco",    a:3, d:4, s:3, w:7, h:"medio", icon:"👾" },
      { id:"9-80", name:"Orbita Alta 9", type:"attacco",    a:5, d:3, s:2, w:7, h:"alto",  icon:"🤖" }
    ],
    punte: [
      { id:"flat",   name:"Fiamma",  type:"attacco",    a:8, d:1, s:3, w:2, icon:"🔥" },
      { id:"rush",   name:"Fulmine", type:"attacco",    a:7, d:2, s:3, w:2, icon:"⚡" },
      { id:"point",  name:"Aria",    type:"attacco",    a:5, d:4, s:3, w:2, icon:"🌬️" },
      { id:"needle", name:"Acqua",   type:"difesa",     a:2, d:8, s:2, w:2, icon:"💧" },
      { id:"ball",   name:"Terra",   type:"resistenza", a:1, d:5, s:6, w:2, icon:"🌍" },
      { id:"orb",    name:"Luce",    type:"resistenza", a:2, d:4, s:6, w:2, icon:"☀️" }
    ]
  };

var PARTS_EXTRA = { lame: [], ratchet: [], punte: [] };

var REGOLE = {
    normale: { nome: "Settimana normale", icona: "", testo: "" },
    arena: { nome: "Arena stretta", icona: "☄️", tipo: "attacco", mod: 0.03, spin: 7,
             testo: "L'arena è più piccola: le uscite «Fuori orbita» arrivano più facilmente. Le combo d'Attacco sono un po' avvantaggiate." },
    notte: { nome: "Notte lunga", icona: "🌙", tipo: "resistenza", mod: 0.03, spin: 14,
             testo: "Le battle durano di più: più «Ultimo giro». Le combo di Resistenza sono un po' avvantaggiate." },
    muro: { nome: "Muro", icona: "🪨", tipo: "difesa", mod: 0.01, burst: 16, bigbang: 90,
            testo: "Gli urti sono attutiti: meno esplosioni e Big Bang solo con un lancio quasi perfetto. Le combo di Difesa sono appena avvantaggiate." }
  };

var POTERI = {
    scudo:    { nome: "Scudo",    icona: "🛡️", fa: "Nella prima battle è più resistente.", debole: "Dalla seconda battle in poi perde un po' di forza." },
    rimonta:  { nome: "Rimonta",  icona: "🔥", fa: "È più forte quando sei sotto nel punteggio.", debole: "È più debole quando sei in vantaggio." },
    finale:   { nome: "Gran finale", icona: "🏁", fa: "È più forte quando a uno dei due manca un solo punto.", debole: "Prima di quel momento perde un po' di forza." },
    altalena: { nome: "Altalena", icona: "🎢", fa: "È più forte nelle battle dispari: prima, terza, quinta…", debole: "È più debole nelle battle pari." }
  };

var CIELO = {
    capitoli: [
      { nome: "I primi bagliori", stelle: 50 },
      { nome: "Il cielo si riaccende", stelle: 55 },
      { nome: "Tutte le stelle", stelle: 55 }
    ],
    tettoGiorno: 6, stessoAvversario: 3, comune: 10000,
    /* Missioni del giorno: ogni giorno 3 di queste, uguali per tutti. Ognuna vale 1 stella, fuori dal tetto.
       Si decidono solo dai risultati (le stesse colonne che legge il server). In ogni terna ce n'è almeno
       una che si fa anche perdendo (posti pari). */
    missioneStelle: 1,
    /* Missione del popolo: dal giorno popoloDal prende il posto della terza del giorno. Vale con una trottola del tipo della
       propria Lega; si legge dalle battle salvate (popoloFatta). popoloDal dev'essere DOPO il giorno di uscita: prima di
       quel giorno le stelle già prese non devono cambiare. */
    popoloDal: "2027-01-05",
    popolo: { id: "popolo", testo: "Missione del tuo popolo", chiave: "popolo", su: 1 },
    popoli: { attacco: "Vinci la prima battle con una trottola Attacco", difesa: "Perdi una battle e vinci subito la successiva con una trottola Difesa",
      resistenza: "Vinci una battle dalla terza in poi con una trottola Stamina" },
    /* Percorso del Custode (onboarding a tappe, scelta del 22/12): ogni tappa fatta dà qualche stella, una volta per
       account, fuori dal tetto del giorno. Stelle e non XP: gli XP misurano la forza e vengono solo dalle partite vere. */
    percorso: { combo: 2, panoramica: 1, home: 2, notifiche: 2, lanci: 1, partita: 2 },
    missioni: [
      { id: "gioca2", testo: "Gioca 2 partite online", chiave: "gioca", su: 2 },
      { id: "vinci1", testo: "Vinci una partita online", chiave: "vinci", su: 1 },
      { id: "tre", testo: "Fai almeno 3 punti in una partita", chiave: "tre", su: 1 },
      { id: "netta", testo: "Vinci lasciando l'avversario a 1 punto o meno", chiave: "netta", su: 1 },
      { id: "diversi", testo: "Gioca contro 2 Custodi diversi", chiave: "diversi", su: 2 },
      { id: "vinci2", testo: "Vinci 2 partite online", chiave: "vinci", su: 2 }
    ]
  };

function regolaDi(k){ return REGOLE[k] ? k : "normale"; }

function regolaMod(regola, dom){ var r = REGOLE[regolaDi(regola)]; return r.tipo && r.tipo === dom ? r.mod : 0; }

function pezzoBase(kind, id){ return partById(kind, id).base || id; }

function partById(kind, id){
    var arr = PARTS[kind], ex = PARTS_EXTRA[kind];
    for (var i=0;i<arr.length;i++) if (arr[i].id === id) return arr[i];
    for (var j=0;j<ex.length;j++) if (ex[j].id === id) return ex[j];
    return arr[0];
  }

function pezzoDaPremio(r){
    if (r.tipo === "skin"){
      var b = partById("lame", r.base);
      return { id: r.id, name: r.nome, type: b.type, a: b.a, d: b.d, s: b.s, w: b.w, icon: b.icon, base: b.id, immagine: r.immagine };
    }
    return { id: r.id, name: r.nome, type: r.type, a: r.a, d: r.d, s: r.s, w: r.kind === "lame" ? r.peso || 34 : r.kind === "punte" ? 2 : r.altezza === "bassa" ? 6 : 7,
      h: { bassa: "basso", alta: "alto" }[r.altezza] || "medio", icon: r.icona || "✨", potere: r.potere || null, immagine: r.immagine };
  }

function caricaPezziExtra(righe){
    ["lame", "ratchet", "punte"].forEach(function(kind){
      PARTS_EXTRA[kind] = (righe || []).filter(function(r){ return r.kind === kind; }).map(pezzoDaPremio);
    });
  }

function potereMod(bey, n, mie, sue, target){
    var m = 0;
    [["lame", bey.lama], ["ratchet", bey.ratchet], ["punte", bey.punta]].forEach(function(k){
      var p = partById(k[0], k[1]).potere;
      if (p === "scudo") m += n === 1 ? 0.06 : -0.02;
      else if (p === "rimonta") m += mie < sue ? 0.05 : (mie > sue ? -0.05 : 0);
      else if (p === "finale") m += Math.max(mie, sue) >= target - 1 ? 0.05 : -0.03;
      else if (p === "altalena") m += n % 2 ? 0.04 : -0.04;
    });
    return Math.round(Math.max(-0.08, Math.min(0.08, m)) * 1000) / 1000;
  }

function partDisplayName(kind, part){ return part.name; }

function beyStats(bey){
    var L = partById("lame", bey.lama), R = partById("ratchet", bey.ratchet), P = partById("punte", bey.punta);
    var v = { a: L.a + R.a + P.a, d: L.d + R.d + P.d, s: L.s + R.s + P.s };
    var dom = "attacco", best = v.a;
    if (v.d > best){ dom = "difesa"; best = v.d; }
    if (v.s > best){ dom = "resistenza"; best = v.s; }
    return {
      v: v, dom: dom, weight: L.w + R.w + P.w,
      coherent: (L.type === R.type && R.type === P.type),
      name: L.name + " · " + R.name + " · " + P.name,
      lamaName: L.name,
      ratchetLabel: partDisplayName("ratchet", R),
      puntaName: P.name
    };
  }

function validLega(k){ return (k === "attacco" || k === "difesa" || k === "resistenza") ? k : null; }

function legaModifier(lega, dom){
    if (!validLega(lega) || !dom) return 0;
    if (lega === dom) return 0.04;                 // stesso tipo della Lega
    if (TYPES[lega].beats === dom) return 0.02;    // tipo che la Lega batte
    if (TYPES[dom].beats === lega) return -0.03;   // tipo che batte la Lega
    return 0;
  }

function validTattica(t){
    t = t || {};
    return {
      incl: (t.incl === "sx" || t.incl === "dx" || t.incl === "piatto") ? t.incl : "piatto",
      dir: (t.dir === "rovescio" || t.dir === "dritto") ? t.dir : "dritto"
    };
  }

function tatticaUrti(tA, tB){
    if (tA.incl === "piatto" || tB.incl === "piatto") return 0;
    return tA.incl === tB.incl ? 1 : -1;
  }

function tatticaModifier(dom, mia, sua, urti){
    var m = 0;
    if (urti > 0) m += ({ attacco: 0.03, difesa: 0.01, resistenza: -0.03 })[dom] || 0;
    else if (urti < 0) m += ({ attacco: -0.03, difesa: 0, resistenza: 0.03 })[dom] || 0;
    if (mia.dir === "rovescio"){
      if (sua.dir === "dritto") m += ({ attacco: -0.03, difesa: 0.03, resistenza: 0.01 })[dom] || 0;
      else m += ({ attacco: -0.02, difesa: -0.02, resistenza: 0.02 })[dom] || 0;
    }
    m = Math.max(-0.05, Math.min(0.05, m));
    return Math.round(m * 1000) / 1000;
  }

function beyComboBase(bey){
    // Valore combinazione grezzo: 0,45 dominante + 0,30 secondo + 0,25 terzo,
    // con bonus coerenza +8% se le tre parti hanno lo stesso tipo dominante.
    var st = beyStats(bey);
    var vals = [st.v.a, st.v.d, st.v.s].sort(function(x, y){ return y - x; });
    var c = 0.45 * vals[0] + 0.30 * vals[1] + 0.25 * vals[2];
    if (st.coherent) c *= 1.08;
    return c;
  }

function comboNorm(bey, oppBey){
    var st = beyStats(bey), os = beyStats(oppBey);
    var c = beyComboBase(bey);
    if (TYPES[st.dom].beats === os.dom) c *= 1.15;
    else if (TYPES[os.dom].beats === st.dom) c *= 0.90;
    var n = (c - COMBO_NORM_MIN) / (COMBO_NORM_MAX - COMBO_NORM_MIN) * 100;
    return Math.max(0, Math.min(100, Math.round(n * 10) / 10));
  }

function weightNorm(bey){
    // Peso normalizzato 0-5 dal catalogo: entra nella "tenuta" anti-Burst
    // insieme alla Difesa (tenuta = Difesa + peso normalizzato).
    var w = beyStats(bey).weight;
    if (BEY_W_MAX <= BEY_W_MIN) return 0;
    return (w - BEY_W_MIN) / (BEY_W_MAX - BEY_W_MIN) * 5;
  }

function beyMissing(bey){
    var miss = [];
    if (!bey || !bey.lama) miss.push("Lama");
    if (!bey || !bey.ratchet) miss.push("Orbita");
    if (!bey || !bey.punta) miss.push("Punta");
    return miss;
  }

function deckProblems(deck){
    if (!deck || !deck.length || deck.length !== 3) return ["Servono 3 combo."];
    var problems = [], seen = {};
    for (var i=0;i<3;i++){
      var b = deck[i];
      var miss = beyMissing(b);
      miss.forEach(function(mn){
        problems.push("Combo " + (i+1) + ": manca " + (mn === "Lama" ? "la Lama" : (mn === "Orbita" ? "l'Orbita" : "la Punta")) + ".");
      });
      if (!b) continue;
      var ids = [];
      if (b.lama) ids.push("lame:" + pezzoBase("lame", b.lama));
      if (b.ratchet) ids.push("ratchet:" + b.ratchet);
      if (b.punta) ids.push("punte:" + b.punta);
      for (var j=0;j<ids.length;j++){
        var knd = ids[j].split(":")[0];
        if (seen[ids[j]]) problems.push("La parte «" + partDisplayName(knd, partById(knd, ids[j].split(":")[1])) + "» è ripetuta in più combo: nessuna parte può ripetersi.");
        seen[ids[j]] = true;
      }
    }
    return problems;
  }

function capitanaManca(deck){
    var l = deck && validLega(deck.lega);
    if (!l || deckProblems(deck).length) return null;
    return deck.some(function(b){ return beyStats(b).dom === l; }) ? null : l;
  }

function validateDeck(deck){
    var p = deckProblems(deck);
    return p.length ? p[0] : null;
  }

function cloneDeck(deck){
    if (!deck) return null;
    var c = deck.map(function(b){ return { lama: b.lama, ratchet: b.ratchet, punta: b.punta }; });
    c.lega = validLega(deck.lega);
    return c;
  }

function unwrapDeck(data){
    if (!data) return null;
    if (Array.isArray(data)) return cloneDeck(data);
    if (data.combos && Array.isArray(data.combos)){
      var c = cloneDeck(data.combos);
      if (c) c.lega = validLega(data.lega);
      return c;
    }
    return null;
  }

function computeDeckBattle(beyA, beyB, launchA, launchB, luckA, luckB, legaA, legaB, tattA, tattB, potA, potB, regola){
    var cA = comboNorm(beyA, beyB), cB = comboNorm(beyB, beyA);
    var abA = 0.60 * cA + 0.40 * launchA;
    var abB = 0.60 * cB + 0.40 * launchB;
    var pA = (1 - luckA) * abA + luckA * (Math.random() * 100);
    var pB = (1 - luckB) * abB + luckB * (Math.random() * 100);
    /* LEGA: aggiustamento finale, dopo combinazione, lancio e fortuna.
       Dalle prestazioni si ricava la probabilità di vincita di A, la si
       sposta del bonus/malus Lega di ciascun giocatore (limitandola
       tra 0,02 e 0,98) e si ridistribuiscono le prestazioni finali
       nella stessa proporzione, a somma invariata. Senza Lega (o con
       effetto zero) prestazioni ed esito restano quelli di sempre. */
    var modA = legaModifier(legaA, beyStats(beyA).dom);
    var modB = legaModifier(legaB, beyStats(beyB).dom);
    // Tattica di lancio: si somma alla Lega (vedi tatticaModifier)
    var tA = validTattica(tattA), tB = validTattica(tattB), urti = tatticaUrti(tA, tB);
    var tmA = tatticaModifier(beyStats(beyA).dom, tA, tB, urti);
    var tmB = tatticaModifier(beyStats(beyB).dom, tB, tA, urti);
    var legaModA = modA, legaModB = modB;
    modA += tmA; modB += tmB;
    // Superpoteri (vedi potereMod): senza, l'esito resta quello di sempre
    potA = potA || 0; potB = potB || 0;
    modA += potA; modB += potB;
    // Regola della settimana: piccolo vantaggio al tipo della settimana (0 nella settimana normale)
    var regA = regolaMod(regola, beyStats(beyA).dom), regB = regolaMod(regola, beyStats(beyB).dom);
    modA += regA; modB += regB;
    var sum = pA + pB;
    var probA = sum > 0 ? pA / sum : 0.5;
    var adjProbA = Math.max(0.02, Math.min(0.98, probA + modA - modB));
    if (sum > 0 && (modA !== 0 || modB !== 0)){
      pA = sum * adjProbA;
      pB = sum * (1 - adjProbA);
    }
    var diff = pA - pB;
    var winnerSide = null, finish = null;
    if (Math.abs(diff) >= 0.001){
      winnerSide = diff > 0 ? 0 : 1;
      // Molti urti ⇒ finali più violenti; pochi urti ⇒ più Ultimo giro
      finish = deckFinish(winnerSide, Math.abs(diff) * (1 + 0.25 * urti), winnerSide === 0 ? beyA : beyB, winnerSide === 0 ? beyB : beyA, winnerSide === 0 ? launchA : launchB, winnerSide === 0 ? tA : tB, regola);
    }
    return {
      cA: Math.round(cA), cB: Math.round(cB),
      pA: Math.round(pA * 10) / 10, pB: Math.round(pB * 10) / 10,
      totals: [Math.round(pA), Math.round(pB)],
      winnerSide: winnerSide, finish: finish,
      legaA: validLega(legaA), legaB: validLega(legaB),
      legaModA: legaModA, legaModB: legaModB,
      tattA: tA, tattB: tB, urti: urti, tattModA: tmA, tattModB: tmB, potModA: potA, potModB: potB,
      regola: regolaDi(regola), regModA: regA, regModB: regB,
      probA: Math.round(adjProbA * 100)
    };
  }

function deckFinish(winnerSide, delta, winBey, loseBey, winLaunch, winTatt, regola){
    var wst = beyStats(winBey), lst = beyStats(loseBey), rg = REGOLE[regolaDi(regola)];
    var burst = (wst.v.a - (lst.v.d + weightNorm(loseBey))) >= (rg.burst || 12);
    if (delta < (rg.spin || 10)) return { type:"spin", name:"Ultimo giro", pts:1 };
    if (delta < 22) return burst ? { type:"burst", name:"Esplosione", pts:2 } : { type:"over", name:"Fuori orbita", pts:2 };
    // Xtreme solo con un lancio dritto: di rovescio la trottola scappa
    if (wst.dom === "attacco" && winLaunch >= (rg.bigbang || 80) && !(winTatt && winTatt.dir === "rovescio")) return { type:"xtreme", name:"Big Bang", pts:3 };
    return burst ? { type:"burst", name:"Esplosione", pts:2 } : { type:"over", name:"Fuori orbita", pts:2 };
  }

function onlineBeyForBattle(deck, orders, battleNum){
    var k = deck.length || 3;
    var group = Math.floor((battleNum - 1) / k), pos = (battleNum - 1) % k;
    var perm = (orders && orders[group] && orders[group].length === k) ? orders[group] : (k === 2 ? [0, 1] : [0, 1, 2]);
    return deck[perm[pos]];
  }

function deckDopoVeto(deck, veti, lato){
    var v = veti && typeof veti[lato === "a" ? "b" : "a"] === "number" && typeof veti[lato] === "number" ? veti[lato === "a" ? "b" : "a"] : null;
    if (v === null || !deck || deck.length !== 3) return deck;
    return deck.filter(function(_, i){ return i !== v; });
  }

function randomLuck(){ return Math.round((0.10 + Math.random() * 0.55) * 1000) / 1000; }

function scoreLaunch(pos){
    var accuracy = Math.max(4, Math.round(100 - Math.abs(pos - 85) * 2.1));
    var label, sub;
    if (pos >= 78 && pos <= 92){ label = "PERFETTO!"; sub = "Lancio da campione, potenza " + Math.round(pos) + "%."; accuracy = Math.max(accuracy, 92); }
    else if (pos > 94){ label = "TROPPO FORTE!"; sub = "Potenza " + Math.round(pos) + "%: la trottola sbanda e perde equilibrio."; accuracy = Math.min(accuracy, 55); }
    else if (pos >= 62){ label = "Ottimo!"; sub = "Bel lancio, potenza " + Math.round(pos) + "%."; }
    else if (pos >= 40){ label = "Buono"; sub = "Potenza " + Math.round(pos) + "%. Si può fare di meglio."; }
    else { label = "Debole…"; sub = "Potenza " + Math.round(pos) + "%. La trottola parte piano."; }
    return { pos: Math.round(pos), accuracy: accuracy, label: label, sub: sub, perfect: pos >= 78 && pos <= 92 };
  }

function valoreValido(chiave, v){
    var k = String(chiave).split("|"), el = null;
    (PARTS_BASE[k[0]] || []).forEach(function(p){ if (p.id === k[1]) el = p; });
    return !!el && k.length === 3 && /^[ads]$/.test(k[2]) && typeof v === "number" && v === Math.round(v) && v >= 0 && v <= 12;
  }

function applicaValori(valori){
    ["lame", "ratchet", "punte"].forEach(function(kind){
      PARTS[kind].forEach(function(p, i){
        ["a", "d", "s"].forEach(function(c){
          var chiave = kind + "|" + p.id + "|" + c, v = valori ? valori[chiave] : undefined;
          p[c] = valoreValido(chiave, v) ? v : PARTS_BASE[kind][i][c];
        });
      });
    });
    ricalcolaLimiti();
  }

function xpThreshold(n){ return n <= 1 ? 0 : Math.round(50 * Math.pow(n - 1, 1.6)); }

function xpLevelInfo(xp){
    var lvl = 1;
    while (lvl < 200 && xpThreshold(lvl + 1) <= xp) lvl++;
    var cur = xpThreshold(lvl), next = xpThreshold(lvl + 1);
    return {
      level: lvl, xp: xp, next: next, missing: next - xp,
      pct: next > cur ? Math.max(0, Math.min(100, Math.round(100 * (xp - cur) / (next - cur)))) : 100
    };
  }

function xpDayKey(iso){
    var d = iso ? new Date(iso) : null;
    if (!d || isNaN(d.getTime())) return "senza-data";
    xpDayKey.f = xpDayKey.f || new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" });
    return xpDayKey.f.format(d);
  }

function gamesOfPlayer(duels, matches, pid, da){
    var games = [], dal = da ? new Date(da).getTime() : 0;
    function metti(r, a, b){
      if (r.a_tavolino || !a || !b || (a !== pid && b !== pid)) return; // a tavolino: niente XP
      if (dal && new Date(r.created_at).getTime() < dal) return;
      var iAmA = a === pid;
      games.push({ day: xpDayKey(r.created_at), won: r.winner === pid, target: r.target || 4, opp: (iAmA ? r.score_b : r.score_a) || 0,
        mine: (iAmA ? r.score_a : r.score_b) || 0, vinte: (r.battles || []).filter(function(b){ return b && b.winner === pid; }).length, popolo: popoloFatta(r.battles, pid, iAmA), at: r.created_at || "", id: r.id, altro: iAmA ? b : a });
    }
    (duels || []).forEach(function(d){ metti(d, d.challenger_id, d.opponent_id); });
    (matches || []).forEach(function(m){ metti(m, m.player_a, m.player_b); });
    return games;
  }

function xpDettaglio(games){
    var perDay = {}, XP_TETTO = 10, XP_TETTO_DAL = "2026-12-19";
    return games.slice().sort(function(x, y){ return x.at < y.at ? -1 : x.at > y.at ? 1 : 0; }).map(function(g){
      perDay[g.day] = (perDay[g.day] || 0) + 1;
      // Tetto del giorno (scelta di Daniele del 19/12, dal 19/12/2026): oltre le prime XP_TETTO partite del giorno si gioca
      // quanto si vuole (anche con gli avversari automatici) ma non si guadagnano più XP. Prima di quella data, oltre il tetto, restavano vittoria e scarto.
      var oltre = perDay[g.day] > XP_TETTO, nuovo = g.day >= XP_TETTO_DAL;
      var r = { g: g, battle: oltre ? 0 : g.won ? 1 : g.vinte || 0, vince: g.won && !(oltre && nuovo) ? 10 : 0, scarto: g.won && !(oltre && nuovo) ? (g.target >= 7 ? (7 - g.opp) * 2 : (4 - g.opp) * 3) : 0, tetto: oltre && nuovo };
      r.tot = r.battle + r.vince + r.scarto;
      return r;
    });
  }

function xpFromGames(games){
    var xp = 0, won = 0;
    xpDettaglio(games).forEach(function(r){ xp += r.tot; if (r.g.won) won++; });
    return { xp: xp, played: games.length, won: won };
  }

function cieloGiorno(day){ return Math.round(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / 864e5); }

function fiammaBonus(n){ return n >= 7 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0; }

function missioniGiorno(day){
    var n = cieloGiorno(day), m = CIELO.missioni, k = m.length;
    // Nelle prime due ce n'è sempre una che si fa anche perdendo: il popolo prende il posto della terza
    return [m[n % k], m[(n + 1) % k], day >= CIELO.popoloDal ? CIELO.popolo : m[(n + 3) % k]];
  }

function missioniConto(lista){
    var c = { gioca: 0, vinci: 0, tre: 0, netta: 0, diversi: 0, popolo: 0 }, visti = {};
    lista.forEach(function(g){
      c.gioca++;
      if (g.won) c.vinci++;
      if (g.mine >= 3) c.tre++;
      if (g.won && g.opp <= 1) c.netta++;
      if (g.popolo) c.popolo++;
      if (!visti[g.altro]){ visti[g.altro] = true; c.diversi++; }
    });
    return c;
  }

function popoloFatta(battles, pid, iAmA){
    return (battles || []).some(function(b, i, v){
      if (!b || b.winner !== pid || (iAmA ? b.lega_mod_a : b.lega_mod_b) !== 0.04) return false;
      var l = iAmA ? b.lega_a : b.lega_b, prima = v[i - 1];
      return l === "attacco" ? i === 0 : l === "difesa" ? !!(prima && prima.winner && prima.winner !== pid) : l === "resistenza" && i >= 2;
    });
  }

function missioniStato(games, oraIso){
    var day = xpDayKey(oraIso || new Date().toISOString());
    var c = missioniConto(cieloDettaglio(games).filter(function(r){ return r.g.day === day && !r.stessa; }).map(function(r){ return r.g; }));
    return missioniGiorno(day).map(function(m){
      return { id: m.id, testo: m.testo, su: m.su, n: Math.min(m.su, c[m.chiave]), fatta: c[m.chiave] >= m.su };
    });
  }

function cieloDettaglio(games){
    var perGiorno = {}, perCoppia = {}, serie = 0, ultimo = null, grazia = -99, contate = {}, fatte = {};
    return games.filter(function(g){ return /^\d{4}-\d\d-\d\d$/.test(g.day); })
      .sort(function(x, y){ return x.at < y.at ? -1 : x.at > y.at ? 1 : 0; }).map(function(g){
        var r = { g: g, gioca: 0, vince: 0, fiamma: 0 }, n = cieloGiorno(g.day), k = g.day + "|" + g.altro, resto;
        if (n !== ultimo){
          if (ultimo !== null && n - ultimo === 1) serie++;
          else if (ultimo !== null && n - ultimo === 2 && n - 1 - grazia >= 7){ serie++; grazia = n - 1; r.grazia = true; }
          else serie = 1;
          ultimo = n;
          r.fiamma = fiammaBonus(serie);
        }
        r.serie = serie; r.ultimaGrazia = grazia;
        perCoppia[k] = (perCoppia[k] || 0) + 1;
        if (perCoppia[k] > CIELO.stessoAvversario) r.stessa = true;
        else {
          resto = CIELO.tettoGiorno - (perGiorno[g.day] || 0);
          r.gioca = Math.min(1, resto); resto -= r.gioca;
          r.vince = g.won ? Math.min(1, resto) : 0;
          perGiorno[g.day] = (perGiorno[g.day] || 0) + r.gioca + r.vince;
          if (!r.gioca) r.tetto = true;
        }
        r.missioni = [];
        if (!r.stessa){
          (contate[g.day] = contate[g.day] || []).push(g);
          var conto = missioniConto(contate[g.day]);
          missioniGiorno(g.day).forEach(function(m){
            var f = g.day + "|" + m.id;
            if (!fatte[f] && conto[m.chiave] >= m.su){ fatte[f] = true; r.missioni.push(m.id); }
          });
        }
        r.tot = r.gioca + r.vince + r.fiamma + r.missioni.length * CIELO.missioneStelle;
        return r;
      });
  }

function cieloStelle(games, extra){
    var s = extra || 0;
    cieloDettaglio(games).forEach(function(r){ s += r.tot; });
    return s;
  }

function percorsoStelle(tappe){
    var s = 0;
    for (var k in CIELO.percorso) if (tappe && tappe[k] === "fatta") s += CIELO.percorso[k];
    return s;
  }

function cieloStato(games, oraIso, extra){
    var d = cieloDettaglio(games), stelle = extra || 0, cap = 0, base = 0, ult = d[d.length - 1], oggi = cieloGiorno(xpDayKey(oraIso || new Date().toISOString()));
    d.forEach(function(r){ stelle += r.tot; });
    while (cap < CIELO.capitoli.length && stelle >= base + CIELO.capitoli[cap].stelle){ base += CIELO.capitoli[cap].stelle; cap++; }
    var st = { stelle: stelle, capitolo: cap, nelCapitolo: stelle - base, serve: cap < CIELO.capitoli.length ? CIELO.capitoli[cap].stelle : 0,
      fiamma: 0, oggi: false, grazia: false, dettaglio: d };
    if (ult){
      var diff = oggi - cieloGiorno(ult.g.day);
      if (diff <= 1){ st.fiamma = ult.serie; st.oggi = diff === 0; }
      else if (diff === 2 && oggi - 1 - ult.ultimaGrazia >= 7){ st.fiamma = ult.serie; st.grazia = true; }
    }
    st.prossimo = fiammaBonus(st.fiamma + 1); // fiamma in più al prossimo giorno di gioco
    return st;
  }

function premiMeritati(premi, games, beta, extra){
    var mesi = {}, stelle = null;
    games.forEach(function(g){ var m = g.day.slice(0, 7); (mesi[m] = mesi[m] || []).push(g); });
    var punti = Object.keys(mesi).map(function(m){ return [m, xpFromGames(mesi[m]).xp]; });
    return premi.filter(function(p){
      if (p.stato !== "anteprima") return false;
      if (p.benvenuto) return false;   // il regalo della prima partita guidata lo dà premio_benvenuto(), non le partite
      if (p.prezzo) return false;      // le skin del negozio si prendono spendendo stelle (negozio_compra)
      if (p.stelle){ if (stelle === null) stelle = cieloStelle(games, extra); return stelle >= p.stelle; }
      if (!p.punti) return beta;
      var nato = xpDayKey(p.creato_il).slice(0, 7);
      return punti.some(function(x){ return x[0] >= nato && x[1] >= p.punti; });
    }).map(function(p){ return p.id; });
  }

function premiDelDeck(deck){
    var out = [];
    (deck || []).forEach(function(b){ if (b) [b.lama, b.ratchet, b.punta].forEach(function(id){ if (/^x-/.test(id || "") && out.indexOf(id) < 0) out.push(id); }); });
    return out;
  }

var COMBO_MIN, COMBO_MAX, BEY_W_MIN, BEY_W_MAX, COMBO_NORM_MIN, COMBO_NORM_MAX;

function ricalcolaLimiti(){
    COMBO_MIN = Infinity; COMBO_MAX = -Infinity; BEY_W_MIN = Infinity; BEY_W_MAX = -Infinity;
    PARTS.lame.forEach(function(l){
      PARTS.ratchet.forEach(function(r){
        PARTS.punte.forEach(function(p){
          var bey = { lama: l.id, ratchet: r.id, punta: p.id };
          var c = beyComboBase(bey), w = beyStats(bey).weight;
          if (c < COMBO_MIN) COMBO_MIN = c;
          if (c > COMBO_MAX) COMBO_MAX = c;
          if (w < BEY_W_MIN) BEY_W_MIN = w;
          if (w > BEY_W_MAX) BEY_W_MAX = w;
        });
      });
    });
    COMBO_NORM_MIN = COMBO_MIN * 0.90; COMBO_NORM_MAX = COMBO_MAX * 1.15;
  }

var PARTS_BASE = JSON.parse(JSON.stringify(PARTS));
ricalcolaLimiti();

export { PARTS, TYPES, beyStats, validateDeck, capitanaManca, unwrapDeck, computeDeckBattle, onlineBeyForBattle, randomLuck, scoreLaunch, validLega, validTattica, tatticaUrti, tatticaModifier, PARTS_BASE, POTERI, pezzoDaPremio, caricaPezziExtra, potereMod, valoreValido, applicaValori, xpLevelInfo, gamesOfPlayer, xpFromGames, xpDettaglio, premiMeritati, premiDelDeck, CIELO, cieloDettaglio, cieloStelle, percorsoStelle, cieloStato, missioniGiorno, missioniStato, REGOLE, regolaDi, deckDopoVeto };
