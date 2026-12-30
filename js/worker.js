/* 무거운 계산은 여기서: 파트 나누기, 채보 */
importScripts('dsp.js','music.js','../lib/ort.webgpu.min.js','../lib/lame.js');
ort.env.wasm.wasmPaths=new URL('../lib/',location.href).href;ort.env.wasm.numThreads=self.crossOriginIsolated?Math.max(1,Math.min(8,(navigator.hardwareConcurrency||2)-1)):1;ort.env.logLevel='error';
const say=(k,v)=>postMessage({k,...v}),AI='jplenote-ai-1';let sep,nmp,mode;
async function load(files,total){let c;try{c=await caches.open(AI)}catch(e){}const P=[];let got=0;for(const f of files){const u=new URL('../lib/ai/'+f,location.href).href;let r=c&&await c.match(u);if(r){const b=new Uint8Array(await r.arrayBuffer());got+=b.length;P.push(b);continue}
 r=await fetch(u);if(!r.ok)throw Error('AI를 받지 못했어요. 인터넷 연결을 확인해 주세요.');const rd=r.body.getReader(),L=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;L.push(value);n+=value.length;say('dl',{p:(got+n)/total})}const b=new Uint8Array(n);let o=0;for(const x of L){b.set(x,o);o+=x.length}got+=n;P.push(b);try{c&&await c.put(u,new Response(b))}catch(e){}}
 const a=new Uint8Array(got);let o=0;for(const x of P){a.set(x,o);o+=x.length}return a}
async function engine(gpu){const m=await load(['d6-0','d6-1'],66038996);say('st',{t:'AI를 준비하는 중이에요'});if(gpu&&navigator.gpu&&await navigator.gpu.requestAdapter().catch(()=>0)){try{sep=await ort.InferenceSession.create(m,{executionProviders:['webgpu'],enableMemPattern:false});mode='gpu';return}catch(e){console.warn(e)}}
 sep=await ort.InferenceSession.create(m,{executionProviders:['wasm'],enableMemPattern:false,enableCpuMemArena:false});mode='cpu'}
const run=async(x,g)=>{const a=new ort.Tensor('float32',x,[1,2,JD.SEG]),b=new ort.Tensor('float32',g,[1,4,2048,336]),o=await sep.run({mix:a,mag:b}),r={z:await o.z.getData(),t:await o.t.getData()};o.z.dispose();o.t.dispose();return r};
function mp3([L,R],g){const e=new lamejs.Mp3Encoder(2,44100,160),o=[],n=L.length,B=1152*20,a=new Int16Array(B),b=new Int16Array(B);for(let i=0;i<n;i+=B){const m=Math.min(B,n-i);for(let k=0;k<m;k++){a[k]=Math.max(-1,Math.min(1,L[i+k]*g))*32767;b[k]=Math.max(-1,Math.min(1,R[i+k]*g))*32767}const d=e.encodeBuffer(a.subarray(0,m),b.subarray(0,m));if(d.length)o.push(new Uint8Array(d))}const d=e.flush();if(d.length)o.push(new Uint8Array(d));return new Blob(o,{type:'audio/mpeg'})}
const NAME={vocals:'보컬',drums:'드럼',bass:'베이스',guitar:'기타',piano:'피아노',other:'신스_그외'};
async function split({L,R,cpu}){if(!sep||(cpu&&mode=='gpu'))await engine(!cpu);const t=Date.now(),pr=(i,n)=>say('sep',{p:i/n,left:(Date.now()-t)/i*(n-i)/1000,mode});say('sep',{p:0,mode});let S;
 try{S=await JD.separate(L,R,run,pr,true)}catch(e){if(mode!='gpu')throw e;console.warn('GPU→CPU',e);await engine(false);say('sep',{p:0,mode});S=await JD.separate(L,R,run,pr,false)}
 let pk=0;for(const k in S)for(const x of S[k])for(let i=0;i<x.length;i+=3){const v=Math.abs(x[i]);if(v>pk)pk=v}const g=pk>.99?.99/pk:1,out=[];let i=0;for(const k of['vocals','drums','bass','guitar','piano','other']){let e=0;for(let j=0;j<S[k][0].length;j+=7)e+=S[k][0][j]**2;e=Math.sqrt(e/(S[k][0].length/7));say('enc',{p:i++/6});if(e<.0012)continue;out.push([NAME[k]+'.mp3',mp3(S[k],g)]);S[k]=null}
 say('done',{out,sec:(Date.now()-t)/1000,mode})}
const nrun=async b=>{const r=await nmp.run({[nmp.inputNames[0]]:new ort.Tensor('float32',b,[1,43844,1])});return{note:r['StatefulPartitionedCall:1'].data,onset:r['StatefulPartitionedCall:2'].data}};
/* S: {drums,bass,vocal,guitar,piano,harm,mix} 22050Hz 한 채널 */
async function transcribe({S}){if(!nmp)nmp=await ort.InferenceSession.create(await load(['nmp.onnx'],230444),{executionProviders:['wasm']});const ks=['harm','bass','vocal','guitar','piano'].filter(k=>S[k]),P={};for(let i=0;i<ks.length;i++)P[ks[i]]=await JD.pitch(S[ks[i]],nrun,(a,b)=>say('scr',{p:(i+a/b)/ks.length}));
 const B=JM.beats(S.mix,22050),src=P.harm||P.guitar||P.piano||P.vocal||P.bass,C=JM.chroma(src,B.t,40,96),K=JM.key(C),H=JM.tidy(JM.chords(C,P.bass?JM.chroma(P.bass,B.t,28,55):null,K)),N={};
 if(P.vocal)N.vocal=JM.mono(JM.notes(P.vocal,{on:.5,fr:.3,min:9,lo:45,hi:84}));if(P.guitar)N.guitar=JM.notes(P.guitar,{on:.5,fr:.3,min:7,lo:40,hi:88});if(P.piano)N.piano=JM.notes(P.piano,{on:.5,fr:.3,min:7,lo:33,hi:100});if(P.bass)N.bass=JM.low(JM.notes(P.bass,{on:.6,fr:.3,min:7,lo:28,hi:60}));
 for(const k in N)N[k]=N[k].map(n=>[+n.t.toFixed(3),+n.e.toFixed(3),n.p,+n.v.toFixed(2)]);
 say('score',{r:{v:1,bpm:B.bpm,bt:B.t.map(x=>+x.toFixed(4)),K,H,N,meter:4,down:JM.downbeat(H,B.low,4),low:B.low.map(x=>+x.toFixed(2)),div:B.bpm>96?2:4}})}
onmessage=async({data:d})=>{try{await(d.k=='split'?split(d):transcribe(d))}catch(e){console.error(e);say('err',{m:/memory|alloc|bad_alloc|Aborted|RangeError/i.test(String(e))?'기기 메모리가 부족해요. 다른 창을 닫고 컴퓨터에서 다시 해 주세요.':e.message||String(e)})}};
