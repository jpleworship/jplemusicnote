'use strict';
const VER='0.1',$=i=>document.getElementById(i),fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
/* 파일 이름으로 파트 알아보기: [찾을 말, 이름, 색, 순서] */
const KINDS=[[/남자|(^|[^e])male/i,'남자 보컬','#6fd3e8',2],[/여자|female/i,'여자 보컬','#ff9ed0',3],[/화음|코러스|back|harm|chorus/i,'화음 보컬','#ffc36b',1],[/메인|lead/i,'메인 보컬','#ff8f7a',0],[/other_inst|instrumental|MR/,'반주','#a9a3b3',9],[/보컬|vocal/i,'보컬','#ff8f7a',0],[/드럼|drum/i,'드럼','#f2788f',4],[/베이스|bass/i,'베이스','#6fb7ff',5],[/기타|guitar/i,'기타','#7fd6a4',6],[/피아노|piano|건반/i,'피아노','#b9acff',7],[/신스|그 ?외|other|synth/i,'신스·그 외','#a9a3b3',8]];
const kind=n=>{const k=KINDS.find(k=>k[0].test(n));return k?{name:k[1],color:k[2],o:k[3]}:{name:n.replace(/\.[^.]+$/,'').slice(0,24),color:'#d3ccdf',o:10}};

/* 저장소 (이 기기 안) */
let dbp;const db=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('jplemusicnote',1);r.onupgradeneeded=()=>{r.result.createObjectStore('songs',{keyPath:'id'});r.result.createObjectStore('audio')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
const tx=async(m,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction(['songs','audio'],m),q=f(t);t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)})};
const say=t=>$('msg').textContent=t||'';
function ask(h,p,bs){const d=$('dlg');d.querySelector('h2').textContent=h;d.querySelector('p').textContent=p;const a=d.querySelector('.acts');a.replaceChildren();return new Promise(ok=>{let v=null;bs.forEach(([t,val,pri])=>{const b=document.createElement('button');b.textContent=t;if(pri)b.className='pri';b.onclick=()=>{v=val;d.close()};a.append(b)});d.onclose=()=>ok(v);d.showModal()})}

/* 곡 목록 */
async function list(){const L=((await tx('readonly',t=>t.objectStore('songs').getAll()))||[]).sort((a,b)=>b.at-a.at);$('songs').replaceChildren(...L.map(s=>{const r=document.createElement('div');r.className='song';r.innerHTML='<button class="o"><i class="dots"></i><span><b></b><small></small></span></button><button class="x">지우기</button>';r.querySelector('.dots').append(...s.stems.map(x=>{const i=document.createElement('i');i.style.background=x.color;return i}));r.querySelector('b').textContent=s.name;r.querySelector('small').textContent=s.stems.length+'개 파트 · '+fmt(s.dur);r.querySelector('.o').onclick=()=>open(s);r.querySelector('.x').onclick=async()=>{if(await ask('이 곡을 지울까요?',s.name+'\n이 기기에서만 지워져요. 넣었던 파일이 있으면 다시 넣을 수 있어요.',[['지우기',1,1],['그대로 두기',0]])){await tx('readwrite',t=>{t.objectStore('songs').delete(s.id);s.stems.forEach((_,i)=>t.objectStore('audio').delete(s.id+':'+i))});list()}};return r}))}
const AUD=/\.(mp3|wav|m4a|flac|ogg|aac)$/i;
async function add(files,title){try{say('곡을 넣는 중이에요…');let out=[],name=title;for(const f of files){if(/\.zip$/i.test(f.name)){name=name||f.name.replace(/\.zip$/i,'').replace(/_?스템.*$/,'').replace(/_/g,' ').trim();const d=new Uint8Array(await f.arrayBuffer()),z=await new Promise((ok,no)=>fflate.unzip(d,(e,r)=>e?no(Error('ZIP 파일을 열 수 없어요.')):ok(r)));for(const k in z)if(AUD.test(k)&&!/__MACOSX/.test(k))out.push([k.split('/').pop(),z[k]])}else if(AUD.test(f.name))out.push([f.name,new Uint8Array(await f.arrayBuffer())])}
 if(!out.length)throw Error('음원 파일을 찾지 못했어요. ZIP이나 MP3·WAV·M4A 파일을 넣어 주세요.');
 name=name||out[0][0].replace(/\.[^.]+$/,'').replace(/_/g,' ').slice(0,40);
 const st=out.map(([n,b])=>({...kind(n),b})).sort((a,b)=>a.o-b.o),oc=new OfflineAudioContext(2,1,22050);let dur=0;
 for(let i=0;i<st.length;i++){say('소리를 읽는 중이에요… '+(i+1)+'/'+st.length);let a;try{a=await oc.decodeAudioData(st[i].b.slice().buffer)}catch(e){throw Error('"'+out[i][0]+'" 파일을 열 수 없어요.')}dur=Math.max(dur,a.duration);const c=a.getChannelData(0),n=600,h=c.length/n;st[i].peaks=Array.from({length:n},(_,k)=>{let m=0;for(let j=Math.floor(k*h),e=Math.floor((k+1)*h);j<e;j+=4){const v=Math.abs(c[j]);if(v>m)m=v}return+m.toFixed(3)})}
 const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6),s={id,name,dur,at:Date.now(),stems:st.map(({name,color,o,peaks})=>({name,color,o,peaks}))};
 await tx('readwrite',t=>{t.objectStore('songs').put(s);st.forEach((x,i)=>t.objectStore('audio').put(new Blob([x.b]),id+':'+i))});navigator.storage&&navigator.storage.persist&&navigator.storage.persist();say('');await list();return s}
 catch(e){say(e.name=='QuotaExceededError'?'기기 저장 공간이 부족해요. 안 쓰는 곡을 지우고 다시 넣어 주세요.':e.message||'곡을 넣지 못했어요.')}}

