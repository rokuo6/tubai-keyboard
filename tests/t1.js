const {start}=require('./t.js');(async()=>{
 const x=await start();const {p,shot}=x;const t0=Date.now();
 await p.waitForTimeout(250);await shot('01boot');
 await p.waitForSelector('.opts:not([hidden]) button, #boot .dlg',{timeout:30000});console.log('ready',Date.now()-t0);
 for(let i=0;i<6&&!(await p.locator('#boot .opts:not([hidden]) button').count());i++){await p.locator('#boot .dlg').tap();await p.waitForTimeout(150)}
 await shot('02hello');const nx=async()=>{await p.locator('#boot .opts button').first().tap();await p.waitForTimeout(100);for(let i=0;i<10&&!(await p.locator('#boot .opts:not([hidden]) button').count());i++){await p.locator('#boot .dlg').tap();await p.waitForTimeout(90)}};await nx();await nx();await shot('03level');await nx();
 await p.locator('#boot .opts button').nth(2).tap();await p.waitForTimeout(1500);await shot('04home');
 await p.locator('#nav [data-tab=type]').tap();await p.waitForTimeout(500);await shot('05type');
 await x.typ('keaii');console.log(await x.cands());await shot('06keaii');await x.pickC('可愛い');await p.waitForTimeout(200);console.log(await x.note());await shot('07after');
 await x.typ('kyouhagakkouniikimasu');console.log(await x.cands());await shot('08sent');await p.locator('#kb [data-k=sp]').tap();await p.waitForTimeout(200);console.log(await x.note());
 console.log(await p.evaluate(()=>[JSON.stringify(Store.all('rd')),JSON.stringify(Store.all('srs')),Know.list('cn')]));
 console.log(x.errs);await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
