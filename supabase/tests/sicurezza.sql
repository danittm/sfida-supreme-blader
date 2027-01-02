-- Test di sicurezza (solo copia locale, dati finti).
-- Uso: docker exec -i supabase_db_SupremeBlader psql -U postgres -q -v ON_ERROR_STOP=0 < supabase/tests/sicurezza.sql
-- Ogni riga stampa PASS o FAIL. Tutto avviene in una transazione annullata alla fine.
\set QUIET on
begin;

-- Utenti finti: A = estraneo (attaccante), B e C = giocatori veri
insert into auth.users (id, email, aud, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001','a@test.local','authenticated','authenticated'),
  ('bbbbbbbb-0000-0000-0000-000000000002','b@test.local','authenticated','authenticated'),
  ('cccccccc-0000-0000-0000-000000000003','c@test.local','authenticated','authenticated');
insert into public.profiles (id, display_name, username) values
  ('aaaaaaaa-0000-0000-0000-000000000001','Attaccante','att'),
  ('bbbbbbbb-0000-0000-0000-000000000002','Bianca','bianca'),
  ('cccccccc-0000-0000-0000-000000000003','Ciro','ciro');
-- Dati privati di B (prima della correzione stanno in profiles, dopo in profiles_private)
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='eta') then
    execute $q$update public.profiles set eta = 11, citta = 'Ravenna' where id = 'bbbbbbbb-0000-0000-0000-000000000002'$q$;
  else
    execute $q$insert into public.profiles_private (id, fascia_eta, provincia) values ('bbbbbbbb-0000-0000-0000-000000000002', '10-13', 'Ravenna')$q$;
  end if;
end $$;
insert into public.tournaments (id, code, name, organizer, status) values
  ('11111111-0000-0000-0000-000000000001','T1','Torneo B','bbbbbbbb-0000-0000-0000-000000000002','svizzera'),
  ('11111111-0000-0000-0000-000000000002','T2','Torneo aperto','bbbbbbbb-0000-0000-0000-000000000002','iscrizione');
insert into public.tournament_players (id, tournament_id, profile_id, display_name) values
  ('22222222-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','Bianca'),
  ('22222222-0000-0000-0000-000000000002','11111111-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000003','Ciro');
insert into public.matches (id, tournament_id, player_a, player_b) values
  ('33333333-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','cccccccc-0000-0000-0000-000000000003');
insert into public.duels (id, challenger_id, opponent_id, challenger_name, opponent_name, challenger_username, opponent_username, status) values
  ('44444444-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','cccccccc-0000-0000-0000-000000000003','Bianca','Ciro','bianca','ciro','in_corso');
insert into public.clubs (id, name, owner_id) values
  ('55555555-0000-0000-0000-000000000001','Club B','bbbbbbbb-0000-0000-0000-000000000002');
insert into public.club_members (club_id, profile_id, role) values
  ('55555555-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','owner'),
  ('55555555-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000003','member');
insert into public.tournament_invites (id, tournament_id, inviter_id, invitee_id, invitee_username) values
  ('66666666-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','cccccccc-0000-0000-0000-000000000003','ciro');

create temp table esiti (n serial, nome text, ok boolean);
grant all on esiti to authenticated;
grant all on sequence esiti_n_seq to authenticated;

-- Prova un comando come utente "uid": ok = (righe toccate = atteso), un errore conta come 0 righe.
create or replace function pg_temp.prova(nome text, uid uuid, cmd text, atteso int) returns void
language plpgsql as $$
declare n int := 0;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  -- ogni prova viene annullata subito, così non influenza le successive
  begin
    execute cmd;
    get diagnostics n = row_count;
    raise exception '__annulla__';
  exception when others then
    if sqlerrm <> '__annulla__' then n := 0; end if;
  end;
  execute 'reset role';
  insert into esiti (nome, ok) values (nome, n = atteso);
end $$;