/* 재생: 파트마다 16비트로 풀어 두고 1초씩 이어 붙여 재생 → 휴대폰에서도 메모리를 아낌 */
let ac,rate,song,S=[],pcm=[],gain=[],out,on=false,at=0,t0=0,head=0,live=[],A=null,B=null,tok=0;
const now=()=>on?at+Math.max(0,ac.currentTime-t0):at;
async function open(s){const my=++tok;song=s;S=s.stems.map(()=>({m:0,s:0,v:100}));pcm=[];at=0;A=B=null;$('lib').hidden=true;$('play').hidden=false;$('home').hidden=false;$('inst').hidden=true;$('ttl').textContent=s.name;$('pp').disabled=true;$('pp').textContent='준비 중';rowsUI();presets();loopUI();scrollTo(0,0);if(location.hash!='#play')history.pushState(0,'','#play');
 try{const small=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<600;rate=small?24000:32000;if(!ac||ac.sampleRate!=rate){ac&&ac.close();ac=new(window.AudioContext||webkitAudioContext)({sampleRate:rate})}try{navigator.audioSession.type='playback'}catch(e){}
 out=ac.createGain();out.gain.value=.8;const lim=ac.createDynamicsCompressor();lim.threshold.value=-2;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.002;out.connect(lim);lim.connect(ac.destination);gain=s.stems.map(()=>{const g=ac.createGain();g.connect(out);return g});
 for(let i=0;i<s.stems.length;i++){if(my!=tok)return;$('pp').textContent='준비 '+(i+1)+'/'+s.stems.length;const b=await tx('readonly',t=>t.objectStore('audio').get(s.id+':'+i)),a=await new OfflineAudioContext(2,1,rate).decodeAudioData(await b.arrayBuffer());pcm.push([0,1].map(c=>{const x=a.getChannelData(Math.min(c,a.numberOfChannels-1)),y=new Int16Array(x.length);for(let k=0;k<x.length;k++)y[k]=Math.max(-1,Math.min(1,x[k]))*32767;return y}))}
 if(my!=tok)return;mix();$('pp').disabled=false;$('pp').textContent='재생'}catch(e){$('pp').textContent='열기 실패';ask('곡을 열지 못했어요','기기 메모리가 부족할 수 있어요. 다른 앱을 닫고 다시 열어 주세요.',[['확인',1,1]])}}
