  var modoProva = "A";
  function tendenzaHtml(bey, st){
    if (!st) return "<div class=\"cc-val\"><span class=\"cc-manca\">Manca: " + esc2(beyMissing(bey).join(", ")) + "</span></div>";
    var K = [["attacco", "Attacco", st.v.a], ["difesa", "Difesa", st.v.d], ["resistenza", "Stamina", st.v.s]], tot = st.v.a + st.v.d + st.v.s;
    var o = K.slice().sort(function(x, y){ return y[2] - x[2]; }), d = (o[0][2] - o[1][2]) / tot, dom = PART_TYPE_NAME[st.dom];
    var verso = (st.dom === "attacco" ? "l'" : "la ") + "<b class=\"t-" + st.dom + "\">" + dom + "</b>";
    var frase = d >= 0.2 ? "Va decisamente verso " + verso : d >= 0.08 ? "Va verso " + verso : d > 0 ? "Equilibrata, un po' più verso " + verso : "Equilibrata";
    var h = "<p class=\"td-fr\">" + frase + "</p>";
    if (modoProva === "A") h += "<div class=\"td-a\" aria-hidden=\"true\">" + K.map(function(k){ return "<i class=\"b-" + k[0] + "\" style=\"flex-grow:" + k[2] + "\"></i>"; }).join("") + "</div><div class=\"cc-val\">" +
      K.map(function(k){ return "<span><i class=\"td-p b-" + k[0] + "\"></i>" + k[1] + " <b>" + k[2] + "</b></span>"; }).join("") + "</div>";
    if (modoProva === "B") h += K.map(function(k){ return "<div class=\"td-b\"><span>" + k[1] + "</span><div><i class=\"b-" + k[0] + "\" style=\"width:" + Math.min(100, Math.round(k[2] / 22 * 100)) + "%\"></i></div><b>" + k[2] + "</b></div>"; }).join("");
    if (modoProva === "C"){
      var q = K.map(function(k){ return Math.pow(k[2], 2); }), sm = q[0] + q[1] + q[2], P = [[110, 22], [30, 138], [190, 138]], x = 0, y = 0;
      q.forEach(function(n, i){ x += P[i][0] * n / sm; y += P[i][1] * n / sm; });
      h += "<svg class=\"td-c\" viewBox=\"0 0 220 168\" aria-hidden=\"true\"><path d=\"M110 22 30 138H190Z\" class=\"td-tri\"/><path d=\"M110 99.3V22M110 99.3 30 138M110 99.3 190 138\" class=\"td-ass\"/>" +
        P.map(function(z, i){ return "<circle cx=\"" + z[0] + "\" cy=\"" + z[1] + "\" r=\"7\" class=\"f-" + K[i][0] + "\"/>"; }).join("") +
        "<text x=\"110\" y=\"10\">Attacco " + K[0][2] + "</text><text x=\"38\" y=\"161\">Difesa " + K[1][2] + "</text><text x=\"182\" y=\"161\">Stamina " + K[2][2] + "</text>" +
        "<circle cx=\"" + x + "\" cy=\"" + y + "\" r=\"11\" class=\"td-o f-" + st.dom + "\"/></svg>";
    }
    return "<div class=\"td\">" + h + "</div>";
  }
  function renderOverviewCard(bey, idx, ready){
    var complete = beyComplete(bey), st = complete ? beyStats(bey) : null, vis = st ? TYPE_VIS[st.dom] : null;
    var name = complete ? comboGreekName(bey) : "Combo " + (idx + 1);
    var aperta = deckEdit.aperta === idx;
    var L = bey.lama ? partById("lame", bey.lama) : null, img = bey.lama ? lamaImgUrl(bey.lama) : "";
    var card = document.createElement("div");
    card.className = "ov-combo cc" + (ready ? "" : " fix");
    card.innerHTML =
      "<button type=\"button\" class=\"cc-testa\" aria-expanded=\"" + aperta + "\">" +
        "<span class=\"cc-img" + (vis ? " aura" : "") + "\"" + (vis ? " style=\"--aura:" + vis.solid + ";background:linear-gradient(135deg," + vis.c1 + "," + vis.c2 + ")\"" : "") + " aria-hidden=\"true\">" +
          "<span>" + (L ? L.icon || "" : "?") + "</span>" + (img ? "<img src=\"" + img + "\" alt=\"\" onerror=\"this.remove()\">" : "") + "</span>" +
        "<span class=\"cc-txt\"><span class=\"cc-nome\">" + esc2(name) + "</span>" +
          (st ? "<span class=\"type-badge " + st.dom + "\">" + PART_TYPE_NAME[st.dom] + "</span>" : "") +
          (ready ? "" : "<span class=\"ov-state fix\">Da sistemare</span>") + "</span>" +
        "<span class=\"cc-piu\" aria-hidden=\"true\">" + (aperta ? "−" : "+") + "</span></button>" +
      (aperta ? "<div class=\"cc-corpo\"></div>" : "");
    card.querySelector(".cc-testa").addEventListener("click", function(){
      deckEdit.aperta = aperta ? -1 : idx; deckEdit.modifica = null;
      renderDeckBuilder(); tone(700, 0.07, "square", 0.04);
    });
    if (!aperta) return card;
    var corpo = card.querySelector(".cc-corpo");
    if (!premi.length) premi = PREMI_PROVA; caricaPezziExtra(premi);
    var kind = deckEdit.modifica || null;
    corpo.innerHTML = "<div class=\"cc-pezzi\">" + WIZ_KINDS.map(function(k){
      var id = bey[beyKeyOf(k)], p = id ? partById(k, id) : null;
      return "<button type=\"button\" class=\"cc-pz" + (k === kind ? " sel" : "") + "\" data-k=\"" + k + "\" aria-expanded=\"" + (k === kind) + "\"><span class=\"cc-et\">" + PART_KIND_NAME[k] + "</span><span class=\"cc-pn" + (p ? "" : " miss") + "\">" + (p ? esc2(k === "ratchet" ? p.race || p.name : p.name) : "Scegli") + "</span></button>";
    }).join("") + "</div>" + (kind ? "<div class=\"cc-riga\" role=\"group\" aria-label=\"" + PART_KIND_NAME[kind] + "\"></div><p class=\"cc-nota\" role=\"status\"></p>" : "") +
      tendenzaHtml(bey, st);
    corpo.querySelectorAll("[data-modo]").forEach(function(b){ b.addEventListener("click", function(){ modoProva = b.getAttribute("data-modo"); renderDeckBuilder(); }); });
    function centra(){ var x = document.querySelector(".cc-riga"), q = x && x.querySelector(".sel"); if (q) x.scrollLeft = q.offsetLeft - x.offsetLeft - 60; }
    corpo.querySelectorAll(".cc-pz").forEach(function(b){ b.addEventListener("click", function(){
      var k = b.getAttribute("data-k"); deckEdit.modifica = k === kind ? null : k;
      renderDeckBuilder(); centra(); tone(700, 0.07, "square", 0.04);
      var f = document.querySelector(".cc-pz[data-k=" + k + "]"); if (f) f.focus({ preventScroll: true });
    }); });
    if (!kind) return card;
    var key = beyKeyOf(kind), str = corpo.querySelector(".cc-riga"), nota = corpo.querySelector(".cc-nota");
    PARTS[kind].concat(PARTS_EXTRA[kind]).forEach(function(p){
      var pr = premi.filter(function(r){ return r.id === p.id; })[0], sel = bey[key] === p.id, uso = pr ? -1 : partUsedInOtherCombo(kind, p.id, idx), b = document.createElement("button");
      b.type = "button"; b.className = "cc-min" + (sel ? " sel" : "") + (pr ? " chiuso" : "");
      b.setAttribute("data-pezzo", kind + ":" + p.id); if (!pr) b.setAttribute("aria-pressed", sel);
      b.innerHTML = "<span class=\"cc-fig\"><span class=\"cc-art\">" + partLeadHtml(kind, p) + "</span>" + (sel ? "<span class=\"cc-ok\" aria-hidden=\"true\">✓</span>" : "") +
          (pr ? "<span class=\"cc-luc\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" width=\"15\" height=\"15\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\"><rect x=\"5\" y=\"11\" width=\"14\" height=\"9\" rx=\"2\" fill=\"currentColor\"/><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"/></svg></span>" : "") + "</span>" +
        "<span class=\"cc-n\">" + esc2(kind === "ratchet" ? p.race || p.name : p.name) + "</span>" +
        (pr ? "<span class=\"cc-tipo\">" + (pr.punti ? pr.punti + " punti" : "Regalo") + "</span>" : uso >= 0 ? "<span class=\"cc-uso\">È nella " + (uso + 1) + "ª</span>" : "<span class=\"cc-tipo\">" + PART_TYPE_NAME[p.type] + "</span>");
      b.addEventListener("click", function(){
        if (sel) return;
        tone(700, 0.07, "square", 0.04);
        if (pr){
          nota.innerHTML = "<b>" + esc2(p.name) + "</b> è un premio ancora chiuso: " + (pr.punti ? "si sblocca con " + pr.punti + " Punti del mese." : "lo riceve chi gioca almeno una partita online durante la beta.");
          return;
        }
        var pos = str.scrollLeft, mio = bey[key];
        if (uso >= 0) deckEdit.deck[uso][key] = mio || null;
        bey[key] = p.id;
        var altra = uso >= 0 ? deckEdit.deck[uso] : null;
        renderDeckBuilder();
        var r2 = document.querySelector(".cc-riga"); r2.scrollLeft = pos;
        if (altra && mio) document.querySelector(".cc-nota").innerHTML = "Scambio fatto: <b>" + esc2(partById(kind, mio)[kind === "ratchet" ? "race" : "name"]) + "</b> ora è nella " + (uso + 1) + "ª combo.";
        var f = document.querySelector("[data-pezzo=\"" + kind + ":" + p.id + "\"]"); if (f) f.focus({ preventScroll: true });
      });
      str.appendChild(b);
    });
    return card;
  }
