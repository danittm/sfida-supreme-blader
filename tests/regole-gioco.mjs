// Uso: node --test tests/regole-gioco.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import * as motore from "../supabase/functions/_shared/motore.js";
import { partiteDelTurno } from "../supabase/functions/_shared/torneo.js";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const codiceMotore = await readFile(new URL("../supabase/functions/_shared/motore.js", import.meta.url), "utf8");
const { deckFinish } = await import("data:text/javascript;base64," +
  Buffer.from(codiceMotore + "\nexport { deckFinish };").toString("base64"));
const estrai = (inizio, fine) => {
  const a = html.indexOf(inizio), b = html.indexOf(fine, a);
  assert.ok(a >= 0 && b > a, `Funzione non trovata: ${inizio}`);
  return html.slice(a, b);
};
const combo = {
  attacco: { lama: "squalo", ratchet: "9-80", punta: "flat" },
  difesa: { lama: "cavaliere", ratchet: "4-60", punta: "needle" },
  resistenza: { lama: "mago", ratchet: "3-60", punta: "ball" }
};

test("torneo: svizzera a 4, eliminazione, finale e terzo posto a 7", () => {
  const giocatori = ["a", "b", "c", "d"].map((id) =>
    ({ profile_id: id, display_name: id, wins: 0, battle_points: 0 }));
  const svizzera = partiteDelTurno({ status: "svizzera", current_round: 1 }, giocatori, []);
  assert.equal(svizzera.length, 2);
  assert.ok(svizzera.every((p) => p.phase === "svizzera" && p.target === 4));
  const semifinali = partiteDelTurno({ status: "finale", current_round: 1, cut_size: 4 }, giocatori, []);
  assert.equal(semifinali.length, 2);
  assert.ok(semifinali.every((p) => p.phase === "eliminazione" && p.target === 7));
  const finite = semifinali.map((p) => ({ ...p, winner: p.player_a }));
  const finali = partiteDelTurno({ status: "finale", current_round: 2, cut_size: 4 }, giocatori, finite);
  assert.deepEqual(finali.map((p) => [p.phase, p.target]), [["terzo", 7], ["finale", 7]]);
});

test("finish: Spin 1, Over 2, Burst 2 e Xtreme 3", () => {
  const a = combo.attacco, d = combo.difesa;
  for (const [delta, vincente, perdente, lancio, tipo, punti] of [
    [0, a, d, 100, "spin", 1],
    [10, d, a, 50, "over", 2],
    [10, a, { lama: "squalo", ratchet: "3-60", punta: "flat" }, 50, "burst", 2],
    [22, a, d, 80, "xtreme", 3]
  ]) {
    const r = deckFinish(0, delta, vincente, perdente, lancio, { dir: "dritto" }, null);
    assert.deepEqual([r.type, r.pts], [tipo, punti]);
  }
});

test("Lega: modificatori finali per tutti i tipi e per entrambi i giocatori", () => {
  const batte = { attacco: "resistenza", difesa: "attacco", resistenza: "difesa" };
  for (const lega of Object.keys(combo)) {
    for (const dom of Object.keys(combo)) {
      const effetto = dom === lega ? 4 : batte[lega] === dom ? 2 : -3;
      const bey = combo[dom];
      assert.equal(motore.beyStats(bey).dom, dom);
      const base = motore.computeDeckBattle(bey, bey, 50, 50, 0, 0);
      const a = motore.computeDeckBattle(bey, bey, 50, 50, 0, 0, lega, null);
      const b = motore.computeDeckBattle(bey, bey, 50, 50, 0, 0, null, lega);
      assert.equal(base.probA, 50);
      assert.equal(a.probA, 50 + effetto);
      assert.equal(b.probA, 50 - effetto);
      assert.ok(Math.abs((a.pA + a.pB) - (base.pA + base.pB)) <= 0.11);
    }
  }
});

test("Lega: probabilità limitata fra 2% e 98% dopo tutti i calcoli", () => {
  const bey = combo.attacco;
  const base = motore.computeDeckBattle(bey, bey, 50, 50, 0, 0);
  const alto = motore.computeDeckBattle(bey, bey, 50, 50, 0, 0, "attacco", null, null, null, 1, 0);
  const basso = motore.computeDeckBattle(bey, bey, 50, 50, 0, 0, null, "attacco", null, null, 0, 1);
  assert.equal(alto.probA, 98);
  assert.equal(basso.probA, 2);
  assert.ok(Math.abs(alto.pA + alto.pB - base.pA - base.pB) <= 0.11);
  assert.ok(Math.abs(basso.pA + basso.pB - base.pA - base.pB) <= 0.11);
});

