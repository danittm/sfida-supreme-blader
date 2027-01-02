// Prova delle missioni del giorno nel motore (copia del server, uguale a quella del sito:
// lo garantisce estrai_motore.py --check). Non tocca alcun database.
// Uso: node supabase/tests/missioni.mjs
import * as M from "../functions/_shared/motore.js";

let pass = 0, fail = 0;
const ok = (nome, cond, extra = "") => { if (cond) { pass++; console.log("PASS " + nome); } else { fail++; console.log("FAIL " + nome + (extra ? " — " + JSON.stringify(extra) : "")); } };
// Una partita finita alle 12 (ora di Greenwich) del giorno dato: stesso giorno anche in Italia
let n = 0;
const g = (day, won, mine, opp, altro = "b") => ({ day, won, mine, opp, target: 4, altro, id: "p" + (++n), at: day + "T12:00:" + String(n % 60).padStart(2, "0") + "Z" });
const ids = (day) => M.missioniGiorno(day).map((m) => m.id);
const tot = (games) => M.cieloStelle(games);

// 1. Tre missioni diverse al giorno, uguali per tutti, e ogni giorno almeno una che si fa anche perdendo
const giorni = Array.from({ length: 12 }, (_, i) => "2026-12-" + String(15 + i)); // prima della missione del popolo (CIELO.popoloDal), provata in capitana.mjs
ok("tre missioni diverse ogni giorno", giorni.every((d) => new Set(ids(d)).size === 3));
ok("stesso giorno, stesse missioni", ids("2027-01-05").join() === ids("2027-01-05").join());
ok("il giorno dopo cambiano", ids("2027-01-05").join() !== ids("2027-01-06").join());
const senzaVincere = ["gioca2", "tre", "diversi"];
ok("ogni giorno almeno una missione anche per chi perde", giorni.every((d) => ids(d).some((i) => senzaVincere.includes(i))), giorni.map(ids));
ok("in 6 giorni escono tutte", new Set(giorni.slice(0, 6).flatMap(ids)).size === 6);

// 2. Una stella per missione, una volta sola, sulla partita che la completa
const D = giorni.find((d) => ids(d).join() === "gioca2,vinci1,netta"), D2 = giorni.find((d) => ids(d).includes("diversi") && ids(d).includes("vinci2"));
ok("giorni di prova trovati", !!D && !!D2, giorni.map(ids));
let d = M.cieloDettaglio([g(D, true, 4, 0)]);
ok("vittoria 4-0: «vinci» e «netta» fatte, 1+1+2 stelle", d[0].missioni.sort().join() === "netta,vinci1" && d[0].tot === 4, d[0]);
d = M.cieloDettaglio([g(D, true, 4, 0), g(D, false, 2, 4)]);
ok("seconda partita: arriva «gioca 2»", d[1].missioni.join() === "gioca2" && d[1].tot === 2, d[1]);
d = M.cieloDettaglio([g(D, true, 4, 0), g(D, false, 2, 4), g(D, true, 4, 1)]);
ok("missione fatta non si ripete", d[2].missioni.length === 0 && d[2].tot === 2, d[2]);
ok("al massimo 3 stelle di missioni al giorno", d.reduce((s, r) => s + r.missioni.length, 0) === 3);
ok("una sconfitta 3-4 non fa «vinci»", M.cieloDettaglio([g(D, false, 3, 4)])[0].missioni.length === 0);

// 3. Fuori dal tetto di 6 stelle, ma non oltre la terza partita con la stessa persona
const tante = [0, 1, 2, 3, 4].map((i) => g(D, true, 4, 0, "x" + i));
ok("tetto di 6 dalle partite + 3 missioni = 9", tot(tante) === 9, tot(tante));
const stessa = [g(D2, false, 0, 4), g(D2, false, 0, 4), g(D2, false, 0, 4), g(D2, true, 4, 0), g(D2, true, 4, 0)];
ok("dalla quarta partita con la stessa persona niente missioni", M.cieloDettaglio(stessa).every((r) => r.missioni.length === 0) && tot(stessa) === 3, M.cieloDettaglio(stessa).map((r) => r.tot));
d = M.cieloDettaglio([g(D2, false, 1, 4, "b"), g(D2, false, 1, 4, "c")]);
ok("due Custodi diversi", d[1].missioni.join() === "diversi", d[1]);

// 4. Le missioni di oggi con l'avanzamento
let s = M.missioniStato([g(D, false, 1, 4)], D + "T18:00:00Z");
ok("stato: 1 su 2 partite, niente fatto", s.length === 3 && s[0].n === 1 && s[0].su === 2 && s.every((m) => !m.fatta), s);
s = M.missioniStato([g(D, true, 4, 1), g(D, false, 1, 4)], D + "T18:00:00Z");
ok("stato: tutte e tre fatte", s.every((m) => m.fatta && m.n === m.su), s);
ok("stato: le partite di ieri non contano oggi", M.missioniStato([g(D, true, 4, 0)], D2 + "T18:00:00Z").every((m) => !m.fatta && m.n === 0));

// 5. Il resto del cielo non cambia: Fiamma e capitoli
const st = M.cieloStato([g("2027-01-05", false, 0, 4, "q"), g("2027-01-06", false, 0, 4, "q")], "2027-01-06T20:00:00Z");
ok("Fiamma invariata", st.fiamma === 2 && st.oggi === true, st.fiamma);
ok("le stelle del riepilogo comprendono le missioni", st.stelle === st.dettaglio.reduce((x, r) => x + r.tot, 0));

console.log(`${pass} passati, ${fail} falliti`);
process.exit(fail ? 1 : 0);
