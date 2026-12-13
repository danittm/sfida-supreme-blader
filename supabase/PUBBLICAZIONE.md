# Pubblicazione della correzione di sicurezza (dicembre 2026)

## Stato
| Passo | Stato |
|---|---|
| 0. Copia di sicurezza | fatto il 13/12/2026 |
| 1. Database, parte A | fatto e verificato il 13/12/2026 |
| 2. Funzione notifiche (versione 7) | fatto e verificato il 13/12/2026 |
| 3. Sito su `main` (commit 525b37e) | fatto e verificato il 13/12/2026 |
| 4. Database, parte B | **da fare dal 15/12/2026** |

Ordine pensato per non rompere il gioco online in nessun momento. Gli utenti non devono
fare nulla: account e accesso restano uguali. Comandi dal Mac in `~/SupremeBlader`, ramo `main`,
con `supabase login` già fatto (il collegamento al progetto non chiede la password).
Lanciati da un assistente AI, i comandi che cambiano il database online vogliono `--yes`:
va aggiunto solo dopo l'ok del proprietario.

## 0. Copia di sicurezza
In `~/SupremeBlader-backup/` (fuori dal repository, contiene dati personali):
`2026-12-13_schema.sql` e `2026-12-13_dati.sql`. Gli account (email) restano su Supabase.

## 1. Database, parte A (compatibile con il gioco di prima)
```bash
supabase link --project-ref mhurjgrusecpkpdvlfvt
supabase migration repair --status applied 20261212000000   # schema di partenza già online
supabase db push --remote --dry-run                         # doveva elencare SOLO ..._sicurezza_a.sql
supabase db push --remote
```
Annullamento (solo prima della parte B): `supabase/rollback/annulla_parte_a.sql`.

## 2. Funzione notifiche
```bash
supabase functions deploy notify-turn --project-ref mhurjgrusecpkpdvlfvt --use-api
```
Annullamento: copia `supabase/backup/notify-turn.online.ts` al posto di
`supabase/functions/notify-turn/index.ts` e rilancia il deploy.

## 3. Sito (GitHub Pages)
Il ramo con le modifiche è stato unito in `main` e pubblicato.
Annullamento: `git revert 525b37e` e push (la parte A va bene anche col sito vecchio).

## 4. Database, parte B (dal 15/12/2026)
Toglie dalla tabella pubblica le vecchie colonne di età e comune (già vuote) e il meccanismo
di transizione. Prima controllare che il sito funzioni e che nessuno abbia segnalato problemi.
```bash
supabase db query --remote --read-only "select count(*) from public.profiles where eta is not null or citta is not null or provincia is not null or regione is not null"   # deve dare 0
git mv supabase/parte_b_dopo/20261214000000_sicurezza_b.sql supabase/migrations/
supabase db push --remote --dry-run    # deve elencare SOLO 20261214000000_sicurezza_b.sql
supabase db push --remote
```
Poi commit e push su `main` del file spostato, aggiornare la tabella "Stato" qui sopra,
e verificare sul sito: profilo (età e comune), duello, club, torneo, notifiche.
Dopo questo passo il sito vecchio non va più rimesso online e l'annullamento della parte A non vale più.
