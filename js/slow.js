/* 느리게 재생: 음정은 그대로 두고 길이만 늘림 (모든 파트를 한꺼번에 계산해 서로 어긋나지 않음) */
'use strict';
if(typeof importScripts=='function')importScripts('../lib/stretch.js');
let M,ch=0,IL=0,OL=0,B=0,ptr=0,out=0,cum=0,cin=0,sp=1,skip=0;
const mem=c=>new Float32Array(M.HEAP8.buffer,ptr+4*B*c,B),put=(a,o,n)=>{for(let c=0;c<ch;c++){const d=mem(c),s=a[c];for(let i=0;i<n;i++)d[i]=(s[o+i]||0)/32767}};
async function cfg(n,rate){if(!M){M=await SignalsmithStretch();M._main()}ch=n;M._presetDefault(n,rate);IL=M._inputLatency();OL=M._outputLatency();B=IL+OL;ptr=M._setBuffers(n,B);return{IL,OL,B}}
/* pre: 시작점 앞뒤 소리(B개), a: 이번에 쓸 입력, n: 만들 길이 */
function run({pre,a,n,speed}){if(pre){M._reset();sp=speed;put(pre,0,B);M._seek(B,sp);cum=cin=0;skip=OL}
 const R=Array.from({length:ch},()=>new Float32Array(n)),base=cin;let w=0;while(w<n){const b=Math.min(B,2048,n-w+skip),i=Math.round((cum+b)*sp)-cin;put(a,cin-base,i);M._process(i,b);cum+=b;cin+=i;const k=Math.min(skip,b);skip-=k;const m=b-k;if(m){for(let c=0;c<ch;c++)R[c].set(new Float32Array(M.HEAP8.buffer,ptr+4*B*(ch+c)+4*k,m),w);w+=m}}return R}
if(typeof importScripts=='function'){let q=Promise.resolve();onmessage=({data:d})=>{q=q.then(async()=>{if(d.k=='cfg')postMessage({k:'cfg',id:d.id,...await cfg(d.ch,d.rate)});else{const r=run(d);postMessage({k:'pcm',id:d.id,i:d.i,r},r.map(x=>x.buffer))}}).catch(e=>postMessage({k:'err',id:d.id,m:String(e)}))}}
