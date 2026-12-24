'use strict';
/* 安装包里的键盘：在别的 App 里弹出来的时候，把那边的输入框当成页面里的一个文本框来用。
   这里留一份光标前后的文字；改动先改自己这份，再按顺序发给安卓，安卓改完把实际的样子发回来核对 */
const IME=(()=>{
  const N=window.TubaiNative;if(!N||!N.ime)return null;
  const H=N.host,kb=$('#kb');let seq=0;
  const R={
    id:'ime',isConnected:true,tagName:'INPUT',dataset:{},scrollTop:0,scrollHeight:0,value:'',selectionStart:0,selectionEnd:0,
    kbLang:'',secure:false,priv:false,nosp:false,go:'',
    hasAttribute:()=>false,matches:()=>false,focus(){},blur(){},scrollIntoView(){},dispatchEvent(){return true},
    setRangeText(t,a,b){
      const v=this.value,s=this.selectionStart,e=this.selectionEnd;let del=0,aft=0,tx=t;
      if(a===s&&b===e);                              /* 选中的部分换掉，或者在光标处加字 */
      else if(b<=s){del=s-a;tx=t+v.slice(b,s)}       /* 改光标前面的 */
      else{del=Math.max(0,s-a);aft=Math.max(0,b-e)}  /* 光标前后一起改 */
      if(del||aft||tx||s!==e)H.edit(++seq,del,aft,tx);
      this.value=v.slice(0,s-del)+tx+v.slice(e+aft);this.selectionStart=this.selectionEnd=s-del+tx.length;
    },
    setSelectionRange(p){const d=p-this.selectionEnd;if(!d&&this.selectionStart===this.selectionEnd)return;H.move(++seq,d);this.selectionStart=this.selectionEnd=p},
    /* 前面看不到字的时候（有的 App 不让看），按一下系统的删除键 */
    back(){H.key(++seq,67)},
  };
  const fill=(b,s,a)=>{R.value=b+s+a;R.selectionStart=b.length;R.selectionEnd=b.length+s.length};
  const KIND={
    text:{},url:{kbLang:'en',nosp:true},pass:{kbLang:'en',nosp:true,secure:true,priv:true},num:{kbLang:'en',nosp:true},
    /* 有的 App 把普通的框标成「看得见的密码」，只是不想让输入法记住。照样能打中文日语，就是不记 */vis:{kbLang:'en',nosp:true,priv:true},mail:{kbLang:'en',nosp:true},pin:{kbLang:'en',nosp:true,secure:true,priv:true},
  };
  let kind='';
  /* 网址栏多半是拿来搜索的：记住上次在那里用的是哪种键盘 */
  const UL='tubai.at.',urlL=()=>{try{return localStorage.getItem(UL+kind)||'en'}catch(e){return'en'}};
  function start(o){
    seq=Math.max(seq,o.seq||0);
    /* 有的 App 每打一个字就重新连一次：正在拼的字母、打开的面板都不动 */
    if(o.again&&o.kind===kind&&KB.visible()&&KB.target()===R){const g=R.go;R.priv=!!o.priv||R.secure;R.go=o.go||'';fill(o.b||'',o.s||'',o.a||'');if(R.go!==g&&!KB.raw())KB.refresh();return}
    kind=o.kind;
    if(!o.again&&!$('#aibox').hidden)AI.close();
    KB.clearRaw();Object.assign(R,{kbLang:'',kbHw:false,secure:false,priv:!!o.priv,nosp:false,go:o.go||''},KIND[o.kind]||{});if(o.priv)R.priv=true;if(kind==='url'||kind==='vis'){const l=urlL();if(l==='hw'){R.kbHw=true}else R.kbLang=l}fill(o.b||'',o.s||'',o.a||'');
    if(o.again&&!$('#aibox').hidden)return;
    KB.show(R,1);if(o.kind==='num'||o.kind==='pin')KB.openPanel('num');
  }
  function sync(n,b,s,a){
    if(n<seq)return;const was=R.value.slice(R.selectionStart,R.selectionEnd);fill(b,s,a);
    if(s&&s!==was&&!KB.raw()&&!R.secure)KB.peek(s);
  }
  function stop(){KB.release();Voice.stop();if(!$('#aibox').hidden&&!AI.busy())AI.close();KB.clearRaw();if(KB.panel())KB.openPanel('')}
  /* 横过来的时候地方小：键矮一点，不显示释义条 */
  function fit(){const low=innerHeight<440,on=CFGX.kh!==undefined;if(low===on)return;if(low)Object.assign(CFGX,{kh:30,strip:false,small:false});else for(const k of['kh','strip','small'])delete CFGX[k];KB.refresh()}
  addEventListener('resize',fit);
  /* 安卓那边隔一会儿来问：1 以为自己藏着，2 收到了手指但没有画，3 手指按了 n 下、这里没收到那么多，0 都好 */
  let dn=0,fr=0,dAt=0,lost=0;
  addEventListener('pointerdown',e=>{if(!e.isPrimary)return;if(fr===dn)dAt=performance.now();const n=++dn;requestAnimationFrame(()=>{fr=Math.max(fr,n)})},true);
  const look=n=>{if(document.hidden)return 1;if(fr<dn&&performance.now()-dAt>350)return 2;if(n-lost>dn){lost=n-dn;return 3}return 0};
  /* 告诉安卓键盘现在多高：上面透明的地方点得到后面的 App */
  /* 问 AI 的框很高，盖在后面的 App 上面就行，不去挤它；所以另外报一个平时的高度 */
  let hh=-1,base=0;const tell=()=>{const h=kb.hidden?0:Math.round(kb.getBoundingClientRect().height),b=$('#aibox').hidden?h:Math.min(h,base||h);if(h!==hh||b!==base){hh=h;base=b;document.documentElement.style.setProperty('--kbh',h+'px');H.height(h,b)}};
  new ResizeObserver(tell).observe(kb);
  KB.on((t,v)=>{if(t==='enter'&&v===R)H.enter(++seq);if(t==='lang'&&KB.target()===R&&(kind==='url'||kind==='vis'))try{localStorage.setItem(UL+kind,v)}catch(e){}});
  function boot(){
    const b=$('#boot');if(b)b.remove();fit();KB.show(R,1);
    Eng.stage('mix').then(()=>{Tour.feedEngine();if(cfg('emo'))setTimeout(()=>KB.loadEmo(),1500);KB.refresh();/* 前面打的先用小词典转的，现在重新转一遍 */KB.again()});
    H.ready();
  }
  return{start,sync,stop,boot,look,clip:t=>KB.addClip(t),box:R};
})();