-- L'estraneo A NON deve poter toccare dati altrui
select pg_temp.prova('A non cambia il vincitore di un duello altrui', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$update public.duels set winner='aaaaaaaa-0000-0000-0000-000000000001', status='finito' where id='44444444-0000-0000-0000-000000000001'$$, 0);
select pg_temp.prova('A non cancella un duello altrui', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$delete from public.duels where id='44444444-0000-0000-0000-000000000001'$$, 0);
select pg_temp.prova('A non crea un duello a nome di B', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.duels (challenger_id, opponent_id, challenger_name, opponent_name, challenger_username, opponent_username) values ('bbbbbbbb-0000-0000-0000-000000000002','cccccccc-0000-0000-0000-000000000003','x','y','x','y')$$, 0);
select pg_temp.prova('A non cambia una partita di un torneo altrui', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$update public.matches set winner='bbbbbbbb-0000-0000-0000-000000000002', status='finito' where id='33333333-0000-0000-0000-000000000001'$$, 0);
select pg_temp.prova('A non aggiunge partite a un torneo altrui', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.matches (tournament_id, player_a, player_b) values ('11111111-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002')$$, 0);
select pg_temp.prova('A non cambia le vittorie in un torneo altrui', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$update public.tournament_players set wins=99 where id='22222222-0000-0000-0000-000000000001'$$, 0);
select pg_temp.prova('A non cambia lo stato di un torneo altrui', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$update public.tournaments set status='finito' where id='11111111-0000-0000-0000-000000000001'$$, 0);
select pg_temp.prova('A non entra in un torneo già iniziato', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.tournament_players (tournament_id, profile_id, display_name) values ('11111111-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','Att')$$, 0);
select pg_temp.prova('A non cancella un club altrui', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$delete from public.clubs where id='55555555-0000-0000-0000-000000000001'$$, 0);
select pg_temp.prova('A non rinomina un club altrui', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$update public.clubs set name='Hackerato' where id='55555555-0000-0000-0000-000000000001'$$, 0);
select pg_temp.prova('A non espelle membri da un club altrui', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$delete from public.club_members where club_id='55555555-0000-0000-0000-000000000001' and profile_id='cccccccc-0000-0000-0000-000000000003'$$, 0);
select pg_temp.prova('A non entra in un club senza invito', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.club_members (club_id, profile_id) values ('55555555-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001')$$, 0);
select pg_temp.prova('A non invita gente in un club non suo', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.club_invites (club_id, from_profile, to_profile) values ('55555555-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000003')$$, 0);
select pg_temp.prova('A non legge gli inviti di torneo altrui', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.tournament_invites$$, 0);
select pg_temp.prova('A non accetta/rifiuta inviti altrui', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$update public.tournament_invites set status='declined' where id='66666666-0000-0000-0000-000000000001'$$, 0);
select pg_temp.prova('A non legge età e comune di B (profili pubblici)', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select 1 from public.profiles where id='bbbbbbbb-0000-0000-0000-000000000002' and (eta is not null or citta is not null)$$, 0);
select pg_temp.prova('A non legge età e comune di B (dati privati)', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select 1 from public.profiles_private where id='bbbbbbbb-0000-0000-0000-000000000002'$$, 0);
select pg_temp.prova('A non legge le chiavi delle notifiche', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.push_config$$, 0);

-- I giocatori veri devono continuare a giocare
select pg_temp.prova('C aggiorna il proprio duello', 'cccccccc-0000-0000-0000-000000000003',
  $$update public.duels set move_b='{"launch":0.5}' where id='44444444-0000-0000-0000-000000000001'$$, 1);
select pg_temp.prova('C aggiorna una partita del suo torneo', 'cccccccc-0000-0000-0000-000000000003',
  $$update public.matches set move_b='{"launch":0.5}' where id='33333333-0000-0000-0000-000000000001'$$, 1);
select pg_temp.prova('C aggiorna le vittorie dell''avversario nel suo torneo', 'cccccccc-0000-0000-0000-000000000003',
  $$update public.tournament_players set wins=1 where id='22222222-0000-0000-0000-000000000001'$$, 1);
select pg_temp.prova('C fa avanzare il suo torneo', 'cccccccc-0000-0000-0000-000000000003',
  $$update public.tournaments set current_round=2 where id='11111111-0000-0000-0000-000000000001'$$, 1);
