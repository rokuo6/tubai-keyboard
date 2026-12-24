'use strict';
/* 公共工具、词的掌握状态、各个页面 */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICON={star:'<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',play:'<path d="M4 9.5v5h3.5l5 4v-13l-5 4zM16 9a4.2 4.2 0 010 6M18.6 6.5a8 8 0 010 11"/>',back:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',down:'<path d="M5 9l7 7 7-7"/>',up:'<path d="M5 15l7-7 7 7"/>',del:'<path d="M8.5 5.5H21v13H8.5L3 12zM12 9.5l5 5M17 9.5l-5 5"/>',ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',find:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',face:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5a4.5 4.5 0 007 0M9 9.5v.8M15 9.5v.8"/>',enter:'<path d="M19 6v7H6M10 9l-4 4 4 4"/>',sp:'<path d="M5 11v5h14v-5"/>',left:'<path d="M14 7l-5 5 5 5"/>',right:'<path d="M10 7l5 5-5 5"/>',swap:'<path d="M4 9h15l-4-4M20 15H5l4 4"/>',copy:'<path d="M8 8h12v12H8zM16 8V4H4v12h4"/>',edit:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',shift:'<path d="M12 4l8 9h-4.5v6h-7v-6H4z"/>'};
const ic=(n,on)=>`<svg viewBox="0 0 24 24" aria-hidden="true"${on?' class="on"':''}>${ICON[n]}</svg>`;
const rubyH=r=>(r||[]).map(([b,t])=>t?`<ruby>${E(b)}<rt>${E(t)}</rt></ruby>`:E(b)).join('');
const rubyS=s=>E(s).replace(/\{([^|{}]*)\|([^{}]*)\}/g,'<ruby>$1<rt>$2</rt></ruby>').replace(/\*([^*]+)\*/g,'<mark>$1</mark>').replace(/＿+/g,'<mark>＿＿＿</mark>');
const plain=s=>s.replace(/\{([^|]*)\|[^}]*\}/g,'$1').replace(/\*/g,'');
const yomi=s=>s.replace(/\{[^|]*\|([^}]*)\}/g,'$1').replace(/\*/g,'');
/* 把拼错的地方标出来：多打、打错的字母标红，漏掉的地方放一个小记号 */
function spellDiff(a,b){
  if(!b)return E(a);const x=a.toLowerCase(),y=b.toLowerCase(),n=x.length,m=y.length,d=Array.from({length:n+1},(_,i)=>{const r=new Array(m+1).fill(0);r[0]=i;return r});for(let j=0;j<=m;j++)d[0][j]=j;
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(x[i-1]!==y[j-1]?1.1:0));if(i>1&&j>1&&x[i-1]===y[j-2]&&x[i-2]===y[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}
  let i=n,j=m,o='';const er=t=>`<i class="er">${E(t)}</i>`;while(i||j){const c=d[i][j];
    if(i&&j&&x[i-1]===y[j-1]&&c===d[i-1][j-1]){o=E(a[i-1])+o;i--;j--}else if(i>1&&j>1&&x[i-1]===y[j-2]&&x[i-2]===y[j-1]&&x[i-1]!==x[i-2]&&Math.abs(c-d[i-2][j-2]-1)<1e-6){o=er(a.slice(i-2,i))+o;i-=2;j-=2}
    else if(i&&j&&Math.abs(c-d[i-1][j-1]-1.1)<1e-6){o=er(a[i-1])+o;i--;j--}else if(i&&Math.abs(c-d[i-1][j]-1)<1e-6){o=er(a[i-1])+o;i--}else{o='<i class="er gap"></i>'+o;j--}}
  return o.replace(/(<i class="er gap"><\/i>)+/g,'<i class="er gap"></i>');
}
const markW=(s,w)=>E(s).replace(new RegExp('\\b('+w.replace(/[^a-z]/gi,'')+'\\w{0,3})\\b','gi'),'<mark>$1</mark>');
const pick1=a=>a[Math.random()*a.length|0],shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const noTone=s=>(s||'').normalize('NFD').replace(/ü/g,'v').replace(/[\u0300-\u0307\u0309-\u036f]/g,'').replace(/u\u0308/g,'v');

/* ---------- 设置 ---------- */
const DEF={book:5,bookja:5,goal:8,voice:'3',theme:'sys',color:'',lang:'ja',langAI:'zh',lja:'26',lzh:'26',len:'26',hw:false,hwAI:false,hwu:false,feed:true,kh:44,small:false,strip:true,furi:true,fuzzy:true,slip:true,vib:true,snd:false,emo:true,ennext:true,track:true,auto:true,tools:['more','clip','phr','kao','fav','dic']};
/* 教程里临时换的设置，不写进存档 */
const CFGX={};
const cfg=k=>k in CFGX?CFGX[k]:Store.get('set',k,DEF[k]),setCfg=(k,v)=>Store.set('set',k,v);
/* 主题色：一个颜色配白（白天）或黑（夜间）。浅色上写黑字，深色上写白字；线和小字自动调到看得清。
   默认是兔白红，写在 style.css 里 */
const RED='#bd5029',COLORS=[['兔白红',''],['橙','#e8895f'],['黄','#ffd23f'],['草绿','#6bb04a'],['初音绿','#39c5bb'],['天蓝','#5bb8f0'],['蓝','#2b6fd6'],['紫','#8457d1'],['樱花粉','#f6a9bd'],['墨','#3d4048']];
const Hue=(()=>{
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=a=>'#'+a.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('');
  const lum=h=>{const[r,g,b]=rgb(h).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
  const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*t))},ct=(a,b)=>{const x=lum(a)+.05,y=lum(b)+.05;return x>y?x/y:y/x};
  /* 往黑或往白调，直到和底色的对比够 */
  const fit=(c,bg,n)=>{const to=lum(bg)>.4?'#000000':'#ffffff';let o=c;for(let t=0;t<=1&&ct(o,bg)<n;t+=.04)o=mix(c,to,t);return o};
  const hsv=h=>{const[r,g,b]=rgb(h).map(x=>x/255),m=Math.max(r,g,b),d=m-Math.min(r,g,b);let k=0;if(d)k=m===r?((g-b)/d+6)%6:m===g?(b-r)/d+2:(r-g)/d+4;return[k*60,m?d/m:0,m]};
  const from=(h,s,v)=>{const f=n=>{const k=(n+h/60)%6;return 255*(v-v*s*Math.max(0,Math.min(k,4-k,1)))};return hex([f(5),f(3),f(1)])};
  return{lum,mix,ct,fit,hsv,from,on:c=>lum(c)>.225?'#14110f':'#ffffff'};
})();
const NIGHT={bg:'#0e0f12',line:'#26282d',line2:'#41444c',tb:'#2c2e35',kb:'#131418',kbg:'#0b0c0e',key:'#2d3036',key2:'#1d1f24',ksh:'#040405'};
const PAINT=['or','fl','on','ort','pale','say','sayt','ink','sub',...Object.keys(NIGHT)];
function paint(c,d){
  const st=document.documentElement.style,v={};
  if(/^#[0-9a-f]{6}$/.test(c||'')){
    let bg='#ffffff';
    if(d){for(const k in NIGHT)v[k]=Hue.mix(NIGHT[k],c,.07);bg=v.bg;v.ink='#ececee';v.sub='#a2a5ae'}
    Object.assign(v,{fl:c,on:Hue.on(c),say:c,sayt:Hue.on(c),or:Hue.fit(c,bg,d?2.6:1.9),ort:Hue.fit(c,bg,d?6:4.7),pale:Hue.mix(bg,c,.13)});
  }
  for(const k of PAINT)st.setProperty('--'+k,v[k]||'');
}
function theme(){const t=cfg('theme'),a=document.documentElement.dataset.theme,d=t==='dark'||t==='sys'&&(a==='dark'||!a&&matchMedia('(prefers-color-scheme:dark)').matches);document.documentElement.classList.toggle('dark',d);paint(cfg('color'),d);if(window.TubaiNative)TubaiNative.bar(d)}
theme();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);
new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

const NV=window.TubaiNative||null;
/* ---------- 引擎 ---------- */
/* 引擎在另一条线上跑。它没载入成功、或者忽然没有回音了，就关掉重新开一个，没做完的事重做一遍。
   安装包里的软件放到后台一会儿，也先把它的引擎关掉：词典很占内存，内存不够的时候系统会把键盘一起关了 */
const Eng=(()=>{
  const wait=new Map(),st={},need=['ja','mix','zh','all'],bar=[],TOTAL=14.1e6;let w=null,n=0,fails=0,dead=0,cold=true,back=null,quiet=0,dog=0,pLoad=1,pRun=1;
  for(const k of need){st[k]={};st[k].p=new Promise(r=>st[k].r=r)}st.any={now:true};
  /* 重新开的引擎，要等那件事用得到的词典载入好了再交给它 */
  const AT={kana:'any',ja:'mix',words:'mix',analyze:'mix',cut:'mix',zhToJa:'mix',hand:'mix',hist:'mix',raws:'mix',uws:'mix',learn:'mix',learnWord:'mix',forget:'mix',fuzzy:'mix',clear:'mix',zh:'zh',hasCode:'zh',loadCode:'zh'};
  const post=(id,q)=>{if(q.sent||!w||!cold&&!st[AT[q.fn]||'all'].now)return;q.sent=true;w.postMessage({id,fn:q.fn,args:q.args})};
  const spawn=()=>{
    if(w){w.onmessage=w.onerror=null;w.terminate()}
    const x=w=new Worker('engine.js');for(const k of need)st[k].now=false;quiet=0;watch();
    x.onmessage=({data:d})=>{
      if(x!==w)return;quiet=0;
      if(d.id){pRun=1;const q=wait.get(d.id);wait.delete(d.id);if(q)d.err?q.rej(new Error(d.err)):q.res(d.r);return}
      if(d.got)bar.forEach(f=>f(Math.min(.99,d.got/TOTAL)));
      if(d.step){const s=st[d.step];s.now=s.ok=true;s.r();if(d.step==='all')fails=0;
        if(!cold){/* 学过的词先重新告诉它 */if(d.step==='mix'&&back)back();for(const [id,q] of wait)post(id,q)}}
      if(d.fail)broke();
    };
    x.onerror=()=>x===w&&broke();
  };
  const redo=()=>{cold=false;dead=0;for(const q of wait.values())q.sent=false;spawn()};
  const broke=()=>{if(++fails>4){dead=Date.now();bar.forEach(f=>f(-1));return}setTimeout(redo,fails*700)};
  /* 看门的：有事交出去了，六秒没有任何回音，就是坏了。载入的时候慢一点，等二十八秒。
     数次数，不看钟：手机睡着的时候钟也在走。
     重开一次，下回就多等一倍：特别慢的手机不会还没载完又被重开 */
  const watch=()=>{clearTimeout(dog);dog=setTimeout(()=>{if(!w||dead||st.all.now&&!wait.size)return;if(++quiet<(st.all.now?3*pRun:14*pLoad))return watch();if(st.all.now)pRun=Math.min(8,pRun*2);else pLoad=Math.min(16,pLoad*2);NV&&NV.host.note&&NV.host.note('词典没有回音，重新开了一个');redo()},2000)};
  spawn();
  return{call:(fn,...args)=>new Promise((res,rej)=>{const id=++n,q={res,rej,fn,args};if(!wait.size){quiet=0;watch()}wait.set(id,q);if(!w||dead&&Date.now()-dead>8000){fails=0;redo()}else post(id,q)}),
    stage:k=>st[k].p,ready:k=>!!st[k].ok,onLoad:f=>bar.push(f),again:f=>{back=f},on:()=>!!w,wake:()=>{if(!w)redo()},
    sleep:()=>{if(!w||wait.size||!st.all.now)return false;w.onmessage=w.onerror=null;w.terminate();w=null;return true},
    /* 只在测试里用：装作引擎忽然没了 */ _kill:()=>w.terminate()};
})();
const eng=Eng.call;
/* 软件在后台：手机内存紧就半分钟后、不紧就五分钟后，让引擎歇着。回来马上重新载入 */
if(NV&&!NV.ime){let t=0;const low=()=>{try{return!!NV.host.low()}catch(e){return false}};
  document.addEventListener('visibilitychange',()=>{clearTimeout(t);if(!document.hidden)return Eng.wake();let k=0;const go=()=>{if(document.hidden&&!((++k>=10||low())&&Eng.sleep())&&k<40)t=setTimeout(go,30000)};t=setTimeout(go,30000)})}
