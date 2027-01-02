/* Schermate di passaggio fra le sezioni e cambio dei pezzi a tutto schermo (2/1/2027, richieste di Daniele).
   Solo aspetto: la pagina nuova è già pronta sotto, e i pezzi li cambia sempre il gioco. Serve scene.js, che va caricato prima. */
(function(){
  "use strict";
  var C = window.CUSTODI; if (!C) return;
  var D = "assets/cielo/", MONDO = { attacco: "ardax", difesa: "petrax", resistenza: "eonax" };
  function fermo(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
  function img(n, cls){ return "<img class=\"" + cls + "\" src=\"" + D + n + ".webp\" alt=\"\">"; }

  /* ================= PASSAGGI =================
     Solo fra le sezioni della barra, il Profilo e il Cielo, e solo se chi gioca ha appena toccato qualcosa: mai nelle partite, mai nella guida.
     La prima volta di ogni sezione dura un secondo, poi mezzo. Un tocco la toglie. */
  var SEZ = {
    home: { t: "Home", s: "Il cielo ti aspetta", f: "mondo" },
    profilo: { t: "Profilo", s: "Il tuo Custode", f: "mondo" },
    cielo: { t: "Il cielo", s: "Riaccendi le stelle", f: "meta" },
    sfide: { t: "Sfide", s: "Chi affronti oggi?", f: "arena-finale" },
    tornei: { t: "Tornei", s: "Una sola coppa", f: "arena-finale" },
    club: { t: "Club", s: "Più forti insieme", f: "popoli" },
    combo: { t: "Combo", s: "Monta la tua trottola", f: "mondo" }
  }, DI = {};
  [["home", "home"], ["profilo", "profile"], ["cielo", "premi"], ["sfide", "quick-menu online-duels"], ["tornei", "tourney-menu online-menu"], ["club", "clubs club"], ["combo", "deck"]].forEach(function(x){
    x[1].split(" ").forEach(function(n){ DI["screen-" + n] = x[0]; });
  });
  var ora = "home", viste = {}, tocco = 0, aperto = null;
  ["pointerdown", "keydown"].forEach(function(e){ document.addEventListener(e, function(){ tocco = Date.now(); }, true); });
  function via(){ if (!aperto) return; var e = aperto; aperto = null; e.classList.add("via"); setTimeout(function(){ e.remove(); }, 240); }
  // lega = quella di chi gioca; muto = guida in corso
  C.passaggio = function(schermata, lega, muto){
    var k = DI[schermata] || null, prima = ora; ora = k || "altro";
    if (!k || k === prima || prima === "altro" && k !== "home" || muto || fermo() || Date.now() - tocco > 4000 || document.querySelector(".cu-stelle,.cu-lega")) return;
    if (aperto){ aperto.remove(); aperto = null; }
    var z = SEZ[k], m = MONDO[lega] || "ardax", lunga = !viste[k], e = document.createElement("div"), v = C.mio(), f;
    viste[k] = 1;
    var fondo = z.f === "mondo" || z.f === "meta" ? z.f + "-" + m : z.f;
    f = k === "tornei" ? img("coppa", "pa-coppa") : k === "combo" ? img("punta-flat", "pa-pz q2") + img("orbita-3-60", "pa-pz q1") + "<img class=\"pa-pz q0\" src=\"assets/lama-supernova.jpg\" alt=\"\">" :
      k === "sfide" ? img(m + v + "-lancio", "pa-fig sx") + img((m === "petrax" ? "eonax" : "petrax") + (v === "F" ? "M" : "F") + "-lancio", "pa-fig dx") :
      k === "club" || k === "cielo" ? "" : img(m + v + (k === "home" ? "-vittoria" : "-base"), "pa-fig");
    e.className = "cu-passa pa-" + k + (lunga ? " lunga" : ""); e.setAttribute("aria-hidden", "true"); C.colori(e, lega);
    e.innerHTML = "<div class=\"pa-fondo\" style=\"background-image:url(" + D + fondo + ".webp)\"></div>" + f + "<div class=\"pa-tit\"><b>" + z.t + "</b><span>" + z.s + "</span></div>";
    document.body.appendChild(e); aperto = e; e.onclick = via;
    if (lunga) C.suono("soffio");
    setTimeout(function(){ if (aperto === e) via(); }, lunga ? 1000 : 480);
  };
  // I fondi arrivano con calma, dopo la prima schermata
  window.addEventListener("load", function(){ setTimeout(function(){ ["arena-finale", "popoli", "coppa", "orbita-3-60", "punta-flat"].forEach(function(n){ new Image().src = D + n + ".webp"; }); }, 2500); });

  /* ================= CAMBIO DEI PEZZI A TUTTO SCHERMO =================
     La scheda della combo diventa grande quanto lo schermo: il pezzo scelto in mezzo, gli altri due ai lati, sotto le miniature.
     d = { idx, tipo, pezzi: [lama, orbita, punta] (immagini), ids, icone, valori: {a,d,s} o null, dom, avviso (capitana che manca), chiudi } */
  var prima = null, CHI = ["lame", "ratchet", "punte"], NOME = { lame: "la Lama", ratchet: "l'Orbita", punte: "la Punta" };
  C.officina = function(card, d){
    var entra = !prima || prima.idx !== d.idx, i = CHI.indexOf(d.tipo), nuovo = entra || prima.tipo !== d.tipo || prima.ids[i] !== d.ids[i], cambiato = !entra && prima.ids.join() !== d.ids.join();
    card.classList.add("piena"); if (entra) card.classList.add("entra"); C.colori(card, d.dom);
    card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true"); card.setAttribute("aria-label", "Cambia " + NOME[d.tipo]);
    var fondo = document.createElement("div"); fondo.className = "of-fondo"; fondo.style.backgroundImage = "url(" + D + "mondo-" + (MONDO[d.dom] || "ardax") + ".webp)"; card.insertBefore(fondo, card.firstChild);
    var p = document.createElement("div"); p.className = "of-palco of-" + d.tipo; p.setAttribute("aria-hidden", "true");
    p.innerHTML = "<div class=\"of-luce\"></div>" + d.pezzi.map(function(u, k){
      return "<span class=\"of-pz z" + k + (k === i ? " su" + (nuovo ? " cade" : "") : "") + "\">" + (u ? "<img src=\"" + esc(u) + "\" alt=\"\">" : "<em>" + esc(d.icone[k] || "?") + "</em>") + "</span>";
    }).join("") + (cambiato ? "<div class=\"of-onda\"></div>" : "");
    // Che cosa è cambiato rispetto a prima
    if (cambiato && prima.valori && d.valori){
      var v = [["Attacco", "a"], ["Difesa", "d"], ["Stamina", "s"]].map(function(x){ return [x[0], Math.round((d.valori[x[1]] - prima.valori[x[1]]) * 10) / 10]; }).filter(function(x){ return x[1]; });
      p.innerHTML += "<div class=\"of-delta\">" + v.map(function(x){ return "<b class=\"" + (x[1] > 0 ? "piu" : "meno") + "\"><span>" + x[0] + "</span> " + (x[1] > 0 ? "+" : "−") + Math.abs(x[1]) + "</b>"; }).join("") + "</div>";
    }
    card.insertBefore(p, card.querySelector(".cc-corpo"));
    var b = document.createElement("button"); b.type = "button"; b.className = "btn of-fatto"; b.textContent = "Fatto"; b.onclick = d.chiudi; card.appendChild(b);
    card.querySelector(".cc-piu").textContent = "✕"; card.querySelector(".cc-testa").setAttribute("aria-label", "Chiudi il cambio dei pezzi");
    card.addEventListener("keydown", function(ev){
      if (ev.key === "Escape"){ ev.preventDefault(); d.chiudi(); return; }
      if (ev.key !== "Tab") return;
      var q = card.querySelectorAll("button"), u = ev.shiftKey ? q[0] : q[q.length - 1]; if (document.activeElement === u){ ev.preventDefault(); (ev.shiftKey ? q[q.length - 1] : q[0]).focus(); }
    });
    if (d.avviso){ var w = document.createElement("span"); w.className = "ov-state fix"; w.textContent = d.avviso; card.querySelector(".cc-txt").appendChild(w); }
    if (cambiato && nuovo) C.suono("clic", i);
    prima = { idx: d.idx, tipo: d.tipo, ids: d.ids.slice(), valori: d.valori };
  };
  C.officinaVia = function(){ prima = null; };
})();