select pg_temp.prova('A si iscrive a un torneo aperto', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.tournament_players (tournament_id, profile_id, display_name) values ('11111111-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','Att')$$, 1);
select pg_temp.prova('A sfida B a suo nome', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.duels (challenger_id, opponent_id, challenger_name, opponent_name, challenger_username, opponent_username) values ('aaaaaaaa-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','Att','Bianca','att','bianca')$$, 1);
select pg_temp.prova('C legge l''invito ricevuto', 'cccccccc-0000-0000-0000-000000000003',
  $$select * from public.tournament_invites where invitee_id='cccccccc-0000-0000-0000-000000000003'$$, 1);
select pg_temp.prova('C accetta l''invito ricevuto', 'cccccccc-0000-0000-0000-000000000003',
  $$update public.tournament_invites set status='accepted' where id='66666666-0000-0000-0000-000000000001'$$, 1);
select pg_temp.prova('B rinomina il suo club', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$update public.clubs set name='Club Bianca' where id='55555555-0000-0000-0000-000000000001'$$, 1);
select pg_temp.prova('B invita A nel suo club', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$insert into public.club_invites (club_id, from_profile, to_profile) values ('55555555-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001')$$, 1);
-- invito vero creato dal proprietario (le prove sono annullate, questo no)
reset role;
insert into public.club_invites (club_id, from_profile, to_profile) values ('55555555-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001');
select pg_temp.prova('A entra nel club dopo l''invito', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.club_members (club_id, profile_id) values ('55555555-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001')$$, 1);
select pg_temp.prova('C esce dal club', 'cccccccc-0000-0000-0000-000000000003',
  $$delete from public.club_members where club_id='55555555-0000-0000-0000-000000000001' and profile_id='cccccccc-0000-0000-0000-000000000003'$$, 1);
select pg_temp.prova('B legge i propri dati privati', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$select 1 from public.profiles_private where id='bbbbbbbb-0000-0000-0000-000000000002'$$, 1);
select pg_temp.prova('B legge i nomi degli altri giocatori', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$select id, display_name, username, avatar, deck from public.profiles where id='cccccccc-0000-0000-0000-000000000003'$$, 1);

-- Online ora (uso_ora): i giocatori non leggono né scrivono, contano solo i segnali di uso_segna
select pg_temp.prova('A NON legge chi è online', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.uso_ora$$, 0);
select pg_temp.prova('A NON scrive in uso_ora', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.uso_ora (codice) values (gen_random_uuid())$$, 0);
select pg_temp.prova('A NON chiede il numero degli online', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select public.regia_online()$$, 0);
select pg_temp.prova('A segna il suo uso del gioco', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select public.uso_segna(gen_random_uuid(), 'abababab-0000-0000-0000-000000000001', '{"home": 30}', 'iPhone', false)$$, 1);
do $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', 'aaaaaaaa-0000-0000-0000-000000000001', 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.uso_segna(gen_random_uuid(), 'abababab-0000-0000-0000-000000000001', '{"home": 30}', 'iPhone', false);
  perform public.uso_segna(gen_random_uuid(), 'abababab-0000-0000-0000-000000000001', '{"sfide": 20}', 'iPhone', false); -- stesso telefono: conta una volta
  perform public.uso_segna(gen_random_uuid(), 'abababab-0000-0000-0000-000000000002', '{}', 'iPhone', false);           -- nessun secondo: non conta
  reset role;
end $$;
insert into public.uso_ora (codice, visto) values ('abababab-0000-0000-0000-000000000003', now() - interval '5 minutes');   -- vecchio: non conta
insert into esiti (nome, ok) select 'La Regia conta 1 telefono online', public.regia_online() = 1;
update public.uso_ora set visto = now() - interval '11 minutes' where codice = 'abababab-0000-0000-0000-000000000003';
do $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', 'aaaaaaaa-0000-0000-0000-000000000001', 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.uso_segna(gen_random_uuid(), 'abababab-0000-0000-0000-000000000001', '{"home": 30}', 'iPhone', false);
  reset role;
end $$;
insert into esiti (nome, ok) select 'Un segnale cancella quelli di oltre 10 minuti', not exists (select 1 from public.uso_ora where codice = 'abababab-0000-0000-0000-000000000003');

