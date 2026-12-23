/* 统计例句里真正用到的词性编号，给连接矩阵压缩当权重 */
const fs=require('fs');const E=require('../web/engine.js');const dir=process.argv[2]+'/',base=__dirname+'/../web/data/';const ids=JSON.parse(fs.readFileSync(dir+'ids.json'));
(async()=>{await E.boot(async f=>fs.readFileSync((fs.existsSync(dir+f)?dir:base)+f,'utf8'),()=>{});const l={},r={};
 E.D.exs.forEach((x,i)=>{if(i%25===0)return;for(const [rb] of x[1]){const k=E.hira(rb.replace(/\*/g,'').replace(/\{[^|]*\|([^}]*)\}/g,'$1').replace(/[。、？！?!]/g,''));if(/[^ぁ-ゖー]/.test(k)||k.length>30)continue;const c=E.jaConvert(k,{path:1});for(const e of c.top||[]){const p=E.D.pos[e.p],a=ids.l[p[0]],b=ids.r[p[1]];l[a]=(l[a]||0)+1;r[b]=(r[b]||0)+1}}});
 fs.writeFileSync(__dirname+'/usage.json',JSON.stringify({l,r}));console.log(Object.keys(l).length,Object.keys(r).length)})();
