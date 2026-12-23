'use strict';
/* 背词、复习、语法 */
/* 兔白平时不出现，连对五个之类的时候才出来夸一句 */
const PRAISE={combo:n=>pick1([`连对 ${n} 个。……有点厉害。`,`${n} 连对。别得意。`,`连对 ${n} 个。我记下来了♪`,`${n} 个了。手感不错嘛。`]),all:()=>pick1(['全对。……挑不出毛病。','今天就夸你一次♪','一个都没错。很好。']),goal:()=>pick1(['今天的份做完了。……可以去玩了。','目标达成。明天也来。'])};
let praiseT=0;
function praise(t,low){const o=$('.praise');if(o)o.remove();const d=document.createElement('div');d.className='praise'+(low?' low':'');d.setAttribute('role','status');d.innerHTML=`<img src="tubai-face.webp" alt="兔白"><div><b>兔白</b><p>${E(t)}</p></div>`;d.onclick=()=>d.remove();const top=$$('.over').pop();if(!top)return;top.append(d);clearTimeout(praiseT);praiseT=setTimeout(()=>d.remove(),3200)}
const Lesson=(()=>{
  const TN={mean:'听读音，选意思',word:'选日语',listen:'听发音',read:'认读音',spell:'拼读',cloze:'填空',conj:'变形',pick:''};
  /* 平假名读音，汉字先藏起来，不然看字就猜到了 */
  const hasKanji=t=>[...t].some(c=>c>='\u4e00'&&c<='\u9fff'||c==='々');
  /* 只写假名的词，汉字写法多半很少见，不拿来考读音；用汉字打过的除外 */
  let hasEn;const quizOf=async k=>{const en=k.startsWith('e:');if(en&&hasEn===undefined)hasEn=await Voice.hasEn();return(await eng('quiz',k)).filter(q=>!(en&&q.t==='listen'&&!hasEn)).filter(q=>q.t!=='read'||hasKanji(q.w.w)||Know.state(k)==='cn')};
  const isE=w=>!!w&&w.L==='en';
  function run(o){
    let steps=o.steps.slice(),i=0,right=0,wrong=0,combo=0,done=false,answered=false;const first=new Map(),miss=new Map(),total=()=>steps.length;
    const el=openOver(`<div class="bar"><button class="ic back" data-a="back" aria-label="退出">${ic('x')}</button><div class="line" style="flex:1"><i style="width:0"></i></div><span class="sm" id="lc" style="min-width:44px;text-align:right"></span></div><div class="body ls" id="lb"></div><div class="foot" id="lf"></div>`,
      {guard:()=>{if(done||i===0&&!answered)return false;sheet('',['继续做','退出'],`还有 ${total()-i} 题`).then(r=>{if(r===1){done=true;finishMarks();closeTop(true)}});return true},onClose:()=>{if(o.onDone)o.onDone(done)}});
    const B=$('#lb',el),F=$('#lf',el);
    const marked=new Set();
    function finishMarks(){for(const [k,g] of first)if(!marked.has(k)&&o.srs!==false){marked.add(k);Know.quiz(k,g)}}
    const prog=()=>{$('.line i',el).style.width=i/total()*100+'%';$('#lc',el).textContent=Math.min(i+1,total())+' / '+total()};
    function next(){Voice.stop();const pr=$('.praise');if(pr)pr.remove();i++;if(i>=steps.length)return finish();show()}
    function judge(q,good,label){
      answered=true;const k=q.key;if(good){right++;combo++}else{wrong++;combo=0;miss.set(k||q.big,(miss.get(k||q.big)||0)+1);if((q._n||0)<2)steps.splice(Math.min(steps.length,i+4),0,{...q,_n:(q._n||0)+1,opts:q.opts&&shuffle(q.opts)})}
      if(k)first.set(k,(first.has(k)?first.get(k):true)&&good);
      const w=q.w,en=isE(w);if(good&&combo%5===0)praise(PRAISE.combo(combo));
      F.innerHTML=`<div class="fb"><div class="g"><b class="${good?'':'no'}">${good?'对了':'不对'}</b>${w?`<p><span lang="ja" class="wr">${rubyH(w.ruby)}</span>${w.zh===w.w?'':`　<small>${E(w.zh)}</small>`}</p>`:q.after?`<p><small>${E(q.after)}</small></p>`:''}</div>${w?`<button class="ic" id="fp" aria-label="听">${ic('play')}</button>`:''}</div><button class="go" id="fn">继续</button>`;
      $('#fn',F).onclick=next;if(w)$('#fp',F).onclick=()=>say(w);$('#fn',F).focus({preventScroll:true});prog();
      if(w&&cfg('auto')&&q.t!=='listen')en?Voice.en(w.w):Voice.word(w.id,w.r);
    }
    function show(){
      const q=steps[i];answered=false;KB.hide();prog();F.innerHTML='';F.classList.toggle('rs',q.t!=='intro'&&q.t!=='spell');B.scrollTop=0;
      if(q.t==='intro')return intro(q);if(q.t==='spell')return spell(q);
      const w=q.w,en=isE(w),hide=q.t==='mean'&&w&&hasKanji(w.w)&&w.false!=='diff';
      const big=q.t==='mean'?(hide?w.r:w.w):q.t==='read'?q.face:q.big;
      B.innerHTML=`<div class="q"><p class="sm">${E(q.q)}</p>${q.t==='listen'?`<button class="ic lis" id="ql" aria-label="再听一遍">${ic('play')}</button>`:big?`<p class="big" lang="ja">${E(big)}</p>`:''}${q.t==='mean'||q.t==='orth'||q.say&&!q.nosay?`<button class="b" id="ql">听一遍</button>`:''}${q.rb?`<p class="sent" lang="ja">${rubyS(q.rb)}</p><p class="sm">${E(q.zh||'')}</p>`:''}${q.sub?`<p class="sent" lang="ja" style="font-size:17px">${rubyS(q.sub)}</p>`:''}</div><div class="ans top">${q.opts.map((x,n)=>`<button data-n="${n}">${q.t==='word'?`<span lang="${en?'en':'ja'}">${E(x.r||x.t)}</span>`:q.t==='mean'||q.t==='pick'&&!q.jo?`<span>${E(x.t)}</span>`:`<span lang="ja"${x.h?' class="oh"':''}>${x.h?rubyS(x.h):E(x.t)}</span>`}</button>`).join('')}</div>`;
      B.classList.toggle('gz',!w);if(!w)fitNow(B);const pl=a=>w?say(w,undefined,a===1):Voice.line(q.say[0],q.say[1]);const l=$('#ql',B);if(l)l.onclick=pl;if(q.t==='listen'||(q.t==='mean'||q.t==='orth')&&cfg('auto'))pl(1);
      $('.ans',B).onclick=e=>{const b=e.target.closest('[data-n]');if(!b||answered)return;const x=q.opts[+b.dataset.n],ok=!!x.ok;
        $$('.ans button',B).forEach((z,n)=>{const y=q.opts[n];if(y.ok){z.classList.add('ok');z.insertAdjacentHTML('beforeend',ic('ok'))}else if(z===b)z.classList.add('no');if(q.t==='word'&&y.t!==y.r)z.firstChild.textContent=y.r+'　'+y.t});
        judge(q,ok)};
    }
    function intro(q){
      const w=q.w,st=Know.state(w.key);if(isE(w))return introE(q,st);
      const tip=w.d?tipOf(w.d):'';
      B.innerHTML=`<div class="card">${st==='ok'?'<p class="sm">这个你平时已经能直接打出来了</p>':''}<p class="cw" lang="ja">${rubyH(w.ruby)}</p><p>${pitch(w.r,w.ac)}</p><p class="cm">${E(w.zh)}</p><p class="sm">${E(w.pos)}</p><div class="ty">${w.type.map(x=>`<span class="${x.sp?'sp':''}"><small lang="ja">${E(x.k)}</small>${E(x.t)}</span>`).join('')}</div>${w.ex?`<button class="ce1" id="qx"><span lang="ja" class="exs">${rubyS(w.ex[0])}</span><br><small>${E(w.ex[1])}</small></button>`:''}${tip?`<p class="sm">${tip}</p>`:''}</div>`;
      F.innerHTML=`<div class="ft"><button class="b" id="qp">听发音</button><button class="b" id="qf">${Fav.has(w.key)?'已收藏':'收藏'}</button><button class="b" id="qm">详细</button></div><button class="go" id="fn">记住了</button>`;
      fitCard(B);$('#qp',F).onclick=()=>say(w);$('#qm',F).onclick=()=>openWord(w.key);$('#qf',F).onclick=e=>e.target.textContent=Fav.toggle(w)?'已收藏':'收藏';$('#fn',F).onclick=next;const x=$('#qx',B);if(x)x.onclick=()=>Voice.sent(w.id,0,yomi(w.ex[0]));
      if(cfg('auto'))say(w,undefined,1);
    }
    const wire=w=>{fitCard(B);$('#qp',F).onclick=()=>say(w);$('#qm',F).onclick=()=>openWord(w.key);$('#qf',F).onclick=e=>e.target.textContent=Fav.toggle(w)?'已收藏':'收藏';$('#fn',F).onclick=next;if(cfg('auto'))say(w,undefined,1)};
    function introE(q,st){
      const w=q.w;B.innerHTML=`<div class="card">${st==='ok'?'<p class="sm">这个你平时已经能直接打出来了</p>':''}<p class="cw" lang="en">${E(w.w)}</p>${w.ipa?`<p class="ipa">/${E(w.ipa)}/</p>`:''}<p class="cm">${E(w.zh)}</p>${w.jg?`<p class="sm cj" lang="ja">${E(w.jg)}</p>`:''}${w.ed?`<p class="sm cj" lang="en">${E(w.ed)}</p>`:''}${w.sx?`<div class="ce1"><span class="exe" lang="en">${markW(w.sx,w.w)}</span></div>`:''}</div>`;
      F.innerHTML=`<div class="ft"><button class="b" id="qp">听发音</button><button class="b" id="qf">${Fav.has(w.key)?'已收藏':'收藏'}</button><button class="b" id="qm">详细</button></div><button class="go" id="fn">记住了</button>`;wire(w);
    }
    /* 英语拼写：只能一个字母一个字母自己打，键盘不改错、不联想、不能换成中文 */
    function spellE(q){
      const w=q.w,n=[...w.w].length;
      B.innerHTML=`<div class="q"><p class="sm">${E(q.q)}</p><p class="big zhb">${E(w.zh.split('；').slice(0,2).map(x=>x.split('，').slice(0,3).join('，')).join('；'))}</p>${w.jg?`<p class="sm jl" lang="ja">${E(w.jg.split('；')[0])}</p>`:''}<div class="lr"><p class="ltr" lang="en" aria-label="${n} 个字母，第一个是 ${E(w.w[0])}">${E(w.w[0])}${[...w.w].slice(1).map(c=>/[a-z]/i.test(c)?' _':' '+c).join('')}　<small>${n} 个字母</small></p><button class="ic" id="ql" aria-label="听一遍">${ic('play')}</button></div><input class="t" id="qi" data-kb data-quiz="en" inputmode="none" autocomplete="off" autocapitalize="off" spellcheck="false" lang="en" aria-label="拼写" style="text-align:center;font-size:24px;margin-top:2px"></div>`;
      F.innerHTML=`<div class="two"><button class="b" id="qs">不会</button><button class="go" id="fn">检查</button></div>`;const inp=$('#qi',B);$('#ql',B).onclick=()=>say(w);KB.show(inp);
      const chk=give=>{if(answered)return;KB.flush();const v=inp.value.trim();if(!v&&!give)return toast('先打出来');const good=!give&&v.toLowerCase().replace(/\s+/g,'')===q.a[0];off();KB.hide();inp.disabled=true;if(give)inp.value=w.w;else inp.value=v;
        if(!good)B.insertAdjacentHTML('beforeend',`<div class="cmp top" lang="en">${give?'':`<p><small>你打的</small>${spellDiff(v,w.w)}</p>`}<p><small>正确的</small><b>${E(w.w)}</b></p></div>`);judge(q,good)};
      const off=KB.on(t=>{if(!inp.isConnected)return off();if(t==='enter')chk()});$('#fn',F).onclick=()=>chk();$('#qs',F).onclick=()=>chk(true);
    }
    function spell(q){
      if(isE(q.w))return spellE(q);
      const w=q.w,face=!hasKanji(w.w)&&Know.state(w.key)==='cn'?w.face||w.w:w.w,hasK=hasKanji(face);
      B.innerHTML=`<div class="q"><p class="sm">${hasK?'这个词怎么读？用键盘打出来':'用日语打出这个词'}</p><p class="big" lang="ja">${hasK?E(face):E(w.zh)}</p>${hasK&&w.zh!==face?`<p style="text-align:center">${E(w.zh)}</p>`:''}<input class="t" id="qi" data-kb data-quiz inputmode="none" autocomplete="off" lang="ja" aria-label="读音" style="text-align:center;font-size:24px;margin-top:10px"></div>`;
      F.innerHTML=`<div class="two"><button class="b" id="qs">不会</button><button class="go" id="fn">检查</button></div>`;const inp=$('#qi',B);KB.show(inp);
      const chk=async give=>{if(answered)return;KB.flush();const v=inp.value.trim();if(!v&&!give)return toast('先打出来');const k=give?'':await eng('kana',v);const good=!give&&(k===q.a[0]||v===w.r||q.a.slice(1).includes(v));off();KB.hide();inp.disabled=true;inp.value=give?w.r:v;if(!good)B.insertAdjacentHTML('beforeend',`<div class="ty top" style="justify-content:center">${w.type.map(x=>`<span class="${x.sp?'sp':''}"><small lang="ja">${E(x.k)}</small>${E(x.t)}</span>`).join('')}</div>`);judge(q,good)};
      const off=KB.on(t=>{if(!inp.isConnected)return off();if(t==='enter')chk()});$('#fn',F).onclick=()=>chk();$('#qs',F).onclick=()=>chk(true);
    }
    function finish(){
      done=true;finishMarks();KB.hide();B.classList.remove('ls');const was=dayStat().n;const ok=[...first.values()].filter(Boolean).length,n=first.size||right,rate=right+wrong?right/(right+wrong):1;
      if(o.onFinish)o.onFinish(rate);const kinds={n:'新词',r:'复习',g:'语法',k:'小测'};
      if(o.kind==='n')addDay('n',o.count);else if(o.kind)addDay(o.kind,o.kind==='g'?1:n);
      const st=streak(),now=dayStat().n;
      el.innerHTML=`<div class="body"><div class="wg"><div class="w42"><span class="t1">${E(o.title)}</span><span class="t2">${Math.round(rate*100)}%</span></div><div class="w22 wn"><span>连续天数</span><b>${st}</b></div><div class="w22 wn"><span>${first.size?'一次答对':'题目'}</span><b>${first.size?ok+'<small> / '+first.size+'</small>':right+wrong}</b></div></div>${[...first].some(x=>!x[1])?'<div class="sec">要再看看的词</div><div id="mw"></div>':''}</div><div class="foot"><button class="go" id="fe">${o.nextLabel||'完成'}</button>${o.nextLabel?'<button class="b" id="fq" style="width:100%;text-align:center;margin-top:6px">今天先到这里</button>':''}</div>`;
      if(rate>.99&&right>4)praise(PRAISE.all(),1);else if(was<cfg('goal')&&now>=cfg('goal'))praise(PRAISE.goal(),1);
      const bad=[...first].filter(x=>!x[1]).map(x=>x[0]);if(bad.length)eng('infos',bad).then(l=>{const m=$('#mw',el);if(m)m.innerHTML=l.filter(Boolean).map(x=>wordRow(x,{r:''})).join('')});
      $('#fe',el).onclick=()=>{closeTop(true);if(o.nextLabel&&o.onNext)o.onNext()};const fq=$('#fq',el);if(fq)fq.onclick=()=>closeTop(true);
    }
    show();
  }
  function tipOf(d){
    if(d.false==='diff')return'和中文写法一样，意思不一样。小心。';
    const r=d.kj.find(k=>k.rule);if(r)return`<span lang="ja">${E(r.c)}</span>（${E(r.tone)}）念「<span lang="ja">${E(r.y)}</span>」：${E(r.rule)}`;
    if(d.org)return'外来语，来自 '+E(d.org)+'。';
    const s=d.kj.find(k=>k.same.length);if(s)return`「<span lang="ja">${E(s.c)}</span>」在 <span lang="ja">${E(s.same[0][0])}</span>（${E(s.same[0][2].split(/[，；]/)[0])}）里也念「<span lang="ja">${E(s.y)}</span>」。`;
    return'';
  }
  const load=async()=>{if(!Eng.ready('all')){toast('词典还在载入，马上就好',4000);await Eng.stage('all')}};
  async function lesson(n){
    const lv=cfg('book');await load();const all=await keysOf(lv),tot=Math.ceil(all.length/PER);n=Math.min(n,tot-1);
    const keys=all.slice(n*PER,(n+1)*PER),W=(await Promise.all(keys.map(async k=>{const b=await eng('brief',k);if(b&&!isE(b))b.d=await eng('detail',k);return b}))).filter(Boolean),steps=[];
    const Q=new Map();for(const w of W){const m={};for(const q of await quizOf(w.key))m[q.t]={...q,w:{...q.w,...w,false:w.d&&w.d.false}};Q.set(w.key,m)}
    const has=(w,...t)=>{for(const x of t)if(Q.get(w.key)[x])return Q.get(w.key)[x]};
    for(let g=0;g<W.length;g+=4){const ws=W.slice(g,g+4);for(const w of ws)steps.push({t:'intro',w,key:null});for(const w of shuffle(ws))steps.push(has(w,'mean'));for(const [j,w] of shuffle(ws).entries())steps.push(isE(w)?j%2?has(w,'orth','word'):has(w,j?'listen':'word'):j%2?has(w,'read','word'):has(w,'listen','word'))}
    for(const [j,w] of shuffle(W).entries()){steps.push(has(w,'spell'));if(j%3===0){const x=has(w,'cloze','conj');if(x)steps.push(x)}}
    run({title:`${lvName(lv)} 第 ${n+1} 课`,steps:steps.filter(Boolean),kind:'n',count:W.length,onFinish:()=>Store.set('prog',lv+':'+n,1),nextLabel:n+1<tot?`下一课`:'',onNext:()=>lesson(n+1)});
  }
  /* 一组词的练习。拼读占大头 */
  async function drill(keys,title,kind='r'){
    await load();keys=keys.slice(0,15);if(!keys.length)return toast('没有要练的词');const steps=[];
    for(const k of keys){const l=await quizOf(k);if(!l.length)continue;const m={};for(const q of l)m[q.t]=q;const st=Know.state(k),sp=m.spell;
      if(st==='cn'){if(m.read||m.orth)steps.push([0,m.read||m.orth]);steps.push([1,sp])}
      else{const c=[m.read,m.listen,m.word,m.mean,m.cloze,m.conj,m.orth].filter(Boolean);steps.push([0,Math.random()<.5?sp:pick1(c)])}}
    const s=[...shuffle(steps.filter(x=>!x[0])),...shuffle(steps.filter(x=>x[0]))].map(x=>x[1]);if(!s.length)return toast('这些词在词典里没有资料');
    run({title,steps:s,kind});
  }
  const review=()=>{const d=Know.due();if(!d.length)return toast('今天没有要复习的词');drill(d,'复习')};
  async function one(k,cb){await load();const l=await quizOf(k);if(l.length)run({title:'单词练习',steps:l,kind:'r',onDone:cb})}
  ACT.lesson=v=>lesson(+v);ACT.review=review;
  return{run,lesson,drill,review,one};
})();

