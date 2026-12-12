// All positions are relative to the live card, so the orbit follows phone rotation.
const tau=Math.PI*2;
const clamp=x=>Math.min(1,Math.max(0,x));
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export function starStage(portrait,details){
 const gems=Array.from({length:36},(_,i)=>
  '<g transform="rotate('+10*i+')">'+(i%3===0?
   '<path d="M0 -184 6 -167 0 -150 -6 -167Z" fill="#fff6bc"/><circle cy="-143" r="1.9" fill="white"/>':
   '<path d="M0 -170V-162"/>')+'</g>').join('');
 return '<canvas id="stardust" aria-hidden="true"></canvas>'+
  '<div class="eclipse" aria-hidden="true"><div class="beams"></div><svg viewBox="-190 -190 380 380" fill="none" stroke="#ffe8ac" stroke-width="1.1">'+
  '<circle r="167"/><circle r="158" stroke-dasharray="2 6"/><circle r="146"/>'+gems+'</svg></div>'+
  '<div class="treasure" id="prize" aria-hidden="true">'+
    '<div class="seal shadowLeft"></div><div class="seal shadowRight"></div>'+
    '<div class="turntable"><div class="seal cover"></div><div class="portrait">'+portrait+'</div></div>'+
  '</div><div class="flare" aria-hidden="true"></div>'+
  '<canvas id="comets" aria-hidden="true"></canvas>'+
  '<div class="reading"><span class="enigma">会是哪位公主呢？</span><span class="catalogue">'+details+'</span></div>'+
  '<div id="rewardActions" aria-hidden="true"></div>';
}

// Soft music-box arpeggio. The answer tap already opened the audio context.
function melody(ctx,tier){
 const start=ctx.currentTime;
 function bell(t,hz,volume,tail){
  for(const [mult,level] of [[1,1],[2.005,.21]]){
   const osc=ctx.createOscillator(),gain=ctx.createGain();
   osc.frequency.value=hz*mult;
   gain.gain.setValueAtTime(.0001,start+t);
   gain.gain.exponentialRampToValueAtTime(volume*level,start+t+.022);
   gain.gain.exponentialRampToValueAtTime(.0001,start+t+tail);
   osc.connect(gain).connect(ctx.destination);osc.start(start+t);osc.stop(start+t+tail+.04);
  }
 }
 [392,587,784,988,1175,1568].forEach((n,i)=>bell(.43+i*.19,n,.033,.84));
 [523,659,784,1047].forEach((n,i)=>bell(1.58+i*.105,n,.032,.48));
 const scale=[[523,784,1047,1319],[587,880,1175,1480,1760],[659,988,1319,1568,1976,2637]][tier];
 bell(2.22,scale[0]/2,.062,1.6);
 scale.forEach((hz,i)=>bell(2.22+i*.092,hz,.054-i*.006,1.45));
}

