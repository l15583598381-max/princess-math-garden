import {createLocalApi} from './garden-api.mjs';
import {series,names,size,pool,choices} from './deck.mjs';
import {playStars,starStage} from './starlight.mjs';

const $=id=>document.getElementById(id);
const key='princess-pages-', profile=key+'player-v1', settings=key+'settings-v2';
const dialog=$('panel'), content=$('content');
const films=['xingling','flower','bell'], titles=['点亮小星星','魔法花开啦','小小数学家'];
let api,player,me,question,options,locked=false,sound=true,ctx;
const call=(path,data)=>api(path,data,player);
const uuid=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
const label=()=>options.mode==='add'?options.max+' 以内加减法':options.table?options.table+' 的乘法口诀':'九九乘法表';
const read=k=>JSON.parse(localStorage.getItem(k)||'null');
const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
function failure(e){
 $('error').hidden=false;
 $('error').textContent='保存进度时遇到了问题，请检查浏览器存储空间并刷新。';
 console.error(e);
}
window.addEventListener('unhandledrejection',e=>failure(e.reason));
function chime(notes){
 if(!sound)return;
 try{
  ctx??=new (window.AudioContext||window.webkitAudioContext)();
  if(ctx.state==='suspended')ctx.resume();
  notes.forEach((hz,i)=>{
   const t=ctx.currentTime+i*.095,osc=ctx.createOscillator(),gain=ctx.createGain();
   osc.frequency.value=hz;gain.gain.setValueAtTime(.001,t);
   gain.gain.exponentialRampToValueAtTime(.075,t+.015);gain.gain.exponentialRampToValueAtTime(.001,t+.54);
   osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+.55);
  });
 }catch{}
}
function soundIcon(){
 $('sound').innerHTML='<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4 5 9H2v6h3l6 5Z"/><path d="'+(sound?'M15 8q4 4 0 8m3-11q7 7 0 14':'M15 9l6 6m0-6-6 6')+'"/></svg>';
 $('sound').setAttribute('aria-pressed',sound);
}
$('sound').onclick=()=>{sound=!sound;soundIcon();save(key+'audio',sound);chime([660,880]);};
function art(id,large=false){
 const [tier,n]=id.split('-').map(Number),name=names[tier*16+n];
 const style='--x:'+(n%4*100/3)+'%;--y:'+(Math.floor(n/4)*100/3)+'%';
 return '<span class="card t'+tier+(large?' big':'')+'" style="'+style+'"><span class="face"></span><span class="gloss"></span><span class="lace"></span><small>'+['★','★★','★★★'][tier]+'</small><span class="caption">'+name+'公主</span></span>';
}
function update(){
 const count=Object.keys(me.cards).length,done=me.correct%10;
 $('collected').textContent=count+' / '+size;
 const display=[...new Set([me.last,'2-15','1-0','0-9','2-4'].filter(Boolean))].slice(0,3);
 $('fan').innerHTML=[display[1],display[0],display[2]].map(id=>art(id)).join('');
 $('progress').textContent=done+' / 10';
 $('stars').innerHTML=Array.from({length:10},(_,i)=>'<span class="'+(i<done?'lit':'')+'">★</span>').join('');
 $('note').textContent=(me.correct>=10?'▶ 看视频　':'')+'再答对 '+(10-done)+' 题收信';
}
function panel(title,html,style=''){
 $('heading').textContent=title;
 content.innerHTML=html;
 dialog.className=style;
 $('close').hidden=dialog.classList.contains('draw');
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function close(){
 if(dialog.classList.contains('draw'))return;
 content.querySelector('video')?.pause();
 dialog.close();content.replaceChildren();
}
$('close').onclick=close;
dialog.oncancel=e=>{e.preventDefault();close();};
dialog.onclick=e=>{
 if(e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
};
async function next(){
 locked=true;
 $('mode').textContent=label()+' ﹀';
 const q=await call('question',options);
 question=q;
 $('sum').textContent=q.a+' '+q.op+' '+q.b;
 $('result').textContent='?';
 $('tip').textContent='点一下正确答案';
 $('answers').innerHTML=choices(q).map(v=>'<button>'+v+'</button>').join('');
 $('hint').hidden=false;
 locked=false;
}
$('answers').onclick=async e=>{
 const button=e.target.closest('button');
 if(!button||button.disabled||locked)return;
 locked=true;
 const result=await call('answer',{question:question.id,answer:Number(button.textContent),requestId:uuid()});
 me={...me,...result};
 if(!result.isCorrect){
  button.disabled=true;chime([349]);
  $('tip').textContent='再想一想，你可以的！';
  locked=false;return;
 }
 $('result').textContent=button.textContent;
 chime([523,659,784]);
 await draw();
};
$('hint').onclick=()=>{
 const {a,b,op}=question;
 $('tip').textContent=op==='+'?'从 '+a+' 开始，往后数 '+b+' 个数。':op==='−'?'有 '+a+' 颗星，拿走 '+b+' 颗，还剩几颗？':'有 '+b+' 组，每组 '+a+' 颗星，一共有几颗？';
};
async function draw(){
 locked=true;
 const id=me.unopened;
 const tier=Number(id[0]),milestone=me.correct%10===0;
 const number=pool.indexOf(id)+1;
 const intro='答对啦！';
 const title=me.correct%size===0?'集齐 48 位公主啦！':milestone?'收到公主来信啦！':['蓝晶闪耀','蔷薇绽放','炫彩降临'][tier];
 const details=series[tier]+'卡　✦　编号 '+String(number).padStart(2,'0');
 const actions=(milestone?'<button class="primary" id="watch">▶ 看公主来信</button>':'')+
  '<button class="'+(milestone?'quiet':'primary')+'" id="continue">下一题</button>';
 panel(intro,starStage(art(id,true),details),'draw ceremony rarity'+tier);
 const done=()=>{
  dialog.classList.replace('draw','reveal');
  $('close').hidden=false;
  $('heading').textContent=title;
  $('rewardActions').innerHTML=actions;
  $('rewardActions').removeAttribute('aria-hidden');
  $('prize').removeAttribute('aria-hidden');
  $('continue').onclick=close;
  if(milestone)$('watch').onclick=()=>watch((me.correct/10-1)%3);
 };
 try{
  await playStars(dialog,tier,sound?ctx:null);
 }catch(e){console.warn('动画已跳过',e);}
 try{
  me={...me,...await call('reveal',{id})};
  update();await next();
 }catch(e){
  failure(e);
 }finally{
  done();
  if(locked){$('continue').textContent='重新加载';$('continue').onclick=()=>location.reload();}
 }
}
function showCard(id){
 const i=pool.indexOf(id);
 panel(names[i]+'公主',
  '<div class="treasure">'+art(id,true)+'</div><p>'+series[Math.floor(i/16)]+'卡　✦　编号 '+String(i+1).padStart(2,'0')+'</p>'+
  '<button class="primary" id="continue">返回卡册</button>','reveal');
 $('continue').onclick=album;
}
function album(){
 const owned=pool.filter(id=>me.cards[id]);
 const unseen=pool.filter(id=>!me.cards[id]);
 panel('我的卡册 · '+owned.length+' / '+size,
 '<p>每轮 48 张，集齐后开始新一轮</p><div class="collection">'+
 owned.map(id=>'<button data-card="'+id+'">'+art(id)+'</button>').join('')+
 unseen.map(id=>'<span class="missing t'+id[0]+'">✧</span>').join('')+'</div><button id="back" class="primary">去答题</button>','book');
 $('back').onclick=close;
 content.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>showCard(b.dataset.card));
}
$('album').onclick=album;
function watch(i){
 panel(titles[i],'<video id="movie" controls playsinline webkit-playsinline poster="./garden.webp" src="./'+films[i]+'.mp4"></video><p id="movieTip">星铃公主 · 中文合成配音</p><button class="primary" id="again">继续答题</button>','cinema');
 $('again').onclick=close;
 $('movie').play().catch(()=>{if($('movieTip'))$('movieTip').textContent='点播放键听星铃公主说话';});
}
$('film').onclick=()=>{
 panel('公主来信','<p>每答对 10 题，收到一封有声来信</p>'+titles.map((t,i)=>'<button class="letter" '+(me.correct<10*(i+1)?'disabled':'')+'>'+t+'<b>'+(me.correct<10*(i+1)?(10*(i+1))+' 题解锁':'▶ 播放')+'</b></button>').join('')+'<button class="primary" id="back">去答题</button>');
 content.querySelectorAll('.letter').forEach((b,i)=>b.onclick=()=>watch(i));
 $('back').onclick=close;
};
$('mode').onclick=()=>{
 const list=(mul)=>Array.from({length:10},(_,i)=>{
  const n=mul?i:(i+1)*10,selected=mul?options.mode==='multiply'&&options.table===n:options.mode==='add'&&options.max===n;
  return '<button class="'+(selected?'on':'')+'" data-'+(mul?'table':'max')+'="'+n+'">'+(n||'全部')+'</button>';
 }).join('');
 panel('想练哪一种？','<h3>加减法 · 几以内</h3><div class="levels">'+list(false)+'</div><h3>九九乘法表</h3><div class="levels">'+list(true)+'</div><p>点一下就开始</p>');
 content.querySelectorAll('.levels button').forEach(b=>b.onclick=async()=>{
  options=b.dataset.max?{mode:'add',max:+b.dataset.max,table:0}:{mode:'multiply',max:9,table:+b.dataset.table};
  save(settings,options);await next();close();
 });
};
$('record').onclick=async()=>{
 const {rows}=await call('leaderboard?mode=all');
 panel('我的成绩','<div class="stats"><div><b>'+me.correct+'</b>答对</div><div><b>'+me.total+'</b>作答</div><div><b>'+(me.total?Math.round(me.correct/me.total*1000)/10+'%':'—')+'</b>正确率</div></div><h3>本机记录</h3><div id="ranks"></div><p>满 10 次作答后上榜，重试也计入次数。<br>成绩和卡片只保存在当前浏览器里，<br>不会同步到其他手机。</p><button id="back" class="primary">继续答题</button>');
 for(const [i,r] of rows.entries()){
  const el=document.createElement('div');el.textContent=(i+1)+'　'+r.nickname+'　'+r.accuracy+'%';$('ranks').append(el);
 }
 $('back').onclick=close;
};
async function start(){
 api=createLocalApi(localStorage,uuid);
 player=read(profile);
 if(!player){
  const p=await call('player',{nickname:'小星星'});
  player={id:p.id,secret:p.secret,nickname:p.nickname};save(profile,player);
 }
 me=await call('me');sound=read(key+'audio')??true;soundIcon();
 const old=read(key+'question-v1');
 options=read(settings)||{mode:old?.mode||'add',max:old?.max||10,table:0};
 if(me.unopened)await draw();else {update();await next();}
}
start().catch(failure);

