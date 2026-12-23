const fs=require('fs'),path=require('path');const E=require('../web/engine.js');const dir=path.join(__dirname,'../web/data/');
(async()=>{
  let t=Date.now();await E.boot(async f=>fs.readFileSync(dir+f,'utf8'),s=>{console.log(s,Date.now()-t);t=Date.now()});
  const ja=s=>{const a=performance.now();const r=E.API.ja(s);return[s,'→',r.pre,'|',r.c.slice(0,9).map(c=>c.t+(c.tag?'~'+c.tag:'')).join(' '),(performance.now()-a).toFixed(0)+'ms'].join(' ')};
  if(process.argv[2]){for(const s of process.argv.slice(2))console.log(/^z:/.test(s)?E.API.zh(s.slice(2)).c.slice(0,9).map(c=>c.t).join(' '):ja(s));return}
  for(const s of 'keaii keai xuesheng mianqiang gakkou gakou gatsukou kiyou kyou toukyou tokyo onna minna konnichiwa konnichiha shiberu shibemasu tabemasu chibemashita watashihagakuseidesu wohaxueshengdesu kyouhagakkouniikimasu jintianhaxuexiaoniikimasu maogaxihuandesu nihongowobenkyoushiteimasu ribenyu riben koohii ko-hi- kawaii kireidane arigatou ohayougozaimasu sumimasen shinjuku chotto chiyotto kippu kitsupu isshoni byouin beautiful sh k ka mianq xih oishii meiwei taberu yomu shu shujin denwabangou ashitaamegafurutoomoimasu'.split(' '))console.log(ja(s));
  const zh=s=>{const a=performance.now();const r=E.API.zh(s);return[s,'→',r.pre,'|',r.c.slice(0,8).map(c=>c.t).join(' '),(performance.now()-a).toFixed(0)+'ms'].join(' ')};
  for(const s of "keai woyaoquxuexiao zheshishenme nihao wm xx xiangshang xian xi'an jintiantianqizenmeyang women64426 64426 wobuzhidaozenmeshuo neijuan bucuo haochi mingtianjian xiexienidebangzhu shurufa woxihuanxueriyu s zh zenmeb".split(' '))console.log(zh(s));
  console.log(E.API.en('schoo').c.slice(0,6).map(c=>c.t),E.API.en('teh').c.slice(0,6).map(c=>c.t),E.API.enToJa('school').map(x=>x.w),E.API.zhToJa('喜欢').map(x=>x.w),E.API.zhToJa('可爱').map(x=>x.w));
  for(const s of ['食べました','行かなければ','食べたくなかった','読んでいます','美しかった','来なかった','勉強しています','飲ませられた','かわいくない','静かな','行ってください','食べられない','死んじゃう']){const l=E.lookup(s);console.log(s,l&&[l.d.w,l.form])}
  console.log(JSON.stringify([['学校','がっこう'],['食べる','たべる'],['可愛い','かわいい'],['今日','きょう'],['一昨日','おととい'],['勉強','べんきょう'],['人々','ひとびと'],['お母さん','おかあさん'],['引っ越し','ひっこし']].map(x=>E.align(...x))));
  console.log(E.API.words(E.API.ja('watashihakinougakkouniikimashita').c[0].seg).map(w=>w.s+':'+w.w+':'+(w.form||'')+':'+w.zh.slice(0,12)));
  console.log(E.analyze('昨日はとても楽しかったです。また一緒に遊びましょう').map(w=>w.s+':'+w.w+':'+(w.form||'')));
  const d=E.API.detail('学校|がっこう');console.log(JSON.stringify(d).slice(0,1500));console.log(E.howToType('がっこう'),E.API.search('可爱').map(x=>x.w).slice(0,8),E.API.search('mianqiang').map(x=>x.w).slice(0,6));
})();
