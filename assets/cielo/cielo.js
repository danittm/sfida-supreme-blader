/* «Cielo acceso»: tema unico serale e Custodi nelle partite. Solo aspetto: non tocca regole, punti né salvataggi online.
   Si toglie cancellando tutte le righe con «assets/cielo/» in cima a index.html: tutti gli agganci nel gioco controllano window.CUSTODI. */
(function(){
  "use strict";
  var CARTELLA = "assets/cielo/", $ = function(i){ return document.getElementById(i); };
  /* Un solo tema: le regole scure già scritte nel gioco valgono sempre, cielo.css cambia i colori sopra */
  Array.prototype.forEach.call(document.styleSheets, function(f){
    var r; try { r = f.cssRules; } catch(e){ return; }
    (function giu(l){ Array.prototype.forEach.call(l, function(x){
      if (x.media && /prefers-color-scheme:\s*dark/.test(x.media.mediaText)) x.media.mediaText = "all"; else if (x.cssRules && x.media) giu(x.cssRules);
    }); })(r);
  });
  document.documentElement.classList.add("cielo");

  var LEGHE = {
    attacco: { f: "ardax", nome: "Ardax", a: "#FFB45C", b: "#FF6A2A", s: "#5A1236" },
    difesa: { f: "petrax", nome: "Petrax", a: "#8FE8A8", b: "#35B06F", s: "#0E3B4A" },
    resistenza: { f: "eonax", nome: "Eonax", a: "#A8D4FF", b: "#5B7BFF", s: "#1B1F78" }
  };
  // Punto della mano nei disegni del lancio, in percentuale: da lì parte la trottola
  var MANO = { ardaxF:[26,48.6], ardaxM:[23.7,49.9], petraxF:[21.4,50.8], petraxM:[23.7,43.4], eonaxF:[27.2,51.2], eonaxM:[28.4,45.6] };
  function fermo(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function lega(k){ return LEGHE[k] ? k : "attacco"; }
  function url(c, posa){ return CARTELLA + c + "-" + posa + ".webp"; }
  function pronta(c, pose){ pose.forEach(function(p){ new Image().src = url(c, p); }); }
  /* Lei o lui: scelta di chi gioca, solo su questo telefono. Per gli altri esce dal nome, sempre uguale. */
  function mio(){ try { return localStorage.getItem("ssb_custode") === "F" ? "F" : "M"; } catch(e){ return "M"; } }
  function scegli(g){ try { localStorage.setItem("ssb_custode", g); } catch(e){} }
  function daNome(n){ var h = 7; n = String(n || ""); for (var i=0;i<n.length;i++) h = (h * 31 + n.charCodeAt(i)) % 9973; return h % 2 ? "F" : "M"; }
  function custode(p){ return LEGHE[lega(p.lega)].f + (p.io ? mio() : daNome(p.nome)); }
  function colori(el, k){ var l = LEGHE[lega(k)]; el.style.setProperty("--cu-a", l.a); el.style.setProperty("--cu-b", l.b); el.style.setProperty("--cu-s", l.s); }
  function fondo(c, posa, classe){ return "<i class=\"" + classe + "\" style=\"background-image:url(" + url(c, posa) + ")\"></i>"; }

  // All'inizio della partita: le tre figure di chi gioca e i mondi, così il lancio è già pronto
  function scalda(){ Object.keys(LEGHE).forEach(function(k){ pronta(LEGHE[k].f + mio(), ["base"]); new Image().src = CARTELLA + "mondo-" + LEGHE[k].f + ".webp"; }); }

  /* ---------- Lancio: il Custode sta dietro l'anello, poi scaglia la trottola ---------- */
  var chi = null;
  function anello(p){
    var ov = $("ring-overlay"), box = $("cu-anello");
    if (!box){ box = document.createElement("div"); box.id = "cu-anello"; ov.insertBefore(box, ov.firstChild); }
    chi = p; colori(ov, p.lega); ov.setAttribute("data-mondo", LEGHE[lega(p.lega)].f);
    function disegna(){
      var c = custode(chi); pronta(c, ["lancio", "colpo", "vittoria"]);
      box.innerHTML = fondo(c, "base", "cu-base") + (chi.io ? "<button type=\"button\" id=\"cu-cambia\" aria-label=\"Cambia Custode, lei o lui\"><img src=\"" + url(LEGHE[lega(chi.lega)].f + (mio() === "F" ? "M" : "F"), "viso") + "\" alt=\"\"><span>Cambia</span></button>" : "");
      var b = $("cu-cambia"); if (b) b.onclick = function(){ scegli(mio() === "F" ? "M" : "F"); disegna(); };
    }
    disegna();
  }
  /* Scena del lancio, sopra l'anello. Chi ha chiesto meno movimento non la vede. */
  var DURATA = 820;
  function lancia(lama){
    if (!chi || fermo()) return 0;
    var c = custode(chi), ov = $("ring-overlay"), s = document.createElement("div"), m = MANO[c];
    s.className = "cu-scena"; s.setAttribute("aria-hidden", "true"); s.style.setProperty("--mx", m[0] + "%"); s.style.setProperty("--my", m[1] + "%");
    s.innerHTML = "<div class=\"cu-raggi\"></div><div class=\"cu-figura\">" + fondo(c, "lancio", "cu-posa") + "<div class=\"cu-sfera\">" + (lama ? "<img src=\"" + lama + "\" alt=\"\">" : "") + "</div></div><div class=\"cu-lampo\"></div>";
    ov.appendChild(s); setTimeout(function(){ s.remove(); }, DURATA + 260);
    return DURATA;
  }

  /* ---------- Battle: i due Custodi sotto l'arena cambiano posa coi colpi ---------- */
  var campo = [], turno = 0, orologi = [];
  function posa(i, p, per){
    var e = campo[i]; if (!e) return; clearTimeout(orologi[i]);
    Array.prototype.forEach.call(e.children, function(x){ x.classList.toggle("su", x.getAttribute("data-p") === p); });
    if (per) orologi[i] = setTimeout(function(){ posa(i, "base"); }, per);
  }
  function battle(p){
    campo = []; var lati = document.querySelectorAll("#vs-box .vs-lato"), c = p.map(custode);
    if (c[0] === c[1]) c[1] = c[1].slice(0, -1) + (c[1].slice(-1) === "F" ? "M" : "F"); // mai due figure uguali in campo
    Array.prototype.forEach.call(lati, function(l, i){
      var d = document.createElement("div"); d.className = "cu-campo" + (i ? " dx" : ""); d.setAttribute("aria-hidden", "true");
      d.innerHTML = ["base","lancio","colpo","vittoria"].map(function(q){ return "<i data-p=\"" + q + "\"" + (q === "base" ? " class=\"su\"" : "") + " style=\"background-image:url(" + url(c[i], q) + ")\"></i>"; }).join("");
      l.insertBefore(d, l.firstChild); colori(l, p[i].lega); campo[i] = d;
    });
    campo.figure = c;
  }
  function urto(){ var k = turno++ % 2; posa(k, "colpo", 700); posa(1 - k, "lancio", 700); }
  function esito(v){ if (v === null) return; posa(v, "vittoria"); posa(1 - v, "colpo"); }
  /* Chi ha vinto esulta: figura da mettere accanto alla trottola nel risultato e nella fine partita */
  function esulta(p, lato){ var c = lato != null && campo.figure && campo.figure[lato] ? campo.figure[lato] : custode(p); return fondo(c, "vittoria", "cu-esulta"); }

  /* ---------- Profilo: lei o lui per la propria Lega ---------- */
  function scelta(k){
    var f = LEGHE[lega(k)];
    return "<div class=\"cu-scelta\" role=\"group\" aria-label=\"Il tuo Custode\">" + ["F","M"].map(function(g){
      return "<button type=\"button\" data-custode=\"" + g + "\" aria-pressed=\"" + (mio() === g) + "\" aria-label=\"" + f.nome + ", " + (g === "F" ? "lei" : "lui") + "\"><img src=\"" + url(f.f + g, "viso") + "\" alt=\"\"></button>"; }).join("") +
      "<span>Il Custode che lancia le tue trottole. La scelta resta su questo telefono.</span></div>";
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-custode]"); if (!b) return;
    scegli(b.getAttribute("data-custode"));
    document.querySelectorAll("[data-custode]").forEach(function(x){ x.setAttribute("aria-pressed", String(x === b)); });
  });
  function viso(k){ return "<img class=\"cu-viso\" src=\"" + url(LEGHE[lega(k)].f + mio(), "viso") + "\" alt=\"\">"; }

  window.CUSTODI = { scalda: scalda, figura: custode, colori: colori, mio: mio, scegli: scegli, anello: anello, lancia: lancia, battle: battle, urto: urto, esito: esito, esulta: esulta, scelta: scelta, viso: viso };
})();