/* 安装包里，键盘和软件各有一份引擎和存档，一边改了另一边跟上 */
Store.onChange((n,ks)=>{const g=k=>Store.get(n,k,null);
  if(n==='set'){theme();if(typeof KB!=='undefined'&&!KB.raw())KB.refresh();return}
  if(!Eng.ready('mix')||!Eng.on())return;
  if(n==='uw')eng('uws',ks.map(k=>[k,g(k)]));if(n==='hist')eng('hist',ks.map(k=>[k,g(k)||0]));if(n==='raw')eng('raws',ks.map(k=>{const v=g(k);return v&&v.t?[k,v.t,v.s]:[k,'']}))});

/* ---------- 日期 ---------- */
const DAY=()=>{const d=new Date();return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)};
const dayStat=(d=DAY())=>Store.get('day',''+d,{n:0,r:0,g:0,k:0});
const addDay=(k,n=1)=>{const x={...dayStat()};x[k]=(x[k]||0)+n;Store.set('day',''+DAY(),x)};
function streak(){let d=DAY(),n=0;const on=x=>{const s=dayStat(x);return s.n+s.r+s.g+s.k>0};if(!on(d))d--;while(on(d)){n++;d--}return n}

/* ---------- 会不会：平时打字才算数 ----------
   cn    用中文打出来的，不会读
   doubt 背词时答对过，还没在打字时用出来，存疑
   ok    平时打字时按读音一次打对，会了 */
const IV=[0,1,2,4,7,15,30,90];
const Know={
  name:{cn:'不会读',doubt:'存疑',ok:'会了'},label(k,s){return s==='cn'&&k.startsWith('e:')?'不会拼':this.name[s]},
  state(k){const r=Store.get('rd',k),s=Store.get('srs',k);if(r&&r.s==='ok')return'ok';if(r&&r.s==='cn')return s&&s.g&&s.t>r.lc?'doubt':'cn';return s&&s.g?'doubt':s?'cn':''},
  /* 打字时用到一个词。返回要不要在释义条上说一句 */
  typed(k,by){
    if(!cfg('track')||!k||!by)return'';
    const r=Store.get('rd',k),now=Date.now(),srs=Store.get('srs',k);
    if(by==='cn'){Store.set('rd',k,{s:'cn',c:(r?.c||0)+1,n:r?.n||0,lc:now});Store.set('srs',k,{b:0,x:srs?.x||0,g:0,d:DAY(),t:now});return r?.s==='ok'?'back':'cn'}
    if(r?.s==='ok'){Store.set('rd',k,{...r,n:(r.n||0)+1});return''}
    const seen=Math.max(r?.lc||0,srs?.t||0);
    if(seen&&now-seen<6e5)return'soon';
    Store.set('rd',k,{s:'ok',c:r?.c||0,n:(r?.n||0)+1,lc:r?.lc||0});
    if(srs)Store.set('srs',k,{...srs,b:7,g:1,d:DAY()+90});
    return seen?'ok':'';
  },
  quiz(k,good){
    const s=Store.get('srs',k)||{b:0,x:0},ok=this.state(k)==='ok';
    const b=good?Math.min(s.b+1,ok?7:5):0;
    Store.set('srs',k,{b,x:(s.x||0)+(good?0:1),g:good?1:0,d:DAY()+(good?IV[b]:1),t:Date.now()});
    if(!good&&ok)Store.set('rd',k,{...Store.get('rd',k),s:'cn',lc:Date.now()-1});
  },
  due(){const d=DAY();return Store.all('srs').filter(([,s])=>s.d<=d).sort((a,b)=>a[1].b-b[1].b||a[1].d-b[1].d).map(x=>x[0])},
  list(st){const t=new Map();for(const [k,,at] of [...Store.all('srs'),...Store.all('rd')])t.set(k,Math.max(at,t.get(k)||0));return[...t].filter(([k])=>this.state(k)===st).sort((a,b)=>b[1]-a[1]).map(x=>x[0])},
};
const Fav={
  has:k=>!!Store.get('fav',k),
  toggle(i){const k=i.key||i.w+'|'+(i.r||'');if(Store.get('fav',k)){Store.del('fav',k);toast('取消收藏了');return false}
    Store.set('fav',k,{w:i.w,r:i.r||'',zh:i.zh||'',ruby:i.ruby||[[i.w,'']],id:i.id??-1});if(!Store.get('srs',k)&&i.key&&!k.startsWith('s:'))Store.set('srs',k,{b:0,x:0,g:0,d:DAY(),t:0});toast('收藏好了');return true},
};

/* ---------- 小部件 ---------- */
let toastT=0;function toast(t,ms=1900){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,ms)}
const barH=(t,right='')=>`<div class="bar"><button class="ic back" data-a="back" aria-label="返回">${ic('back')}</button><h1>${t}</h1>${right}</div>`;
let noVoice=0;const say=async(i,v,auto)=>{if(i.L==='en'){if(!await Voice.en(i.form?i.s:i.w)&&!auto)toast('这台手机没有英语语音',2600);return}const r=await Voice.word(i.id??-1,i.r||i.w,v);if(!r&&!auto&&Date.now()-noVoice>2e4){noVoice=Date.now();toast('这个词没有录音，手机也没有日语语音',2600)}};
const ACT={back:()=>closeTop()};
$('#main').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const f=ACT[b.dataset.a];if(f)f(b.dataset.v,b,e)});

/* 一张卡一屏放下：太长的词先缩到一行，再一档一档收紧字号和间距。换手机、改字体大小、转屏都会重新算 */
const fitNow=b=>{
  for(const c of $$('.cw',b)){c.style.whiteSpace='';let k=1;for(;k>.5;k-=.05){c.style.setProperty('--k',k);if(c.scrollWidth<=c.clientWidth+1)break}if(k<=.5){c.style.setProperty('--k',.65);c.style.whiteSpace='normal'}}
  if(b.dataset.fix)return 1;
  for(const z of[1,.9,.8,.7,.6,.5,.4]){b.style.setProperty('--z',z);b.classList.toggle('tiny',z<.55);if(b.scrollHeight<=b.clientHeight+1)return z}return 0};
const fitRO=new ResizeObserver(l=>l.forEach(x=>x.target.isConnected?fitNow(x.target):fitRO.unobserve(x.target)));
const fitCard=b=>{fitNow(b);fitRO.observe(b)};

/* 盖在上面的页面 */
const stack=[];
function openOver(html,o={}){
  const el=document.createElement('section');el.className='over';el.innerHTML=html;$('#main').append(el);
  stack.push({el,...o,kb:KB.target()});KB.hide();syncNav();try{location.hash='p'+stack.length}catch(e){}return el;
}
function closeTop(force){
  const s=stack[stack.length-1];if(!s)return;
  if(!force&&s.guard&&s.guard())return;
  stack.pop();s.el.remove();Voice.stop();s.onClose&&s.onClose();
  if(s.kb&&s.kb.isConnected)KB.show(s.kb);else KB.hide();
  syncNav();try{location.hash=stack.length?'p'+stack.length:tab}catch(e){}
  if(!stack.length&&tab!=='type')showTab(tab,true);
}
addEventListener('hashchange',()=>{const h=location.hash.slice(1),m=/^p(\d+)$/.exec(h),d=m?+m[1]:0;if(d<stack.length&&(m||TABS.includes(h)||!h)){if(stack.length-d===1)closeTop()}else if(!m&&TABS.includes(h)&&h!==tab&&!stack.length)showTab(h)});
const syncNav=()=>{$('#nav').hidden=stack.length>0||KB.visible()};

/* 底部弹出的选择 */
function sheet(title,opts,say2){return new Promise(res=>{
  const d=document.createElement('div');d.className='sheet';
  d.innerHTML=`<div class="in">${say2?`<p class="pad" style="font-size:18px">${E(say2)}</p>`:''}${title?`<div class="sec" style="padding-top:12px">${E(title)}</div>`:''}<div class="opts">${opts.map((o,i)=>`<button data-i="${i}">${E(o)}</button>`).join('')}</div></div>`;
  d.onclick=e=>{const b=e.target.closest('[data-i]');if(b||e.target===d){d.remove();res(b?+b.dataset.i:-1)}};$('#app').append(d)})}

/* ---------- 标签页 ---------- */
const TABS=['learn','type','grammar','words','me'];let tab='learn';
function showTab(t,keep){
  tab=t;for(const x of TABS)$('#p-'+x).hidden=x!==t;$$('#nav button').forEach(b=>{b.classList.toggle('on',b.dataset.tab===t);b.setAttribute('aria-current',b.dataset.tab===t?'page':'false')});
  PAGE[t]&&PAGE[t]();if(!keep){$('#p-'+t).scrollTop=0;try{if(!stack.length)location.hash=t}catch(e){}}
  if(t==='type'){if(!stack.length)KB.show($('#note'))}else if(!stack.length)KB.hide();syncNav();
}
$('#nav').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){Voice.stop();showTab(b.dataset.tab)}};

/* ---------- 兔白 ---------- */
const sceneH=(h,info='',mk='')=>`<div class="scene" style="height:${h}px"><div class="info">${info}</div><img src="tubai.webp" alt="兔白">${mk?`<span class="mk">${mk}</span>`:''}</div>`;
/* 逐字显示的对话框；点一下显示全句，再点下一句 */
function talk(box,lines,o={}){
  let i=-1,t=0,full='';const p=$('p',box),sc=o.scene;box.setAttribute('aria-live','polite');
  const stop=()=>{clearInterval(t);t=0;p.textContent=full;box.classList.remove('typing');if(i>=lines.length-1){box.classList.toggle('wait',!o.onEnd);o.onShown&&o.onShown()}};
  const next=()=>{
    if(t){stop();return}
    if(i>=lines.length-1){o.onEnd&&o.onEnd();return}
    full=lines[++i];p.textContent='';box.classList.add('typing');box.classList.remove('wait');
    if(sc&&/[！♪？]/.test(full)){sc.classList.remove('hop');void sc.offsetWidth;sc.classList.add('hop')}
    let n=0;t=setInterval(()=>{n+=1;p.textContent=full.slice(0,n);if(n>=full.length)stop()},matchMedia('(prefers-reduced-motion:reduce)').matches?1:28);
  };
  box.onclick=next;if(sc)sc.onclick=next;next();
  return{next,end:()=>{clearInterval(t);t=0;box.onclick=null}};
}

