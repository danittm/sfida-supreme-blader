-- Abitudini dell'avversario (Fase 2, sì di Daniele del 19/12/2026).
-- Solo totali delle sue ultime 20 partite FINITE (duelli e tornei, niente partite a tavolino senza battle):
-- mai le partite una per una, mai ordini o lanci di partite in corso. Con meno di 5 partite: {"partite": n} e basta.
-- Le battle delle partite finite sono già leggibili da chi ha l'accesso (RLS di duels e matches): la funzione gira con
-- i diritti di chi chiama (security invoker), quindi non apre niente di nuovo.

create or replace function public.abitudini(p_chi uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  with partite as (
    select * from (
      select id, created_at, battles, case when challenger_id = p_chi then 'a' else 'b' end as lato
        from duels where status = 'finito' and (challenger_id = p_chi or opponent_id = p_chi) and jsonb_array_length(battles) > 0
      union all
      select id, created_at, battles, case when player_a = p_chi then 'a' else 'b' end
        from matches where status = 'finito' and (player_a = p_chi or player_b = p_chi) and jsonb_array_length(battles) > 0
    ) x order by created_at desc limit 20
  ), battle as (
    select p.id, p.lato, (b.value->>'n')::int as n,
           b.value->('bey_' || p.lato) as bey, b.value->('launch_' || p.lato) as lancio,
           b.value->>'winner' = p_chi::text as vinta, b.value->'finish'->>'type' as finale
      from partite p, jsonb_array_elements(p.battles) b
  ), conta as (select count(*)::int as partite from partite)
  select case when (select partite from conta) < 5 then jsonb_build_object('partite', (select partite from conta)) else
    jsonb_build_object(
      'partite', (select partite from conta),
      'battle', (select count(*) from battle),
      -- combo della prima battle di ogni partita (il tipo lo calcola il sito con il motore)
      'aperture', (select coalesce(jsonb_agg(jsonb_build_object('bey', bey, 'volte', volte) order by volte desc), '[]')
                     from (select bey, count(*) as volte from battle where n = 1 and bey ? 'lama' group by bey) a),
      'combo', (select jsonb_build_object('bey', bey, 'volte', count(*)) from battle where bey ? 'lama'
                  group by bey order by count(*) desc limit 1),
      'tattica', (select jsonb_build_object('incl', lancio->>'incl', 'dir', lancio->>'dir', 'volte', count(*)) from battle
                    where lancio ? 'incl' group by lancio->>'incl', lancio->>'dir' order by count(*) desc limit 1),
      'lancio', (select jsonb_build_object('media', round(avg((lancio->>'accuracy')::numeric)),
                   'perfetti', count(*) filter (where (lancio->>'perfect')::boolean), 'lanci', count(*))
                   from battle where lancio ? 'accuracy'),
      'finale', (select jsonb_build_object('tipo', finale, 'volte', count(*)) from battle where vinta and finale is not null
                   group by finale order by count(*) desc limit 1)
    ) end
$$;
revoke all on function public.abitudini(uuid) from public, anon;
grant execute on function public.abitudini(uuid) to authenticated, service_role;
