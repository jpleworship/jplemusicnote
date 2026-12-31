/* 제이플음악노트 — 소리 계산: FFT, 파트 분리(htdemucs_6s) 앞뒤 처리, 채보(basic-pitch) 앞뒤 처리 */
(function(G){'use strict';
function FFT(n){const c=new Float64Array(n/2),s=new Float64Array(n/2),r=new Uint32Array(n),b=Math.log2(n);for(let i=0;i<n/2;i++){c[i]=Math.cos(2*Math.PI*i/n);s[i]=Math.sin(2*Math.PI*i/n)}for(let i=0;i<n;i++){let x=i,y=0;for(let k=0;k<b;k++){y=y<<1|x&1;x>>=1}r[i]=y}
 return(re,im)=>{for(let i=0;i<n;i++){const j=r[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}for(let h=1;h<n;h*=2){const q=n/(2*h);for(let i=0;i<n;i+=2*h)for(let j=0,k=0;j<h;j++,k+=q){const a=i+j,d=a+h,xr=re[d]*c[k]+im[d]*s[k],xi=im[d]*c[k]-re[d]*s[k];re[d]=re[a]-xr;im[d]=im[a]-xi;re[a]+=xr;im[a]+=xi}}}}
const N=4096,H=1024,SEG=343980,TT=336,FF=2048,PAD=1536,fft=FFT(N),win=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),SRC=['drums','bass','other','vocals','guitar','piano'];
const refl=(x,i,o,n)=>{if(n<2)return x[o]||0;const p=2*(n-1);i=((i%p)+p)%p;return x[o+(i<n?i:p-i)]};
/* mix: Float32Array(2*SEG) → Float32Array(4*2048*336) */
function spec(mix){const out=new Float32Array(4*FF*TT),re=new Float64Array(N),im=new Float64Array(N),k=1/Math.sqrt(N),tot=PAD*2+TT*H;
 // demucs: 앞뒤 반사 채움(1536) 후 center STFT, 앞뒤 2프레임 버림
 const pick=(c,i)=>{if(i<0)i=-i;else if(i>=tot)i=2*(tot-1)-i;return refl(mix,i-PAD,c*SEG,SEG)};
 for(let t=0;t<TT;t++){const s=(t+2)*H-N/2;for(let j=0;j<N;j++){const i=s+j-PAD;if(i>=0&&i<SEG){re[j]=mix[i]*win[j];im[j]=mix[SEG+i]*win[j]}else{re[j]=pick(0,s+j)*win[j];im[j]=pick(1,s+j)*win[j]}}
  fft(re,im);for(let f=0;f<FF;f++){const g=f?N-f:0,a=re[f],b=im[f],c=re[g],d=im[g];out[f*TT+t]=(a+c)/2*k;out[FF*TT+f*TT+t]=(b-d)/2*k;out[2*FF*TT+f*TT+t]=(b+d)/2*k;out[3*FF*TT+f*TT+t]=(c-a)/2*k}}return out}
/* z의 o번째부터 4*2048*336 → 두 채널 소리에 더하기 */
function ispec(z,o,dst,w0){const le=TT*H+2*PAD,L=new Float64Array(le+N),R=new Float64Array(le+N),W=new Float64Array(le+N),re=new Float64Array(N),im=new Float64Array(N),k=1/Math.sqrt(N),S=FF*TT;
 for(let t=0;t<TT+4;t++){const s=t*H,u=t-2;for(let j=0;j<N;j++)W[s+j]+=win[j]*win[j];if(u<0||u>=TT)continue;re.fill(0);im.fill(0);
  // X=L+iR, 역변환은 켤레로 계산
  for(let f=0;f<FF;f++){const q=o+f*TT+u,a=z[q],b=f?z[q+S]:0,c=z[q+2*S],d=f?z[q+3*S]:0;re[f]=a-d;im[f]=-(b+c);if(f){re[N-f]=a+d;im[N-f]=-(c-b)}}
  fft(re,im);for(let j=0;j<N;j++){L[s+j]+=re[j]*k*win[j];R[s+j]-=im[j]*k*win[j]}}
 for(let i=0;i<SEG;i++){const p=i+PAD+N/2,w=W[p]||1;dst[w0+i]+=L[p]/w;dst[w0+SEG+i]+=R[p]/w}}
/* L,R: Float32Array 44.1k. run(mix,mag)→{z,t}. onStem은 구간마다 완성된 앞부분을 넘김 */
async function separate(L,R,run,prog,check){const n=L.length;let m=0;for(let i=0;i<n;i++)m+=L[i]+R[i];m/=2*n;let v=0;for(let i=0;i<n;i++){const x=(L[i]+R[i])/2-m;v+=x*x}const sd=Math.sqrt(v/n)||1e-5;
 const out=SRC.map(()=>[new Float32Array(n),new Float32Array(n)]),wt=new Float32Array(n),st=Math.floor(SEG*.75),cnt=Math.max(1,Math.ceil((n-SEG*.25)/st));
 for(let c=0;c<cnt;c++){const a=c*st,len=Math.min(SEG,n-a),off=Math.floor((SEG-len)/2),mix=new Float32Array(2*SEG);for(let i=0;i<SEG;i++){const p=a-off+i;if(p>=0&&p<n){mix[i]=(L[p]-m)/sd;mix[SEG+i]=(R[p]-m)/sd}}
  const{z,t}=await run(mix,spec(mix));
  if(c==0&&check){const e=new Float32Array(2*SEG);for(let s=0;s<6;s++){ispec(z,s*4*FF*TT,e,0);for(let i=0;i<2*SEG;i++)e[i]+=t[s*2*SEG+i]}let a1=0,b1=1e-9;for(let i=0;i<2*SEG;i++){a1+=(e[i]-mix[i])**2;b1+=mix[i]**2}if(!(a1/b1<.35))throw Error('BADGPU')}
  for(let s=0;s<6;s++){const y=new Float32Array(2*SEG);ispec(z,s*4*FF*TT,y,0);for(let i=0;i<2*SEG;i++)y[i]+=t[s*2*SEG+i];for(let i=0;i<len;i++){const w=Math.min(i+1,len-i)/len,p=a+i;out[s][0][p]+=y[off+i]*w;out[s][1][p]+=y[SEG+off+i]*w;if(!s)wt[p]+=w}}
  await prog(c+1,cnt)}
 for(const o of out)for(const x of o)for(let i=0;i<n;i++)x[i]=x[i]/wt[i]*sd+m/6;return Object.fromEntries(SRC.map((k,i)=>[k,out[i]]))}
/* 채보 AI: 22050Hz 한 채널 → 88음 활성도 */
const WN=43844,HOP=WN-7680,FPS=22050/256;
async function pitch(x,run,prog){const nw=Math.max(1,Math.ceil((x.length+3840)/HOP)),K=142,T=nw*K,note=new Float32Array(T*88),on=new Float32Array(T*88),con=new Float32Array(T*264),cq=new Uint8Array(T*309);
 for(let w=0;w<nw;w++){const b=new Float32Array(WN);for(let i=0;i<WN;i++){const p=w*HOP-3840+i;if(p>=0&&p<x.length)b[i]=x[p]}const r=await run(b);note.set(r.note.subarray(15*88,157*88),w*K*88);on.set(r.onset.subarray(15*88,157*88),w*K*88);if(r.con)con.set(r.con.subarray(15*264,157*264),w*K*264);if(r.cq)for(let i=0;i<K*309;i++)cq[w*K*309+i]=Math.max(0,Math.min(255,Math.round(r.cq[15*309+i]*255)));if(prog)await prog(w+1,nw)}
 return{T,note,on,con,cq,time:PT}}
const PT=i=>(Math.floor(i/142)*HOP-3840+(15+i%142)*256)/22050;
/* 드럼 채보 AI 입력: 48칸 멜 크기 (22050Hz, 220칸씩) */
function mel48(){const f=h=>h<1000/(200/3)?h*200/3:1000*Math.exp((h-15)*Math.log(6.4)/27),m=x=>x<1000?x/(200/3):15+Math.log(x/1000)/(Math.log(6.4)/27),a=m(30),b=m(7600),P=Array.from({length:50},(_,i)=>f(a+(b-a)*i/49));return Array.from({length:48},(_,k)=>{const o=[];for(let q=0;q<=512;q++){const z=q*22050/1024,w=Math.max(0,Math.min((z-P[k])/(P[k+1]-P[k]),(P[k+2]-z)/(P[k+2]-P[k+1])));if(w>0)o.push([q,w])}return o})}
function drumFeat(x){const n=1024,h=220,T=Math.floor(x.length/h)+1,F=FFT(n),W=Float64Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/n)),M=mel48(),o=new Float32Array(48*T),re=new Float64Array(n),im=new Float64Array(n),mg=new Float64Array(513);let pk=1e-9;for(const v of x){const a=Math.abs(v);if(a>pk)pk=a}for(let t=0;t<T;t++){for(let j=0;j<n;j++){re[j]=(x[t*h-512+j]||0)/pk*.8*W[j];im[j]=0}F(re,im);for(let q=0;q<=512;q++)mg[q]=Math.hypot(re[q],im[q]);for(let k=0;k<48;k++){let v=0;for(const[q,w]of M[k])v+=w*mg[q];o[k*T+t]=Math.log1p(30*v)}}return{T,x:o}}
G.JD={PT,drumFeat,FFT,spec,ispec,separate,pitch,SRC,SEG,FPS};
})(typeof self!='undefined'?self:globalThis);
