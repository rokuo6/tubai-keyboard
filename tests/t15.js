const {start}=require('./t.js');const D=process.argv[2]||'';(async()=>{const x=await start({skip:1,dark:!!D,w:360,h:720});const {p,shot}=x;await p.waitForSelector('#boot',{state:'detached'});
 await p.evaluate(()=>showTab('me'));await p.locator('[data-a=author]').scrollIntoViewIfNeeded();await p.waitForTimeout(200);await shot('e0'+D);await p.locator('[data-a=author]').tap();await p.waitForTimeout(300);await shot('e1'+D);
 console.log(await p.$$eval('.over .row',l=>l.map(r=>r.innerText.replace(/\n/g,' ')+' '+(r.href||''))));await p.locator('.over [data-c]').first().tap();await p.waitForTimeout(150);console.log(await p.locator('#toast').textContent());
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
