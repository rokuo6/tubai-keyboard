const {start}=require('./t.js');(async()=>{
 const x=await start({skip:1,mock:1,hash:'#type'});const {p,shot}=x;const k=s=>p.locator('#kb '+s).first();
 await p.waitForSelector('#boot',{state:'detached'});await p.waitForTimeout(500);

 await x.typ('ashita');await k('[data-k=sp]').tap();await p.waitForTimeout(150);
 await k('[data-p=ai]').tap();await p.waitForTimeout(300);await shot('40ai');
 await k('[data-ai=grab]').tap();await k('[data-ai=pre][data-v=ja]').tap();await k('#ais').tap();await p.waitForTimeout(700);await shot('41ans');console.log(await p.evaluate(()=>__ask.length+' '+__ask.at(-1).content.replace(/\n/g,'/')));
 await k('#aix').tap();await p.evaluate(()=>KB.setLang('zh'));await x.typ('nihao');console.log('aiq typing',await p.$eval('.pre',e=>e.textContent),await p.$$eval('.ln .g',l=>l.map(e=>e.innerHTML)));await k('[data-k=en]').tap();await k('[data-k=en]').tap();await p.waitForTimeout(500);console.log(await p.evaluate(()=>[__ask.length,__ask.at(-1).content]));
 await p.locator('.ln [data-ai=ins]').first().tap();await p.waitForTimeout(150);console.log('note',await x.note(),await p.$eval('#aibox',e=>e.hidden));
 // 自己的接口
 for(const t of ['openai','claude','gemini'])console.log(t,await p.evaluate(async t=>{window.TubaiNative={api:{type:t,url:'http://127.0.0.1:8123/mock',model:'m1',key:'sk-TEST'}};const r=await AI.ask([{role:'user',content:'rule'},{role:'user',content:'hi'}]);return r.text},t));
 console.log(await p.evaluate(async()=>{window.TubaiNative.api.url='http://127.0.0.1:8123/bad';try{await AI.ask([{role:'user',content:'r'},{role:'user',content:'hi'}])}catch(e){delete window.TubaiNative;return AI.errText(e)}}));
 // 流行语联网
 await k('[data-v=more]').tap();await p.waitForTimeout(200);await k('.mg [data-v=slang]').tap();await p.waitForTimeout(300);await p.locator('#snet').tap();await p.waitForTimeout(300);await shot('42slang');console.log(await p.$$eval('#sres .wr',l=>l.slice(0,3).map(e=>e.textContent)),await p.$$eval('#sres b',l=>l.length));
 await p.locator('#sres [data-a=slangOne]').first().tap();await p.waitForTimeout(200);await shot('43slang1');
 await p.waitForTimeout(4200);console.log(await p.evaluate(()=>Object.keys(__docs)));
 console.log(x.errs);await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