test("deck: salvataggio attivo e dati incompleti conservati", () => {
  const incompleto = [{ ...combo.attacco, punta: null }, combo.difesa, combo.resistenza];
  let salvato;
  const bottone = { disabled: true };
  const elementi = { "btn-deck-save": bottone, "deck-title": {}, "deck-beys": { appendChild() {} }, "deck-summary": {} };
  const contesto = {
    deckEdit: { deck: incompleto, lega: "attacco", onSave: (d) => { salvato = d; } },
    $: (id) => elementi[id], document: { createElement: () => ({ style: {} }) },
    tabAggiorna() {}, renderLegaPicker() {}, onlMsg() {}, comboReadyFlags: () => [],
    renderOverviewCard: () => ({}), deckReadyCount: () => 2, tone() {},
    cloneDeck: (d) => d.map((b) => ({ ...b })), validLega: motore.validLega, capitanaManca: motore.capitanaManca
  };
  vm.createContext(contesto);
  vm.runInContext(estrai("  function renderDeckBuilder(){", '  $("btn-deck-save").addEventListener'), contesto);
  contesto.renderDeckBuilder();
  assert.equal(bottone.disabled, false);
  contesto.saveDeckEdit();
  assert.equal(salvato[0].punta, null);
  assert.equal(salvato.lega, "attacco");
  assert.ok(motore.validateDeck(salvato));
});

test("capitana: nell'editor si salva sempre, ma quando si sta per giocare la trottola del proprio popolo serve", () => {
  const senza = [combo.difesa, combo.resistenza, { lama: "unicorno", ratchet: "5-70", punta: "orb" }];
  let salvati = 0, messaggio = "";
  const contesto = { onlMsg: (_id, t) => { messaggio = t; }, tone() {}, validLega: motore.validLega, capitanaManca: motore.capitanaManca,
    capitanaTesto: (l) => "manca " + l, cloneDeck: (d) => d.map((b) => ({ ...b })) };
  vm.createContext(contesto);
  vm.runInContext(estrai("  function saveDeckEdit(){", '  $("btn-deck-save").addEventListener'), contesto);
  contesto.deckEdit = { deck: senza, lega: "attacco", obbligo: true, onSave: () => salvati++ };
  contesto.saveDeckEdit();
  assert.equal(salvati, 0); assert.equal(messaggio, "manca attacco");
  contesto.deckEdit = { deck: senza, lega: "attacco", onSave: () => salvati++ };
  contesto.saveDeckEdit();
  assert.equal(salvati, 1);
});

test("deck: i dati incompleti vengono salvati nell'account e nel dispositivo", async () => {
  const incompleto = [{ ...combo.attacco, punta: null }, combo.difesa, combo.resistenza];
  let locale, remoto;
  const contesto = {
    cloneDeck: (d) => d.map((b) => ({ ...b })), validLega: motore.validLega,
    pendingLega: () => null, deckStorageSet: (_k, d) => { locale = d; },
    syncMyDeckFromProfile() {}, wrapDeck: (d) => ({ combos: d }),
    sbProfile: {}, sbUser: { id: "io" }, pcDati: null, onlMsg() {},
    sb: { from: (tab) => {
      assert.equal(tab, "profiles");
      return { update: (riga) => ({ eq: async (campo, id) => {
        assert.equal(campo, "id"); assert.equal(id, "io"); remoto = riga.deck;
        return { error: null };
      } }) };
    } }
  };
  vm.createContext(contesto);
  vm.runInContext(estrai("  async function saveMyDeck(deck){", "  /* Controllo del deck"), contesto);
  await contesto.saveMyDeck(incompleto);
  assert.equal(locale[0].punta, null);
  assert.equal(remoto.combos[0].punta, null);
  assert.equal(contesto.sbProfile.deck.combos[0].punta, null);
});

test("deck: all'inizio della partita il deck incompleto blocca la prosecuzione", async () => {
  const incompleto = [{ ...combo.attacco, punta: null }, combo.difesa, combo.resistenza];
  let editor, pronti = 0, messaggio = "";
  const contesto = {
    myDeck: incompleto, validateDeck: motore.validateDeck, capitanaManca: motore.capitanaManca,
    deckPronto: (d) => !!d && !motore.validateDeck(d) && !motore.capitanaManca(d),
    openDeckBuilder: (opts) => { editor = opts; },
    onlMsg: (_id, testo) => { messaggio = testo; },
    saveMyDeck: async (d) => { contesto.myDeck = d; }
  };
  vm.createContext(contesto);
  vm.runInContext(estrai("  function deckGate(opts){", "  function requireDeck(next){"), contesto);
  assert.equal(contesto.deckGate({ ready: () => pronti++ }), false);
  assert.match(messaggio, /non è completo/);
  editor.onSave(incompleto);
  await Promise.resolve();
  assert.equal(pronti, 0);
  editor.onSave([combo.attacco, combo.difesa, combo.resistenza]);
  await Promise.resolve();
  assert.equal(pronti, 1);
  assert.equal(contesto.deckGate({}), true);
});

