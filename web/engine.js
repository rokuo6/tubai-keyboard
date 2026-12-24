/* 输入法引擎：在 Worker 里跑，也能在 node 里跑测试。
   日语：罗马字 / 假名 / 汉字的中文拼音 / 中文意思，四种读法放进同一张词格里算最短路径。 */
'use strict';
/* 汉字和中文说法不一样的：也可以按中文意思打（吃べる→食べる、喝む→飲む） */
const ALIAS={食:'chi',飲:'he',見:'kan',観:'kan',言:'shuo',話:'shuo jiang',行:'qu zou',走:'pao',歩:'zou',書:'xie',読:'nian kan',聞:'ting',聴:'ting',寝:'shui',起:'qi',立:'zhan',持:'na dai',乗:'zuo',歌:'chang',泣:'ku',思:'xiang',考:'xiang',習:'xue',覚:'ji',入:'jin',帰:'hui',待:'deng',会:'jian',遊:'wan',使:'yong',貸:'jie',返:'huan',閉:'guan',暑:'re',寒:'leng',冷:'liang',古:'jiu',速:'kuai',遅:'chi man wan',明:'liang',甘:'tian',辛:'la',私:'wo',彼:'ta',犬:'gou',顔:'lian',目:'yan',口:'zui',足:'jiao',着:'chuan dao',探:'zhao',捨:'diu reng',拾:'jian',投:'reng',打:'da',買:'mai',売:'mai',飼:'yang',怒:'qi',怖:'pa',疲:'lei',痛:'teng',早:'zao',悪:'huai',良:'hao',好:'xi',若:'nian',細:'xi',太:'pang cu',狭:'zhai',広:'kuan',酒:'jiu',靴:'xie',服:'yi',傘:'san',机:'zhuo',卵:'dan',飯:'fan',道:'lu',町:'jie',駅:'zhan',店:'dian',本:'shu',皿:'pan',箱:'xiang',鍵:'yao',窓:'chuang',汚:'zang',綺:'piao',麗:'liang',嬉:'gao',楽:'kai',悲:'shang',娘:'nv',息:'er',翼:'chi',雪:'xue',描:'hua',弾:'tan',吹:'chui',脱:'tuo',被:'dai',履:'chuan',届:'song',送:'song',取:'na',置:'fang',押:'an tui',引:'la',選:'xuan tiao',渡:'du gei',払:'fu',直:'xiu',壊:'huai',残:'sheng',続:'ji',始:'kai',終:'wan jie',伝:'chuan',教:'jiao gao',調:'cha',助:'bang jiu',手:'shou',頑:'jia',働:'gong zuo',込:'jin',咲:'kai',降:'xia',落:'diao',消:'xiao guan',切:'qie duan',焼:'kao shao',煮:'zhu',揚:'zha',混:'hun',渇:'ke',眠:'kun',忙:'mang',暇:'xian',狂:'feng',嘘:'huang',噂:'yao',匂:'wen',臭:'chou',触:'mo',撫:'mo',抱:'bao',叩:'qiao da',殴:'da zou',蹴:'ti',叫:'jiao han',呼:'jiao',謝:'xie dao',頼:'bai',願:'yuan qiu',祈:'qi',信:'xin',疑:'yi',迷:'mi',悩:'nao fan',困:'kun',慌:'huang',焦:'ji',驚:'jing xia',喜:'gao',照:'zhao',晴:'qing',曇:'yin',乾:'gan'};
/* 日常说法里词典释义对不上的，补一下 */
const MORE='lao-shi:先生 piao-liang:きれい shou-ji:携帯 chao-shi:スーパー xi-huan:好き ni-hao:こんにちは zao-shang-hao:おはよう wan-shang-hao:こんばんは wan-an:おやすみなさい mei-guan-xi:大丈夫 mei-shi:大丈夫 zen-me:どう wei-shen-me:どうして shen-me:何 na-li:どこ zhe-li:ここ duo-shao:いくら duo-shao-qian:いくら hao-chi:おいしい wo-men:私たち xian-zai:今 jia-you:頑張る bu-hao-yi-si:すみません bie-ke-qi:どういたしまして shui-jiao:寝る chi-fan:食事 hen:とても fei-chang:とても yi-qi:一緒 zui:一番 zhen-de:本当 ke-shi:でも dan-shi:でも suo-yi:だから ran-hou:それから gang-cai:さっき mai-dong-xi:買い物 da-gong:アルバイト ma-ma:お母さん ba-ba:お父さん ge-ge:お兄さん jie-jie:お姉さん di-di:弟 mei-mei:妹 nan:難しい rong-yi:易しい da:大きい xiao:小さい hao:いい shui:水 di-tie:地下鉄 xi-shou-jian:お手洗い ce-suo:トイレ'.trim();
const isKanji=c=>(c>='\u4e00'&&c<='\u9fff')||(c>='\u3400'&&c<='\u4dbf')||c==='々'||c==='〆';
const isKana=c=>c>='ぁ'&&c<='ヿ';
const hira=t=>t.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const kata=t=>t.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
const p36=s=>parseInt(s,36);

/* ---------- 罗马字表 ---------- */
const ROMA={};
{
  const v='aiueo';
  const rows={'':'あいうえお',k:'かきくけこ',s:'さしすせそ',t:'たちつてと',n:'なにぬねの',h:'はひふへほ',m:'まみむめも',r:'らりるれろ',g:'がぎぐげご',z:'ざじずぜぞ',d:'だぢづでど',b:'ばびぶべぼ',p:'ぱぴぷぺぽ',x:'ぁぃぅぇぉ',l:'ぁぃぅぇぉ'};
  for(const k in rows)[...rows[k]].forEach((c,i)=>ROMA[k+v[i]]=c);
  const y={k:'き',s:'し',t:'ち',n:'に',h:'ひ',m:'み',r:'り',g:'ぎ',z:'じ',d:'ぢ',b:'び',p:'ぴ'};
  const yo={a:'ゃ',i:'ぃ',u:'ゅ',e:'ぇ',o:'ょ'};
  for(const k in y)for(const q of v)ROMA[k+'y'+q]=y[k]+yo[q];
  Object.assign(ROMA,{ya:'や',yu:'ゆ',yo:'よ',ye:'いぇ',wa:'わ',wo:'を',wi:'うぃ',we:'うぇ',
    shi:'し',sha:'しゃ',shu:'しゅ',she:'しぇ',sho:'しょ',chi:'ち',cha:'ちゃ',chu:'ちゅ',che:'ちぇ',cho:'ちょ',tsu:'つ',
    tsa:'つぁ',tsi:'つぃ',tse:'つぇ',tso:'つぉ',fu:'ふ',fa:'ふぁ',fi:'ふぃ',fe:'ふぇ',fo:'ふぉ',fyu:'ふゅ',
    ji:'じ',ja:'じゃ',ju:'じゅ',je:'じぇ',jo:'じょ',jya:'じゃ',jyu:'じゅ',jyo:'じょ',
    cya:'ちゃ',cyu:'ちゅ',cyo:'ちょ',va:'ゔぁ',vi:'ゔぃ',vu:'ゔ',ve:'ゔぇ',vo:'ゔぉ',
    thi:'てぃ',tha:'てゃ',thu:'てゅ',tho:'てょ',dhi:'でぃ',dhu:'でゅ',dha:'でゃ',dho:'でょ',twu:'とぅ',dwu:'どぅ',
    xya:'ゃ',xyu:'ゅ',xyo:'ょ',lya:'ゃ',lyu:'ゅ',lyo:'ょ',xtu:'っ',ltu:'っ',xtsu:'っ',ltsu:'っ',xwa:'ゎ',xka:'ゕ',xke:'ゖ',xn:'ん',
    ca:'か',cu:'く',co:'こ',qu:'く','-':'ー',kwa:'くぁ',gwa:'ぐぁ',wha:'うぁ',who:'うぉ'});
}
/* 反查：假名怎么打（优先常见写法） */
const TYPE={};
{
  const pref={し:'shi',ち:'chi',つ:'tsu',ふ:'fu',じ:'ji',しゃ:'sha',しゅ:'shu',しょ:'sho',ちゃ:'cha',ちゅ:'chu',ちょ:'cho',じゃ:'ja',じゅ:'ju',じょ:'jo',か:'ka',く:'ku',こ:'ko',ぢ:'di',づ:'du',ゃ:'xya',ゅ:'xyu',ょ:'xyo',っ:'xtu',ぁ:'xa',ぃ:'xi',ぅ:'xu',ぇ:'xe',ぉ:'xo',ん:'n',ティ:'thi',てぃ:'thi',でぃ:'dhi',しぇ:'she',じぇ:'je',ちぇ:'che',ゔ:'vu'};
  for(const r in ROMA)if(!TYPE[ROMA[r]]||r.length<TYPE[ROMA[r]].length)TYPE[ROMA[r]]=r;
  Object.assign(TYPE,pref);
}
const SMALL='ぁぃぅぇぉっゃゅょゎ',BIG='あいうえおつやゆよわ';
const toSmall=c=>{const i=BIG.indexOf(c);return i<0?'':SMALL[i]};
const toBig=c=>{const i=SMALL.indexOf(c);return i<0?c:BIG[i]};
const VOW={};
for(const [v,cs] of Object.entries({あ:'あかさたなはまやらわがざだばぱぁゃゎ',い:'いきしちにひみりぎじぢびぴぃ',う:'うくすつぬふむゆるぐずづぶぷぅゅゔ',え:'えけせてねへめれげぜでべぺぇ',お:'おこそとのほもよろをごぞどぼぽぉょ'}))for(const c of cs)VOW[c]=v;
const I_ROW='きしちにひみりぎじぢびぴ';

/* 把读音拆成一拍一拍，给出打法：[{k:'きょ',t:'kyo'},{k:'っ',t:'k'}…] */
function howToType(reading){
  const r=hira(reading),o=[];
  for(let i=0;i<r.length;i++){
    const c=r[i];
    if(c==='っ'){
      const n=TYPE[r.slice(i+1,i+3)]||TYPE[r[i+1]]||'';
      o.push(n&&!'aiueon'.includes(n[0])?{k:c,t:n[0]==='c'?'t':n[0],sp:1}:{k:c,t:'xtu',sp:1});continue;
    }
    if(TYPE[r.slice(i,i+2)]&&SMALL.includes(r[i+1])){o.push({k:r.slice(i,i+2),t:TYPE[r.slice(i,i+2)],sp:1});i++;continue}
    if(c==='ん'){const n=TYPE[r.slice(i+1,i+3)]||TYPE[r[i+1]]||'';o.push({k:c,t:!n||'aiueony'.includes(n[0])?'nn':'n'});continue}
    o.push({k:c,t:TYPE[c]||c});
  }
  return o;
}

/* ---------- 数据 ---------- */
const D={R:[],RV:[],pos:[],M:null,nl:0,bosR:0,eosL:0,noun:0,MK:[],MV:[],kanji:new Map(),deck:[],deckBy:new Map(),ext:[],extBy:new Map(),deckR:new Map(),exs:null,
  ZK:[],ZV:[],ZI:null,en:[],e2j:null,z2j:new Map(),skel:new Map(),wa:null,wo:null,he:null,ka2:new Map(),mean:'',hist:new Map(),raw:new Map(),uw:new Map(),cp:null,fuzzy:{}};
const PY=new Set(),PYD=new Map();
'a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cen ceng cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan cui cun cuo da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en eng er fa fan fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lv lve ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nv nve o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi zong zou zu zuan zui zun zuo'.split(' ').forEach(s=>{
  PY.add(s);const d=[...s].map(c=>'22233344455566677778889999'[c.charCodeAt(0)-97]).join('');(PYD.get(d)||PYD.set(d,[]).get(d)).push(s)});
const PYPRE=new Set();for(const s of PY)for(let i=1;i<=s.length;i++)PYPRE.add(s.slice(0,i));

/* 有序数组里找前缀区间 */
function lower(A,x,lo,hi){while(lo<hi){const m=(lo+hi)>>1;if(A[m]<x)lo=m+1;else hi=m}return lo}
const range=(A,pre,lo,hi)=>{const a=lower(A,pre,lo,hi);return[a,lower(A,pre+'\uffff',a,hi)]};

function entriesAt(i){
  let v=D.RV[i];
  if(typeof v==='string'){
    const r=D.R[i];
    v=D.RV[i]=v.split('\t').map(x=>{const a=x.split(',');return{s:a[0]===''?r:a[0]==='^'?kata(r):a[0],r,p:p36(a[1]),c:p36(a[2])}});
  }
  return v;
}
/* 同一个写法有好几种词性时，挑单独成句最自然的那个（好き 取形容动词，不取 好く 的连用形） */
const BL=new Map();
function bestLex(r,s){
  const k=r+'|'+s;if(BL.has(k))return BL.get(k);
  const i=lower(D.R,r,0,D.R.length);let b=null,m=1e9;
  if(D.R[i]===r)for(const e of entriesAt(i))if(e.s===s){const P=D.pos[e.p],x=e.c+jconn(D.bosR,P[0])+jconn(P[1],D.eosL);if(x<m){m=x;b=e}}
  BL.set(k,b);return b;
}
function findLex(r,s){const i=lower(D.R,r,0,D.R.length);if(D.R[i]!==r)return null;return entriesAt(i).find(e=>e.s===s)||null}

function loadLex(lex,conn){
  const L=lex.split('\n');D.R=new Array(L.length);D.RV=new Array(L.length);
  L.forEach((l,i)=>{const t=l.indexOf('\t');D.R[i]=l.slice(0,t);D.RV[i]=l.slice(t+1)});
  const c=JSON.parse(conn);D.nl=c.l;D.bosR=c.bosR;D.eosL=c.eosL;D.noun=c.noun;D.pos=c.pos;
  D.M=new Uint16Array(c.r*c.l);for(let i=0;i<D.M.length;i++)D.M[i]=(c.m.charCodeAt(2*i)-48)*128+c.m.charCodeAt(2*i+1)-48;
  const g=(r,s,k)=>entriesAt(lower(D.R,r,0,D.R.length)).find(e=>e.s===s&&D.pos[e.p][2]===k);
  D.wa=g('は','は','助');D.wo=g('を','を','助');D.he=g('へ','へ','助');
}
function loadKanji(t){for(const l of t.split('\n')){const a=l.split('\t');D.kanji.set(a[0],{py:a[1].split(' '),sm:a[2]||a[0],tone:a[3],on:a[4]?a[4].split(','):[],kun:a[5]?a[5].split(','):[]})}}
const simp=t=>[...t].map(c=>D.kanji.get(c)?.sm||c).join('');
function loadDeck(t){
  D.deck=JSON.parse(t).map(a=>({id:a[0],w:a[1],r:a[2],ac:a[3],pos:a[4],zh:a[5],lv:a[6],alt:a[7]?a[7].split('・'):[],org:a[8],note:a[9],o:a[10]}));
  for(const d of D.deck){
    for(const s of [d.w.replace(/[〜～]/g,''),...d.alt])add(D.deckBy,s,d);
    for(const c of new Set([...d.w,...d.alt.join('')]))if(isKanji(c)&&c!=='々')add(D.ka2,c,d);
    add0(D.deckR,hira(d.r).replace(/[〜～]/g,''),d);
    const k=skeleton(d.r);if(k.length>1)add(D.skel,k,d);
  }
  for(const l of D.deckBy.values())l.sort((a,b)=>b.lv-a.lv);
}
const add=(m,k,v)=>{const a=m.get(k);if(a){if(!a.includes(v))a.push(v)}else m.set(k,[v])};
/* 用中文的人最容易漏掉的东西：小假名、长音、浊点。去掉以后再比 */
const DEV='がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽを',DEVT='かきくけこさしすせそたちつてとはひふへほはひふへほお';
function skeleton(r){
  let o='',pv='';
  for(let c of hira(r)){
    if(c==='っ'||c==='ー'||c==='〜'||c==='・')continue;
    c=toBig(c);const i=DEV.indexOf(c);if(i>=0)c=DEVT[i];
    if((c==='う'&&(pv==='お'||pv==='う'))||(c==='い'&&pv==='え')||(c===pv&&'あいうえお'.includes(c)))continue;
    o+=c;pv=VOW[c]||'';
  }
  return o.replace(/つ(?=[かさたは])/g,'');
}
function buildMix(){
  const T=[];
  for(let i=0;i<D.R.length;i++){
    const es=entriesAt(i);
    for(let j=0;j<es.length;j++){
      const e=es[j];if(e.s===e.r||e.c>8200)continue;
      const cat=D.pos[e.p][2];if(cat==='固'&&e.c>4600)continue;
      let ks=[''],has=false,last=null,al=[];
      for(const c of e.s){
        if(isKanji(c)){
          const py=c==='々'?last:D.kanji.get(c)?.py;if(!py){ks=null;break}
          last=py;has=true;
          const m=ks.length>3?py.slice(0,1):py;
          const x=ALIAS[c];al=[...al.flatMap(k=>py.slice(0,1).map(p=>k+p+"'")),...(x&&ks.length<3?ks.flatMap(k=>x.split(' ').filter(p=>!py.includes(p)).map(p=>k+p+"'")):[])].slice(0,6);
          ks=ks.flatMap(k=>m.map(p=>k+p+"'"));
        }else if(isKana(c)){const h=hira(c);ks=ks.map(k=>k+h);al=al.map(k=>k+h)}
        else{ks=null;break}
      }
      if(!ks||!has)continue;
      const tail='\u0001'+e.c.toString(36).padStart(4,'0')+'0'+i.toString(36)+'.'+j;
      for(const k of ks)T.push(k+tail);
      if(al.length&&(cat!=='固')){const t2='\u0001'+(e.c+900).toString(36).padStart(4,'0')+'3'+i.toString(36)+'.'+j;for(const k of al)T.push(k+t2)}
    }
  }
  for(const l of D.mean.split('\n')){
    const [k,ids]=l.split('\t');if(!ids)continue;
    ids.split(' ').forEach((x,n)=>{const sec=x.endsWith('~'),d0=D.deck[parseInt(x)];
      if(d0.alt[0]&&![...d0.w].some(isKanji)&&[...d0.alt[0]].some(isKanji)&&findLex(hira(d0.r),d0.alt[0]))T.push(k+"'\u0001"+(2950+n*200+(sec?900:0)).toString(36).padStart(4,'0')+4+x.replace('~',''));T.push(k+"'\u0001"+(3000+n*200+(sec?900:0)).toString(36).padStart(4,'0')+(sec?2:1)+x.replace('~',''))});
  }
  for(const x of MORE.split(' ')){const [k,w]=x.split(':'),d=(D.deckBy.get(w)||[]).slice().sort((a,b)=>b.lv-a.lv)[0];if(d)T.push(k.replace(/-/g,"'")+"'\u0001"+(2100).toString(36).padStart(4,'0')+1+d.id)}
  T.sort();D.MK=new Array(T.length);D.MV=new Array(T.length);
  T.forEach((t,i)=>{const b=t.indexOf('\u0001');D.MK[i]=t.slice(0,b);D.MV[i]=t.slice(b+1)});
  D.mean='';
}
function mixEntry(v){
  const kind=v[4];
  if(kind==='0'||kind==='3'){const [i,j]=v.slice(5).split('.');const e=entriesAt(p36(i))[+j];return{s:e.s,r:e.r,p:e.p,c:e.c+(kind==='3'?900:0)+(D.pos[e.p][2]==='固'?1500:0),k:'py'}}
  const d=D.deck[+v.slice(5)],r=hira(d.r.replace(/[〜～]/g,'')),s=kind==='4'?d.alt[0]:d.w.replace(/[〜～]/g,'');
  const e=bestLex(r,s)||{p:D.noun,c:6200};
  return{s,r,p:e.p,c:d.lv>3?(d.lv>4?2500:2900)+(kind==='2'?1000:0):Math.min(5200,Math.max(e.c,2800))+(kind==='2'?1300:0)+(5-d.lv)*250,k:'mean'};
}

