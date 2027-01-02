/* Scene spettacolari sopra «Cielo acceso» (2/1/2027, sì di Daniele): suoni, quattro finali, premi uno alla volta, torneo, Lega, Combo montata.
   Solo aspetto e suono: esiti, punti, XP e salvataggi li decide sempre il gioco. Serve cielo.js, che va caricato prima. */
(function(){
  "use strict";
  var C = window.CUSTODI; if (!C) return;
  var D = "assets/cielo/", $ = function(i){ return document.getElementById(i); };
  function fermo(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function nodo(cls, html){ var e = document.createElement("div"); e.className = cls; if (html) e.innerHTML = html; return e; }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return "&#" + c.charCodeAt(0) + ";"; }); }
  function carica(n){ new Image().src = D + n + ".webp"; }

  /* ================= SUONI =================
     Tutto calcolato al momento, nessun file: risonanze del metallo, rumore filtrato e una sala con l'eco. C.audio la dà il gioco (rispetta «Audio: OFF»). */
  var uscita = null, rumoreB = null;
  function banco(){
    var x = C.audio && C.audio(); if (!x) return null;
    if (!uscita || uscita.x !== x){
      var comp = x.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.release.value = 0.18; comp.connect(x.destination);
      var ir = x.createBuffer(2, x.sampleRate * 1.3, x.sampleRate);
      for (var c=0;c<2;c++){ var d = ir.getChannelData(c); for (var i=0;i<d.length;i++) d[i] = (Math.random()*2-1) * Math.pow(1 - i/d.length, 3.2); }
      var eco = x.createConvolver(); eco.buffer = ir; var ge = x.createGain(); ge.gain.value = 0.22; eco.connect(ge); ge.connect(comp);
      var g = x.createGain(); g.gain.value = 0.9; g.connect(comp); g.connect(eco);
      rumoreB = x.createBuffer(1, x.sampleRate * 2, x.sampleRate); var r = rumoreB.getChannelData(0); for (var k=0;k<r.length;k++) r[k] = Math.random()*2-1;
      uscita = { x: x, g: g };
    }
    return uscita;
  }
  // Nota con attacco e coda; b = frequenza d'arrivo
  function nota(b, quando, f, dur, vol, tipo, arrivo, attacco){
    var x = b.x, t = x.currentTime + quando, o = x.createOscillator(), g = x.createGain();
    o.type = tipo || "sine"; o.frequency.setValueAtTime(f, t); if (arrivo) o.frequency.exponentialRampToValueAtTime(arrivo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (attacco || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(b.g); o.start(t); o.stop(t + dur + 0.02);
  }
  function rumore(b, quando, dur, vol, tipo, f, arrivo, q, attacco){
    var x = b.x, t = x.currentTime + quando, s = x.createBufferSource(), fl = x.createBiquadFilter(), g = x.createGain();
    s.buffer = rumoreB; s.loop = true; fl.type = tipo; fl.Q.value = q || 0.8; fl.frequency.setValueAtTime(f, t); if (arrivo) fl.frequency.exponentialRampToValueAtTime(arrivo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (attacco || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(b.g); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  var MODI = [1, 1.51, 2.13, 2.76, 3.61, 4.47]; // rapporti fra le risonanze di un anello di metallo colpito
  function metallo(b, quando, base, vol, coda){
    MODI.forEach(function(m, i){ nota(b, quando, base * m * (0.985 + Math.random()*0.03), coda * (1 - i*0.13), vol / (1 + i*0.75)); });
    rumore(b, quando, 0.05, vol * 2.2, "highpass", 3200);
  }
  var SUONI = {
    urto: function(b, forte){
      metallo(b, 0, 620 + Math.random()*260, forte ? 0.34 : 0.26, forte ? 1.15 : 0.5);
      nota(b, 0, forte ? 130 : 180, forte ? 0.4 : 0.16, forte ? 0.5 : 0.22, "sine", 42);
      if (forte){ metallo(b, 0.045, 410, 0.1, 0.9); rumore(b, 0, 0.34, 0.3, "lowpass", 2600, 160); }
    },
    soffio: function(b){ rumore(b, 0, 0.55, 0.34, "bandpass", 380, 2600, 1.4, 0.12); nota(b, 0, 190, 0.45, 0.1, "triangle", 760, 0.1); },
    // Boato della vittoria: folla che sale e due accordi larghi
    boato: function(b){
      [[620,1.1],[1150,1.6],[2300,2]].forEach(function(v, i){ rumore(b, i*0.03, 2.1, 0.3 / (1 + i*0.5), "bandpass", v[0], v[0]*1.25, v[1], 0.35); });
      [[0,[196,294,392]],[0.2,[262,392,523,659]]].forEach(function(a){ a[1].forEach(function(f){ nota(b, a[0], f, a[0] ? 1.3 : 0.24, 0.08, "sawtooth", 0, 0.02); nota(b, a[0], f*1.006, a[0] ? 1.3 : 0.24, 0.035, "sawtooth", 0, 0.02); }); });
      nota(b, 0.2, 98, 0.7, 0.3, "sine", 49);
    },
    xtreme: function(b){ rumore(b, 0, 0.3, 0.2, "bandpass", 300, 5000, 2, 0.26); nota(b, 0.28, 88, 1.5, 0.62, "sine", 26); rumore(b, 0.28, 1.6, 0.5, "lowpass", 3800, 90); metallo(b, 0.28, 330, 0.12, 1.6); },
    burst: function(b){ rumore(b, 0, 0.8, 0.46, "lowpass", 5200, 180); nota(b, 0, 120, 0.6, 0.7, "sine", 34); for (var i=0;i<7;i++) metallo(b, 0.07 + i*0.085 + Math.random()*0.05, 900 + Math.random()*1500, 0.09, 0.32); },
    over: function(b){ rumore(b, 0, 1, 0.42, "bandpass", 3400, 260, 1.6, 0.05); nota(b, 0, 920, 0.95, 0.16, "sawtooth", 120, 0.03); nota(b, 0.95, 90, 0.35, 0.3, "sine", 45); },
    spin: function(b){ for (var i=0;i<9;i++) metallo(b, 0.1*i + i*i*0.014, 780 - i*26, 0.045, 0.16); nota(b, 0, 240, 1.9, 0.12, "triangle", 48); },
    stella: function(b, n){ var f = [659,784,988,1175,1319,1568,1760][Math.min(6, n || 0)]; nota(b, 0, f, 0.7, 0.2); nota(b, 0.01, f*2.01, 0.5, 0.05); nota(b, 0.05, f*1.5, 0.6, 0.06); },
    livello: function(b){ [523,659,784,1047,1319].forEach(function(f, i){ nota(b, i*0.085, f, i === 4 ? 1.1 : 0.3, 0.09, "triangle"); nota(b, i*0.085, f*2, 0.3, 0.03); }); },
    clic: function(b, n){ metallo(b, 0, [1150, 860, 1480][n || 0], 0.14, 0.22); nota(b, 0, 210, 0.1, 0.2, "sine", 90); },
    sfida: function(b){ nota(b, 0, 73, 1.3, 0.45, "sine", 55); nota(b, 0.42, 73, 1.1, 0.5, "sine", 49); metallo(b, 0.42, 380, 0.1, 1.2); rumore(b, 0, 1.5, 0.1, "bandpass", 900, 1300, 1.2, 0.5); }
  };
  C.suono = function(nome, v){ var b = banco(); if (b && SUONI[nome]) try { SUONI[nome](b, v); } catch(e){} };
  /* Motore dell'anello: due voci quasi uguali che battono, l'aria attorno e le pale che passano */
  C.motore = function(){
    var b = banco(); if (!b) return null;
    var x = b.x, g = x.createGain(), f = x.createBiquadFilter(), a = x.createOscillator(), c = x.createOscillator(), pale = x.createOscillator(), pg = x.createGain(), tr = x.createGain(), s = x.createBufferSource(), bf = x.createBiquadFilter(), ag = x.createGain();
    a.type = c.type = "sawtooth"; a.frequency.value = 52; c.frequency.value = 52.8; f.type = "lowpass"; f.frequency.value = 260; f.Q.value = 5; g.gain.value = 0.0001; tr.gain.value = 0.75; pale.frequency.value = 9; pg.gain.value = 0.25;
    s.buffer = rumoreB; s.loop = true; bf.type = "bandpass"; bf.Q.value = 1.2; bf.frequency.value = 500; ag.gain.value = 0.05;
    a.connect(f); c.connect(f); f.connect(tr); s.connect(bf); bf.connect(ag); ag.connect(tr); pale.connect(pg); pg.connect(tr.gain); tr.connect(g); g.connect(b.g); [a, c, pale, s].forEach(function(o){ o.start(); });
    return {
      su: function(q){ var t = x.currentTime, h = 52 + 210*q*q; a.frequency.setTargetAtTime(h, t, .03); c.frequency.setTargetAtTime(h*1.014, t, .03); f.frequency.setTargetAtTime(260 + 2300*q*q, t, .03); pale.frequency.setTargetAtTime(9 + 26*q, t, .03); bf.frequency.setTargetAtTime(500 + 3200*q, t, .03); ag.gain.setTargetAtTime(.05 + .25*q, t, .05); g.gain.setTargetAtTime(.03 + .06*q, t, .05); },
      stop: function(){ var t = x.currentTime; g.gain.setTargetAtTime(.0001, t, .04); [a, c, pale, s].forEach(function(o){ o.stop(t + .3); }); }
    };
  };

  /* ================= I QUATTRO FINALI =================
     Dietro l'annuncio della telecronaca, per tutto il tempo in cui resta: stesso tocco per saltarli. */
  var FONDO = { xtreme: "finale-supernova", over: "finale-fuga", burst: "finale-frantumi", spin: "finale-orbita" }, scena = null;
  C.prepara = function(tipo, vince, lame){ scena = { tipo: FONDO[tipo] ? tipo : null, vince: vince, lame: lame }; if (scena.tipo) carica(FONDO[tipo]); };
  function tr(u, cls){ return u ? "<div class=\"fi-lama " + cls + "\"><img src=\"" + esc(u) + "\" alt=\"\"></div>" : ""; }
  C.finale = function(ov){
    var v = ov.querySelector(".cu-finale"); if (v) v.remove(); ov.removeAttribute("data-finale");
    if (!scena || !scena.tipo || scena.vince === null) return;
    var s = scena, w = s.lame[s.vince], l = s.lame[1 - s.vince], e = nodo("cu-finale fi-" + s.tipo); e.setAttribute("aria-hidden", "true"); ov.setAttribute("data-finale", s.tipo); scena = null;
    var h = "<div class=\"fi-fondo\" style=\"background-image:url(" + D + FONDO[s.tipo] + ".webp)\"></div>";
    if (s.tipo === "burst") for (var i=0;i<4;i++) h += tr(l, "fi-pezzo p" + i); else h += tr(l, "fi-perde");
    if (s.tipo !== "over" && s.tipo !== "burst") h += tr(w, "fi-vince");
    h += "<div class=\"fi-lampo\"></div>"; e.innerHTML = h; ov.insertBefore(e, ov.firstChild); C.suono(s.tipo);
  };

  /* ================= PREMI UNO ALLA VOLTA =================
     A tutto schermo, a fine partita: le stelle salgono e accendono il cielo, poi la barra degli XP, poi il livello. Un tocco salta
     alla fine, il successivo chiude. d = { stelle, totale, xp, prima, dopo, vinta, titolo, perche, novita (html già pulito), prossimo } */
  C.premi = function(d){
    var vecchia = document.querySelector(".cu-stelle"); if (vecchia) return;
    var POSTI = [[8,66],[20,34],[31,58],[43,24],[54,50],[66,28],[76,60],[88,36],[95,70],[60,78],[38,82],[14,86]], n = Math.min(d.stelle, 8), gia = Math.min(4, Math.max(0, d.totale - d.stelle)), linee = "", cielo = "", su = d.dopo.level > d.prima.level, timer = [], finito = false, i;
    for (i=1;i<12;i++) linee += "<line x1=\"" + POSTI[i-1][0] + "\" y1=\"" + POSTI[i-1][1] + "\" x2=\"" + POSTI[i][0] + "\" y2=\"" + POSTI[i][1] + "\"" + (i < gia ? " class=\"su\"" : "") + "/>";
    for (i=0;i<12;i++) cielo += "<i class=\"cp-s" + (i < gia ? " su" : "") + "\" style=\"left:" + POSTI[i][0] + "%;top:" + POSTI[i][1] + "%\">★</i>";
    var prima = document.activeElement, e = nodo("cu-stelle", "<div class=\"cu-premi\" aria-hidden=\"true\"><svg viewBox=\"0 0 100 100\" preserveAspectRatio=\"none\">" + linee + "</svg>" + cielo + "</div>" +
      "<div class=\"ct-carta\"><p class=\"ct-esito\">" + (d.vinta ? "Hai vinto!" : "Bella partita!") + "</p><h2>" + esc(d.titolo) + "</h2>" +
      "<div class=\"cu-xp\" aria-hidden=\"true\"><span class=\"cx-l\">Liv. " + d.prima.level + "</span><span class=\"cx-b\"><i style=\"width:" + d.prima.pct + "%\"></i></span><span class=\"cx-n\">+0 XP</span></div>" +
      "<p class=\"ct-perche\">" + esc(d.perche) + "</p><div class=\"ct-novita\">" + (d.novita || "") + "</div><p class=\"ct-tot\"><b>⭐ " + d.totale + (d.totale === 1 ? " stella" : " stelle") + "</b>" + (d.prossimo ? "<span>" + esc(d.prossimo) + "</span>" : "") + "</p>" +
      "<button type=\"button\" class=\"btn\" id=\"cu-stelle-si\">Continua</button></div>");
    e.setAttribute("role", "dialog"); e.setAttribute("aria-modal", "true"); e.setAttribute("aria-label", d.titolo);
    var c = e.querySelector(".cu-premi"), x = e.querySelector(".cu-xp"), st = e.querySelectorAll(".cp-s"), li = e.querySelectorAll("line"), barra = x.querySelector(".cx-b i"), num = x.querySelector(".cx-n"), et = x.querySelector(".cx-l");
    function dopo(f, ms){ timer.push(setTimeout(f, ms)); }
    function accendi(k){ st[gia + k].classList.add("su", "ora"); if (gia + k) li[gia + k - 1].classList.add("su"); }
    function barraPiena(){ barra.style.width = d.dopo.pct + "%"; et.textContent = "Liv. " + d.dopo.level; num.textContent = "+" + d.xp + " XP"; if (su) x.classList.add("salito"); }
    function fine(){ if (finito) return; finito = true; timer.forEach(clearTimeout); c.querySelectorAll(".cp-vola").forEach(function(v){ v.remove(); }); for (var k=0;k<n;k++) accendi(k); barraPiena(); e.classList.add("finito"); }
    function chiudi(){ timer.forEach(clearTimeout); finito = true; document.removeEventListener("keydown", tasti); e.remove(); if (prima && prima.isConnected) prima.focus({ preventScroll: true }); }
    function avanti(){ if (finito) chiudi(); else fine(); }
    function tasti(ev){ if (ev.key === "Escape") chiudi(); else if (ev.key === "Tab"){ ev.preventDefault(); $("cu-stelle-si").focus(); } }
    document.body.appendChild(e); document.addEventListener("keydown", tasti); e.onclick = avanti; $("cu-stelle-si").focus({ preventScroll: true });
    if (fermo()){ fine(); return; }
    var t = 500;
    for (i=0;i<n;i++) (function(k){
      dopo(function(){ var v = document.createElement("i"); v.className = "cp-vola"; v.textContent = "★"; v.style.setProperty("--x", POSTI[gia + k][0] + "%"); v.style.setProperty("--y", POSTI[gia + k][1] + "%"); c.appendChild(v);
        dopo(function(){ v.remove(); accendi(k); C.suono("stella", k); }, 480); }, t + k*420);
    })(i);
    t += n*420 + 300;
    dopo(function(){
      barra.style.width = (su ? 100 : d.dopo.pct) + "%"; var t0 = performance.now();
      (function conta(ora){ if (finito) return; var q = Math.max(0, Math.min(1, (ora - t0) / 750)); num.textContent = "+" + Math.round(d.xp * q) + " XP"; if (q < 1) requestAnimationFrame(conta); })(t0);
      if (su) dopo(function(){ C.suono("livello"); barra.style.transition = "none"; barra.style.width = "0"; void barra.offsetWidth; barra.style.transition = ""; barraPiena(); }, 850);
    }, t);
    dopo(fine, t + (su ? 1700 : 850));
  };

  /* ================= TORNEO ================= */
  var presentate = {};
  // Due figure mai uguali nella stessa partita
  function coppia(a, b){ var c = [C.figura(a), C.figura(b)]; if (c[0] === c[1]) c[1] = c[1].slice(0, -1) + (c[1].slice(-1) === "F" ? "M" : "F"); return c; }
  function figura(k, p){ return "<i style=\"background-image:url(" + D + k + "-" + p + ".webp)\"></i>"; }
  // Custode contro Custode, due secondi prima della partita. Un tocco salta. id: la stessa partita si presenta una volta sola
  C.presenta = function(a, b, titolo, id){
    if (fermo() || (id && presentate[id])) return; if (id) presentate[id] = 1;
    var c = coppia(a, b);
    var e = nodo("cu-sfida", "<div class=\"cs-fondo\"></div>" + [a, b].map(function(p, i){ return "<div class=\"cs-lato l" + i + "\">" + figura(c[i], "base") + "<b>" + esc(p.nome) + "</b></div>"; }).join("") + "<div class=\"cs-vs\">VS</div><div class=\"cs-tit\">" + esc(titolo) + "</div>");
    [a, b].forEach(function(p, i){ C.colori(e.children[i + 1], p.lega); });
    function via(){ e.classList.add("via"); setTimeout(function(){ e.remove(); }, 260); }
    e.onclick = via; document.body.appendChild(e); C.suono("sfida"); setTimeout(via, 2300);
  };
  /* Tabellone che si accende: partite = [{ a:{nome,lega,io}, b, vince: 0|1|null, tit }] */
  C.tabellone = function(partite){
    if (!partite.length || partite.length > 4) return "";
    function volto(f, perde){ return "<span class=\"ct-v" + (perde ? " perde" : "") + "\"><img src=\"" + D + f + "-viso.webp\" alt=\"\"></span>"; }
    return "<div class=\"cu-tab n" + partite.length + "\" aria-hidden=\"true\"><img class=\"ct-coppa\" src=\"" + D + "coppa.webp\" alt=\"\"><div class=\"ct-riga\">" + partite.map(function(m){
      var f = m.vince === 0 || m.vince === 1, c = coppia(m.a, m.b), w = f ? c[m.vince] : null;
      return "<div class=\"ct-m" + (f ? " fatta" : "") + (f ? " v" + m.vince : "") + (m.terzo ? " terzo" : "") + "\"><div class=\"ct-su\">" + (w ? volto(w) : "<span class=\"ct-v vuoto\">?</span>") + "</div><div class=\"ct-rami\"></div><div class=\"ct-giu\">" + volto(c[0], f && m.vince !== 0) + volto(c[1], f && m.vince !== 1) + "</div></div>";
    }).join("") + "</div></div>";
  };
  C.coppa = function(p){ C.suono("boato"); var c = C.figura(p); return "<div class=\"cu-coppa\" aria-hidden=\"true\"><div class=\"cc-raggi\"></div>" + figura(c, "vittoria") + "<img src=\"" + D + "coppa.webp\" alt=\"\"></div>"; };

  /* ================= SCELTA DELLA LEGA =================
     Un Custode a tutto schermo nel suo mondo. Conferma sempre il pulsante: il salvataggio resta quello del gioco. */
  var MONDO = { attacco: "ardax", difesa: "petrax", resistenza: "eonax" }, GIRO = ["attacco", "difesa", "resistenza"];
  C.stemma = function(k){ return "<img class=\"cu-stemma\" src=\"" + D + "stemma-" + MONDO[k] + ".webp\" alt=\"\">"; };
  C.meta = function(k){ return D + "meta-" + MONDO[k] + ".webp"; };
  // Appena entrati in un popolo: il suo obiettivo a tutto schermo, un tocco e via
  C.metaScena = function(k, t){
    var prima = document.activeElement, e = nodo("cu-lega cu-meta", "<div class=\"cl-mondo\" style=\"background-image:url(" + C.meta(k) + ")\"></div><div class=\"cl-carta\">" + C.stemma(k) +
      "<p class=\"cl-tipo\">Ora sei " + esc(t.nome) + "</p><h2>" + esc(t.meta) + "</h2><p class=\"cl-storia\">Ogni stella che riaccendi ti porta più vicino.</p><button type=\"button\" class=\"btn\" id=\"cu-meta-si\">Cominciamo</button></div>");
    function chiudi(){ document.removeEventListener("keydown", tasti); e.remove(); if (prima && prima.isConnected) prima.focus({ preventScroll: true }); }
    function tasti(ev){ if (ev.key === "Escape") chiudi(); else if (ev.key === "Tab"){ ev.preventDefault(); $("cu-meta-si").focus(); } }
    e.setAttribute("role", "dialog"); e.setAttribute("aria-modal", "true"); e.setAttribute("aria-label", t.meta); C.colori(e, k);
    document.body.appendChild(e); document.addEventListener("keydown", tasti); $("cu-meta-si").onclick = chiudi; $("cu-meta-si").focus({ preventScroll: true });
  };
  C.legaScena = function(k, mia, testi, conferma){
    var prima = document.activeElement, e = nodo("cu-lega"); e.setAttribute("role", "dialog"); e.setAttribute("aria-modal", "true"); e.setAttribute("aria-label", "Scegli la tua Lega"); GIRO.forEach(function(q){ carica("mondo-" + MONDO[q]); carica("meta-" + MONDO[q]); });
    function chiudi(){ document.removeEventListener("keydown", tasti); e.remove(); if (prima && prima.isConnected) prima.focus({ preventScroll: true }); }
    function tasti(ev){ if (ev.key === "Escape") chiudi(); else if (ev.key === "ArrowRight") gira(1); else if (ev.key === "ArrowLeft") gira(-1); else if (ev.key === "Tab"){ var b = e.querySelectorAll("button"), u = ev.shiftKey ? b[0] : b[b.length-1]; if (document.activeElement === u || !e.contains(document.activeElement)){ ev.preventDefault(); b[ev.shiftKey ? b.length-1 : 0].focus(); } } }
    function gira(n){ k = GIRO[(GIRO.indexOf(k) + n + 3) % 3]; C.suono("clic", 0); disegna(n); }
    function disegna(n){
      var t = testi[k], g = C.mio(); C.colori(e, k); e.style.setProperty("--da", (n || 0) * 40 + "%");
      e.innerHTML = "<div class=\"cl-mondo\" style=\"background-image:url(" + D + "mondo-" + MONDO[k] + ".webp)\"></div><div class=\"cl-fig\">" + figura(MONDO[k] + g, "base") + "</div>" +
        "<button type=\"button\" class=\"cl-x\" aria-label=\"Chiudi\">✕</button><button type=\"button\" class=\"cl-f sx\" aria-label=\"Lega precedente\">‹</button><button type=\"button\" class=\"cl-f dx\" aria-label=\"Lega successiva\">›</button>" +
        "<div class=\"cl-carta\"><div class=\"cl-punti\" aria-hidden=\"true\">" + GIRO.map(function(q){ return "<i" + (q === k ? " class=\"su\"" : "") + "></i>"; }).join("") + "</div><h2>" + C.stemma(k) + esc(t.nome) + "</h2><p class=\"cl-tipo\">" + esc(t.tipo) + " · " + esc(t.batte) + "</p><p class=\"cl-motto\">«" + esc(t.motto) + "»</p><p class=\"cl-storia\">" + esc(t.storia) + "</p><div class=\"cl-meta\"><b>" + esc(t.meta) + "</b><span>" + esc(t.missione) + "</span></div>" +
        "<div class=\"cl-chi\" role=\"group\" aria-label=\"Il tuo Custode\">" + ["F","M"].map(function(q){ return "<button type=\"button\" data-q=\"" + q + "\" aria-pressed=\"" + (q === g) + "\">" + (q === "F" ? "Lei" : "Lui") + "</button>"; }).join("") + "</div>" +
        (t.attesa && k !== mia ? "<button type=\"button\" class=\"btn\" id=\"cu-lega-si\" disabled>Puoi entrare dal " + esc(t.attesa) + "</button></div>" : "<button type=\"button\" class=\"btn" + (k === mia ? " ghost" : "") + "\" id=\"cu-lega-si\">" + (k === mia ? "Lascia la Lega" : (k === "difesa" ? "Entra nei " : "Entra negli ") + esc(t.nome)) + "</button></div>");
      e.querySelector(".cl-x").onclick = chiudi; e.querySelector(".sx").onclick = function(){ gira(-1); }; e.querySelector(".dx").onclick = function(){ gira(1); };
      e.querySelectorAll("[data-q]").forEach(function(b){ b.onclick = function(){ C.scegli(b.getAttribute("data-q")); C.suono("clic", 2); disegna(0); e.querySelector("[data-q=" + C.mio() + "]").focus(); }; });
      $("cu-lega-si").onclick = function(){ if (k !== mia) C.suono("boato"); chiudi(); Promise.resolve(conferma(k)).then(function(v){ if (k !== mia && v !== false) C.metaScena(k, testi[k]); }); };
    }
    var x0 = null; e.addEventListener("pointerdown", function(ev){ x0 = ev.clientX; }); e.addEventListener("pointerup", function(ev){ if (x0 !== null && Math.abs(ev.clientX - x0) > 50) gira(ev.clientX < x0 ? 1 : -1); x0 = null; });
    document.body.appendChild(e); disegna(0); document.addEventListener("keydown", tasti); $("cu-lega-si").focus({ preventScroll: true });
  };

  /* ================= COMBO CHE SI MONTA =================
     Punta sotto, Orbita in mezzo, Lama sopra: si muove solo il pezzo appena cambiato. */
  var vista = {};
  C.pezzo = function(tipo, id){ var n = (tipo === "ratchet" ? "orbita-" : "punta-") + id; return /^(orbita-(3-60|4-60|5-70|9-80)|punta-(flat|rush|point|needle|ball|orb))$/.test(n) ? D + n + ".webp" : ""; };
  C.monta = function(idx, ids, lama, icone, lega){
    var chiave = ids.join("|"), prima = vista.idx === idx ? vista.ids : [null, null, null], tutti = prima.every(function(v){ return v === null; }), nuovi = 0;
    var h = [["punta", C.pezzo("punte", ids[2]), 2], ["orbita", C.pezzo("ratchet", ids[1]), 1], ["lama", lama, 0]].map(function(p, i){
      var id = ids[p[2]]; if (!id) return "";
      var ora = prima[p[2]] !== id, rit = tutti ? i * 170 : 0;
      if (ora){ nuovi++; if (!fermo()) setTimeout(function(){ C.suono("clic", p[2]); }, rit + 260); }
      return "<span class=\"cm-" + p[0] + (ora ? " cade" : "") + "\" style=\"animation-delay:" + rit + "ms\">" + (p[1] ? "<img src=\"" + esc(p[1]) + "\" alt=\"\">" : "<em>" + esc(icone[p[2]] || "") + "</em>") + "</span>";
    }).join("");
    vista = { idx: idx, ids: ids.slice() };
    var e = nodo("cu-monta" + (ids.every(Boolean) ? " pronta" : "") + (nuovi && chiave ? " scossa" : ""), h); e.setAttribute("aria-hidden", "true"); C.colori(e, lega); return e;
  };
  C.smonta = function(){ vista = {}; };
})();
