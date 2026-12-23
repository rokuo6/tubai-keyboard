/* 手写认字慢的手机：还没认出来就按空格 */
const A=require('../apk.js');const lim=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('页面没反应')),ms))]);
(async()=>{const b=await A.browser();const ctx=await b.newContext({viewport:{width:375,height:740},hasTouch:true,isMobile:true,locale:'zh-CN'});
  await ctx.addInitScript(d=>{const W=window.Worker;window.Worker=function(u){const w=new W(u);if(!/hand/.test(u))return w;const o={postMessage:m=>w.postMessage(m)};w.onmessage=e=>setTimeout(()=>o.onmessage&&o.onmessage(e),d);w.onerror=e=>o.onerror&&o.onerror(e);return o}},+process.argv[2]);
  const x=await A.open({ime:true},ctx),{p}=x;await p.waitForFunction(()=>Eng.ready('mix'),0,{timeout:30000});await p.evaluate(()=>KB.setHand());await p.waitForTimeout(2500);
  const c=await ctx.newCDPSession(p),bx=await p.locator('.hw').boundingBox(),s=await p.locator('[data-k=sp]').boundingBox();
  const st=async(x1,y1,x2,y2)=>{await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x1,y:y1}]});for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x1+(x2-x1)*i/6,y:y1+(y2-y1)*i/6}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})};
  await st(bx.x+60,bx.y+60,bx.x+160,bx.y+60);
  c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:s.x+20,y:s.y+20}]}).catch(()=>{});c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});
  await new Promise(r=>setTimeout(r,+process.argv[2]+1500));
  try{console.log(process.argv[2],JSON.stringify(await lim(p.evaluate(()=>[__f.t,KB.raw()]),4000)))}catch(e){console.log(process.argv[2],'!!',e.message)}process.exit()})();