/* ---------- 词格 ---------- */
function kanaEdges(s,p,prev,fuzz){
  const o=[],c=s[p];if(c===undefined)return o;
  if(isKana(c))o.push([hira(c),p+1,0]);
  else{
    let hit=0;
    for(let l=4;l>0;l--){const k=ROMA[s.slice(p,p+l)];if(k&&p+l<=s.length){o.push([k,p+l,0]);hit=l;break}}
    if(c==='n'&&hit<2){
      const n=s[p+1];
      if(n==='n'){o.push(['ん',p+2,0]);if(/[aiueoy]/.test(s[p+2]||''))o.push(['ん',p+1,150])}
      else if(n==="'")o.push(['ん',p+2,0]);
      else if(n===undefined||!/[aiueoy]/.test(n))o.push(['ん',p+1,0]);
    }else if(!hit&&/[b-df-hj-mp-tv-z]/.test(c)&&(s[p+1]===c||(c==='t'&&s[p+1]==='c')))o.push(['っ',p+1,0]);
  }
  if(fuzz)for(const [k,q,x] of o.slice()){
    if(k.length!==1)continue;
    if('やゆよ'.includes(k)){if(prev&&I_ROW.includes(prev))o.push([toSmall(k),q,x+1300])}
    else if(k==='つ')o.push(['っ',q,x+1500]);
    else if('あいうえお'.includes(k)){
      if(prev&&VOW[prev]===k)o.push(['ー',q,x+500]);
      if(prev&&'ふうてでとどしじちつゔ'.includes(prev))o.push([toSmall(k),q,x+1500]);
    }
  }
  return o;
}
function lexFrom(s,p){
  const out=new Map(),R=D.R;
  (function go(q,pre,lo,hi,pen,d){
    if(d>16)return;
    for(const [k,q2,x] of kanaEdges(s,q,pre.slice(-1),true)){
      const np=pre+k,pp=pen+x;if(pp>3200)continue;
      const [a,b]=range(R,np,lo,hi);if(a>=b)continue;
      if(R[a]===np){const key=a*64+q2,o=out.get(key);if(o===undefined||o>pp)out.set(key,pp)}
      if(q2<s.length)go(q2,np,a,b,pp,d+1);
    }
  })(p,'',0,R.length,0,0);
  return[...out].map(([k,pen])=>({ri:Math.floor(k/64),q:k%64,pen}));
}
function mixFrom(s,p){
  const out=[],A=D.MK;if(!A.length)return out;
  (function go(q,pre,lo,hi,pen,d){
    if(d>9)return;
    const nx=[];
    for(let l=1;l<=6&&q+l<=s.length;l++){const y=s.slice(q,q+l);if(PY.has(y))nx.push([y+"'",s[q+l]==="'"?q+l+1:q+l,0])}
    for(const e of kanaEdges(s,q,/[a-z']/.test(pre.slice(-1))?'':pre.slice(-1),pen<1300))nx.push(e);
    for(const [u,q2,x] of nx){
      const np=pre+u,pp=pen+x,[a,b]=range(A,np,lo,hi);if(a>=b)continue;
      if(A[a]===np){let n=0;for(let i=a;i<b&&A[i]===np&&n<14;i++,n++)out.push({v:D.MV[i],q:q2,pen:pp,u:np})}
      if(q2<s.length)go(q2,np,a,b,pp,d+1);
    }
  })(p,'',0,A.length,0,0);
  return out;
}
/* 只打一个词的时候，词书里的写法往前提（ほし→星，みせ→店） */
const DB=[0,300,700,1300,1900,2500];
const deckBonus=e=>{const l=D.deckBy.get(e.s);if(!l)return 0;let b=0;for(const d of l)if(hira(d.r).replace(/[〜～]/g,'')===e.r){const w=d.w.replace(/[〜～]/g,'')===e.s?DB[d.lv]:DB[d.lv]*.5;if(w>b)b=w}return b};
/* 搭配：句子里的同音词看例句里哪个写法常用(U)、前后常跟谁(B 实词 K 紧邻)。数据是 tools/lm_build.js 做的 */
const LW=[400,800,150],lg=x=>x?Math.log2(1+x):0,skey=s=>(s.match(/^[^ぁ-ゖ]+/)||[s])[0];
const isF=e=>/助|接|非|記/.test(D.pos[e.p]?.[2]||'')||e.s.length===1&&/[ぁ-ゖ]/.test(e.s);
const upen=e=>{const m=D.lm&&D.lm.M.get(e.r);return m?LW[0]*(lg(m)-lg(D.lm.U.get(e.s+'|'+e.r))):0};
const rescore=(nb,cut)=>{
  if(D.lm)for(const x of nb){let prev=null,b=0;x.path.forEach((e,i)=>{const nx=x.path[i+1];if(nx)b+=LW[2]*lg(D.lm.K.get(e.s+'|'+nx.s));if(isF(e))return;const k=skey(e.s);if(prev)b+=LW[1]*lg(D.lm.B.get(prev+'|'+k));prev=k});x.c-=b}
  if(D.lm)nb.sort((a,b)=>a.c-b.c);let m=0;return nb.filter(x=>x.path.length===1||m++<cut)};
function loadLm(t){const o={U:new Map(),B:new Map(),K:new Map(),M:new Map()};let k='';for(const l of t.split('\n')){if(l[0]==='#'){k=l[1];continue}const[a,b]=l.split('\t');if(!b)continue;for(const x of b.split(' ')){const i=x.search(/[0-9]+$/),w=i<0?x:x.slice(0,i),n=i<0?1:+x.slice(i);if(k==='U'){o.U.set(w+'|'+a,n);if(n>(o.M.get(a)||0))o.M.set(a,n)}else o[k].set(a+'|'+w,n)}}D.lm=o}
const hbonus=e=>{const h=D.hist.get(e.r+'|'+e.s);return h?Math.min(2600,900+500*h):0};

/* 通用 N-best：edges[p] = 从 p 出发的边 */
function nbest(n,edges,conn,bosR,eosL,want,nMulti,beam){
  const ends=Array.from({length:n+1},()=>[]),best=[];
  for(let p=0;p<n;p++){
    const prev=p?ends[p]:null;if(p&&!prev.length)continue;
    let pr;
    if(p){const m=new Map();for(const e of prev){const o=m.get(e.R);if(!o||o.f>e.f)m.set(e.R,e)}pr=[...m.values()];if(beam&&pr.length>beam)pr=pr.sort((a,b)=>a.f-b.f).slice(0,beam)}
    for(const e of edges[p]||[]){
      let f=Infinity;
      if(!p)f=conn(bosR,e.L);else for(const o of pr){const x=o.f+conn(o.R,e.L);if(x<f)f=x}
      e.f=f+e.c;e.a=p;ends[e.q].push(e);
    }
  }
  /* 反向 A* */
  const H=[];
  const push=x=>{H.push(x);let i=H.length-1;while(i){const j=(i-1)>>1;if(H[j].t<=H[i].t)break;[H[i],H[j]]=[H[j],H[i]];i=j}};
  const pop=()=>{const r=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let j=2*i+1;if(j>=H.length)break;if(j+1<H.length&&H[j+1].t<H[j].t)j++;if(H[i].t<=H[j].t)break;[H[i],H[j]]=[H[j],H[i]];i=j}}return r};
  for(const e of ends[n]){const g=conn(e.R,eosL);push({e,g,t:e.f+g,nx:null,len:1})}
  const res=[],seen=new Set();let it=0,multi=0;
  while(H.length&&res.length<want&&it++<2500){
    const x=pop(),e=x.e;
    if(e.a===0){
      const path=[];for(let y=x;y;y=y.nx)path.push(y.e);
      const s=path.map(y=>y.s).join('');
      if(seen.has(s))continue;
      if(path.length>1&&++multi>nMulti){if(res.length&&multi>nMulti+60)break;continue}
      seen.add(s);res.push({path,c:x.t,s});continue;
    }
    for(const o of ends[e.a]){const g=x.g+e.c+conn(o.R,e.L);push({e:o,g,t:o.f+g,nx:x,len:x.len+1})}
  }
  return res;
}
const jconn=(r,l)=>D.M[r*D.nl+l];

function plainKana(s){ /* 默认假名：不看词典，只按规则转 */
  let o='',p=0;
  while(p<s.length){const e=kanaEdges(s,p,'',false);if(e.length){let k=e[0];if(e.length>1&&e[1][1]===p+1)k=e[1];o+=k[0];p=k[1]}else{o+=s[p]==="'"?'':s[p];p++}}
  return o;
}
function jaConvert(raw,opt={}){
  const s=raw.toLowerCase(),n=s.length,UJ=opt.pure?[]:uwOf('ja');if(!n)return{pre:'',c:[]};
  const E=[];
  for(let p=0;p<n;p++){
    const L=E[p]=[];
    const push=(e,q,pen,k,u,x=0)=>{const P=D.pos[e.p];L.push({s:e.s,r:e.r,p:e.p,L:P[0],R:P[1],c:Math.max(0,e.c+pen+x-hbonus(e)),q,k,u,pen})};
    for(const m of lexFrom(s,p)){const es=entriesAt(m.ri),w0=p===0&&n>2&&D.R[m.ri][0]==='を'?9000:0;const wh=p===0&&m.q===n;for(let i=0;i<es.length&&i<(wh?60:16);i++)push(es[i],m.q,m.pen,'ro','',w0-(wh?deckBonus(es[i]):-upen(es[i])))}
    const one=new Map();
    if(!opt.pure)for(const m of mixFrom(s,p)){
      const e=mixEntry(m.v),whole=p===0&&m.q===n,key=e.s+m.q;if(one.has(key))continue;one.set(key,1);
      push(e,m.q,m.pen+(e.k==='mean'?1900:1500)-(e.k==='py'&&(D.deckBy.get(e.s)?.[0].lv||0)>3?700:0)+(whole?0:m.q-p<3?900:0),e.k,m.u);
    }
    for(const [k,q,x] of kanaEdges(s,p,'',false)){const P=D.pos[D.noun];L.push({s:k,r:k,p:D.noun,L:P[0],R:P[1],c:8500+x+(k[0]==='を'&&!p&&n>2?6000:0),q,k:'ro',unk:1})}
    if(!opt.pure)for(const w of UJ)if(s.startsWith(w.o,p)){const P=D.pos[D.noun];L.push({s:w.t,r:w.r[0],p:D.noun,L:P[0],R:P[1],c:Math.max(1200,3200-300*w.n),q:p+w.o.length,k:'ro',pen:1})}
    if(!opt.pure)for(const [t,q,lv,all] of enAt(raw,s,p,'ja')){const P=D.pos[D.noun];L.push({s:t,r:s.slice(p,q),p:D.noun,L:P[0],R:P[1],c:(lv<0?q-p>2?3500:4500:all?12500:lv?7000:q-p>2?4800:7000)-Math.min(1500,500*hz('ja',t+'|'+t)),q,k:'en',u:s.slice(p,q)})}
    if(s.startsWith('wa',p)&&D.wa)push({...D.wa,r:'は'},p+2,700,'ro');
    if(s[p]==='o'&&D.wo&&p)push(D.wo,p+1,1300,'ro');
    if(s[p]==='e'&&D.he&&p)push(D.he,p+1,1500,'ro');
    const c=s[p],P=D.pos[D.noun];
    if(/[0-9]/.test(c)){let q=p+1;while(q<n&&/[0-9]/.test(s[q]))q++;L.push({s:s.slice(p,q),r:s.slice(p,q),p:D.noun,L:P[0],R:P[1],c:1500,q,k:'num'})}
    else L.push({s:c==="'"?'':c,r:c==="'"?'':c,p:D.noun,L:P[0],R:P[1],c:c==="'"?3000:15000,q:p+1,k:'raw'});
  }
  if(opt.force)for(const L of E)for(let i=L.length;i--;)if(!opt.force.includes(L[i].s))L.splice(i,1); /* 只给 lm_build 用：照原文切词 */
  const nb=opt.force?nbest(n,E,jconn,D.bosR,D.eosL,80,80):rescore(nbest(n,E,jconn,D.bosR,D.eosL,D.lm?60:34,D.lm?24:5),5);
  if(opt.force){const g=nb.find(x=>x.path.map(e=>e.s).join('')===opt.force);return g&&g.path.map(e=>({s:e.s,r:e.r,f:isF(e),k:skey(e.s)}))}
  const cands=[],seen=new Map();
  const put=(path,q,tag)=>{
    const text=path.map(e=>e.s).join('');if(!text)return null;
    if(seen.has(text)){return seen.get(text)}
    const o={t:text,q,seg:path.map(e=>({s:e.s,r:e.r,p:D.pos[e.p]?.[2]||'',k:e.k,pen:e.pen||0})),tag:tag||''};
    seen.set(text,o);cands.push(o);return o;
  };
  const bad=x=>x.path.some(e=>e.k==='raw'&&e.s)&&x.path.length>1;
  const top=nb.length?nb[0]:null,rem=opt.pure?null:D.raw.get(s);
  if(rem&&rem.seg){const o={t:rem.t,q:n,seg:rem.seg,tag:''};seen.set(rem.t,o);cands.push(o)}
  const good=nb.filter(x=>!bad(x));
  if(!opt.pure){const u=UJ.filter(w=>w.o.startsWith(s)&&(w.o===s||n>1));u.filter(w=>w.o===s).forEach(w=>put([{s:w.t,r:w.r[0],p:D.noun,k:'ro',pen:1}],n));
    const lit=good[0]&&good[0].path.length>1&&good[0].path.some(e=>e.k==='en')?'':literal(raw,s);if(lit&&/[a-z]/.test(plainKana(s)))put([{s:lit,r:lit,p:D.noun,k:'raw'}],n);else if(good[0]&&u.length)put(good[0].path,n);
    u.filter(w=>w.o!==s).slice(0,2).forEach(w=>put([{s:w.t,r:w.r[0],p:D.noun,k:'ro',pen:1}],n,'more'))}
  const parsed=!/[a-z]/.test(plainKana(s));
  const kana=plainKana(s);
  const ex=good.filter(x=>x.path.length===1),ro=ex.filter(x=>x.path[0].k==='ro'),mi=ex.filter(x=>x.path[0].k!=='ro'),mu=good.filter(x=>x.path.length>1);
  const fz=!opt.pure&&parsed&&kana.length>1&&!ro.length?fuzzyWords(kana):[];
  const near=fz.filter(d=>dist(kana,hira(d.r))===1&&d.lv>2&&!(top&&top.path.length>2&&top.c<9000));
  const lead=good[0];
  const lvOf=e=>D.deckBy.get(e.s)?.[0].lv||0;
  if(lead&&lead.path.length===1&&lead.path[0].k==='ro'&&mi[0]&&mi[0].path[0].k==='py'&&lvOf(mi[0].path[0])>3&&lvOf(lead.path[0])<2)put(mi[0].path,n);
  if(lead&&lead.path.length>1&&mi[0]&&!ro.length&&mi[0].c<lead.c+2600)mi.slice(0,2).forEach(x=>put(x.path,n));
  if(near.length&&!(mi[0]&&mi[0].path[0].k==='py'))near.slice(0,2).forEach(d=>put([wordEdge(d)],n,'fix'));
  good.slice(0,2).forEach(x=>put(x.path,n));
  mi.slice(0,3).forEach(x=>put(x.path,n));
  if(LIT[s]&&!opt.pure)put([{s:LIT[s],r:LIT[s],p:D.noun,k:'raw'}],n);
  good.slice(2,3).forEach(x=>put(x.path,n));
  fz.slice(0,3).forEach(d=>put([wordEdge(d)],n,'fix'));
  if(parsed){put([{s:kana,r:kana,p:D.noun,k:'ro'}],n)}
  good.slice(3).forEach(x=>put(x.path,n));
  if(parsed&&kana.length>1)put([{s:kata(kana),r:kana,p:D.noun,k:'ro'}],n);
  /* 补全 */
  if(!opt.pure)complete(s,kana,parsed).forEach(e=>put([e],n,'more'));
  if(!opt.pure&&parsed&&ro.length&&kana.length>2)fuzzyWords(kana).slice(0,2).forEach(d=>put([wordEdge(d)],n,'fix'));
  if(bad(top||{path:[]})&&!good.length&&top)put(top.path,n);
  if(/^[b-df-hj-mp-tv-z]{1,2}$/.test(s)||/^n$/.test(s)){
    const l=[...new Set(['a','i','u','e','o','ya','yu','yo'].map(v=>ROMA[s+v]).filter(Boolean))];cands.length=0;seen.clear();
    l.forEach(k=>put([{s:k,r:k,p:D.noun,k:'ro'}],n,'more'));if(LIT[s])put([{s:LIT[s],r:LIT[s],p:D.noun,k:'raw'}],n);
  }
  /* 只取开头一段 */
  if(top&&top.path.length>1){
    const g=groupPath(top.path);if(g.length>1)put(top.path.slice(0,g[0]),top.path[g[0]-1].q,'part');
  }
  const heads=E[0].filter(e=>e.q<n&&!e.unk&&e.k!=='raw').sort((a,b)=>b.q-a.q||a.c-b.c);
  const cnt={};for(const e of heads){cnt[e.q]=(cnt[e.q]||0)+1;if(cnt[e.q]<=8)put([e],e.q,'part');if(cands.length>70)break}
  /* 输入串显示 */
  let pre='';
  const show=cands[0]&&good[0]?good[0].path:top?top.path:[];
  let at=0;for(const e of show){const rs=raw.slice(at,e.q);pre+=e.k==='ro'?(e.pen?plainKana(rs):e.r):e.k==='num'?rs:(pre&&/[a-z]$/.test(pre)?"'":'')+(e.u||rs).replace(/'(?=[ぁ-ヿ]|$)/g,'');at=e.q}
  if(!show.length||/[a-z]$/.test(s)&&show[show.length-1].k==='raw')pre=pre||kana;
  return{pre,c:cands,kana,en:!!(good[0]&&good[0].path.some(e=>e.k==='en')),top:opt.path&&top?top.path:undefined,ok:!!good.length,f:good[0]?good[0].c:top?top.c:1e9};
}
function wordEdge(d){const s=d.w.replace(/[〜～]/g,''),r=hira(d.r.replace(/[〜～]/g,''));const e=findLex(r,s);return{s,r,p:e?e.p:D.noun,k:'ro',pen:1}}
function dist(a,b){const m=a.length,n=b.length,d=Array.from({length:n+1},(_,i)=>i);for(let i=1;i<=m;i++){let p=d[0];d[0]=i;for(let j=1;j<=n;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[n]}
function fuzzyWords(kana){
  const l=D.skel.get(skeleton(kana));if(!l)return[];
  return l.map(d=>[dist(kana,hira(d.r)),d]).filter(x=>x[0]>0&&x[0]<=2).sort((a,b)=>a[0]-b[0]||b[1].lv-a[1].lv).map(x=>x[1]);
}
function complete(s,kana,parsed){
  const out=[];
  let pre=kana;const m=/[a-z]+$/.exec(kana);let tail='';
  if(m){pre=kana.slice(0,m.index);tail=m[0]}
  if(/n$/.test(s)&&!/nn$/.test(s)&&parsed&&/ん$/.test(kana)&&kana.length>1){pre=kana.slice(0,-1);tail='n'}
  if(pre.length&&!/[a-z]/.test(pre)&&(pre.length>1||tail)){
    let sets=tail?[...new Set(Object.keys(ROMA).filter(r=>r.startsWith(tail)&&r.length<=tail.length+2).map(r=>ROMA[r]).concat(tail==='n'?['ん']:[]))].map(k=>pre+k):[pre];
    const got=[];
    for(const x of sets){let [a,b]=range(D.R,x,0,D.R.length);if(b-a>1500)b=a+1500;for(let i=a;i<b;i++){if(D.R[i]===pre)continue;for(const e of entriesAt(i).slice(0,3)){if(e.c>7200||D.pos[e.p][2]==='固'&&e.c>4500)continue;got.push([e.c+(D.R[i].length-pre.length)*260-hbonus(e)-(D.deckBy.has(e.s)?1200:0),e])}}}
    got.sort((a,b)=>a[0]-b[0]);const sn=new Set();
    for(const [,e] of got){if(sn.has(e.s))continue;sn.add(e.s);out.push({s:e.s,r:e.r,p:e.p,k:'ro'});if(out.length>=8)break}
  }
  /* 拼音补全：mianq → 勉強 */
  if(s.length>2&&!/[ぁ-ヿ]/.test(s)&&D.MK.length){
    const got=[];
    (function go(q,pre2,lo,hi,d){
      if(d>6||got.length>400)return;
      const rest=s.slice(q);
      if(d>0&&PYPRE.has(rest)){const [a,b]=range(D.MK,pre2+rest,lo,hi);for(let i=a;i<b&&i<a+120;i++)got.push([p36(D.MV[i].slice(0,4))+(D.MK[i].length)*120,D.MV[i]])}
      for(let l=1;l<=6&&q+l<=s.length;l++){const y=s.slice(q,q+l);if(!PY.has(y))continue;const np=pre2+y+"'",[a,b]=range(D.MK,np,lo,hi);if(a>=b)continue;
        if(q+l===s.length){for(let i=a;i<b&&i<a+160;i++)if(D.MK[i]!==np)got.push([p36(D.MV[i].slice(0,4))+(D.MK[i].length-np.length)*200,D.MV[i]])}
        else go(q+l,np,a,b,d+1)}
    })(0,'',0,D.MK.length,0);
    got.sort((a,b)=>a[0]-b[0]);const sn=new Set(out.map(e=>e.s));let n=0;
    for(const [,v] of got.slice(0,60)){const e=mixEntry(v);if(sn.has(e.s))continue;sn.add(e.s);out.push(e);if(++n>=8)break}
  }
  return out;
}
/* 把路径按“实词+后面的助动词/て形”分组，返回每组长度 */
const FUNC=new Set(['助','助動','補動','補形','接尾']);
function groupPath(path){
  const g=[];for(const e of path){const c=e.p&&typeof e.p==='number'?D.pos[e.p][2]:e.p;if(g.length&&FUNC.has(c))g[g.length-1]++;else g.push(1)}return g;
}

/* ---------- 变形还原 ---------- */
const GOD={う:'わいうえお',く:'かきくけこ',ぐ:'がぎぐげご',す:'さしすせそ',つ:'たちつてと',ぬ:'なにぬねの',ぶ:'ばびぶべぼ',む:'まみむめも',る:'らりるれろ'};
const TE={う:'って',つ:'って',る:'って',く:'いて',ぐ:'いで',ぬ:'んで',ぶ:'んで',む:'んで',す:'して'};
const RULES=[]; /* [词尾, 换成, 现在的类型, 还原后的类型, 名称] */
{
  const r=(a,b,i,o,n)=>RULES.push([a,b,i,o,n]);
  /* 助动词先拆 */
  for(const [a,n] of [['ます','礼貌体'],['ました','礼貌体・过去'],['ません','礼貌体・否定'],['ませんでした','礼貌体・过去否定'],['ましょう','礼貌体・提议'],['たい','想要做'],['ながら','一边……'],['なさい','命令（なさい）'],['そう','看起来要……'],['やすい','容易……'],['にくい','不容易……'],['すぎる','过于……'],['始める','开始……'],['続ける','继续……']])r(a,'','','i',n);
  for(const [a,n] of [['ている','正在 / 持续状态'],['てる','正在（口语）'],['ていた','过去正在'],['ています','正在・礼貌'],['ていました','过去正在・礼貌'],['ておく','事先做好'],['てしまう','做完 / 不小心'],['ちゃう','做完 / 不小心（口语）'],['てください','请……'],['てみる','试着……'],['てくれる','为我……'],['てもらう','请人……'],['てあげる','为别人……'],['てくる','……起来 / 过来'],['ていく','……下去'],['ても','即使……'],['ては','如果……'],['たら','如果 / ……之后'],['たり','又……又……'],['た','过去式']]){
    if(a==='ちゃう'){r('ちゃう','て','','te',n);r('じゃう','で','','te',n);continue}
    if(a[0]==='て'){r(a,'て','','te',n);r('で'+a.slice(1),'で','','te',n)}
    else{r(a,'て','','te',n);r('だ'+a.slice(1),'で','','te',n)}
  }
  r('て','て','','te','て形');r('で','で','','te','て形');
  for(const [a,n] of [['ない','否定'],['なかった','过去否定'],['なくて','否定・て形'],['なければ','如果不……'],['ないで','不……而……'],['ず','不……（书面）'],['なきゃ','必须（口语）'],['ないです','否定・礼貌'],['なければならない','必须'],['なければなりません','必须・礼貌'],['なくてもいい','不必……'],['ないといけない','必须']])r(a,'','','a',n);
  /* 五段 */
  for(const e in GOD){const [a,i,u,ee,o]=GOD[e];
    r(a,e,'a','v5','');r(i,e,'i','v5','');r(TE[e],e,'te','v5','');
    r(ee+'る',e,'','v5','可能形（能……）');r(ee+'ば',e,'','v5','假定形（如果……）');r(ee,e,'','v5','命令形');r(o+'う',e,'','v5','意志形（……吧）');
    r(a+'れる',e,'','v5','被动形');r(a+'せる',e,'','v5','使役形（让……）');r(a+'される',e,'','v5','使役被动');}
  r('行って','行く','te','v5','');r('いって','いく','te','v5','');
  /* 一段 */
  r('','る','a','v1','');r('','る','i','v1','');r('て','る','te','v1','');r('られる','る','','v1','被动 / 可能');r('れる','る','','v1','可能形（口语）');r('れば','る','','v1','假定形（如果……）');r('ろ','る','','v1','命令形');r('よう','る','','v1','意志形（……吧）');r('させる','る','','v1','使役形（让……）');r('させられる','る','','v1','使役被动');
  /* する 来る */
  for(const [p,q] of [['し','a'],['し','i'],['して','te']])r(p,'する',q,'vs','');
  r('すれば','する','','vs','假定形（如果……）');r('しろ','する','','vs','命令形');r('しよう','する','','vs','意志形（……吧）');r('できる','する','','vs','可能形（能……）');r('される','する','','vs','被动形');r('させる','する','','vs','使役形（让……）');
  for(const [k,h] of [['来','来る'],['き','くる'],['こ','くる']]){if(k!=='こ'){r(k,h,'i','vk','');r(k+'て',h,'te','vk','')}if(k!=='き'){r(k,h,'a','vk','');r(k+'られる',h,'','vk','可能 / 被动');r(k+'い',h,'','vk','命令形');r(k+'よう',h,'','vk','意志形')}}
  /* 形容词 */
  for(const [a,n] of [['く','副词形（……地）'],['くて','て形'],['かった','过去式'],['くない','否定'],['くなかった','过去否定'],['ければ','假定形'],['さ','名词化'],['そう','看起来……'],['くなる','变得……'],['すぎる','太……'],['いです','礼貌体'],['かったです','礼貌体・过去'],['くないです','礼貌体・否定']])r(a,'い','','ai',n);
  for(const [a,n] of [['な','连体形（……的）'],['に','副词形（……地）'],['だ','断定'],['です','礼貌体'],['だった','过去式'],['でした','礼貌体・过去'],['じゃない','否定'],['ではない','否定'],['で','て形']])r(a,'','','an',n);
}
function kindOf(x){ /* 词条的活用类型 */
  if(x.kind)return x.kind;
  const p=x.pos||'',w=x.w,o=new Set();
  if(/[動]1/.test(p)||/v5|v4/.test(p))o.add('v5');if(/動2/.test(p)||/v1/.test(p))o.add('v1');
  if(/動3/.test(p)||/\bvs/.test(p)){if(/(来る|くる)$/.test(w))o.add('vk');else o.add('vs')}
  if(/vk/.test(p))o.add('vk');if(/イ形|adj-i|補形/.test(p))o.add('ai');if(/ナ形|adj-na/.test(p))o.add('an');
  if(/補動/.test(p)&&!o.size)o.add(/る$/.test(w)&&/[いきしちにひみりえけせてねへめれぎじびげぜべ見居出]る$/.test(w)?'v1':'v5');
  return x.kind=o;
}
function deinflect(text){
  const out=[],seen=new Set();
  (function go(t,need,names,d){
    if(d>5)return;
    for(const [a,b,i,o,n] of RULES){
      if(need===''?i!=='':i!==need)continue;
      if(!t.endsWith(a)||t.length-a.length+b.length<1)continue;
      const stem=t.slice(0,t.length-a.length)+b,nm=n?[n,...names]:names;
      if(o==='te'||o==='a'||o==='i'){go2(stem,o,nm,d+1);continue}
      const k=stem+o+nm.join();if(seen.has(k))continue;seen.add(k);
      out.push({base:stem,kind:o,names:nm});
      if(d<4&&nm.length<4)go(stem,'',nm,d+1);
    }
  })(text,'',[],0);
  function go2(stem,o,nm,d){
    for(const [a,b,i,o2] of RULES){
      if(i!==o||!stem.endsWith(a))continue;
      const s2=stem.slice(0,stem.length-a.length)+b;if(!s2)continue;
      const k=s2+o2+nm.join();if(seen.has(k))continue;seen.add(k);out.push({base:s2,kind:o2,names:nm});
      if(d<4&&nm.length<4)for(const y of deinflect1(s2,nm,d+1))out.push(y);
    }
  }
  return out;
}
function deinflect1(t,names,d){if(d>4)return[];return deinflect(t).map(x=>({base:x.base,kind:x.kind,names:[...x.names,...names]})).filter(x=>x.names.length<5)}

/* 活用表 */
function conj(w,r,kinds){
  const T=[];
  const both=(f)=>[f(w),f(r)];
  const row=(n,z,f)=>{const [a,b]=both(f);T.push([n,z,a,b])};
  for(const k of kinds){
    if(k==='v5'){
      const e=r.slice(-1),G=GOD[e];if(!G)continue;const [a,i,u,ee,o]=G;const st=x=>x.slice(0,-1);
      const iku=/(行く|^いく)$/.test(w),aru=/^(ある|有る|在る)$/.test(w),hon=/(くださる|下さる|なさる|いらっしゃる|おっしゃる|ござる)$/.test(w);
      const te=iku?'って':TE[e],i2=hon?'い':i,ta=te.slice(0,-1)+(te.endsWith('で')?'だ':'た');
      row('ます形','礼貌',x=>st(x)+i2+'ます');row('て形','连接 / 请求',x=>st(x)+te);row('た形','过去',x=>st(x)+ta);row('ない形','否定',x=>aru?'ない':st(x)+a+'ない');
      row('可能形','能……',x=>st(x)+ee+'る');row('意志形','……吧',x=>st(x)+o+'う');row('ば形','如果……',x=>st(x)+ee+'ば');row('命令形','命令',x=>hon?st(x)+'い':st(x)+ee);
      row('受身形','被……',x=>st(x)+a+'れる');row('使役形','让……做',x=>st(x)+a+'せる');row('たい形','想……',x=>st(x)+i2+'たい');row('ている','正在……',x=>st(x)+te+'いる');
    }else if(k==='v1'){
      const st=x=>x.slice(0,-1);
      row('ます形','礼貌',x=>st(x)+'ます');row('て形','连接 / 请求',x=>st(x)+'て');row('た形','过去',x=>st(x)+'た');row('ない形','否定',x=>st(x)+'ない');row('可能形','能……',x=>st(x)+'られる');row('意志形','……吧',x=>st(x)+'よう');row('ば形','如果……',x=>st(x)+'れば');row('命令形','命令',x=>st(x)+'ろ');row('受身形','被……',x=>st(x)+'られる');row('使役形','让……做',x=>st(x)+'させる');row('たい形','想……',x=>st(x)+'たい');row('ている','正在……',x=>st(x)+'ている');
    }else if(k==='vs'){
      const st=x=>x.replace(/する$/,'');
      for(const [n,z,a] of [['する形','原形','する'],['ます形','礼貌','します'],['て形','连接 / 请求','して'],['た形','过去','した'],['ない形','否定','しない'],['可能形','能……','できる'],['意志形','……吧','しよう'],['ば形','如果……','すれば'],['命令形','命令','しろ'],['受身形','被……','される'],['使役形','让……做','させる'],['たい形','想……','したい'],['ている','正在……','している']])row(n,z,x=>st(x)+a);
    }else if(k==='vk'){
      const f=/来る$/.test(w)?'来':'';
      for(const [n,z,a,kk] of [['ます形','礼貌','き','ます'],['て形','连接 / 请求','き','て'],['た形','过去','き','た'],['ない形','否定','こ','ない'],['可能形','能……','こ','られる'],['意志形','……吧','こ','よう'],['ば形','如果……','く','れば'],['命令形','命令','こ','い'],['受身形','被……','こ','られる'],['使役形','让……做','こ','させる'],['たい形','想……','き','たい'],['ている','正在……','き','ている']])
        T.push([n,z,w.replace(/(来る|くる)$/,(f||a)+kk),r.replace(/くる$/,a+kk)]);
    }else if(k==='ai'){
      const ii=/^(いい|良い|よい)$/.test(w)||/(かっこいい|格好いい)$/.test(w);
      const st=x=>ii?x.replace(/いい$/,'よ').replace(/い$/,''):x.slice(0,-1);
      for(const [n,z,a] of [['丁寧形','礼貌',null],['た形','过去','かった'],['ない形','否定','くない'],['なかった','过去否定','くなかった'],['て形','连接','くて'],['副詞形','……地','く'],['ば形','如果……','ければ'],['名詞化','程度、名词','さ'],['そう','看起来……',ii?'さそう':'そう']])row(n,z,x=>a===null?x+'です':st(x)+a);
    }else if(k==='an'){
      for(const [n,z,a] of [['連体形','修饰名词','な'],['丁寧形','礼貌','です'],['た形','过去','だった'],['ない形','否定','じゃない'],['て形','连接','で'],['副詞形','……地','に'],['ば形','如果……','なら']])row(n,z,x=>x+a);
    }
  }
  return T;
}

/* ---------- 注音对齐 ---------- */
const REND={か:'が',き:'ぎ',く:'ぐ',け:'げ',こ:'ご',さ:'ざ',し:'じ',す:'ず',せ:'ぜ',そ:'ぞ',た:'だ',ち:'ぢじ',つ:'づず',て:'で',と:'ど',は:'ばぱ',ひ:'びぴ',ふ:'ぶぷ',へ:'べぺ',ほ:'ぼぽ'};
const kset=new Map();
function readSet(c){
  if(kset.has(c))return kset.get(c);
  const k=D.kanji.get(c),S=new Map();
  if(k){
    const add1=(x,t)=>{if(!x)return;for(const y of [x,...(REND[x[0]]?[...REND[x[0]]].map(z=>z+x.slice(1)):[])]){if(!S.has(y))S.set(y,t);if(/[つちくき]$/.test(y)&&y.length>1&&!S.has(y.slice(0,-1)+'っ'))S.set(y.slice(0,-1)+'っ',t)}};
    for(const x of k.on)add1(x,'音');
    for(const x of k.kun){const [a,b]=x.split('.');add1(a,'训');if(b){add1(a+b,'训');for(let i=1;i<b.length;i++)add1(a+b.slice(0,i),'训');const l=b.slice(-1),g=GOD[l];if(g)add1(a+b.slice(0,-1)+g[1],'训')}}
  }
  kset.set(c,S);return S;
}
function align(s,r){
  if(s===r||!r)return[[s,'']];
  const h=hira(r),C=[...s];
  if(!C.some(isKanji))return[[s,'']];
  let steps=0;
  const rec=(i,j)=>{
    if(steps++>400)return null;
    if(i===C.length)return j===h.length?[]:null;
    const c=C[i];
    if(isKana(c)){if(hira(c)!==h[j])return null;const x=rec(i+1,j+1);return x&&[[c,''],...x]}
    if(isKanji(c)){const S=readSet(c==='々'&&i?C[i-1]:c);for(let l=Math.min(5,h.length-j);l>0;l--){const y=h.slice(j,j+l);const t=S.get(y);if(t){const x=rec(i+1,j+l);if(x)return[[c,y,t],...x]}}return null}
    return null;
  };
  const a=rec(0,0);
  if(a)return a.reduce((o,x)=>{const l=o[o.length-1];if(l&&!l[1]&&!x[1])l[0]+=x[0];else o.push(x);return o},[]);
  /* 按汉字段整段标 */
  const runs=s.match(/[ぁ-ヿ]+|[^ぁ-ヿ]+/g)||[s];
  const re=new RegExp('^'+runs.map(x=>/[ぁ-ヿ]/.test(x)?hira(x).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'):'(.+?)').join('')+'$');
  const m=re.exec(h);if(!m)return[[s,r]];
  let g=1;return runs.map(x=>/[ぁ-ヿ]/.test(x)?[x,'']:[x,m[g++]]);
}

/* ---------- 查词 ---------- */
const PART={は:['提示主题：“……呢、……嘛”，读作 wa','助词'],が:['提示主语；也表示“但是”','助词'],を:['提示动作的对象，读作 o','助词'],に:['时间、地点、对象：“在、到、给”','助词'],で:['动作的场所、手段：“在、用”','助词'],と:['“和、跟”；引用内容','助词'],も:['“也、都”','助词'],の:['“的”','助词'],へ:['方向：“往、向”，读作 e','助词'],から:['“从”；“因为”','助词'],まで:['“到……为止”','助词'],より:['“比”','助词'],や:['“……啦……啦”，列举','助词'],か:['疑问：“吗”','助词'],ね:['“对吧、呢”，求同意','助词'],よ:['“哦、啊”，告诉对方','助词'],な:['感叹：“啊”；动词后表示“别……”','助词'],けど:['“但是、不过”','助词'],だけ:['“只、仅”','助词'],しか:['“只有”，后面接否定','助词'],など:['“……等等”','助词'],って:['“说是、叫做”，口语的引用','助词'],です:['“是”，礼貌的判断','助动词'],だ:['“是”，简体的判断','助动词'],ので:['“因为”，比から柔和','助词'],のに:['“明明……却”','助词'],ます:['动词的礼貌体','助动词'],でした:['“是”的过去，礼貌','助动词'],でしょう:['“……吧”，推测','助动词'],だろう:['“……吧”，推测','助动词'],だった:['“是”的过去','助动词'],ば:['“如果”','助词'],し:['“又……又……”，并列理由','助词'],ても:['“即使”','助词'],たら:['“如果、……之后”','助动词'],ん:['说明语气，「の」的口语','助词']};
const EXTP={n:'名','adj-i':'イ形','adj-na':'ナ形',adv:'副','adv-to':'副',v1:'動2',vs:'動3','vs-i':'動3','vs-s':'動3',vk:'動3',exp:'成句',int:'感',conj:'接',prt:'助',pn:'代',suf:'接尾',pref:'接頭','adj-no':'名','adj-pn':'連体',ctr:'量',aux:'助動','aux-v':'助動','adj-t':'トタル形','n-suf':'接尾','n-pref':'接頭','v1-s':'動2',num:'数',cop:'助動','aux-adj':'助動'};
function loadExt(t){
  D.ext=t.split('\n').map((l,i)=>{const a=l.split('\t');const w=a[0],r=a[1].split(',')[0];
    const x={x:1,id:'x'+i,w,r,ac:'',raw:a[2],zh:a[3],rk:+a[4],alt:a[5]?a[5].split(','):[],lv:0,org:'',note:'',kind:null};
    x.pos=[...new Set(a[2].split(',').map(p=>EXTP[p]||(p.startsWith('v5')?'動1':'')).filter(Boolean))].join('・');
    for(const s of [w,...x.alt])add(D.extBy,s,x);
    if(x.rk<9000){const k=skeleton(r);if(k.length>1)add(D.skel,k,x)}
    return x});
}
function find(s,r){
  const h=r&&hira(r),pick=l=>l&&((h&&(l.find(d=>d.w===s&&hira(d.r)===h)||l.find(d=>hira(d.r).replace(/[〜～]/g,'')===h)))||(!h||!l[0]?l[0]:isKanji(s[0])||s.length>1?l[0]:null));
  const a=pick(D.deckBy.get(s));if(a)return a;
  const k=kata(s);if(k!==s&&s===hira(s)&&s.length>2&&D.deckBy.has(k))return D.deckBy.get(k)[0];
  const e=pick(D.extBy.get(s));if(e)return e;
  if(s.length>1&&[...s].every(isKana)){const l=D.deckR.get(hira(s));if(l)return l.slice().sort((a,b)=>b.lv-a.lv)[0]}
  return null;
}
const nmap=x=>x.names.filter((n,i,a)=>n&&a.indexOf(n)===i).join(' · ');
function lookup(s,r){
  const d=find(s,r);if(d)return{d,form:''};
  let best=null;
  for(const x of deinflect(s)){
    const l=[...(D.deckBy.get(x.base)||[]),...(D.extBy.get(x.base)||[]),...([...x.base].every(isKana)?D.deckR.get(hira(x.base))||[]:[])];
    if(x.kind==='vs'&&/する$/.test(x.base)&&x.base!=='する')l.push(...(D.deckBy.get(x.base.slice(0,-2))||[]),...(D.extBy.get(x.base.slice(0,-2))||[]));
    for(const e of l){if(!kindOf(e).has(x.kind))continue;
      if(r&&isKanji(s[0])&&hira(e.r)[0]!==hira(r)[0]&&x.kind!=='vk')continue;
      const sc=x.names.length*10+(e.x?4+Math.min(5,e.rk/9000):0)-e.lv*.5-(x.base.length*.2);
      if(!best||sc<best.sc)best={d:e,form:nmap(x),sc}}
  }
  return best;
}
const keyOf=d=>d.w+'|'+d.r;
function info(d,form,s,r){
  return{key:keyOf(d),w:d.w,r:d.r,face:[d.w,...d.alt].find(x=>[...x].some(isKanji))||d.w,ruby:align(d.w,d.r),ac:d.ac,pos:posName(d),zh:d.zh,lv:d.lv,alt:d.alt,org:d.org,note:d.note,form:form||'',s:s||d.w,id:d.x?-1:d.id,...(d.x||!D.jd?{}:{eg:D.jd[d.id]?.[0]||'',jg:D.jd[d.id]?.[1]||''}),type:howToType(d.r.replace(/[〜～]/g,'')),sr:s?align(s,r||''):null};
}
function posName(d){
  const p=d.pos;if(!p)return'';
  return p.split(/[・,]/).map(x=>{x=x.replace(/[⓪①②③④⑤⑥⑦⑧⑨⑩⑪⑫+]/g,'');
    const m=/^(自他|自|他)?動([123])$/.exec(x);
    if(m)return({自:'自动词',他:'他动词',自他:'自他动词'}[m[1]]||'动词')+' '+({1:'五段',2:'一段',3:'サ变'}[m[2]]);
    return{名:'名词',イ形:'い形容词',ナ形:'な形容词',副:'副词',接:'接续词',代:'代词',感:'感叹词',接尾:'后缀',接頭:'前缀',造:'构词成分',連語:'词组',成句:'惯用句',連体:'连体词',量:'量词',助:'助词',助動:'助动词',補動:'补助动词',補形:'补助形容词',トタル形:'トタル形容词',数:'数词'}[x]||x}).filter((x,i,a)=>x&&a.indexOf(x)===i).join('・');
}
/* 这个词是靠什么打出来的：cn=借了中文，ok=按读音一字不差，空=有改错或联想 */
const byHow=sl=>sl.some(x=>(x.k==='py'||x.k==='mean')&&[...x.s].some(isKanji))?'cn':sl.every(x=>x.k==='ro'&&!x.pen)?'ok':'';
/* 一个候选里包含哪些词（释义条用） */
function words(seg){
  const out=[];let i=0;
  while(i<seg.length){
    let hit=null,n=1;
    if(seg.length===1||!(FUNC.has(seg[i].p)&&PART[seg[i].s])){
      for(let j=Math.min(seg.length,i+6);j>i;j--){
        const sl=seg.slice(i,j),s=sl.map(x=>x.s).join(''),r=sl.map(x=>x.r).join('');
        if(j>i+1&&(sl.slice(1).every(x=>x.p==='助')&&!/[てで]$/.test(s)))continue;
        if(j>i+1&&sl.slice(1).some(x=>!FUNC.has(x.p)&&x.p!=='動'&&x.p!=='形')&&!find(s,r))continue;
        const f=lookup(s,r);if(f){hit={...f,s,r};n=j-i;break}
      }
    }
    if(hit)out.push({...info(hit.d,hit.form,hit.s,hit.r),by:byHow(seg.slice(i,i+n))});
    else{const g=seg[i],p=PART[g.s];out.push(p?{key:'',w:g.s,r:g.r,ruby:[[g.s,'']],zh:p[0],pos:p[1],s:g.s,part:1}:{key:'',w:g.s,r:g.r,ruby:align(g.s,g.r),zh:'',pos:'',s:g.s,type:howToType(g.r)})}
    i+=n;
  }
  return out;
}
/* 没有读音的一段日语（选中的文字） */
function analyze(text){
  const out=[];let i=0;text=text.slice(0,60);
  while(i<text.length){
    if(!isKanji(text[i])&&!isKana(text[i])){i++;continue}
    let hit=null,n=1;
    for(let l=Math.min(12,text.length-i);l>0;l--){const s=text.slice(i,i+l);if(/[^\u3041-\u30ff\u4e00-\u9fff々]/.test(s))continue;if(PART[s]&&l<3){hit={part:s};n=l;break}const f=lookup(s);if(f&&(l>1||isKanji(s))){hit={...f,s};n=l;break}}
    if(hit)out.push(hit.part?{key:'',w:hit.part,r:'',ruby:[[hit.part,'']],zh:PART[hit.part][0],pos:PART[hit.part][1],s:hit.part,part:1}:info(hit.d,hit.form,hit.s,!hit.form&&(hit.s===hit.d.w||(hit.d.alt||[]).includes(hit.s))?hit.d.r:undefined));
    i+=n;
  }
  return out;
}

/* 选词用：把一段现成的日语切成词。按写法反查词典，再用连接成本找最顺的切法，读音也就跟着对了 */
function surfIndex(){
  const m=D.SX=new Map();
  for(let i=0;i<D.R.length;i++){const v=D.RV[i];
    if(typeof v!=='string'){for(const e of v)add1(m,e.s,i);continue}
    const r=D.R[i];for(let a=0;a<v.length;){let b=v.indexOf('\t',a);if(b<0)b=v.length;const t=v.slice(a,v.indexOf(',',a));add1(m,t===''?r:t==='^'?kata(r):t,i);a=b+1}}
}
const add1=(m,k,i)=>{const o=m.get(k);if(o===undefined)m.set(k,i);else if(typeof o==='number'){if(o!==i)m.set(k,[o,i])}else if(o[o.length-1]!==i)o.push(i)};
const KIND=c=>/[0-9０-９]/.test(c)?1:/[a-zA-Zａ-ｚＡ-Ｚ]/.test(c)?2:/[ァ-ヺー]/.test(c)?3:/\s/.test(c)?4:isKana(c)?5:isKanji(c)?6:7;
function cut(t){
  if(!D.SX)surfIndex();const n=t.length;if(!n)return[];const E=[],P=D.pos[D.noun];
  for(let p=0;p<n;p++){
    const L=E[p]=[];
    for(let q=p+1;q<=Math.min(n,p+14);q++){const s=t.slice(p,q),x=D.SX.get(s);if(x===undefined)continue;for(const i of typeof x==='number'?[x]:x)for(const e of entriesAt(i))if(e.s===s){const o=D.pos[e.p];L.push({s,r:e.r,p:e.p,L:o[0],R:o[1],c:e.c,q,k:'ro'})}}
    const k=KIND(t[p]);let q=p+1;if(k<5)while(q<n&&KIND(t[q])===k)q++;L.push({s:t.slice(p,q),r:'',p:D.noun,L:P[0],R:P[1],c:k<5?4000+(k===3?3000:0):k===7?1000:13000,q,k:'raw'});
  }
  const b=nbest(n,E,jconn,D.bosR,D.eosL,1,1)[0];if(!b)return[{s:t}];
  const seg=b.path.map(e=>({s:e.s,r:e.k==='raw'?'':e.r,p:e.k==='raw'?'':D.pos[e.p]?.[2]||'',k:e.k}));
  const out=[];let a=0;
  for(const w of words(seg)){let z=a,l=0;while(z<seg.length&&l<w.s.length)l+=seg[z++].s.length;const g=seg.slice(a,z);let r=g.every(x=>x.r)?g.map(x=>x.r).join(''):'';a=z;
    const dk=g.length>1&&D.deckBy.get(w.s);if(dk&&!dk.some(d=>hira(d.r)===hira(r)))r=hira(dk[0].r);
    /* 「連絡してください」拆成「連絡」和「してください」，方便只挑名词 */
    if(g.length>1&&/^[しすさせ]/.test(g[1].s)&&g[1].p!=='助'&&isKanji(g[0].s[0])&&D.deckBy.has(g[0].s)&&/する$/.test(w.w+(w.form?'する':''))&&!/[ぁ-ん]$/.test(g[0].s)){out.push({s:g[0].s,ruby:align(g[0].s,g[0].r),seg:[g[0]]},{s:g.slice(1).map(x=>x.s).join(''),ruby:null,seg:g.slice(1)});continue}
    out.push({s:w.s,ruby:r&&/[\u4e00-\u9fff々]/.test(w.s)?align(w.s,r):null,seg:g})}
  return out;
}

/* ---------- 中文 ---------- */
function loadZh(t,t2,tq){
  const L=t.split('\n');D.ZK=new Array(L.length);D.ZV=new Array(L.length);D.zc=new Map();
  L.forEach((l,i)=>{const a=l.indexOf('\t');D.ZK[i]=l.slice(0,a);D.ZV[i]=l.slice(a+1)});
  D.zt={lo:0,hi:L.length,n:0,i:-1,ch:null};
  D.zq=new Map();(tq||'').split('\n').forEach((l,i)=>l.split(' ').forEach(w=>D.zq.set(w,ZQ/(1<<i))));
  D.z2=new Map();if(t2)for(const l of t2.split('\n')){const a=l.indexOf('\t');D.z2.set(l.slice(0,a),l.slice(a+1))}
}
const add0=(m,k,v)=>{const a=m.get(k);if(a)a.push(v);else m.set(k,[v])};
const zhAt=i=>{let v=D.ZV[i];if(typeof v==='string')v=D.ZV[i]=v.split(' ').map(x=>{const m=/^(\D[^0-9a-z]*)([0-9a-z]+)$/.exec(x);return{s:m[1],c:p36(m[2])}});return v};
/* 前一个词后面常接哪些词：接得上的便宜，接不上的贵一点 */
const z2At=w=>{const v=D.z2.get(w);if(typeof v!=='string')return v;const m=new Map(),re=/([^0-9a-zA-Z]+)([0-9a-zA-Z])/g;let x;while(x=re.exec(v))m.set(x[1],x[2]<'['&&x[2]>'@'?(x[2].charCodeAt(0)-64)*8:-p36(x[2])*8);m.no=p36(v[0])*4;D.z2.set(w,m);return m};
const zconn=(r,l)=>{if(!r||!l)return 0;if(r==='^')return ZTAIL.has(l)?170:0;const m=z2At(r);return m?m.get(l)??m.no:30};
const ZTAIL=new Set('的了着过吗呢吧啊嘛么们得地哦呀啦呗'); /* 不会放在一句话开头的字 */
/* 代价：少打一个音节的字母、常用句只打首字母时减多少 */
const AB=64,ZQ=110;
/* 音节树：用到哪一支才展开哪一支。n 是前缀长度，i 是刚好拼到这里的那一条 */
function zkids(t){
  if(t.ch)return t.ch;
  const A=D.ZK,o=t.ch=new Map();let i=t.lo;if(t.n&&i<t.hi&&A[i].length===t.n)i++;
  while(i<t.hi){
    const k=A[i],b=t.n?t.n+1:0,e=k.indexOf("'",b),y=e<0?k.slice(b):k.slice(b,e),np=k.slice(0,b+y.length);
    let j=i,lo=i,hi=t.hi;const own=k.length===np.length;
    /* np 自己，再加上 np' 开头的；中间可能夹着别的音节（xi、xi'an、xia），按撇号排在字母前面，所以是连着的 */
    const end=np+"(";{let x=lo,y2=hi;while(x<y2){const m=(x+y2)>>1;if(A[m]<end)x=m+1;else y2=m}j=x}
    const n={lo:i,hi:j,n:np.length,i:own?i:-1,ch:null};
    add0(o,y[0],[y,n]);i=j;
  }
  return o;
}
const FZ=[['zh','z'],['ch','c'],['sh','s']],FZE=[['ang','an'],['eng','en'],['ing','in']];
function pyAlts(y){
  const f=D.fuzzy;if(!f.on)return[[y,0]];
  let o=[y];
  for(const [a,b] of FZ)o=o.flatMap(x=>x.startsWith(a)?[x,b+x.slice(2)]:x[0]===b&&x[1]!=='h'?[x,a+x.slice(1)]:[x]);
  o=o.flatMap(x=>x[0]==='l'?[x,'n'+x.slice(1)]:x[0]==='n'&&x.length>1?[x,'l'+x.slice(1)]:[x]);
  for(const [a,b] of FZE)o=o.flatMap(x=>x.endsWith(a)?[x,x.slice(0,-1)]:x.endsWith(b)?[x,x+'g']:[x]);
  return o.filter(x=>PY.has(x)).map((x,i)=>[x,x===y?0:60]);
}
const T9L={2:'abc',3:'def',4:'ghi',5:'jkl',6:'mno',7:'pqrs',8:'tuv',9:'wxyz'};
/* 每个音节可以怎么打：全拼、只打声母的第一个字母。[要对上的字母, 代价, 是不是缩写, 显示用] */
function zforms(y,t9){
  const C=t9?D.zf9||(D.zf9=new Map()):D.fuzzy.on?D.zf1||(D.zf1=new Map()):D.zf0||(D.zf0=new Map());let o=C.get(y);if(o)return o;
  const cv=x=>t9?[...x].map(KEY9).join(''):x,ab=t9?95:AB;
  o=pyAlts(y).filter(([x])=>!t9||x===y).map(([x,c])=>[cv(x),c,0,x]);
  if(y.length>1){const v=/^[aoe]/.test(y)?70:0;if(/^[zcs]h/.test(y))o.push([cv(y.slice(0,2)),ab-12,1,y.slice(0,2)]);o.push([cv(y[0]),ab+v,1,y[0]])}
  C.set(y,o);return o;
}

/* 九键点选过读音以后，前面是字母、后面还是数字：字母要一样，数字要在那个键上。f 是数字串，w 是对应的字母 */
const t9ok=(s,q,f,w)=>{for(let i=0;i<f.length&&q+i<s.length;i++){const c=s[q+i];if(c==="'")return i===f.length;if(c>='a'?c!==w[i]:c!==f[i])return false}return true};
function zhEdges(s,p,t9,E,add){
  const n=s.length,mix=t9&&/[a-z]/.test(s.slice(p)),by=new Map(),put=(q,e)=>{const l=by.get(q);if(l)l.push(e);else by.set(q,[e])};
  const emit=(t,q,pen,u,ab,x,m)=>{const v=zhAt(t.i);for(let i=0;i<v.length&&i<m;i++)put(q+(x?.5:0),{s:v[i].s,c:v[i].c+pen-zb(v[i].s)-(ab?(D.zq.get(v[i].s)||0)*ab/[...v[i].s].length:0),q,L:v[i].s,R:v[i].s,u,...(ab?{ab:1}:{}),...(x?{more:1}:{})})};
  (function go(t,q,pen,u,d,ab){
    if(t.i>=0)emit(t,q,pen,u,ab,0,ab?p?6:24:p?12:90);
    if(q>=n||d>7)return;
    const ch=s[q],K=zkids(t),rest=s.slice(q),tail=rest.length<7&&!rest.includes("'");
    for(const l of t9?T9L[ch]||ch:D.fuzzy.on&&(ch==='l'||ch==='n')?'ln':ch)for(const [y,k] of K.get(l)||[]){
      const U=u?u+"'":'';
      for(const [f,c,a,sh] of zforms(y,t9)){
        if(mix&&!t9ok(s,q,f,a?sh:y))continue;
        if(s.startsWith(f,q)||mix&&q+f.length<=n&&!s.slice(q,q+f.length).includes("'")){const e=q+f.length;if(!(a&&e>=n))go(k,s[e]==="'"?e+1:e,pen+c,U+sh,d+1,ab+a)}
        /* 最后一个音节还没打完；没缩写的时候，再猜后面一个字 */
        if(!a&&tail&&f.length>=rest.length&&(mix||f.startsWith(rest))){
          const g=f.length-rest.length,w=U+(t9?y.slice(0,rest.length):rest),m=ab?p?4:20:d?2:3;
          if(g&&k.i>=0)emit(k,n,pen+c+90+g*6,w,ab,1,m);
          if(!ab)for(const l2 of zkids(k).values())for(const [y2,k2] of l2)if(k2.i>=0)emit(k2,n,pen+c+160+(g?0:60)+(g+1+y2.length)*6,w,0,1,d?2:3);
        }
      }
    }
  })(D.zt,p,0,'',0,0);
  for(const [q,l] of by){l.sort((a,b)=>a.c-b.c);const S=new Set(),m=q%1?p?6:30:p?14:120;let k=0;for(const e of l){if(S.has(e.s))continue;S.add(e.s);add(e);if(++k>=m)break}}
}
function zhConvert(raw){
  const s=raw.toLowerCase(),n=s.length;if(!n||!D.ZK.length)return{pre:raw,c:[]};
  const UW=uwOf('zh'),t9=/[2-9]/.test(s)&&/^[2-9a-z']+$/.test(s),E=Array.from({length:n},()=>[]);
  for(let p=0;p<n;p++){
    if(s[p]==="'"){E[p].push({s:'',c:0,q:p+1,L:'',R:'',u:''});continue}
    zhEdges(s,p,t9,E,e=>{if(!p&&e.q===n)e.L='';E[p].push(e)});
    for(const w of UW)for(const [q,ab] of uwMatch(s,p,w.r,t9))if(ab<2&&(!ab||!t9))E[p].push({s:w.t,c:Math.max(60,240-20*w.n)+(ab?50*w.r.length:0),q,L:w.t,R:w.t,u:w.r.join("'")});
    if(!t9)for(const [t,q,lv,all] of enAt(raw,s,p,'zh'))E[p].push({s:t,c:(lv<0?q-p>2?300:430:all?720:lv?600+(q-p<5?80:0):q-p>3?430:q-p>2?460:640)-Math.min(150,60*hz('zh',t)),q,L:'',R:'',u:s.slice(p,q),en:1});
    E[p].push({s:s[p],c:1100,q:p+1,L:'',R:'',u:s[p],rawc:1});
  }
  const nb=nbest(n,E,zconn,'^','',30,8,60),c=[],seen=new Set();
  const put=(path,q)=>{const t=path.map(e=>e.s).join('');if(!t||seen.has(t))return;seen.add(t);c.push({t,q,seg:path.map(e=>({s:e.s,r:e.u||''})),tag:''})};
  const rem=D.raw.get('z:'+s);if(rem)put([{s:rem.t,u:s}],n);
  const mine=[[],[],[]];for(const w of UW){const m=uwMatch(s,0,w.r,t9).filter(x=>x[0]===n).sort((a,b)=>a[1]-b[1])[0];if(m)mine[m[1]].push([{s:w.t,u:w.r.join("'")}])}
  const ns=nb.filter(x=>x.path.length===1||!x.path.some(e=>e.rawc)),lit=t9||ns[0]&&ns[0].path.some(e=>e.en)&&ns[0].path.length>1?'':literal(raw,s),whole=ns[0]&&ns[0].path.every(e=>!e.ab&&e.u.split("'").every(y=>PY.has(y)));
  mine[0].forEach(x=>put(x,n));
  /* 整句都是猜的时候，自己记住的词排前面 */
  if(!lit&&ns[0]&&ns[0].path.length>1&&ns[0].path.some(e=>e.ab))mine[1].slice(0,2).forEach(x=>put(x,n));
  if(lit&&!whole&&(n>2||raw!==s||hz('zh',lit)||/^(ok|pc|tv|ai|qq)$/.test(s))&&!(ns[0]&&raw===s&&zb(ns[0].path[0].s)&&ns[0].path.length===1&&!hz('zh',lit)))put([{s:lit,u:''}],n);else if(ns[0])put(ns[0].path,n);
  mine[1].slice(0,3).forEach(x=>put(x,n));
  ns.slice(0,2).forEach(x=>put(x.path,n));mine[2].slice(0,2).forEach(x=>put(x,n));if(lit)put([{s:lit,u:''}],n);
  ns.forEach(x=>put(x.path,n));
  if(!c.length&&nb[0])put(nb[0].path,n);
  if(nb[0]&&nb[0].path.length>1)put([nb[0].path[0]],nb[0].path[0].q);
  const cnt={};for(const e of E[0].filter(e=>!e.rawc&&e.q<n).sort((a,b)=>b.q-a.q||a.c-b.c)){cnt[e.q]=(cnt[e.q]||0)+1;if(cnt[e.q]<=60)put([e],e.q);if(c.length>150)break}
  const pre=nb[0]?nb[0].path.map(e=>e.u).filter(Boolean).join("'"):raw;
  if(t9&&MX.t9.has(s)&&c.length){const t=MX.t9.get(s),i=c.findIndex(x=>x.t===t);if(i<0||i>3){if(i>0)c.splice(i,1);c.splice(hz('zh',t)?0:Math.min(3,c.length),0,{t,q:n,seg:[{s:t,r:''}],tag:''})}}
  return{pre,c,f:nb[0]?nb[0].c:1e9,en:!!(ns[0]&&ns[0].path.some(e=>e.en))};
}
const zb=s=>{const h=D.hist.get('z|'+s);return h?Math.min(130,45+25*h):0};

/* ---------- 自己的词 ----------
   词典里没有、但自己拼出来过的词（欧坤、人名、昵称）。
   uw：'语言|词' → {r:[每个音节], o:当时打的字母, n:用过几次}。n 不到 1 的还在观察，不拿出来用。 */
const KEY9=c=>'22233344455566677778889999'[c.charCodeAt(0)-97]||c;
const charPY=()=>{if(!D.cp){D.cp=new Map();for(let i=0;i<D.ZK.length;i++)if(!D.ZK[i].includes("'"))for(const e of zhAt(i))if([...e.s].length===1){const l=D.cp.get(e.s)||[];l.push([e.c,D.ZK[i]]);D.cp.set(e.s,l)}for(const l of D.cp.values())l.sort((a,b)=>a[0]-b[0])}return D.cp};
/* 一段候选里每个字的完整拼音。只打了首字母的，按字补全 */
function fullPY(seg){
  const out=[];for(const g of seg){const cs=[...g.s];let r=String(g.r||'').split("'").filter(Boolean);
    /* 整词是用首字母选的：按词典里的读音补全（萝卜 l'b → luo'bo） */
    if(cs.length>1&&!(r.length===cs.length&&r.every(y=>PY.has(y))))for(let i=0,h=r[0]||'';i<D.ZK.length;i++){const k=D.ZK[i];if(k.startsWith(h)&&k.split("'").length===cs.length&&zhAt(i).some(e=>e.s===g.s)){r=k.split("'");break}}
    for(let i=0;i<cs.length;i++){const l=(charPY().get(cs[i])||[]).map(x=>x[1]),h=r.length<=cs.length?r[i]||'':'';const y=PY.has(h)&&l.includes(h)?h:l.find(x=>x.startsWith(h))||l[0];if(!y)return null;out.push(y)}}
  return out;
}
/* 从 p 开始能不能对上：0 全拼，1 首字母或只打了一半，2 还没打完 */
function uwMatch(s,p,r,t9){
  const n=s.length,out=[],cv=y=>t9?[...y].map(KEY9).join(''):y;if(t9&&/[a-z]/.test(s))return out;
  (function go(q,i,ab){
    while(s[q]==="'")q++;
    if(i===r.length){out.push([q,ab?1:0]);return}
    if(q>=n){if(!ab&&i>0)out.push([n,2]);return}
    const y=cv(r[i]);if(s.startsWith(y,q))go(q+y.length,i+1,ab);
    const rest=s.slice(q);if(rest.length<y.length&&y.startsWith(rest)&&i===r.length-1)out.push([n,1]);
    for(const h of /^[zcs]h/.test(r[i])?[y.slice(0,2),y[0]]:[y[0]])if(h!==y&&s.startsWith(h,q))go(q+h.length,i+1,1);
  })(p,0,0);
  return out;
}
const uwOf=L=>{const o=[];for(const [k,v] of D.uw)if(v&&v.n>=1&&k.startsWith(L+'|'))o.push({t:k.slice(L.length+1),...v});return o.sort((a,b)=>b.n-a.n)};
/* 选完字以后来问：这是不是一个要记下来的新词。返回 [键, 值] 或 null */
function learnWord({L,raw,t,seg,multi,half}){
  const k=L+'|'+t,old=D.uw.get(k),len=[...t].length,give=v=>{D.uw.set(k,v);return[k,v]};
  if(old)return give({...old,n:Math.min(99,Math.floor(old.n*2)/2+(half?.5:1))});
  if(L==='en')return/^[a-z][a-z'-]{2,}$/i.test(t)&&!D.enSet?.has(t.toLowerCase())?!D.enK?.has(t.toLowerCase())?give({r:[],o:t.toLowerCase(),n:D.enL&&enCheck(t)?.l.length?-1:.5}):null:null;
  if(len<2||len>8||/[\s0-9]/.test(t))return null;
  if(L==='zh'){
    if(!multi&&seg.length<2)return null;if(!/^\p{Script=Han}+$/u.test(t))return null;
    const r=fullPY(seg);if(!r||r.length!==len)return null;
    const key=r.join("'"),i=lower(D.ZK,key,0,D.ZK.length);if(D.ZK[i]===key&&zhAt(i).some(e=>e.s===t))return null;
    return give({r,o:r.join(''),n:half?.5:1});
  }
  const r=seg.map(g=>g.r).join('');if(!r||/[a-z]/i.test(r+t))return null;
  if(!multi&&!(seg.length===1&&t===kata(r)&&len>2))return null;
  if(findLex(r,t))return null;
  return give({r:[r],o:raw.toLowerCase(),n:half?.5:1});
}

/* 中文词 → 日语说法 */
function buildZ2J(){
  for(const d of D.deck){
    for(let t of d.zh.replace(/（[^）]*）/g,'').split(/[；，、,;／/]/)){t=t.replace(/[…。！？“”]/g,'').trim();if(!t||t.length>6)continue;add0(D.z2j,t,d);if(/[的地]$/.test(t)&&t.length>2)add0(D.z2j,t.slice(0,-1),d)}
  }
  for(const l of D.z2j.values())l.sort((a,b)=>b.lv-a.lv);
}
function zhToJa(t){
  let l=D.z2j.get(t);if(!l&&t.length>2)l=D.z2j.get(t.replace(/[了的地着过]$/,''));if(!l)return[];
  const pr=l.map(d=>{const gl=d.zh.replace(/（[^）]*）/g,'').split(/[；，、]/).map(x=>x.replace(/的$/,''));const i=gl.indexOf(t.replace(/的$/,''));return[(i<0?3:i)*1.5-d.lv+(simp(d.w)===t||d.alt.some(a=>simp(a)===t)?-2:0),d]}).sort((a,b)=>a[0]-b[0]);
  return[...new Set(pr.map(x=>x[1]))].slice(0,6).map(d=>info(d));
}

/* 一句中文里有哪些词能对上日语。整词对不上就从长到短拆开找。返回 [最值得看的是第几个, 词…] */
function zhWords(ss){
  const w=[],n=[];const add=(d,l)=>{if(d&&!w.some(x=>x.key===d.key)){w.push(d);n.push(l)}};
  for(const t of ss){const y=zhToJa(t);if(y[0]){add(y[0],t.length);continue}
    for(let i=0;i<t.length;){let k=1;for(let l=Math.min(6,t.length-i);l>0;l--){const z=l<t.length?zhToJa(t.slice(i,i+l)):[];if(z[0]){add(z[0],l);k=l;break}}i+=k}}
  return{w,i:n.indexOf(Math.max(...n))};
}

/* ---------- 英文 ---------- */
/* 直接想打英文的时候：ok → OK，line → LINE */
const LIT={ok:'OK',line:'LINE',pc:'PC',cd:'CD',dvd:'DVD',tv:'TV',ai:'AI',app:'App',vip:'VIP',usb:'USB',wifi:'Wi-Fi',pdf:'PDF',sns:'SNS',dm:'DM',qq:'QQ',iphone:'iPhone',id:'ID',url:'URL',ng:'NG',atm:'ATM',ic:'IC',jlpt:'JLPT',youtube:'YouTube',bgm:'BGM',cm:'CM',dj:'DJ',ps:'PS',kfc:'KFC',nhk:'NHK',jr:'JR',gpt:'GPT',claude:'Claude',instagram:'Instagram',twitter:'Twitter',email:'email'};
const MX={en:new Map(),zh:new Map(),ja:new Map(),t9:new Map()};
/* 中文、日语里夹着打的英文。第一行两边都用，第二行只给中文（bzhan → B站），第三行只给日语。同一个词可以有几种写法，先写的排前面 */
function loadMx(t){
  t.split('\n').forEach((l,i)=>{const m=[MX.en,MX.zh,MX.ja][i];for(const w of l.split(' ')){if(!w)continue;const e=w.indexOf('='),v=(e<0?w:w.slice(e+1)).replace(/_/g,' '),k=(e<0?w:w.slice(0,e)).toLowerCase();add0(m,k,v);if(!i&&!LIT[k])LIT[k]=v}});
  for(const m of[MX.en,MX.zh])for(const [k,v] of m)if(k.length>2){const d=[...k].map(KEY9).join('');if(!MX.t9.has(d))MX.t9.set(d,v[0])}
}
/* 能不能当拼音、当假名从头拼到尾（women、make）。这样的英文夹在句子里要让着点 */
const pyAll=(()=>{const M=new Map();return s=>{let v=M.get(s);if(v===undefined){const ok=[1];for(let i=1;i<=s.length;i++)for(let l=1;l<7&&l<=i&&!ok[i];l++)if(ok[i-l]&&PY.has(s.slice(i-l,i)))ok[i]=1;if(M.size>4e3)M.clear();M.set(s,v=!!ok[s.length])}return v}})();
/* 读成假名是小写开头的（line → ぃね），没有人会那样打 */
const kanaAll=k=>{const h=plainKana(k);return!/[a-z]/.test(h)&&!/^[ぁぃぅぇぉゃゅょっ]/.test(h)};
/* 从 p 开始是哪些英文：[写法, 到哪儿, 常见程度（0 名单里的，1 一般的词）, 能不能拼成别的] */
function enAt(raw,s,p,L){
  const o=[],up=/^[A-Z]{2,}/.exec(raw.slice(p));if(up&&!(p&&/[A-Z]/.test(raw[p-1])))o.push([up[0],p+up[0].length,-1,0]);
  if(p&&/[A-Z]/.test(raw[p-1]))return o;
  for(let q=Math.min(s.length,p+16);q>p+1;q--){
    const k=s.slice(p,q),v=MX.en.get(k)||MX[L].get(k),n=q-p,all=L==='zh'?pyAll(k):kanaAll(k),cap=/[A-Z]/.test(raw.slice(p,q));
    if(v)o.push([cap?raw.slice(p,q):v[0],q,cap?-1:0,all&&MX.en.has(k)?1:0]);
    else if(n>3&&!all&&(cap||(D.enK?.get(k)??1e9)<7000))o.push([cap?raw.slice(p,q):k,q,1,0]);
  }
  return o;
}
const hz=(L,t)=>D.hist.get((L==='zh'?'z|':'')+t)||0;
const literal=(raw,s)=>raw!==s&&/^[A-Za-z]{2,}$/.test(raw)?raw:LIT[s]||(s.length>2&&D.enSet?.has(s)?s:'');
/* 整串就是一个英文词（或者看着像）的时候：别的写法、接着可能是什么，插到候选里。r.c 已经排好 */
function enMore(raw,r,L){
  const s=raw.toLowerCase(),n=s.length;if(n<2||!/^[a-z]+$/.test(s))return r;
  const c=r.c,all=L==='zh'?pyAll(s):kanaAll(s),w=[...(MX.en.get(s)||[])],known=w.length||n>2&&D.enSet?.has(s);
  if(raw!==s)w.unshift(raw);
  if(known){const C=!w.length||w.includes(s);for(const x of[s,C?s[0].toUpperCase()+s.slice(1):s])if(!w.includes(x))w.push(x)}
  const put=(t,at,q,more)=>{const i=c.findIndex(x=>x.t===t);if(i>=0){if(i<=at)return i;c.splice(i,1)}const k=Math.min(at,c.length);c.splice(k,0,{t,q:n,seg:[{s:t,r:t,p:'名',k:'en'}],tag:more?'more':''});return k};
  const has=i=>c[i]&&w.includes(c[i].t);
  if(known){
    /* 拼不成别的：紧跟着放；拼得成的（can、make）只在后面放一个，除非已经选过它 */
    const mine=w.filter(t=>hz(L,t)).sort((a,b)=>hz(L,b)-hz(L,a))[0];
    if(mine)put(mine,c[0]&&hz(L,c[0].t)>hz(L,mine)?1:0);
    if(!all){let i=0;while(i<3&&!has(i))i++;let at=i<3?i:n>2?0:1;for(const t of w.slice(0,3))at=put(t,at)+1}
    else if(n>2){const i=L==='zh'?2:c[0]&&c[0].seg.length===1&&c[0].seg[0].k==='ro'&&!D.pos[0]?.x&&findLex(r.kana||'',c[0].t)?4:2;put(w[0],i);if(w[1])put(w[1],i+5)}
  }
  /* 还没打完：repor → report */
  if(n>3&&!all&&D.en){let k=0,at=known?3:/[a-z]/.test(L==='zh'?'':r.kana||'')||!r.ok&&L==='ja'?1:2;for(const x of D.en)if(x.length>n&&x.startsWith(s)&&/^[a-z]+$/.test(x)&&!(known&&/^(e?s|e?d|ing|ly|e?r)$/.test(x.slice(n)))){put(raw!==s&&raw[0]!==s[0]?x[0].toUpperCase()+x.slice(1):MX.en.get(x)?.[0]||x,at++,n,1);if(++k>(known?0:1))break}}
  /* 什么词都不是：原样的字母放在第二排，缩写、网名、型号都能打出来 */
  if(!all&&n<9){put(raw,7);if(n<6)put(s.toUpperCase(),8)}
  return r;
}
/* 打出来的原样永远排第一。后面是接着可能要打的词和猜的正确拼法，放在一起按「多常用、差多少」排 */
const ENF={s:'复数',3:'第三人称单数',p:'过去式',d:'过去分词',i:'进行时',r:'比较级',t:'最高级'};
const ENC={"can't":'can not　不能',"won't":'will not　不会，不愿意',"let's":'let us　我们……吧',"ain't":'is not　不是（很随便的说法）',"i'm":'I am　我是',"o'clock":'……点钟','is':'be 的现在式　是','are':'be 的现在式　是','am':'be 的现在式　是',"it's":'it is　这是，它是'};
const ENT=[["n't",'not　不'],["'re",'are　是'],["'ve",'have　已经'],["'ll",'will　会，将'],["'d",'would / had'],["'s",'is / has，或者表示「……的」']];
const IMC={im:"I'm",wich:"which",wat:"what",ive:"I've",id:"I'd",ill:"I'll",dont:"don't",cant:"can't",wont:"won't",didnt:"didn't",doesnt:"doesn't",isnt:"isn't",wasnt:"wasn't",arent:"aren't",werent:"weren't",couldnt:"couldn't",wouldnt:"wouldn't",shouldnt:"shouldn't",havent:"haven't",hasnt:"hasn't",hadnt:"hadn't",youre:"you're",theyre:"they're",thats:"that's",whats:"what's",lets:"let's",hes:"he's",shes:"she's",youll:"you'll",youve:"you've",theres:"there's",alot:'a lot',aswell:'as well',eachother:'each other',everytime:'every time',infact:'in fact',inspite:'in spite'};
/* 规则变化，和 tools/en_build.py 的 reg 一样 */
function enReg(w){
  const cy=/[^aeiou]y$/.test(w),b=w.slice(0,-1),s=/(s|x|z|ch|sh|[^aeiou]o)$/.test(w)?w+'es':cy?b+'ies':w+'s',st=w.endsWith('e')?b:/^[^aeiou]*[aeiou][bdgklmnprt]$/.test(w)&&w.length>2?w+w.slice(-1):w,ed=cy?b+'ied':st+'ed',ing=(/(ee|ye|oe)$/.test(w)?w:w.endsWith('ie')?w.slice(0,-2)+'y':st)+'ing',er=cy?b+'ier':st+'er';
  return{s,3:s,p:ed,d:ed,i:ing,r:er,t:er.slice(0,-1)+'st'};
}
function loadEn(en,ew,jd,nx){
  D.en=en.split('\n');D.enSet=new Set(D.en);D.ew=ew.split('\n');D.ewI=new Map();D.enI=new Map();D.enL=[];D.enK=new Map();
  D.en.forEach((w,i)=>{if(!D.enK.has(w)){D.enK.set(w,i);D.enL.push([w,Math.log(i+30)])}});
  D.ew.forEach((l,i)=>{
    const f=l.split('\t'),w=f[0],lo=w.toLowerCase();D.ewI.set(lo,i);if(!D.enK.has(lo)){const r=22e3+i*.6;D.enK.set(lo,r);D.enL.push([lo,Math.log(r)])}
    if(f[5]){let g=null;for(const x of f[5].split(' ')){const y=x.slice(1)||(g=g||enReg(w))[x[0]];if(y===w)continue;const o=D.enI.get(y);if(!o)D.enI.set(y,[lo,x[0]]);else if(o[0]===lo&&!o[1].includes(x[0]))o[1]+=x[0]}}
  });
  for(const[k,v]of[['is','3'],['are','3'],['am','3'],['was','p'],['were','p'],['been','d'],['has','3'],['had','pd'],['does','3']])D.enI.set(k,[{has:'have',had:'have',does:'do'}[k]||'be',v]);
  for(const[w,[l]]of D.enI)if(!D.enK.has(w))D.enK.set(w,(D.enK.get(l)||2e4)+9e3);
  /* 日语词 ↔ 英语：词库里每个日语词带着英语说法，倒过来就能从英语找日语 */
  D.jd=jd.split('\n').map(l=>l.split('\t'));D.g2j=new Map();
  D.deck.forEach((d,n)=>{const e=D.jd[d.id];if(!e||!e[0])return;let k=0;e[0].split(';').forEach((g,i)=>g.split(',').forEach((t,j)=>{t=t.trim().toLowerCase().replace(/^(to|a|an|the|to be) /,'');if(!t)return;const l=D.g2j.get(t)||D.g2j.set(t,[]).get(t);l.push([k++*1.2+i*2-d.lv*.45,n])}))});
  for(const l of D.g2j.values())l.sort((a,b)=>a[0]-b[0]);
  D.nx=new Map(nx.split('\n').map(l=>{const i=l.indexOf('\t');return[l.slice(0,i),l.slice(i+1).split(' ')]}));
}
const EKEY=(()=>{const m={},R=['qwertyuiop','asdfghjkl','zxcvbnm'];R.forEach((r,y)=>[...r].forEach((c,x)=>m[c]=[x+y*.5,y]));return m})();
const eNear=(a,b)=>{const p=EKEY[a],q=EKEY[b];return p&&q&&Math.abs(p[0]-q[0])<=1.1&&Math.abs(p[1]-q[1])<=1};
const ESIM=new Set(['ck','cs','sz','gj','mn','bv','lr','fv','dt','iy','sx','uw'].flatMap(x=>[x,x[1]+x[0]])),EV=/[aeiouy]/;
const eSub=(a,b)=>EV.test(a)&&EV.test(b)?.7:ESIM.has(a+b)?.72:eNear(a,b)?.8:1.1;
/* s 打成 w（或者打成 w 的开头）要改多少。返回 [改动, 还差几个字母] */
function eDist(s,w,max,pre){
  const n=s.length,m=Math.min(w.length,n+3);let p2=null,p=new Float32Array(m+1),c;
  for(let j=1;j<=m;j++)p[j]=p[j-1]+(w[j-1]==="'"?.15:j>1&&w[j-1]===w[j-2]?.45:EV.test(w[j-1])?.8:1);
  for(let i=1;i<=n;i++){
    c=new Float32Array(m+1);const a=s[i-1];c[0]=p[0]+(i===1?1.3:1);let lo=c[0];
    for(let j=1;j<=m;j++){
      const b=w[j-1];let v=p[j-1]+(a===b?0:eSub(a,b)+(i===1?.5:0));
      const d=p[j]+(a===w[j-1]||i>1&&a===s[i-2]?.45:EV.test(a)?.8:1);if(d<v)v=d;
      const e=c[j-1]+(b==="'"?.15:b===a||j>1&&b===w[j-2]?.45:EV.test(b)?j===m&&b==='e'?.6:.8:.95);if(e<v)v=e;
      if(i>1&&j>1&&a===w[j-2]&&s[i-2]===b&&a!==b){const t=p2[j-2]+.6;if(t<v)v=t}
      c[j]=v;if(v<lo)lo=v;
    }
    if(lo>max)return null;p2=p;p=c;
  }
  let r=m===w.length?p[m]:9,k=0;
  if(pre)for(let j=Math.max(1,n-1);j<=m;j++)if(j<w.length&&p[j]+.35<r){r=p[j];k=w.length-j}
  return r>max?null:[r,k];
}
/* 猜的正确拼法 */
function enFix(s,o={}){
  const n=s.length,max=n<4?1:n<6?1.5:n<9?2.1:2.7,out=[],a=s[0],b=s[1],c2=s[2];if(n<2)return out;
  for(const[w,f]of D.enL){
    if(w.length<n-2||w===s||w.length<2)continue;if(!o.pre&&w.length>n+2)continue;
    const x=w[0],y=w[1];if(!(x===a||x===b&&y===a||y===a&&w[2]===b||n>3&&y===b&&w[2]===c2||n>3&&a===y&&b===x))continue;
    const d=eDist(s,w,max,o.pre&&n>3);if(!d||!d[0])continue;
    out.push([f+4.4*d[0]+(d[1]?1.3+.3*d[1]:0),w,d[0],d[1]]);
  }
  return out.sort((x,y)=>x[0]-y[0]).slice(0,o.n||6);
}
const enShow=w=>{const i=D.ewI?.get(w);return i===undefined?w==='i'||w.startsWith("i'")?'I'+w.slice(1):w:D.ew[i].slice(0,w.length)};
const enKnown=s=>D.enK.has(s)||(/'s$/.test(s)&&D.enK.has(s.slice(0,-2)))||(D.uw.get('en|'+s)?.n>=1)||uwOf('en').some(x=>x.o===s);
function enConvert(raw,opt={}){
  const s=raw.toLowerCase(),q=raw.length;if(opt.pure||!D.enL)return{pre:raw,c:[{t:raw,q,seg:[{s:raw,r:''}],tag:''}]};
  const c=[],seen=new Set([raw]),cap=raw[0]!==s[0],all=q>1&&raw===raw.toUpperCase();
  const put=(t,tag)=>{t=enShow(t);t=all?t.toUpperCase():cap?t[0].toUpperCase()+t.slice(1):t;if(seen.has(t))return;seen.add(t);c.push({t,q,seg:[{s:t,r:''}],tag:tag||''})};
  const known=enKnown(s),h=w=>Math.min(3,Math.log2(1+(D.hist.get('e|'+w)||0))),L=[];let live=0;
  for(const[w,f]of D.enL)if(w.startsWith(s)&&w!==s){live++;L.push([f+.9+.3*Math.min(8,w.length-q)-h(w),w,''])}
  const bad=!known&&!live&&q>1&&/^[a-z']+$/.test(s);
  if(q>2&&/^[a-z']+$/.test(s)&&!(known&&D.enK.get(s)<4e3))for(const[x,w,d]of enFix(s,{pre:!live,n:7}))if(!known||x+4.5<Math.log((D.enK.get(s)||2e4)+30)+4.4*d+4.4)L.push([x-h(w)+(known?6:live?.6:0),w,'fix']);
  for(const w of uwOf('en'))if(w.o.startsWith(s)&&w.o!==s)L.push([5,w.t,'']);
  c.push({t:raw,q,seg:[{s:raw,r:''}],tag:bad?'bad':'',known});
  if(IMC[s])put(IMC[s],known?'':'fix');else if(LIT[s])put(LIT[s]);else if(known)put(s);
  const got=new Set();for(const[,w,t]of L.sort((a,b)=>a[0]-b[0])){if(got.has(w))continue;got.add(w);put(w,t);if(c.length>16)break}
  return{pre:raw,c,bad};
}
/* 打完以后回头看：整个词拼得对不对。不对的话给几个改法 */
function enCheck(t){const s=t.toLowerCase();if(!D.enL||!/^[a-z']{2,}$/.test(s)||enKnown(s)||t===t.toUpperCase())return null;const cap=t[0]!==s[0];return{t,l:[...new Set([...(IMC[s]?[IMC[s]]:[]),...enFix(s,{n:4}).map(x=>x[1])])].slice(0,4).map(w=>{w=enShow(w);return cap?w[0].toUpperCase()+w.slice(1):w})}}
/* 接下来可能要打的词 */
function enNext(text){
  if(!D.nx)return[];const w=text.toLowerCase().replace(/’/g,"'").split(/[^a-z' ]+/).pop().trim().split(/ +/).filter(Boolean),o=[];if(!w.length)return[];
  for(let n=Math.min(4,w.length);n>0;n--)for(const x of D.nx.get(w.slice(-n).join(' '))||[])if(x[0]!=="'"&&!o.includes(x))o.push(x);
  return o.slice(0,8).map(enShow);
}
/* 英语词的资料。变化形会找到原形 */
function enInfo(t){
  let w=t.toLowerCase().replace(/’/g,"'"),form='',i=D.ewI?.get(w),k=D.enI?.get(w);
  if(k&&(i===undefined||/[pd3]/.test(k[1])&&!/^(left|felt|found|saw|ground|wound|bore|lay|fell)$/.test(w)&&D.ew[i].split('\t')[2]==='0')){form=k[0]+' 的'+[...k[1]].map(x=>ENF[x]).join('、');i=D.ewI.get(k[0])}
  if(i===undefined){if(!/^[a-z]/.test(w))return null;let zh=ENC[w]||'';if(!zh)for(const[x,z]of ENT)if(w.endsWith(x)){const b=w.slice(0,-x.length);zh=(b==='i'?'I':b)+' '+z;break}return zh?{L:'en',key:'',w:enShow(w),r:'',ruby:[[enShow(w),'']],zh,pos:'',id:-1,type:[],s:t}:null}
  const f=D.ew[i].split('\t');return{L:'en',key:'e:'+f[0],w:f[0],r:'',ipa:f[1],ruby:[[f[0],f[1]||'']],zh:f[3],jg:f[4]||'',ed:f[6]||'',sx:f[7]||'',pos:'',id:-1,type:[],alt:[],form,s:t,bk:parseInt(f[2],36),_i:i};
}
const enJa=(w,n=8)=>(D.g2j?.get(w.toLowerCase())||[]).slice(0,n).map(x=>info(D.deck[x[1]]));
/* 释义条：先是这个英语词自己，后面跟着日语怎么说 */
function enWords(t){const i=enInfo(t);if(!i)return[];return[i,...(i.key?enJa(i.w,4):[])]}
const enTerm=z=>z.replace(/(^|；)[a-z]+\. /g,'$1').split(/[；，]/).map(x=>x.replace(/\.\.\./g,'').replace(/的$/,'').trim()).filter(Boolean);
/* 中文 → 英语 */
function zhToEn(z,n=8){
  if(!D.ew)return[];if(!D.z2e){D.z2e=new Map();D.ew.forEach((l,i)=>{const f=l.split('\t');if(f[2]==='0')return;enTerm(f[3]).forEach((t,k)=>{const o=D.z2e.get(t)||D.z2e.set(t,[]).get(t);o.push([Math.log((D.enK.get(f[0].toLowerCase())||i)+60)+k*1.1,i])})});for(const l of D.z2e.values())l.sort((a,b)=>a[0]-b[0])}
  z=simp(z).replace(/的$/,'');return(D.z2e.get(z)||[]).slice(0,n).map(x=>enInfo(D.ew[x[1]].split('\t',1)[0]));
}
/* 词书：zk 初中 … gre。后面几本里去掉更简单的那几本已经有的 */
const EBK=['zk','gk','cet4','cet6','ky','toefl','ielts','gre'],ELOW={gk:1,cet4:1,cet6:5,ky:1,toefl:1,ielts:1,gre:7};
function enBook(b){const n=1<<EBK.indexOf(b),low=ELOW[b]||0,o=[];for(const l of D.ew){const f=l.split('\t',3),t=parseInt(f[2],36);if(t&n&&!(t&low)&&f[0].length>1)o.push('e:'+f[0])}return o}
/* 容易拼错的样子，考「哪个拼对了」用 */
function misspell(w){
  const o=new Map(),lo=w.toLowerCase(),put=(x,c)=>{if(x!==lo&&!D.enK.has(x)&&!o.has(x)&&x.length>2)o.set(x,c+Math.random()*1.2)};
  const rp=(re,f,c)=>{for(const m of lo.matchAll(re)){const r=typeof f==='function'?f(m):f;if(r!=null)put(lo.slice(0,m.index)+r+lo.slice(m.index+m[0].length),c)}};
  rp(/ie/g,'ei',0);rp(/ei/g,'ie',0);rp(/ance|ence|ant|ent/g,m=>({ance:'ence',ence:'ance',ant:'ent',ent:'ant'}[m[0]]),.3);rp(/able$|ible$/g,m=>m[0]==='able'?'ible':'able',.2);rp(/([a-z])\1/g,m=>m[1],.4);rp(/(?<=[aeiou])([bcdfglmnprst])(?=[aeiou])/g,m=>m[1]+m[1],.7);
  rp(/tion/g,'sion',.6);rp(/sion/g,'tion',.6);rp(/(?<=[a-z]{2})ar(?=[a-z]|$)/g,'er',.9);rp(/(?<=[a-z]{2})er(?=[a-z]|$)/g,'ar',.9);rp(/(?<=[a-z]{2})or$/g,'er',.8);rp(/ph/g,'f',1);rp(/ough/g,'ogh',.6);rp(/gh/g,'hg',.8);rp(/ck/g,'k',1);rp(/wr/g,'r',.8);rp(/kn/g,'n',1);rp(/mn/g,'m',.6);rp(/sc(?=[ei])/g,'s',.6);rp(/(?<=.)e(?=[lmnrt])/g,'a',1);rp(/(?<=.)a(?=[lmnrt])/g,'e',1);rp(/(?<=.)y(?=[a-z])/g,'i',.8);rp(/(?<=[^aeiou])i(?=[^aeiou][a-z])/g,'y',1.6);rp(/(?<=.)c(?=[eiy])/g,'s',.9);rp(/(?<=.)s(?=[ei])/g,'c',1.3);rp(/(?<=.)k(?=e|$)/g,'c',1.5);rp(/(?<=.)u(?=[lmnrt])/g,'a',1.4);rp(/(?<=.)i(?=[bclmnt][a-z])/g,'e',1.1);rp(/(?<=.)o(?=[lmnr][a-z])/g,'a',1.2);rp(/(?<=[a-z]{2})e$/g,'',1);rp(/ou/g,'u',1.1);rp(/ea/g,'ae',1);rp(/ea/g,'ee',1);rp(/u(?=[a-z])/g,'o',1.6);
  for(let i=1;i<lo.length-1;i++)if(lo[i]!==lo[i+1])put(lo.slice(0,i)+lo[i+1]+lo[i]+lo.slice(i+2),2.2);
  const up=w[0]!==lo[0];return[...o].sort((a,b)=>a[1]-b[1]).slice(0,3).map(x=>up?x[0][0].toUpperCase()+x[0].slice(1):x[0]);
}
const eShort=z=>{const a=z.split('；')[0].split('，').slice(0,2).join('，');return a};
function enQuiz(k,types){
  const d=enInfo(k.slice(2));if(!d)return[];const n=D.ew.length,sz=eShort(d.zh),pos=/^[a-z]+/.exec(d.zh)?.[0]||'n',mine=new Set(enTerm(d.zh)),bk=d.bk||255;
  const pk=m=>{const o=[],seen=new Set([sz,d.w]);for(let t=0;o.length<m&&t<900;t++){const j=t<300?Math.max(0,Math.min(n-1,d._i+((Math.random()-.5)*2400|0))):Math.random()*n|0,f=D.ew[j].split('\t'),z=eShort(f[3]);if(f[2]==='0'||t<500&&(!f[3].startsWith(pos+'.')||!(parseInt(f[2],36)&bk))||seen.has(z)||seen.has(f[0])||enTerm(f[3]).some(x=>mine.has(x)))continue;seen.add(z);seen.add(f[0]);o.push({w:f[0],z})}return o};
  const ms=misspell(d.w),lo=d.w.toLowerCase(),Q=[
    {t:'mean',q:'这个词是什么意思？',opts:shuf([{t:sz,ok:1},...pk(3).map(x=>({t:x.z}))])},
    {t:'word',q:'“'+sz+'”用英语怎么说？',opts:shuf([{t:d.w,r:d.w,ok:1},...pk(3).map(x=>({t:x.w,r:x.w}))])},
    {t:'listen',q:'听发音，选出这个词',opts:shuf([{t:d.w,r:'',ok:1},...pk(3).map(x=>({t:x.w,r:''}))])},
    {t:'spell',q:'看意思，用英语拼出来',a:[lo]}];
  if(ms.length===3&&d.w.length>4)Q.push({t:'orth',q:'哪一个拼对了？',opts:shuf([{t:d.w,ok:1},...ms.map(t=>({t}))])});
  const re=new RegExp('\\b'+d.w.replace(/[^a-z'-]/gi,'')+'\\b','i');if(d.sx&&re.test(d.sx)&&d.sx.split(' ').length>4)Q.push({t:'cloze',q:'选词填空',rb:d.sx.replace(re,'＿＿＿'),zh:'',opts:shuf([{t:d.w,r:'',ok:1},...pk(3).map(x=>({t:x.w,r:''}))])});
  return(types?Q.filter(q=>types.includes(q.t)):Q).map(q=>({...q,key:k,w:d}));
}
function enDetail(k){
  const d=enInfo(k.slice(2));if(!d)return null;const f=D.ew[d._i].split('\t'),g=enReg(d.w),fm=[];
  for(const x of(f[5]||'').split(' '))if(x){const y=x.slice(1)||g[x[0]],o=fm.find(z=>z[1]===y);if(o)o[0]+='、'+ENF[x[0]];else fm.push([ENF[x[0]],y,x.length>1])}
  const near=new Map(),T=enTerm(d.zh);T.slice(0,4).forEach((t,n)=>zhToEn(t,6).forEach((x,i)=>{if(x.w!==d.w&&!near.has(x.w))near.set(x.w,[n+i*.6,x])}));
  const sr=d.w.length>4?D.enL.filter(([w])=>w.startsWith(d.w.toLowerCase().replace(/(e|y)$/,''))&&w!==d.w.toLowerCase()&&D.ewI.has(w)).slice(0,6).map(([w])=>enInfo(w)):[];
  return{...d,form:'',forms:fm,ja:enJa(d.w,10),syn:[...near.values()].sort((a,b)=>a[0]-b[0]).slice(0,6).map(x=>x[1]),fam:sr,books:EBK.filter((b,i)=>d.bk>>i&1)};
}

/* ---------- 学习页 ---------- */
const byKey=k=>{const [w,r]=k.split('|');return(D.deckBy.get(w.replace(/[〜～]/g,''))||[]).find(d=>d.r===r)||(D.extBy.get(w)||[]).find(d=>d.r===r)||find(w,r)};
/* 汉字音读和拼音的规律 */
function soundRule(py,on){
  if(/ng$/.test(py)&&/[うい]$/.test(on))return'拼音以 -ng 结尾，音读多半变成长音（う / い）';
  if(/[^g]n$|^[^g]*n$/.test(py)&&/ん$/.test(on))return'拼音以 -n 结尾，音读也以「ん」收尾';
  if(/[くきつち]$/.test(on)&&on.length>1)return'古汉语的入声字，音读以「'+on.slice(-1)+'」收尾';
  if(/っ$/.test(on))return'后面跟着か・さ・た・ぱ行，「つ / く」变成了促音「っ」';
  return'';
}
function detail(key){
  if(key.startsWith('e:'))return enDetail(key);
  const d=byKey(key);if(!d)return null;
  const i=info(d),ex=!d.x&&D.exs?D.exs[d.id]:null,face=[d.w,...d.alt].find(x=>[...x].some(isKanji))||d.w;
  const al=align(face,d.r);
  const kj=[];
  for(const [c,y,t] of al){if(c.length!==1||!isKanji(c))continue;const k=D.kanji.get(c);if(!k)continue;
    const same=(D.ka2.get(c)||[]).filter(x=>x!==d&&!x.w.includes('〜')).map(x=>{const f=[x.w,...x.alt].find(z=>z.includes(c)),a=align(f,x.r).find(z=>z[0]===c);return{x,f,y:a?a[1]:''}});
    const pick=same.filter(z=>z.y===y).sort((a,b)=>b.x.lv-a.x.lv).slice(0,5),oth=same.filter(z=>z.y&&z.y!==y).sort((a,b)=>b.x.lv-a.x.lv).slice(0,3);
    kj.push({c,y,t:t||'',sm:k.sm,tone:k.tone,on:k.on.slice(0,4),kun:k.kun.slice(0,5),rule:t==='音'?soundRule(k.py[0],y):'',same:pick.map(z=>[z.f,z.x.r,z.x.zh,keyOf(z.x)]),other:oth.map(z=>[z.f,z.x.r,z.x.zh,keyOf(z.x)])});
  }
  /* 近义：释义重合 */
  const toks=d.zh.replace(/（[^）]*）/g,'').split(/[；，、]/).map(t=>t.replace(/[…。]/g,'').trim()).filter(t=>t&&t.length<6);
  const near=new Map();
  toks.forEach((t,n)=>{for(const x of D.z2j.get(t)||[])if(x!==d&&!near.has(x))near.set(x,n)});
  const syn=[...near].sort((a,b)=>a[1]-b[1]||b[0].lv-a[0].lv).slice(0,8).map(x=>info(x[0]));
  const rel=(ex?ex[2]:[]).map(([t,rb,zh])=>({t:{関:'相关',対:'反义',類:'近义',同:'同义'}[t]||t,rb,zh,key:(()=>{const w=rb.replace(/\{([^|]*)\|[^}]*\}/g,'$1');const f=find(w);return f?keyOf(f):''})()}));
  return{...i,face,faceRuby:al,ex:ex?ex[1]:[],rel,syn,kj,conj:conj(d.w.replace(/[〜～]/g,''),d.r.replace(/[〜～]/g,''),kindOf(d)),kinds:[...kindOf(d)],false:falseFriend(d,face)};
}
/* 和中文同形但意思不同 */
function falseFriend(d,face){
  if(![...face].every(isKanji)||face.length<2)return'';
  const s=simp(face);if(d.zh.includes(s))return'same';
  return zhHas(s)?'diff':'';
}
function zhHas(w){if(!D.zset){D.zset=new Set();for(let i=0;i<D.ZK.length;i++)if(D.ZK[i].includes("'"))for(const e of zhAt(i))if(e.c<560)D.zset.add(e.s)}return D.zset.has(w)}

const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const short=z=>{const a=z.split('；').slice(0,2).join('；');return a.length>22?z.split(/[；，]/)[0]:a};
function misread(d){
  const face=[d.w,...d.alt].find(x=>[...x].some(isKanji));if(!face)return null;
  const r=hira(d.r).replace(/[〜～]/g,''),al=align(face.replace(/[〜～]/g,''),r),o=new Map(),put=(x,c)=>{if(x&&x!==r&&!/っ$|っ[あ-おな-のま-んっ]|^[っん]/.test(x)&&!o.has(x))o.set(x,c+Math.random())};
  al.forEach(([c,y],i)=>{if(!y||c.length>1)return;for(const alt of readSet(c).keys()){if(/っ$/.test(alt)||alt===y||alt.length>4)continue;put(al.map((z,j)=>j===i?alt:z[1]||z[0]).join(''),1+Math.abs(alt.length-y.length)*.8)}});
  put(r.replace('っ',''),1);put(r.replace(/([おこそとのほもよろごぞどぼぽょうくすつぬふむゆるぐずぶぷゅ])う/,'$1'),1);
  for(let i=0;i<r.length;i++){const c=r[i],v=REND[c];if(v)put(r.slice(0,i)+v[0]+r.slice(i+1),i?1.6:2);for(const k in REND)if(REND[k].includes(c))put(r.slice(0,i)+k+r.slice(i+1),1.4);if('こそとよろょごど'.includes(c)&&r[i+1]!=='う')put(r.slice(0,i+1)+'う'+r.slice(i+1),1.7)}
  for(const m of r.matchAll(/(?<=.)[かきくけこさしすせそたちつてと]/g))if(r[m.index-1]!=='っ')put(r.slice(0,m.index)+'っ'+r.slice(m.index),2);
  return{face,l:[...o].sort((a,b)=>a[1]-b[1]).slice(0,3).map(x=>x[0])};
}
function quiz(key,types){
  if(key.startsWith('e:'))return enQuiz(key,types);
  const d=byKey(key);if(!d)return[];
  const i=info(d),pool=D.deck.filter(x=>x!==d&&(!d.lv||x.lv===d.lv)&&x.pos.slice(0,2)===(d.pos||'名').slice(0,2)&&!x.w.includes('〜')&&short(x.zh)!==short(d.zh));
  const pk=n=>{const P=pool.length>=8?pool:D.deck,o=new Set();while(o.size<n)o.add(P[Math.random()*P.length|0]);return[...o]};
  const Q=[],ex=!d.x&&D.exs?D.exs[d.id][1]:[];
  const f=Object.values(conj(d.w,d.r,kindOf(d)));
  Q.push({t:'mean',q:'这个词是什么意思？',opts:shuf([{t:short(d.zh),ok:1},...pk(3).map(x=>({t:short(x.zh)}))])});
  const mr=misread(d);if(mr&&mr.l.length>1)Q.push({t:'read',q:'这个词怎么读？',face:mr.face,opts:shuf([{t:hira(d.r)===d.r?d.r:hira(d.r),ok:1},...mr.l.map(t=>({t}))])});
  Q.push({t:'spell',q:'用键盘打出它的读音',a:[hira(d.r).replace(/[〜～]/g,''),d.w,...d.alt]});
  Q.push({t:'word',q:'“'+short(d.zh)+'”用日语怎么说？',opts:shuf([{t:d.w,r:d.r,ok:1},...pk(3).map(x=>({t:x.w,r:x.r}))])});
  if(!d.x)Q.push({t:'listen',q:'听发音，选出这个词',opts:shuf([{t:d.w,r:d.r,ok:1},...pk(3).map(x=>({t:x.w,r:x.r}))])});
  const e=ex.find(x=>/\*[^*]+\*/.test(x[0])&&x[0].replace(/\{([^|]*)\|[^}]*\}/g,'$1').length>4);
  if(e){const m=/\*([^*]+)\*/.exec(e[0])[1].replace(/\{([^|]*)\|[^}]*\}/g,'$1');
    if(m===d.w||d.alt.includes(m))Q.push({t:'cloze',q:'选词填空',rb:e[0].replace(/\*[^*]+\*/,'＿＿＿'),zh:e[1],opts:shuf([{t:m,r:'',ok:1},...pk(3).map(x=>({t:x.w,r:''}))])})}
  if(f.length>5){const a=f[Math.random()*Math.min(6,f.length)|0],o=shuf(f.filter(x=>x[2]!==a[2])).slice(0,3);Q.push({t:'conj',q:'哪个是「'+d.w+'」的'+a[0]+'（'+a[1]+'）？',opts:shuf([{t:a[2],r:a[3],ok:1},...o.map(x=>({t:x[2],r:x[3]}))])})}
  return(types?Q.filter(q=>types.includes(q.t)):Q).map(q=>({...q,key,w:i}));
}
function search(q){
  q=q.trim();if(!q)return[];const E=[];let first=0;const pe=(l,n=9)=>{for(const x of l.slice(0,n))if(x&&x.key&&!E.some(y=>y.key===x.key))E.push(x)};
  const out=new Map(),put=(d,n)=>{const o=out.get(d);if(o===undefined||o>n)out.set(d,n)};
  const all=(l,n)=>l&&l.forEach((d,i)=>put(d,n+i*.1-d.lv*.05));
  if(/^[a-z' ]+$/i.test(q)){
    const s=q.toLowerCase().replace(/ /g,'');
    const el=q.toLowerCase(),ei=D.enL&&!el.includes(' ')?enInfo(el):null,l=D.g2j?.get(ei&&ei.key?ei.w.toLowerCase():el);if(l)l.slice(0,14).forEach(([,i],n)=>put(D.deck[i],(ei?0:2)+n*.6));
    if(D.enL&&!el.includes(' ')){const e=ei;if(e&&e.key){pe([e]);first=1}if(el.length>1)pe(enConvert(el).c.slice(1).map(c=>enInfo(c.t)),e?7:9);if(!e&&!l&&!E.length)first=1}
    const r=ei&&/[a-z]/.test(plainKana(s))?{c:[]}:jaConvert(s);r.c.filter(c=>c.q===s.length&&c.seg.length===1).slice(0,24).forEach((c,n)=>{const f=find(c.t,c.seg[0].r);if(f)put(f,1+n*.4+(ei&&l?8:0))});
  }else{
    all(D.deckBy.get(q),0);all(D.extBy.get(q),.5);const lk=lookup(q);if(lk)put(lk.d,.3);
    if(/^[ぁ-ヿ]+$/.test(q)){const h=hira(q);for(const d of D.deck){const r=hira(d.r);if(r===h)put(d,1-d.lv*.05);else if(r.startsWith(h))put(d,3+r.length*.1-d.lv*.1)}for(const x of D.ext)if(hira(x.r)===h)put(x,1.5+x.rk/50000);fuzzyWords(h).forEach((d,i)=>put(d,4+i))}
    all(D.z2j.get(q),1);const sq=simp(q);
    if([...q].some(isKanji)&&out.size<30){for(const d of D.deck){if(d.w.includes(q)||simp(d.w).includes(sq)||d.alt.some(a=>simp(a).includes(sq)))put(d,2+d.w.length*.1-d.lv*.1);else if(d.zh.includes(q))put(d,5+d.zh.length*.02-d.lv*.1)}
      if(out.size<30)for(const x of D.ext)if(simp(x.w).includes(sq))put(x,6+x.rk/20000)}
    if(out.size<4)analyze(q).forEach((w,i)=>{const d=w.key&&byKey(w.key);if(d)put(d,7+i)});
  }
  const J=[...out].sort((a,b)=>a[1]-b[1]).slice(0,40).map(x=>info(x[0]));
  if(!/^[a-z' ]+$/i.test(q)){if([...q].some(isKanji))pe(zhToEn(q));const t=J[0];if(E.length<4&&t&&t.eg&&(t.w===q||t.r===q||t.alt.includes(q)))pe(t.eg.split(/[;,]/).map(x=>x.trim().replace(/^(to|a|an|the) /,'')).filter(x=>/^[a-z'-]+$/i.test(x)&&D.ewI.has(x.toLowerCase())).map(enInfo),6)}
  else if(!first&&E.length&&J.length&&!J[0].r.startsWith(plainKana(q.toLowerCase())))first=1;
  return first?[...E,...J]:[...J,...E];
}
/* ---------- 五笔、笔画 ----------
   码表用到才载入。先列码完全对上的，再列还没打完的，后面标出剩下的码。五笔的 z、笔画的 * 代表不知道的那一码 */
const CT={};
const loadCode=(k,t)=>{const K=[],V=[];for(const l of t.split('\n')){const i=l.indexOf('\t');K.push(l.slice(0,i));V.push(l.slice(i+1))}CT[k]={K,V}};
function codeOf(k,raw){
  const{K,V}=CT[k],s=raw.toLowerCase(),w=k==='wb'?'z':'*',c=[],seen=new Map(),n=s.length;
  const put=(t,rest,ex)=>{const o=seen.get(t);if(o)return;const x={t,q:n,seg:[{s:t,r:''}],tag:'',rest,ex};seen.set(t,x);c.push(x)};
  if(s.includes(w)){
    const h=s.slice(0,s.indexOf(w)),[a,b]=range(K,h,0,K.length),re=new RegExp('^'+[...s].map(x=>x===w?'.':x).join('')),hit=[];
    for(let i=a;i<b;i++)if(re.test(K[i]))hit.push(i);
    hit.sort((x,y)=>K[x].length-K[y].length);for(const i of hit.slice(0,4000)){for(const t of V[i].split(' ').slice(0,k==='wb'?1:9))put(t,k==='wb'?K[i]:K[i].slice(n),K[i].length===n);if(c.length>400)break}
    if(k==='sk'||n<3){const f=charPY();c.sort((x,y)=>(y.ex-x.ex)||((f.get(x.t)?.[0][0]??2e3)-(f.get(y.t)?.[0][0]??2e3)))}
    return{pre:s,c:c.slice(0,150),uniq:false};
  }
  const[a,b]=range(K,s,0,K.length),ex=K[a]===s;if(ex)for(const t of V[a].split(' '))put(t,'',true);const e=c.length;
  const more=[];for(let i=a+(ex?1:0);i<b&&more.length<9000;i++)for(const t of V[i].split(' '))more.push([t,K[i]]);
  const f=charPY(),g=x=>(x[1].length-n)*(k==='wb'?260:40)+(x[0].length===1?f.get(x[0])?.[0][0]??2000:900);
  const sc=more.map(x=>[g(x),x]).sort((x,y)=>x[0]-y[0]);for(const[,x]of sc){put(x[0],x[1].slice(n),false);if(c.length>=(k==='wb'?60:120))break}
  return{pre:s,c,uniq:n===4&&e===1};
}
/* ---------- 双拼（小鹤） ---------- */
const SP={};
/* 声母一键，韵母一键；没有声母的，用第一个字母起头 */
{const F={iu:'q',ei:'w',uan:'r',ue:'t',ve:'t',un:'y',uo:'o',ie:'p',ong:'s',iong:'s',ai:'d',en:'f',eng:'g',ang:'h',an:'j',ing:'k',uai:'k',iang:'l',uang:'l',ou:'z',ia:'x',ua:'x',ao:'c',ui:'v',in:'b',iao:'n',ian:'m'},I={zh:'v',ch:'i',sh:'u'};
  SP.code=y=>{const m=/^(zh|ch|sh|[b-df-hj-np-tw-z])(.+)$/.exec(y);if(m)return(I[m[1]]||m[1])+(F[m[2]]||m[2]);return y.length===1?y+y:y.length===2?y:y[0]+(F[y]||'')};
  SP.map=()=>{if(!SP.m){SP.m=new Map();for(const y of PY){const c=SP.code(y);if(c.length!==2)continue;const o=SP.m.get(c);if(!o||SP.n(y)>SP.n(o))SP.m.set(c,y)}}return SP.m};
  SP.n=y=>{const[a,b]=range(D.ZK,y,0,D.ZK.length);return b-a};
}
function spFull(raw){const s=raw.toLowerCase(),M=SP.map(),o=[],at=[0];let i=0;const I={u:'sh',i:'ch',v:'zh'};
  while(i<s.length){if(s[i]==="'"){i++;at[at.length-1]=i;continue}const k=s.slice(i,i+2);if(k.length===2&&M.has(k)){o.push(M.get(k));i+=2}else{o.push(I[s[i]]||s[i]);i++}at.push(i)}
  return{f:o.join("'"),at,o}}
function spConvert(raw){const{f,at,o}=spFull(raw),r=zhConvert(f);const pos=new Map([[0,0]]);let n=0;o.forEach((y,i)=>{n+=y.length+(i?1:0);pos.set(n,at[i+1]);pos.set(n+1,at[i+1])});
  const all=raw.length;return{pre:r.pre,full:f,c:r.c.map(c=>({...c,q:c.q>=f.length?all:pos.get(c.q)??all,t:c.t===f?raw:c.t}))}}
/* 双拼：打出来的字母刚好是一个英文词，就在后面放一个 */
const enSp=(raw,r)=>{const s=raw.toLowerCase(),t=MX.en.get(s)?.[0]||s.length>3&&D.enSet?.has(s)&&s;if(t&&!r.c.some(c=>c.t===t))r.c.splice(hz('zh',t)?0:Math.min(2,r.c.length),0,{t,q:raw.length,seg:[{s:t,r:''}],tag:''});return r};
/* ---------- 手写 ----------
   l 是 [字,分数]。看前一个字是平假名还是片假名、写得大还是小，像词的往前放；写了简体的换成日语汉字 */
const SMK={つ:'っ',や:'ゃ',ゆ:'ゅ',よ:'ょ',ツ:'ッ',ヤ:'ャ',ユ:'ュ',ヨ:'ョ',ア:'ァ',イ:'ィ',ウ:'ゥ',エ:'ェ',オ:'ォ',カ:'ヵ',ケ:'ヶ',わ:'ゎ'};
const jaForm=c=>{if(!D.S2J){D.S2J=new Map();for(const[k,v]of D.kanji)if(v.sm&&v.sm!==k&&!D.S2J.has(v.sm))D.S2J.set(v.sm,k)}return D.kanji.has(c)?c:D.S2J.get(c)||''};
/* 手写认出来的字，按不同语言的习惯重新排。返回 [字,分数]，分数越小越好 */
function inkCJ(l,lang,o,m){
  const out=new Map(),put=(t,s)=>{const a=out.get(t);if(a===undefined||a>s)out.set(t,s)},pv=o.prev||'';
  l=l.flatMap(([t,s])=>t==='?'?[['？',s]]:t==='!'?[['！',s]]:t==='、'&&lang==='zh'?[['，',s],['、',s+.01]]:/^[0-9]$/.test(t)&&lang==='zh'?[[t,s+(/[0-9]$/.test(pv)?-.02:.03)]]:[[t,s]]);
  if(o.tiny)l=l.map(([t,s])=>[t,/^[，、。]$/.test(t)?s*.5-.05:s]);
  if(lang==='zh'){for(const[t,s]of l)if(!/[ぁ-ヺー]/.test(t))put(t,s-(t.length>1&&zhHas(t)?.05:0));return out}
  const kt=/[ァ-ヺー]$/.test(pv),hr=/[ぁ-ん]$/.test(pv);if(!D.SX)surfIndex();
  for(const[t0,s0]of l){
    let s=s0,t=[...t0].map(c=>/[\u4e00-\u9fff]/.test(c)?jaForm(c)||'\0':c).join('');if(t.includes('\0'))continue;if(t!==t0)s+=m;
    if(t.length>1){if(D.SX.has(t))s-=.05;put(t,s);continue}
    const K=/[ァ-ヺ]/.test(t),H=/[ぁ-ん]/.test(t);if(K&&!kt)s+=.03;if(H&&kt)s+=.012;if(/[0-9]/.test(t))s+=/[0-9]$/.test(pv)?-.02:.03;
    if(/[一ニ二ロ口カ力タ夕エ工ト卜八ハミ三リり]/.test(t)&&kt&&K)s-=.03;if(t==='一'&&kt)put('ー',s-.02);if(t==='一'&&hr)put('ー',s+.02);
    const k=SMK[t];if(k){const yo=/[きしちにひみりぎじびぴキシチニヒミリギジビピテデフヴウ]$/.test(pv)&&/[ゃゅょャュョァィェォ]/.test(k);if(o.small){put(k,s-(yo?.03:.012));s+=.004}else put(k,s+(yo?.02:.035))}
    put(t,s);
  }
  return out;
}
/* 三种语言写在一起：汉字假名一份、字母一份，看前面写的是什么话，再排到一起。
   o.prev 光标前面的字，o.lang 上次打字用的语言（前面没有字时拿来参考） */
function hand({c,e},o={}){
  const pv=o.prev||'',tail=pv.slice(-12),nr=pv.trimEnd().slice(-1),cx=/[ぁ-ヺ]/.test(tail)?'ja':[...tail].some(x=>/[\u4e00-\u9fff]/.test(x)&&jaForm(x)!==x)?'zh':'',ln=cx||(o.lang==='zh'?'zh':'ja');
  const J=inkCJ(c,'ja',o,cx==='ja'?.004:.012),Z=inkCJ(c,'zh',o),M=new Map();
  for(const[t,s]of J)M.set(t,{t,s:s+(cx==='zh'?.03:0),L:'ja'});
  for(const[t,s0]of Z){const s=s0+(cx==='ja'?.03:0),a=M.get(t);if(!a)M.set(t,{t,s,L:'zh'});else{if(s<a.s)a.s=s;if(ln==='zh')a.L='zh'}}
  let A=[...M.values()].sort((a,b)=>a.s-b.s).slice(0,24);
  const W=new Map(),put=(t,s)=>{const a=W.get(t);if(a===undefined||a>s)W.set(t,s)};
  for(const[t,s]of e){put(t,s);const w=t.toLowerCase();if(w!==t&&D.enSet?.has(w))put(w,s+.004);if(D.enSet&&t.length>1&&!D.enSet.has(t)){const u=w[0].toUpperCase()+w.slice(1);if(D.enSet.has(u))put(u,s-.002)}}
  let B=[...W].map(([t,s])=>({t,s,L:'en'})).sort((a,b)=>a.s-b.s);
  /* 最像的已经是个词了，大小写乱掺的、不成词的就不列 */
  if(B[0]&&B[0].t.length>2&&D.enSet?.has(B[0].t.toLowerCase()))B=B.filter(x=>D.enSet.has(x.t)||D.enSet.has(x.t.toLowerCase())&&/^([A-Z]?[a-z]+|[A-Z]+)$/.test(x.t));B=B.slice(0,14);
  if(A.length&&B.length){
    /* 单个字母和假名长得像的多，要看紧挨着的那个字；写成一串的不容易混 */
    const one=B[0].t.length<2,aft=/[A-Za-z]/.test(nr)?-.06:/[ぁ-ヺー]/.test(nr)?.14:/[\u3000-\u303f\u4e00-\u9fff，。？！]/.test(nr)?.1:o.lang==='en'?-.03:.05,b=one?aft:aft>0?aft*.5:aft;
    const z=Math.min(...c.map(x=>x[2]??x[1])),a0=A[0].s,b0=B[0].s,d=b0+b-z;for(const x of A)x.s=x.s-a0+Math.min(z,9);for(const x of B)x.s+=b;
    /* 输的那边也放一个在前面，认错了伸手就能点到 */
    const win=d<0?B:A,los=d<0?A:B,at=Math.abs(d)<.12?1:3;A=[...win.slice(0,at),los[0],...[...win.slice(at),...los.slice(1)].sort((p,q)=>p.s-q.s)];
  }else A=A.length?A:B;
  const seen=new Set(),r=A.filter(x=>!seen.has(x.t)&&seen.add(x.t)).slice(0,24).map(({t,L})=>{
    if(L!=='ja'||!/[\u4e00-\u9fff々]/.test(t))return{t,L,q:1,seg:L==='ja'?[]:[{s:t,r:''}],tag:''};
    const f=t.length>1?cut(t):[],g=f.flatMap(x=>x.seg||[]),h=t.length===1?lookup(t):null,r=h&&h.d&&hira(h.d.r||'');
    if(h&&h.d&&h.d.w===t&&r)return{t,L,q:1,seg:[{s:t,r}],ruby:align(t,r).map(x=>x.slice(0,2)),tag:''};
    if(g.length&&g.every(x=>x.r))return{t,L,q:1,seg:g,ruby:g.flatMap(x=>align(x.s,x.r)).map(x=>x.slice(0,2)),tag:''};
    const k=D.kanji.get(t),y=k&&(k.on[0]||(k.kun[0]||'').split('.')[0]);return{t,L,q:1,seg:[{s:t,r:y?hira(y):''}],ruby:y?[[t,hira(y)]]:undefined,tag:''}});
  return{pre:'',c:r};
}

/* ---------- 按偏了 ----------
   手指按到旁边的键、多碰了一下、两个键按反了。把可能的样子都试一遍，挑出拼得通的读音。
   near[i]：第 i 下按的位置离旁边哪几个键近 [[字母, 代价], …]，没有就当按在正中间。代价的单位是「不太可能的程度」 */
const SLIP=2.4,SLA={};
const slipAlts=(c,nr)=>nr&&nr.length?nr:SLA[c]||(SLA[c]=Object.keys(EKEY).filter(b=>b!==c&&eNear(c,b)).map(b=>[b,EKEY[b][1]===EKEY[c][1]?1:1.7]));
/* 拼音拆成音节要多勉强。d 是说不通的地方有几处 */
const syCost=()=>{if(!D.syc){D.syc=new Map();for(const l of zkids(D.zt).values())for(const [y,k] of l)if(k.i>=0&&PY.has(y))D.syc.set(y,Math.max(0,Math.min(3,(zhAt(k.i)[0].c-420)/160))+(y.length===1?1.5:0));D.syp=new Set();for(const y of D.syc.keys())for(let i=1;i<y.length;i++)D.syp.add(y.slice(0,i))}return D.syc};
function zhSeg(s){
  /* 每个位置记两种走法：0 前一个是全拼，1 前一个是只打了首字母。整句都是首字母很平常，全拼里夹一个首字母就可疑 */
  const Y=syCost(),n=s.length,B=[[{c:0,d:0,o:'',ab:0,b:[]}]];
  const go=(p,q,c,d,t,ab,pt)=>{for(const b of B[p]){if(!b)continue;const x=b.c+c+(p&&ab!==undefined&&b.ab!==ab?1.3:0),k=ab??b.ab,Q=B[q]||(B[q]=[]);if(!Q[k]||Q[k].c>x)Q[k]={c:x,d:b.d+d,o:b.o+(b.o&&t?"'":'')+t,ab:k,pt,b:d?[...b.b,p]:b.b}}};
  for(let p=0;p<n;p++){if(!B[p])continue;if(s[p]==="'"){go(p,p+1,0,0,'');continue}
    for(let l=1;l<7&&p+l<=n;l++){const y=s.slice(p,p+l),v=Y.get(y);if(v!==undefined)go(p,p+l,.35+v,0,y,0);if(p+l===n&&D.syp.has(y))go(p,n,1+(l===1?.2:0),0,y,l===1?undefined:0,1)}
    const c=s[p];if(/[zcs]/.test(c)&&s[p+1]==='h')go(p,p+2,2.2,1,c+'h',1);go(p,p+1,/[iuv]/.test(c)?7:/[aoe]/.test(c)?4:2.4,1,c,1)}
  const E=B[n],b=!E[1]||E[0]&&E[0].c<=E[1].c?E[0]:E[1];return{...b,all:b.o.split("'").every(x=>x.length<2||/^[zcs]h$/.test(x))};
}
/* 罗马字拆成假名 */
const JAP=(()=>{let S=null;return()=>{if(!S){S=new Set();for(const k in ROMA)for(let i=1;i<k.length;i++)S.add(k.slice(0,i))}return S}})();
function jaSeg(s){
  const n=s.length,B=[{c:0,d:0,o:'',b:[]}],go=(p,q,c,d,t,pt)=>{const b=B[p],x=b.c+c;if(!B[q]||B[q].c>x)B[q]={c:x,d:b.d+d,o:b.o+t,pt,b:d?[...b.b,p]:b.b}};
  for(let p=0;p<n;p++){if(!B[p])continue;
    for(const [k,q] of kanaEdges(s,p,'',false))go(p,q,(k==='っ'?.5:k==='ん'?.3:/[ぁぃぅぇぉゎヴゔ]/.test(k)?2.2:.2),0,k);
    if(JAP().has(s.slice(p))&&!/^(?:[aiueo]|n$)/.test(s.slice(p)))go(p,n,.7,0,s.slice(p),1);
    go(p,p+1,5,1,s[p])}
  return B[n];
}
/* 改一处、两处、三处以后最说得通的几种。每个 {s, e:改动的代价, g:拆出来的样子, t:合计} */
function slips(s,near,seg,rounds){
  const seen=new Map(),out=[],base=seg(s);seen.set(s,0);let beam=[{s,n:near||[],e:0,g:base}];
  /* 拼得通的长句就不猜了；说不通的只看第一处附近几个字母，不用整句都试 */
  if(!base.d&&s.length>22)return{base,l:[]};
  for(let r=0;r<rounds;r++){
    const nx=[];
    for(const b of beam){const w=b.s,N=b.n,L=w.length,at=b.g.b,lo=at.length&&L>8?at[0]-5:0,hi=at.length&&L>8?at[0]+4+(at[1]<at[0]+4?2:0):L;
      const add=(t,n,e)=>{e+=b.e;if(t.length<1||(seen.get(t)??99)<=e)return;seen.set(t,e);const g=seg(t),x={s:t,n,e,g,t:e+g.c};nx.push(x)};
      for(let i=Math.max(0,lo);i<L&&i<=hi;i++){if(w[i]==="'")continue;
        for(const [c,k] of slipAlts(w[i],N[i])){const n=N.slice();n[i]=null;add(w.slice(0,i)+c+w.slice(i+1),n,SLIP+k)}
        if(i+1<L&&w[i+1]!==w[i]&&w[i+1]!=="'"){const n=N.slice();n[i]=N[i+1];n[i+1]=N[i];add(w.slice(0,i)+w[i+1]+w[i]+w.slice(i+2),n,SLIP+2)}
        /* 多碰了一下：和前后一样，或者就在旁边 */
        if(L>1){const q=[w[i-1],w[i+1]].some(c=>c&&(c===w[i]||eNear(c,w[i])));if(q){const n=N.slice();n.splice(i,1);add(w.slice(0,i)+w.slice(i+1),n,SLIP+(w[i]===w[i-1]||w[i]===w[i+1]?1:1.7))}}
      }}
    out.push(...nx);beam=nx.sort((a,b)=>a.t-b.t).slice(0,7);if(!beam.length||beam[0].g.d===0&&!r&&base.d<2)break;
  }
  const S=new Set();return{base,l:out.sort((a,b)=>a.t-b.t).filter(x=>!S.has(x.s)&&S.add(x.s))};
}
/* 前面全拼、后面只打首字母（zenm'd → 怎么打），是平常的打法，不是按错 */
const ZHAB=/^(?:[a-z]{2,}')*(?:[b-df-hj-np-tw-z]|[zcs]h)(?:'(?:[b-df-hj-np-tw-z]|[zcs]h))*$/;
/* 整个词典里有没有这个词，有的话多常用 */
const zhWhole=o=>{const i=lower(D.ZK,o,0,D.ZK.length);return D.ZK[i]===o?zhAt(i)[0].c:-1};
/* y 比 x 只多一个字母（ju → jiu） */const miss1=(x,y)=>{if(y.length!==x.length+1||y[0]!==x[0])return false;let i=0;for(const c of y)if(c===x[i])i++;return i===x.length};
function zhSlip(raw,r,near){
  const s=raw.toLowerCase(),n=s.length;if(n<2||n>64||!/^[a-z']+$/.test(s)||!D.ZK.length)return r;
  if(r.en)return r;
  const b0=zhSeg(s);if(b0.all)return r; /* 全是首字母：不猜 */
  const {base,l}=slips(s,near,zhSeg,n>5?3:n>3?2:1),K=60,add=[],rem=D.raw.has('z:'+s),lit=!rem&&literal(raw,s),ok=v=>!v.g.d||n>8&&v.g.d<base.d;
  if(!rem&&!lit&&base.d)for(const v of l.filter(v=>ok(v)&&v.t<base.c-.4).slice(0,n>14?3:n>10?4:5)){const x=zhConvert(v.s);if(!x.c.length)continue;add.push({f:x.f+K*v.e,v,c:x.c.filter(c=>c.q===v.s.length).slice(0,2)})}
  /* 拼得通，但是词典里没有这个词；改一个键就有 */
  const two=/'/.test(base.o),k0=two?zhWhole(base.o):0,W=[];
  if(two)for(const v of l.filter(v=>!v.g.d&&!v.g.pt&&v.e<5.2&&/'/.test(v.g.o)).slice(0,40)){const c=zhWhole(v.g.o);if(c>=0)W.push([c+K*v.e,v])}W.sort((a,b)=>a[0]-b[0]);
  if(!rem&&!lit&&!base.d&&!base.pt&&k0<0)for(const [f,v] of W.slice(0,3)){const x=zhAt(lower(D.ZK,v.g.o,0,D.ZK.length))[0];add.push({f,v,c:[{t:x.s,seg:[{s:x.s,r:v.g.o}]}],low:1})}
  add.sort((a,b)=>a.f-b.f);
  const have=new Set(r.c.slice(0,3).map(c=>c.t));let at=add[0]&&!add[0].low&&!ZHAB.test(base.o)&&add[0].f<r.f+40?0:1;
  for(const a of add.slice(0,3))for(const c of a.c.slice(0,a===add[0]?2:1)){if(have.has(c.t))continue;have.add(c.t);const j=r.c.findIndex(z=>z.t===c.t);if(j>=0)r.c.splice(j,1);r.c.splice(at++,0,{t:c.t,q:n,seg:c.seg,tag:'fix',to:a.v.s})}
  /* 读音：点一下就按那个读音来。先是猜的，再是接着可能要打的 */
  const rd=[],S=new Set([s.replace(/'/g,''),base.o.replace(/'/g,'')]),put=(o,v)=>{const k=v.replace(/'/g,'');if(S.has(k)||rd.length>7)return;S.add(k);rd.push([o,v])};
  add.forEach(a=>put(a.v.g.o,a.v.s));
  const last=base.o.split("'").pop(),head=s.slice(0,n-last.length);
  if(!base.d&&last&&n<14)[...syCost()].filter(([y])=>y!==last&&(y.startsWith(last)||last.length>1&&miss1(last,y))).sort((a,b)=>a[1]-b[1]).slice(0,two?2:5).forEach(([y])=>put(base.o.slice(0,base.o.length-last.length)+y,head+y));
  if(two)W.slice(0,5).forEach(([,v])=>put(v.g.o,v.s));else l.filter(v=>!v.g.d&&!v.g.pt&&v.e<5).sort((a,b)=>a.t-b.t).slice(0,6).forEach(v=>put(v.g.o,v.s));
  if(base.d)l.filter(v=>ok(v)&&!v.g.pt&&v.t<base.c).slice(0,5).forEach(v=>put(v.g.o,v.s));
  r.rd=rd;return r;
}
const kbest=k=>{const i=lower(D.R,k,0,D.R.length);return D.R[i]===k?Math.max(0,Math.min(...entriesAt(i).map(e=>e.c-deckBonus(e)))):-1};
const JALOW=5500;
function jaSlip(raw,r,near,opt){
  const s=raw.toLowerCase(),n=s.length;if(opt.pure||r.en||n<2||n>70||!/^[a-z-]+$/.test(s))return r;
  const {base,l}=slips(s,near,jaSeg,n>6?3:n>4?2:1),K=520,add=[],rem=D.raw.has(s),lit=!rem&&(literal(raw,s)||D.enSet?.has(s)),go=!rem&&!lit;
  if(go&&!r.ok&&base.d)for(const v of l.filter(v=>v.g.d<base.d).slice(0,n>14?2:4)){const x=jaConvert(v.s);if(!x.ok)continue;add.push({f:x.f+K*v.e,v,c:x.c.filter(c=>c.q===v.s.length&&!/more|part/.test(c.tag)).slice(0,2)})}
  const own=base.d||base.pt?-1:kbest(r.kana),W=[];
  for(const v of l.filter(v=>!v.g.d&&!v.g.pt&&v.e<5.2&&!/^[ぁぃぅぇぉゃゅょっ]/.test(v.g.o)).slice(0,60)){const c=kbest(v.g.o);if(c>=0)W.push([c+K*v.e,v])}W.sort((a,b)=>a[0]-b[0]);
  /* 拼得通，但是词典里没有；或者最后剩一个没打完的字母。改一个键就有的，放在第二个 */
  /* 按中文拼音打的（keai → 可愛），不算按错 */const py=r.c[0]&&r.c[0].seg.length===1&&r.c[0].seg[0].k!=='ro';
  if(go&&!base.d&&own<0&&n>3&&!py)for(const [f,v] of W.slice(0,2)){const x=jaConvert(v.s);add.push({f,v,c:x.c.filter(c=>c.q===v.s.length).slice(0,1),low:1})}
  add.sort((a,b)=>a.f-b.f);
  /* 拼得通但是词典里没有、整句又很别扭（あろが頭），改过的排第一 */
  const have=new Set(r.c.slice(0,3).map(c=>c.t));let at=add[0]&&(!add[0].low||n>5&&r.c[0]&&r.c[0].seg.length>1&&add[0].f<r.f-JALOW)?0:1;
  for(const a of add.slice(0,3))for(const c of a.c){if(have.has(c.t))continue;have.add(c.t);const j=r.c.findIndex(z=>z.t===c.t);if(j>=0)r.c.splice(j,1);r.c.splice(at++,0,{...c,q:n,tag:'fix',to:a.v.s})}
  const rd=[],S=new Set([r.kana]),put=(o,v)=>{if(S.has(o)||rd.length>7||/[a-z]/.test(o))return;S.add(o);rd.push([o,v])};
  add.forEach(a=>put(a.v.g.o,a.v.s));for(const c of r.c)if(c.tag==='fix'&&c.seg.every(g=>g.r)){const k=c.seg.map(g=>g.r).join('');if(/^[ぁ-ヿ]+$/.test(k))put(hira(k),hira(k))}
  /* 能当中文拼音讲得通的（mianqiang），不猜罗马字 */
  if(!(base.d&&r.ok))W.slice(0,6).forEach(([,v])=>put(v.g.o,v.s));
  r.rd=rd;return r;
}
/* 老九键左边那一列：接下来这几个数字能拼出哪些音节 */
const t9=raw=>{const r=zhConvert(raw);r.rd=t9Read(raw,r.pre);return r};
function t9Read(raw,pre){
  const s=raw.toLowerCase(),m=/^((?:[a-z]+'?)*)([2-9]*)/.exec(s);if(!m||!m[2])return[];
  const Y=syCost(),d=m[2],o=[];for(const [y,c] of Y){const k=[...y].map(KEY9).join('');if(d.startsWith(k))o.push([y,c-k.length*1.6,k.length])}
  o.sort((a,b)=>a[1]-b[1]);const one=[...T9L[d[0]]].filter(c=>!/[iuv]/.test(c)&&!o.some(x=>x[0]===c)),h=/^[zcs]$/;
  const r=o.map(x=>x[0]).concat(d[1]==='4'?one.filter(c=>h.test(c)).map(c=>c+'h'):[],one);
  /* 现在猜的那个放最上面 */const now=pre.split("'")[(m[1].match(/[a-z]+'?/g)||[]).length],k=r.indexOf(now);if(k>0){r.splice(k,1);r.unshift(now)}
  return r.slice(0,24).map(y=>[y,m[1]+y+"'"+d.slice(y.length)]);
}

/* 词书：按等级和顺序取词 */
function book(lv){if(EBK.includes(lv))return enBook(lv);const l=lv==='x'?[]:D.deck.filter(d=>d.lv===lv).sort((a,b)=>a.o-b.o);return l.map(d=>keyOf(d))}
const sampleWords=(lv,n)=>shuf(D.deck.filter(d=>d.lv===lv&&!d.w.includes('〜'))).slice(0,n).map(d=>info(d));

/* ---------- 对外接口 ---------- */
const API={
  ja:(raw,opt)=>{const r=jaSlip(raw,jaConvert(raw,opt),opt&&opt.near,opt&&opt.noslip?{pure:1}:opt||{});if(!(opt&&opt.pure))enMore(raw,r,'ja');r.c=r.c.map(c=>({...c,ruby:c.seg.flatMap(g=>align(g.s,g.r)).map(x=>x.slice(0,2))}));return r},
  zh:(raw,o)=>{const m=o&&o.m;return m==='wb'||m==='sk'?codeOf(m,raw):m==='sp'?enSp(raw,spConvert(raw)):m==='9'?t9(raw):enMore(raw,o&&o.noslip?zhConvert(raw):zhSlip(raw,zhConvert(raw),o&&o.near),'zh')},hand,hasCode:k=>!!CT[k],
  loadCode:async k=>{if(!CT[k])loadCode(k,await getText(k+'.txt'));return true},en:enConvert,enWords,enCheck,enNext,zhToEn,
  words:(seg)=>words(seg),analyze,cut,zhToJa,zhWords,detail,quiz,search,sampleWords,book,
  brief:k=>{if(k.startsWith('e:'))return enInfo(k.slice(2));const d=byKey(k);if(!d)return null;const e=!d.x&&D.exs?D.exs[d.id][1][0]:null;return{...info(d),face:[d.w,...d.alt].find(x=>[...x].some(isKanji))||d.w,ex:e||null}},kana:s=>plainKana(s),
  infos:keys=>keys.map(k=>{if(k.startsWith('e:'))return D.ew?enInfo(k.slice(2)):null;const d=byKey(k);return d?info(d):null}),
  hist:(list)=>{for(const [k,n] of list)D.hist.set(k,n)},raws:(l)=>{for(const [k,t,seg] of l)D.raw.set(k,{t,seg})},
  learn:(k)=>{for(const x of [].concat(k))D.hist.set(x,(D.hist.get(x)||0)+1)},forget:k=>{D.hist.delete(k)},
  fuzzy:f=>{D.fuzzy=f},clear:()=>{D.hist.clear();D.raw.clear();D.uw.clear()},uws:l=>{for(const [k,v] of l)if(v)D.uw.set(k,v);else D.uw.delete(k)},learnWord:o=>[].concat(o).map(learnWord).filter(Boolean),
};
let getText=async f=>{const r=await fetch('data/'+f);if(!r.ok)throw new Error(f+' '+r.status);return r.text()};
async function boot(get,step){
  const [conn,lex,kanji,deck]=await Promise.all([get('conn.json'),get('lex.txt'),get('kanji.txt'),get('deck.json')]);
  try{loadLm(await get('lm.txt'))}catch(e){}
  try{loadMx(await get('mx.txt'))}catch(e){}
  loadLex(lex,conn);loadKanji(kanji);loadDeck(deck);step('ja');
  D.mean=await get('mean.txt');buildMix();buildZ2J();step('mix');
  loadZh(...await Promise.all([get('zh.txt'),get('zh2.txt'),get('zhq.txt')]));step('zh');
  const [en,ext,ex,ew,jd,nx]=await Promise.all(['en.txt','ext.txt','examples.json','ew.txt','jd.txt','nx.txt'].map(get));
  loadExt(ext);D.exs=JSON.parse(ex);loadEn(en,ew,jd,nx);step('all');
}
if(typeof module!=='undefined'&&module.exports)module.exports={fullPY,zhSeg,jaSeg,slips,API,boot,D,jaConvert,align,deinflect,lookup,conj,howToType,hira,kata,analyze,words,cut,loadCode,SP,spFull};
else if(typeof self!=='undefined'&&self.importScripts){
  const total={};let got=0;
  const get=async f=>{
    const r=await fetch('data/'+f);if(!r.ok)throw new Error(f+' '+r.status);
    if(!r.body)return r.text();
    const rd=r.body.getReader(),dec=new TextDecoder();let s='';
    for(;;){const{done,value}=await rd.read();if(done)break;got+=value.length;s+=dec.decode(value,{stream:true});postMessage({got})}
    return s+dec.decode();
  };
  onmessage=async e=>{const{id,fn,args}=e.data;try{postMessage({id,r:await API[fn](...args)})}catch(x){postMessage({id,err:String(x&&x.stack||x)})}};
  boot(get,s=>postMessage({step:s})).catch(x=>postMessage({fail:String(x)}));
}