-- Distintivo Pioniere: tutti sanno CHI è pioniere, ma premi_presi resta privato
insert into public.premi_presi (profile_id, premio_id) values ('bbbbbbbb-0000-0000-0000-000000000002', 'x-cometa-pioniere');
select pg_temp.prova('A vede che B è pioniere', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.pionieri() where pionieri = 'bbbbbbbb-0000-0000-0000-000000000002'$$, 1);
select pg_temp.prova('A NON legge i premi presi da B', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.premi_presi where profile_id = 'bbbbbbbb-0000-0000-0000-000000000002'$$, 0);
insert into esiti (nome, ok) select 'Chi non è entrato NON chiede i pionieri',
  not has_function_privilege('anon', 'public.pionieri()', 'execute');

-- Assistenza: si manda soltanto, con segnala(); la legge solo la Regia (service_role)
select pg_temp.prova('B manda un messaggio all''Assistenza', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$select public.segnala('idea', 'Più arene, per favore', '4.0', 'iPhone')$$, 1);
insert into public.segnalazioni (profile_id, tipo, testo) values ('bbbbbbbb-0000-0000-0000-000000000002', 'gioco', 'Si blocca il lancio');
select pg_temp.prova('A NON legge i messaggi di B all''Assistenza', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.segnalazioni$$, 0);
select pg_temp.prova('B NON rilegge nemmeno i suoi messaggi dalla tabella', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$select * from public.segnalazioni$$, 0);
select pg_temp.prova('A NON scrive direttamente nella tabella', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.segnalazioni (profile_id, tipo, testo) values ('aaaaaaaa-0000-0000-0000-000000000001', 'altro', 'ciao a tutti')$$, 0);
select pg_temp.prova('A NON segna risolto il messaggio di B', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$update public.segnalazioni set risolta_il = now()$$, 0);
select pg_temp.prova('A NON cancella il messaggio di B', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$delete from public.segnalazioni$$, 0);
select pg_temp.prova('Un tipo inventato NON passa', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select public.segnala('spam', 'ciao a tutti', '4.0', 'iPhone')$$, 0);
insert into public.segnalazioni (profile_id, tipo, testo) select 'cccccccc-0000-0000-0000-000000000003', 'altro', 'prova ' || g from generate_series(1, 5) g;
select pg_temp.prova('Il sesto messaggio dello stesso giorno NON passa', 'cccccccc-0000-0000-0000-000000000003',
  $$select public.segnala('altro', 'ancora una prova', '4.0', 'iPhone')$$, 0);
insert into esiti (nome, ok) select 'Chi non è entrato NON manda messaggi all''Assistenza',
  not has_function_privilege('anon', 'public.segnala(text, text, text, text)', 'execute');

-- Riaccendi il cielo: il riepilogo si legge solo il proprio, non si scrive dal gioco; il totale comune sì
insert into public.cielo (profile_id, stelle, capitolo, fiamma) values ('bbbbbbbb-0000-0000-0000-000000000002', 12, 0, 3);
select pg_temp.prova('B legge il proprio cielo', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$select * from public.cielo where profile_id = 'bbbbbbbb-0000-0000-0000-000000000002'$$, 1);
select pg_temp.prova('A NON legge il cielo di B', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.cielo where profile_id = 'bbbbbbbb-0000-0000-0000-000000000002'$$, 0);
insert into esiti (nome, ok) select 'Nessun giocatore scrive il cielo',
  not has_table_privilege('authenticated', 'public.cielo', 'insert') and not has_table_privilege('authenticated', 'public.cielo', 'update') and not has_table_privilege('authenticated', 'public.cielo', 'delete');
select pg_temp.prova('A vede il totale comune', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.cielo_comune() where (cielo_comune->>'stelle')::int >= 12$$, 1);
insert into esiti (nome, ok) select 'Chi non è entrato NON vede il cielo',
  not has_function_privilege('anon', 'public.cielo_comune()', 'execute') and not has_table_privilege('anon', 'public.cielo', 'select');