function chunk(p,when){const n=rate,o=Math.round(p*rate);pcm.forEach((c,i)=>{if(o>=c[0].length)return;const L=Math.min(n,c[0].length-o),b=ac.createBuffer(2,L,rate);for(let k=0;k<2;k++){const d=b.getChannelData(k),x=c[k];for(let j=0;j<L;j++)d[j]=x[o+j]/32767}const s=ac.createBufferSource();s.buffer=b;s.connect(gain[i]);s.start(when);live.push(s);s.onended=()=>{live=live.filter(z=>z!=s)}})}
function halt(){live.forEach(s=>{s.onended=null;try{s.stop()}catch(e){}});live=[]}
function start(p){halt();at=Math.max(0,Math.min(p,song.dur));t0=ac.currentTime+.08;head=0;pump()}
function pump(){if(!on)return;while(t0+head<ac.currentTime+2.5&&at+head<song.dur){chunk(at+head,t0+head);head++}}
async function toggle(){if($('pp').disabled)return;if(on){at=now();on=false;halt()}else{await ac.resume();on=true;start(at>=song.dur-.2?0:at)}$('pp').textContent=on?'멈춤':'재생'}
function seek(p){p=Math.max(0,Math.min(song.dur-.1,p));if(on)start(p);else at=p;draw()}
function mix(){const any=S.some(x=>x.s);S.forEach((x,i)=>{const l=any?x.s:!x.m,r=$('rows').children[i];r.classList.toggle('off',!l);const[m,o]=r.querySelectorAll('button');m.setAttribute('aria-pressed',!!x.m);o.setAttribute('aria-pressed',!!x.s);r.querySelector('input').value=x.v;if(gain[i])gain[i].gain.setTargetAtTime(l?x.v/100:0,ac.currentTime,.015)})}
function rowsUI(){$('rows').replaceChildren(...song.stems.map((s,i)=>{const r=document.createElement('div');r.className='r';r.innerHTML='<div><div class="n"><b></b><button>끄기</button><button>혼자</button></div><input type="range" min="0" max="150" value="100"></div><div class="w" tabindex="0" role="slider" aria-valuemin="0"><u hidden></u><canvas></canvas><i></i></div>';r.querySelector('b').textContent=s.name;const[m,o]=r.querySelectorAll('button'),v=r.querySelector('input'),w=r.querySelector('.w');m.setAttribute('aria-label',s.name+' 끄기');o.setAttribute('aria-label',s.name+'만 듣기');v.setAttribute('aria-label',s.name+' 소리 크기');w.setAttribute('aria-label',s.name+' 재생 위치');w.setAttribute('aria-valuemax',Math.round(song.dur));v.style.accentColor=s.color;m.onclick=()=>{S[i].m^=1;mix()};o.onclick=()=>{S[i].s^=1;mix()};v.oninput=()=>{S[i].v=+v.value;mix()};w.onclick=e=>{const b=w.getBoundingClientRect();seek((e.clientX-b.left)/b.width*song.dur)};w.onkeydown=e=>{if(e.key=='ArrowLeft')seek(now()-5);if(e.key=='ArrowRight')seek(now()+5)};return r}));waves();draw()}
function presets(){const id=f=>song.stems.map((s,i)=>f(s)?i:-1).filter(i=>i>=0),V=id(s=>/보컬/.test(s.name)),N=[['전체 듣기',[],[]]];if(V.length&&V.length<S.length){N.push(['MR (보컬 빼고)',V,[]],['보컬만',[],V])}song.stems.forEach((s,i)=>N.push([s.name+' 빼고',[i],[]]));$('pre').replaceChildren(...N.map(([t,m,s])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{S.forEach((x,i)=>{x.m=+m.includes(i);x.s=+s.includes(i)});mix()};return b}))}
function waves(){if(!song)return;[...$('rows').children].forEach((r,i)=>{const c=r.querySelector('canvas'),w=c.clientWidth,h=c.clientHeight,k=devicePixelRatio||1;if(!w)return;c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.scale(k,k);g.fillStyle=song.stems[i].color;const P=song.stems[i].peaks,m=Math.max(.3,...P),n=Math.floor(w/3);for(let x=0;x<n;x++){const y=Math.max(1,P[Math.floor(x/n*P.length)]/m*(h-4));g.fillRect(x*3,(h-y)/2,2,y)}})}
function draw(){if(!song)return;const p=Math.min(now(),song.dur);$('time').textContent=fmt(p)+' / '+fmt(song.dur);for(const r of $('rows').children){r.querySelector('i').style.left=p/song.dur*100+'%';r.querySelector('.w').setAttribute('aria-valuenow',Math.round(p))}}
function loopUI(){$('la').setAttribute('aria-pressed',A!=null);$('lb').setAttribute('aria-pressed',B!=null);$('la').textContent=A!=null?'시작 '+fmt(A):'반복 시작';$('lb').textContent=B!=null?'끝 '+fmt(B):'반복 끝';for(const u of document.querySelectorAll('.w u')){u.hidden=A==null&&B==null;u.style.left=(A||0)/song.dur*100+'%';u.style.right=(1-(B??song.dur)/song.dur)*100+'%'}}
$('la').onclick=()=>{A=A==null?now():null;if(B!=null&&A!=null&&B<=A+.5)B=null;loopUI()};$('lb').onclick=()=>{B=B==null?now():null;if(B!=null&&B<=(A||0)+.5){B=null;ask('반복할 구간이 너무 짧아요','시작보다 뒤에서 [반복 끝]을 눌러 주세요.',[['확인',1,1]])}loopUI()};
function close(){tok++;on=false;halt();pcm=[];song=null;$('play').hidden=true;$('lib').hidden=false;$('home').hidden=true;$('ttl').textContent='제이플음악노트';instUI()}
$('home').onclick=()=>history.back();addEventListener('popstate',()=>{if(song&&location.hash!='#play')close()});
$('pp').onclick=toggle;$('bk').onclick=()=>seek(now()-10);$('fw').onclick=()=>seek(now()+10);
addEventListener('keydown',e=>{if(song&&e.code=='Space'&&!/BUTTON/.test(e.target.tagName)&&!$('dlg').open){e.preventDefault();toggle()}});
addEventListener('resize',waves);
setInterval(()=>{if(!on||!song)return;const p=now();if(B!=null&&p>=B)start(A||0);else if(p>=song.dur){if(A!=null)start(A);else{on=false;halt();at=0;$('pp').textContent='재생'}}else pump();draw()},60);

