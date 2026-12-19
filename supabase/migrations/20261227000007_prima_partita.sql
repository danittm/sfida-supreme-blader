-- Prima partita guidata (Fase 2, sì di Daniele del 19/12/2026): chi vince la partita guidata contro il computer riceve la
-- skin «Prima Scintilla» (Lama Meteora, solo aspetto). Da ospite il premio aspetta sul telefono; quando c'è l'account lo dà
-- questa funzione, una volta sola per account. La vittoria guidata si gioca sul telefono e il server non la può verificare:
-- per questo è un regalo di benvenuto che chiunque abbia un account può ricevere una volta, niente di più.

alter table public.premi add column if not exists benvenuto boolean not null default false;
insert into public.premi (id, tipo, kind, base, nome, immagine, stato, benvenuto)
  values ('x-prima-scintilla', 'skin', 'lame', 'hells', 'Prima Scintilla', 'assets/premio-prima-scintilla.jpg', 'anteprima', true)
  on conflict (id) do nothing;

create or replace function public.premio_benvenuto()
returns boolean language plpgsql security definer set search_path = public as $$
declare io uuid := auth.uid(); p text;
begin
  if io is null or not exists (select 1 from profiles where id = io) then return false; end if;
  select id into p from premi where benvenuto and stato = 'anteprima' order by creato_il limit 1;
  if p is null then return false; end if;
  insert into premi_presi (profile_id, premio_id) values (io, p) on conflict do nothing;
  return true;
end $$;
revoke all on function public.premio_benvenuto() from public, anon;
grant execute on function public.premio_benvenuto() to authenticated;
