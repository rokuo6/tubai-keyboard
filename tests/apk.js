/* 用假的安卓端测安装包里的页面。exports.open({ime,state,theme,w,h}) */
const {chromium}=require('playwright');
const S='/tmp/claude-0/s/244031554510/scratchpad/shots/';
const fs=require('fs');
const BASE='http://127.0.0.1:8123/';
const html=()=>fs.readFileSync('/home/user/kana-ime/web/index.html','utf8')
  .replace('<script src="store.js"></script>','<script src="native.js"></script>\n$&')
  .replace('<script src="tour.js"></script>','<script src="ime.js"></script>\n$&');
/* 假的安卓端：里面有一个「别的 App 的输入框」，改字是稍后才生效的，和真的一样 */
const mock=o=>{
  const log=window.__log=[];const F=window.__f={t:'',s:0,e:0,seq:0,kind:'text',go:'',priv:false,sel:[]};
  window.__open=[];window.__h=0;window.__tap=0;window.__state=o.state??2;window.__clip='剪贴板里的话';window.__enter=0;window.__files={};
  const later=(f,ms=8)=>setTimeout(f,ms);
  let st=0;
  const upd=()=>{clearTimeout(st);st=setTimeout(()=>{if(F.kind==='pass')return;IME.sync(F.seq,F.t.slice(0,F.s),F.t.slice(F.s,F.e),F.t.slice(F.e))},45)};
  window.__caret=(s,e=s)=>{F.s=s;F.e=e;upd()};
  window.__start=(k={},again=false)=>{Object.assign(F,{kind:'text',go:'',priv:false},k);const b=F.kind==='pass'?['','','']:[F.t.slice(0,F.s),F.t.slice(F.s,F.e),F.t.slice(F.e)];IME.start({kind:F.kind,again,priv:F.priv,seq:F.seq,go:F.go,b:b[0],s:b[1],a:b[2]})};
  window.TubaiHost={
    note:s=>log.push(['note',s]),log:()=>JSON.stringify(['12-23 14:02:11　键盘页面没有反应，重开了','12-23 13:58:40　系统记录：页面因为手机内存不够被关了，占内存 412 MB']),low:()=>!!window.__low,appSettings:()=>log.push(['appSettings']),
    dark:()=>!!o.dark,bar:(c,d)=>{window.__bar=[c,d]},tap:()=>{window.__tap++},
    getApi:()=>localStorage.getItem('__api')||'',setApi:s=>{localStorage.setItem('__api',s);return true},
    copy:t=>{window.__clip=t},paste:()=>window.__clip,
    speak:(id,t,l)=>{log.push(['speak',t,l]);later(()=>TubaiNative.done(id,true,''))},hasVoice:(id,l)=>later(()=>TubaiNative.done(id,true,true)),hush:()=>{},ttsSet:()=>log.push(['tts']),
    http:(id,m,u,h,b)=>{log.push(['http',m,u,JSON.parse(h),b&&JSON.parse(b)]);const bad=/bad/.test(u);
      later(()=>TubaiNative.net(id,'head',bad?401:200));
      if(!bad)['▶は','い。\n是的。'].forEach((x,i)=>later(()=>TubaiNative.net(id,'data','data: '+JSON.stringify({choices:[{delta:{content:x}}]})+'\n\n'),20+i*20));
      later(()=>TubaiNative.net(id,'end',0),90)},
    abort:id=>log.push(['abort',id]),
    imeState:()=>window.__state,imeSettings:()=>{log.push(['imeSettings']);later(()=>{window.__state=1},50)},picker:()=>{log.push(['picker']);if(window.__state===1)later(()=>{window.__state=2},50)},
    open:r=>window.__open.push(r),
    saveFile:(id,n,t)=>{window.__files[n]=t;later(()=>TubaiNative.done(id,true,1))},openFile:id=>later(()=>TubaiNative.done(id,true,window.__load||'')),
    edit:(q,b,a,t)=>later(()=>{F.seq=q;F.t=F.t.slice(0,Math.max(0,F.s-b))+F.t.slice(F.s,F.e)+F.t.slice(F.e+a);F.s=Math.max(0,F.s-b);F.e=F.s+(F.e-F.s>0?F.e-F.s:0);const n=F.e-(F.s);F.t=F.t.slice(0,F.s)+t+F.t.slice(F.s+(F.sel0||0));F.s=F.e=F.s+t.length;upd()}),
    move:(q,d)=>later(()=>{F.seq=q;F.s=F.e=Math.max(0,Math.min(F.t.length,F.e+d));upd()}),
    key:(q,c)=>later(()=>{F.seq=q;log.push(['key',c]);if(c===67&&F.s>0){F.t=F.t.slice(0,F.s-1)+F.t.slice(F.s);F.s=F.e=F.s-1}upd()}),
    enter:q=>{F.seq=q;window.__enter++},height:(h,b)=>{window.__h=h;window.__base=b},hide:()=>log.push(['hide']),
    ready:()=>later(()=>{log.push(['ready']);window.__start()}),
  };
};
let B=null;
exports.browser=async()=>B||(B=await chromium.launch());
exports.open=async(o={},ctx)=>{
  const b=await exports.browser();
  const c=ctx||await b.newContext({viewport:{width:o.w||375,height:o.h||740},hasTouch:true,isMobile:true,deviceScaleFactor:1,locale:'zh-CN'});
  const p=await c.newPage();p.setDefaultTimeout(8000);const errs=[];
  if(o.w)await p.setViewportSize({width:o.w,height:o.h});
  p.on('pageerror',e=>errs.push('PE '+e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text())});
  await p.route(u=>u.pathname==='/',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html()}));
  await p.addInitScript(mock,{state:o.state,dark:o.dark});
  if(!o.fresh)await p.addInitScript(()=>{if(!localStorage.getItem('tubai.prog'))localStorage.setItem('tubai.prog',JSON.stringify({hello:{v:1,t:1}}))});
  await p.goto(BASE+(o.ime?'?ime':''));
  const shot=n=>p.screenshot({path:S+n+'.png',omitBackground:true});
  const typ=async s=>{for(const ch of s)await p.locator(`#kb [data-k="c:${ch}"]`).first().tap();await p.waitForTimeout(110)};
  const cands=()=>p.$$eval('.cand [data-c]',l=>l.slice(0,8).map(b=>{const c=b.cloneNode(true);c.querySelectorAll('rt').forEach(x=>x.remove());return c.textContent}));
  const pick=async t=>{const l=await cands();const i=l.indexOf(t);if(i<0)throw new Error('没有候选 '+t+'：'+l);await p.locator(`.cand [data-c="${i}"]`).tap();await p.waitForTimeout(130)};
  const text=()=>p.evaluate(()=>__f.t);
  return{b,c,p,errs,shot,typ,cands,pick,text};
};
exports.done=async()=>{if(B)await B.close()};
