import {makeQuestion,accuracy} from './garden-math.mjs';
import {pick} from './deck.mjs';

// Practice data stays on this browser; it is never presented as an online leaderboard.
export function createLocalApi(storage,uuid=()=>crypto.randomUUID()){
 const key='princess-pages-practice-v1';
 const read=()=>JSON.parse(storage.getItem(key)||'{"players":{},"questions":{},"attempts":{}}');
 const save=db=>storage.setItem(key,JSON.stringify(db));
 function stats(db,player){
  const attempts=Object.values(db.attempts).filter(a=>a.player===player);
  const cards={};let last=null;
  for(const a of attempts)if(a.card){cards[a.card]=(cards[a.card]||0)+1;last=a.card;}
  return {total:attempts.length,correct:attempts.filter(a=>a.isCorrect).length,cards,last,unopened:db.players[player].unopened};
 }
 return async function localApi(path,body,identity){
  const db=read(),url=new URL(path,'https://practice.invalid/');
  if(url.pathname==='/player'){
   const nickname=body?.nickname?.trim();if(!nickname||nickname.length>12)throw Error('昵称需要1～12个字');
   const player={id:uuid(),secret:uuid(),nickname,created:Date.now(),edition:2};db.players[player.id]=player;save(db);
   return {...player,...stats(db,player.id)};
  }
  if(url.pathname==='/leaderboard'){
   const mode=url.searchParams.get('mode'),max=Number(url.searchParams.get('max'));
   const rows=Object.values(db.players).map(p=>{
    const attempts=Object.values(db.attempts).filter(a=>a.player===p.id).filter(a=>{
     const q=db.questions[a.question];return !mode||mode==='all'||q.mode===mode&&(mode!=='add'||q.max===max);
    });
    const total=attempts.length,correct=attempts.filter(a=>a.isCorrect).length;
    return {id:p.id,nickname:p.nickname,total,correct,accuracy:accuracy(correct,total),created:p.created};
   }).filter(p=>p.total>=10).sort((a,b)=>b.correct/b.total-a.correct/a.total||b.correct-a.correct||a.created-b.created||a.id.localeCompare(b.id)).slice(0,100);
   return {rows,updated:Date.now()};
  }
  const player=db.players[identity?.id];if(!player||player.secret!==identity.secret)throw Error('本机玩家记录不存在，请重新设置昵称。');
  if(player.edition!==2){
   const cards={};let last=null;
   for(const a of Object.values(db.attempts))if(a.player===player.id&&a.isCorrect){
    a.originalCard=a.card;
    a.card=pick(db.questions[a.question]?.tier??0,cards,last);
    cards[a.card]=(cards[a.card]||0)+1;last=a.card;
   }
   player.edition=2;save(db);
  }
  if(url.pathname==='/reveal'){
   if(player.unopened===body.id){delete player.unopened;save(db);}
   return stats(db,player.id);
  }
  if(url.pathname==='/me')return {...player,...stats(db,player.id)};
  if(url.pathname==='/question'){
   if(!['add','multiply'].includes(body.mode)||!Number.isInteger(body.table??0)||body.table<0||body.table>9)throw Error('题目选项无效');
   const q={...makeQuestion(body.mode,body.max,body.table),id:uuid(),player:player.id};db.questions[q.id]=q;save(db);
   const {answer,...visible}=q;return visible;
  }
  if(url.pathname==='/answer'){
   if(!Number.isInteger(body.answer)||body.answer<0||body.answer>100||typeof body.requestId!=='string'||!/^[-\w]{10,80}$/.test(body.requestId))throw Error('请输入有效答案');
   const old=db.attempts[body.requestId];if(old){if(old.player!==player.id)throw Error('作答记录无效');return {isCorrect:old.isCorrect,card:old.card,...stats(db,player.id)};}
   const q=db.questions[body.question];if(!q||q.player!==player.id||q.solved)throw Error('这道题已完成，请换一道题');
   const isCorrect=body.answer===q.answer;
   const before=stats(db,player.id);
   const card=isCorrect?pick(q.tier,before.cards,before.last):null;
   if(isCorrect)player.unopened=card;
   db.attempts[body.requestId]={player:player.id,question:q.id,isCorrect,card};if(isCorrect)q.solved=true;save(db);
   return {isCorrect,card,...stats(db,player.id)};
  }
  throw Error('未找到此操作');
 };
}
