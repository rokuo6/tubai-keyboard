/* 乱按机器人：两根手指随机点、滑、长按，隔一会儿检查还能不能打出字。参数：随机种子 */
const A=require('../apk.js');const seed0=+process.argv[2]||1;let sd=seed0*7919+17;const R=()=>(sd=(sd*1103515245+12345)&0x7fffffff)/0x7fffffff,ri=n=>Math.floor(R()*n);
const lim=(p,ms,m='页面没反应')=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error(m)),ms))]);
const W=375,H=740;
(async()=>{const x=await A.open({ime:true}),{p,errs}=x;await p.waitForFunction(()=>Eng.ready('all'),0,{timeout:40000});
  const c=await p.context().newCDPSession(p);const hist=[];const say=(...a)=>console.log('种子',seed0,...a);
  const F=new Map();let id=1;const pts=()=>[...F].map(([id,q])=>({id,x:q.x,y:q.y}));
  const dn=async(x,y)=>{let i=1;while(F.has(i))i++;F.set(i,{x,y});await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pts()});return i};
  const mv=async(i,x,y)=>{const q=F.get(i);q.x=x;q.y=y;await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pts()})};
  const up=async i=>{F.delete(i);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:pts()})};
  const cancel=async()=>{F.clear();await c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})};
  const W8=ms=>new Promise(r=>setTimeout(r,ms));
  const spots=()=>lim(p.evaluate(()=>{const k=document.querySelector('#kb');return[...k.querySelectorAll('button,textarea,.hw,[data-ph],[data-w]')].map(b=>{const r=b.getBoundingClientRect();return[r.left,r.top,r.width,r.height,b.dataset.k||(b.dataset.c!==undefined?'cand'+b.dataset.c:'')||(b.dataset.p?'p-'+b.dataset.p+'-'+(b.dataset.v||''):'')||(b.dataset.ai?'ai-'+b.dataset.ai:'')||b.className||b.id]}).filter(r=>r[2]>4&&r[3]>4&&r[1]<740&&r[0]<375&&r[0]>=0&&r[1]>=0)}),4000);
  const end=Date.now()+(+process.argv[3]||38)*1000;let n=0,chk=0,bad=0,T0=Date.now();
  const check=async()=>{/* 像人一样：把面板收起来，再打一个字看出不出得来 */
    chk++;for(const i of[...F.keys()])await up(i);await W8(120);
    const st=()=>lim(p.evaluate(()=>({vis:KB.visible(),T:KB.target()&&KB.target().id,raw:KB.raw(),panel:KB.panel(),lang:KB.lang(),lay:KB.layout(),ai:!document.querySelector('#aibox').hidden,menu:!!document.querySelector('.menu,.lsel'),dn:document.querySelectorAll('.k.dn').length,t:__f.t.length})),4000);
    let s=await st();if(s.ai){await p.locator('[data-ai=close]').tap();await W8(80)}
    s=await st();if(s.panel&&s.panel!=='cand'){const b=p.locator('#kb [data-k="p:"]').first();if(await b.count())await b.tap();else{const w=p.locator('#kb [data-k^="p:"]').first();await w.tap();await W8(60);await p.locator('#kb [data-k="p:"]').first().tap()}await W8(80)}
    s=await st();const s0={...s};
    if(s.raw){for(let i=0;i<60&&s.raw;i++){await p.locator('#kb [data-k=del]').first().tap({timeout:3000});s=await st()}}
    if(s.lay==='hw'){await p.locator('[data-k=lang]').tap();await W8(80);s=await st()}
    const k=await p.evaluate(()=>{const l=[...document.querySelectorAll('#kb .keys [data-k^="c:"],#kb .keys [data-k^="f:"]')].map(b=>b.dataset.k);return l.find(x=>/^(c:a|f:あ|c:2|c:h)$/.test(x))||l[0]||''});
    const t0=(await p.evaluate(()=>__f.t)).length;
    if(!k){bad++;say('!! 没有字母键',JSON.stringify(s0),hist.slice(-14).join(' '));return false}
    await p.locator(`#kb [data-k="${k}"]`).tap({timeout:3000});await W8(260);
    const r=await p.evaluate(()=>({raw:KB.raw(),c:document.querySelectorAll('.cand [data-c]').length}));
    await p.locator('#kb [data-k=sp]').tap({timeout:3000});await W8(200);const t1=await p.evaluate(()=>[__f.t.length,KB.raw(),window.__R&&0]);
    if(!r.raw||!r.c||t1[1]||t1[0]<=t0){bad++;say('!! 打不出字',JSON.stringify({s0,k,r,t0,t1}),'之前：',hist.slice(-16).join(' '));return false}
    return true};
  try{
    while(Date.now()<end){
      const burst=12+ri(24);
      for(let q=0;q<burst;q++){
        let l=await spots();/* 面板正在载入：等一下再看 */for(let z=0;z<8&&!l.length;z++){await new Promise(r=>setTimeout(r,250));l=await spots()}if(!l.length){say('!! 键盘空了',hist.slice(-12).join(' '));bad++;break}
        /* 会打开软件、关键盘的键照样点，假的安卓端只是记下来 */
        const keys=l.filter(b=>/^(c:|f:|sp|en|del|t:|cand|lang)/.test(b[4]));const pool=R()<.72&&keys.length?keys:l,s=pool[ri(pool.length)];
        const X=Math.min(W-1,s[0]+s[2]*(.15+R()*.7)),Y=Math.min(H-1,s[1]+s[3]*(.15+R()*.7));hist.push(s[4]);n++;
        const a=R();
        if(F.size<2){const i=await dn(X,Y);
          if(a<.55){await up(i)}
          else if(a<.7){hist.push('…长按');await W8(260+ri(300));if(F.has(i))await up(i)}
          else if(a<.85){hist.push('…滑');const dx=(R()-.5)*260,dy=(R()-.6)*220;for(let k=1;k<=4&&F.has(i);k++)await mv(i,Math.max(0,Math.min(W-1,X+dx*k/4)),Math.max(0,Math.min(H-1,Y+dy*k/4)));if(F.has(i))await up(i)}
          else if(a<.97){hist.push('…按着');F.get(i).keep=1}
          else{hist.push('…取消');await cancel()}
        }else{const i=[...F.keys()][ri(F.size)];if(R()<.4){const q=F.get(i);await mv(i,Math.max(0,Math.min(W-1,q.x+(R()-.5)*300)),Math.max(0,Math.min(H-1,q.y-R()*300)))}await up(i)}
        if(R()<.06){const k=['text','text','text','url','num','pass'][ri(6)],ag=R()<.5;hist.push('{换框'+(ag?'again':'')+k+'}');await p.evaluate(([k,ag])=>{__f.t=__f.t.slice(0,300);__f.s=__f.e=__f.t.length;__start({kind:ag?__f.kind:k},ag)},[k,ag])}
        if(R()<.03){hist.push('{收起}');await p.evaluate(()=>{IME.stop();setTimeout(()=>__start(),60)});await W8(90)}
        if(R()<.5)await W8(ri(70));
      }
      /* 检查的时候换回普通输入框 */
      if(await p.evaluate(()=>__f.kind!=='text')){for(const i of[...F.keys()])await up(i);await p.evaluate(()=>{IME.stop();__start()});await W8(80)}
      if(!await check()){await p.evaluate(()=>{IME.stop();__start()});await W8(150);const ok=await check();say(ok?'   重新点输入框能恢复':'   重新点输入框也不行');if(!ok)break;if(bad>5)break}
    }
  }catch(e){bad++;say('!!',e.message.split('\n')[0],'之前：',hist.slice(-20).join(' '))}
  say('点了',n,'下，检查',chk,'次，出问题',bad,'次；报错',errs.length,[...new Set(errs)].slice(0,4).join(' | '));process.exit()})().catch(e=>{console.log('种子',seed0,'机器人自己出错',e.message);process.exit()});process.on('exit',c=>{if(c!==0)console.log('退出码',c)});
