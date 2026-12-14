#!/usr/bin/env python3
"""Cantiere: il gioco in lavorazione, aperto dall'iPhone con Tailscale.

Uso, da ~/SupremeBlader con `supabase start` gia' fatto:  python3 strumenti/cantiere.py
Ascolta solo sull'indirizzo Tailscale del Mac (porta 8780). Serve i file di questa cartella
cambiando al volo indirizzo e chiave del database vero con quelli della copia locale. Se in un
file resta un riferimento al database vero risponde errore: dal cantiere non si tocca mai online.
/codice mostra gli ultimi codici di accesso (le email di prova non partono davvero).
"""
import html, json, os, re, shutil, subprocess, sys, urllib.request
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
        testo = testo.replace("</body>", '<a href="/codice" style="position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:999;'
                              'background:#B45309;color:#fff;font:700 12px system-ui;padding:5px 12px;border-radius:99px;text-decoration:none">CANTIERE · codici</a></body>')
    return testo


def codici():
    base = "http://127.0.0.1:54324/api/v1/"
    righe = []
    for x in json.load(urllib.request.urlopen(base + "messages?limit=10"))["messages"]:
        t = json.load(urllib.request.urlopen(base + "message/" + x["ID"]))
        c = re.search(r"\b\d{6}\b", t.get("Text") or t.get("HTML") or "")
        if c:
            righe.append(f"<p><b style='font-size:34px'>{c.group()}</b><br>{html.escape(x['To'][0]['Address'])}</p>")
    return ("<!doctype html><meta name=viewport content='width=device-width'><title>Codici</title><body style='font:17px system-ui;padding:20px'>"
            "<a href='/'>‹ Torna al gioco</a><h1>Codici di prova</h1>" + ("".join(righe) or "<p>Nessun codice: chiedilo dal gioco e ricarica.</p>"))


class Cantiere(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=RADICE, **k)

    def do_GET(self):
        via = self.path.split("?")[0]
        if via == "/codice":
            return self.manda(codici(), "text/html")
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
