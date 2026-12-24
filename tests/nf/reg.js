/* 真句子对比：旧引擎和新引擎打同一串字母，第一个候选对不对。reg.js zh|zha|ja 份数 第几份 */
const fs=require('fs'),cp=require('child_process');const O=process.argv[5]||__dirname+'/../wbase',N='/home/user/kana-ime/web';const [,,K,m,i]=process.argv;
const H=r=>{const h=n0.howToType(r);return h.map(x=>x.t).join('').replace(/[^a-z\-']/g,'')};let n0;
const load=async W=>{const E=require(W+'/engine.js');await E.boot(async f=>fs.readFileSync(W+'/data/'+f,'utf8'),()=>{});return E};
(async()=>{const o=await load(O),n=await load(N);n0=n;let L=[];
if(K!=='ja'){const S=new Set();for(const x of n.D.exs)for(const e of x[1])for(const t of String(e[1]).match(/[\u4e00-\u9fff]{4,14}/g)||[])S.add(t);const a=[...S].filter((x,j)=>j%m==i).slice(0,900);
 const py=JSON.parse(cp.execFileSync('python3',['-c',"import sys,json;from pypinyin import lazy_pinyin;print(json.dumps([[y.replace('ü','v') for y in lazy_pinyin(w,v_to_u=False)] for w in json.load(sys.stdin)]))"],{input:JSON.stringify(a)}));
 L=a.map((t,j)=>[t,py[j].map((y,q)=>K==='zha'&&q%3===2?y[0]:y).join('')])}
else for(const x of n.D.exs.filter((x,j)=>j%m==i))for(const [rb] of x[1]){const s=rb.replace(/\*/g,'').replace(/\{([^|]*)\|[^}]*\}/g,'$1').replace(/[。、？！?!]/g,''),r=n.hira(rb.replace(/\*/g,'').replace(/\{[^|]*\|([^}]*)\}/g,'$1').replace(/[。、？！?!]/g,''));if(/[^ぁ-ゖー]/.test(r)||r.length>24)continue;L.push([s,H(r)])}
const c=(E,x)=>K==='ja'?E.API.ja(x,{noslip:1}):E.API.zh(x,{noslip:1});let ok=0,on=0,t0=0,t1=0;const w=[];
for(const [t,x] of L){let s=performance.now();const a=c(o,x).c[0]?.t;t0+=performance.now()-s;s=performance.now();const b=c(n,x).c[0]?.t;t1+=performance.now()-s;if(a===t)ok++;if(b===t)on++;if(a!==b)w.push((a===t?'✗坏 ':b===t?'好 ':'　 ')+x+'  '+a+' → '+b+(a!==t&&b!==t?'  ('+t+')':''))}
console.log(K,i,'句',L.length,'旧对',ok,'新对',on,'毫秒',(t0/L.length).toFixed(1),(t1/L.length).toFixed(1));w.sort();console.log(w.filter(x=>x[0]==='✗').slice(0,14).join('\n'));console.log(w.filter(x=>/[a-zA-Z]/.test(x.split(' → ')[1])).slice(0,8).join('\n'))})();
