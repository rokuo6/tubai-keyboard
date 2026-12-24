/* 加词前后，同一串拼音的第一个候选变了哪些 */
const fs=require('fs');const load=async W=>{const E=require(W+'/engine.js');await E.boot(async f=>fs.readFileSync(W+'/data/'+f,'utf8'),()=>{});return E};
(async()=>{const O=await load(process.argv[2]),N=await load(process.argv[3]);const P=f=>new Map(fs.readFileSync(f+'/data/zh.txt','utf8').split('\n').map(l=>l.split('\t')));const a=P(process.argv[2]),b=P(process.argv[3]);const o=[];let n=0,un=0;
for(const [k,v] of b){if(a.get(k)===v||!k.includes("'"))continue;n++;const r=k.replace(/'/g,''),x=O.API.zh(r,{noslip:1}).c[0]?.t,y=N.API.zh(r,{noslip:1}).c[0]?.t;if(x!==y)(a.get(k)||'').match(/[^0-9a-z ]+/g)?.includes(x)?o.push(x+'→'+y):un++}
console.log('改动的拼音',n,'；原来是拼凑的、现在成词',un,'；原来是词、现在换了',o.length);console.log(o.join('  '))})();
