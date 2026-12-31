/* 가사 인식: 80칸 멜 → SenseVoice(CTC) → 글자와 시간. 가사와 음표 맞추기 */
(function(G){'use strict';
let W=null,M=null,F=null;const mel=f=>1127*Math.log(1+f/700);
function init(){F=G.JD.FFT(512);W=Float64Array.from({length:400},(_,i)=>.54-.46*Math.cos(2*Math.PI*i/399));const a=mel(20),d=(mel(8000)-a)/81;M=[];for(let b=0;b<80;b++){const l=a+b*d,c=l+d,r=c+d,o=[];for(let i=0;i<256;i++){const m=mel(i*16000/512);if(m>l&&m<r)o.push([i,m<=c?(m-l)/(c-l):(r-m)/(r-c)])}M.push(o)}}
/* x: 16kHz 한 채널 → {T, d: Float32Array(T*560)} */
function feat(x,cm){if(!W)init();const n=Math.max(0,1+Math.floor((x.length-400)/160)),E=new Float32Array(n*80),re=new Float64Array(512),im=new Float64Array(512);for(let t=0;t<n;t++){let m=0;for(let i=0;i<400;i++)m+=x[t*160+i];m/=400;re.fill(0);im.fill(0);let pv=x[t*160]-m;for(let i=0;i<400;i++){const v=x[t*160+i]-m;re[i]=(v-.97*(i?pv:v))*32768*W[i];pv=v}F(re,im);for(let b=0;b<80;b++){let s=0;for(const[k,w]of M[b])s+=w*(re[k]*re[k]+im[k]*im[k]);E[t*80+b]=Math.log(Math.max(s,1.1920929e-7))}}
 const T=Math.ceil(n/6),d=new Float32Array(T*560);for(let t=0;t<T;t++)for(let k=0;k<7;k++){const s=Math.min(n-1,Math.max(0,t*6+k-3));for(let b=0;b<80;b++){const j=k*80+b;d[t*560+j]=(E[s*80+b]+cm.m[j])*cm.s[j]}}return{T,d}}
/* 소리가 있는 구간으로 자르기 */
function segs(x,sr,mx){const h=Math.round(.02*sr),n=Math.floor(x.length/h),e=new Float32Array(n);for(let i=0;i<n;i++){let s=0;for(let k=0;k<h;k++)s+=x[i*h+k]**2;e[i]=Math.sqrt(s/h)}const q=Array.from(e).sort((a,b)=>a-b)[Math.floor(n*.95)]||0,th=Math.max(1e-4,q*.06),S=[];let a=-1,g=0;for(let i=0;i<=n+30;i++){if(i<n&&e[i]>th){if(a<0)a=i;g=0}else if(a>=0&&++g>=18){S.push([a,i-g+1]);a=-1;g=0}}
 const o=[];for(const[a,b]of S){const p=o[o.length-1];if(p&&b-p[0]<mx/.02&&a-p[1]<60)p[1]=b;else o.push([a,b])}const f=[];for(let[a,b]of o){while(b-a>mx/.02){let c=a+Math.floor(mx*.6/.02),m=c;for(let i=c;i<a+mx/.02&&i<n;i++)if(e[i]<e[m])m=i;f.push([a,m]);a=m}if(b-a>15)f.push([a,b])}return f.map(([a,b])=>[Math.max(0,a*.02-.15),b*.02+.2])}
/* CTC: 한글·영문만 남기고 가장 그럴듯한 글자 */
function decode(L,T,V,tok,ok){const o=[];let pv=-1;for(let t=4;t<T;t++){let b=0,m=-1e9;const p=t*V;for(let i=0;i<V;i++){if(i&&ok&&!ok[i])continue;const v=i?L[p+i]:L[p]-.9;if(v>m){m=v;b=i}}if(b&&b!=pv){let s=0;for(let i=0;i<V;i++)s+=Math.exp(L[p+i]-m);o.push([tok[b],(t-4)*.06,1/s])}pv=b}return o}
/* 토큰 → 음절 단위 [{s,t,c,w}] (w: 앞에 띄어쓰기) */
function units(D){const o=[];for(const[k,t,c]of D){let s=k,w=s.startsWith('▁');s=s.replace(/▁/g,'');if(!s)continue;if(/[가-힣]/.test(s)){[...s].forEach((x,i)=>{if(/[가-힣]/.test(x))o.push({s:x,t:t+i*.12,c,w:w&&!i})})}else if(/[a-z']/i.test(s)){const p=o[o.length-1];if(!w&&p&&/[a-z']$/i.test(p.s)&&t-p.t<1)p.s+=s;else o.push({s,t,c,w:true})}}return o}
/* 가사 글 → 음절 단위 */
function split(T){const o=[];T.split('\n').forEach((L,li)=>{let nl=true;for(const w of L.trim().split(/\s+/)){if(!w)continue;let f=true;for(const m of w.match(/[가-힣]|[A-Za-z][A-Za-z']*|[0-9]+/g)||[]){o.push({s:m,w:f,n:nl});f=nl=false}}});return o}
const jm=(a,b)=>{if(a==b)return 0;const h=c=>{const k=c.charCodeAt(0)-0xac00;return k>=0&&k<11172?[Math.floor(k/588),Math.floor(k%588/28),k%28]:null},x=h(a),y=h(b);if(x&&y)return(x[0]!=y[0]?.4:0)+(x[1]!=y[1]?.4:0)+(x[2]!=y[2]?.2:0);return a.toLowerCase()==b.toLowerCase()?0:1};
/* 붙여 넣은 가사 A에 인식 결과 B의 시간을 옮김 */
function retime(A,B,end,S){const n=A.length,m=B.length;if(!m)return null;const D=new Float32Array((n+1)*(m+1)),W=m+1;for(let j=1;j<=m;j++)D[j]=j*.7;for(let i=1;i<=n;i++){D[i*W]=i*.7;for(let j=1;j<=m;j++)D[i*W+j]=Math.min(D[(i-1)*W+j-1]+jm(A[i-1].s,B[j-1].s),D[(i-1)*W+j]+.7,D[i*W+j-1]+.7)}let i=n,j=m;const t=Array(n).fill(null);while(i&&j){const v=D[i*W+j],c=jm(A[i-1].s,B[j-1].s);if(Math.abs(v-D[(i-1)*W+j-1]-c)<1e-4){if(c<.9)t[i-1]=B[j-1].t;i--;j--}else if(Math.abs(v-D[(i-1)*W+j]-.7)<1e-4)i--;else j--}
 // 녹음에 없는 뒷부분 가사는 남은 음표 수만큼만
 let z=n-1;while(z>=0&&t[z]==null)z--;if(S&&z>=0){const room=S.filter(x=>x>t[z]+.1).length;if(n-1-z>room+1)return retime(A.slice(0,z+1+room),B,end)}
 let a=-1;for(let k=0;k<=n;k++)if(k==n||t[k]!=null){const l=a<0?Math.max(0,(k<n?t[k]:end)-.35*(k-a)):t[a],r=k<n?t[k]:Math.min(end,l+.35*(k-a));for(let q=a+1;q<k;q++)t[q]=l+(r-l)*(q-a)/(k-a);a=k}let e=n;/* 끝 한 자리에 몰린 글자는 버림 */if(S)for(let k=0;k+4<n;k++)if(t[k+4]-t[k]<.05&&n-k>S.filter(x=>x>t[k]-.1).length+2){e=k+1;break}return A.slice(0,e).map((u,k)=>({...u,t:+t[k].toFixed(2)}))}
/* 음절 U를 음표 시작 시각 S에 차례대로 붙임 → 음표마다 글자 */
function toNotes(U,S){const n=U.length,m=S.length,o=Array(m).fill('');if(!n||!m)return o;const W=m,C=new Float32Array(n*m).fill(1e9),B=new Int32Array(n*m).fill(-1);for(let i=0;i<n;i++){let b=1e9,bj=-1;for(let j=0;j<m;j++){if(i&&j&&C[(i-1)*W+j-1]<b){b=C[(i-1)*W+j-1];bj=j-1}const d=Math.min(2.5,Math.abs(U[i].t-.05-S[j])),v=d*d+d*.4;let c=(i?b:0)+v,k=i?bj:-1;if(i&&C[(i-1)*W+j]+.5+v<c){c=C[(i-1)*W+j]+.5+v;k=j}C[i*W+j]=c;B[i*W+j]=k}}let j=0;for(let k=1;k<m;k++)if(C[(n-1)*W+k]<C[(n-1)*W+j])j=k;for(let i=n-1;i>=0;i--){const u=U[i];o[j]=u.s+(o[j]?(/[a-z]/i.test(u.s)?' ':'')+o[j]:'');j=B[i*W+j];if(j<0)break}return o}
G.JL={feat,segs,decode,units,split,retime,toNotes};
})(typeof self!='undefined'?self:globalThis);
