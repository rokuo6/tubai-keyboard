/* 电脑版的词库：把手机引擎里的数据整理成脚本好读的样子 → pc/rime/lua/tubai/ */
const fs=require('fs'),path=require('path');const E=require('../web/engine.js'),D=E.D;const dir=path.join(__dirname,'../web/data/'),out=path.join(__dirname,'rime/lua/tubai/');
const src=fs.readFileSync(path.join(__dirname,'../web/engine.js'),'utf8');
/* 引擎里没有导出的几样，单独取出来 */
const X=new Function('module','require',src+'\n;return{ROMA,PY:[...PY],LIT,RULES,PART,FUNC:[...FUNC],kindOf,entriesAt,bestLex,PYPRE:[...PYPRE]}');
(async()=>{
 const get=async f=>fs.readFileSync(dir+f,'utf8');const mod={exports:{}};const I=X(mod,require);await mod.exports.boot(get,()=>{});const D=mod.exports.D,hira=mod.exports.hira;
 const W=(f,t)=>{fs.writeFileSync(out+f,t);console.log(f,(Buffer.byteLength(t)/1024|0)+'K')};
 W('lex.txt',fs.readFileSync(dir+'lex.txt','utf8').trimEnd());
 fs.copyFileSync(__dirname+'/../web/data/lm.txt',out+'lm.txt');
 fs.writeFileSync(out+'conn.bin',Buffer.from(D.M.buffer,D.M.byteOffset,D.M.byteLength));
 /* 拼音表：1 汉字拼音（指回词库），2 中文意思 */
 const K=new Map();D.MK.forEach((k,i)=>{const v=D.MV[i],kind=v[4];let t;
  if(kind==='0'||kind==='3')t=(kind==='3'?'b':'a')+v.slice(5);
  else{const d=D.deck[+v.slice(5)],r=hira(d.r.replace(/[〜～]/g,'')),s=kind==='4'?d.alt[0]:d.w.replace(/[〜～]/g,'');const e=I.bestLex(r,s)||{p:D.noun,c:6200};
   const c=d.lv>3?(d.lv>4?2500:2900)+(kind==='2'?1000:0):Math.min(5200,Math.max(e.c,2800))+(kind==='2'?1300:0)+(5-d.lv)*250;t='m'+[s,r,e.p,c].join(',')}
  const l=K.get(k);if(l)l.push([v.slice(0,4),t]);else K.set(k,[[v.slice(0,4),t]])});
 const keys=[...K.keys()];for(let i=1;i<keys.length;i++)if(Buffer.compare(Buffer.from(keys[i-1]),Buffer.from(keys[i]))>=0)throw Error('顺序不对 '+keys[i]);
 for(let i=1;i<D.R.length;i++)if(Buffer.compare(Buffer.from(D.R[i-1]),Buffer.from(D.R[i]))>=0)throw Error('顺序不对 '+D.R[i]);
 W('mix.txt',keys.map(k=>k+'\t'+K.get(k).map(x=>x[0]+x[1]).join('\t')).join('\n'));
 /* 词典：写法 读音 难度 别的写法 中文 活用 词频；前面是词书，后面是补充的词 */
 const kinds=x=>[...I.kindOf(x)].join('.');const clean=t=>t.replace(/[\t\n]/g,' ');
 const row=d=>[d.w,d.r,d.lv,d.alt.join('・'),clean(d.zh),kinds(d),d.x?d.rk:''].join('\t');
 W('words.txt',D.deck.map(row).concat(D.ext.map(row)).join('\n'));
 const n=D.deck.length,id=d=>d.x?n+ +d.id.slice(1):d.id;
 W('skel.txt',[...D.skel].map(([k,l])=>k+'\t'+l.map(id).join(' ')).join('\n'));
 W('en.txt',fs.readFileSync(dir+'en.txt','utf8').trimEnd());
 const q=s=>JSON.stringify(s),list=l=>'{'+l.join(',')+'}';
 W('tables.lua',['-- 自动生成（pc/build.js），不要手改','local T={}',
  'T.nl='+D.nl,'T.bosR='+D.bosR,'T.eosL='+D.eosL,'T.noun='+D.noun,'T.ndeck='+n,
  'T.pos='+list(D.pos.map(p=>`{${p[0]},${p[1]},${q(p[2])}}`)),
  'T.roma='+list(Object.entries(I.ROMA).map(([k,v])=>`{${q(k)},${q(v)}}`)),
  'T.py='+q(I.PY.join(' ')),'T.pypre='+q(I.PYPRE.join(' ')),
  'T.lit='+list(Object.entries(I.LIT).map(([k,v])=>`[${q(k)}]=${q(v)}`)),
  'T.rules='+list(I.RULES.map(r=>list(r.map(q)))),'T.func='+list(I.FUNC.map(x=>`[${q(x)}]=true`)),
  'T.part='+list(Object.keys(I.PART).map(x=>`[${q(x)}]=true`)),
  ...[['wa',D.wa],['wo',D.wo],['he',D.he]].map(([k,e])=>`T.${k}={s=${q(e.s)},r=${q(e.r)},p=${e.p},c=${e.c}}`),'return T',''].join('\n'));
 console.log('拼音',keys.length,'读音',D.R.length,'词',n,D.ext.length);
})();
