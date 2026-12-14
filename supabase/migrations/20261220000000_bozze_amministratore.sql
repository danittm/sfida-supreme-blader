-- Chi gestisce il gioco vede nel gioco anche i premi in bozza, per provarli
-- contro il computer prima di pubblicarli. Gli altri vedono solo l'anteprima.
create or replace function public.sono_amministratore()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from amministratori where id = auth.uid());
$$;
revoke all on function public.sono_amministratore() from public, anon;
grant execute on function public.sono_amministratore() to authenticated;
drop policy "premi in anteprima" on public.premi;
create policy "premi in anteprima" on public.premi for select to authenticated
  using (stato = 'anteprima' or (select public.sono_amministratore()));
