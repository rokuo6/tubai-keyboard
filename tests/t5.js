const {start}=require('./t.js');const D=process.argv[2]||'';(async()=>{
 const x=await start({skip:1,dark:!!D});const {p,shot}=x;
 await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));
 await p.evaluate(()=>{Know.typed('食べる|たべる','cn');Know.typed('友達|ともだち','cn');Know.typed('学校|がっこう','ok');Know.quiz('猫|ねこ',true);Fav.toggle({key:'星|ほし',w:'星',r:'ほし',zh:'星星',ruby:[['星','ほし']],id:1532})});
 for(const s of ['mean','mem','conj','ex','rel']){await p.evaluate(s=>openWord('食べる|たべる',s),s);await p.waitForTimeout(500);await shot('50'+s+D);await p.evaluate(()=>closeTop(true))}
 await p.evaluate(()=>showTab('words'));await p.waitForTimeout(400);await shot('55words'+D);
 await p.evaluate(()=>showTab('grammar'));await p.waitForTimeout(400);await shot('56gram'+D);
 await p.locator('[data-a=gram]').nth(3).tap();await p.waitForTimeout(400);await shot('57g1'+D);await p.locator('.over .go').tap();await p.waitForTimeout(400);await shot('58gq'+D);await p.evaluate(()=>closeTop(true));await p.evaluate(()=>closeTop(true));
 await p.evaluate(()=>showTab('me'));await p.waitForTimeout(300);await shot('59me'+D);
 await p.evaluate(()=>ACT.kbset());await p.waitForTimeout(400);await shot('60kbset'+D);await p.evaluate(()=>closeTop(true));
 await p.evaluate(()=>ACT.kana());await p.waitForTimeout(300);await shot('61kana'+D);await p.evaluate(()=>closeTop(true));
 await p.evaluate(()=>openBooks());await p.waitForTimeout(700);await shot('62books'+D);await p.evaluate(()=>closeTop(true));
 await p.evaluate(()=>openDict('かわいい'));await p.waitForTimeout(600);await shot('63dict'+D);await p.evaluate(()=>closeTop(true));
 await p.evaluate(()=>ACT.phrEdit(''));await p.waitForTimeout(300);await shot('64phr'+D);await p.evaluate(()=>closeTop(true));
 await p.evaluate(()=>showTab('type'));await p.waitForTimeout(300);await p.locator('#kb [data-v=more]').first().tap();await p.waitForTimeout(300);await shot('65more'+D);
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
