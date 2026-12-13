# Messaggi da dare a Muse per pubblicare la correzione di sicurezza

Mandali uno alla volta. Passa al successivo solo dopo aver fatto la verifica indicata.

---

## Messaggio 1 — contesto (nessuna modifica)

```
Nel progetto Sfida Supreme Blader c'è una correzione di sicurezza già pronta e collaudata in locale.
Si trova sul Mac in ~/SupremeBlader, ramo git "sicurezza-locale" (modifiche non ancora committate).
Sostituisce il codice attuale: NON riscriverla e NON modificarla, va solo pubblicata.

Prima di tutto leggi, senza cambiare niente:
- AGENTS.md (regole del progetto, da seguire sempre d'ora in poi)
- supabase/PUBBLICAZIONE.md (i passi di pubblicazione, da seguire esattamente in quell'ordine)

Poi rispondimi solo con: un riassunto delle regole di AGENTS.md e l'elenco dei passi di PUBBLICAZIONE.md.
Non eseguire ancora nessun comando che tocchi GitHub o Supabase online.
```

Verifica: il riassunto deve citare RLS "solo chi è coinvolto", profiles_private, niente segreti, prove in locale, conferma prima di pubblicare; e i passi 0-4.

## Messaggio 2 — test in locale e commit (ancora nulla online)

```
Esegui i test in locale come descritto in AGENTS.md (OrbStack è acceso):
supabase start, supabase db reset --local, poi i tre test (sicurezza.sql, notify-turn.sh, e2e-locale.mjs).
Mostrami il risultato di ciascuno. Devono passare tutti.

Se passano, fai un commit sul ramo sicurezza-locale con tutti i file (index.html, assets/vendor/, supabase/,
AGENTS.md, CLAUDE.md, .gitignore). NON includere file .DS_Store né nulla da ~/SupremeBlader-backup.
Non fare push e non toccare main.
```

Verifica: tre risultati "0 falliti" e un commit su sicurezza-locale.

## Messaggio 3 — passo 1: database parte A

```
Esegui il passo 1 di supabase/PUBBLICAZIONE.md, nell'ordine:
supabase link, migration repair, db push --dry-run.
Fermati dopo il dry-run e mostrami cosa applicherebbe: deve essere SOLO 20261213000000_sicurezza_a.sql.
Se la password del database viene chiesta, la scrivo io nel Terminale: non chiedermela in chat.
```

Tu: se chiede la password premi Invio; se non basta, reimpostala in Supabase (Project Settings → Database).
Se il dry-run elenca solo `sicurezza_a`, scrivi:

```
Il dry-run è corretto: esegui supabase db push.
```

Verifica tu sul sito vero (versione attuale): accesso, sfida a duello, club, torneo.
Se qualcosa non va: `Esegui supabase/rollback/annulla_parte_a.sql sul database online e fermati.`

## Messaggio 4 — passo 2: funzione notifiche

```
Esegui il passo 2 di supabase/PUBBLICAZIONE.md: supabase functions deploy notify-turn.
Non modificare il file della funzione.
```

Verifica tu: con due tuoi account, una mossa in un duello deve far arrivare la notifica all'altro.

## Messaggio 5 — passo 3: sito

```
Esegui il passo 3 di supabase/PUBBLICAZIONE.md: unisci il ramo sicurezza-locale in main e fai push.
Prima mostrami l'elenco dei file che cambiano rispetto a main e aspetta il mio ok.
```

Tu: controlla che l'elenco contenga solo index.html, assets/vendor/, supabase/, AGENTS.md, CLAUDE.md, .gitignore. Poi "ok".
Verifica tu dopo 2 minuti sul sito vero (ricarica la pagina): profilo con età e comune salvati e
ancora presenti dopo una ricarica, duello, club, torneo, notifiche.

## Messaggio 6 — passo 4: database parte B (dopo 1-2 giorni)

```
Esegui il passo 4 di supabase/PUBBLICAZIONE.md: sposta la parte B in supabase/migrations/,
fai db push --dry-run e mostrami cosa applicherebbe (deve essere SOLO 20261214000000_sicurezza_b.sql).
Aspetta il mio ok prima del push, poi fai commit e push di quel file su main.
```

Verifica tu: profilo, duello, club, torneo sul sito vero.

## Messaggio 7 — d'ora in poi

```
Da ora in poi, per ogni modifica al progetto segui AGENTS.md: database solo tramite nuove migrazioni
in supabase/migrations/ con test in supabase/tests/sicurezza.sql, prove in locale, e mia conferma
prima di ogni pubblicazione online.
```
