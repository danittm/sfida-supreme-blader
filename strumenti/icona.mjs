import { createRequire } from "module"; import fs from "fs";
const { chromium } = createRequire("/tmp/sb-e2e/node_modules/")("playwright");
const u="data:image/jpeg;base64,"+fs.readFileSync("/Users/danielesalvati/SupremeBlader/assets/lama-titano.jpg").toString("base64");
const s=1024, b=await chromium.launch(), p=await b.newPage({viewport:{width:s,height:s}});
await p.setContent(`<body style="margin:0"><div style="width:${s}px;height:${s}px;position:relative;overflow:hidden;background:radial-gradient(circle at 50% 42%,#262c66,#05060f 75%)"><img src="${u}" style="position:absolute;left:8%;top:2%;width:84%;height:84%;object-fit:cover;border-radius:50%;-webkit-mask:radial-gradient(circle,#000 60%,transparent 71%)"><div style="position:absolute;left:0;right:0;bottom:7%;text-align:center;font:900 124px 'Arial Black',Helvetica;color:#fff;letter-spacing:2px;text-shadow:0 0 40px #000,0 0 16px #000,0 0 6px #000">ASTROSPIN</div></div></body>`);
await p.waitForTimeout(400); await p.screenshot({path:"icona6-1024.png"}); await b.close();
