/* 日语：每个词打全了排第几，有没有释义 */
const fs=require('fs'),W=(process.argv[3]||'/home/user/kana-ime/web')+'/',E=require(W+'engine.js');
(async()=>{await E.boot(async f=>fs.readFileSync(W+'data/'+f,'utf8'),()=>{});const b=[0,0,0,0,0],bad=[],nog=[];const seen=new Set();let half=0,hn=0;const hb=[];
for(const l of fs.readFileSync(process.argv[2],'utf8').split('\n')){if(!l||l[0]==='#')continue;const [w,r0]=l.split(' '),r=r0||w;if(seen.has(w))continue;seen.add(w);const c=E.jaConvert(r).c,k=c.findIndex(x=>x.t===w);b[k<0?4:k<1?0:k<5?1:k<12?2:3]++;if(k!==0)bad.push(w+(k<0?'✗':k+1)+'('+(c[0]&&c[0].t)+')');
 if(!E.lookup(w,r)&&!/^[ぁ-ゖー]+$/.test(w))nog.push(w)}
console.log('词',seen.size,'第1/前5/前12/更后/没有',b.join(' '));console.log(bad.join(' '));console.log('没释义',nog.length,nog.join(' '))})();