/* ---------- 学习首页 ---------- */
const EBOOK={zk:'初中英语',gk:'高中英语',cet4:'英语四级',cet6:'英语六级',ky:'考研英语',ielts:'雅思',toefl:'托福',gre:'GRE'},isEB=l=>l in EBOOK;
const lvName=l=>isEB(l)?EBOOK[l]:l?'N'+l:'';
const BOOKS={5:'N5 入门',4:'N4 初级',3:'N3 中级',2:'N2 中高级',1:'N1 高级',...EBOOK},bookKeys={};
/* 背英语的时候，语法还是按之前那本日语词书来 */
const jaLv=()=>isEB(cfg('book'))?cfg('bookja'):cfg('book');
async function keysOf(lv){await Eng.stage(isEB(lv)?'all':'ja');return bookKeys[lv]||(bookKeys[lv]=await eng('book',lv))}
const PER=8,doneL=(lv,i)=>!!Store.get('prog',lv+':'+i);
const nextLesson=(lv,n)=>{for(let i=0;i<n;i++)if(!doneL(lv,i))return i;return-1};
let SLANG=null,SLD='';
/* 会过时的内容（现在是流行语）：安装包一天去问一次有没有新的，有就换掉，不用重装。只下载，不上传任何东西。
   地址由安装包给（TubaiNative.feed），没有就用自带的；网页版每次打开就是最新的 */
