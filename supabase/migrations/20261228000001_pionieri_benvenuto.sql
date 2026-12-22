-- Pioniere della beta: i regali di benvenuto (Prima Scintilla della prima partita guidata, Nebulosa Aurora del Percorso)
-- e le skin del negozio (premi.prezzo) non hanno né punti né stelle come il regalo della beta, ma non fanno diventare pionieri. Trovato da Claude il 23/12/2026
-- nella verifica di coerenza: senza questa riga chiunque finisse la prima partita guidata o comprasse una skin nel negozio risultava «☄️ Pioniere della beta».
create or replace function public.pionieri()
returns setof uuid language sql stable security definer set search_path = public as $$
  with inizio as (select da from stagione where id = 1)
  select p.id from profiles p
  where not p.eliminato
    and not exists (select 1 from bot b where b.profile_id = p.id)
    and (
      exists (select 1 from premi_presi pp join premi pr on pr.id = pp.premio_id and pr.punti is null and pr.stelle is null and pr.prezzo is null and not pr.benvenuto
              where pp.profile_id = p.id)
      or exists (select 1 from duels d, inizio i where d.status = 'finito' and not d.a_tavolino
                   and d.challenger_id is not null and d.opponent_id is not null
                   and p.id in (d.challenger_id, d.opponent_id) and d.created_at < i.da)
      or exists (select 1 from matches m, inizio i where m.status = 'finito' and not m.a_tavolino
                   and m.player_a is not null and m.player_b is not null
                   and p.id in (m.player_a, m.player_b) and m.created_at < i.da)
    );
$$;
revoke all on function public.pionieri() from public, anon;
grant execute on function public.pionieri() to authenticated;