/* ---------- 语法 ---------- */
const Grammar=(()=>{
  let G=null,lv=0;const load=async()=>G||(G=await fetch('data/grammar.json').then(r=>r.json()));
  /* 条数多的几级按意思分组，一次只展开一组，默认是正学到的那组 */
  const got=x=>!!Store.get('prog','g:'+x.id),row=x=>`<button class="row" data-a="gram" data-v="${x.id}"><span class="g"><span lang="ja" style="font-size:18px">${E(x.p)}</span><br><small>${E(x.m)}</small></span>${got(x)?ic('ok'):''}</button>`;
  let open=null;
  async function page(){
    const g=await load(),p=$('#p-grammar');if(!lv)lv=+jaLv();const l=g.filter(x=>x.lv===lv),d=l.filter(got).length,ks=[...new Set(l.map(x=>x.k).filter(Boolean))];
    if(open===null)open=(l.find(x=>!got(x))||{}).k||'';
    p.innerHTML=`<div class="bar"><h1>语法</h1><span class="sm">${d} / ${l.length}</span></div><div class="tabs">${[5,4,3,2,1].map(x=>`<button data-a="glv" data-v="${x}" class="${x===lv?'on':''}">N${x}</button>`).join('')}</div>${d>2?`<button class="row" data-a="gmix"><span class="g">混合练习<br><small>从学过的语法里抽 10 题</small></span>${ic('next')}</button>`:''}${ks.length?ks.map(k=>{const m=l.filter(x=>x.k===k),on=k===open;return`<button class="row gk${on?' on':''}" data-a="gk" data-v="${E(k)}" aria-expanded="${on}"><span class="g">${E(k)}</span><span class="v">${m.filter(got).length} / ${m.length}</span>${ic('down')}</button>${on?m.map(row).join('')+`<button class="row" data-a="gset" data-v="${E(k)}"><span class="g tag">练这一组<br><small>意思相近的放在一起考，10 题</small></span>${ic('next')}</button>`:''}`}).join(''):l.map(row).join('')}`;
  }
  ACT.gk=async k=>{open=k===open?'':k;await page();const b=$('#p-grammar .gk.on');if(b)b.scrollIntoView({block:'nearest'})};
  /* 查词典时顺便找语法：日语看句型，中文看意思 */
  const bare=t=>t.replace(/[〜～\s＋（）()]/g,'');
  async function find(q){
    q=bare(q);if(!q)return[];const zh=/^[\u4e00-\u9fff]+$/.test(q),r=[];if(!zh&&(q.length<2||/^[a-z]+$/i.test(q)))return[];
    for(const x of await load()){const P=(x.p+'/'+yomi(x.pr||x.p)).split('/').map(bare),n=P.some(t=>t===q)?0:P.some(t=>t.startsWith(q))?1:q.length>2&&P.some(t=>t.includes(q)||t.length>2&&q.includes(t))?2:zh&&q.length>1&&x.m.replace(/[…，。、（）]/g,'|').split('|').includes(q)?3:9;if(n<9)r.push([n,x])}
    return r.sort((a,b)=>a[0]-b[0]).slice(0,5).map(x=>x[1]);
  }
  ACT.glv=v=>{lv=+v;open=null;page()};
  const clozeQ=x=>({t:'pick',jo:1,q:'选一个填进去',rb:x.q[0],zh:x.q[2],opts:shuffle(x.q[1].map((t,i)=>({t,ok:i?0:1}))),after:x.p+'　'+x.m,big:'',nosay:1,_g:x.id});
  const trQ=(x,n,all)=>{const e=x.e[n];return{t:'pick',q:'这句话是什么意思？',rb:e[0],opts:shuffle([{t:e[1],ok:1},...shuffle(all.filter(y=>y!==x)).slice(0,3).map(y=>({t:y.e[0][1]}))]),after:x.p+'　'+x.m,big:'',say:[plain(e[0]),yomi(e[0])]}};
  const jaQ=(x,n,all)=>{const e=x.e[n];return{t:'pick',jo:1,q:`“${e[1]}”是哪一句？`,opts:shuffle([{t:plain(e[0]),h:e[0],ok:1},...shuffle(all.filter(y=>y!==x)).slice(0,3).map(y=>({t:plain(y.e[0][0]),h:y.e[0][0]}))]),after:x.p+'　'+x.m,big:'',nosay:1}};
  const qs=(x,all)=>[trQ(x,0,all),clozeQ(x),jaQ(x,x.e.length-1,all)];
  ACT.gram=async id=>{const g=await load(),x=g.find(y=>y.id===id),same=g.filter(y=>y.lv===x.lv),nx=same[same.indexOf(x)+1];
    const el=openOver(barH(`N${x.lv} 语法`)+`<div class="body"><div class="q"><p class="w1${x.p.length>12?' w2':''}" lang="ja">${rubyS(x.pr||x.p)}</p><p style="font-size:18px">${E(x.m)}</p></div><div class="sec">怎么接</div><p class="pdx mt">${E(x.st)}</p><div class="sec">说明</div><p class="pdx mt">${E(x.ex)}</p><div class="sec">例句</div>${x.e.map((e,i)=>`<button class="row" data-i="${i}"><span class="g"><span lang="ja" class="exs">${rubyS(e[0])}</span><br><small>${E(e[1])}</small></span>${ic('play')}</button>`).join('')}</div><div class="foot"><button class="go">做三道题</button></div>`);
    el.onclick=e=>{const b=e.target.closest('[data-i]');if(b){const s=x.e[+b.dataset.i][0];Voice.line(plain(s),yomi(s))}};
    $('.go',el).onclick=()=>Lesson.run({title:x.p,steps:qs(x,same),kind:'g',srs:false,onFinish:()=>Store.set('prog','g:'+x.id,1),nextLabel:nx?'下一条语法':'',onNext:()=>{closeTop(true);ACT.gram(nx.id)}})};
  ACT.gmix=async()=>{const g=await load(),l=g.filter(x=>x.lv===lv&&Store.get('prog','g:'+x.id));Lesson.run({title:'语法混合练习',steps:shuffle(l.flatMap(x=>qs(x,g.filter(y=>y.lv===lv)))).slice(0,10),kind:'g',srs:false})};
  ACT.gset=async k=>{const g=await load(),l=g.filter(x=>x.lv===lv&&x.k===k);Lesson.run({title:`N${lv} ${k}`,steps:shuffle(shuffle(l).slice(0,10).map(x=>pick1([trQ(x,0,l),clozeQ(x),clozeQ(x),jaQ(x,x.e.length-1,l)]))),kind:'g',srs:false})};
  return{page,find,row};
})();
