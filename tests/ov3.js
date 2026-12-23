/* 卡片一屏放不放得下：node ov3.js 宽 高 字号百分比 底部高度 */
const {start}=require('./t.js');
const [,,w,h,ts='100',nb='0']=process.argv;
(async()=>{
  const x=await start({skip:1,w:+w,h:+h});const {p}=x;
  await p.waitForSelector('#boot',{state:'detached'});await p.waitForSelector('.wsl b');
  await p.evaluate(([ts,nb])=>{
    document.documentElement.style.setProperty('-webkit-text-size-adjust',ts+'%');
    document.documentElement.style.setProperty('--nb',nb+'px');
  },[ts,nb]);
  const r=await p.evaluate(async nb=>{
    const o={over:{s:0,i:0,w:0},n:{s:0,i:0,w:0},z:{},wide:[],hid:[],ex:[]};
    await Eng.stage('all');setCfg('auto',0);
    const fr=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const chk=(t,b,k)=>{
      o.n[t]++;const key=t+b.style.getPropertyValue('--z');o.z[key]=(o.z[key]||0)+1;
      if(b.scrollHeight>b.clientHeight+1){o.over[t]++;if(o.ex.length<8)o.ex.push(k+' '+(b.scrollHeight-b.clientHeight))}
      if(b.scrollWidth>b.clientWidth+1)o.wide.push(k);
      const q=$$('.over .go').pop().getBoundingClientRect();
      if(q.bottom>innerHeight-nb+.5||q.height<44)o.hid.push(k);
    };
    const shut=()=>{while(stack.length)closeTop(true)};
    for(const q of await slang()){await ACT.slangOne(q.w);await fr();chk('s',$('.gc'),q.w);shut()}
    for(const lv of [5,4,3,2,1]){
      const k=await keysOf(lv);
      for(let i=0;i<k.length;i+=Math.ceil(k.length/60)){
        const c=await eng('brief',k[i]);if(!c)continue;c.d=await eng('detail',k[i]);
        Lesson.run({title:'x',steps:[{t:'intro',w:{...c,false:c.d&&c.d.false},key:null}]});await fr();chk('i',$('#lb'),k[i]);shut();
      }
      for(let i=3;i<k.length;i+=Math.ceil(k.length/40)){await openWord(k[i]);await fr();chk('w',$('.over .body'),k[i]);shut()}
    }
    return o;
  },+nb);
  const bad=r.over.s+r.over.i+r.over.w+r.wide.length+r.hid.length;
  console.log((bad?'坏 ':'ok ')+[w,h,ts,nb].join(' '),JSON.stringify(r),x.errs.slice(0,3));
  if(bad||x.errs.length)process.exitCode=1;
  await x.b.close();
})().catch(e=>{console.error(e);process.exit(1)});