const Feed={
  async get(n){const a=await fetch('data/'+n).then(r=>r.json()).catch(()=>null);let b=null;try{b=JSON.parse(localStorage.getItem('tubai.feed.'+n))}catch(e){}return b&&(!a||b.d>a.d)?b:a||{d:'',l:[]}},
  async pull(n,ok){
    const u=window.TubaiNative&&TubaiNative.feed,at='tubai.feedat.'+n;if(!u||!cfg('feed'))return false;
    try{if(Date.now()-(+localStorage.getItem(at)||0)<864e5)return false;const j=await fetch(u+n,{cache:'no-store',signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw 0;return r.json()});
      localStorage.setItem(at,Date.now());if(!/^\d{4}-\d\d-\d\d$/.test(j.d)||!Array.isArray(j.l))return false;const l=j.l.filter(ok);if(!l.length)return false;localStorage.setItem('tubai.feed.'+n,JSON.stringify({d:j.d,l}));return true}catch(e){return false}}
};
/* 自己联网找到的排在前面，后面是随页面附带的 */
const slang=async()=>{if(!SLANG){const f=await Feed.get('slang.json');SLANG=f.l;SLD=f.d;Feed.pull('slang.json',w=>w&&['w','r','zh','ex','exzh','tag','src'].every(k=>typeof w[k]==='string'&&w[k].length<400)&&/^https:\/\//.test(w.url||'')&&(w.y===undefined||Number.isInteger(w.y))).then(o=>{if(o)SLANG=null})}const mine=Store.all('slg').sort((a,b)=>b[2]-a[2]).map(([,w,t])=>({...w,t}));const h=new Set(mine.map(w=>w.w));return[...mine,...SLANG.filter(w=>!h.has(w.w))].sort((a,b)=>(b.y||0)-(a.y||0))};
/* 哪年的、现在说会不会被笑。跟着今年是哪年自己变，不用改数据 */
const slYear=w=>w.yt||(w.y?w.y+' 年':'年份没查到');
const slAge=w=>{const a=new Date().getFullYear()-w.y;return w.k?['一直在用','放心说','k']:!w.y?['','不知道是哪年的，先看看就好','']:a<=1?['正流行','现在说正好','n']:a<=3?['有点过时','听得懂就好，少说','m']:a<=9?['过时了','再说会被朋友笑','o']:['老古董','说出来，朋友会叫你古代人','o']};
const slTag=w=>{const[t,,c]=slAge(w);return t?`<em class="sa a-${c}">${t}</em>`:''};
/* 首页和「更多」里显示哪一个：看过的往后排，没看过的从最新的开始。每次回来都换下一个 */
let slCur=null,slAt=0;
const slSeen=w=>Store.set('sls',w.w,Store.get('sls',w.w,0)+1);
const slangNow=async()=>{const l=await slang();if(!l.length)return null;if(slCur&&Date.now()-slAt<700)return slCur;
  let b=null,m=1e9;for(const w of l){const n=Store.get('sls',w.w,0);if(n<m&&!(slCur&&w.w===slCur.w&&l.length>1)){m=n;b=w}}
  slCur=b;slAt=Date.now();slSeen(b);return b};
const slTile=w=>`<span>流行语</span><b lang="ja">${E(w?w.w:'')}</b>${w?`<span class="yl">${E(slYear(w))}${slTag(w)}</span>`:''}`;
const gramNext=async()=>{try{const g=await fetch('data/grammar.json').then(r=>r.json()),l=g.filter(x=>x.lv===+jaLv());return l.find(x=>!Store.get('prog','g:'+x.id))||l[0]}catch(e){return null}};
const PAGE={
  /* 首页：手机小组件那样的四列格子。4×4 背词和语法，左下 2×2 词书和复习，右下 2×2 流行语 */
  async learn(){
    const p=$('#p-learn'),lv=cfg('book'),keys=await keysOf(lv),n=Math.ceil(keys.length/PER),cur=nextLesson(lv,n),i=cur<0?0:cur,due=Know.due().length,[w,g]=await Promise.all([slangNow(),gramNext()]);
    let done=0;for(let k=0;k<n;k++)if(doneL(lv,k))done++;
    p.innerHTML=`<div class="wg">
      <div class="w44">
        <button class="wa" data-a="lesson" data-v="${i}"><span class="t1">${lvName(lv)}　第 ${i+1} 课</span><span class="t2">开始背词</span><span class="pg"><i style="width:${n?done/n*100:0}%"></i></span></button>
        <button class="wb" data-a="goG"><span class="t3">语法</span><span class="t4" lang="ja">${E(g?g.p.split(' / ')[0]:'')}</span></button>
      </div>
      <div class="w22">
        <button class="wc" data-a="book"><span>词书</span><b${isEB(lv)?' class="zb"':''}>${lvName(lv).replace(/^(英语|考研)(.*)$/,(m,a,b)=>a==='英语'?b:a).replace('英语','')}</b></button>
        <button class="wc" data-a="review"><span>复习</span><b class="${due?'hot':''}">${due}</b></button>
      </div>
      <button class="w22 wsl" data-a="slangOne" data-v="${E(w?w.w:'')}">${slTile(w)}</button>
    </div>`;
  },
  type(){
    const p=$('#p-type');if($('#note'))return;
    p.innerHTML=`<div class="bar"><h1>打字</h1><button class="b" data-a="copyNote">复制</button><button class="b" data-a="clearNote" style="margin:0 12px">清空</button><button class="b" data-a="tourMenu">教程</button></div><textarea id="note" data-kb inputmode="none" autocomplete="off" autocapitalize="off" spellcheck="false" lang="ja" aria-label="打字区" placeholder="在这里随便打&#10;不会读的汉字就打中文拼音，比如 keaii → 可愛い"></textarea><button class="row openkb" data-a="openkb"><span class="g">打开键盘</span></button>`;
    const n=$('#note');try{n.value=localStorage.getItem('tubai.draft')||''}catch(e){}
    n.addEventListener('input',()=>{try{localStorage.setItem('tubai.draft',n.value)}catch(e){}});
  },
  grammar(){Grammar.page()},
  words(){wordsPage()},
  me(){mePage()},
};
ACT.goG=()=>showTab('grammar');
ACT.book=()=>openBooks();
ACT.openkb=()=>KB.show($('#note'));
ACT.copyNote=async()=>{const t=$('#note').value;if(!t)return toast('还没有内容');KB.addClip(t);try{await navigator.clipboard.writeText(t);toast('复制好了')}catch(e){$('#note').select();toast('没有复制权限，已经帮你全选')}};
ACT.clearNote=()=>{const n=$('#note');if(!n.value)return;const old=n.value;n.value='';n.dispatchEvent(new Event('input'));const e=$('#toast');toast('清空了');n.dataset.old=old};

/* ---------- 词的列表 ---------- */
const stTag=k=>{const s=k&&Know.state(k);return s?`<span class="st ${s}">${Know.label(k,s)}</span>`:''};
const wordRow=(i,o={})=>`<button class="row" data-a="${o.a||'word'}" data-v="${E(o.v||i.key)}"><span class="g"><span lang="ja" class="wr">${rubyH(i.ruby)}</span>${i.face&&i.face!==i.w?`　<small lang="ja">${E(i.face)}</small>`:''}<br><small>${E(i.zh)}</small></span>${o.r!==undefined?o.r:stTag(i.key)}</button>`;
ACT.word=v=>openWord(v);
let wtab='cn';
const WT={cn:['不会','用中文打出来的日语词、拼错过的英语词，会自动记在这里。平时打字时自己打对，才会移走。','考我怎么拼'],doubt:['存疑','背词时答对了，还没在平时打字里直接打出来。可能是真会，也可能过两天就忘。','再考一遍'],ok:['会了','不靠中文、不改错，平时打字时用读音直接打出来的词。',''],fav:['收藏','长按候选词，或者点单词页的星星。','练习收藏'],bad:['常错','答错两次以上的词。','再练一遍']};
const listOf=t=>t==='fav'?Store.all('fav').sort((a,b)=>b[2]-a[2]).map(x=>x[0]):t==='bad'?Store.all('srs').filter(x=>x[1].x>1).sort((a,b)=>b[1].x-a[1].x).map(x=>x[0]):Know.list(t);
const infoOf=async keys=>{if(keys.some(k=>k.startsWith('e:')))await Eng.stage('all');const r=await eng('infos',keys);return keys.map((k,i)=>r[i]&&!k.startsWith('s:')?{...r[i],key:k}:Store.get('fav',k)?{...Store.get('fav',k),key:k}:null)};
async function wordsPage(){
  const p=$('#p-words'),l=listOf(wtab),T=WT[wtab],show=l.slice(0,150),inf=(await infoOf(show)).filter(Boolean);
  p.innerHTML=`<div class="bar"><h1>生词本</h1><button class="b" data-a="dict">查词典</button></div><div class="tabs">${Object.keys(WT).map(k=>`<button data-a="wtab" data-v="${k}" class="${k===wtab?'on':''}">${WT[k][0]} ${listOf(k).length||''}</button>`).join('')}</div><p class="pad sm">${T[1]}</p>${T[2]&&l.length?`<div class="pad" style="padding-top:0"><button class="go" data-a="drill">${T[2]}</button></div>`:''}<div id="list" class="top">${inf.map(i=>wordRow(i,i.key.startsWith('s:')?{a:'slangOne',v:i.key.slice(2).split('|')[0],r:''}:{r:wtab==='bad'?`<span class="v">错 ${Store.get('srs',i.key).x} 次</span>`:wtab==='fav'?stTag(i.key):''})).join('')}</div>${l.length?'':`<p class="empty">${{cn:'还没有。去打字试试，不会读的词就用中文打，英语拼错了就点改正。',doubt:'还没有。背完一课就会有。',ok:'还没有。用读音打字，打对的词会出现在这里。',fav:'还没有收藏。',bad:'还没有。'}[wtab]}</p>`}${l.length>150?`<p class="pad sm">只显示最近的 150 个，共 ${l.length} 个。</p>`:''}`;
}
addEventListener('claude:export',e=>{try{e.detail.setRows('#list',listOf(wtab).map(k=>{const f=Store.get('fav',k),[w,r]=k.replace(/^[se]:/,'').split('|');return{单词:f?.w||w,读音:f?.r||r||'',意思:f?.zh||'',状态:Know.label(k,Know.state(k))||''}}))}catch(x){}});
ACT.wtab=v=>{wtab=v;wordsPage()};
ACT.cnlist=()=>{wtab='cn';showTab('words')};
ACT.drill=()=>Lesson.drill(listOf(wtab).filter(k=>!k.startsWith('s:')),wtab==='cn'?'拼读':WT[wtab][0]);

/* ---------- 单词页 ---------- */
function pitch(r,ac){
  const m=[];for(const c of r.replace(/[〜～]/g,''))if(/[ゃゅょぁぃぅぇぉャュョァィゥェォ]/.test(c)&&m.length)m[m.length-1]+=c;else m.push(c);
  const a=ac===''||ac==null?null:+ac.split(/[,+]/)[0];if(a===null||isNaN(a))return'';
  return`<span class="pa" lang="ja" aria-label="声调 ${a}">${m.map((x,i)=>{const h=a===0?i>0:a===1?i===0:i>0&&i<a;return`<i class="${h?'h':''}${h&&i===a-1?' d':''}">${E(x)}</i>`}).join('')}</span><small class="sm"> 声调 ${E(ac)}</small>`;
}
const romaji=i=>(i.type||[]).map(x=>x.t).join('');
async function openWord(key,sect='mean'){
  const el=openOver(barH('单词')+'<div class="body"><p class="empty">正在载入词典…</p></div>');
  await Eng.stage('all');const d=await eng('detail',key);if(!el.isConnected)return;if(d&&d.L==='en')return openEn(el,key,d);
  const eg=d&&d.eg?await enLinks(short(d.eg,56)):'';if(!d){$('.body',el).innerHTML='<p class="empty">词典里没有这个词</p>';return}
  let sec=sect;const secs=[['mean','词义'],['mem','记忆'],...(d.conj.length?[['conj','变形']]:[]),['ex','例句'],['rel','近义']];
  const cnWay=d.faceRuby.some(x=>x[1])&&d.kj.length&&d.faceRuby.every(([c,y])=>!y||d.kj.some(k=>k.c===c))?d.faceRuby.map(([c,y])=>y?noTone(d.kj.find(k=>k.c===c).tone):null):null;
  const S={
    mean(){const st=Know.state(key),r=Store.get('rd',key);return`<p class="mz">${E(d.zh)}</p>${tri(d.jg&&['日',`<span lang="ja">${E(d.jg)}</span>`],!d.jg&&['日',`<button class="b" data-a="jgAI">让 AI 用日语解释</button>`],eg&&['英',`<span lang="en">${eg}</span>`])}<p class="sm pdx">${E(d.pos)}${d.lv?`　${lvName(d.lv)}`:''}${d.alt.length?`　也写作 <span lang="ja">${E(d.alt.join('、'))}</span>`:''}</p>${d.note?`<p class="pdx sm" lang="ja">${E(d.note)}</p>`:''}
      <p class="pdx kn1">${{cn:`不会读。用中文打过 ${r?.c||0} 次，下次复习会考你怎么拼。`,doubt:'存疑。背词时答对了，等你平时打字直接用读音打出来，才算会。',ok:`会了。平时打字时直接打对过 ${r?.n||1} 次。`,'':'还没学过。'}[st]}</p>`},
    mem(){const fx={diff:'和中文写法一样，意思不一样。小心。',same:'和中文写法、意思都一样，只要记住读音。'}[d.false];const tips=[];if(d.r.includes('っ'))tips.push('中间有促音「っ」，念到那里停一拍。');if(/[おこそとのほもよろごぞどぼぽょうゅくすつぬふむゆるぐず]う|[えけせてねへめれげぜでべぺ]い|ー/.test(d.r))tips.push('有长音，要拉满一拍，短了会变成别的词。');
      return`<div class="sec">怎么打</div><div class="ty">${d.type.map(x=>`<span class="${x.sp?'sp':''}"><small lang="ja">${E(x.k)}</small>${E(x.t)}</span>`).join('')}</div>${d.type.some(x=>x.sp)?'<p class="pdx sm">橙色是小假名。促音双写后面的辅音，拗音连着打，不用按 x。</p>':''}${d.org?`<p class="pdx mt">外来语，来自 ${E(d.org)}。</p>`:''}${fx?`<p class="pdx mt">${fx}</p>`:''}${tips.map(t=>`<p class="pdx mt">${t}</p>`).join('')}${d.kj.map(k=>`<div class="kj pdx"><div class="c" lang="ja">${E(k.c)}</div><div class="g"><p>这里念「<b lang="ja">${E(k.y)}</b>」${k.t?`，${k.t}读`:''}</p><p class="sm">中文 ${E(k.sm)} ${E(k.tone)}　音读 <span lang="ja">${E(k.on.join('、')||'—')}</span>　训读 <span lang="ja">${E(k.kun.map(x=>x.replace('.','·')).join('、')||'—')}</span></p>${k.rule?`<p class="tag">${E(k.rule)}</p>`:''}${k.same.length?`<p class="sm">同样念「<span lang="ja">${E(k.y)}</span>」：${k.same.map(s=>`<button class="lk" lang="ja" data-a="word" data-v="${E(s[3])}">${E(s[0])}</button>`).join('　')}</p>`:''}${k.other.length?`<p class="sm">换个念法：${k.other.map(s=>`<button class="lk" lang="ja" data-a="word" data-v="${E(s[3])}">${E(s[0])}</button> <span lang="ja">${E(s[1])}</span>`).join('　')}</p>`:''}</div></div>`).join('')}
      <div class="sec">我自己的记法</div><div class="pdx"><textarea class="t" data-kb inputmode="none" id="memo" rows="2" aria-label="我自己的记法" placeholder="谐音、画面、故事，写什么都行">${E(Store.get('memo',key,''))}</textarea><button class="b" data-a="memoAI" style="margin-top:8px">让 AI 想一个</button></div>`},
    conj(){return`<table class="pdx">${d.conj.map((c,i)=>`<tr><td>${E(c[0])}<br><span class="sm">${E(c[1])}</span></td><td lang="ja">${E(c[2])}<br><span class="sm">${c[3]===c[2]?'':E(c[3])}</span></td><td style="width:44px;padding:0"><button class="ic" data-a="sayT" data-v="${E(c[3])}" aria-label="听">${ic('play')}</button></td></tr>`).join('')}</table>`},
    ex(){return d.ex.length?d.ex.map((x,i)=>`<button class="row" data-a="sayEx" data-v="${i}"><span class="g"><span lang="ja" class="exs">${rubyS(x[0])}</span><br><small>${E(x[1])}</small></span>${ic('play')}</button>`).join(''):'<p class="empty">这个词还没有例句</p>'},
    rel(){return(d.rel.length||d.syn.length)?d.rel.map(r=>`<button class="row" ${r.key?`data-a="word" data-v="${E(r.key)}"`:''}><span class="g"><span lang="ja" class="wr">${rubyS(r.rb)}</span><br><small>${E(r.zh)}</small></span><span class="v">${E(r.t)}</span></button>`).join('')+(d.syn.length?`<div class="sec">意思相近</div>${d.syn.map(i=>wordRow(i)).join('')}`:''):'<p class="empty">没有找到相近的词</p>'},
  };
  const vs=VOICES.filter(v=>v.id==='sys'||Voice.has(v.id,d.id));
  const draw=()=>{const y=$('.body',el);y.innerHTML=`<div class="card"><p class="cw" lang="ja">${rubyH(d.faceRuby)}</p><button class="pr" data-a="sayW" aria-label="听发音"><span>${pitch(d.r,d.ac)||`<span lang="ja">${E(d.r)}</span>`}</span>${ic('play')}</button></div><div class="vo" ${vs.length<2?'hidden':''}>${vs.map(v=>`<button data-a="sayAs" data-v="${v.id}" class="${v.id===cfg('voice')?'on':''}">${v.n}</button>`).join('')}</div><div class="tabs stick">${secs.map(([k,n])=>`<button data-a="wsec" data-v="${k}" class="${k===sec?'on':''}">${n}</button>`).join('')}</div><div class="${sec==='mean'?'ce':''}">${S[sec]()}</div>`;
    y.dataset.fix=sec==='mean'?'':1;fitCard(y);const m=$('#memo',el);if(m)m.addEventListener('input',()=>Store.set('memo',key,m.value))};
  el.insertAdjacentHTML('beforeend','<div class="foot"><button class="go" data-a="quizW">练这个词</button></div>');
  $('.bar',el).insertAdjacentHTML('beforeend',`<button class="ic" data-a="favW" aria-label="收藏">${ic('star',Fav.has(key))}</button>`);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;let hit=true;
    if(a==='sayW')say(d);else if(a==='sayAs'){setCfg('voice',v);$$('.vo button',el).forEach(x=>x.classList.toggle('on',x===b));say(d,v)}
    else if(a==='wsec'){sec=v;const t=$('.body',el).scrollTop;draw();$('.body',el).scrollTop=Math.min(t,$('.tabs',el).offsetTop)}
    else if(a==='sayT')Voice.word(-1,v);else if(a==='sayEx')Voice.sent(d.id,+v,yomi(d.ex[v][0]));
    else if(a==='favW'){b.innerHTML=ic('star',Fav.toggle(d))}
    else if(a==='memoAI'){const m=$('#memo',el);b.disabled=true;b.textContent='……在想';AI.ask([{role:'user',content:`给中文母语者想一个好记的方法，帮他记住日语词「${d.face}」读作「${d.r}」，意思是「${d.zh}」。可以用中文谐音、画面感、汉字读音规律，重点是记住读音。只写一条，60 字以内，不要开场白，不用 Markdown。`}],{cache:false}).then(r=>{const t=(m.value.trim()?m.value.trim()+'\n':'')+r.text.trim();Store.set('memo',key,t);if(m.isConnected){m.value=t;m.style.height=m.scrollHeight+'px'}}).catch(e=>toast(AI.errText(e),3000)).finally(()=>{b.disabled=false;b.textContent='再想一个'})}
    else if(a==='jgAI'){b.disabled=true;b.textContent='……在想';AI.ask([{role:'user',content:`用简单的日语（N4 以内的词和语法）解释日语词「${d.face}」（读作 ${d.r}，中文意思是「${d.zh}」），像小学生国语词典那样写一句，40 字以内。只写解释本身，不要假名注音，不要开场白，不用 Markdown。`}],{cache:true}).then(r=>{d.jg=r.text.trim();if(el.isConnected)draw()}).catch(e=>{toast(AI.errText(e),3000);b.disabled=false;b.textContent='让 AI 用日语解释'})}
    else if(a==='quizW')Lesson.one(key,()=>draw());else hit=false;
    if(hit)e.stopPropagation()});
  draw();KB.emit('word',key);if(cfg('auto'))Voice.word(d.id,d.r);
}

/* 太长的释义只留前面几个说法 */
const short=(t,n)=>{const p=t.split(/([;,]\s*)/);let o=p[0];for(let i=1;i<p.length;i+=2){if((o+p[i]+p[i+1]).length>n)break;o+=p[i]+p[i+1]}return o};
/* 三种语言的释义，一种一行 */
const tri=(...l)=>{l=l.filter(Boolean);return l.length?`<dl class="tri">${l.map(([k,h])=>`<div><dt>${k}</dt><dd>${h}</dd></div>`).join('')}</dl>`:''};
/* 英语说法里能查到的词做成可以点的 */
async function enLinks(g){const P=g.split(/([;,]\s*)/),W=P.map(x=>x.replace(/^(to|a|an|the) /,'')),I=await eng('infos',W.map(x=>'e:'+(/^[a-z'-]+$/i.test(x)?x:'')));return P.map((x,i)=>I[i]&&!I[i].form?`${E(x.slice(0,x.length-W[i].length))}<button class="lk" data-a="word" data-v="${E(I[i].key)}">${E(W[i])}</button>`:E(x)).join('')}
/* 英语词的页面 */
function openEn(el,key,d){
  let sec='mean';const secs=[['mean','词义'],...(d.ja.length?[['ja','日语']]:[]),...(d.forms.length?[['form','变化']]:[]),['mem','记忆'],...(d.syn.length||d.fam.length?[['rel','相关']]:[])];$('.bar h1',el).textContent='英语单词';
  const S={
    mean(){const st=Know.state(key),r=Store.get('rd',key),ja=d.ja.slice(0,4);return`<p class="mz">${E(d.zh)}</p>${tri(ja.length&&['日',ja.map(x=>`<button class="lk" lang="ja" data-a="word" data-v="${E(x.key)}">${E(x.w)}</button>`).join('　')],d.jg&&['　',`<span lang="ja">${E(d.jg.split('；').slice(0,2).join('；'))}</span>`],d.ed&&['英',`<span lang="en">${E(short(d.ed,76))}</span>`])}${d.sx?`<button class="ce1" data-a="sayE" data-v="${E(d.sx)}"><span class="exe" lang="en">${markW(d.sx,d.w)}</span></button>`:''}${d.books.length?`<p class="sm pdx">${d.books.map(b=>EBOOK[b]).join('　')}</p>`:''}
      <p class="pdx kn1">${{cn:`不会拼。拼错或者靠中文打过 ${r?.c||0} 次，下次复习会让你自己拼。`,doubt:'存疑。背词时答对了，等你平时打字直接拼对，才算会。',ok:`会了。平时打字时直接拼对过 ${r?.n||1} 次。`,'':'还没学过。'}[st]}</p>`},
    ja(){return d.ja.map(i=>wordRow(i)).join('')},
    form(){return`<table class="pdx">${d.forms.map(([n,w,x])=>`<tr><td>${E(n)}</td><td lang="en">${E(w)}${x?'　<span class="sm tag">不规则</span>':''}</td><td style="width:44px;padding:0"><button class="ic" data-a="sayE" data-v="${E(w)}" aria-label="听">${ic('play')}</button></td></tr>`).join('')}</table>`},
    mem(){return`<div class="sec">我自己的记法</div><div class="pdx"><textarea class="t" data-kb inputmode="none" id="memo" rows="2" aria-label="我自己的记法" placeholder="词根、谐音、故事，写什么都行">${E(Store.get('memo',key,''))}</textarea><button class="b" data-a="memoAI" style="margin-top:8px">让 AI 想一个</button></div><div class="sec">例句</div>${d.sx?`<button class="row" data-a="sayE" data-v="${E(d.sx)}"><span class="g exe" lang="en">${markW(d.sx,d.w)}</span>${ic('play')}</button>`:''}<div class="pdx" id="exai"><button class="b" data-a="exAI" style="margin-top:8px">让 AI 造三句</button></div>`},
    rel(){return(d.fam.length?`<div class="sec">长得像的</div>${d.fam.map(i=>wordRow(i)).join('')}`:'')+(d.syn.length?`<div class="sec">意思相近</div>${d.syn.map(i=>wordRow(i)).join('')}`:'')},
  };
  const draw=()=>{const y=$('.body',el);y.innerHTML=`<div class="card"><p class="cw" lang="en">${E(d.w)}</p><button class="pr" data-a="sayW" aria-label="听发音"><span class="ipa">${d.ipa?`/${E(d.ipa)}/`:'听'}</span>${ic('play')}</button></div><div class="tabs stick">${secs.map(([k,n])=>`<button data-a="wsec" data-v="${k}" class="${k===sec?'on':''}">${n}</button>`).join('')}</div><div class="${sec==='mean'?'ce':''}">${S[sec]()}</div>`;
    y.dataset.fix=sec==='mean'?'':1;fitCard(y);const m=$('#memo',el);if(m)m.addEventListener('input',()=>Store.set('memo',key,m.value))};
  el.insertAdjacentHTML('beforeend','<div class="foot"><button class="go" data-a="quizW">练这个词</button></div>');
  $('.bar',el).insertAdjacentHTML('beforeend',`<button class="ic" data-a="favW" aria-label="收藏">${ic('star',Fav.has(key))}</button>`);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;let hit=true;
    const ask=(c,f,t,n)=>{b.disabled=true;b.textContent='……在想';AI.ask([{role:'user',content:c}],{cache:false}).then(f).catch(x=>toast(AI.errText(x),3000)).finally(()=>{b.disabled=false;b.textContent=n})};
    if(a==='sayW')say(d);else if(a==='sayE')say({L:'en',w:v});else if(a==='wsec'){sec=v;const t=$('.body',el).scrollTop;draw();$('.body',el).scrollTop=Math.min(t,$('.tabs',el).offsetTop)}
    else if(a==='favW')b.innerHTML=ic('star',Fav.toggle(d));else if(a==='quizW')Lesson.one(key,()=>draw());
    else if(a==='memoAI'){const m=$('#memo',el);ask(`给中文母语者想一个好记的方法，帮他记住英语词「${d.w}」的拼写和意思（${d.zh}）。可以用词根词缀、谐音、画面感，重点是记住怎么拼。只写一条，60 字以内，不要开场白，不用 Markdown。`,r=>{const t=(m.value.trim()?m.value.trim()+'\n':'')+r.text.trim();Store.set('memo',key,t);if(m.isConnected){m.value=t;m.style.height=m.scrollHeight+'px'}},0,'再想一个')}
    else if(a==='exAI'){const y=$('#exai',el);ask(`用英语词「${d.w}」（${d.zh}）造三个日常会话里会用到的短句，每句 12 个词以内。一句占一行，格式是：英文｜中文｜日文。不要编号，不要别的话，不用 Markdown。`,r=>{const l=r.text.trim().split('\n').map(x=>x.split('｜')).filter(x=>x.length>1);if(y.isConnected)y.insertAdjacentHTML('beforebegin',l.map(x=>`<button class="row" data-a="sayE" data-v="${E(x[0].trim())}"><span class="g"><span class="exe" lang="en">${markW(x[0].trim(),d.w)}</span><br><small>${E(x[1].trim())}${x[2]?`<br><span lang="ja">${E(x[2].trim())}</span>`:''}</small></span>${ic('play')}</button>`).join(''))},0,'再造三句')}
    else hit=false;if(hit)e.stopPropagation()});
  draw();KB.emit('word',key);if(cfg('auto'))say(d,undefined,1);
}

/* ---------- 词典 ---------- */
function openDict(q=''){
  const el=openOver(barH('查词典')+`<div class="pdx"><input class="t" id="dq" data-kb inputmode="none" autocomplete="off" aria-label="查词" placeholder="中文、日语、罗马字、英语都可以"></div><div class="body" id="dres"></div>`);
  const inp=$('#dq',el),res=$('#dres',el);let no=0;
  const go=async s=>{const n=++no;if(!s.trim()){res.innerHTML='<p class="empty">比如：可爱、kawaii、かわいい、cute</p>';return}await Eng.stage('all');const[r,gr]=await Promise.all([eng('search',s),Grammar.find(s).catch(()=>[])]);if(n!==no)return;const zh=/[\u4e00-\u9fff]/.test(s)&&!/[ぁ-ヿ]/.test(s),G=l=>l.length?`<div class="sec">${(l[0].L==='en'?'英语':'日语')+(zh?'怎么说':'')}</div>${l.map(i=>wordRow(i)).join('')}`:'',J=r.filter(x=>x.L!=='en'),N=r.filter(x=>x.L==='en'),en1=r[0]&&r[0].L==='en',cut=J.length>6&&N.length&&!en1;
    res.innerHTML=(gr.length?`<div class="sec">语法</div>${gr.map(x=>Grammar.row(x)).join('')}`:'')+(!r.length?gr.length?'':'<p class="empty">没有找到</p>':en1?G(N.slice(0,1))+G(J.slice(0,12))+(N.length>1?`<div class="sec">${N[0].form||N[0].w.toLowerCase()===s.trim().toLowerCase()?'还有这些英语词':'也可能是'}</div>${N.slice(1).map(i=>wordRow(i)).join('')}`:'')+J.slice(12).map(i=>wordRow(i)).join(''):cut?G(J.slice(0,6))+G(N)+`<div class="sec">还有这些日语词</div>${J.slice(6).map(i=>wordRow(i)).join('')}`:G(J)+G(N))};
  inp.addEventListener('input',()=>go(inp.value));const off=KB.on((t,v)=>{if(t==='raw'&&KB.target()===inp&&v)go(inp.value+v)});stack[stack.length-1].onClose=off;
  inp.value=q;go(q);KB.show(inp);
}
ACT.dict=()=>openDict();

/* ---------- 流行语 ---------- */
const slangH=w=>`<button class="row" data-a="slangOne" data-v="${E(w.w)}"><span class="g"><span lang="ja" class="wr">${E(w.w)}</span>　<small lang="ja">${w.r===w.w?'':E(w.r)}</small>${w.k?slTag(w):''}<br><small>${E(w.zh)}</small></span></button>`;
/* 一年一段，从新到老 */
const slangL=l=>{let h='',y='';for(const w of l){const t=slYear(w);if(t!==y){y=t;h+=`<div class="sec sly">${E(t)}${slTag({...w,k:0})}</div>`}h+=slangH(w)}return h};
async function openSlang(){
  let l=await slang(),q='',busy=false;
  const el=openOver(barH('流行语','<button class="b" data-a="slangQuiz">小测</button>')+`<div class="pdx"><input class="t" id="sq" data-kb inputmode="none" autocomplete="off" aria-label="搜索流行语" placeholder="搜词，或者搜年份"></div><div class="body" id="sres"></div>`);
  const inp=$('#sq',el),res=$('#sres',el);
  const go=()=>{const s=q.trim().toLowerCase(),r=l.filter(w=>!s||(w.w+w.r+w.zh+w.tag+slYear(w)+slAge(w)[0]).toLowerCase().includes(s)),u=encodeURIComponent(s);
    res.innerHTML=(NV||window.TUBAI_WEB?'':`<button class="row" id="snet" ${busy?'disabled':''}><span class="g tag">${busy?'……在网上找，大概要一分钟':s?`联网查「${E(s)}」`:'联网找最新的'}</span>${busy?'':ic('find')}</button>`)+(slangL(r)||'<p class="empty">这里没有收录</p>')+(s?`<div class="sec">自己去这些网站看</div>${[['ニコニコ大百科','https://dic.nicovideo.jp/s/al/t/'+u],['ピクシブ百科事典','https://dic.pixiv.net/search?query='+u],['Google','https://www.google.com/search?q='+u+encodeURIComponent(' 意味 若者言葉')],['X','https://x.com/search?q='+u]].map(([n,h])=>`<a class="row" href="${h}" target="_blank" rel="noopener"><span class="g">${n}</span>${ic('next')}</a>`).join('')}`:'')+`<p class="pad sm">自带的词是 ${SLD.replace(/^(\d+)-0?(\d+)-0?(\d+)$/,'$1 年 $2 月 $3 日')} 整理的，来源写在每个词里。${NV||window.TUBAI_WEB?'':'联网找到的会存下来，排在最前面。'}</p>`;
    if($('#snet',res))$('#snet',el).onclick=net};
  const net=async()=>{KB.flush();const s=inp.value.trim();busy=true;go();
    try{const r=await AI.findSlang(s);r.forEach(w=>Store.set('slg',w.w,w));l=await slang();toast(r.length?`找到 ${r.length} 个`:'没有查到可靠的来源')}
    catch(e){toast(e.code==='noweb'?'现在打开的方式不能联网查，下面有网站可以自己看':AI.errText(e),3200)}
    busy=false;if(el.isConnected)go()};
  inp.addEventListener('input',()=>{q=inp.value;go()});go();
}
ACT.slang=()=>openSlang();
/* 全屏的一张卡，后面是雾化的主界面。按钮固定在最下面，字多了自动收紧，不用滑 */
ACT.slangOne=async v=>{
  const l=await slang();let at=Math.max(0,l.findIndex(x=>x.w===v));if(!l.length)return;if($('.glass'))closeTop(true);
  const el=openOver(`<div class="bar"><button class="ic back" data-a="back" aria-label="关掉">${ic('x')}</button><h1></h1><button class="b" data-s="all">全部</button></div><div class="body gc"></div><div class="foot"><div class="ft"><button class="b" data-s="say">听发音</button><button class="b" data-s="fav"></button><a class="b" target="_blank" rel="noopener">来源</a></div><button class="go" data-s="next">下一个</button></div>`);
  el.classList.add('glass');el.setAttribute('role','dialog');el.setAttribute('aria-label','流行语');const B=$('.gc',el);
  const draw=()=>{const w=l[at];slSeen(w);
    B.innerHTML=`<div class="card"><p class="yr"><b>${E(slYear(w))}</b>${slTag(w)}<br><small>${slAge(w)[1]}</small></p><div class="cc">${w.r===w.w?'':`<p lang="ja" class="cr">${E(w.r)}</p>`}<p class="cw" lang="ja">${E(w.w)}</p></div><p class="cm">${E(w.zh)}</p>${w.n?`<p class="sm">${E(w.n)}</p>`:''}<button class="ce1" data-s="ex"><span lang="ja" class="exs">${E(w.ex)}</span><br><small>${E(w.exzh)}</small></button></div>`;
    $('[data-s=fav]',el).textContent=Fav.has('s:'+w.w+'|'+w.r)?'已收藏':'收藏';$('a',el).href=w.url;B.scrollTop=0;fitCard(B)};
  el.addEventListener('click',e=>{const s=e.target.closest('[data-s]')?.dataset.s,w=l[at];if(!s)return;
    if(s==='say')Voice.line(w.w,w.r);if(s==='ex')Voice.line(w.ex,w.ex);if(s==='next'){Voice.stop();at=(at+1)%l.length;draw()}
    if(s==='fav')e.target.textContent=Fav.toggle({key:'s:'+w.w+'|'+w.r,w:w.w,r:w.r,zh:w.zh})?'已收藏':'收藏';if(s==='all'){closeTop(true);if(!$('#sres'))openSlang()}});
  draw()};
ACT.slangQuiz=async()=>{const l=await slang(),cut=z=>{const s=z.replace(/^“[^”]*”。?/,'').split(/[。：]/)[0];return s.length>4?s:z.split('。').slice(0,2).join('，')};
  Lesson.run({title:'流行语小测',steps:shuffle(l).slice(0,8).map(w=>({t:'pick',q:'这句流行语是什么意思？',big:w.w,sub:w.ex,say:[w.w,w.r],opts:shuffle([{t:cut(w.zh),ok:1},...shuffle(l.filter(x=>x!==w)).slice(0,3).map(x=>({t:cut(x.zh)}))]),after:w.zh+'（'+slYear(w)+(slAge(w)[0]?'，'+slAge(w)[0]:'')+'）'})),kind:'k'})};

/* ---------- 常用语 ---------- */
const phrases=()=>Store.all('phr').sort((a,b)=>a[1].o-b[1].o);
function openPhrases(){
  const el=openOver(barH('常用语','<button class="b" data-a="phrEdit" data-v="">新建</button>')+'<div class="body"></div>',{});
  const draw=()=>{const l=phrases();$('.body',el).innerHTML=l.length?l.map(([id,p])=>`<button class="row" data-a="phrEdit" data-v="${id}"><span class="g">${E(p.l||p.x.slice(0,12))}<br><small>${E(p.x)}</small></span><span class="v">${E(p.k||'')}</span></button>`).join('')+'<p class="pad sm">右边是缩写。打缩写，候选里就会出现整句。</p>':'<p class="empty">还没有常用语。<br>地址、邮箱、常说的话，都可以存在这里。</p>'};draw();el._draw=draw;
}
ACT.phr=()=>openPhrases();
ACT.phrEdit=id=>{const p=id?Store.get('phr',id):{l:'',x:'',k:''};
  const el=openOver(barH(id?'编辑常用语':'新建常用语',id?'<button class="b" id="pd">删除</button>':'')+`<div class="body pad"><label class="sm" for="pl">名称</label><input class="t" id="pl" data-kb inputmode="none" autocomplete="off" value="${E(p.l)}" placeholder="比如：家里地址"><label class="sm" for="px" style="display:block;margin-top:18px">内容</label><textarea class="t" id="px" data-kb inputmode="none" rows="3" placeholder="点一下就会整段输入">${E(p.x)}</textarea><label class="sm" for="pk" style="display:block;margin-top:18px">缩写（可以不填）</label><input class="t" id="pk" data-kb inputmode="none" autocomplete="off" value="${E(p.k)}" placeholder="比如：dz"><button class="go" id="ps" style="margin-top:26px">保存</button></div>`);
  const redraw=()=>{closeTop(true);const t=stack[stack.length-1];if(t&&t.el._draw)t.el._draw();KB.refresh()};
  $('#ps',el).onclick=()=>{KB.flush();const x=$('#px',el).value.trim();if(!x)return toast('内容还是空的');Store.set('phr',id||'p'+Date.now(),{l:$('#pl',el).value.trim(),x,k:$('#pk',el).value.trim().toLowerCase(),o:p.o||Date.now()});toast('保存好了');redraw()};
  if(id)$('#pd',el).onclick=()=>{Store.del('phr',id);toast('删掉了');redraw()}};

/* ---------- 词书和语音包 ---------- */
async function openBooks(){
  const el=openOver(barH('词书')+'<div class="body"></div>');
  const draw=async()=>{
    const v=cfg('voice'),rows=[];
    rows.push('<div class="sec">日语</div>');
    for(const lv of [5,4,3,2,1]){const keys=await keysOf(lv),n=Math.ceil(keys.length/PER);let d=0;for(let i=0;i<n;i++)if(doneL(lv,i))d++;
      const ids=(await eng('infos',keys)).filter(Boolean).map(i=>i.id),pk=v==='sys'||ids.filter(i=>Voice.has(v,i)).length<ids.length/2?[]:await Voice.packs(v,ids),sv=pk.length?await Voice.saved(pk):0,mb=(Voice.size(pk)/1048576).toFixed(0);
      rows.push(`<button class="row" data-a="pickBook" data-v="${lv}"><span class="g">${BOOKS[lv]}<br><small>${keys.length} 词，学完 ${d} / ${n} 课</small></span>${cfg('book')===lv?ic('ok'):''}</button>${NV?'':pk.length>1?`<button class="row in2" data-a="dl" data-v="${lv}"><span class="g"><small>${VOICES.find(x=>x.id===v).n}的录音和例句，${mb} MB</small></span><span class="v">${sv>=pk.length?'已下载，点这里删除':'下载'}</span></button>`:`<p class="row in2 sm">${v==='sys'?'现在选的是系统语音，不用下载':'这个等级没有这位角色的录音，用系统语音念'}</p>`}`)}
    rows.push('<div class="sec">英语</div>');for(const lv in EBOOK){const keys=await keysOf(lv),n=Math.ceil(keys.length/PER);let k=0;for(let i=0;i<n;i++)if(doneL(lv,i))k++;rows.push(`<button class="row" data-a="pickBook" data-v="${lv}"><span class="g">${EBOOK[lv]}<br><small>${keys.length} 词，学完 ${k} / ${n} 课</small></span>${cfg('book')===lv?ic('ok'):''}</button>`)}
    rows.push('<p class="pad sm">英语词书按常用程度排，后面几本去掉了前面学过的简单词。拼写只能自己一个字母一个字母打，不能用中文。发音用手机自带的英语语音。</p>');
    const y=$('.body',el);y.innerHTML=`<button class="row" data-a="course"><span class="g tag">${lvName(cfg('book'))} 的课程目录</span>${ic('next')}</button>`+rows.join('')+`<p class="pad sm">${NV?Voice.lite()?'词库、释义、例句和俊达萌的单词录音都已经装在里面，不用联网。例句用手机自带的语音念。':'词库、释义、例句和录音都已经装在里面，不用联网。':'词库、释义、例句文字已经在里面，不用另外下载。录音下载后存在这台手机里，之后不再走流量。'}</p>`;
  };
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const lv=isEB(b.dataset.v)?b.dataset.v:+b.dataset.v;
    if(b.dataset.a==='pickBook'){if(!isEB(cfg('book')))setCfg('bookja',cfg('book'));setCfg('book',lv);if(!isEB(lv))setCfg('bookja',lv);toast('换成 '+BOOKS[lv]);e.stopPropagation();closeTop()}
    if(b.dataset.a==='dl'){e.stopPropagation();if(b._busy)return;b._busy=true;const ids=(await eng('infos',await keysOf(lv))).filter(Boolean).map(i=>i.id),pk=await Voice.packs(cfg('voice'),ids);
      if(await Voice.saved(pk)>=pk.length){await Voice.drop(pk);toast('删掉了')}else try{await Voice.download(pk,x=>$('.v',b).textContent=Math.round(x*100)+'%');toast('下载好了')}catch(x){toast('下载中断，再点一次会接着下')}
      draw()}});
  draw();
}

ACT.course=()=>{
  const lv=cfg('book'),el=openOver(barH(BOOKS[lv])+'<div class="body"></div>');let u=-1;
  const draw=async()=>{const keys=await keysOf(lv),n=Math.ceil(keys.length/PER),cur=nextLesson(lv,n);if(u<0)u=(cur<0?0:cur)/10|0;const from=u*10,inf=await eng('infos',keys.slice(from*PER,(from+10)*PER));
    $('.body',el).innerHTML=`<div class="units"><button data-u="-1" ${u?'':'disabled'} aria-label="前十课">${ic('left')}</button><span>第 ${from+1}–${Math.min(n,from+10)} 课，共 ${n} 课</span><button data-u="1" ${from+10<n?'':'disabled'} aria-label="后十课">${ic('right')}</button></div>`+Array.from({length:Math.min(10,n-from)},(_,x)=>{const i=from+x,ws=inf.slice(x*PER,x*PER+PER).filter(Boolean);return`<button class="row" data-l="${i}"><span class="g"><span${i===cur?' class="now"':''}>第 ${i+1} 课</span><br><small lang="ja">${E(ws.map(w=>w.w).join('　'))}</small></span>${doneL(lv,i)?ic('ok'):''}</button>`}).join('')};
  el.onclick=e=>{const b=e.target.closest('[data-u]'),l=e.target.closest('[data-l]');if(b){u+=+b.dataset.u;draw()}if(l){while(stack.length)closeTop(true);Lesson.lesson(+l.dataset.l)}};draw()};

/* ---------- 我的 ---------- */
const sw=(k,t,s='')=>`<button class="row" role="switch" aria-checked="${cfg(k)}" data-a="sw" data-v="${k}"><span class="g">${t}${s?`<br><small>${s}</small>`:''}</span><span class="sw" aria-checked="${cfg(k)}"></span></button>`;
const seg=(k,o)=>`<span class="seg">${o.map(([v,n])=>`<button data-a="seg" data-v="${k}:${v}" class="${String(cfg(k))===String(v)?'on':''}">${n}</button>`).join('')}</span>`;
ACT.sw=(k,b)=>{const v=!cfg(k);setCfg(k,v);b.setAttribute('aria-checked',v);$('.sw',b).setAttribute('aria-checked',v);if(k==='fuzzy')eng('fuzzy',{on:v});KB.refresh()};
ACT.seg=(v,b)=>{const [k,x]=v.split(':');setCfg(k,/^\d+$/.test(x)&&typeof DEF[k]==='number'?+x:x);$$('button',b.parentNode).forEach(z=>z.classList.toggle('on',z===b));if(k==='theme')theme();KB.refresh()};
function mePage(){
  const v=VOICES.find(x=>x.id===cfg('voice')&&(x.id==='sys'||!Voice.lite()||Voice.levels(x.id)))||VOICES[0],n=s=>Know.list(s).length;
  $('#p-me').innerHTML=`<div class="bar"><h1>我的</h1></div>
  <div class="stat"><button data-a="goW" data-v="ok"><b>${n('ok')}</b>会了</button><button data-a="goW" data-v="doubt"><b>${n('doubt')}</b>存疑</button><button data-a="goW" data-v="cn"><b>${n('cn')}</b>不会</button></div>
  ${NV&&NV.state?`<button class="row" data-a="setup"><span class="g${NV.state()===2?'':' now'}">${['打开键盘','换成这个键盘','键盘已经装好'][NV.state()]}</span>${NV.state()===2?ic('ok'):ic('next')}</button>`:''}
  ${window.TUBAI_WEB?`<a class="row" href="https://github.com/rokuo6/tubai-keyboard#下载" target="_blank" rel="noopener"><span class="g now">装到手机或者电脑上</span>${ic('next')}</a>`:''}
  <button class="row" data-a="tourMenu"><span class="g">兔白的键盘教程</span>${ic('next')}</button>
  <button class="row" data-a="book"><span class="g">${NV?'词书':'词书和录音下载'}</span><span class="v">${BOOKS[cfg('book')]}</span></button>
  <button class="row" data-a="voices"><span class="g">谁来念单词</span><span class="v">${v.n}</span></button>
  <div class="row"><span class="g">每天新词</span>${seg('goal',[[8,'8'],[16,'16'],[24,'24']])}</div>
  <div class="row"><span class="g">外观</span>${seg('theme',[['sys','跟随'],['light','白天'],['dark','夜间']])}</div>
  <button class="row" data-a="color"><span class="g">主题色</span><i class="sq"></i><span class="v">${(COLORS.find(x=>x[1]===cfg('color'))||['自选'])[0]}</span></button>
  <div class="sec">键盘</div>
  <button class="row" data-a="kbset"><span class="g">键盘编辑</span>${ic('next')}</button>
  ${NV?`<button class="row" data-a="stuck"><span class="g">键盘打不出字的时候</span>${ic('next')}</button>`:''}
  <button class="row" data-a="phr"><span class="g">常用语</span><span class="v">${phrases().length||''}</span></button>
  ${sw('track','记录不会的词','不会读的日语、拼错的英语')}
  <button class="row" data-a="ai"><span class="g">AI 助手</span>${ic('next')}</button>
  <button class="row" data-a="kana"><span class="g">五十音表</span>${ic('next')}</button>
  <div class="sec">其他</div>
  ${window.TubaiNative?sw('feed',TubaiNative.feed?'自动更新流行语和汇率':'自动更新汇率','联网时自己下载新的，不上传任何东西'):''}
  <button class="row" data-a="backup"><span class="g">备份和恢复<br><small>只存在这台手机里，不会上传</small></span>${ic('next')}</button>
  <button class="row" data-a="author"><span class="g">作者</span><span class="v">${AUTHOR.n}</span></button>
  <button class="row" data-a="about"><span class="g">关于和致谢</span>${ic('next')}</button>`;
}
ACT.ttsSet=()=>NV.host.ttsSet();
const AUTHOR={n:'萝卜泥',c:[['邮箱','mahiro9jo@gmail.com'],['QQ','2106181972'],['X','rocioliu050416','https://x.com/rocioliu050416'],['GitHub','rokuo6','https://github.com/rokuo6']]};
ACT.goW=v=>{wtab=v;showTab('words')};
ACT.voices=()=>{const el=openOver(barH('谁来念单词')+'<div class="body"></div>');
  const draw=()=>$('.body',el).innerHTML=VOICES.filter(v=>v.id==='sys'||Voice.levels(v.id)).map(v=>`<button class="row" data-a="setV" data-v="${v.id}"><span class="g">${v.n}　<small lang="ja">${v.j}</small><br><small>${v.d}${Voice.levels(v.id)?'。录了 '+Voice.levels(v.id):''}</small></span>${cfg('voice')===v.id?ic('ok'):ic('play')}</button>`).join('')+'<p class="pad sm">点一下就会念「可愛い」。没有录音的词会换成手机自带的日语语音，英语都用手机自带的英语语音'+(NV?'。</p><button class="row" data-a="ttsSet"><span class="g">手机自带的语音<br><small>念不出来的话，在这里下载日语和英语</small></span>'+ic('next')+'</button>'+(Voice.lite()?'<p class="pad sm">这是小安装包，只带了俊达萌的单词录音。另外三个声音和例句的录音，在完整的安装包里。</p>':''):window.TUBAI_WEB?'。</p>':'；手机没有的话，用 Claude 的语音。</p>');
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-a=setV]');if(!b)return;setCfg('voice',b.dataset.v);draw();const i=(await eng('infos',['可愛い|かわいい']))[0];if(i)say(i,b.dataset.v)});draw()};
/* 主题色：现成的点一下，或者在色盘里自己挑 */
ACT.color=()=>{
  const el=openOver(barH('主题色')+`<div class="body"><div class="cg">${COLORS.map(([n,c])=>`<button data-col="${c}"><i style="background:${c||RED}"></i>${n}</button>`).join('')}</div>
    <div class="sec">自己挑</div><div class="pad"><div class="sv" role="slider" aria-label="深浅" tabindex="0"><i></i></div><div class="hu" role="slider" aria-label="颜色" tabindex="0"><i></i></div></div>
    <div class="sec">看看效果</div><div class="pad"><div class="cs"><b>这样的字，看得清吗？</b></div><p style="margin:12px 0">浅的颜色自动配黑字，深的配白字。<span class="tag">横线和小字</span>也会跟着调。</p><button class="go" data-a="back">就用这个</button></div></div>`);
  const sv=$('.sv',el),hu=$('.hu',el);let[h,s,v]=Hue.hsv(cfg('color')||RED);
  const draw=()=>{const c=Hue.from(h,s,v);sv.style.background=`linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,${Hue.from(h,1,1)})`;const a=$('i',sv),b=$('i',hu);a.style.left=s*100+'%';a.style.top=(1-v)*100+'%';a.style.background=c;b.style.left=h/3.6+'%';b.style.background=Hue.from(h,1,1);
    const k=cfg('color');$$('[data-col]',el).forEach(x=>x.classList.toggle('on',x.dataset.col===k))};
  const pick=()=>{setCfg('color',Hue.from(h,s,v));theme();draw()};
  const drag=(e,f)=>{const g=x=>{const r=e.getBoundingClientRect();f(Math.max(0,Math.min(1,(x.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(x.clientY-r.top)/r.height)));pick()};
    e.addEventListener('pointerdown',x=>{x.preventDefault();e.setPointerCapture(x.pointerId);g(x)});e.addEventListener('pointermove',x=>{if(e.hasPointerCapture(x.pointerId))g(x)})};
  drag(sv,(x,y)=>{s=x;v=1-y});drag(hu,x=>{h=Math.min(359.9,x*360);if(s<.08)s=.7;if(v<.15)v=.8});
  sv.onkeydown=e=>{const d={ArrowLeft:[-.04,0],ArrowRight:[.04,0],ArrowUp:[0,.04],ArrowDown:[0,-.04]}[e.key];if(d){e.preventDefault();s=Math.max(0,Math.min(1,s+d[0]));v=Math.max(0,Math.min(1,v+d[1]));pick()}};
  hu.onkeydown=e=>{const d={ArrowLeft:-6,ArrowRight:6}[e.key];if(d){e.preventDefault();h=(h+d+360)%360;pick()}};
  $('.cg',el).onclick=e=>{const b=e.target.closest('[data-col]');if(!b)return;setCfg('color',b.dataset.col);[h,s,v]=Hue.hsv(b.dataset.col||RED);theme();draw()};draw();
  stack[stack.length-1].onClose=()=>{if(tab==='me')showTab('me',true)};
};
ACT.kbset=()=>{const el=openOver(barH('键盘编辑')+`<div class="body">${KB.layH()}<p class="pad sm">按住键盘右下角的「中日英」，滑一下，就能选中文、日语、英文、手写。手写不用分语言，三种都认。</p><p class="pad sm" style="padding-top:0">五笔不知道的码按 z，笔画不确定就按 ＊。</p><div class="row"><span class="g">按键高度</span><input type="range" id="khr" min="38" max="58" value="${cfg('kh')}" aria-label="按键高度"></div>${sw('small','小假名一行','日语 26 键上面多一行 っゃゅょん')}${sw('strip','释义条','候选词上面显示中文意思')}${sw('furi','候选词标读音')}${sw('emo','候选里带表情')}${sw('ennext','英文联想下一个词','打完一个词，候选栏里列出常接在后面的词')}${sw('fuzzy','模糊音','zh/z、sh/s、n/l、前后鼻音不分也能打')}${sw('slip','按偏了也认','手指按到旁边的键，也猜你想打的。候选上面那一排是读音，点一个就换')}${sw('vib','按键震动')}${sw('snd','按键声音')}<div class="sec">工具栏放哪些，点一下加上或拿掉</div><div class="tl">${Object.entries(KB.TOOLS).map(([k,n])=>`<button data-a="tl" data-v="${k}" class="${cfg('tools').includes(k)?'on':''}">${n}</button>`).join('')}</div><button class="row" data-a="uw"><span class="g">我自己的词</span>${ic('next')}</button><button class="row" data-a="wipe"><span class="g">清空输入记忆<br><small>候选词回到初始顺序，学习记录不受影响</small></span></button><div class="pad"><input class="t" data-kb inputmode="none" id="kbtry" autocomplete="off" aria-label="试打" placeholder="点这里试打"></div></div>`);
  $('#khr',el).oninput=e=>{setCfg('kh',+e.target.value);KB.refresh()};KB.show($('#kbtry',el))};
ACT.lay=(v,b)=>{const[l,x]=v.split(':');KB.setLay(x,l);$$('button',b.parentNode).forEach(z=>z.classList.toggle('on',z===b))};
ACT.tl=(v,b)=>{let t=[...cfg('tools')];if(t.includes(v)){if(v==='more')return toast('「更多」要留着，不然回不来');t=t.filter(x=>x!==v)}else{if(t.length>5)return toast('最多放 6 个');t.push(v)}setCfg('tools',t);b.classList.toggle('on',t.includes(v));KB.refresh()};
ACT.kana=()=>{const R=['あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの','はひふへほ','まみむめも','や　ゆ　よ','らりるれろ','わ　　　を','ん　　　　'],D2=['がぎぐげご','ざじずぜぞ','だぢづでど','ばびぶべぼ','ぱぴぷぺぽ'],Y=['きゃ きゅ きょ','しゃ しゅ しょ','ちゃ ちゅ ちょ','にゃ にゅ にょ','ひゃ ひゅ ひょ','みゃ みゅ みょ','りゃ りゅ りょ','ぎゃ ぎゅ ぎょ','じゃ じゅ じょ','びゃ びゅ びょ','ぴゃ ぴゅ ぴょ'];
  const kt=t=>t.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));let k=0;const el=openOver(barH('五十音表','<button class="b" id="kt">片假名</button>')+'<div class="body"></div>');
  const cell=async()=>{const all=[...R.join('').replace(/　/g,''),...D2.join(''),...Y.join(' ').split(' ')],ro={};for(const c of all)ro[c]=KB.roma(c);const f=c=>c==='　'?'<span></span>':`<button data-a="sayK" data-v="${c}" lang="ja">${k?kt(c):c}<small>${ro[c]}</small></button>`;
    $('.body',el).innerHTML=`<div class="kn">${R.map(r=>[...r].map(f).join('')).join('')}</div><div class="sec">浊音、半浊音</div><div class="kn">${D2.map(r=>[...r].map(f).join('')).join('')}</div><div class="sec">拗音</div><div class="kn k3">${Y.map(r=>r.split(' ').map(f).join('')).join('')}</div>`};
  $('#kt',el).onclick=e=>{k^=1;e.target.textContent=k?'平假名':'片假名';cell()};cell()};
ACT.sayK=v=>Voice.line(v,v);
ACT.backup=()=>{const el=openOver(barH('备份和恢复')+`<div class="body pad"><p>所有东西都只存在这台手机里，不会上传到任何地方。换手机、卸载、清掉数据以后就没了。</p><p style="margin-top:10px">${NV?'想留着，就存成文件，放到网盘或者别的手机里。':'想留着，就复制存档，粘到别的地方存好。'}收藏、学习记录、常用语、打字习惯和设置都在里面，API 密钥不在。${NV?'在网页试用版里复制的存档，粘在下面也能接着用。':'以后换成安装包，粘进去就能接着用。'}</p><p class="sm" style="margin-top:10px">例外：问 AI 时，那句话会发给 AI。${NV||window.TUBAI_WEB?'':'网页试用版里没有录音、手机又没有日语语音的词，会请 Claude 念。'}</p>${NV?'<button class="go" id="bf" style="margin:16px 0 0">把存档存成文件</button><button class="b" id="bo" style="margin:10px 24px 10px 0">从文件恢复</button><button class="b" id="bc">复制存档</button><br>':'<button class="go" id="bc" style="margin:16px 0">复制存档</button>'}<label class="sm" for="bt">把存档粘在这里</label><textarea class="t" id="bt" rows="5" autocomplete="off"></textarea><button class="b p" id="br" style="margin-top:12px">恢复</button></div>`);
  $('#bc',el).onclick=async()=>{const s=Store.dump();try{await navigator.clipboard.writeText(s);toast('复制好了')}catch(e){const t=$('#bt',el);t.value=s;t.select();toast('没有复制权限，已经放进下面的框里，自己复制一下')}};
  if(NV){$('#bf',el).onclick=()=>NV.saveFile('兔白存档-'+new Date().toLocaleDateString('sv')+'.json',Store.dump()).then(o=>o&&toast('存好了'),()=>toast('没有存成'));
    $('#bo',el).onclick=()=>NV.openFile().then(t=>{if(!t)return;Store.load(t);toast('恢复好了');closeTop()}).catch(()=>toast('这个文件不是存档'))}
  $('#br',el).onclick=()=>{try{Store.load($('#bt',el).value.trim());toast('恢复好了');closeTop()}catch(e){toast('这段文字不是存档')}}};
ACT.uw=()=>{const el=openOver(barH('我自己的词')+'<div class="body"></div>'),draw=()=>{const l=Store.all('uw').filter(x=>x[1].n>=1).sort((a,b)=>b[1].n-a[1].n);
  $('.body',el).innerHTML=l.length?l.map(([k,v])=>{const i=k.indexOf('|');return`<div class="row"><span class="g"><span class="wr">${E(k.slice(i+1))}</span><br><small>${E(k.startsWith('zh')?v.r.join(' '):v.o)}　用过 ${Math.floor(v.n)} 次</small></span><button class="ic" data-d="${E(k)}" aria-label="删掉">${ic('x')}</button></div>`}).join(''):'<p class="empty">还没有。词典里没有的词，挑字拼出来一次就会记在这里，之后打首字母也能出来。</p>'};
  el.onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;Store.del('uw',b.dataset.d);eng('uws',[[b.dataset.d,null]]);draw()};draw()};