const partita = (id, giorno, vinta = true) => ({
  id, created_at: `${giorno}T10:00:00Z`, challenger_id: "io", opponent_id: "altro",
  score_a: vinta ? 4 : 0, score_b: vinta ? 0 : 4, target: 4,
  winner: vinta ? "io" : "altro"
});

test("XP: tetto di 10 partite per giorno italiano, tra duelli e tornei", () => {
  const duelli = Array.from({ length: 5 }, (_, i) => partita(`d${i}`, "2027-01-05"));
  const incontri = Array.from({ length: 6 }, (_, i) => {
    const p = partita(`m${i}`, "2027-01-05");
    return { ...p, player_a: p.challenger_id, player_b: p.opponent_id };
  });
  const domani = partita("domani", "2027-01-06");
  const games = motore.gamesOfPlayer([...duelli, domani], incontri, "io");
  const dettagli = motore.xpDettaglio(games);
  assert.equal(dettagli.filter((r) => r.g.day === "2027-01-05" && r.tot > 0).length, 10);
  assert.equal(dettagli.filter((r) => r.tetto && r.tot === 0).length, 1);
  assert.ok(dettagli.find((r) => r.g.id === "domani").tot > 0);
});

test("XP: il caricamento considera solo duelli e tornei online completati", async () => {
  const duello = { ...partita("d", "2027-01-05"), status: "finito" };
  const torneo = { ...partita("t", "2027-01-05"), player_a: "io", player_b: "altro", status: "finito" };
  const dati = {
    duels: [duello, { ...duello, id: "in-corso", status: "in_corso" }],
    matches: [torneo, { ...torneo, id: "in-attesa", status: "pending" }],
    computer: [{ ...duello, id: "computer" }]
  };
  const richieste = [];
  const contesto = {
    sb: { from: (tab) => {
      richieste.push(tab);
      let stato;
      const q = {
        select() { return q; }, eq(campo, valore) { assert.equal(campo, "status"); stato = valore; return q; },
        or() { return q; }, order() { return q; },
        async range() { return { data: (dati[tab] || []).filter((p) => p.status === stato) }; },
        async in() { return { data: [] }; }
      };
      return q;
    } }
  };
  vm.createContext(contesto);
  vm.runInContext(estrai("  async function fetchFinishedGames(ids){", "  /* Barra del Livello"), contesto);
  const raccolta = await contesto.fetchFinishedGames(["io"]);
  const games = motore.gamesOfPlayer(raccolta.duels, raccolta.matches, "io");
  assert.deepEqual(Array.from(games, (g) => g.id), ["d", "t"]);
  assert.deepEqual(richieste, ["duels", "matches", "xp_correzioni"]);
});

test("livello: la soglia è raggiunta soltanto con gli XP necessari", () => {
  assert.equal(motore.xpLevelInfo(0).level, 1);
  assert.equal(motore.xpLevelInfo(49).level, 1);
  assert.equal(motore.xpLevelInfo(50).level, 2);
});

test("XP: nessun punto senza battle vinte", () => {
  const persa = partita("persa", "2027-01-05", false);
  persa.battles = Array.from({ length: 4 }, () => ({ winner: "altro", finish: { pts: 1 } }));
  const games = motore.gamesOfPlayer([persa], [], "io");
  assert.equal(motore.xpFromGames(games).xp, 0, "una partita senza battle vinte non deve dare XP");
});

test("XP: le battle vinte incidono anche se la partita è persa", () => {
  const nessuna = partita("nessuna", "2027-01-05", false);
  nessuna.battles = Array.from({ length: 4 }, () => ({ winner: "altro", finish: { pts: 1 } }));
  const vinta = { ...nessuna, id: "una", score_a: 1, battles: [
    { winner: "io", finish: { pts: 1 } }, ...nessuna.battles
  ] };
  const xp = (p) => motore.xpFromGames(motore.gamesOfPlayer([p], [], "io")).xp;
  assert.ok(xp(vinta) > xp(nessuna), `una battle vinta deve dare più XP: ${xp(vinta)} contro ${xp(nessuna)}`);
});
