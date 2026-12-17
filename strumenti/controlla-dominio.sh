#!/usr/bin/env bash
# Controllo del trasloco su astrospin.it (vedi DOMINIO.md). Solo letture: non cambia nulla.
# Uso: bash strumenti/controlla-dominio.sh        (fase "dns" | "sito" | tutto, default tutto)
FASE="${1:-tutto}"
OK=0; NO=0
ok(){ echo "OK  $*"; OK=$((OK+1)); }
no(){ echo "NO  $*"; NO=$((NO+1)); }
dns(){ curl -s "https://dns.google/resolve?name=$1&type=$2" | python3 -c "import json,sys;d=json.load(sys.stdin);print('\n'.join(sorted(a['data'] for a in d.get('Answer',[]) if a['type']=={'A':1,'AAAA':28,'CNAME':5,'MX':15,'TXT':16}['$2'])))"; }

if [ "$FASE" != "sito" ]; then
  A=$(dns astrospin.it A | tr '\n' ' ')
  [ "$A" = "185.199.108.153 185.199.109.153 185.199.110.153 185.199.111.153 " ] && ok "A astrospin.it = 4 indirizzi GitHub" || no "A astrospin.it = $A (attesi solo i 4 di GitHub)"
  [ -z "$(dns astrospin.it AAAA)" ] && ok "nessun AAAA vecchio" || no "AAAA presente: $(dns astrospin.it AAAA | tr '\n' ' ')"
  W=$(dns www.astrospin.it CNAME); [ "$W" = "danittm.github.io." ] && ok "www -> danittm.github.io" || no "www CNAME = $W"
  dns astrospin.it MX | grep -q "mail.register.it" && ok "MX Register.it (alias game@ e privacy@)" || no "MX mancante: email a rischio"
  dns astrospin.it TXT | grep -q "brevo-code" && ok "TXT Brevo" || no "TXT Brevo mancante"
  dns brevo1._domainkey.astrospin.it CNAME | grep -q brevo && ok "DKIM Brevo 1" || no "DKIM Brevo 1 mancante: email di accesso a rischio"
  dns brevo2._domainkey.astrospin.it CNAME | grep -q brevo && ok "DKIM Brevo 2" || no "DKIM Brevo 2 mancante"
  dns _dmarc.astrospin.it TXT | grep -q DMARC && ok "DMARC" || no "DMARC mancante"
fi

if [ "$FASE" != "dns" ]; then
  B=$(curl -s --max-time 20 https://astrospin.it/)
  echo "$B" | grep -q "Astrospin Universe" && ok "https://astrospin.it apre il gioco (certificato valido)" || no "https://astrospin.it non risponde col gioco o certificato non pronto"
  curl -s --max-time 20 https://www.astrospin.it/ -o /dev/null -w "%{http_code} %{redirect_url}\n" | grep -q "^301 https://astrospin.it/" && ok "www porta a astrospin.it" || no "www: $(curl -s --max-time 20 https://www.astrospin.it/ -o /dev/null -w '%{http_code} %{redirect_url}')"
  H=$(curl -s --max-time 20 http://astrospin.it/ -o /dev/null -w "%{http_code} %{redirect_url}")
  echo "$H" | grep -q "^301 https://astrospin.it/" && ok "http porta a https (Enforce HTTPS attivo)" || no "http: $H (Enforce HTTPS non ancora attivo)"
  V=$(curl -s --max-time 20 "https://danittm.github.io/sfida-supreme-blader/?apri=sfide" -o /dev/null -w "%{http_code} %{redirect_url}")
  echo "$V" | grep -q "astrospin.it/?apri=sfide" && ok "vecchio indirizzo porta al nuovo (con ?apri)" || no "vecchio indirizzo: $V"
  for f in sw.js manifest.webmanifest wiki.html inizia.html regia.html assets/icona-192.png; do
    c=$(curl -s --max-time 20 -o /dev/null -w "%{http_code}" "https://astrospin.it/$f"); [ "$c" = 200 ] && ok "$f" || no "$f -> $c"
  done
  curl -s --max-time 20 https://astrospin.it/sw.js | grep -q suQuestoSito && ok "sw.js nuovo (notifiche sul sito giusto)" || no "sw.js vecchio"
  C=$(curl -s --max-time 20 https://astrospin.it/CNAME); [ "$C" = "astrospin.it" ] && ok "file CNAME" || no "file CNAME = '$C'"
fi
echo "Totale: $OK OK, $NO NO"
[ "$NO" = 0 ]
