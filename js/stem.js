/* 트랙 하나를 맡는 일꾼: AI 결과를 소리로 되돌리고, 이어 붙이고, 바로 MP3로 바꿈 → 메모리를 거의 쓰지 않음 */
importScripts('dsp.js','../lib/lame.js');
const SEG=JD.SEG;let T={};
function open(id,g){T[id]={e:new lamejs.Mp3Encoder(2,44100,160),o:[],q:[new Int16Array(1152*20),new Int16Array(1152*20)],n:0,L:new Float32Array(SEG),R:new Float32Array(SEG),W:new Float32Array(SEG),pw:0,cnt:0,g,pk:[],pm:0,pi:0}}
function push(t,l,r){const B=1152*20;t.q[0][t.n]=l;t.q[1][t.n]=r;if(++t.n==B){const d=t.e.encodeBuffer(t.q[0],t.q[1]);if(d.length)t.o.push(new Uint8Array(d));t.n=0}}
onmessage=({data:d})=>{try{if(d.k=='open'){for(const s of d.ids)open(s,d.g);return}
 if(d.k=='add'){const t=T[d.s],y=new Float32Array(2*SEG);JD.ispec(d.z,0,y,0);for(let i=0;i<2*SEG;i++)y[i]+=d.t[i];
  for(let i=0;i<d.len;i++){const w=Math.min(i+1,d.len-i)/d.len;t.L[i]+=y[d.off+i]*w;t.R[i]+=y[SEG+d.off+i]*w;t.W[i]+=w}
  const n=d.done,c=v=>Math.max(-1,Math.min(1,v))*32767;for(let i=0;i<n;i++){const w=t.W[i]||1,l=(t.L[i]/w*d.sd+d.m)*t.g,r=(t.R[i]/w*d.sd+d.m)*t.g;push(t,c(l),c(r));const u=l<0?-l:l;if(u>t.pm)t.pm=u;if(++t.pi==512){t.pk.push(t.pm);t.pm=t.pi=0}if(i%7==0){t.pw+=l*l;t.cnt++}}
  for(const a of[t.L,t.R,t.W]){a.copyWithin(0,n);a.fill(0,SEG-n)}postMessage({k:'ok',s:d.s,c:d.c});return}
 if(d.k=='end'){const t=T[d.s];if(t.n){const e=t.e.encodeBuffer(t.q[0].subarray(0,t.n),t.q[1].subarray(0,t.n));if(e.length)t.o.push(new Uint8Array(e))}const e=t.e.flush();if(e.length)t.o.push(new Uint8Array(e));postMessage({k:'mp3',s:d.s,pk:t.pk,b:new Blob(t.o,{type:'audio/mpeg'}),rms:Math.sqrt(t.pw/Math.max(1,t.cnt))/t.g});delete T[d.s]}}catch(e){postMessage({k:'err',m:String(e)})}};