ACT.wipe=async()=>{if(await sheet('',['清空','不了'],'清空输入记忆？')===0){Store.clear('hist');Store.clear('raw');Store.clear('uw');eng('clear');toast('清空了')}};
/* 作者和联系方式。点一下复制，X 和 GitHub 直接打开 */
ACT.author=()=>{
  const el=openOver(barH('作者')+`<div class="body"><div class="card"><p class="cw">${AUTHOR.n}</p><p class="sm">兔白日语键盘</p></div>${AUTHOR.c.map(([k,v,u])=>u?`<a class="row" href="${u}" target="_blank" rel="noopener"><span class="g">${k}</span><span class="v">@${v}</span></a>`:`<button class="row" data-c="${v}"><span class="g">${k}</span><span class="v">${v}</span></button>`).join('')}<p class="pad sm">邮箱和 QQ 点一下就复制。</p></div>`);
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-c]');if(!b)return;try{await navigator.clipboard.writeText(b.dataset.c);toast('复制好了')}catch(x){getSelection().selectAllChildren($('.v',b));toast('没有复制权限，已经选中，自己复制一下')}});
};
ACT.lic=async()=>{const el=openOver(barH('许可全文')+'<div class="body pad"><pre style="white-space:pre-wrap;font-size:12px;line-height:1.5"></pre></div>');$('pre',el).textContent=await fetch('data/licenses.txt').then(r=>r.text()).catch(()=>'没有载入成功')};
/* 只在安装包里：键盘为什么停过。只有时间和原因 */
ACT.stuck=()=>{let l=[];try{l=JSON.parse(NV.host.log())}catch(e){}
  const el=openOver(barH('键盘打不出字的时候')+`<div class="body pad ab"><p>键盘会自己检查。卡住了，几秒钟就会自己重开，不用管它。</p>
  <h2>总是停下来的话</h2><p>手机「清理后台」、省电的时候，会把键盘一起关掉。在手机的设置里，把兔白的「省电」或「电池」改成「不限制」，就不容易被关。</p><button class="b" data-l="set" style="margin-top:12px">打开兔白的系统设置</button>
  <h2>记录</h2><p>还是打不出字，就把这里截图，或者复制下来，发给作者。这里只有时间和原因，没有你打的字。</p>${l.length?`<div style="margin-top:10px;border-top:1px solid var(--line)">${l.map(x=>`<p class="sm" style="padding:9px 0;border-bottom:1px solid var(--line)">${E(x)}</p>`).join('')}</div><button class="b" data-l="copy" style="margin-top:14px">复制记录</button>`:'<p class="sm" style="margin-top:10px">还没有出过问题。</p>'}</div>`);
  el.addEventListener('click',e=>{const k=e.target.closest('[data-l]')?.dataset.l;if(k==='set')NV.host.appSettings();if(k==='copy'){NV.copy(l.join('\n'));toast('复制好了')}})};
