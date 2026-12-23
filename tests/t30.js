/* 问 AI 时键盘不能被挡住，打字时没有东西盖住输入框和按钮。node t30.js 宽 高 字号% 底部高度 [d] */
const {start}=require('./t.js');
const [,,w='375',h='695',ts='110',nb='0',d]=process.argv;
(async()=>{
  const x=await start({skip:1,mock:1,w:+w,h:+h,dark:d==='d'});const {p,shot}=x;let bad=0,n=0;
  const ok=(t,v,i='')=>{if(!v)bad++;console.log(v?'ok':'坏',t,i)};
  await p.waitForSelector('#boot',{state:'detached'});
  await p.evaluate(([ts,nb])=>{document.documentElement.style.setProperty('-webkit-text-size-adjust',ts+'%');document.documentElement.style.setProperty('--nb',nb+'px')},[ts,nb]);
  await p.evaluate(()=>{showTab('type');const n=$('#note');n.value='猫うさぎ学校学校可愛い学生最明日';KB.show(n)});await p.waitForTimeout(200);
  /* 每个按键、按钮、输入框：在屏幕里，而且最上面的就是它自己 */
  const chk=async t=>{
    await p.waitForTimeout(150);
    const r=await p.evaluate(nb=>{const o=[],B=innerHeight-nb;const L=[...document.querySelectorAll('#kb .kr:last-child .k, #kb .candw .x, #aiq, #aix, #ais, [data-ai=pre], .ah button')].filter(e=>e.offsetParent);
      for(const e of L){const q=e.getBoundingClientRect(),nm=(e.id||e.textContent||e.dataset.k||'').slice(0,8);if(q.bottom>B+.5||q.top<-.5){o.push(nm+' 出界'+Math.round(q.bottom-B));continue}
        for(const [a,b] of [[.08,.15],[.5,.5],[.92,.85],[.08,.85]]){const m=document.elementFromPoint(q.left+q.width*a,q.top+q.height*b);if(!(m===e||e.contains(m))){o.push(nm+' 被盖住');break}}}
      return{o,kb:Math.round($('#kb').getBoundingClientRect().bottom-innerHeight),n:L.length}},+nb);
    n++;ok(t+' '+r.n,!r.o.length&&r.kb<=0,r.o.slice(0,6).join('；')+' '+r.kb);await shot(`ai${w}x${h}_${n}${d||''}`);
  };
  await p.locator('[data-p="ai"]').tap();await chk('刚打开');
  await p.evaluate(()=>KB.setLang('zh'));await p.waitForTimeout(100);await x.typ('wxihuanni');await chk('打 wxihuanni');
  const c=await x.cands();ok('第一个是我喜欢你',c[0]==='我喜欢你',c.slice(0,4).join(' '));
  await p.locator('.candw .x').tap();await chk('候选展开');await p.locator('.candw .x').tap();
  await x.pickC('我喜欢你');ok('打进第 1 格',await p.$eval('#aiq',e=>e.value)==='我喜欢你');
  await p.locator('#aix').tap();await x.typ('zmhui');await chk('在下面那格打字');
  await p.evaluate(()=>{KB.clearRaw();$('#aix').value='怎么回';$('#aix').dispatchEvent(new Event('input',{bubbles:true}))});
  await p.locator('#ais').tap();await p.waitForTimeout(700);await shot(`ai${w}x${h}_r`);
  await p.locator('#aix').tap();await p.waitForTimeout(200);await chk('接着问，还没打');
  await x.typ('tshuo');await chk('接着问，打 tshuo');
  const l=await p.evaluate(()=>{const q=$('#aic').getBoundingClientRect();return Math.round(q.height)});ok('回答还看得到',l>60,l);
  await p.evaluate(()=>KB.setLang('ja'));await p.waitForTimeout(100);await p.evaluate(()=>KB.clearRaw());await x.typ('hanasu');await chk('日语');
  console.log(x.errs);if(bad||x.errs.length)process.exitCode=1;await x.b.close();
})().catch(e=>{console.error(e);process.exit(1)});