-- Partita lampo: la coda la scrive solo il server; ognuno vede solo la sua riga; il duello lampo non si cambia dal browser
insert into public.coda_lampo (profile_id, deck) values ('bbbbbbbb-0000-0000-0000-000000000002', '{"combos":[]}');
select pg_temp.prova('B vede la propria riga nella coda lampo', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$select * from public.coda_lampo where profile_id = 'bbbbbbbb-0000-0000-0000-000000000002'$$, 1);
select pg_temp.prova('A NON vede la riga di B nella coda lampo', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.coda_lampo where profile_id = 'bbbbbbbb-0000-0000-0000-000000000002'$$, 0);
select pg_temp.prova('A NON entra in coda scrivendo la tabella', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.coda_lampo (profile_id, deck) values ('aaaaaaaa-0000-0000-0000-000000000001', '{}')$$, 0);
select pg_temp.prova('A NON toglie B dalla coda', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$delete from public.coda_lampo$$, 0);
insert into esiti (nome, ok) select 'Nessun giocatore accoppia da sé (lampo_accoppia)',
  not has_function_privilege('authenticated', 'public.lampo_accoppia(uuid)', 'execute') and not has_function_privilege('anon', 'public.lampo_accoppia(uuid)', 'execute');
insert into esiti (nome, ok) select 'Chi non è entrato NON vede la coda lampo', not has_table_privilege('anon', 'public.coda_lampo', 'select');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);
set local role authenticated;
update public.duels set lampo = true, a_tavolino = true, saltate_b = 9, scade_il = now() where id = '44444444-0000-0000-0000-000000000001';
reset role;
insert into esiti (nome, ok) select 'B (che partecipa) NON trasforma il duello in lampo, non lo mette a tavolino, non cambia le scadenze',
  not lampo and not a_tavolino and saltate_b = 0 and scade_il is null from public.duels where id = '44444444-0000-0000-0000-000000000001';

