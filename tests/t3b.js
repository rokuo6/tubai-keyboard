const {start}=require('./t.js');(async()=>{
 const x=await start({skip:1,hash:'#type'});const {p,shot}=x;const k=s=>p.locator('#kb '+s).first();
 await p.waitForSelector('#boot',{state:'detached'});await p.waitForTimeout(500);
 // 小
 await x.typ('atsu');await k('[data-k=sm]').tap();await p.waitForTimeout(100);console.log('small',await p.$eval('.pre',e=>e.textContent),await x.cands());await k('[data-k=en]').tap();
 // 九宫格
 await p.evaluate(()=>{setCfg('lja','9');KB.refresh()});await p.waitForTimeout(100);await shot('29flick');
 const fl=async(c,dx,dy)=>p.evaluate(([c,dx,dy])=>{const e=document.querySelector(`[data-k="f:${c}"]`),r=e.getBoundingClientRect(),X=r.x+r.width/2,Y=r.y+r.height/2;const f=(t,x,y)=>e.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:y,pointerId:5}));f('pointerdown',X,Y);if(dx||dy)f('pointermove',X+dx,Y+dy);f('pointerup',X+dx,Y+dy)},[c,dx,dy]);
 await fl('な',0,30);await fl('か',-30,0);await p.waitForTimeout(120);console.log('flick',await p.$eval('.pre',e=>e.textContent),await x.cands());await k('[data-k=sp]').tap();
 await p.evaluate(()=>{setCfg('lzh','9');KB.setLang('zh')});await p.waitForTimeout(100);for(const c of '64426')await k(`[data-k="c:${c}"]`).tap();await p.waitForTimeout(250);console.log('t9',await x.cands());await shot('30t9');
 console.log(await x.note(),x.errs);await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