function scene(panel,tier){
 const sky=panel.querySelector('#stardust'),top=panel.querySelector('#comets');
 const back=sky.getContext('2d'),front=top.getContext('2d');
 if(!back||!front)return;
 const holder=panel.querySelector('#prize');
 let w,h,cx,cy,unit;
 function fit(){
  const ratio=Math.min(1.6,devicePixelRatio||1,Math.sqrt(1800000/(sky.clientWidth*sky.clientHeight)));
  w=sky.clientWidth;h=sky.clientHeight;
  unit=holder.offsetWidth;cx=w*.5;cy=holder.offsetTop;
  for(const ctx of [back,front]){
   ctx.canvas.width=Math.round(w*ratio);ctx.canvas.height=Math.round(h*ratio);
   ctx.setTransform(ratio,0,0,ratio,0,0);
  }
 }
 fit();
 const palette=[['#66dfff','#bfecff','#fef7ce'],['#fd93d8','#fff4b0','#ffcbdb'],['#ffa1e7','#ffdb55','#bba2ff','#fcfbdf']][tier];
 const random=Math.random;
 const dust=Array.from({length:Math.min(205,Math.ceil(w*h/2250))},()=>[random(),random(),random(),random()*tau]);
 const seeds=Array.from({length:78+tier*20},(_,i)=>[i*2.4,.59+random()*.76,random()*.33,random()*4+1,palette[i%palette.length]]);
 function glint(g,x,y,r,color,alpha){
  g.globalAlpha=clamp(alpha);g.fillStyle=color;g.beginPath();
  if(r<2)g.arc(x,y,r,0,tau);
  else{
   g.moveTo(x,y-r*1.4);g.quadraticCurveTo(x+r*.09,y-r*.12,x+r,y);
   g.quadraticCurveTo(x+r*.09,y+r*.12,x,y+r*1.4);
   g.quadraticCurveTo(x-r*.09,y+r*.12,x-r,y);
   g.quadraticCurveTo(x-r*.09,y-r*.12,x,y-r*1.4);
  }
  g.fill();
 }
 function glow(g,x,y,r,col,power){
  const halo=g.createRadialGradient(x,y,0,x,y,r);
  halo.addColorStop(0,col);halo.addColorStop(1,col+'00');
  g.fillStyle=halo;g.globalAlpha=clamp(power);g.fillRect(x-r,y-r,r*2,r*2);
 }
 function comet(t,i){
  const u=clamp((t-.12)/2.08);
  const r=unit*(.8-.78*Math.pow(u,4));
  const col=['#ffd068','#ff7ee7','#8bdbff'][i];
  const angle=i*tau/3+u*(5.2+u*5.6);
  for(let j=38;j>=0;j--){
   const a=angle-j*.045,f=1-j/39;
   const spread=(1-f)*6;
   const x=cx+Math.cos(a)*r+Math.sin(j*2)*spread,y=cy+Math.sin(a)*r*.81+Math.cos(j*3)*spread;
   const ctx=Math.sin(a)>0?front:back;
   glint(ctx,x,y,j?f*2.2:8,j?col:'#ffffff',f*f);
   if(j%5===0)glow(ctx,x,y,j?8:23,col,f*.75);
  }
 }
 function burst(t){
  for(const [a,s,delay,r,col] of seeds){
   const f=clamp((t-2.12-delay)/1.48);
   if(!f||f===1)continue;
   const d=(1-(1-f)**3)*unit*s;
   const x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d*1.18+unit*(f*f*.66-.15*f);
   const alpha=clamp((1-f)*1.6);
   const g=f<.14||Math.abs(x-cx)>.37*unit||Math.abs(y-cy)>.48*unit?front:back;
   if(tier===1&&r>3){
    g.save();g.translate(x,y);g.rotate(a+f*7);g.globalAlpha=alpha;g.fillStyle=col;
    g.beginPath();g.ellipse(0,0,r*.8,r*1.9,0,0,tau);g.fill();g.restore();
   }else glint(g,x,y,r*1.35,col,alpha);
   if(r>3.6)glow(g,x,y,r*3,col,alpha*.6);
  }
 }
 function render(t){
  if(w!==sky.clientWidth||h!==sky.clientHeight)fit();
  for(const ctx of [back,front]){
   ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
  }
  for(const [x,y,z,phase] of dust){
   const bright=.56+.42*Math.sin(phase+t*(2+z*3));
   const xx=x*w+Math.sin(t+phase)*6,yy=(y*h+h-t*(4+6*z))%h;
   glint(back,xx,yy,z**5*3+.6,z>.75?'#fff7ae':'#e7e5ff',bright);
   if(z>.87)glow(back,xx,yy,9,'#f9aaff',bright*.43);
  }
  if(t>.12&&t<2.2)for(let i=0;i<3;i++)comet(t,i);
  if(t>2.12)burst(t);
  if(t>2.1&&t<2.94){
   const f=(t-2.1)/.84;
   for(let i=0;i<2;i++){
    front.strokeStyle=palette[i];front.globalAlpha=(1-f)**2;front.lineWidth=4*(1-f)+1;
    front.beginPath();front.arc(cx,cy,unit*(1-(1-f)**2)*(i?1.38:1.12),0,tau);front.stroke();
   }
  }
 }
 const t0=performance.now();
 function frame(now){
  if(!sky.isConnected)return;
  const t=(now-t0)/1000;
  render(t);
  if(t<4.25)requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
export async function playStars(panel,tier,ctx){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 try{scene(panel,tier);}catch{}
 try{if(ctx)melody(ctx,tier);}catch{}
 // Also finishes if the browser suppresses animations or backgrounds the page.
 await pause(3040);
}

