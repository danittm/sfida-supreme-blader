/* Lingua del gioco (inglese in prova dal 23/12/2026, scelta di Claude col via libera di Daniele).
   - Si sceglie in fondo alla Home e al Profilo («English» / «Italiano») e resta sul dispositivo (ssb_lingua).
   - Senza scelta resta l'italiano; l'inglese si sceglie col pulsante o con ?lang=en nel link.
   - In italiano questo file non fa nulla: il gioco resta esattamente com'era.
   - In inglese traduce i testi mentre compaiono (testi, placeholder, aria-label, title, scritte sul canvas,
     finestre di conferma) con il dizionario di assets/lingua-en.js: frasi intere e pezzi di frase
     (dal più lungo al più corto), più poche regole per le frasi con numeri e nomi.
   - Non si traducono i testi scritti dai giocatori dentro i campi, né ciò che sta in [translate="no"].
   Wiki, guida veloce, email e notifiche restano in italiano per ora (seconda fase). */
(function(){
  "use strict";
  var L = null;
  try { L = localStorage.getItem("ssb_lingua"); } catch(e){}
  try { var q = new URLSearchParams(location.search).get("lang"); if (q === "en" || q === "it"){ L = q; localStorage.setItem("ssb_lingua", q); } } catch(e){}
  // Senza scelta resta l'italiano: i giocatori sono soprattutto italiani e molti telefoni sono in inglese.
  if (L !== "it" && L !== "en") L = "it";
  window.SSB_LINGUA = L;
  window.ssbLingua = function(nuova){
    try { localStorage.setItem("ssb_lingua", nuova); } catch(e){}
    location.reload();
  };
  document.documentElement.lang = L;
  var D = window.SSB_EN;
  if (L !== "en" || !D) return;

  var REGOLE = window.SSB_EN_REGOLE || [];
  // «Orbita» dentro una frase è quasi sempre il nome di un pezzo (Orbita Bassa 3…): da sola si traduce, dentro no
  var NO_PEZZI = { "Orbita": 1, "Orbite": 1 };
  var chiavi = Object.keys(D).filter(function(k){ return !NO_PEZZI[k] && k.length >= 4 && (k.indexOf(" ") >= 0 || k.length >= 6); })
    .sort(function(a, b){ return b.length - a.length; });
  function esc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  var PEZZI = null;
  try { PEZZI = new RegExp("(?<![A-Za-zÀ-ÿ])(" + chiavi.map(esc).join("|") + ")(?![A-Za-zÀ-ÿ])", "g"); }
  catch(e){ try { PEZZI = new RegExp("(" + chiavi.map(esc).join("|") + ")(?![A-Za-zÀ-ÿ])", "g"); } catch(x){ PEZZI = null; } }

  var fatto = new WeakMap();
  // Memoria delle frasi già tradotte: l'arena ridisegna le stesse scritte a ogni fotogramma
  var memo = Object.create(null), nMemo = 0;
  function traduci(t){
    if (!t || !/[A-Za-zÀ-ÿ]/.test(t)) return t;
    var g = memo[t];
    if (g !== undefined) return g;
    g = traduciOra(t);
    if (nMemo > 4000){ memo = Object.create(null); nMemo = 0; }
    memo[t] = g; nMemo++;
    return g;
  }
  function traduciOra(t){
    var m = t.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
    if (D.hasOwnProperty(core)) return m[1] + D[core] + m[3];
    var out = core;
    for (var i = 0; i < REGOLE.length; i++){
      var r = REGOLE[i];
      if (r[0].test(out)){ out = out.replace(r[0], r[1]); r[0].lastIndex = 0; }
    }
    if (PEZZI) out = out.replace(PEZZI, function(x){ return D[x]; });
    return m[1] + out + m[3];
  }
  window.ssbT = traduci;
  function salta(el){
    for (var e = el; e && e.nodeType === 1; e = e.parentElement){
      var tag = e.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || tag === "NOSCRIPT") return true;
      if (e.getAttribute("translate") === "no" || e.isContentEditable) return true;
    }
    return false;
  }
  function testo(n){
    var v = n.nodeValue;
    if (fatto.get(n) === v) return;
    if (salta(n.parentElement)){ fatto.set(n, v); return; }
    var t = traduci(v);
    fatto.set(n, t);
    if (t !== v) n.nodeValue = t;
  }
  var ATTR = ["placeholder", "aria-label", "title", "alt"];
  function attributi(el){
    if (salta(el)) return;
    for (var i = 0; i < ATTR.length; i++){
      var a = ATTR[i], v = el.getAttribute(a);
      if (!v) continue;
      var k = "ssbT_" + a;
      if (el[k] === v) continue;
      var t = traduci(v);
      el[k] = t;
      if (t !== v) el.setAttribute(a, t);
    }
    if (el.tagName === "INPUT" && (el.type === "button" || el.type === "submit") && el.value){
      var tv = traduci(el.value); if (tv !== el.value) el.value = tv;
    }
  }
  function albero(root){
    if (!root) return;
    if (root.nodeType === 3){ testo(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1){ if (salta(root)) return; attributi(root); }
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    var n;
    while ((n = w.nextNode())){
      if (n.nodeType === 3) testo(n);
      else if (n.hasAttribute && (n.hasAttribute("placeholder") || n.hasAttribute("aria-label") || n.hasAttribute("title") || n.hasAttribute("alt") || n.tagName === "INPUT")) attributi(n);
    }
  }
  function avvia(){
    // Le parole inglesi della barra in basso sono più lunghe (Challenges, Tournaments): scritta un po' più piccola
    var st = document.createElement("style");
    st.textContent = "html[lang=en] .tab{font-size:10px;letter-spacing:-.2px}";
    document.head.appendChild(st);
    document.title = traduci(document.title);
    albero(document.body);
    new MutationObserver(function(lista){
      for (var i = 0; i < lista.length; i++){
        var r = lista[i];
        if (r.type === "characterData") testo(r.target);
        else if (r.type === "attributes") attributi(r.target);
        else for (var j = 0; j < r.addedNodes.length; j++) albero(r.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  // Scritte disegnate sul canvas (arena, immagine da condividere) e finestre del browser
  try {
    var C = CanvasRenderingContext2D.prototype;
    ["fillText", "strokeText", "measureText"].forEach(function(f){
      var o = C[f];
      C[f] = function(t){ var a = Array.prototype.slice.call(arguments); a[0] = traduci(String(t)); return o.apply(this, a); };
    });
  } catch(e){}
  ["alert", "confirm", "prompt"].forEach(function(f){
    var o = window[f];
    if (o) window[f] = function(t){ var a = Array.prototype.slice.call(arguments); a[0] = traduci(String(t)); return o.apply(window, a); };
  });
  if (document.body) avvia(); else document.addEventListener("DOMContentLoaded", avvia);
})();
