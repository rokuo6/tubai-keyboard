const fs=require('fs'),P='/home/user/kana-ime/web/';const E=require(P+'engine.js');
exports.E=E;exports.up=()=>E.boot(async f=>fs.readFileSync(P+'data/'+f,'utf8'),()=>{});
if(require.main===module)exports.up().then(()=>{for(const q of process.argv.slice(2)){const [L,r]=q.includes(':')?q.split(':'):['zh',q];const t=performance.now(),x=E.API[L](r,L==='zh'?{m:/\d/.test(r)?'9':'26'}:undefined);console.log(r,'→',x.pre,'|',x.c.slice(0,9).map(c=>c.t+(c.tag?'~'+c.tag:'')).join(' '),x.rd?'| 读音 '+JSON.stringify(x.rd):'',(performance.now()-t).toFixed(0)+'ms')}})
