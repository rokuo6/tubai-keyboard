/* 整课走到结算；参数：答错的间隔(0=全对)、是否夜间。再走一次语法三题和复习 */
const {start}=require('./t.js');const bad=+(process.argv[2]||0),D=process.argv[3]||'';(async()=>{
 const fs=require('fs');const x=await start({skip:1,dark:!!D});const {p,shot}=x;const T=(bad||'')+D;
 await p.route('**/learn.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('/home/user/kana-ime/web/learn.js','utf8').replace("const B=$('#lb',el)","window.__q=()=>steps[i];const B=$('#lb',el)")}));
 await p.reload();await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));await p.waitForSelector('[data-a=lesson]');
 const run=async(name)=>{let n=0,wrong=0,spells=0,pr=0;const seen={};await p.waitForSelector('#fn, .ans');
  while(n++<120){
   if(await p.locator('#fe').count())break;
   const q=await p.evaluate(()=>{const q=window.__q();return{t:q.t,ok:q.opts?q.opts.findIndex(o=>o.ok):-1,ty:q.w?q.w.type.map(z=>z.t).join(''):'',k:q.key}});
   if(!seen[q.t]){seen[q.t]=1;await shot('2'+name+'-'+q.t+T)}
   const miss=bad&&n%bad===0;
   if(q.t==='spell'){spells++;if(miss){wrong++;await p.locator('#qs').tap()}else{await x.typ(q.ty);await p.locator('#fn').tap()}await p.waitForSelector('.fb');const r=await p.locator('.fb b').textContent();if(!miss&&r!=='对了')console.log('SPELL FAIL',q)}
   else if(q.t!=='intro'){const c=await p.locator('.ans button').count();if(miss)wrong++;await p.locator('.ans button').nth(miss?(q.ok+1)%c:q.ok).tap();await p.waitForSelector('.fb')}
   if(await p.locator('.praise').count()&&!pr++)await shot('2'+name+'-praise'+T);
   await p.locator('#fn').tap();await p.waitForTimeout(15);
  }
  await p.waitForTimeout(500);await shot('2'+name+'-end'+T);console.log(name,'steps',n,'wrong',wrong,'spells',spells,'praiseSeen',pr,Object.keys(seen).join(','));
  await p.locator(await p.locator('#fq').count()?'#fq':'#fe').tap();await p.waitForTimeout(300)};
 await p.locator('[data-a=lesson]').first().tap();await run('lesson');
 console.log(await p.evaluate(()=>[Store.all('srs').length,JSON.stringify(Store.all('prog')),JSON.stringify(Store.all('day')),Know.list('doubt').length,Know.list('cn').length,Know.list('ok').length]));
 await p.evaluate(()=>ACT.gram(1)).catch(()=>{});
 if(!await p.locator('.over .go').count()){await p.evaluate(()=>showTab('grammar'));await p.waitForSelector('[data-a=gram]');await p.locator('[data-a=gram]').first().tap()}
 await p.waitForTimeout(300);await p.locator('.over .go').tap();await run('gram');
 await p.evaluate(()=>{while(stack.length)closeTop(true);['食べる|たべる','友達|ともだち','学校|がっこう','可愛い|かわいい','星|ほし'].forEach(k=>Know.typed(k,'cn'));Lesson.drill(Know.list('cn').map(z=>z.k||z.key||z),'考拼读')});await run('drill');
 await p.evaluate(()=>showTab('learn'));await p.waitForTimeout(500);await shot('2home'+T);
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
