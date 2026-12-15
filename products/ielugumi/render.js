const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:9000,height:1400}});
await p.goto('file://'+path.join(__dirname,'paraugi.html'));await p.evaluate(()=>document.fonts.ready);
for(const id of ['d1','d2','d3','d4','d5','d6','d7','d8'])await p.locator('#'+id).screenshot({path:path.join(__dirname,`paraugs-${id.slice(1)}.png`)});
await p.setViewportSize({width:8820,height:1390});await p.screenshot({path:path.join(__dirname,'parskats.png')});
await b.close();})();
