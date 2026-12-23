/* 用词库例句量整句转换的准确率：读音 → 汉字 */
const fs=require('fs');const E=require('../web/engine.js');const dir=(process.argv[2]||__dirname+'/../web/data')+'/',base=__dirname+'/../web/data/';
(async()=>{await E.boot(async f=>fs.readFileSync((fs.existsSync(dir+f)?dir:base)+f,'utf8'),()=>{});
 const ex=E.D.exs.filter((x,i)=>i%Number(process.argv[3]||25)===0);let n=0,ok=0,t5=0,ch=0,chok=0;const bad=[];const t=Date.now();
 for(const x of ex)for(const [rb] of x[1]){const s=rb.replace(/\*/g,'').replace(/\{([^|]*)\|[^}]*\}/g,'$1').replace(/[。、？！?!]/g,''),r=E.hira(rb.replace(/\*/g,'').replace(/\{[^|]*\|([^}]*)\}/g,'$1').replace(/[。、？！?!]/g,''));
  if(/[^ぁ-ゖー]/.test(r)||r.length>30)continue;n++;const c=E.jaConvert(r).c.filter(c=>c.q===r.length);const nz=t=>t;if(c[0]&&nz(c[0].t)===nz(s))ok++;else if(bad.length<40)bad.push(s+' ✗ '+(c[0]&&c[0].t));if(c.slice(0,6).some(y=>y.t===s))t5++}
 console.log(process.argv[2]||'cur','sent',n,'top1',(ok/n*100).toFixed(1),'top6',(t5/n*100).toFixed(1),((Date.now()-t)/n).toFixed(1)+'ms');if(process.argv[4])console.log(bad.join('\n'))})();
