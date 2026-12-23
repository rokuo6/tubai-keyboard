const {start}=require('./t.js');const D=process.argv[2]||'',W=+(process.argv[3]||390),H=+(process.argv[4]||780);(async()=>{
 const x=await start({skip:1,dark:D==='d',w:W,h:H});const {p,shot}=x;const T=D+W;
 await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));await p.waitForTimeout(500);await shot('80home'+T);
 await p.locator('.wsl').tap();await p.waitForTimeout(500);await shot('81slang'+T);await p.locator('.glass [data-s=next]').tap();await p.waitForTimeout(100);await p.locator('.glass .back').tap();await p.waitForTimeout(400);if(await p.locator('.glass').count())throw new Error('流行语卡没关掉');
 await p.evaluate(()=>openBooks());await p.waitForTimeout(500);await p.locator('[data-a=course]').tap();await p.waitForTimeout(600);await shot('82course'+T);await p.evaluate(()=>{closeTop(true);closeTop(true)});
 await p.evaluate(()=>praise(PRAISE.combo(5)));await p.waitForTimeout(400);await shot('83praise'+T);
 await p.evaluate(()=>showTab('me'));await p.waitForTimeout(300);await shot('84me'+T);
 await p.evaluate(()=>showTab('type'));await p.waitForTimeout(300);await shot('85type'+T);
 console.log(await p.evaluate(()=>document.documentElement.scrollWidth),x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
