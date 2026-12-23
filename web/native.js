'use strict';
/* 只在安装包里起作用：把安卓那边的 TubaiHost 包成页面认识的 TubaiNative。网页版没有 TubaiHost，这个文件什么都不做。
   地址带 ?ime 的是键盘（别的 App 里弹出来的那个），不带的是背词软件 */
(()=>{
  const H=window.TubaiHost;if(!H)return;
  const N=window.TubaiNative={ime:/[?&]ime\b/.test(location.search),host:H};
  const root=document.documentElement;
  if(N.ime)root.classList.add('ime');
  /* 手机系统的浏览器内核太旧的话，直接说清楚 */
  if(!window.Intl||!Intl.Segmenter||!CSS.supports('selector(:has(a))'))document.addEventListener('DOMContentLoaded',()=>{document.body.innerHTML='<p style="padding:24px;background:#fff;color:#000;font-size:17px">这台手机的「Android System WebView」太旧了，键盘打不开。去应用商店搜它，更新以后再打开。</p>'});

  N.setDark=d=>{root.dataset.theme=d?'dark':'light'};N.setDark(H.dark());
  const hex=c=>{const m=/^#([0-9a-f]{3})$/i.exec(c=c.trim());return m?'#'+[...m[1]].map(x=>x+x).join(''):c};
  N.bar=d=>{const c=getComputedStyle(root);H.bar(hex(c.getPropertyValue(N.ime?'--kbg':'--bg')),!!d)};

  /* ---------- 接口密钥：安卓那边加密存着，不进备份 ---------- */
  try{N.api=JSON.parse(H.getApi()||'null')}catch(e){N.api=null}
  N.saveApi=s=>H.setApi(s);
  N.reloadApi=()=>{try{N.api=JSON.parse(H.getApi()||'null')}catch(e){}};

  /* ---------- 剪贴板 ---------- */
  N.copy=t=>H.copy(t);N.paste=()=>H.paste();
  try{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{H.copy(String(t))},readText:async()=>H.paste()}})}catch(e){}

  /* ---------- 震动、朗读 ---------- */
  N.tap=()=>H.tap();
  let no=0;const wait=new Map();
  const call=f=>new Promise((ok,bad)=>{const id=++no;wait.set(id,[ok,bad]);f(id)});
  N.done=(id,ok,v)=>{const w=wait.get(id);wait.delete(id);if(w)ok?w[0](v):w[1](new Error(v||''))};
  N.speak=(t,L)=>call(id=>H.speak(id,t,L));
  N.hush=()=>H.hush();N.hasVoice=L=>call(id=>H.hasVoice(id,L));

  /* ---------- 联网：经过安卓发出去，不受网页跨站限制。只用来连使用者自己填的 AI 接口 ---------- */
  const net=new Map();
  N.net=(id,k,v)=>{const x=net.get(id);if(x)x[k](v)};
  N.fetch=(url,o={})=>new Promise((ok,bad)=>{
    const id=++no,q=[];let w=null,end=false,err=null;const enc=new TextEncoder();
    const kick=()=>{if(!w)return;if(q.length){const r=w;w=null;r[0]({done:false,value:enc.encode(q.shift())})}else if(err){const r=w;w=null;r[1](err)}else if(end){const r=w;w=null;r[0]({done:true})}};
    const read=()=>new Promise((a,b)=>{w=[a,b];kick()});
    const text=async()=>{const d=new TextDecoder();let s='';for(;;){const x=await read();if(x.done)return s;s+=d.decode(x.value,{stream:true})}};
    const fin=e=>{if(end||err)return;if(e){err=e;bad(e)}else end=true;net.delete(id);kick()};
    net.set(id,{head:s=>ok({ok:s>=200&&s<300,status:s,body:{getReader:()=>({read})},text,json:async()=>JSON.parse(await text())}),data:t=>{q.push(t);kick()},end:()=>fin(),fail:m=>fin(new Error(m||'net'))});
    if(o.signal){const ab=()=>{H.abort(id);fin(new DOMException('aborted','AbortError'))};if(o.signal.aborted)return ab();o.signal.addEventListener('abort',ab)}
    H.http(id,o.method||'GET',url,JSON.stringify(o.headers||{}),o.body||'');
  });

  /* ---------- 存档写成文件 ---------- */
  N.saveFile=(n,t)=>call(id=>H.saveFile(id,n,t));N.openFile=()=>call(id=>H.openFile(id));

  /* ---------- 装键盘 ---------- 0 没打开，1 打开了但没在用，2 正在用 */
  N.state=()=>H.imeState();
  N.open=r=>H.open(r);
  /* 从键盘那边点过来的：打开对应的页面。还没载入完就先记着 */
  let ready=false,todo=null;
  N.go=r=>{if(!r)return;if(!ready){todo=r;return}
    const i=r.indexOf(':'),k=i<0?r:r.slice(0,i),v=i<0?'':r.slice(i+1);
    if(Coach.on())Coach.stop();while(stack.length)closeTop(true);
    ({word:()=>openWord(v),slang1:()=>ACT.slangOne(v),newphr:()=>ACT.phrEdit(''),dic:()=>openDict(),rev:()=>Lesson.review(),fav:()=>Lesson.drill(Store.all('fav').map(x=>x[0]).filter(k=>!k.startsWith('s:')),'收藏'),edit:()=>ACT.kbset(),kana:()=>ACT.kana(),slang:()=>openSlang(),set:()=>showTab('me'),tour:()=>ACT.tourMenu(),cn:()=>ACT.cnlist(),ai:()=>ACT.ai(),setup:()=>ACT.setup()}[k]||(()=>{}))()};
  N.ready=()=>{ready=true;const r=todo;todo=null;if(r)N.go(r)};
  /* 返回键。处理了就返回 1，返回 0 就退到桌面 */
  N.back=()=>{
    const s=$('.sheet');if(s){s.click();return 1}
    if(Coach.on()){$('#coach [data-co=x]').click();return 1}
    if(!$('#aibox').hidden){$('#aibox [data-ai=close]').click();return 1}
    if(stack.length){closeTop();return 1}
    if(!$('#boot')&&tab!=='learn'){showTab('learn');return 1}
    return 0};
  N.resume=()=>{N.reloadApi();document.dispatchEvent(new Event('tubai:resume'))};
})();