-- Reazioni in partita: le leggono solo i due giocatori, le scrive solo il server
insert into public.reazioni (duello_id, da, faccina) values ('44444444-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'fuoco');
select pg_temp.prova('C (che partecipa) vede la reazione di B', 'cccccccc-0000-0000-0000-000000000003',
  $$select * from public.reazioni where duello_id = '44444444-0000-0000-0000-000000000001'$$, 1);
select pg_temp.prova('A (estraneo) NON vede le reazioni del duello', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.reazioni where duello_id = '44444444-0000-0000-0000-000000000001'$$, 0);
select pg_temp.prova('B NON scrive la tabella delle reazioni (testo libero o limiti saltati)', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$insert into public.reazioni (duello_id, da, faccina) values ('44444444-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'wow')$$, 0);
select pg_temp.prova('C NON cancella le reazioni', 'cccccccc-0000-0000-0000-000000000003',
  $$delete from public.reazioni$$, 0);
insert into esiti (nome, ok) select 'Chi non è entrato NON vede le reazioni', not has_table_privilege('anon', 'public.reazioni', 'select');
insert into esiti (nome, ok) select 'Solo le 6 faccine fisse, anche dal server',
  (select count(*) from pg_constraint where conrelid = 'public.reazioni'::regclass and contype = 'c') = 1;

-- Obiettivo di club e sfide tra club: solo i membri dei club coinvolti; scrive solo il database
insert into public.clubs (id, name, owner_id) values ('55555555-0000-0000-0000-000000000002','Club Ciro','cccccccc-0000-0000-0000-000000000003');
insert into public.club_sfide (id, club_a, club_b, settimana) values
  ('77777777-0000-0000-0000-000000000001','55555555-0000-0000-0000-000000000002','55555555-0000-0000-0000-000000000001', public.settimana_inizio());
select pg_temp.prova('C (membro) vede l''obiettivo del suo club', 'cccccccc-0000-0000-0000-000000000003',
  $$select 1 where public.club_settimana('55555555-0000-0000-0000-000000000001') is not null$$, 1);
select pg_temp.prova('A (estraneo) NON vede l''obiettivo del club', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select 1 where public.club_settimana('55555555-0000-0000-0000-000000000001') is not null$$, 0);
select pg_temp.prova('B (club sfidato) vede la sfida', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$select * from public.club_sfide where id = '77777777-0000-0000-0000-000000000001'$$, 1);
select pg_temp.prova('A (estraneo) NON vede la sfida tra club', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.club_sfide$$, 0);
select pg_temp.prova('A NON scrive la tabella delle sfide', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.club_sfide (club_a, club_b, settimana) values ('55555555-0000-0000-0000-000000000001','55555555-0000-0000-0000-000000000002', now())$$, 0);
select pg_temp.prova('B NON cambia lo stato della sfida a mano', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$update public.club_sfide set stato = 'accettata'$$, 0);
select pg_temp.prova('A NON lancia una sfida a nome del club di B', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select public.club_sfida_lancia('55555555-0000-0000-0000-000000000001','55555555-0000-0000-0000-000000000002')$$, 0);
select pg_temp.prova('C (chi ha sfidato) NON accetta al posto del club sfidato', 'cccccccc-0000-0000-0000-000000000003',
  $$select public.club_sfida_rispondi('77777777-0000-0000-0000-000000000001', true)$$, 0);
insert into esiti (nome, ok) select 'Chi non è entrato NON usa le funzioni dei club',
  not has_function_privilege('anon', 'public.club_settimana(uuid)', 'execute') and not has_table_privilege('anon', 'public.club_sfide', 'select')
  and not has_function_privilege('authenticated', 'public.club_vittorie(uuid, timestamptz)', 'execute');

-- Settimane a regola speciale: la regola della partita la decide il database e non cambia
select pg_temp.prova('A NON decide la regola di una settimana', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$insert into public.regole_calendario (settimana, regola) values (now(), 'arena')$$, 0);
select pg_temp.prova('A NON legge il calendario delle regole', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.regole_calendario$$, 0);
select pg_temp.prova('C (che partecipa) legge la regola della settimana', 'cccccccc-0000-0000-0000-000000000003',
  $$select public.regola_settimana()$$, 1);
create temp table regola_prima as select regola from public.duels where id = '44444444-0000-0000-0000-000000000001';
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true) \g /dev/null
set local role authenticated;
update public.duels set regola = case when regola = 'muro' then 'arena' else 'muro' end where id = '44444444-0000-0000-0000-000000000001';
reset role;
insert into esiti (nome, ok) select 'B (che partecipa) NON cambia la regola del duello',
  (select regola from public.duels where id = '44444444-0000-0000-0000-000000000001') = (select regola from regola_prima);
insert into esiti (nome, ok) select 'Chi non è entrato NON tocca il calendario delle regole', not has_table_privilege('anon', 'public.regole_calendario', 'select');

-- Veto nelle partite a 7: lo tiene il server; chi gioca non scrive i veti e non toglie il veto
insert into public.matches (id, tournament_id, player_a, player_b, target, phase, round) values
  ('33333333-0000-0000-0000-000000000007','11111111-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','cccccccc-0000-0000-0000-000000000003', 7, 'finale', 9);
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true) \g /dev/null
set local role authenticated;
update public.matches set veti = '{"a":0,"b":0}', con_veto = false where id = '33333333-0000-0000-0000-000000000007';
reset role;
insert into esiti (nome, ok) select 'C (che partecipa) NON scrive i veti e NON toglie il veto', con_veto and veti = '{}'::jsonb
  from public.matches where id = '33333333-0000-0000-0000-000000000007';
select pg_temp.prova('A (estraneo) NON legge i veti segreti', 'aaaaaaaa-0000-0000-0000-000000000001',
  $$select * from public.segreti_partita$$, 0);
insert into esiti (nome, ok) select 'Partita a 7 nata con il veto, a 4 senza',
  (select con_veto from public.matches where id = '33333333-0000-0000-0000-000000000007')
  and not (select con_veto from public.matches where id = '33333333-0000-0000-0000-000000000001');

-- Abitudini: solo per chi è entrato, con i diritti di chi chiede (niente di più di quanto già legge), mai le partite in corso
insert into esiti (nome, ok) select 'Chi non è entrato NON chiede le abitudini',
  not has_function_privilege('anon', 'public.abitudini(uuid)', 'execute') and has_function_privilege('authenticated', 'public.abitudini(uuid)', 'execute');
insert into esiti (nome, ok) select 'Abitudini con i diritti di chi chiede (non definer)',
  not prosecdef from pg_proc where proname = 'abitudini';
insert into esiti (nome, ok) select 'Abitudini: la partita in corso di B NON conta', (public.abitudini('bbbbbbbb-0000-0000-0000-000000000002')->>'partite')::int = 0;

-- Prima partita guidata: il premio di benvenuto lo dà solo premio_benvenuto() a chi chiede, una volta
insert into esiti (nome, ok) select 'Chi non è entrato NON chiede il premio di benvenuto',
  not has_function_privilege('anon', 'public.premio_benvenuto()', 'execute');
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true) \g /dev/null
set local role authenticated;
select public.premio_benvenuto() \g /dev/null
select public.premio_benvenuto() \g /dev/null
reset role;
insert into esiti (nome, ok) select 'A (estraneo) prende il premio di benvenuto solo per sé, una volta',
  (select count(*) from public.premi_presi p join public.premi x on x.id = p.premio_id where x.benvenuto and p.profile_id = 'aaaaaaaa-0000-0000-0000-000000000001') = 1
  and (select count(*) from public.premi_presi p join public.premi x on x.id = p.premio_id where x.benvenuto and p.profile_id in ('bbbbbbbb-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000003')) = 0;

