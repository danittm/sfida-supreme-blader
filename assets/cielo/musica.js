/* Musica di sottofondo (2/1/2027, richiesta di Daniele): morbida, mai uguale, si spegne con «Musica: ON» in Home.
   Nessun file audio: accordi larghi, un basso e poche note leggere, calcolati al momento. Serve cielo.js. */
(function(){
  "use strict";
  var C = window.CUSTODI; if (!C) return;
  var VOLUME = 0.5, BATTUTA = 4.8; // secondi per accordo
  // Giro di accordi (frequenze delle note, la prima è il basso): La minore, Fa, Do, Sol, Re minore, Fa, Do, Mi minore
  var GIRO = [[110,220,261.6,329.6,493.9],[87.3,220,261.6,349.2,392],[130.8,196,261.6,329.6,493.9],[98,196,246.9,293.7,440],
    [146.8,220,293.7,349.2,523.3],[87.3,174.6,261.6,349.2,440],[130.8,196,261.6,392,587.3],[82.4,196,246.9,329.6,392]];
  var SCALA = [440,523.3,587.3,659.3,784,880,1046.5]; // note leggere: stanno bene su tutti gli accordi

  function strada(x, arrivo){
    var g = x.createGain(), f = x.createBiquadFilter(), d = x.createDelay(1), r = x.createGain(), e = x.createGain();
    g.gain.value = 0.0001; f.type = "lowpass"; f.frequency.value = 1500; d.delayTime.value = 0.6; r.gain.value = 0.34; e.gain.value = 0.4;
    f.connect(g); f.connect(d); d.connect(r); r.connect(d); d.connect(e); e.connect(g); g.connect(arrivo);
    return { x: x, g: g, in: f };
  }
  function voce(s, t, f, dur, vol, tipo, sale, scende){
    var o = s.x.createOscillator(), g = s.x.createGain(); o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + sale); g.gain.setValueAtTime(vol, t + Math.max(sale, dur - scende)); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(s.in); o.start(t); o.stop(t + dur + 0.05);
  }
  function goccia(s, t, f, vol){
    [[f, vol, 1.5], [f * 2, vol * 0.18, 0.6]].forEach(function(v){
      var o = s.x.createOscillator(), g = s.x.createGain(); o.frequency.value = v[0];
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v[1], t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + v[2]);
      o.connect(g); g.connect(s.in); o.start(t); o.stop(t + v[2] + 0.05);
    });
  }
  /* Una battuta. In partita resta lo stesso giro con un battito basso e meno note: l'attenzione va alle trottole. */
  function battuta(s, t, n, partita){
    var a = GIRO[n % GIRO.length], i, passo = BATTUTA / 8, riposo = Math.floor(n / 8) % 3 === 2; // ogni tre giri, uno senza note leggere
    a.slice(1).forEach(function(f, k){ voce(s, t, f * 0.9985, BATTUTA + 1.6, 0.05 / (1 + k * 0.25), "triangle", 1.5, 2); voce(s, t, f * 1.002, BATTUTA + 1.6, 0.028 / (1 + k * 0.25), "sine", 1.5, 2); });
    voce(s, t, a[0], BATTUTA + 0.4, 0.11, "sine", 0.5, 1.2);
    if (partita) for (i=0;i<8;i++) voce(s, t + i * passo, a[0], 0.34, i % 4 === 0 ? 0.13 : 0.065, "triangle", 0.02, 0.26);
    else if (!riposo){
      var q = Math.floor(Math.random() * SCALA.length);
      for (i=0;i<8;i++) if (Math.random() < (i % 4 === 0 ? 0.62 : 0.26)){ q = Math.max(0, Math.min(SCALA.length - 1, q + Math.floor(Math.random() * 5) - 2)); goccia(s, t + i * passo + Math.random() * 0.03, SCALA[q], 0.05 + Math.random() * 0.025); }
    }
  }

  function leggi(){ try { return localStorage.getItem("ssb_musica") !== "0"; } catch(e){ return true; } }
  var accesa = leggi(), toccato = false, s = null, prossima = 0, n = 0, partita = false, basso = 1, orologio = null, torna = null;
  function livello(v, in_){ if (!s) return; var t = s.x.currentTime; s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(Math.max(0.0001, v), t, in_ || 0.5); }
  function giusto(){ return VOLUME * basso * (partita ? 0.75 : 1); }
  function avanti(){
    if (!s || document.hidden) return;
    var t = s.x.currentTime; if (prossima < t) prossima = t + 0.1;
    while (prossima < t + 2.5){ battuta(s, prossima, n++, partita); prossima += BATTUTA; }
  }
  function parti(){
    if (!accesa || !toccato || orologio || document.hidden) return;
    var x = C.audio && C.audio(); if (!x) return;
    if (!s || s.x !== x) s = strada(x, x.destination);
    prossima = 0; avanti(); livello(giusto(), 1.2); orologio = setInterval(avanti, 1000);
  }
  // Le note già in programma finiscono da sole, a volume zero, sulla strada vecchia
  function ferma(){ clearInterval(orologio); orologio = null; livello(0, 0.15); if (s){ var v = s; setTimeout(function(){ v.g.disconnect(); }, 900); s = null; } }
  C.musica = {
    accesa: function(){ return accesa; },
    suona: function(){ return !!orologio; },
    metti: function(v){ accesa = v; try { localStorage.setItem("ssb_musica", v ? "1" : "0"); } catch(e){} if (v) parti(); else ferma(); },
    audio: function(on){ if (on) parti(); else ferma(); }, // segue «Audio: OFF»
    partita: function(v){ if (partita === v) return; partita = v; livello(giusto(), 0.8); },
    // Si abbassa mentre succede qualcosa che va sentito; ms = quanto dura (senza, finché non si richiama con 1)
    abbassa: function(q, ms){ basso = q; clearTimeout(torna); livello(giusto(), q < 1 ? 0.08 : 0.9); if (ms) torna = setTimeout(function(){ basso = 1; livello(giusto(), 0.9); }, ms); },
    _prova: { strada: strada, battuta: battuta, BATTUTA: BATTUTA, VOLUME: VOLUME }
  };
  // I telefoni lasciano partire l'audio solo dopo un tocco
  ["click", "keydown"].forEach(function(e){ document.addEventListener(e, function(){ toccato = true; if (s && s.x.state !== "running") s.x.resume(); parti(); }, true); });
  // Fuori dal gioco silenzio, e non si ferma la musica di altre app
  document.addEventListener("visibilitychange", function(){ if (document.hidden) ferma(); else parti(); });
  try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch(e){}
  // Colpi, lancio e finali stanno sempre sopra la musica
  var suono = C.suono, motore = C.motore, LUNGHI = { boato: 2600, xtreme: 2600, burst: 2200, over: 2000, spin: 2600, sfida: 1800, livello: 1500 };
  C.suono = function(nome, v){ if (LUNGHI[nome]) C.musica.abbassa(0.25, LUNGHI[nome]); return suono(nome, v); };
  C.motore = function(){ var m = motore(); if (!m) return m; C.musica.abbassa(0.2); var stop = m.stop; m.stop = function(){ C.musica.abbassa(1); return stop(); }; return m; };
})();
