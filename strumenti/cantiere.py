#!/usr/bin/env python3
"""Cantiere: il gioco in lavorazione, aperto dall'iPhone con Tailscale.

Uso, da ~/SupremeBlader con `supabase start` gia' fatto:  python3 strumenti/cantiere.py
Ascolta solo sull'indirizzo Tailscale del Mac (porta 8780). Serve i file di questa cartella
cambiando al volo indirizzo e chiave del database vero con quelli della copia locale. Se in un
file resta un riferimento al database vero risponde errore: dal cantiere non si tocca mai online.
Le email di prova non partono davvero: il codice di accesso si scrive da solo nel suo campo.
"""
import base64, hmac, json, os, re, shutil, struct, subprocess, sys, time, urllib.parse, urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

VERO = "mhurjgrusecpkpdvlfvt"
RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORTA = 8780
PUBBLICI = re.compile(r"^/(assets/.*|[\w-]+\.(html|js|json|webmanifest|png|jpg|svg|ico))?$")


def esegui(*a):
    return subprocess.run(a, capture_output=True, text=True, cwd=RADICE).stdout


TS = shutil.which("tailscale") or "/Applications/Tailscale.app/Contents/MacOS/Tailscale"
IP = esegui(TS, "ip", "-4").strip()
if not re.fullmatch(r"100\.\d+\.\d+\.\d+", IP):
    sys.exit("Tailscale non è attivo su questo Mac.")
m = re.search(r'^ANON_KEY="?([^"\n]+)', esegui("supabase", "status", "-o", "env"), re.M)
if not m:
    sys.exit("La copia locale è spenta: lancia prima «supabase start».")
CHIAVE = m.group(1)


def adatta(testo, pagina):
    chiave_vera = r"eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+"
    testo = testo.replace(f"wss://{VERO}.supabase.co", f"ws://{IP}:54321").replace(f"https://{VERO}.supabase.co", f"http://{IP}:54321")
    testo = re.sub(chiave_vera, CHIAVE, testo)
    if VERO in testo:
        raise ValueError("riferimento al database vero")
    if pagina:
        testo = testo.replace("</body>", ETICHETTA + "</body>")
    return testo


# Il codice della propria email si scrive da solo: si cerca l'ultimo arrivato dopo la richiesta.
ETICHETTA = """<div style="position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:999;pointer-events:none;
background:#B45309;color:#fff;font:700 12px system-ui;padding:5px 12px;border-radius:99px;white-space:nowrap">CANTIERE</div>
<script src="/cantiere.js"></script>"""
# In un file a parte: la Regia non accetta script scritti nella pagina.
AIUTO = """(function(){
  var campo = document.getElementById("onl-code"), usato = "";
  if (campo) setInterval(function(){
    if (!campo.offsetParent) return;
    var chi = ["onl-email", "onl-email-login"].map(function(i){ var e = document.getElementById(i); return e ? e.value.trim().toLowerCase() : ""; });
    fetch("/codice").then(function(r){ return r.json(); }).then(function(l){
      var c = l.filter(function(x){ return chi.indexOf(x.email) >= 0; })[0];
      if (c && c.id !== usato){ usato = c.id; setTimeout(function(){ campo.value = c.codice; campo.dispatchEvent(new Event("input", { bubbles: true })); }, 1000); }
    }).catch(function(){});
  }, 1500);
  // Regia: stesso aiuto per il codice della email e per quello dell'app dei codici (account finti)
  document.addEventListener("input", function(e){ if (e.target.id === "em") sessionStorage.setItem("cant_email", e.target.value.trim().toLowerCase()); });
  if (document.getElementById("v") && !campo) setInterval(function(){
    var l = document.querySelector('a[href^="otpauth:"]'), t = document.getElementById("tc6"), c = document.getElementById("ce");
    if (l) localStorage.setItem("cant_totp", new URL(l.href).searchParams.get("secret"));
    if (t && !t.value && localStorage.getItem("cant_totp")) fetch("/codice2?s=" + localStorage.getItem("cant_totp")).then(function(r){ return r.text(); }).then(function(x){ if (!t.value) t.value = x; });
    if (c && !c.value) fetch("/codice").then(function(r){ return r.json(); }).then(function(a){
      var x = a.filter(function(y){ return y.email === sessionStorage.getItem("cant_email"); })[0];
      if (x && x.id !== usato){ usato = x.id; setTimeout(function(){ c.value = x.codice; }, 1000); }
    });
  }, 1500);
})();"""


def codici():
    base = "http://127.0.0.1:54324/api/v1/"
    lista = []
    for x in json.load(urllib.request.urlopen(base + "messages?limit=10"))["messages"]:
        t = json.load(urllib.request.urlopen(base + "message/" + x["ID"]))
        c = re.search(r"\b\d{6}\b", t.get("Text") or t.get("HTML") or "")
        if c:
            lista.append({"id": x["ID"], "email": x["To"][0]["Address"].lower(), "codice": c.group()})
    return json.dumps(lista)


def codice_app(segreto):
    """Il codice a 6 cifre dell'app dei codici, per gli account finti della copia locale."""
    k = base64.b32decode(segreto + "=" * (-len(segreto) % 8))
    h = hmac.new(k, struct.pack(">Q", int(time.time()) // 30), "sha1").digest()
    o = h[19] & 15
    return "%06d" % ((struct.unpack(">I", h[o:o + 4])[0] & 0x7FFFFFFF) % 1000000)


class Cantiere(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=RADICE, **k)

    def do_GET(self):
        via = self.path.split("?")[0]
        if via == "/cantiere.js":
            return self.manda(AIUTO, "text/javascript")
        if via == "/codice":
            return self.manda(codici(), "application/json")
        if via == "/codice2":
            s = urllib.parse.parse_qs(self.path.partition("?")[2]).get("s", [""])[0]
            return self.manda(codice_app(s) if re.fullmatch(r"[A-Z2-7]{16,64}", s) else "", "text/plain")
        if not PUBBLICI.match(via) or ".." in via:
            return self.send_error(404)
        f = os.path.join(RADICE, via.lstrip("/") or "index.html")
        if f.endswith((".html", ".js")) and os.path.isfile(f):
            try:
                return self.manda(adatta(open(f, encoding="utf8").read(), f.endswith(".html")), "text/html" if f.endswith(".html") else "text/javascript")
            except ValueError as e:
                return self.send_error(500, "Fermato: " + str(e))
        super().do_GET()

    def manda(self, testo, tipo):
        b = testo.encode()
        self.send_response(200)
        self.send_header("Content-Type", tipo + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def log_message(self, *a):
        pass


print(f"Cantiere aperto: http://{IP}:{PORTA}/", flush=True)
ThreadingHTTPServer((IP, PORTA), Cantiere).serve_forever()
