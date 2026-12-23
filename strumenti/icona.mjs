// Icona del gioco e anteprima dei link, col nome grafico davanti alla Lama Titano come nello splash.
// Uso, dalla cartella del gioco: PW_DIR=/tmp/sb-e2e/node_modules node strumenti/icona.mjs
// Scrive assets/icona-512.png, icona-192.png, icona-180.png e assets/anteprima-nome.jpg (1200×630).
// Il nome viene da assets/nome-astrospin.svg (strumenti/nome.mjs).
import { createRequire } from "module"; import fs from "fs";
const { chromium } = createRequire(process.env.PW_DIR ? process.env.PW_DIR + "/" : import.meta.url)("playwright");
const dati = (f, tipo) => `data:${tipo};base64,` + fs.readFileSync("assets/" + f).toString("base64");
const LAMA = dati("lama-titano.jpg", "image/jpeg"), NOME = dati("nome-astrospin.svg", "image/svg+xml");
const lama = (x, y, w) => `<img src="${LAMA}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;-webkit-mask:radial-gradient(circle,#000 60%,transparent 70%)">`;
const b = await chromium.launch();

// Icona: disegno 1024×1024 ridotto a ogni misura. Il riquadro del nome taglia via UNIVERSE, illeggibile in piccolo.
for (const m of [512, 192, 180]) {
  const p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
  await p.setContent(`<body style="margin:0"><div id="i" style="width:1024px;height:1024px;position:relative;overflow:hidden;background:radial-gradient(circle at 50% 42%,#262c66,#05060f 78%)">${lama(-60, -60, 1144)}
    <div style="position:absolute;inset:0;background:radial-gradient(70% 45% at 50% 52%,#05060fcc,#05060f88 60%,transparent)"></div>
    <div style="position:absolute;left:36px;top:268px;width:952px;height:512px;overflow:hidden"><img src="${NOME}" style="width:952px"></div></div>`);
  await p.waitForTimeout(300);
  const grande = "data:image/png;base64," + (await p.locator("#i").screenshot()).toString("base64");
  await p.setViewportSize({ width: m, height: m });
  await p.setContent(`<body style="margin:0"><img src="${grande}" style="width:${m}px;height:${m}px;display:block">`);
  await p.waitForTimeout(200); await p.screenshot({ path: `assets/icona-${m}.png` }); await p.close();
}

// Anteprima dei link: scritte al centro, perché WhatsApp può ritagliare un quadrato
let r = 11, stelle = ""; const caso = () => (r = (r * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 150; i++) stelle += `<circle cx="${caso() * 1200}" cy="${caso() * 630}" r="${.5 + caso() * 1.4}" fill="${["#fff", "#cfd8ff", "#ffe2a6"][Math.floor(caso() * 3)]}" opacity="${.3 + caso() * .7}"/>`;
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<body style="margin:0"><div style="width:1200px;height:630px;position:relative;overflow:hidden;background:radial-gradient(60% 90% at 50% 45%,#1d2766,#0b0f30 55%,#05060f)"><svg width="1200" height="630" style="position:absolute">${stelle}</svg>${lama(210, -95, 780)}
  <div style="position:absolute;inset:0;background:radial-gradient(36% 48% at 50% 48%,#05060fcc,#05060f88 60%,transparent)"></div><img src="${NOME}" style="position:absolute;left:325px;width:550px;top:105px">
  <div style="position:absolute;left:0;right:0;bottom:52px;text-align:center;font:700 35px 'Inter Display',Inter,-apple-system,Helvetica,sans-serif;color:#f3f1ea;text-shadow:0 0 14px #05060f,0 0 6px #05060f,0 2px 4px #05060f">Le stelle si accendono giocando</div></div>`);
await p.waitForTimeout(300); await p.screenshot({ path: "assets/anteprima-nome.jpg", type: "jpeg", quality: 88 });
await b.close();
