export const series = ['蓝晶','蔷薇','炫彩'];
export const names = [
 '星铃','海歌','荷笛','绒兔','霜羽','晴光','锦鲤','云帆',
 '青露','蓝龙','月泉','甜糖','蓝莓','水母','寻宝','书梦',
 '蔷薇','牡丹','粉蝶','草莓','樱鹿','睡莲','彩虹','花琴',
 '心语','绘春','芙蓉','天鹅','蜜橙','珊瑚','桃竹','烟花',
 '紫凰','望星','月华','晶翼','金龙','水晶','飞马','向阳',
 '琥珀','星环','弦音','萤灯','狮心','紫藤','孔雀','霓光'
];
export const size = names.length;
export const pool = Array.from({length:size}, (_,i)=>Math.floor(i/16)+'-'+i%16);
export function pick(tier, cards, previous, rng=Math.random) {
 // The least-collected cards form the current round. Avoid a repeat across rounds.
 const min = Math.min(...pool.map(id=>cards[id]||0));
 const left = pool.filter(id=>(cards[id]||0)===min && id!==previous);
 const distance = id => Math.abs(Number(id[0])-tier);
 const closest = Math.min(...left.map(distance));
 const candidates = left.filter(id=>distance(id)===closest);
 return candidates[Math.floor(rng()*candidates.length)];
}
export function choices(q,rng=Math.random) {
 const max=q.mode==='multiply'?81:q.max;
 const correct=q.op==='+'?q.a+q.b:q.op==='−'?q.a-q.b:q.a*q.b;
 const near=[-1,1,-2,2,-3,3,-5,5,-10,10];
 if(q.mode==='multiply') near.unshift(q.a,-q.a,q.b,-q.b);
 const other=[...new Set(near.map(n=>correct+n).filter(n=>n>=0&&n<=max&&n!==correct))];
 const values=[correct];
 while(values.length<3) values.push(other.splice(Math.floor(rng()*other.length),1)[0]);
 for(let i=2;i>0;i--){
  const j=Math.floor(rng()*(i+1));
  [values[i],values[j]]=[values[j],values[i]];
 }
 return values;
}

