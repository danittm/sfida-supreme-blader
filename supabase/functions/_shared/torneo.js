// Regole dei tornei: formato, classifica e accoppiamenti. Funzioni pure, senza
// database: le usa la funzione "torneo" e le prova supabase/tests/torneo-regole.mjs.
// Sono le stesse regole che prima stavano nel browser dell'organizzatore.

export function formato(n) {
  if (n <= 8) return { rounds: 3, cut: 4 };
  if (n <= 16) return { rounds: 4, cut: 8 };
  return { rounds: 5, cut: 16 };
}
const coppia = (a, b) => (a < b ? a + "|" + b : b + "|" + a);

export function buchholz(pid, players, matches) {
  const avv = new Set();
  for (const m of matches) {
    if (m.phase !== "svizzera" || m.status !== "finito" || !m.player_b) continue;
    if (m.player_a === pid) avv.add(m.player_b);
    if (m.player_b === pid) avv.add(m.player_a);
  }
  let s = 0;
  for (const o of avv) s += players.find((p) => p.profile_id === o)?.wins ?? 0;
  return s;
}
export function classifica(players, matches) {
  const bh = new Map(players.map((p) => [p.profile_id, buchholz(p.profile_id, players, matches)]));
  return players.slice().sort((a, b) =>
    b.wins - a.wins || bh.get(b.profile_id) - bh.get(a.profile_id) || b.battle_points - a.battle_points ||
    String(a.display_name).localeCompare(String(b.display_name)));
}
export function turnoSvizzera(players, matches, round) {
  const pool = classifica(players, matches).map((p) => p.profile_id);
  const out = [];
  if (pool.length % 2 === 1) {
    const riposi = new Set(matches.filter((m) => m.phase === "svizzera" && !m.player_b).map((m) => m.player_a));
    let chi = null;
    for (let k = pool.length - 1; k >= 0; k--) if (!riposi.has(pool[k])) { chi = pool[k]; break; }
    if (!chi) chi = pool[pool.length - 1];
    pool.splice(pool.indexOf(chi), 1);
    out.push({ phase: "svizzera", round, player_a: chi, player_b: null, target: 4 });
  }
  const giocate = new Set(matches.filter((m) => m.player_b).map((m) => coppia(m.player_a, m.player_b)));
  while (pool.length >= 2) {
    const a = pool.shift();
    let bi = pool.findIndex((x) => !giocate.has(coppia(a, x)));
    if (bi < 0) bi = 0;
    out.push({ phase: "svizzera", round, player_a: a, player_b: pool.splice(bi, 1)[0], target: 4 });
  }
  return out;
}
const semina = (ids) => ids.slice(0, ids.length / 2).map((a, i) => [a, ids[ids.length - 1 - i]]);
const ko = (phase, round, [a, b]) => ({ phase, round, player_a: a, player_b: b, target: 7 });

// Partite da creare per il turno in cui si trova ORA il torneo.
export function partiteDelTurno(t, players, matches) {
  const r = t.current_round;
  if (t.status === "svizzera") return turnoSvizzera(players, matches, r);
  if (t.status !== "finale") return [];
  const giri = Math.max(1, Math.round(Math.log2(t.cut_size || 4)));
  if (r === 1) return semina(classifica(players, matches).slice(0, t.cut_size).map((p) => p.profile_id)).map((c) => ko("eliminazione", 1, c));
  const prima = matches.filter((m) => m.phase === "eliminazione" && m.round === r - 1);
  if (!prima.length || prima.some((m) => !m.winner || !m.player_b)) return [];
  // Testa di serie: posizione nel primo turno a eliminazione
  const serie = {};
  matches.filter((m) => m.phase === "eliminazione" && m.round === 1)
    .map((m) => [m.player_a, m.player_b]).forEach(([a, b], i) => { serie[a] = i; serie[b] = t.cut_size - 1 - i; });
  const per = (x, y) => (serie[x] ?? 99) - (serie[y] ?? 99);
  if (r < giri) return semina(prima.map((m) => m.winner).sort(per)).map((c) => ko("eliminazione", r, c));
  if (prima.length !== 2) return [];
  const perdenti = prima.map((m) => (m.winner === m.player_a ? m.player_b : m.player_a));
  return [ko("terzo", r, perdenti), ko("finale", r, prima.map((m) => m.winner))];
}
// Passo successivo quando tutte le partite del turno sono finite.
export function passoDopo(t) {
  const r = t.current_round;
  if (t.status === "svizzera") return r < t.swiss_rounds ? { status: "svizzera", current_round: r + 1 } : { status: "finale", current_round: 1 };
  const giri = Math.max(1, Math.round(Math.log2(t.cut_size || 4)));
  return r < giri ? { status: "finale", current_round: r + 1 } : { status: "finito", current_round: r };
}
// Chi passa se il tempo del turno è scaduto: punti, poi chi ha già fatto la sua
// parte, poi la classifica, poi chi si è iscritto prima.
export function aTavolino(m, players, matches) {
  if (m.score_a !== m.score_b) return m.score_a > m.score_b ? m.player_a : m.player_b;
  // Chi ha fatto di più nel turno: lancio, ordine, veto (partite a 7: veti {"a": true} finché non sono scoperti)
  const fatto = (mossa, ordini, lato) => {
    const g = Math.floor((m.battles || []).length / (m.con_veto ? 2 : 3));
    return mossa ? 3 : (ordini || [])[g] ? 2 : (m.con_veto && m.veti && m.veti[lato] != null) ? 1 : 0;
  };
  const fa = fatto(m.move_a, m.orders_a, "a"), fb = fatto(m.move_b, m.orders_b, "b");
  if (fa !== fb) return fa > fb ? m.player_a : m.player_b;
  const di = (id) => players.find((p) => p.profile_id === id) || { wins: 0, battle_points: 0, created_at: "9" };
  const a = di(m.player_a), b = di(m.player_b);
  const d = b.wins - a.wins || buchholz(m.player_b, players, matches) - buchholz(m.player_a, players, matches) ||
    b.battle_points - a.battle_points || (String(a.created_at) < String(b.created_at) ? -1 : 1);
  return d < 0 ? m.player_a : m.player_b;
}
