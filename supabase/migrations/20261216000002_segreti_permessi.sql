-- Permessi espliciti alla funzione "gioca" (ruolo service_role) sulla tabella dei
-- segreti: online le tabelle nuove non li ricevono in automatico.
grant select, insert, update, delete on public.segreti_partita to service_role;
