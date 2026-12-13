# Pubblicazione della correzione di sicurezza (dicembre 2026)

Ordine pensato per non rompere il gioco online in nessun momento. Gli utenti non devono
fare nulla: account e accesso restano uguali, età e comune vengono spostati dal database.
Tutti i comandi si lanciano dal Mac in `~/SupremeBlader`, ramo `sicurezza-locale`.

## 0. Copia di sicurezza (fatta il 13/12/2026)
In `~/SupremeBlader-backup/` (fuori dal repository, contiene dati personali):
`2026-12-13_schema.sql` e `2026-12-13_dati.sql`. Gli account (email) restano su Supabase.

## 1. Database, parte A (compatibile con il gioco attuale)
```bash
supabase link --project-ref mhurjgrusecpkpdvlfvt          # chiede la password del database
supabase migration repair --status applied 20261212000000  # lo schema di partenza è già online
supabase db push --dry-run                                 # deve elencare SOLO 20261213000000_sicurezza_a.sql
supabase db push
```
Verifica: sul sito vero (versione attuale) accesso, duello, club, torneo funzionano.
Effetto atteso: chi ha la pagina vecchia aperta, dopo una ricarica, non vede età e comune
nel profilo (restano salvati nella tabella privata). Si sistema al passo 3.

Se qualcosa va storto: `supabase/rollback/annulla_parte_a.sql` nel SQL Editor di Supabase
(rimette le regole di prima e riporta età e comune nei profili).

## 2. Funzione notifiche
```bash
supabase functions deploy notify-turn
```
Verifica: notifica di turno di un duello tra due tuoi account.
Per tornare indietro: copia `supabase/backup/notify-turn.online.ts` al posto di
`supabase/functions/notify-turn/index.ts` e rilancia il deploy.

## 3. Sito (GitHub Pages)
Unire `sicurezza-locale` in `main` e fare push. Dopo 1-2 minuti il sito è aggiornato.
Verifica: profilo (età e comune salvati e rivisti dopo ricarica), duello, club, torneo, notifiche.
Per tornare indietro: `git revert` del merge e push (il database parte A va bene anche col sito vecchio).

## 4. Database, parte B (dopo 1-2 giorni)
Toglie le vecchie colonne di età e comune dalla tabella pubblica (sono già vuote).
```bash
mv supabase/parte_b_dopo/20261214000000_sicurezza_b.sql supabase/migrations/
supabase db push --dry-run    # deve elencare SOLO 20261214000000_sicurezza_b.sql
supabase db push
```
Dopo questo passo il sito vecchio non va più rimesso online.
