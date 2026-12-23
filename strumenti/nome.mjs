// Il nome del gioco disegnato (23/12/2026, scelta di Daniele): lettere su misura, a piastre smussate come
// quelle della Lama Titano, col pianeta ad anelli nella «O». Nessun carattere esterno.
// Uso: node strumenti/nome.mjs  (dalla cartella del gioco). Riscrive:
//   assets/nome-astrospin.svg       nome su due righe + UNIVERSE
//   assets/nome-astrospin-riga.svg  nome su una riga (testata della Home)
//   index.html, tra «NOME-SPLASH inizio» e «fine»  lo stesso nome a due righe, animato dallo splash
import fs from "fs";
// Ogni lettera: [larghezza, tracciato], altezza 100
const L={
A:[96,'M31 0H65L96 100H66L61 81H35L30 100H0ZM48 30L41 59H55Z'],
S:[86,'M14 0H86L79 26H31L28 29V35L31 38H72L86 52V86L72 100H0L7 74H55L58 71V65L55 62H14L0 48V14Z'],
T:[86,'M0 0H86L79 27H57.5V100H28.5V27H7Z'],
R:[92,'M0 0H74L88 14V50L76 62L92 100H61L47 68H29V100H0ZM27 22V45H60L64 41V26L60 22Z'],
O:[104,'M30 -2H74L106 30V70L74 102H30L-2 70V30ZM52 17A33 33 0 1 0 52 83A33 33 0 1 0 52 17Z'],
P:[88,'M0 0H74L88 14V56L74 70H29V100H0ZM27 22V47H60L64 43V26L60 22Z'],
I:[29,'M0 0H29V100H0Z'],
N:[94,'M0 0H29L65 52V0H94V100H65L29 48V100H0Z'],
U:[88,'M0 0H29V71L32 74H56L59 71V0H88V86L74 100H14L0 86Z'],
V:[96,'M0 0H31L48 62L65 0H96L65 100H31Z'],
E:[78,'M0 0H78L71 26H29V38H68V62H29V74H78L71 100H0Z']};
function riga(t,x,y,k,gap){let o=[];for(const c of t){o.push({c,d:L[c][1],x,y,k});x+=(L[c][0]+gap)*k;}return {o,fine:x-gap*k};}
let uid=0;
function gruppo(ls,id){
  const P=(attr,dy=0)=>ls.map(l=>`<path d="${l.d}" transform="translate(${l.x} ${l.y+dy}) scale(${l.k})" fill-rule="evenodd" ${attr}/>`).join('');
  let s='';
  s+=P('fill="#03040c" stroke="#03040c" stroke-width="30" stroke-linejoin="round"',7);
  for(let i=12;i>0;i-=2) s+=P(`fill="${i>6?'#161a4a':'#252c74'}" stroke="${i>6?'#5a3a08':'#8a5c10'}" stroke-width="14" stroke-linejoin="miter"`,i);
  s+=P(`fill="url(#oro${id})" stroke="url(#oro${id})" stroke-width="14" stroke-linejoin="miter"`);
  s+=P('fill="#0b0f33" stroke="#0b0f33" stroke-width="4.5"');
  s+=ls.map(l=>`<g transform="translate(${l.x} ${l.y}) scale(${l.k})"><clipPath id="${id}c${++uid}"><path d="${l.d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id}c${uid})"><rect x="-5" y="-5" width="125" height="112" fill="url(#ferro${id})"/><path d="M-5 -5H125V46L-5 56Z" fill="#fff" opacity=".5"/><path d="${l.d}" fill="none" stroke="#fff" stroke-width="5" opacity=".95" transform="translate(0 1.5)"/><path d="${l.d}" fill="none" stroke="#5966b8" stroke-width="5" opacity=".55" transform="translate(0 -2.5)"/></g></g>`).join('');
  return s;
}
function pianeta(l,id){ // il pianeta con gli anelli dentro la O, come nel logo
  return `<g transform="translate(${l.x+52*l.k} ${l.y+50*l.k}) scale(${l.k})"><circle r="33" fill="#070a26"/><g transform="rotate(-18)">
  <path d="M-56 0A56 15 0 0 1 56 0" fill="none" stroke="#070a26" stroke-width="13"/><path d="M-56 0A56 15 0 0 1 56 0" fill="none" stroke="#7f8dff" stroke-width="6"/>
  <circle r="21" fill="url(#pia${id})"/><path d="M-19 -8Q0 -2 19 -8M-21 2Q0 8 21 2" stroke="#1b2370" stroke-width="3" opacity=".5" fill="none"/>
  <path d="M-56 0A56 15 0 0 0 56 0" fill="none" stroke="#070a26" stroke-width="13"/><path d="M-56 0A56 15 0 0 0 56 0" fill="none" stroke="url(#ane${id})" stroke-width="7.5"/><path d="M-56 0A56 15 0 0 0 56 0" fill="none" stroke="#fff" stroke-width="1.8" opacity=".9"/></g></g>`;
}
const defs=id=>`<defs><linearGradient id="oro${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset=".45" stop-color="#ffc247"/><stop offset="1" stop-color="#b8720c"/></linearGradient>
<linearGradient id="ferro${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#cfd8ff"/><stop offset=".52" stop-color="#a9b6f5"/><stop offset="1" stop-color="#eef1ff"/></linearGradient>
<radialGradient id="pia${id}" cx=".32" cy=".28" r=".85"><stop offset="0" stop-color="#cfe0ff"/><stop offset=".4" stop-color="#6d86ff"/><stop offset="1" stop-color="#1c2170"/></radialGradient>
<linearGradient id="ane${id}"><stop offset="0" stop-color="#8f7bff"/><stop offset=".5" stop-color="#e6ecff"/><stop offset="1" stop-color="#6db7ff"/></linearGradient></defs>`;
function universo(cx,y,k,gap,fill){let w=[...'UNIVERSE'].reduce((a,c)=>a+L[c][0]+gap,-gap)*k;const r=riga('UNIVERSE',cx-w/2,y,k,gap);
  return {w,s:r.o.map(l=>`<path d="${l.d}" transform="translate(${l.x} ${l.y}) scale(${l.k})" fill-rule="evenodd" fill="${fill}"/>`).join('')};}
