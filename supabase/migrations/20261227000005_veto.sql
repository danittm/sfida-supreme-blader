-- Veto nelle partite a 7 dei tornei (Fase 2, sì di Daniele del 19/12/2026).
-- Prima dell'ordine ciascuno vieta in segreto una combo dell'avversario (le combo nei tornei sono già visibili,
-- l'ordine no). Il veto lo tiene la funzione «gioca» in segreti_partita.veto; nella riga c'è solo il segno
-- «ha scelto» ({"a": true}) finché non hanno scelto tutti e due, poi i due veti scoperti insieme
-- ({"a": 1, "b": 0} = indice della combo dell'AVVERSARIO vietata). Poi si gioca con 2 combo a testa,
-- ordine di 2 e Reshuffle ogni 2 battle.
-- con_veto lo decide il database alla nascita della partita (solo partite di torneo a 7) e non cambia: le
-- partite a 7 già iniziate prima di questa migrazione restano senza veto.

alter table public.matches add column if not exists con_veto boolean not null default false;
alter table public.matches add column if not exists veti jsonb not null default '{}'::jsonb;
alter table public.segreti_partita add column if not exists veto integer check (veto between 0 and 2);

create or replace function public.veto_guardia()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.con_veto := coalesce(new.target, 4) >= 7;
    new.veti := '{}'::jsonb;
  else
    new.con_veto := old.con_veto;
    if dal_browser() then new.veti := old.veti; end if;
  end if;
  return new;
end $$;
revoke all on function public.veto_guardia() from public, anon, authenticated;
drop trigger if exists veto_guardia on public.matches;
create trigger veto_guardia before insert or update on public.matches for each row execute function public.veto_guardia();
