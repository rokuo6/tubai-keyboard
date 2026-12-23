const {start}=require('./t.js');(async()=>{
 const x=await start({skip:1,hash:'#type'});const {p,shot}=x;const k=s=>p.locator('#kb '+s).first();
 await p.waitForSelector('#boot',{state:'detached'});await p.waitForTimeout(500);
 await k('[data-v=more]').tap();await p.waitForTimeout(400);await shot('20more');
 await k('[data-k="p:"]').tap();await k('[data-k="p:emoji"]').tap();await p.waitForTimeout(500);await shot('21emoji');
 await k('.em button').tap();await k('[data-p=et][data-v="10"]').tap();await p.waitForTimeout(150);await shot('22kao');await k('.km button').tap();
 await k('[data-k="p:"]').tap();await k('[data-k="p:num"]').tap();await shot('23num');await k('[data-k="p:sym"]').tap();await shot('24sym');await k('[data-k="p:"]').tap();
 await k('[data-k="lang"]').tap();await p.waitForTimeout(100);await x.typ('xuesheng');await p.waitForTimeout(250);console.log(await x.cands());await shot('25zh');
 await k('[data-p=inja]').tap();await p.waitForTimeout(200);console.log('inja',await x.note());
 await k('[data-k="lang"]').tap();await x.typ('beautif');await p.waitForTimeout(250);console.log(await x.cands());await shot('26en');await k('[data-k=sp]').tap();
 await k('[data-k="lang"]').tap();await p.waitForTimeout(100);console.log(await x.note());
 // 长按候选
 await x.typ('hoshi');const b=await p.locator('.cand [data-c="0"]').boundingBox();await p.evaluate(()=>{const e=document.querySelector('.cand [data-c="0"]');const r=e.getBoundingClientRect();e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.x+5,clientY:r.y+20,pointerId:9}))});
 await p.waitForTimeout(700);await p.evaluate(()=>document.querySelector('.cand [data-c="0"]').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:9})));await shot('27menu');await p.locator('.menu [data-m=fav]').tap();await p.waitForTimeout(100);
 console.log(await p.evaluate(()=>JSON.stringify(Store.all('fav'))));
 await k('[data-p=cand]').tap();await p.waitForTimeout(200);await shot('28grid');await k('.grid [data-c="1"]').tap();
 console.log(await x.note(),x.errs);await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