-- Negozio del cielo: spese visibili solo a chi le ha fatte, scritte solo da negozio_compra
insert into public.spese_stelle (profile_id, premio_id, stelle) values ('bbbbbbbb-0000-0000-0000-000000000002', 'x-supernova-ghiaccio', 25);
select pg_temp.prova('A (estraneo) NON legge le spese di B', 'aaaaaaaa-0000-0000-0000-000000000001', $$select * from public.spese_stelle$$, 0);
select pg_temp.prova('B legge le sue spese', 'bbbbbbbb-0000-0000-0000-000000000002', $$select * from public.spese_stelle$$, 1);
select pg_temp.prova('B NON si scrive spese a mano', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$insert into public.spese_stelle (profile_id, premio_id, stelle) values ('bbbbbbbb-0000-0000-0000-000000000002', 'x-titano-ametista', 1)$$, 0);
select pg_temp.prova('B NON si cancella le spese', 'bbbbbbbb-0000-0000-0000-000000000002', $$delete from public.spese_stelle$$, 0);
insert into esiti (nome, ok) select 'Chi non è entrato NON compra nel negozio',
  not has_function_privilege('anon', 'public.negozio_compra(text)', 'execute') and not has_function_privilege('anon', 'public.stelle_da_spendere()', 'execute');

-- Percorso del Custode: ognuno legge solo il suo, scrive solo percorso_segna (che controlla combo e partita)
insert into public.percorso (profile_id, tappe) values ('bbbbbbbb-0000-0000-0000-000000000002', '{"panoramica":"fatta"}');
select pg_temp.prova('A (estraneo) NON legge il percorso di B', 'aaaaaaaa-0000-0000-0000-000000000001', $$select * from public.percorso$$, 0);
select pg_temp.prova('B legge il suo percorso', 'bbbbbbbb-0000-0000-0000-000000000002', $$select * from public.percorso$$, 1);
select pg_temp.prova('B NON si scrive le tappe a mano', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$update public.percorso set tappe = '{"combo":"fatta","panoramica":"fatta","home":"fatta","notifiche":"fatta","lanci":"fatta","partita":"fatta"}'$$, 0);
select pg_temp.prova('B NON si inserisce un percorso a mano', 'bbbbbbbb-0000-0000-0000-000000000002',
  $$insert into public.percorso (profile_id) values ('cccccccc-0000-0000-0000-000000000003')$$, 0);
insert into esiti (nome, ok) select 'Chi non è entrato NON tocca il percorso',
  not has_function_privilege('anon', 'public.percorso_segna(text,text)', 'execute')
  and not has_table_privilege('anon', 'public.percorso', 'select') and has_function_privilege('authenticated', 'public.percorso_segna(text,text)', 'execute');
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true) \g /dev/null
set local role authenticated;
select public.percorso_segna('lanci') \g /dev/null
reset role;
insert into esiti (nome, ok) select 'C segna una tappa solo per sé (percorso_segna)',
  (select tappe->>'lanci' from public.percorso where profile_id = 'cccccccc-0000-0000-0000-000000000003') = 'fatta'
  and (select tappe->>'lanci' from public.percorso where profile_id = 'bbbbbbbb-0000-0000-0000-000000000002') is null;