ACT.about=()=>openOver(barH('关于和致谢')+`<div class="body pad ab"><p>作者：${AUTHOR.n}</p><p>看板娘：兔白</p><h2>语音</h2>${VOICES.filter(v=>v.c).map(v=>`<p lang="ja">${v.c}</p>`).join('')}<p>例句朗读来自 egg rolls 的 JLPT 牌组。</p><h2>词书、释义、例句</h2><p>egg rolls，<a href="https://github.com/5mdld/anki-jlpt-decks" target="_blank" rel="noopener">JLPT 十年真题词汇牌组</a>，CC BY-NC 4.0。只能自己学习用，不能拿去卖。这里改了排版，并接到了键盘上。</p><p>语法的说明、例句和题目是专门为这个 App 写的。</p><h2>输入法和词典</h2><p>Mozc（BSD-3-Clause），含 IPAdic / NAIST-jdic 数据</p><p>JMdict、KANJIDIC2，EDRDG，CC BY-SA 4.0</p><p>@langle 日中、日英词典，CC BY-SA 4.0，含 Wiktionary 和 Japanese WordNet</p><p>英语：ECDICT（MIT），ejdict-hand（公有领域），WordNet 3.0（普林斯顿大学），Google Books Ngram（orgtre 整理，CC BY 3.0）</p><p>日文释义：N3 以上来自日本語 WordNet（© 2009, 2010 NICT），N5、N4 是自己写的</p><p><button class="b" data-a="lic">WordNet、ECDICT 的许可全文</button></p><p>rime-pinyin-simp，Apache 2.0</p><p>中文的一部分成语和食物：THUOCL，清华大学（MIT）</p><p>中文前后词搭配：libime 的语言模型，LGPL-2.1，这里只取了常用的 20 万对</p><p>wordfreq、OpenCC（Apache 2.0），kanjium（CC BY-SA 4.0），emojibase（MIT）</p><h2>流行语</h2><p>2026 年 12 月 22 日整理，每个词都附了来源。</p><h2>手写、五笔、笔画</h2><p>手写的字形：KanjiVG（Ulrich Apel，CC BY-SA 3.0），Make Me a Hanzi（Arphic Public License），Tomoe / Tegaki 手写字典（LGPL），EMS 单线字体（SIL OFL 1.1），Hershey 字体</p><p>五笔 86 码表：rime-wubi。笔画码表：rime-stroke。都是 LGPL-3.0，这里只留了常用的字词</p><h2>汇率</h2><p>fawazahmed0/exchange-api（CC0）</p></div>`);