$('file').onchange=async e=>{const f=[...e.target.files];e.target.value='';if(f.length)await add(f)};
$('file').parentNode.onkeydown=e=>{if(e.key=='Enter'||e.key==' ')$('file').click()};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();if(!song&&e.dataTransfer.files.length)add([...e.dataTransfer.files])});
$('demo').onclick=async()=>{try{const b=await(await fetch('demo.zip')).blob(),s=await add([new File([b],'demo.zip')],'예시 연주곡');if(s)open(s)}catch(e){say('예시 곡을 받지 못했어요. 인터넷 연결을 확인해 주세요.')}};

/* 홈 화면에 추가 */
let bip;const inApp=matchMedia('(display-mode:standalone)').matches||navigator.standalone,ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
function instUI(){$('inst').hidden=inApp||!!song}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();bip=e});
$('inst').onclick=async()=>{if(bip){bip.prompt();await bip.userChoice;bip=null}else ask('홈 화면에 추가하기',ios?'1. 사파리에서 공유 버튼(네모에 위쪽 화살표)을 눌러요.\n2. [홈 화면에 추가]를 눌러요.\n3. 오른쪽 위 [추가]를 누르면 끝이에요.\n\n카카오톡에서 열었다면 먼저 사파리로 열어 주세요.':'크롬이나 엣지의 메뉴(점 3개)에서 [홈 화면에 추가] 또는 [앱 설치]를 눌러 주세요.\n\n카카오톡에서 열었다면 먼저 크롬으로 열어 주세요.',[['확인',1,1]])};

/* 인트로 약 1.6초, 누르면 건너뜀 */
{const c=['#ff8f7a','#ffc36b','#6fd3e8','#ff9ed0','#6fb7ff','#7fd6a4','#b9acff'],h=[30,54,82,108,96,62,86,104,70,44,76,50,28];document.querySelector('.iw').innerHTML=h.map((x,i)=>`<i style="--h:${x}px;--c:${c[i%7]};--d:${(Math.abs(i-6)*.025).toFixed(3)}s"></i>`).join('');const I=$('intro'),x=()=>I.remove();I.onclick=x;setTimeout(x,1700)}
$('ver').textContent='버전 '+VER;if(location.hash)history.replaceState(0,'','./');instUI();list().catch(()=>say('이 브라우저에서는 곡을 저장할 수 없어요. 비공개 창이라면 일반 창에서 열어 주세요.'));
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
