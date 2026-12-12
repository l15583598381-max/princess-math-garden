export const TIERS = ['低级','中级','高级'];
export function makeQuestion(mode='add',max=10,table=0,rng=Math.random){
  const n=(a,b)=>a+Math.floor(rng()*(b-a+1));
  if(mode==='multiply'){
    const a=table||n(1,9), b=n(1,9), m=Math.max(a,b);
    return {a,b,op:'×',answer:a*b,tier:m<=3?0:m<=6?1:2,mode,max:9};
  }
  if(!Number.isInteger(max)||max<10||max>100||max%10)throw new Error('请选择10到100以内的范围');
  const a=n(1,max),op=rng()<.5?'+':'−',b=op==='+'?n(0,max-a):n(0,a);
  return {a,b,op,answer:op==='+'?a+b:a-b,tier:max<=10?0:max<=30?1:2,mode:'add',max};
}
export const cardId=(tier,index)=>`${tier}-${index}`;
export function chooseCard(tier,cards,rng=Math.random){
  return cardId(tier,Math.floor(rng()*3));
}
export const accuracy=(correct,total)=>total?Math.round(correct/total*1000)/10:0;
