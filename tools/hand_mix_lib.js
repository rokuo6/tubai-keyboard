const fs=require('fs');const W='/home/user/kana-ime/web/',HW=require(W+'hand.js'),J=n=>JSON.parse(fs.readFileSync(__dirname+'/hw/'+n+'.json','utf8'));
HW.load(fs.readFileSync(__dirname+'/hw/'+(process.env.HF||'hand_hold')+'.txt','utf8'));const EN=fs.readFileSync(W+'data/en.txt','utf8');HW.words(EN);
let seed=+process.env.SEED||7;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;
const mess=(st,z=1)=>{const sh=(rnd()-.5)*.25*z,sq=1+(rnd()-.5)*.4*z;return st.map(s=>{const ox=(rnd()-.5)*18*z,oy=(rnd()-.5)*18*z,k=1+(rnd()-.5)*.2*z;return s.map(([x,y])=>[(x*k+y*sh)*sq+ox+(rnd()-.5)*8*z,y*k+ox*.2+oy+(rnd()-.5)*8*z])})};
const T=J('letters_test'),ja=J('tja'),zh=J('tzh');const pick=(a,n)=>{const o=[];for(let i=0;i<n;i++)o.push(a[rnd()*a.length|0]);return o};
const Hh={};for(const c of 'acemnorsuvwxz')Hh[c]=[.45,.55];for(const c of 'gpqy')Hh[c]=[.45,.8];for(const c of 'bdfhklt')Hh[c]=[0,1];Hh.i=[.2,.8];Hh.j=[.2,1.1];
const word=w=>{let x=0;const f=rnd()*5|0,o=[];for(const c of w){const s=mess(T[c][f]||T[c][0],.5),[t,h]=Hh[c];let a=1e9,b=-1e9,q=1e9,z=-1e9;for(const p of s)for(const[u,v]of p){a=Math.min(a,u);b=Math.max(b,u);q=Math.min(q,v);z=Math.max(z,v)}const k=h*100/Math.max(z-q,(b-a)*.6,1);for(const p of s)o.push(p.map(([u,v])=>[x+(u-a)*k,t*100+(v-q)*k]));x+=(b-a)*k+8+rnd()*10}return o};
const multi=(w,d)=>{let x=0;const o=[];for(const c of w){for(const s of mess(d[c],.6))o.push(s.map(([a,b])=>[a+x,b]));x+=285+rnd()*30}return o};
const kana=Object.keys(ja).filter(c=>/[ぁ-んァ-ヺ]/.test(c)&&!/[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮゐゑヰヱ]/.test(c)),kj=Object.keys(ja).filter(c=>/[一-鿿]/.test(c)),kz=Object.keys(zh);
const lv={};for(const l of fs.readFileSync(W+'data/hand.txt','utf8').split('\n')){const a=l.split('\t');if(a[2])lv[a[0]]=a[2]}
const words=EN.split('\n').slice(0,2500).filter(w=>/^[a-z]{2,8}$/.test(w));
const JW='学校 学生 明日 天気 友達 勉強 電話 会議 日本語 先生 時間 今日 仕事 家族 新聞 図書館 自転車 病院 食べ物 飲み物 大学 駅前 会社 旅行 料理 音楽 映画 写真 名前 意味'.split(' ').filter(w=>[...w].every(c=>ja[c])),ZW='学校 学生 明天 天气 朋友 学习 电话 会议 日本 老师 时间 今天 工作 家人 新闻 图书馆 自行车 医院 食物 饮料 大学 公司 旅行 料理 音乐 电影 照片 名字 意思 谢谢'.split(' ').filter(w=>[...w].every(c=>zh[c]));
const set={字母:Object.entries(T).flatMap(([c,l])=>pick(l,4).map(s=>[c,mess(s,.8)])),假名:[...kana,...kana].map(c=>[c,mess(ja[c])]),日文汉字:pick(kj.filter(c=>lv[c]&&lv[c][0]<3),250).map(c=>[c,mess(ja[c])]),中文汉字:pick(kz.filter(c=>lv[c]&&lv[c][1]<3),250).map(c=>[c,mess(zh[c])]),英文词:pick(words,150).map(w=>[w,word(w)]),日文词:JW.map(w=>[w,multi(w,ja)]),中文词:ZW.map(w=>[w,multi(w,zh)])};
module.exports={HW,set,EN,W,fs};
