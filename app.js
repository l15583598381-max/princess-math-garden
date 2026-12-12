import {createLocalApi} from './local-api.mjs';
const practiceApi=createLocalApi(localStorage);
import {cardHTML,names} from './art.mjs';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const KEY='princess-pages-player-v1',QUESTION='princess-pages-question-v1',PENDING='princess-pages-pending-v1';
let identity=null,me={total:0,correct:0,cards:{}},question=null,answer='',busy=false,solved=false,mode='add',max=10,table=0,page='play',albumFilter='all',rankFilter='all',pending=null,requestSequence=0;
try{identity=JSON.parse(localStorage.getItem(KEY));pending=JSON.parse(localStorage.getItem(PENDING));}catch{}
function remember(key,data){try{localStorage.setItem(key,JSON.stringify(data));}catch{toast('浏览器无法保存身份，关闭页面后可能丢失。请检查存储设置。');}}
async function api(path,body){return practiceApi(path,body,identity);}

let toastTimer;
function toast(text){$('#toast').textContent=text;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,4500);}
function feedback(text,kind=''){$('#feedback').textContent=text;$('#feedback').className='feedback '+kind;}
function setBusy(value){busy=value;$$('.keypad button,[data-mode],[data-range],#moreRange,#tableSelect,#hint').forEach(b=>b.disabled=value);$('#submit').disabled=value;$('#submit').textContent=value?'正在整理练习…':!identity?'设置昵称，开始练习':pending?'重试提交答案':solved?'继续下一题':!question?'加载题目':'提交答案，收集公主卡';}
function updateStats(){
 $('#profile').textContent=identity?'✧ '+identity.nickname:'✧ 设置昵称';
 $('#solvedStat').textContent=me.correct;$('#accuracyStat').textContent=me.total?(me.correct/me.total*100).toFixed(1)+'%':'—';
 const unique=Object.keys(me.cards).length;$('#albumCount').textContent=unique+'/9';$('#cardsStat').textContent=Object.values(me.cards).reduce((a,b)=>a+b,0);
 const progress=me.correct%10;$('#progressDots').innerHTML=Array.from({length:10},(_,i)=>`<i class="${i<progress?'filled':''}"></i>`).join('');
 $('#progressText').textContent=progress+' / 10 题 · 累计 '+me.correct+' 题';$('#videoLock').hidden=me.correct>=10;$('#videoArea').hidden=me.correct<10;
 $('#lockMessage').textContent=`再答对${10-me.correct}道题，公主就在这里等你。`;
 $('#rewardCount').textContent=`已解锁 ${Math.floor(me.correct/10)} 次鼓励奖励（同一段影片可重复观看）`;
 renderAlbum();
}
function showPage(name){
 page=name;$$('.page').forEach(el=>el.hidden=el.id!==name);$$('[data-page]').forEach(el=>{el.classList.toggle('active',el.dataset.page===name);el.setAttribute('aria-current',el.dataset.page===name?'page':'false');});
 if(name!=='rewards')$('#rewardVideo').pause();
 if(name==='ranking')loadRanks();
 if(name==='album')renderAlbum();
 window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
function tierText(tier){return ['蓝色 · 低级卡','粉色 · 中级卡','炫彩 · 高级卡'][tier];}
function drawQuestion(){
 $('#equation').textContent=question?`${question.a} ${question.op} ${question.b}`:'? + ?';$('#answer').textContent=answer||'?';
 const tier=question?.tier??(max<=10?0:max<=30?1:2);$('#tierBadge').className='tier-label t'+tier;$('#tierBadge').textContent=tierText(tier);
 $('#questionNumber').textContent=question?`第 ${me.correct+1} 次公主之约`:'准备好遇见公主了吗？';
}
async function loadQuestion(){
 if(!identity){openProfile();return;}
 const sequence=++requestSequence;setBusy(true);answer='';solved=false;question=null;drawQuestion();feedback('一颗新的数学种子，正在发芽。');
 try{const next=await api('question',{mode,max,table});if(sequence!==requestSequence)return;question=next;remember(QUESTION,{...next,player:identity.id});feedback('慢慢想，把你的答案告诉公主吧。');}
 catch(e){feedback(e.message,'wrong');}
 finally{if(sequence===requestSequence){drawQuestion();setBusy(false);}}
}
function changeOptions(){
 if(pending){toast('上一道答案还在等待确认，请先重试提交。');return;}
 $$('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===mode));$$('[data-range]').forEach(b=>b.classList.toggle('selected',+b.dataset.range===max));
 $('#rangePicker').hidden=mode!=='add';$('#tablePicker').hidden=mode!=='multiply';$('#moreRange').value=max>30?String(max):'';
 if(identity)loadQuestion();else{drawQuestion();feedback('设置昵称后，就可以开始练习。');}
}
function key(value){
 if(busy||!question||solved||pending)return;
 if(value==='clear')answer='';else if(value==='back')answer=answer.slice(0,-1);else if(answer.length<3)answer=answer==='0'?value:answer+value;
 $('#answer').textContent=answer||'?';
}
async function submit(){
 if(busy)return;if(!identity){openProfile();return;}if(solved||!question&&!pending){loadQuestion();return;}
 if(!pending&&!answer){feedback('先点数字，写下你的答案。');return;}
 if(!pending){pending={question:question.id,answer:Number(answer),requestId:crypto.randomUUID()};remember(PENDING,pending);}
 setBusy(true);
 try{
  const result=await api('answer',pending);const oldCards={...me.cards};me={...me,...result};pending=null;remember(PENDING,null);updateStats();
  if(result.isCorrect){solved=true;remember(QUESTION,null);feedback('答对啦！一张公主卡正在向你走来。','good');showCard(result.card,{earned:true,isNew:!oldCards[result.card],milestone:me.correct%10===0});}
  else{answer='';$('#answer').textContent='?';feedback('差一点点，再算一次，你一定可以的。','wrong');}
 }catch(e){feedback(e.message,'wrong');}
 finally{setBusy(false);}
}
function renderAlbum(){
 $('#albumGrid').innerHTML=[0,1,2].filter(t=>albumFilter==='all'||t===Number(albumFilter)).flatMap(t=>[0,1,2].map(i=>{
 const id=`${t}-${i}`,count=me.cards[id]||0;
 return `<button class="album-entry ${count?'':'locked'}" data-card="${id}" aria-label="${tierText(t)} ${names[t*3+i]} ${count?'已拥有'+count+'张':'未收集'}">${cardHTML(id,{locked:!count,count})}</button>`;
 })).join('');
}
function showCard(id,{earned=false,isNew=false,milestone=false}={}){
 if(earned){
  $('#earnedCard').innerHTML='<button id="drawCard" class="card-back" aria-label="亲手抽一张公主卡"><span>✧</span><strong>♔</strong><em>你的公主，会是谁？</em><b>点击抽一张</b></button>';
  $('#rewardTitle').textContent='答对啦！亲手抽一张公主卡';$('#earnedDescription').textContent='同等级随机抽取，可能抽到重复卡片。';$('#milestoneNotice').hidden=true;$('#goReward').hidden=true;$('#nextQuestion').hidden=true;
  $('#drawCard').addEventListener('click',()=>revealCard(id,{earned,isNew,milestone}),{once:true});$('#rewardDialog').showModal();return;
 }
 revealCard(id,{earned,isNew,milestone});$('#rewardDialog').showModal();
}
function revealCard(id,{earned=false,isNew=false,milestone=false}={}){
 $('#earnedCard').innerHTML=cardHTML(id);$('#rewardTitle').textContent=earned?(isNew?'答对啦，遇见新的公主！':'答对啦，公主再次赴约！'):'你的闪耀珍藏';
 const [tier,index]=id.split('-').map(Number);$('#earnedDescription').textContent=`${names[tier*3+index]} · ${tierText(tier)} · 已收藏 ${me.cards[id]||0} 张`;
 $('#milestoneNotice').hidden=!milestone;$('#goReward').hidden=!milestone;$('#nextQuestion').hidden=!earned;
 $('#earnedCard').classList.remove('card-reveal');void $('#earnedCard').offsetWidth;$('#earnedCard').classList.add('card-reveal');
}
function openProfile(){
 if(identity){toast('你是 '+identity.nickname+'，当前浏览器会自动保留你的身份。');return;}
 $('#profileDialog').showModal();$('#nickname').focus();
}
$('#profileForm').addEventListener('submit',async e=>{
 e.preventDefault();const nickname=$('#nickname').value.trim();if(!nickname)return;$('#saveProfile').disabled=true;$('#profileError').textContent='';
 try{const result=await api('player',{nickname});identity={id:result.id,secret:result.secret,nickname:result.nickname};me=result;remember(KEY,identity);$('#profileDialog').close();updateStats();await loadQuestion();}
 catch(err){$('#profileError').textContent=err.message;}finally{$('#saveProfile').disabled=false;}
});
async function loadRanks(){
 $('#rankRows').textContent='正在读取本机练习记录…';$('#refreshRanks').disabled=true;$('#rankUpdate').textContent='';
 const current=rankFilter==='current';const params=new URLSearchParams({mode:current?mode:'all',max:String(max)});
 try{const {rows,updated}=await api('leaderboard?'+params);$('#rankRows').replaceChildren();
  if(!rows.length)$('#rankRows').innerHTML='<div class="rank-empty">还没有满10次作答的小伙伴。<br>把第一颗学习之星，留给认真练习的你。</div>';
  rows.forEach((r,i)=>{const el=document.createElement('div');el.className='rank-row'+(identity?.id===r.id?' me':'');const rank=document.createElement('strong');rank.textContent=i<3?['♛','✧','✦'][i]:String(i+1);const nickname=document.createElement('span');nickname.textContent=r.nickname;const score=document.createElement('span');score.className='score';score.textContent=r.accuracy.toFixed(1)+'%';const attempts=document.createElement('span');attempts.className='attempts';attempts.textContent=r.correct+'/'+r.total+'题';el.append(rank,nickname,score,attempts);$('#rankRows').append(el);});
  const index=rows.findIndex(r=>r.id===identity?.id);$('#myRank').textContent=!identity?'设置昵称，一起点亮学习之星。':index>=0?`我的${current?'当前题型':'综合'}排名：第 ${index+1} 名`:'当前榜单尚未上榜：满10次作答后，按成绩进入前100名。';
  $('#rankUpdate').textContent='最近更新 '+new Date(updated).toLocaleTimeString('zh-CN')+' · '+(current?(mode==='add'?max+'以内加减法':'九九乘法'):'所有题型综合榜');
 }catch(e){$('#rankRows').textContent=e.message;$('#myRank').textContent='连接成功后显示真实排名。';}
 finally{$('#refreshRanks').disabled=false;}
}
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
$$('[data-mode]').forEach(b=>b.addEventListener('click',()=>{if(pending){toast('请先重试提交上一道答案。');return;}mode=b.dataset.mode;changeOptions();}));
$$('[data-range]').forEach(b=>b.addEventListener('click',()=>{if(pending){toast('请先重试提交上一道答案。');return;}max=+b.dataset.range;changeOptions();}));
$('#moreRange').addEventListener('change',e=>{if(pending){$('#moreRange').value=max>30?String(max):'';toast('请先重试提交上一道答案。');return;}if(e.target.value){max=+e.target.value;changeOptions();}});
$('#tableSelect').addEventListener('change',e=>{if(pending){e.target.value=String(table);toast('请先重试提交上一道答案。');return;}table=+e.target.value;changeOptions();});
$$('[data-key]').forEach(b=>b.addEventListener('click',()=>key(b.dataset.key)));
$('#submit').addEventListener('click',submit);$('#profile').addEventListener('click',openProfile);
$$('.close-dialog').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
$('#hint').addEventListener('click',()=>{
 if(!question){feedback('先开启练习，再来领取小提示。');return;}
 const q=question;feedback(q.op==='+'?`可以从 ${q.a} 开始，往后数 ${q.b} 个数。`:q.op==='−'?`想一想：从 ${q.a} 个里面拿走 ${q.b} 个，还剩几个？`:`试着把 ${q.a} 连续加 ${q.b} 次，或者想一想乘法口诀。`);
});
$('#nextQuestion').addEventListener('click',()=>{$('#rewardDialog').close();loadQuestion();});
$('#goReward').addEventListener('click',()=>{$('#rewardDialog').close();showPage('rewards');$('#rewardVideo').play().catch(()=>toast('点一下视频的播放键，就能听见公主的声音。'));});
$('#watchReward').addEventListener('click',()=>showPage('rewards'));$('#backToPlay').addEventListener('click',()=>showPage('play'));
$('#replayVideo').addEventListener('click',()=>{$('#rewardVideo').currentTime=0;$('#rewardVideo').play().catch(()=>toast('请点击视频上的播放键。'));});
$('#rewardVideo').addEventListener('error',()=>$('#videoError').hidden=false);
$('#albumFilters').addEventListener('click',e=>{const b=e.target.closest('[data-tier]');if(!b)return;albumFilter=b.dataset.tier;$$('[data-tier]').forEach(el=>el.classList.toggle('selected',el===b));renderAlbum();});
$('#albumGrid').addEventListener('click',e=>{const b=e.target.closest('[data-card]');if(!b)return;const id=b.dataset.card;if(!me.cards[id]){toast('答对对应难度的题目，就能遇见这位公主。');return;}showCard(id);});
$$('[data-rank]').forEach(b=>b.addEventListener('click',()=>{rankFilter=b.dataset.rank;$$('[data-rank]').forEach(el=>el.classList.toggle('selected',el===b));loadRanks();}));$('#refreshRanks').addEventListener('click',loadRanks);
document.addEventListener('keydown',e=>{if(page!=='play'||$('dialog[open]')||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(/^\d$/.test(e.key)){e.preventDefault();key(e.key);}else if(e.key==='Backspace'){e.preventDefault();key('back');}else if(e.key==='Enter'){e.preventDefault();submit();}});
$('#featuredCard').innerHTML=cardHTML('2-0');updateStats();
async function initialize(){
 if(!identity){setBusy(false);return;}
 setBusy(true);
 try{me=await api('me');updateStats();const saved=JSON.parse(localStorage.getItem(QUESTION)||'null');
  if(saved?.player===identity.id){question=saved;mode=saved.mode;max=saved.mode==='add'?saved.max:10;drawQuestion();if(pending)feedback('有一道答案等待确认，点提交即可安全重试。');else feedback('欢迎回来，继续你的小小数学魔法。');$$('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===mode));$$('[data-range]').forEach(b=>b.classList.toggle('selected',+b.dataset.range===max));$('#rangePicker').hidden=mode!=='add';$('#tablePicker').hidden=mode!=='multiply';$('#moreRange').value=max>30?String(max):'';
  }else if(!pending)await loadQuestion();
 }catch(e){feedback(e.message,'wrong');}finally{setBusy(false);}
}
initialize();
