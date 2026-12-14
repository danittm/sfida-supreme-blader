-- Sistema dei nomi: per proporre il nome servono il peso della Lama e,
-- per i Ratchet, denti e altezza. Gli id non cambiano.
alter table public.premi
  add column if not exists peso smallint check (peso between 28 and 42),
  add column if not exists denti smallint check (denti between 1 and 12),
  add column if not exists altezza text check (altezza in ('bassa', 'media', 'alta'));
update public.premi set peso = 34 where tipo = 'pezzo' and kind = 'lame' and peso is null;
update public.premi set altezza = 'media' where kind = 'ratchet' and altezza is null;
update public.premi set nome = 'Nettuno', peso = 37 where id = 'x-eclissi' and nome = 'Eclissi';
update public.premi set nome = 'Orbita Media 7', denti = 7 where id = 'x-7-70' and nome = '7-70';
