'use strict';
/* 键盘里的计算器，带汇率。和键盘一样大，算出来的结果、过程、换算都能直接放进输入框 */
const Calc=(()=>{
  const CUR={JPY:'日元',CNY:'人民币',HKD:'港币',TWD:'新台币',USD:'美元',EUR:'欧元',KRW:'韩元',GBP:'英镑',SGD:'新加坡元',AUD:'澳元',CAD:'加元',THB:'泰铢',MYR:'马币'},LS='tubai.calc';
  let x='',proc='',fx=null,busy=false,P={a:'JPY',b:'CNY',o:{}};
  try{Object.assign(P,JSON.parse(localStorage.getItem(LS)||'{}'))}catch(e){}
  const save=()=>{try{localStorage.setItem(LS,JSON.stringify(P))}catch(e){}};

  /* ---------- 算 ---------- */
  function calc(s){
    const t=s.match(/\d+\.?\d*|\.\d+|[+−×÷%()]/g)||[];let i=0;
    const atom=()=>{let v;if(t[i]==='('){i++;v=add();if(t[i]===')')i++}else if(t[i]==='−'){i++;const z=atom();return{v:-z.v,p:z.p}}else{v=parseFloat(t[i++]);if(isNaN(v))throw 0}let p=false;while(t[i]==='%'){i++;v/=100;p=true}return{v,p}};
    const mul=()=>{let a=atom();while(t[i]==='×'||t[i]==='÷'||t[i]==='('){const o=t[i]==='('?'×':t[i++],b=atom();if(o==='÷'&&!b.v)throw 0;a={v:o==='×'?a.v*b.v:a.v/b.v,p:false}}return a};
    /* 1000+10% 是 1100，和手机自带的计算器一样 */
    const add=()=>{let a=mul();while(t[i]==='+'||t[i]==='−'){const o=t[i++],b=mul(),z=b.p?a.v*b.v:b.v;a={v:o==='+'?a.v+z:a.v-z,p:false}}return a.v};
    const v=add();if(i<t.length||!isFinite(v))throw 0;return+v.toPrecision(12);
  }
  /* 没打完的算式（12000÷）先按已经打出来的部分算 */
  const val=()=>{let s=x.replace(/[+−×÷(]+$/,'');if(!s)return null;try{return calc(s)}catch(e){return null}};
  const plain=n=>{const s=String(+n.toPrecision(12));return/e/.test(s)?n.toLocaleString('en',{useGrouping:false,maximumFractionDigits:8}):s};
  const comma=s=>s.replace(/\d+(\.\d+)?/g,m=>{const[a,b]=m.split('.');return a.replace(/\B(?=(\d{3})+$)/g,',')+(b!==undefined?'.'+b:'')});
  const money=(n,c)=>{const d=/JPY|KRW/.test(c)?0:2;if(n&&Math.abs(n)<(d?.01:1))return plain(+n.toPrecision(3));return n.toFixed(d).replace(/\.00$/,'')};

  /* ---------- 汇率 ----------
     自带的是做这一版那天的价。安装包里打开计算器时，一天去取一次新的；网页版连不到外面，点「更新」请 Claude 查 */
  const load=async()=>{if(fx)return fx;let own=null;try{own=JSON.parse(localStorage.getItem('tubai.fx')||'null')}catch(e){}const a=await fetch('data/rates.json').then(r=>r.json()).catch(()=>null);fx=own&&own.r&&(!a||own.d>=a.d)?own:a;return fx};
  const base=(a,b)=>fx&&fx.r[a]&&fx.r[b]?fx.r[b]/fx.r[a]:0;
  const own=(a,b)=>{const o=P.o[a+'|'+b],q=P.o[b+'|'+a],z=o||q&&[1/q[0],q[1],q[2]];return z&&(z[2]||!fx||z[1]>=fx.d)?z:null};
  const rate=()=>{const o=own(P.a,P.b);return o?{r:o[0],d:o[1],me:o[2]}:{r:base(P.a,P.b),d:fx&&fx.d}};
  const day=d=>d?d.slice(5).replace(/^0?(\d+)-0?(\d+)$/,'$1/$2'):'';
  const URLS=['https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/jpy.json','https://latest.currency-api.pages.dev/v1/currencies/jpy.json'];
  async function fetchFx(){
    for(const u of URLS)try{const j=await fetch(u,{cache:'no-store',signal:AbortSignal.timeout(8000)}).then(r=>r.json()),r={};for(const k in CUR){const v=+j.jpy[k.toLowerCase()];if(!(v>0))throw 0;r[k]=v}if(!/^\d{4}-\d\d-\d\d$/.test(j.date))throw 0;fx={d:j.date,r};try{localStorage.setItem('tubai.fx',JSON.stringify(fx))}catch(e){}return true}catch(e){}
    return false;
  }
  const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
  async function update(){
    if(busy)return;busy=true;draw();const{a,b}=P;let m='';
    try{
      if(window.TubaiNative||window.TUBAI_WEB){m=await fetchFx()?'更新好了':'没连上，先用原来的'}
      else{const o=await AI.rate(CUR[a]+' '+a,CUR[b]+' '+b),z=base(a,b);
        /* 查到的数和自带的差太多，多半是查错了 */
        if(!(o.rate>0)||z&&Math.abs(o.rate/z-1)>.15)m='查到的数不对劲，没有用';else{P.o[a+'|'+b]=[o.rate,today()];delete P.o[b+'|'+a];save();m='更新好了'}}
    }catch(e){m=e&&e.code==='none'?'现在问不了 AI，先用自带的汇率':'没查到，先用原来的'}
    busy=false;draw();toast(m);
  }

  /* ---------- 画 ---------- */
  const key=(v,t=v,c='')=>`<button class="k ${c}" data-k="q:${v}" aria-label="${{'÷':'除以','×':'乘以','−':'减','+':'加',C:'清空','=':'等于','()':'括号','%':'百分之'}[v]||v}">${t}</button>`;
  const ROWS=[['7','8','9','÷','del'],['4','5','6','×','C'],['1','2','3','−','()'],['0','.','%','+','=']];
  function html(){return`<div class="cq"><button class="a" data-p="bk" aria-label="返回键盘">${ic('back')}</button><div class="tx" id="cqv"></div><button class="a w" data-p="ci" data-v="p">输入<br>过程</button><button class="a w" data-p="ci" data-v="r">输入<br>结果</button></div><div class="cq fx"><button class="a w" data-p="cc" data-v="a" id="cqa"></button><button class="a" data-p="cs" aria-label="两种钱对调">${ic('swap')}</button><button class="a w" data-p="cc" data-v="b" id="cqb"></button><button class="tx" data-p="cr" id="cqx"></button><button class="a w" data-p="ci" data-v="f">输入<br>换算</button></div><div class="keys cqk">${ROWS.map(r=>`<div class="kr">${r.map(v=>v==='del'?`<button class="k f" data-k="del" aria-label="删除">${ic('del')}</button>`:key(v,v==='()'?'( )':v,/\d|\./.test(v)?'':v==='='?'en':'f')).join('')}</div>`).join('')}</div>`}
  function draw(){
    const v=$('#cqv');if(!v)return;const n=val(),R=rate(),f=n!==null&&R.r?n*R.r:null;
    const done=proc&&proc.endsWith('='+x);
    v.innerHTML=`<small>${E(comma(done?proc.split('=')[0]:x||'0'))}</small><b>${n===null?'':'= '+comma(plain(n))}</b>`;v.firstChild.scrollLeft=1e5;
    $('#cqa').textContent=CUR[P.a];$('#cqb').textContent=CUR[P.b];
    $('#cqx').innerHTML=`<b>${f===null?'—':comma(money(f,P.b))}</b><small>${busy?'……在查':R.r?`汇率 ${plain(+R.r.toPrecision(4))} <i>${R.me?'自填':day(R.d)}</i> <u>更新</u>`:'没有汇率，点这里'}</small>`;
  }
  function open(){load().then(()=>{draw();if((window.TubaiNative||window.TUBAI_WEB)&&cfg('feed')&&fx&&fx.d<today()&&!busy&&Date.now()-(P.at||0)>36e5){P.at=Date.now();save();fetchFx().then(o=>o&&draw())}});draw()}
  function press(v){
    const fresh=proc&&proc.endsWith('='+x);
    if(v==='C'){x='';proc=''}
    else if(v==='='){const n=val();if(n===null)return;const s=x.replace(/[+−×÷(]+$/,'');if(!/[+−×÷%(]/.test(s.slice(1)))return;proc=s+'='+plain(n).replace('-','−');x=plain(n).replace('-','−')}
    else if(v==='()'){const o=(x.match(/\(/g)||[]).length,c=(x.match(/\)/g)||[]).length;x+=o>c&&/[\d%)]$/.test(x)?')':/[\d)%]$/.test(x)?'×(':'('}
    else if(/[+×÷−]/.test(v)){if(!x){if(v!=='−')return;x='−'}else if(/[+−×÷]$/.test(x))x=x.replace(/[+−×÷]+$/,'')+v;else if(x.endsWith('('))x+=v==='−'?v:'';else x+=v}
    else if(v==='%'){if(/[\d)]$/.test(x))x+=v}
    else{if(fresh&&/\d|\./.test(v)){x='';proc=''}const m=/(\d*\.?\d*)$/.exec(x)[1];if(v==='.'){if(m.includes('.'))return;x+=m?'.':'0.'}else if(m==='0')x=x.slice(0,-1)+v;else if(x.length<60)x+=(/[%)]$/.test(x)?'×':'')+v}
    draw();
  }
  const del=()=>{x=x.slice(0,-1);draw()};
  /* 要放进输入框的三种：结果、过程、换算 */
  function text(k){
    const n=val();if(n===null)return'';const r=plain(n).replace('-','−');
    if(k==='r')return r;if(k==='p'){if(proc&&proc.endsWith('='+x))return proc;const s=x.replace(/[+−×÷(]+$/,'');return/[+−×÷%(]/.test(s.slice(1))?s+'='+r:r}
    const R=rate();return R.r?`${r}${CUR[P.a]}≈${money(n*R.r,P.b)}${CUR[P.b]}`:'';
  }
  /* 点汇率：更新，或者把刚才算出来的数当汇率 */
  function rateMenu(m){const n=val(),t=n!==null&&n>0?plain(n):'';m.innerHTML=`<div class="h">这是市场的中间价，一天一个。微信、支付宝付款时用它们自己的价，会差一点。</div><button data-m="up">更新汇率</button>${t?`<button data-m="me">把 ${E(t)} 当成汇率用</button>`:'<div class="h">想用别的汇率，先把那个数打出来，再点这里。</div>'}${own(P.a,P.b)?'<button data-m="no">用回自带的</button>':''}`;
    return v=>{if(v==='up')update();if(v==='me'){P.o[P.a+'|'+P.b]=[n,today(),1];delete P.o[P.b+'|'+P.a];x='';proc='';save()}if(v==='no'){delete P.o[P.a+'|'+P.b];delete P.o[P.b+'|'+P.a];save()}draw()}}
  function curMenu(m,k){m.innerHTML=Object.entries(CUR).map(([c,n])=>`<button data-m="${c}"${c===P[k]?' class="tag"':''}>${n}</button>`).join('');return v=>{const o=k==='a'?'b':'a';if(P[o]===v)P[o]=P[k];P[k]=v;save();draw()}}
  return{html,open,press,del,text,swap:()=>{[P.a,P.b]=[P.b,P.a];save();draw()},rateMenu,curMenu,calc,CUR};
})();
