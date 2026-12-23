/* 可疑情况一个个试 */
const A=require('../apk.js');
const lim=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('页面没反应')),ms))]);
const T={
 /* 手写一笔，还没认出来就按空格 */
 async ink(){const x=await A.open({ime:true}),{p}=x;await p.waitForFunction(()=>window.Eng&&Eng.ready('all'),0,{timeout:30000}).catch(()=>{});
  await p.evaluate(()=>KB.setHand());await p.waitForTimeout(3500);
  const b=await p.locator('.hw').boundingBox();const c=await p.context().newCDPSession(p);
  const st=async(x1,y1,x2,y2)=>{await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x1,y:y1}]});for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x1+(x2-x1)*i/6,y:y1+(y2-y1)*i/6}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})};
  await st(b.x+60,b.y+40,b.x+140,b.y+42);await st(b.x+100,b.y+15,b.x+100,b.y+120);
  await lim(p.evaluate(()=>document.querySelector('[data-k=sp]').dispatchEvent(new Event('x'))),3000);
  const s=await p.locator('[data-k=sp]').boundingBox();c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:s.x+20,y:s.y+20}]}).catch(()=>{});c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});
  await new Promise(r=>setTimeout(r,1200));return lim(p.evaluate(()=>[__f.t,KB.raw()]),4000)},
 /* 按着候选，另一根手指打字，再把手指滑到键盘外面抬起来 */
 async lost(){const x=await A.open({ime:true}),{p}=x;await p.waitForFunction(()=>Eng.ready('mix'),0,{timeout:30000});await x.typ('ka');
  const c=await p.context().newCDPSession(p);const b=await p.locator('.cand [data-c="0"]').boundingBox(),k=await p.locator('[data-k="c:n"]').boundingBox();
  const P=(id,x,y)=>({id,x,y});
  await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[P(1,b.x+10,b.y+10)]});
  await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[P(1,b.x+10,b.y+10),P(2,k.x+10,k.y+10)]});
  await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[P(1,b.x+10,b.y+10)]});
  await p.waitForTimeout(200);const mid=await p.evaluate(()=>[__f.t,KB.raw()]);
  await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(200);
  await x.typ('a');return{按键后:mid,最后:await p.evaluate(()=>[__f.t,KB.raw()]),候选:await x.cands()}},
};
(async()=>{const n=process.argv[2];try{console.log(n,JSON.stringify(await lim(T[n](),50000)))}catch(e){console.log(n,'!!',e.message.split('\n')[0])}process.exit()})();