-- Ospiti (uso_ospiti): chi non è entrato può solo aggiungere alle somme, mai leggerle
insert into esiti (nome, ok) select 'Ospiti: nessuno legge o scrive la tabella dal browser',
  not has_table_privilege('anon', 'public.uso_ospiti', 'select, insert, update, delete') and not has_table_privilege('authenticated', 'public.uso_ospiti', 'select, insert, update, delete')
  and (select relrowsecurity from pg_class where oid = 'public.uso_ospiti'::regclass);
delete from public.uso_ospiti;
select set_config('request.jwt.claims', '{"role":"anon"}', true) \g /dev/null
set local role anon;
select public.ospite_segna((now() at time zone 'Europe/Rome')::date - 3, '{"entrati": 1, "giocato": 9, "iniziate": 2, "finite": 500, "inventata": 4, "iscritti_dopo": -3, "rientrati_dopo": "ciao", "premio": 7, "codice": 1, "tornato": 1}') \g /dev/null
select public.ospite_segna('2020-01-01', '{"entrati": 1}'), public.ospite_segna('2099-01-01', '{"entrati": 1}'), public.ospite_segna(null, '[1]') \g /dev/null
reset role;
insert into esiti (nome, ok) select 'Ospiti: le somme vanno nel giorno giusto, con i limiti',
  (select string_agg(((now() at time zone 'Europe/Rome')::date - giorno) || ' ' || voce || ' ' || n, ', ' order by giorno, voce) from public.uso_ospiti)
  = '90 entrati 1, 3 codice 1, 3 entrati 1, 3 giocato 1, 3 premio 1, 3 tornato 1, 0 entrati 1, 0 finite 20, 0 iniziate 2';

-- Cambio di Lega una volta al mese (lega_mese): prima scelta libera, un cambio, poi basta fino al mese dopo
insert into esiti (nome, ok) select 'Lega: il browser non scrive i cambi e legge solo il proprio',
  not has_table_privilege('authenticated', 'public.lega_cambi', 'insert, update, delete') and not has_table_privilege('anon', 'public.lega_cambi', 'select')
  and (select relrowsecurity from pg_class where oid = 'public.lega_cambi'::regclass);
create function pg_temp.lega(l text) returns text language plpgsql as $$ begin
  update public.profiles set deck = jsonb_build_object('lega', l, 'combos', '[]'::jsonb) where id = 'cccccccc-0000-0000-0000-000000000003'; return 'ok';
exception when others then return sqlerrm; end $$;
create temp table lega_prova (k text, v text); grant all on lega_prova to authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}', true) \g /dev/null
set local role authenticated;
insert into lega_prova values ('prima', pg_temp.lega('attacco')), ('cambio', pg_temp.lega('difesa')), ('secondo', pg_temp.lega('resistenza')),
  ('esco', pg_temp.lega(null)), ('giro', pg_temp.lega('attacco')), ('rientro', pg_temp.lega('difesa'));
insert into lega_prova select 'altri', count(*)::text from public.lega_cambi where profile_id <> 'cccccccc-0000-0000-0000-000000000003';
reset role;
update public.lega_cambi set cambiata_il = now() - interval '32 days' where profile_id = 'cccccccc-0000-0000-0000-000000000003';
set local role authenticated;
insert into lega_prova values ('mese dopo', pg_temp.lega('attacco'));
reset role;
insert into esiti (nome, ok) select 'Lega: prima scelta e primo cambio liberi', (select count(*) from lega_prova where k in ('prima', 'cambio') and v = 'ok') = 2;
insert into esiti (nome, ok) select 'Lega: il secondo cambio del mese è rifiutato, anche uscendo e rientrando', (select count(*) from lega_prova where k in ('secondo', 'giro') and v = 'lega_mese') = 2;
insert into esiti (nome, ok) select 'Lega: uscire, tornare nello stesso popolo e cambiare il mese dopo si può', (select count(*) from lega_prova where k in ('esco', 'rientro', 'mese dopo') and v = 'ok') = 3;
insert into esiti (nome, ok) select 'Lega: i cambi degli altri non si vedono', (select v from lega_prova where k = 'altri') = '0';

\set QUIET off
select (case when ok then 'PASS ' else 'FAIL ' end) || nome as esito from esiti order by n;
select count(*) filter (where ok) || ' passati, ' || count(*) filter (where not ok) || ' falliti' as totale from esiti;
rollback;
