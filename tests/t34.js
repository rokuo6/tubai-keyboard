/* 语法 N5–N1。node t34.js 宽 高 字号% 底部 [d] [级别，逗号分开] */
const {start}=require('./t.js');
const [,,w=375,h=695,ts=110,nb=0,dk='n',LV='3,2,1']=process.argv;
(async()=>{
  const d=dk==='d'?'d':'';
  const x=await start({skip:1,dark:!!d,w:+w,h:+h});
  const {p,shot}=x;
  let bad=0;
  const ok=(t,v,i='')=>{if(!v)bad++;console.log(v?'ok':'坏',t,v?'':JSON.stringify(i))};
  const T=d+(+w===375?'':w);
  const shut=()=>p.evaluate(()=>{while(stack.length)closeTop(true)});
  await p.waitForSelector('#boot',{state:'detached'});
  await p.evaluate(([ts,nb])=>{
    document.documentElement.style.setProperty('-webkit-text-size-adjust',ts+'%');
    document.documentElement.style.setProperty('--nb',nb+'px');
    setCfg('auto',false);setCfg('book',1);
  },[ts,nb]);
  const LVS=LV.split(',').map(Number);
  if(LVS.includes(1)){
    await p.evaluate(()=>showTab('learn'));await p.waitForTimeout(300);
    const t4=await p.$eval('#p-learn .t4',e=>e.textContent);
    ok('首页显示 N1 语法',t4==='〜が早いか',t4);
    await p.locator('[data-a="goG"]').tap();await p.waitForSelector('.gk');await shot('gr1'+T);
    const tabs=await p.$$eval('#p-grammar .tabs button',l=>l.map(b=>b.innerText+(b.classList.contains('on')?'*':'')).join(' '));
    ok('五级都有，默认是 N1',tabs==='N5 N4 N3 N2 N1*',tabs);
    console.log(await p.$$eval('.gk',l=>l.map(b=>b.innerText.replace(/\n/g,' ')).join(' | ')));
    ok('只展开一组',await p.locator('.gk.on').count()===1);
    await p.locator('.gk').nth(2).tap();await p.waitForTimeout(200);
    ok('能换一组',(await p.$eval('.gk.on .g',e=>e.innerText))==='让步和转折');await shot('gr2'+T);
    await p.locator('.gk').nth(2).tap();await p.waitForTimeout(150);
    ok('再点收起来',await p.locator('.gk.on').count()===0);
    await p.locator('.gk').nth(0).tap();await p.waitForTimeout(150);
    await p.locator('#p-grammar [data-a="gram"]').first().tap();
    await p.waitForSelector('.over .foot .go');await p.waitForTimeout(150);await shot('gr3'+T);
    await p.locator('.over .foot .go').tap();
    for(let n=0;n<14;n++){
      await p.waitForTimeout(90);
      if(await p.locator('#fe').count())break;
      const a=await p.evaluate(()=>$$('.over').pop().querySelectorAll('.ans button').length);
      if(!a)continue;
      if(n<3)await shot('gq'+n+T);
      await p.evaluate(()=>$$('.over').pop().querySelector('.ans button').click());
      await p.waitForTimeout(60);if(n<2)await shot('gqa'+n+T);
      await p.locator('.over #fn').last().tap();
    }
    ok('三道题能做完',await p.locator('#fe').count()===1);await p.waitForTimeout(200);await shot('gr4'+T);
    ok('记成学过',await p.evaluate(()=>!!Store.get('prog','g:g1-1')));
    await shut();await p.evaluate(()=>showTab('grammar'));await p.waitForTimeout(150);
    await p.locator('[data-a="gset"]').tap();await p.waitForTimeout(200);
    ok('练这一组',/10/.test(await p.$eval('.over',e=>e.innerText)));await shut();
    const Q=[['わけがない','〜わけがない'],['が早いか','〜が早いか'],['がはやいか','〜が早いか'],['ざるを得ない','〜ざるを得ない'],['ざるをえない','〜ざるを得ない'],['いかんによらず','〜いかんによらず / 〜いかんにかかわらず'],['不得不','〜ざるを得ない'],['きらいがある','〜きらいがある'],['ときたら','〜ときたら'],['猫',''],['neko',''],['cute',''],['学校','']];
    for(const [q,want] of Q){
      const r=await p.evaluate(async q=>(await Grammar.find(q)).map(x=>x.p),q);
      ok('查语法 '+q,want?r[0]===want:!r.length,r);
    }
    await p.evaluate(()=>openDict('わけがない'));await p.waitForTimeout(900);await shot('gr5'+T);
    ok('词典里有语法',await p.locator('#dres [data-a="gram"]').count()>0);
    await p.locator('#dres [data-a="gram"]').first().tap();await p.waitForTimeout(250);
    ok('从词典点进语法',/语法/.test(await p.evaluate(()=>$$('.over').pop().querySelector('h1').textContent)));
    await shut();
  }
  /* 每一条都打开看：不横着溢出；每条的三道题都是四个不同的选项，一屏放得下 */
  const r=await p.evaluate(async LVS=>{
    const o={n:0,wide:[],ov:[],q:0,dup:[],qw:[],max:0};
    const G=(await fetch('data/grammar.json').then(r=>r.json())).filter(x=>LVS.includes(x.lv));
    const fr=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    for(const x of G){
      await ACT.gram(x.id);await fr();
      const b=$$('.over .body').pop();o.n++;
      if(b.scrollWidth>b.clientWidth+1||[...b.querySelectorAll('*')].some(e=>e.getBoundingClientRect().right>innerWidth+1))o.wide.push(x.p);
      o.max=Math.max(o.max,b.scrollHeight-b.clientHeight);
      $$('.over .foot .go').pop().click();await fr();
      for(let i=0;i<3;i++){
        const L=$$('.over').pop(),B=L.querySelector('.ls'),bs=[...L.querySelectorAll('.ans button')];
        if(bs.length!==4||new Set(bs.map(b=>b.textContent)).size!==4)o.dup.push(x.p+i);
        o.q++;
        if(B.scrollHeight>B.clientHeight+1)o.ov.push(x.p+' '+['意思','填空','哪一句'][i]+(B.scrollHeight-B.clientHeight));
        const out=()=>[...L.querySelectorAll('*')].some(e=>{const b=e.getBoundingClientRect();return b.width&&(b.right>innerWidth+1||b.left<-1)});
        if(out())o.qw.push(x.p+i);
        bs[0].click();if(out())o.qw.push(x.p+i+'答后');
        if(i<2)L.querySelector('#fn').click();
      }
      while(stack.length)closeTop(true);
    }
    return o;
  },LVS);
  ok(r.n+' 条都不横着溢出',!r.wide.length,r.wide.slice(0,6));
  ok(r.q+' 道题选项都是 4 个不同的',!r.dup.length,r.dup.slice(0,6));
  ok('题目都不横着溢出',!r.qw.length,r.qw.slice(0,8));
  console.log('一屏放不下的题',r.ov.length,r.ov.slice(0,8).join('；'),'　说明页最多要滑',r.max);
  console.log('错误',x.errs.length,x.errs.slice(0,3));
  console.log(bad?'有 '+bad+' 个坏的':'全部 ok');
  await x.b.close();process.exit(bad||x.errs.length?1:0);
})().catch(e=>{console.log(e);process.exit(1)});
