// Regia di Sfida Supreme Blader: la pagina mostra e chiede, decide la funzione
// "regia" sul server (supabase/functions/regia). Qui non c'è nessun segreto.
(function(){
"use strict";
let URL_="https://mhurjgrusecpkpdvlfvt.supabase.co",KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1odXJqZ3J1c2VjcGtwZHZsZnZ0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwODI1MDIsImV4cCI6MjExMjY1ODUwMn0.JcNt7kwUFmPA1HPXPCGXReXtwjhtSaznz5LJm9m4CKM";
if(["localhost","127.0.0.1"].includes(location.hostname)){URL_="http://127.0.0.1:54321";KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0"}
const sb=window.supabase.createClient(URL_,KEY);
const $=q=>document.querySelector(q),E=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const COL={attacco:"light-dark(#D70015,#FF6961)",difesa:"light-dark(#1D7A38,#5ED97E)",resistenza:"light-dark(#0066D6,#64AFFF)"},LN={attacco:"Attacco",difesa:"Difesa",resistenza:"Stamina"};
const LIMG={squalo:"supernova",dran:"cometa",hells:"meteora",mago:"nebulosa",cavaliere:"titano",unicorno:"pulsar"};
const I={oggi:'<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',gioc:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.600 3.500 5.500"/>',part:'<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.500 3.500 5M17 6h3c0 3-1 4.500-3.500 5M12 14v4M8 20h8"/>',gioco:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',avv:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',al:'<path d="M12 4l9 16H3zM12 10v4M12 17v.1"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const SW=[["iscrizioni","Nuove iscrizioni","Chi ha già un account entra comunque"],["duelli","Duelli online","Le partite già iniziate si possono finire"],["tornei","Tornei","Creazione e iscrizione"],["club","Club","Creazione e inviti"],["manutenzione","Manutenzione","Online fermo per tutti: il tempo dei turni si restituisce alla fine"]];
let S=null,tab="oggi",sg={part:"Partite",gioco:"Pezzi"},flt="Tutti",q="",boz=null,occupato=false;

/* ---------- date ---------- */
const fa=d=>{if(!d)return"mai";const m=Math.max(0,(Date.now()-new Date(d))/6e4);if(m<60)return m<2?"adesso":Math.floor(m)+" minuti fa";const h=m/60;if(h<24)return Math.floor(h)===1?"un’ora fa":Math.floor(h)+" ore fa";const g=Math.floor(h/24);return g===1?"ieri":g+" giorni fa"};
const dt=d=>new Date(d).toLocaleString("it-IT",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"});
const campo=d=>{const x=new Date(d),z=n=>String(n).padStart(2,"0");return`${x.getFullYear()}-${z(x.getMonth()+1)}-${z(x.getDate())}T${z(x.getHours())}:${z(x.getMinutes())}`};
const iso=v=>{const x=new Date(v);return isNaN(x)?null:x.toISOString()};
const giorni=d=>(Date.now()-new Date(d))/864e5;

/* ---------- accesso ---------- */
async function chiama(azione,dati){
  const r=await sb.functions.invoke("regia",{body:{...dati,azione}});
  if(!r.error)return r.data;
  let j={};try{j=await r.error.context.json()}catch(e){}
  const err=new Error(j.error||"Connessione assente: riprova.");err.codice=!!j.codice;err.stato=r.error.context?.status;throw err;
}
const porta=h=>{document.querySelector("nav").hidden=true;$("#v").innerHTML=`<div class="in"><h1>Regia</h1>${h}<p class="err" id="er" role="alert"></p></div>`};
const er=m=>{const e=$("#er");if(e)e.textContent=m||""};
async function entra(){
  const{data}=await sb.auth.getSession();
  if(!data.session)return portaEmail();
  try{await carica();boz={...S.valori.valori};draw()}catch(e){
    if(e.codice)return portaCodice();
    if(e.stato===403)porta(`<p>Questa pagina è riservata a chi gestisce il gioco.</p><a class="p" href="index.html">Vai al gioco</a>`);
    else if(e.stato===401){await sb.auth.signOut({scope:"local"});portaEmail()}
    else{porta(`<p>Non riesco a caricare i dati.</p><button class="p" data-a="entra">Riprova</button>`);er(e.message)}
  }
}
function portaEmail(){porta(`<p>Entra con la stessa email del gioco.</p><label for="em">Email</label><input id="em" type="email" autocomplete="email" inputmode="email"><button class="p" data-a="mandaCodice">Mandami il codice</button>`)}
let email="";
async function portaCodice(){
  const{data,error}=await sb.auth.mfa.listFactors();
  if(error)return er(error.message);
  const f=(data.totp||[])[0];
  if(f){A._f=f.id;porta(`<p>Scrivi il codice a 6 cifre della tua app dei codici (su iPhone: app Password).</p><label for="tc6">Codice</label><input id="tc6" inputmode="numeric" autocomplete="one-time-code" maxlength="6"><button class="p" data-a="verifica">Entra</button>`);$("#tc6").focus();return}
  for(const x of data.all||[])if(x.status!=="verified")await sb.auth.mfa.unenroll({factorId:x.id});
  const n=await sb.auth.mfa.enroll({factorType:"totp",friendlyName:"Regia "+Date.now(),issuer:"Supreme Blader"});
  if(n.error)return er(n.error.message);
  A._f=n.data.id;A._s=n.data.totp.secret;
  const qr=n.data.totp.qr_code,i=qr.indexOf("<svg"),src=i<0?qr:"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(qr.slice(i));
  porta(`<p>Primo accesso: collega un’app dei codici. Serve solo una volta, poi la Regia si apre soltanto con il tuo telefono.</p><a class="p" href="${E(n.data.totp.uri)}">1. Aggiungi all’app Password</a><button class="b" data-a="copia">Oppure copia la chiave</button><details><summary class="m" style="padding:14px 0 0">Da un altro schermo: inquadra il codice</summary><img src="${E(src)}" alt="Codice da inquadrare con l’app dei codici"></details><label for="tc6">2. Scrivi qui il codice a 6 cifre che vedi nell’app</label><input id="tc6" inputmode="numeric" autocomplete="one-time-code" maxlength="6"><button class="p" data-a="verifica">Conferma ed entra</button>`);
}
async function carica(){S=await chiama("dati");S.p={};S.giocatori.forEach(p=>S.p[p.id]=p);S.giocatori.sort((a,b)=>b.xp-a.xp)}

/* ---------- pezzi di pagina ---------- */
const N=id=>S.p[id]?S.p[id].display_name:"Giocatore eliminato";
const row=(a,i,l,t,s,e="")=>`<button class="row" data-a="${a}" data-i="${E(i)}">${l}<div><b>${t}</b><small>${s}</small></div><span class="e">${e}</span></button>`;
const av=p=>/^avatar-[1-9]$/.test(p.avatar||"")?`<img class="av" style="--c:${COL[p.lega]||"var(--line)"}" src="assets/avatars/${p.avatar}.jpg" alt="">`:`<span class="av vu" style="--c:${COL[p.lega]||"var(--line)"}">${E(p.display_name[0]||"?").toUpperCase()}</span>`;
const seg=(k,a)=>`<div class="seg">${a.map(x=>`<button data-a="seg" data-k="${k}" data-i="${x}" aria-pressed="${sg[k]===x}">${x}</button>`).join("")}</div>`;
const list=(h,v)=>`<div class="list">${h||`<div class="row"><div>${v}</div></div>`}</div>`;
const fermo=p=>!p.visto||giorni(p.visto)>7;
const viva=m=>m.stato!=="finito",ferma=m=>viva(m)&&giorni(m.segno)>3;
const nomi=a=>a.map(x=>E(N(x))).join(" e ");
const att=m=>!viva(m)?`Vince ${E(N(m.vince))}${m.tavolino?" a tavolino":""}`:m.stato==="pending"?`${E(N(m.b))} deve accettare, ${fa(m.segno)}`:m.tocca.length?`Tocca a ${nomi(m.tocca)}, ultima mossa ${fa(m.segno)}`:"In corso";
const doveM=m=>{if(m.tipo==="duello")return"Duello";const t=S.tornei.find(x=>x.id===m.torneo);return E(t?t.name:"Torneo")+(m.fase==="svizzera"?`, turno ${m.round}`:m.fase==="finale"?", finale":m.fase==="terzo"?", 3° posto":", eliminazione")};
const stM=m=>ferma(m)?'<span class="wa">Ferma</span>':!viva(m)?"Finita":m.stato==="pending"?"In attesa":'<span class="ok">In corso</span>';
const rowM=m=>row("m",m.id,"",`${E(N(m.a))} ${m.sa} – ${m.sb} ${E(N(m.b))}`,`${doveM(m)}. ${att(m)}`,stM(m));
const stT=t=>t.status==="finito"?"Finito":t.status==="svizzera"?`Turno ${t.current_round} di ${t.swiss_rounds}`:t.status==="finale"?"Fase finale":t.avvisi?.pochi?'<span class="wa">Da spostare</span>':t.iscrizioni_fino&&new Date(t.iscrizioni_fino)<new Date()?"Iscrizioni chiuse":'<span class="ok">Iscrizioni aperte</span>';
const rowT=t=>row("t",t.id,"",E(t.name)+(t.ufficiale?" · Ufficiale":""),`${t.iscritti.length} iscritti su ${t.max_players||32}, organizza ${E(N(t.organizer))}${t.status==="iscrizione"&&t.inizio_il?`. Parte il ${dt(t.inizio_il)}`:t.turno_scade?`. Il turno si chiude il ${dt(t.turno_scade)}`:""}`,stT(t));
const logH=()=>list(S.registro.slice(0,12).map(l=>`<div class="row"><div><b style="font-weight:500">${E(l.testo)}</b><small>${fa(l.quando)}${l.annullata?", annullata":""}</small></div>${l.annullabile?`<button class="b" data-a="undo" data-i="${l.id}">Annulla</button>`:""}</div>`).join(""),"Ancora nessuna azione");
const nPezzo=(v,k)=>{const[a,b,c]=k.split("|");return k in v?v[k]:S.pezzi[a].find(z=>z.id===b)[c]};
const cambi=()=>{const K=new Set([...Object.keys(boz),...Object.keys(S.valori.valori)]);return[...K].filter(k=>nPezzo(boz,k)!==nPezzo(S.valori.valori,k)).length};

const recenti=()=>S.giocatori.slice().sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
const rowN=p=>row("p",p.id,av(p),E(p.display_name),`${p.pronto?"Combo pronte":'<span class="wa">Combo da fare</span>'}, ${p.push?"notifiche attive":'<span class="wa">senza notifiche</span>'}`,fa(p.created_at));
/* ---------- premi ---------- */
const KN={lame:"Lama",ratchet:"Ratchet",punte:"Punta"};
const urlP=i=>!i?"":i.startsWith("assets/")?i:URL_+"/storage/v1/object/public/premi/"+i;
const figP=p=>p.immagine?`<img class="sq" src="${E(urlP(p.immagine))}" alt="">`:`<span class="ic" style="font-size:20px">${E(p.icona||"✨")}</span>`;
const cheP=p=>p.tipo==="skin"?"Skin di "+E(S.pezzi.lame.find(z=>z.id===p.base)?.name||""):KN[p.kind]+(p.potere?", superpotere "+E(S.poteri[p.potere].nome):"");
let pr=null; // premio aperto: {…campi, foto: nuova immagine, orig: immagine di partenza per il colore}
// Ritaglia al centro, riduce a 480 px e gira i colori di "gradi" (a mano: i filtri del canvas mancano su iPhone)
async function disegna(src,gradi){
  const im=new Image();im.crossOrigin="anonymous";await new Promise((ok,ko)=>{im.onload=ok;im.onerror=()=>ko(new Error("Non riesco a leggere questa immagine."));im.src=src});
  const c=document.createElement("canvas"),n=c.width=c.height=480,x=c.getContext("2d"),l=Math.min(im.naturalWidth,im.naturalHeight);
  x.fillStyle="#0b0714";x.fillRect(0,0,n,n);x.drawImage(im,(im.naturalWidth-l)/2,(im.naturalHeight-l)/2,l,l,0,0,n,n);
  if(gradi){const d=x.getImageData(0,0,n,n),p=d.data,k=Math.cos(gradi*Math.PI/180),s=Math.sin(gradi*Math.PI/180),m=[.213+k*.787-s*.213,.715-k*.715-s*.715,.072-k*.072+s*.928,.213-k*.213+s*.143,.715+k*.285+s*.14,.072-k*.072-s*.283,.213-k*.213-s*.787,.715-k*.715+s*.715,.072+k*.928+s*.072];
    for(let i=0;i<p.length;i+=4){const r=p[i],g=p[i+1],b=p[i+2];p[i]=m[0]*r+m[1]*g+m[2]*b;p[i+1]=m[3]*r+m[4]*g+m[5]*b;p[i+2]=m[6]*r+m[7]*g+m[8]*b}x.putImageData(d,0,0)}
  return c.toDataURL("image/jpeg",.85);
}
const lamaSrc=id=>`assets/lama-${LIMG[id]}.jpg`;
// Legge i campi del modulo aperto senza perderli quando si ridisegna
function leggiP(){const v=i=>$("#"+i)?.value,n=i=>$("#"+i)?Number(v(i)):undefined;if(!$("#pn"))return;
  pr.nome=v("pn");if($("#pk"))pr.kind=v("pk");if($("#pb"))pr.base=v("pb");if($("#pt"))pr.type=v("pt");for(const c of "ads")if($("#p"+c))pr[c]=n("p"+c);
  if($("#pi"))pr.icona=v("pi");if($("#pp"))pr.potere=v("pp")||null;pr.punti=v("pu")===""?null:n("pu")}
const mandaP=stato=>{leggiP();const{foto,orig,...r}=pr;return{...r,stato:stato||r.stato,foto:foto?foto.split(",")[1]:undefined}};
function moduloP(){const skin=pr.tipo==="skin",lama=skin||pr.kind==="lame",op=(a,s)=>a.map(([v,t])=>`<option value="${E(v)}" ${v===(s||"")?"selected":""}>${E(t)}</option>`).join(""),pot=S.poteri[pr.potere],img=pr.foto||urlP(pr.immagine);
  sheet(pr.id?E(pr.nome):"Nuovo premio",pr.id?(pr.stato==="bozza"?"In bozza: lo vedi e lo provi solo tu, nel gioco in Premi":"In anteprima: lo vedono tutti"):"Resta in bozza finché non lo pubblichi",`<div class="seg">${[["skin","Skin"],["pezzo","Pezzo nuovo"]].map(([k,t])=>`<button data-a="prt" data-i="${k}" aria-pressed="${pr.tipo===k}">${t}</button>`).join("")}</div>
  <label for="pn">Nome</label><input id="pn" maxlength="24" value="${E(pr.nome)}">
  ${skin?`<label for="pb">Di quale Lama cambia l’aspetto</label><select id="pb" data-pr>${op(S.pezzi.lame.map(z=>[z.id,z.name]),pr.base)}</select>`:`<div class="g"><div><label for="pk">Che pezzo è</label><select id="pk" data-pr>${op(Object.entries(KN),pr.kind)}</select></div><div><label for="pt">Tipo</label><select id="pt">${op(Object.entries(LN),pr.type)}</select></div></div>`}
  ${lama?`<label>Immagine</label><div class="pad" style="display:flex;gap:14px;align-items:center">${img?`<img src="${E(img)}" alt="" style="width:92px;height:92px;border-radius:16px;object-fit:cover;flex:none">`:""}<div style="flex:1"><label class="b" for="pf" style="margin:0;padding:11px 14px;border-radius:12px;color:var(--ink);font-size:16px;text-align:center;cursor:pointer">Scegli una foto</label><input id="pf" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px;min-height:0;padding:0"><label for="pc">Cambia colore</label><input id="pc" type="range" min="0" max="350" step="10" value="${pr.gradi||0}" style="padding:0;border:0;background:none"></div></div>`:`<label for="pi">Simbolo (un’emoji)</label><input id="pi" maxlength="8" value="${E(pr.icona||"")}">`}
  ${skin?"":`<div class="g3">${[["a","Attacco"],["d","Difesa"],["s","Stamina"]].map(([c,t])=>`<div><label for="p${c}">${t}</label><input id="p${c}" type="number" inputmode="numeric" min="0" max="12" value="${pr[c]}"></div>`).join("")}</div>
  <label for="pp">Superpotere</label><select id="pp" data-pr>${op([["","Nessuno"],...Object.entries(S.poteri).map(([k,z])=>[k,z.icona+" "+z.nome])],pr.potere)}</select>${pot?`<p class="m" style="margin-top:8px">${E(pot.fa)} <b>Punto debole:</b> ${E(pot.debole)}</p>`:""}`}
  <label for="pu">Punti del mese per sbloccarlo</label><input id="pu" type="number" inputmode="numeric" min="1" value="${pr.punti??""}" placeholder="Vuoto = regalo a chi gioca nella beta"><p class="m" style="margin-top:6px">Una vittoria vale circa 14-23 punti.</p>
  ${skin?"":`<button class="b" style="width:100%;margin-top:14px;background:var(--card)" data-a="prq">Prova l’equilibrio</button><p class="m" id="pq" role="status" style="margin-top:8px"></p>`}
  <div class="g" style="margin-top:14px"><button class="b" ${bg} data-a="prs" data-i="bozza">${pr.id&&pr.stato==="anteprima"?"Nascondi":"Salva in bozza"}</button><button class="p" data-a="prs" data-i="anteprima">${pr.id&&pr.stato==="anteprima"?"Salva":"Pubblica"}</button>${pr.id?`<button class="r" ${bg} data-a="prx">Elimina</button>`:""}</div>`)}

// Messaggio pronto per WhatsApp, come nel gioco (condividiHtml in index.html)
const waT=t=>"https://wa.me/?text="+encodeURIComponent([`🏆 Torneo «${t.name}» su Sfida Supreme Blader!`,...(t.riservato?["È riservato ai membri del club."]:[]),...(t.inizio_il?[`📅 Si comincia ${dt(t.inizio_il)}.`,`⏳ Iscrizioni fino a ${dt(t.iscrizioni_fino)}.`]:[]),"","Iscriviti qui: https://danittm.github.io/sfida-supreme-blader/?torneo="+t.code,"","Hai il gioco nella schermata Home? Aprilo da lì: Tornei, I miei tornei, Entra con un codice: "+t.code].join("\n"));
const V={
oggi(){const al=[],M=S.partite;
  if(S.impostazioni.manutenzione)al.push(row("go",0,`<span class="ic no">${svg("al")}</span>`,"Il gioco è in manutenzione","Tocca per riaprirlo"));
  if(S.sveglia.attiva&&(!S.sveglia.ultimo_giro||giorni(S.sveglia.ultimo_giro)*1440>20))al.push(`<div class="row"><span class="ic no">${svg("al")}</span><div><b>I tornei non avanzano da soli</b><small>Ultimo controllo automatico: ${fa(S.sveglia.ultimo_giro)}. Avanzano quando qualcuno apre il gioco.</small></div></div>`);
  S.tornei.filter(t=>t.status==="iscrizione"&&t.avvisi?.pochi).forEach(t=>al.push(row("t",t.id,`<span class="ic wa">${svg("part")}</span>`,`«${E(t.name)}» non è partito`,"Servono almeno 4 iscritti: sposta le date")));
  S.tornei.filter(t=>t.status==="iscrizione"&&!t.inizio_il&&giorni(t.created_at)>3).forEach(t=>al.push(row("t",t.id,`<span class="ic">${svg("part")}</span>`,`«${E(t.name)}» aspetta il via`,`${t.iscritti.length} iscritti, aperto ${fa(t.created_at)}`)));
  const fe=M.filter(ferma);fe.slice(0,5).forEach(m=>al.push(row("m",m.id,`<span class="ic wa">${svg("al")}</span>`,`${E(N(m.a))} contro ${E(N(m.b))} è ferma`,att(m))));
  if(fe.length>5)al.push(row("tabp",0,`<span class="ic wa">${svg("al")}</span>`,`Altre ${fe.length-5} partite ferme`,"Le trovi in Partite"));
  const np=S.giocatori.filter(p=>!p.push);if(np.length)al.push(row("np",0,`<span class="ic">${svg("avv")}</span>`,np.length===1?"1 giocatore senza notifiche":`${np.length} giocatori senza notifiche`,"Non sanno quando tocca a loro"));
  const mx=Math.max(1,...S.grafico.map(g=>g.n)),ult=S.grafico.length-1;
  return`<div class="hero"><img src="assets/lama-supernova.jpg" alt=""><h1>${al.length===1?"1 cosa da guardare":al.length+" cose da guardare"}</h1><div class="fig"><div><b>${S.giocatori.length}</b><span>iscritti</span></div><div><b>${S.giocatori.filter(p=>!fermo(p)).length}</b><span>attivi in 7 giorni</span></div><div><b>${S.grafico[ult].n}</b><span>partite oggi</span></div></div></div>
  <h2>Da guardare</h2>${list(al.join(""),"Tutto a posto")}<h2>Ultimi iscritti</h2>${list(recenti().slice(0,5).map(rowN).join(""),"Ancora nessuno")}<button class="b" style="width:100%;margin-top:10px;background:var(--card)" data-a="tutn">Vedi tutti, dal più recente</button><h2>Partite online finite</h2><div class="pad"><div class="days">${S.grafico.map((g,i)=>`<div>${g.n}<i style="height:${g.n/mx*70}%"></i>${i===ult?"oggi":new Date(g.giorno+"T12:00").toLocaleDateString("it-IT",{weekday:"short"})}</div>`).join("")}</div></div><h2>Le tue ultime azioni</h2>${logH()}`},
gioc(){return`<h1>Giocatori</h1><input id="q" type="search" placeholder="Cerca nome o @nome" aria-label="Cerca giocatore" value="${E(q)}"><div class="chips">${["Tutti","Nuovi","Attivi","Fermi","Sospesi"].map(f=>`<button data-a="flt" data-i="${f}" aria-pressed="${flt===f}">${f}</button>`).join("")}</div><div class="list" id="pl">${V.pl()}</div>`},
pl(){const nv=flt==="Nuovi";return(nv?recenti():S.giocatori).filter(p=>(p.display_name+" "+(p.username||"")).toLowerCase().includes(q.toLowerCase().replace("@",""))&&(flt==="Tutti"||nv||(flt==="Attivi"&&!fermo(p))||(flt==="Fermi"&&fermo(p))||(flt==="Sospesi"&&p.sospeso_fino))).map(p=>nv?rowN(p):row("p",p.id,av(p),E(p.display_name),p.username?"@"+E(p.username):"Senza @nome",p.sospeso_fino?'<span class="no">Sospeso</span>':`Livello ${p.livello}<br>${fa(p.visto)}`)).join("")||'<div class="row"><div>Nessun giocatore in questo elenco</div></div>'},
part(){let h;if(sg.part==="Partite")h=list(S.partite.map(rowM).join(""),"Nessuna partita");
  else if(sg.part==="Tornei")h=`<button class="p" style="width:100%;margin-bottom:12px" data-a="nt">Crea un torneo ufficiale</button>`+list(S.tornei.map(rowT).join(""),"Nessun torneo");
  else h=list(S.club.map(c=>row("c",c.id,"",E(c.name),`${c.membri.length} ${c.membri.length===1?"membro":"membri"}, proprietario ${E(N(c.owner_id))}`,E(c.ambito||""))).join(""),"Nessun club");
  return`<h1>Partite</h1>${seg("part",["Partite","Tornei","Club"])}${h}`},
gioco(){let h;if(sg.gioco==="Pezzi"){const nb=cambi(),f=(kk,n)=>{const o=nPezzo(S.valori.valori,kk);return n!==o?`<b style="display:inline" class="wa">${o}→${n}</b>`:n};
  h=`<button class="b" style="width:100%;background:var(--card)" data-a="sim">Prova l’equilibrio</button>`+[["lame","Lame"],["ratchet","Ratchet"],["punte","Punte"]].map(([k,t])=>`<h2>${t}</h2><div class="list">${S.pezzi[k].map(z=>row("z",k+"|"+z.id,LIMG[z.id]?`<img class="sq" src="assets/lama-${LIMG[z.id]}.jpg" alt="">`:`<span class="ic" style="font-size:20px">${E(z.icon)}</span>`,E(z.name),`Attacco ${f(`${k}|${z.id}|a`,nPezzo(boz,`${k}|${z.id}|a`))}, Difesa ${f(`${k}|${z.id}|d`,nPezzo(boz,`${k}|${z.id}|d`))}, Stamina ${f(`${k}|${z.id}|s`,nPezzo(boz,`${k}|${z.id}|s`))}`)).join("")}</div>`).join("")+(nb?`<div class="bar"><span>${nb} ${nb===1?"modifica":"modifiche"} in bozza</span><button data-a="sim">Prova</button><button data-a="pub">Pubblica</button></div>`:"")}
  else if(sg.gioco==="Premi")h=`<button class="p" style="width:100%;margin-bottom:12px" data-a="pr">Crea un premio</button>`+list(S.premi.map(p=>row("pr",p.id,figP(p),E(p.nome),`${cheP(p)}. ${p.punti?p.punti+" Punti del mese":"Regalo a chi gioca nella beta"}`,p.stato==="bozza"?'<span class="wa">Bozza</span>':'<span class="ok">Anteprima</span>')).join(""),"Ancora nessun premio")+`<p class="m" style="margin-top:12px">In anteprima i giocatori li vedono nella schermata «Premi» e li provano contro il computer. Le bozze lì le vedi solo tu. Lo sblocco vero parte con la versione finale.</p>`;
  else h=`<div class="pad">${SW.map(([k,t,s])=>`<div class="ln"><div><label for="sw-${k}" style="margin:0;font-size:16px;color:var(--ink)">${t}</label><small>${s}</small></div><input class="sw" type="checkbox" role="switch" id="sw-${k}" data-sw="${k}" ${S.impostazioni[k]?"checked":""}></div>`).join("")}</div>`;
  return`<h1>Gioco</h1>${seg("gioco",["Pezzi","Premi","Interruttori"])}${h}`},
avv(){return`<h1>Avvisi</h1><div class="pad"><label for="at" style="margin-top:0">Titolo</label><input id="at" maxlength="40" placeholder="Per esempio: Torneo di Natale"><label for="ax">Testo</label><textarea id="ax" rows="3" maxlength="140"></textarea><label for="aw">A chi</label><select id="aw"><option value="tutti">Tutti</option><option value="fermi">Fermi da più di 7 giorni</option>${S.club.map(c=>`<option value="club:${c.id}">Club ${E(c.name)}</option>`).join("")}</select><label class="ck"><input type="checkbox" id="ah" checked>Manda anche la notifica sul telefono</label></div><button class="p" style="width:100%;margin-top:14px" data-a="inv">Invia l’avviso</button><p class="m" style="margin-top:10px">L’avviso resta 14 giorni nella campanella in alto nella Home del gioco, con il numero di quelli da leggere. Per invitare tutti a un torneo usa Partite, Tornei: riceveranno un invito vero.</p>
  <h2>In bacheca</h2>${list(S.bacheca.map(a=>`<div class="row"><div><b>${E(a.titolo)}</b><small>A: ${E(a.a_chi)}, ${fa(a.creato_il)}${new Date(a.scade_il)<new Date()?", scaduto":""}</small></div><button class="b" data-a="avt" data-i="${a.id}">Togli</button></div>`).join(""),"Nessun avviso")}`}};
function draw(){document.querySelector("nav").hidden=false;$("#v").innerHTML=`<div class="top"><span>Sfida Supreme Blader</span><button class="b" data-a="ricarica" style="font-size:14px">Aggiorna</button></div>`+V[tab]();$("#nav").innerHTML=[["oggi","Oggi"],["gioc","Giocatori"],["part","Partite"],["gioco","Gioco"],["avv","Avvisi"]].map(([k,t])=>`<button data-a="tab" data-i="${k}" ${tab===k?'aria-current="page"':""}>${svg(k)}${t}</button>`).join("")}

/* ---------- azioni ---------- */
const sheet=(t,s,h,l="")=>{$("#s").innerHTML=`<header>${l}<div><h3>${t}</h3><small>${s}</small></div><button class="x" data-a="chiudi" aria-label="Chiudi">${svg("x")}</button></header>${h}<p class="err" id="se" role="alert"></p>`;if(!$("#d").open)$("#d").showModal();$("#d").scrollTop=0};
const chiedi=(t,s,h,lab,fn,red)=>{sheet(t,s,h+`<div class="g" style="margin-top:16px"><button class="b" data-a="chiudi">Lascia stare</button><button class="${red?"r":"p"}" data-a="si">${lab}</button></div>`);A.si=fn};
const mot='<label for="mo">Motivo, resta nel registro</label><input id="mo" maxlength="140" placeholder="Facoltativo">',mo=()=>$("#mo")?.value.trim()||"";
let tt;const toast=(x,undo)=>{const b=$("#toast");b.innerHTML=`<span>${E(x)}</span>${undo?`<button data-a="undo" data-i="${undo}">Annulla</button>`:'<button data-a="tchiudi">Ok</button>'}`;b.style.display="flex";clearTimeout(tt);tt=setTimeout(()=>b.style.display="none",undo?9000:5000)};
// Manda l'azione, poi ricarica i dati: si vede sempre quello che c'è davvero sul server
async function fai(azione,dati){
  if(occupato)return null;occupato=true;const bt=[...document.querySelectorAll("#s button")];bt.forEach(b=>b.disabled=true);
  try{const r=await chiama(azione,dati);await carica();if($("#d").open)$("#d").close();draw();toast(r.testo,r.annulla);return r}
  catch(e){if(e.codice){if($("#d").open)$("#d").close();portaCodice()}else{const s=$("#se");if($("#d").open&&s)s.textContent=e.message;else toast(e.message);bt.forEach(b=>b.disabled=false)}return null}
  finally{occupato=false}
}
const G=i=>S.p[i],bg='style="background:var(--card)"';
const A={
async entra(){await entra()},
async mandaCodice(){email=$("#em").value.trim().toLowerCase();if(!email)return;const r=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false}});if(r.error)return er("Non riesco a mandare il codice: controlla l’email e riprova tra un minuto.");
  porta(`<p>Ti ho mandato un codice per email.</p><label for="ce">Codice dell’email</label><input id="ce" inputmode="numeric" autocomplete="one-time-code" maxlength="8"><button class="p" data-a="codiceEmail">Continua</button><button class="b" data-a="cambiaEmail">Cambia email</button>`)},
cambiaEmail(){portaEmail()},
async codiceEmail(){const r=await sb.auth.verifyOtp({email,token:$("#ce").value.trim(),type:"email"});if(r.error)return er("Codice sbagliato o scaduto.");entra()},
async verifica(){const c=$("#tc6").value.trim();if(!/^\d{6}$/.test(c))return er("Servono 6 cifre.");er("");const r=await sb.auth.mfa.challengeAndVerify({factorId:A._f,code:c});if(r.error)return er("Codice sbagliato: aspetta il prossimo e riprova.");A._s=null;entra()},
async copia(i,b){try{await navigator.clipboard.writeText(A._s);b.textContent="Chiave copiata"}catch(e){b.textContent=A._s}},
async ricarica(i,b){b.disabled=true;try{await carica();draw()}catch(e){if(e.codice)portaCodice();else{toast(e.message);b.disabled=false}}},
tab(i){tab=i;draw();scrollTo(0,0)},tabp(){tab="part";sg.part="Partite";draw();scrollTo(0,0)},seg(i,b){sg[b.dataset.k]=i;draw()},flt(i){flt=i;draw()},chiudi(){$("#d").close()},tchiudi(){$("#toast").style.display="none"},
async undo(i){$("#toast").style.display="none";if(await fai("annulla",{id:i})&&tab==="gioco"){boz={...S.valori.valori};draw()}},
go(){tab="gioco";sg.gioco="Interruttori";draw()},
np(){sheet("Senza notifiche","Gli avvisi li trovano comunque aprendo il gioco",list(S.giocatori.filter(p=>!p.push).map(p=>row("p",p.id,av(p),E(p.display_name),p.username?"@"+E(p.username):"",fa(p.visto))).join("")))},
p(i){const p=G(i);if(!p)return;const sue=S.partite.filter(m=>viva(m)&&(m.a===i||m.b===i));sheet(E(p.display_name),`${p.username?"@"+E(p.username):"Senza @nome"}, ${p.lega?"Lega "+LN[p.lega]:"nessuna Lega"}`,`<div class="g3"><div class="cell"><small>Livello</small><b>${p.livello}</b></div><div class="cell"><small>XP</small><b>${p.xp}</b></div><div class="cell"><small>Vittorie</small><b>${p.vinte} su ${p.giocate}</b></div></div>
  ${p.deck.some(Boolean)?`<h2>Le sue combo</h2><div class="g3">${p.deck.filter(d=>LIMG[d]).map(d=>`<div class="cell"><img src="assets/lama-${LIMG[d]}.jpg" alt="">${E(S.pezzi.lame.find(z=>z.id===d).name)}</div>`).join("")}</div>`:""}
  <h2>Scheda</h2><div class="pad"><div class="ln"><div>Visto</div>${fa(p.visto)}</div><div class="ln"><div>Iscritto</div>${new Date(p.created_at).toLocaleDateString("it-IT",{day:"numeric",month:"long",year:"numeric"})}</div><div class="ln"><div>Club</div>${E(p.club.join(", ")||"Nessuno")}</div><div class="ln"><div>Combo</div>${p.pronto?'<span class="ok">Pronte</span>':'<span class="wa">Da completare</span>'}</div><div class="ln"><div>Notifiche</div>${p.push?'<span class="ok">Attive</span>':'<span class="wa">Spente</span>'}</div>${p.sospeso_fino?`<div class="ln"><div>Sospeso fino al<br><small>${E(p.motivo)}</small></div>${dt(p.sospeso_fino)}</div>`:""}${p.xp_corr?`<div class="ln"><div>XP corretti da te</div>${p.xp_corr>0?"+":""}${p.xp_corr}</div>`:""}<div class="ln" id="pv"><div>Email, età e comune<br><small>Dati protetti: se li apri resta scritto</small></div><button class="b" data-a="priv" data-i="${i}">Mostra</button></div></div>
  ${sue.length?`<h2>Partite aperte</h2><div class="list">${sue.map(rowM).join("")}</div>`:""}
  <h2>Azioni</h2><div class="g"><button class="b" ${bg} data-a="nome" data-i="${i}">Cambia nome</button><button class="b" ${bg} data-a="xp" data-i="${i}">Correggi XP</button><button class="b" ${bg} data-a="scrivi" data-i="${i}">Mandagli un avviso</button>${p.amministratore?"":`<button class="b" ${bg} data-a="sus" data-i="${i}">${p.sospeso_fino?"Togli sospensione":"Sospendi"}</button><button class="r" ${bg} data-a="del" data-i="${i}">Elimina</button>`}</div>`,av(p))},
async priv(i,b){b.disabled=true;try{const x=(await chiama("protetti",{id:i})).extra;$("#pv").innerHTML=`<div class="cw">${E(x.email||"Email assente")}<br>${x.eta?x.eta+" anni":"Età non indicata"}, ${E([x.citta,x.provincia].filter(Boolean).join(" ")||"comune non indicato")}</div>`}catch(e){b.disabled=false;$("#se").textContent=e.message}},
nome(i){const p=G(i);chiedi("Cambia nome","Utile per i nomi non adatti",`<label for="nn">Nome</label><input id="nn" maxlength="20" value="${E(p.display_name)}"><label for="nu">@nome</label><input id="nu" maxlength="20" autocapitalize="none" value="${E(p.username||"")}">${mot}`,"Cambia",()=>fai("nome",{id:i,nome:$("#nn").value,username:$("#nu").value.replace("@",""),motivo:mo()}))},
xp(i){const p=G(i);chiedi("Correggi XP",`${E(p.display_name)} ha ${p.xp} XP`,`<div class="g"><div><label for="nv">Che cosa fai</label><select id="nv"><option value="1">Aggiungi</option><option value="-1">Togli</option></select></div><div><label for="nx">Quanti</label><input id="nx" type="number" inputmode="numeric" min="1" value="20"></div></div>${mot}`,"Applica",()=>fai("xp",{id:i,xp:Math.abs(+$("#nx").value)*$("#nv").value,motivo:mo()}))},
scrivi(i){const p=G(i);chiedi("Avviso a "+E(p.display_name),p.push?"Arriva sul telefono e nel gioco":"Ha le notifiche spente: lo trova aprendo il gioco",'<label for="wt">Titolo</label><input id="wt" maxlength="40"><label for="wx">Testo</label><textarea id="wx" rows="3" maxlength="140"></textarea>',"Invia",()=>fai("avviso",{titolo:$("#wt").value,testo:$("#wx").value,a:"id:"+i,push:true}))},
sus(i){const p=G(i);if(p.sospeso_fino)return fai("sospendi",{id:i,giorni:0});chiedi("Sospendi "+E(p.display_name),"Vede quando può tornare e il motivo. Non può giocare online.",`<label for="ng">Per quanto</label><select id="ng"><option value="1">1 giorno</option><option value="7" selected>7 giorni</option><option value="30">30 giorni</option></select><label for="mo">Motivo, lo legge anche il giocatore</label><input id="mo" maxlength="140" placeholder="Facoltativo">`,"Sospendi",()=>fai("sospendi",{id:i,giorni:+$("#ng").value,motivo:mo()}),1)},
del(i){const p=G(i);chiedi("Elimina "+E(p.display_name),"Non si può annullare",`<p>Spariscono account, email, età e comune. Le partite già giocate restano agli avversari, con scritto «Giocatore eliminato».</p><label for="cf">Scrivi ${E(p.display_name)} per confermare</label><input id="cf" autocomplete="off" autocapitalize="none">`,"Elimina",()=>fai("elimina_giocatore",{id:i,conferma:$("#cf").value}),1)},
m(i){const m=S.partite.find(z=>z.id===i);if(!m)return;const on=m.stato==="in_corso"||m.stato==="da_giocare";sheet(`${E(N(m.a))} ${m.sa} – ${m.sb} ${E(N(m.b))}`,`${doveM(m)}, si vince a ${m.target}`,`<p>${att(m)}</p>${m.battle.length?`<h2>Battle giocate</h2><div class="list">${m.battle.map(z=>`<div class="row" style="min-height:50px"><div>${z.v?E(N(z.v)):"Nessuno"}</div><span class="e">${E(z.f)}</span></div>`).join("")}</div>`:""}${viva(m)?`<h2>Azioni</h2><div class="g">${m.tocca.length?`<button class="p" data-a="sol" data-i="${i}">Sollecita ${nomi(m.tocca)}</button>`:""}${on?`<button class="b" ${bg} data-a="vin" data-i="${i}">Assegna vittoria</button>`:""}${m.tipo==="duello"?`<button class="r" ${bg} data-a="ann" data-i="${i}">Annulla duello</button>`:""}</div>`:""}`)},
sol(i){const m=S.partite.find(z=>z.id===i);fai("sollecita",{tipo:m.tipo,id:i})},
vin(i){const m=S.partite.find(z=>z.id===i);chiedi("Assegna vittoria","Chi vince riceve gli XP normali",`<label for="vv">Vincitore</label><select id="vv"><option value="${m.a}">${E(N(m.a))}</option><option value="${m.b}">${E(N(m.b))}</option></select>${mot}`,"Assegna",()=>fai("vittoria",{tipo:m.tipo,id:i,vincitore:$("#vv").value,motivo:mo()}))},
ann(i){chiedi("Annulla duello","Nessuno prende punti",mot,"Annulla duello",()=>fai("annulla_duello",{id:i,motivo:mo()}),1)},
t(i){const t=S.tornei.find(z=>z.id===i);if(!t)return;const isc=t.status==="iscrizione",ap=isc&&!(t.iscrizioni_fino&&new Date(t.iscrizioni_fino)<new Date());
  sheet(E(t.name),`${stT(t)}, codice ${E(t.code)}`,`<div class="pad"><div class="ln"><div>Organizza</div>${E(N(t.organizer))}</div><div class="ln"><div>Chi può entrare</div>${t.riservato?"Solo il club "+E(S.club.find(c=>c.id===t.club_id)?.name||"(sciolto)"):t.aperto?"Aperto a tutti":"Chi ha invito o codice"}</div>${t.inizio_il?`<div class="ln"><div>Iscrizioni fino al</div>${dt(t.iscrizioni_fino)}</div><div class="ln"><div>Inizio</div>${dt(t.inizio_il)}</div>`:""}${t.ufficiale&&t.status==="iscrizione"&&!t.riservato?`<div class="ln"><div>Invito ai nuovi iscritti</div>${t.invita_nuovi?'<span class="ok">Automatico</span>':"Spento"}</div>`:""}<div class="ln"><div>Tempo per turno</div>${t.ore_turno?t.ore_turno/24+(t.ore_turno===24?" giorno":" giorni"):"Nessun limite"}</div></div>
  <h2>Iscritti: ${t.iscritti.length} su ${t.max_players||32}</h2>${list(t.iscritti.map(x=>`<div class="row">${G(x.id)?av(G(x.id)):""}<div><b>${E(N(x.id))}</b>${x.ritirato?"<small>Ritirato</small>":""}</div>${t.status!=="finito"&&!x.ritirato&&G(x.id)?`<button class="b" data-a="tt" data-i="${i}" data-g="${x.id}">Togli</button>`:""}</div>`).join(""),"Ancora nessuno")}
  <h2>Azioni</h2><div class="g">${ap?`<button class="p" data-a="ti" data-i="${i}">${t.riservato?"Invita tutto il club":"Invita tutti"}</button>`:""}${isc?`<button class="b" ${bg} data-a="tdt" data-i="${i}">${t.inizio_il?"Sposta le date":"Scegli le date"}</button><button class="b" ${bg} data-a="via" data-i="${i}">Fai partire ora</button>`:""}<button class="r" ${bg} data-a="td" data-i="${i}">Elimina</button>${ap?`<a class="b" ${bg} target="_blank" rel="noopener" href="${E(waT(t))}">Manda su WhatsApp</a>`:""}</div>`)},
ti(i){const t=S.tornei.find(z=>z.id===i);chiedi(t.riservato?"Invita tutto il club":"Invita tutti",`«${E(t.name)}»`,"<p>Ognuno riceve un invito normale, tra i suoi inviti ai tornei, e la notifica se l’ha attivata. Chi è già dentro, è già invitato o ha rifiutato non viene disturbato."+(t.ufficiale&&!t.riservato?" Chi si registra dopo riceve l’invito da solo, finché le iscrizioni sono aperte.":"")+"</p>","Invita",()=>fai("torneo_invita",{id:i}))},
tdt(i){const t=S.tornei.find(z=>z.id===i),d=Date.now();chiedi("Date del torneo","Gli iscritti ricevono un avviso",`<label for="df">Iscrizioni fino al</label><input id="df" type="datetime-local" value="${campo(t.iscrizioni_fino||d+3*864e5)}"><label for="di">Inizio</label><input id="di" type="datetime-local" value="${campo(t.inizio_il||d+4*864e5)}">`,"Salva",()=>fai("torneo_date",{id:i,fino:iso($("#df").value),inizio:iso($("#di").value)}))},
via(i){const t=S.tornei.find(z=>z.id===i);chiedi("Fai partire ora",`«${E(t.name)}», ${t.iscritti.length} iscritti`,"<p>Le iscrizioni si chiudono e si gioca subito il primo turno. Non si può annullare.</p>","Dai il via",()=>fai("torneo_avvia",{id:i}))},
tt(i,b){const g=b.dataset.g;chiedi("Togli "+E(N(g)),"Se il torneo è iniziato perde a tavolino le partite che restano",mot,"Togli",()=>fai("torneo_togli",{id:i,giocatore:g,motivo:mo()}),1)},
td(i){const t=S.tornei.find(z=>z.id===i);chiedi("Elimina «"+E(t.name)+"»","Non si può annullare",`<p>Spariscono anche le sue partite e gli XP guadagnati lì. Gli iscritti ricevono un avviso.</p>${mot}`,"Elimina",()=>fai("torneo_elimina",{id:i,motivo:mo()}),1)},
nt(_,b){const cl=b?.dataset.club||"",o=new Date(),y=o.getFullYear(),nat=o<new Date(y,11,24,12)&&o>new Date(y,10,1),f=nat?`${y}-12-24T23:59`:campo(new Date(o.getFullYear(),o.getMonth(),o.getDate()+3,23,59)),n=nat?`${y}-12-25T10:00`:campo(new Date(o.getFullYear(),o.getMonth(),o.getDate()+4,10,0));
  chiedi("Torneo ufficiale","Lo organizzi tu, con scritto «Torneo ufficiale»",`<label for="tn">Nome</label><input id="tn" maxlength="40" value="${cl?"":nat?"Torneo di Natale":""}"><div class="g"><div><label for="tp">Posti</label><select id="tp"><option>8</option><option>16</option><option selected>32</option></select></div><div><label for="to">Tempo per turno</label><select id="to"><option value="24">1 giorno</option><option value="48" selected>2 giorni</option><option value="72">3 giorni</option><option value="0">Nessun limite</option></select></div></div><label for="tk">Chi può partecipare</label><select id="tk"><option value="">Tutti</option>${S.club.map(c=>`<option value="${c.id}" ${c.id===cl?"selected":""}>Solo il club ${E(c.name)}</option>`).join("")}</select><label for="tf">Iscrizioni fino al</label><input id="tf" type="datetime-local" value="${f}"><label for="tz">Inizio</label><input id="tz" type="datetime-local" value="${n}"><label class="ck"><input type="checkbox" id="tv" checked><span>Invita subito tutti quelli che possono partecipare<br><small>Se è aperto a tutti, l’invito arriva da solo anche a chi si registra dopo</small></span></label><label class="ck"><input type="checkbox" id="tg"><span>Gioco anch’io<br><small>Sei iscritto subito: a te non arrivano invito né notifica</small></span></label>`,"Crea",()=>fai("torneo_crea",{nome:$("#tn").value,posti:+$("#tp").value,ore:+$("#to").value,club:$("#tk").value||null,fino:iso($("#tf").value),inizio:iso($("#tz").value),invita:$("#tv").checked,gioco:$("#tg").checked}))},
c(i){const c=S.club.find(z=>z.id===i);sheet(E(c.name),`${c.membri.length} ${c.membri.length===1?"membro":"membri"}`,list(c.membri.filter(G).map(x=>row("p",x,av(G(x)),E(N(x)),G(x).username?"@"+E(G(x).username):"",x===c.owner_id?"Proprietario":"")).join(""))+`<button class="p" style="width:100%;margin-top:14px" data-a="nt" data-club="${i}">Crea un torneo per questo club</button><button class="r" style="width:100%;margin-top:8px;background:var(--card)" data-a="cd" data-i="${i}">Sciogli il club</button>`)},
cd(i){const c=S.club.find(z=>z.id===i);chiedi("Sciogli «"+E(c.name)+"»","Non si può annullare. I membri restano nel gioco.",mot,"Sciogli",()=>fai("club_sciogli",{id:i,motivo:mo()}),1)},
z(i){const[k,id]=i.split("|"),z=S.pezzi[k].find(y=>y.id===id);sheet(E(z.name)+(z.race?" · "+E(z.race):""),"Le modifiche restano in bozza finché non pubblichi",`<div class="pad">${[["a","Attacco"],["d","Difesa"],["s","Stamina"]].map(([c,t])=>`<div class="ln"><div>${t}</div><div class="st"><button data-a="pz" data-i="${i}|${c}" data-d="-1" aria-label="Meno ${t}">−</button><span>${nPezzo(boz,i+"|"+c)}</span><button data-a="pz" data-i="${i}|${c}" data-d="1" aria-label="Più ${t}">+</button></div></div>`).join("")}</div><button class="p" style="width:100%;margin-top:14px" data-a="sim">Prova l’equilibrio</button>`)},
pz(i,b){const v=Math.max(0,Math.min(12,nPezzo(boz,i)+ +b.dataset.d));boz[i]=v;const[a,id,c]=i.split("|");if(S.pezzi[a].find(z=>z.id===id)[c]===v)delete boz[i];draw();A.z(a+"|"+id)},
async sim(){sheet("Prova di equilibrio","Sto simulando 24.000 battle con il motore vero…","");try{const r=await chiama("prova",{valori:boz,attuali:S.valori.valori}),cam=cambi()>0,L=S.pezzi.lame.slice().sort((x,y)=>r.dopo[y.id]-r.dopo[x.id]),far=L.filter(z=>Math.abs(r.dopo[z.id]-50)>5);
  sheet("Prova di equilibrio",cam?"Prima e dopo le modifiche in bozza":"Con i valori di adesso",`<div class="pad">${L.map(z=>`<div class="wr"><span>${E(z.name)}</span><div><i style="--c:${COL[z.type]};width:${r.dopo[z.id]}%"></i></div><span>${cam?Math.round(r.prima[z.id])+" → ":""}<b>${Math.round(r.dopo[z.id])}%</b></span></div>`).join("")}<small>Quante volte vince ogni Lama, con Ratchet, Punta e lanci casuali. La riga è il 50%.</small></div><p style="margin-top:14px">${far.length?`Fuori equilibrio: ${far.map(z=>E(z.name)).join(", ")}. Meglio restare tra 45% e 55%.`:"Tutte le Lame sono tra 45% e 55%: va bene."}</p>${cam?`<div class="g" style="margin-top:16px"><button class="b" data-a="scar">Butta la bozza</button><button class="p" data-a="pub">Pubblica</button></div>`:""}`)}catch(e){if(e.codice){$("#d").close();portaCodice()}else sheet("Prova di equilibrio",E(e.message),"")}},
scar(){boz={...S.valori.valori};$("#d").close();draw()},
pub(){chiedi("Pubblica i nuovi valori","Valgono dalla prossima partita. Quelle in corso finiscono con i vecchi.","<p>I numeri scritti nella Wiki non cambiano da soli: vanno aggiornati a parte.</p>","Pubblica",async()=>{if(await fai("pubblica",{valori:boz})){boz={...S.valori.valori};draw()}})},
inv(){const t=$("#at").value.trim(),x=$("#ax").value.trim(),w=$("#aw"),h=$("#ah").checked;if(!t)return $("#at").focus();chiedi("Inviare l’avviso?",`«${E(t)}»`,`<p>A: ${E(w.selectedOptions[0].textContent)}. ${h?"Compare nel gioco e arriva sul telefono a chi ha le notifiche attive.":"Compare solo nel gioco."}</p>`,"Invia",((a)=>()=>fai("avviso",{titolo:t,testo:x,a,push:h}))(w.value))},
avt(i){fai("avviso_togli",{id:i})},
tutn(){tab="gioc";flt="Nuovi";q="";draw();scrollTo(0,0)},
async pr(i){const p=S.premi.find(z=>z.id===i);pr=p?{...p}:{tipo:"skin",kind:"lame",base:"squalo",nome:"",type:"attacco",a:5,d:5,s:5,icona:"✨",immagine:null,potere:null,punti:100,stato:"bozza"};
  if(p){pr.type=p.type||"attacco";for(const c of "ads")pr[c]=p[c]??5}pr.orig=urlP(pr.immagine)||lamaSrc(pr.base);if(!p)pr.foto=await disegna(pr.orig,0);moduloP()},
async prt(i){leggiP();pr.tipo=i;if(i==="skin"){pr.kind="lame";pr.base=pr.base||"squalo"}if(!pr.immagine&&!pr.foto)pr.foto=await disegna(lamaSrc(pr.base||"squalo"),0);moduloP()},
async prq(i,b){leggiP();b.disabled=true;$("#se").textContent="";$("#pq").textContent="Gioco 4.000 partite di prova…";try{const v=(await chiama("prova_premio",mandaP())).vittorie;$("#pq").innerHTML=`Chi ha questo pezzo vince il <b>${String(v).replace(".",",")}%</b> delle partite. ${v>53?"È troppo forte: abbassa qualche valore.":v<47?"È debole: alza qualche valore.":"È equilibrato."}`}catch(e){$("#pq").textContent="";$("#se").textContent=e.message}b.disabled=false},
prs(i){fai("premio_salva",mandaP(i))},
prx(){const p=pr;chiedi("Elimina «"+E(p.nome)+"»","I giocatori non lo vedono più","","Elimina",()=>fai("premio_togli",{id:p.id}),1)}
};
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b)A[b.dataset.a]?.(b.dataset.i,b);else if(e.target===$("#d"))$("#d").close()});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&["em","ce","tc6"].includes(e.target.id))document.querySelector(".in button.p").click()});
document.addEventListener("input",e=>{if(e.target.id==="q"){q=e.target.value;$("#pl").innerHTML=V.pl()}});
document.addEventListener("change",async e=>{const t=e.target;
  if(pr&&(t.dataset.pr!==undefined||t.id==="pf"||t.id==="pc")){leggiP();try{
    if(t.id==="pf"){if(!t.files[0])return;const u=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ko;r.readAsDataURL(t.files[0])});pr.foto=await disegna(u,0);pr.orig=pr.foto;pr.gradi=0}
    else if(t.id==="pc"){pr.gradi=+t.value;pr.foto=await disegna(pr.orig,pr.gradi)}
    else if(t.id==="pb"&&(!pr.immagine||!pr.id)){pr.orig=lamaSrc(pr.base);pr.foto=await disegna(pr.orig,pr.gradi||0)}
    const y=$("#d").scrollTop;moduloP();$("#d").scrollTop=y}catch(x){$("#se").textContent=x.message||"Non riesco a leggere questa immagine."}return}
  const k=e.target.dataset.sw;if(!k)return;const on=e.target.checked;
  if(k==="manutenzione"&&on){e.target.checked=false;return chiedi("Accendere la manutenzione?","Nessuno può giocare online finché non la spegni","","Accendi",()=>fai("interruttore",{chiave:k,acceso:true}),1)}
  if(!await fai("interruttore",{chiave:k,acceso:on}))draw()});
entra();
})();