function logoPila(id){
  const a=riga('ASTRO',20,24,1,12), W=a.fine+20, cx=W/2;
  const sw=[...'SPIN'].reduce((s,c)=>s+L[c][0]+11,-11), k=1.22, s=riga('SPIN',cx-sw*k/2,149,k,11);
  const x0=cx-sw*k/2-20,x1=cx+sw*k/2+20;
  const ala=(x,d)=>[0,1,2].map(i=>{const y=166+i*34,l=(62-i*15);return `<path d="M${x} ${y}h${d*l}l${-d*14} 17h${-d*(l-14)}Z" fill="url(#oro${id})" stroke="#03040c" stroke-width="5" paint-order="stroke"/>`}).join('');
  const u=universo(cx,304,.27,62,'#ffd98a');
  return `<svg class="logo" viewBox="0 0 ${W} 338" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Astrospin Universe">${defs(id)}
  <g class="l-ali">${ala(x0,-1)}${ala(x1,1)}</g><g class="l-spin">${gruppo(s.o,id)}</g><g class="l-astro">${gruppo(a.o,id)}${pianeta(a.o[4],id)}</g><g class="l-uni">${u.s}</g></svg>`;
}
function logoRiga(id){ // una riga sola, per l'intestazione della Home
  const a=riga('ASTROSPIN',18,22,1,12);
  return `<svg class="logo-riga" viewBox="0 0 ${a.fine+18} 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Astrospin Universe">${defs(id)}${gruppo(a.o,id)}${pianeta(a.o[4],id)}</svg>`;
}

const corto=t=>t.replace(/-?\d+\.\d{3,}/g,n=>String(Math.round(n*100)/100)).replace(/>\s+</g,"><");
const pila=corto(logoPila("np"));
fs.writeFileSync("assets/nome-astrospin.svg",pila+"\n");
fs.writeFileSync("assets/nome-astrospin-riga.svg",corto(logoRiga("nr"))+"\n");
const h=fs.readFileSync("index.html","utf8"), re=/(<!-- NOME-SPLASH inizio -->)[^]*?(<!-- NOME-SPLASH fine -->)/;
if(!re.test(h)) throw new Error("index.html: mancano i segni NOME-SPLASH");
fs.writeFileSync("index.html",h.replace(re,(m,a,b)=>a+pila+b));
