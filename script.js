const $=s=>document.querySelector(s),esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MIME={mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',wav:'audio/wav',ogg:'audio/ogg',oga:'audio/ogg',flac:'audio/flac',opus:'audio/ogg',mp4:'audio/mp4',caf:'audio/x-caf'};
const ext=n=>n.split('.').pop().toLowerCase();
const mimeOf=f=>f.type&&f.type.startsWith('audio/')?f.type:MIME[ext(f.name)]||'';
const VID=new Set(['mp4','m4v','mov','3gp','3g2']),NOVID=new Set(['webm','mkv','avi','flv','wmv','mpg','mpeg','ts','m2ts','ogv','asf','vob']);
/* a = áudio · v = vídeo do qual dá para tirar o áudio · x = vídeo de formato sem suporte */
const kind=f=>{const e=ext(f.name),t=f.type||'';return VID.has(e)||t=='video/mp4'||t=='video/quicktime'?'v':NOVID.has(e)||t.startsWith('video/')?'x':MIME[e]||t.startsWith('audio/')?'a':null};
const fmt=s=>{s|=0;return(s/60|0)+':'+String(s%60).padStart(2,'0')};
function cleanName(n){
 n=n.replace(/\s*\[[\w-]{11}\]\s*$/,'').trim();
 try{const f=decodeURIComponent(escape(n));if(/[À-ÿ]/.test(f)&&!/Ã.|Â.|â€/.test(f))n=f}catch(e){}
 return n}

let P=[],TR=[],cur_pl=null,db=null,S={files:[],cover:null},editing=false,busy=false,drag=false,lastArt=null;
const Q={list:[],pos:0,mode:'seq',pl:null,nl:null,man:new Set()},MEM=new Map();
const fp=$('#fp'),qp=$('#qp'),fsk=$('#fsk'),mline=$('#mline'),fte=$('#fte'),ftt=$('#ftt');

/* ---------- armazenamento ----------
   pl = playlists (só texto e capa, leve) · au = os áudios, um registro por faixa, lidos só ao tocar · tr = treinos */
const openDb=()=>new Promise((ok,no)=>{const r=indexedDB.open('treino-audios',3);
 r.onupgradeneeded=()=>{const d=r.result;for(const[n,k]of[['pl','id'],['tr','id'],['au','k']])if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:k})};
 r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result)};r.onerror=()=>no(r.error)});
const tx=(st,m,f)=>new Promise((ok,no)=>{const t=db.transaction(st,m),q=f(t.objectStore(st));
 t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)});
const getAu=k=>db?tx('au','readonly',s=>s.get(k)):Promise.resolve(MEM.get(k));
const putAu=(k,buf,type)=>db?tx('au','readwrite',s=>s.put({k,buf,type})):(MEM.set(k,{k,buf,type}),Promise.resolve());
const delAu=k=>k&&db?tx('au','readwrite',s=>s.delete(k)).catch(()=>{}):(MEM.delete(k),0);
async function save(p){if(db)try{await tx('pl','readwrite',s=>s.put(p))}catch(e){alert('Não consegui salvar. O espaço do aparelho pode ter acabado.')}}
/* versão anterior guardava o áudio dentro da playlist (base64): move para o registro próprio, uma playlist por vez */
async function migrate(){const ids=await tx('pl','readonly',s=>s.getAllKeys());
 for(const id of ids){const p=await tx('pl','readonly',s=>s.get(id));if(!p||!p.tracks.some(t=>t.data))continue;
  $('#st').textContent='Otimizando seus áudios (só desta vez)…';
  for(let i=0;i<p.tracks.length;i++){const t=p.tracks[i];if(!t.data)continue;
   const r=await fetch(t.data),buf=await r.arrayBuffer(),ct=r.headers.get('content-type')||'',k='m'+id+'_'+i;
   await putAu(k,buf,ct.startsWith('audio/')?ct:MIME[ext((t.key||'').split('|')[0])]||'');t.k=k;delete t.data}
  await tx('pl','readwrite',s=>s.put(p))}}
async function init(){
 try{db=await openDb();try{await migrate()}catch(e){console.error(e)}P=(await tx('pl','readonly',s=>s.getAll()))||[]}
 catch(e){db=null;$('#warn').textContent='Este navegador não permite guardar os dados. Tudo some ao fechar a página.'}
 await trLoad();
 await loadDemo();
 try{const p=await navigator.storage.persist(),e=await navigator.storage.estimate();
  $('#st').textContent='Armazenamento '+(p?'persistente':'não garantido')+': '+Math.round(e.usage/1e6)+' MB usados'}catch(e){}
 home()}

/* playlist de exemplo: se houver a pasta demo/ ao lado do app, ela entra sozinha na primeira abertura vazia (uma vez só) */
async function loadDemo(){
 try{if(localStorage.getItem('demo'))return;if(P.length)return localStorage.setItem('demo','1');
  const r=await fetch('demo/playlist.json');if(!r.ok)return;const m=await r.json(),tracks=[];
  $('#st').textContent='Carregando a playlist de exemplo…';
  for(const t of m.tracks){const f=await fetch('demo/'+t.file);if(!f.ok)continue;
   const k='d'+Date.now()+tracks.length;await putAu(k,await f.arrayBuffer(),MIME[ext(t.file)]||f.headers.get('content-type')||'');
   tracks.push({key:'demo|'+t.file,k,name:t.name})}
  if(!tracks.length)return;
  let c=null;if(m.cover){const f=await fetch('demo/'+m.cover);if(f.ok)c=await cover(await f.blob())}
  const p={id:Date.now(),name:m.name||'Playlist de exemplo',cover:c&&c.cover,thumb:c&&c.thumb,tracks};
  P.push(p);await save(p);localStorage.setItem('demo','1')}
 catch(e){console.error('Playlist de exemplo:',e)}}

/* ---------- cor da capa ---------- */
const dominant=src=>new Promise(ok=>{const i=new Image();i.onload=()=>{
 const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d');x.drawImage(i,0,0,24,24);
 const d=x.getImageData(0,0,24,24).data;let r=0,g=0,b=0,w=0;
 for(let k=0;k<d.length;k+=4){const R=d[k],G=d[k+1],B=d[k+2],mx=Math.max(R,G,B),mn=Math.min(R,G,B),
  s=mx?(mx-mn)/mx:0,l=(mx+mn)/510,t=.05+s*s*(1-Math.abs(l*2-1));r+=R*t;g+=G*t;b+=B*t;w+=t}
 ok([r/w|0,g/w|0,b/w|0])};i.onerror=()=>ok(null);i.src=src});
function setBg(on,rgb){const r=document.documentElement;
 rgb?r.style.setProperty('--pcr',rgb.join(',')):r.style.removeProperty('--pcr');$('#bg').classList.toggle('on',on)}
const artHtml=(p,big)=>p.cover?`<img src="${big?p.cover:p.thumb||p.cover}" alt="">`:'<span class="mu">Sem capa</span>';

/* ---------- telas ---------- */
function home(){cur_pl=null;editing=false;$('#pv').hidden=$('#tr').hidden=true;$('#home').hidden=false;setBg(false);
 $('#grid').innerHTML=P.map(p=>`<div class="card" onclick="pview(${p.id})"><div class="art">${artHtml(p)}</div><b>${esc(p.name)}</b><small>${p.tracks.length} áudios</small></div>`).join('')
  ||'<p class="mu">Nenhuma playlist ainda. Toque em “Nova playlist” e escolha seus áudios.</p>'}
function showTab(i){$('#tb0').classList.toggle('on',!i);$('#tb1').classList.toggle('on',!!i);
 $('#pill').style.transform=i?'translateX(100%)':'none';$('#pv').hidden=true;
 if(i)($('#home').hidden=true,$('#tr').hidden=false,setBg(false),trView());else home()}
function pview(id){const p=typeof id=='object'?id:P.find(x=>x.id==id);if(!p)return;cur_pl=p;
 if($('#pv').hidden)scrollTo(0,0);
 $('#home').hidden=$('#tr').hidden=true;$('#pv').hidden=false;
 $('#pc').innerHTML=artHtml(p,1);$('#pn').innerHTML=editing?`<input type="text" value="${esc(p.name)}" aria-label="Nome da playlist" oninput="rnPl(this.value)" onblur="if(!this.value.trim())this.value=cur_pl.name">`:esc(p.name);$('#pk').textContent=p.tracks.length+' áudios';
 $('#eb').textContent=editing?'Concluir':'Editar';$('#eb').classList.toggle('on',editing);
 $('#tl').classList.toggle('edit',editing);renderTracks(p);applyColor(p)}
async function applyColor(p){
 if(p.cover&&!p.rgb){p.rgb=await dominant(p.thumb||p.cover);if(p.rgb)save(p)}
 if(cur_pl===p)setBg(true,p.cover?p.rgb:null)}
function renderTracks(p){
 $('#tl').innerHTML=p.tracks.map((t,i)=>editing
  ?`<li><em>${i+1}</em><input type="text" value="${esc(t.name)}" aria-label="Nome do áudio" oninput="rnTrack(${i},this.value)" onblur="if(!this.value.trim())this.value=cur_pl.tracks[${i}].name"><button class="rm" onclick="delTrack(${i})">Remover</button></li>`
  :`<li data-i="${i}"><em>${i+1}</em><span>${esc(t.name)}</span></li>`).join('');
 markNow()}
function markNow(){const t=cur_pl&&Q.list[Q.pos];
 document.querySelectorAll('#tl li').forEach(li=>li.classList.toggle('now',!!t&&cur_pl.tracks[li.dataset.i]===t))}
function toggleEdit(){editing=!editing;pview(cur_pl)}

/* ---------- nova playlist e edição ---------- */
function openSh(){S={files:[],cover:null};$('#nm').value=$('#fl').value=$('#cv').value='';$('#sel').textContent='Nada selecionado';$('#sh').hidden=false}
const closeSh=()=>$('#sh').hidden=true;
const sel=()=>{const k=S.files.map(kind),ok=k.filter(x=>x=='a'||x=='v').length,no=k.filter(x=>x=='x').length;
 $('#sel').textContent=ok+' arquivo(s)'+(k.includes('v')?' · de vídeo só o áudio é guardado':'')+(no?` · ${no} sem suporte`:'')+(S.cover?' · com capa':'')};
$('#fl').onchange=e=>{S.files=[...e.target.files];sel()};
$('#cv').onchange=async e=>{S.cover=await cover(e.target.files[0]);sel()};
/* capa: versão grande (nítida na tela cheia) e miniatura (grade e barra); reduz em etapas para não perder nitidez */
const cover=f=>new Promise(ok=>{if(!f)return ok(null);const i=new Image();i.onload=()=>{
 const sc=(m,q)=>{let w=i.width,h=i.height,s=i;const k=Math.min(1,m/Math.max(w,h)),tw=Math.round(w*k),th=Math.round(h*k);
  while(w/2>=tw&&h/2>=th){const c=document.createElement('canvas');w=c.width=Math.round(w/2);h=c.height=Math.round(h/2);c.getContext('2d').drawImage(s,0,0,w,h);s=c}
  const c=document.createElement('canvas');c.width=tw;c.height=th;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(s,0,0,tw,th);return c.toDataURL('image/jpeg',q)};
 const r={cover:sc(1200,.92),thumb:sc(360,.85)};URL.revokeObjectURL(i.src);ok(r)};
 i.onerror=()=>ok(null);i.src=URL.createObjectURL(f)});

/* áudio de vídeo (mp4, mov, m4v, 3gp): copia só a trilha de áudio para um arquivo novo, sem recodificar.
   Lê apenas o índice do arquivo (moov) e os pedaços de áudio, então não carrega o vídeo na memória. */
const u32=(d,o)=>d.getUint32(o),tag=(d,o)=>String.fromCharCode(d.getUint8(o),d.getUint8(o+1),d.getUint8(o+2),d.getUint8(o+3));
function kids(d,s,e){const r=[];for(let o=s;o+8<=e;){let z=u32(d,o),h=8;if(z==1){z=u32(d,o+8)*4294967296+u32(d,o+12);h=16}else if(!z)z=e-o;
 if(z<h||o+z>e)break;r.push({t:tag(d,o+4),s:o,e:o+z,b:o+h});o+=z}return r}
const kid=(d,p,t)=>kids(d,p.b,p.e).find(k=>k.t==t);
async function audioFromVideo(f){
 let mo=null;for(let o=0;o+8<=f.size;){const d=new DataView(await f.slice(o,o+16).arrayBuffer());let z=u32(d,0);
  if(z==1)z=u32(d,8)*4294967296+u32(d,12);else if(!z)z=f.size-o;if(z<8)break;if(tag(d,4)=='moov'){mo=[o,Math.min(o+z,f.size)];break}o+=z}
 if(!mo)throw'sem índice (moov)';
 const mb=await f.slice(mo[0],mo[1]).arrayBuffer(),d=new DataView(mb),mv=kids(d,0,mb.byteLength)[0],ch=kids(d,mv.b,mv.e);
 if(ch.some(k=>k.t=='mvex'))throw'mp4 fragmentado';
 const mvhd=ch.find(k=>k.t=='mvhd'),trak=ch.filter(k=>k.t=='trak').find(k=>{const m=kid(d,k,'mdia'),h=m&&kid(d,m,'hdlr');return h&&tag(d,h.b+8)=='soun'});
 if(!mvhd||!trak)throw'sem trilha de áudio';
 const stbl=kid(d,kid(d,kid(d,trak,'mdia'),'minf'),'stbl'),st=kids(d,stbl.b,stbl.e),g=t=>st.find(k=>k.t==t);
 const co=g('stco')||g('co64'),sc=g('stsc'),sz=g('stsz');if(!co||!sc||!sz)throw'tabelas de áudio ausentes';
 const wide=co.t=='co64',n=u32(d,co.b+4),sn=u32(d,sc.b+4),fix=u32(d,sz.b+4),off=[],spc=new Array(n).fill(0),len=[];
 for(let i=0;i<n;i++)off.push(wide?u32(d,co.b+8+i*8)*4294967296+u32(d,co.b+12+i*8):u32(d,co.b+8+i*4));
 for(let i=0;i<sn;i++){const a=u32(d,sc.b+8+i*12)-1,c=u32(d,sc.b+12+i*12),z=i+1<sn?u32(d,sc.b+8+(i+1)*12)-1:n;for(let k=a;k<z&&k<n;k++)spc[k]=c}
 let si=0,total=0;for(let c=0;c<n;c++){let t=0;for(let k=0;k<spc[c];k++)t+=fix||u32(d,sz.b+12+(si++)*4);len.push(t);total+=t}
 if(!n||!total)throw'áudio vazio';
 const tr=new Uint8Array(mb).slice(trak.s,trak.e),td=new DataView(tr.buffer),rel=co.b-trak.s;
 const hv=mvhd.e-mvhd.s,moovLen=8+hv+tr.length,base=28+moovLen+8;
 let acc=base;for(let c=0;c<n;c++){if(wide){td.setUint32(rel+8+c*8,Math.floor(acc/4294967296));td.setUint32(rel+12+c*8,acc>>>0)}else td.setUint32(rel+8+c*4,acc);acc+=len[c]}
 const hd=(z,t,x)=>{const a=new Uint8Array(x||8),v=new DataView(a.buffer);v.setUint32(0,z);for(let i=0;i<4;i++)a[4+i]=t.charCodeAt(i);return a};
 const ft=hd(28,'ftyp',28);[...'M4A '].forEach((c,i)=>ft[8+i]=c.charCodeAt(0));[...'M4A mp42isom'].forEach((c,i)=>ft[16+i]=c.charCodeAt(0));
 const parts=[ft,hd(moovLen,'moov'),new Uint8Array(mb).slice(mvhd.s,mvhd.e),tr,hd(8+total,'mdat')];
 for(let c=0;c<n;c++)parts.push(f.slice(off[c],off[c]+len[c]));
 return{buf:await new Blob(parts).arrayBuffer(),type:'audio/mp4'}}

const report=(skip,bad)=>{const m=[];if(skip)m.push(skip+' arquivo(s) repetido(s) ignorado(s).');
 if(bad.length)m.push('Não consegui usar '+bad.length+' arquivo(s): '+bad.slice(0,3).join(', ')+(bad.length>3?'…':'')+'. Vídeo só funciona em mp4, mov, m4v ou 3gp com áudio; de outros formatos, converta para mp4 antes.');
 if(m.length)alert(m.join('\n'))};
async function mk(fs,have,prog){const list=fs.filter(kind),out=[],bad=[],seen=new Set(have||[]);let skip=0,n=0;
 for(const f of list){n++;const key=f.name+'|'+f.size,kd=kind(f);if(seen.has(key)){skip++;continue}seen.add(key);
  if(kd=='x'){bad.push(f.name);continue}
  prog&&prog(n,list.length,kd=='v');let buf,type;
  if(kd=='v'){try{({buf,type}=await audioFromVideo(f))}catch(e){console.error(e);bad.push(f.name);continue}}
  else{buf=await f.arrayBuffer();type=mimeOf(f)}
  const k='n'+Date.now()+Math.random().toString(36).slice(2,7);
  await putAu(k,buf,type);out.push({key,k,name:cleanName(f.name.replace(/\.[^.]+$/,''))})}
 return{out,skip,bad}}
const FAIL='Não consegui salvar os áudios. O espaço do aparelho pode ter acabado.';
async function create(){if(busy)return;const name=$('#nm').value.trim();
 if(!name||!S.files.some(f=>kind(f)))return alert('Dê um nome e escolha ao menos um áudio ou vídeo.');
 busy=true;const b=$('#cbtn');
 try{const{out,skip,bad}=await mk(S.files,0,(n,t,v)=>b.textContent=`${v?'Extraindo áudio':'Salvando'} ${n}/${t}…`);
  if(!out.length){report(skip,bad);return}
  const c=S.cover,p={id:Date.now(),name,cover:c&&c.cover,thumb:c&&c.thumb,tracks:out};P.push(p);await save(p);closeSh();pview(p);report(skip,bad)}
 catch(e){alert(FAIL)}finally{busy=false;b.textContent='Criar playlist'}}
$('#ad').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length||busy)return;busy=true;
 try{const{out,skip,bad}=await mk(fs,cur_pl.tracks.map(t=>t.key).filter(Boolean),(n,t,v)=>$('#pk').textContent=`${v?'Extraindo áudio':'Adicionando'} ${n}/${t}…`);
  cur_pl.tracks.push(...out);if(out.length)await save(cur_pl);report(skip,bad)}
 catch(e){alert(FAIL)}finally{busy=false;pview(cur_pl)}};
$('#cc').onchange=async e=>{const f=e.target.files[0];e.target.value='';const c=await cover(f);
 if(c){cur_pl.cover=c.cover;cur_pl.thumb=c.thumb;cur_pl.rgb=null;await save(cur_pl);pview(cur_pl)}};
let nameT;
function rnPl(v){v=v.trim();if(!v)return;const p=cur_pl;p.name=v;clearTimeout(nameT);nameT=setTimeout(()=>save(p),350);
 const t=Q.list[Q.pos];if(t&&plOf(t)===p){$('#mpl').textContent=$('#fpl').textContent=v;meta(t)}}
function rnTrack(i,v){v=v.trim();if(!v)return;const p=cur_pl,t=p.tracks[i];t.name=v;
 clearTimeout(nameT);nameT=setTimeout(()=>save(p),350);
 if(Q.list[Q.pos]===t){$('#ti').textContent=$('#fti').textContent=v;meta(t)}}
async function delTrack(i){const p=cur_pl,t=p.tracks[i];if(!confirm('Remover “'+t.name+'” da playlist?'))return;
 p.tracks.splice(i,1);await save(p);delAu(t.k);dropFromQueue([t]);pview(p)}
async function rm(){if(!confirm('Excluir a playlist “'+cur_pl.name+'”?'))return;const p=cur_pl;
 P=P.filter(x=>x!==p);dropFromQueue(p.tracks);
 if(db)try{await tx('pl','readwrite',s=>s.delete(p.id))}catch(e){}
 await Promise.all(p.tracks.map(t=>delAu(t.k)));home()}

/* ---------- player: dois <audio> simples, o próximo já carregado ---------- */
const SIL='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const A=[new Audio(),new Audio()],L=[null,null],W=[null,null],U=[null,null];
let cur=0,ready=false,adv=false,gid=0,lastSec=-1;
A.forEach(a=>{a.setAttribute('playsinline','');a.preload='auto'});
function init2(){if(ready)return;ready=true;
 A.forEach((a,k)=>{a.ontimeupdate=()=>tick(k);a.onended=()=>{if(k===cur&&a.src!==SIL)step(nextInfo())};
  a.onplay=a.onpause=()=>{if(k===cur)syncPlay()};
  a.src=SIL;a.play().then(()=>{if(a.src===SIL)a.pause()}).catch(()=>{})}); /* libera os dois elementos dentro do toque (iOS) */
 if('mediaSession' in navigator){const m=navigator.mediaSession;
  m.setActionHandler('play',toggle);m.setActionHandler('pause',toggle);m.setActionHandler('nexttrack',nxt);m.setActionHandler('previoustrack',prev);
  try{m.setActionHandler('seekto',d=>{if(d.seekTime!=null)A[cur].currentTime=d.seekTime})}catch(e){}}}
function syncPlay(){const p=A[cur].paused,t=p?'Tocar':'Pausar';
 $('#pp').textContent=$('#fpp').textContent=t;fp.classList.toggle('playing',!p);
 if('mediaSession' in navigator)navigator.mediaSession.playbackState=p?'paused':'playing'}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function order(p,mode,start){let ix=[...p.tracks.keys()];
 if(mode=='rnd'){shuffle(ix);if(start!=null)ix=[start,...ix.filter(i=>i!=start)]}
 else if(start!=null)ix=ix.slice(start).concat(ix.slice(0,start));
 return ix.map(i=>p.tracks[i])}
function shuffled(p,last){const a=shuffle([...p.tracks]);
 if(a.length>1&&a[0]===last){const j=1+(Math.random()*(a.length-1)|0);[a[0],a[j]]=[a[j],a[0]]}return a}
/* próxima faixa; no fim do aleatório embaralha de novo sem repetir a última tocada */
function nextInfo(){const l=Q.list,p=Q.pos;if(p+1<l.length)return{t:l[p+1],pos:p+1};
 if(Q.mode=='rnd'&&l.length>1){Q.nl=Q.nl||shuffled(Q.pl,l[p]);return{t:Q.nl[0],pos:0,list:Q.nl}}
 return{t:l[0],pos:0}}
const plOf=t=>P.find(p=>p.tracks.includes(t));
function dropFromQueue(xs){if(!Q.list.length)return;const X=new Set(xs);let was=false,pos=0;
 const nl=Q.list.filter((t,i)=>{if(!X.has(t)){if(i<Q.pos)pos++;return true}if(i===Q.pos)was=true;return false});
 Q.list=nl;Q.nl=null;xs.forEach(t=>Q.man.delete(t));
 if(!nl.length)return stopAll();
 Q.pos=Math.min(pos,nl.length-1);if(!P.includes(Q.pl))Q.pl=plOf(nl[Q.pos])||Q.pl;
 was?go(Q.pos):renderQueue()}
function step(n,keep){if(n.list){Q.list=n.list;Q.nl=null;Q.man.clear()}go(n.pos,keep)}
function play(p,mode,start){if(!p.tracks.length)return;Q.pl=p;Q.mode=mode;Q.nl=null;Q.man.clear();Q.list=order(p,mode,start);md();go(0)}
function setMode(m){if(!Q.list.length)return;const t=Q.list[Q.pos],man=Q.list.slice(Q.pos+1).filter(x=>Q.man.has(x)),i=Q.pl.tracks.indexOf(t);
 Q.mode=m;Q.nl=null;let l=order(Q.pl,m,i<0?null:i);if(i<0)l=[t,...l];
 Q.list=[l[0],...man,...l.slice(1).filter(x=>!man.includes(x))];Q.pos=0;md();renderQueue()}
const toggleMode=()=>setMode(Q.mode=='rnd'?'seq':'rnd');
const md=()=>$('#fmd').textContent=Q.mode=='rnd'?'Aleatório':'Sequência';
/* lê o áudio do banco só agora e entrega ao elemento */
async function load(i,t){if(L[i]===t||W[i]===t)return;W[i]=t;
 try{let u=t.data;
  if(t.k){const r=await getAu(t.k);if(W[i]!==t)return;if(!r)throw 0;u=URL.createObjectURL(new Blob([r.buf],{type:r.type}))}
  if(U[i]){URL.revokeObjectURL(U[i]);U[i]=null}if(t.k)U[i]=u;A[i].src=u;L[i]=t}
 catch(e){console.error('Falha ao carregar o áudio',e)}finally{if(W[i]===t)W[i]=null}}
async function go(pos,keep){init2();adv=false;const n=Q.list.length,my=++gid;Q.pos=((pos%n)+n)%n;const t=Q.list[Q.pos];
 const e=L[1-cur]===t?1-cur:cur;
 if(!keep)A.forEach(a=>a.pause());
 ui(t);
 if(L[e]!==t){await load(e,t);if(my!==gid)return;if(L[e]!==t)return alert('Não consegui abrir este áudio.')}
 else A[e].currentTime=0;
 cur=e;A[e].play().catch(err=>console.error(err))}
function ui(t){const pl=plOf(t)||Q.pl;meta(t);$('#bar').hidden=false;
 $('#ti').textContent=$('#fti').textContent=t.name;$('#mpl').textContent=$('#fpl').textContent=pl.name;
 if(lastArt!==pl){lastArt=pl;$('#fc').innerHTML=artHtml(pl,1);$('#mc').innerHTML=artHtml(pl);
  for(const f of[fp,qp])pl.rgb?f.style.setProperty('--pcr',pl.rgb.join(',')):f.style.removeProperty('--pcr')}
 fsk.value=0;fsk.style.setProperty('--p','0%');mline.style.width='0';fte.textContent=ftt.textContent='0:00';lastSec=-1;
 markNow();renderQueue()}
function prep(){if(Q.list.length<2)return;const i=1-cur;if(A[i].paused)load(i,nextInfo().t)}
function tick(k){if(k!==cur)return;const a=A[k],d=a.duration,c=a.currentTime;if(!d||!isFinite(d))return;
 mline.style.width=c/d*100+'%';
 const open=fp.classList.contains('open'),sec=c|0;
 if(sec!==lastSec){lastSec=sec;if(open){fte.textContent=fmt(c);ftt.textContent=fmt(d)}
  if('mediaSession' in navigator&&navigator.mediaSession.setPositionState)
   try{navigator.mediaSession.setPositionState({duration:d,position:c,playbackRate:1})}catch(e){}
  if(c>2)prep()}
 if(open&&!drag){fsk.value=c/d*1000;fsk.style.setProperty('--p',c/d*100+'%')}
 /* com a tela bloqueada o iOS pode não avisar o fim da faixa: começa a próxima uns 0,7 s antes */
 if(!adv&&Q.list.length>1&&d>3&&d-c<.7){const n=nextInfo();if(L[1-cur]===n.t){adv=true;step(n,true)}}}
fsk.oninput=e=>{const a=A[cur];if(a.duration)a.currentTime=e.target.value/1000*a.duration;e.target.style.setProperty('--p',e.target.value/10+'%')};
['pointerdown','touchstart'].forEach(ev=>fsk.addEventListener(ev,()=>drag=true,{passive:true}));
['pointerup','touchend','change'].forEach(ev=>fsk.addEventListener(ev,()=>drag=false));
const toggle=()=>{if(!L[cur])return;const a=A[cur];a.paused?a.play():a.pause()};
const nxt=()=>{if(Q.pl)step(nextInfo())};
const prev=()=>{if(!Q.pl)return;const a=A[cur];a.currentTime>3?a.currentTime=0:go(Q.pos-1)};
function meta(t){if('mediaSession' in navigator){const pl=plOf(t)||Q.pl;navigator.mediaSession.metadata=new MediaMetadata({title:t.name,artist:pl.name,
 artwork:pl.cover?[{src:pl.thumb||pl.cover,sizes:'360x360',type:'image/jpeg'},{src:pl.cover,sizes:'1200x1200',type:'image/jpeg'}]:[]})}}
function stopAll(){A.forEach(a=>a.pause());L[0]=L[1]=null;Q.pl=null;Q.list=[];Q.nl=null;lastArt=null;$('#bar').hidden=true;closeQ();collapse()}
function expand(){if(!Q.pl)return;fp.classList.add('open');lastSec=-1;tick(cur)}
const collapse=()=>fp.classList.remove('open');

/* ---------- fila ---------- */
function renderQueue(){if(!Q.list.length||!qp.classList.contains('open'))return;const l=Q.list,p=Q.pos,up=l.slice(p+1);
 const nm=t=>{const o=plOf(t);return o?`<small>${esc(o.name)}</small>`:''};
 $('#ql').innerHTML=`<h3>Tocando agora</h3><ol><li class="now"><em></em><span>${esc(l[p].name)}${nm(l[p])}</span></li></ol><h3>A seguir</h3><ol id="up">`
  +(up.map((t,i)=>`<li data-q="${p+1+i}"><em>${i+1}</em><span>${esc(t.name)}${nm(t)}</span><button class="rm" onclick="unq(${p+1+i})">Remover</button></li>`).join('')||'<li><span class="mu">Nada a seguir.</span></li>')
  +`</ol><p class="mu note">Segure um áudio e arraste para reordenar. ${Q.mode=='rnd'?'Ao acabar, a lista é embaralhada de novo.':'Ao acabar, volta ao início.'}</p>`}
function openQ(){if(!Q.pl)return;qp.classList.add('open');renderQueue()}
const closeQ=()=>qp.classList.remove('open');
function unq(i){Q.list.splice(i,1);Q.nl=null;renderQueue();prep()}

let toastT;function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),1600)}

/* segurar uma faixa da playlist: menu para pôr na fila (vale para qualquer playlist) */
let amT=null,lp,held=false,lx=0,ly=0;const tl=$('#tl');
function openAm(i){amT=cur_pl.tracks[i];const on=Q.list.length>0;$('#amt').textContent=amT.name;
 $('#am1').hidden=!on;$('#am2').textContent=on?'Adicionar ao fim da fila':'Adicionar à fila e tocar';$('#am').hidden=false}
const closeAm=()=>$('#am').hidden=true;
function qAdd(where){const t=amT;closeAm();if(!t)return;
 if(!Q.list.length){Q.pl=plOf(t);Q.nl=null;Q.man.clear();Q.list=[t];Q.pos=0;md();return go(0)}
 Q.list.splice(where=='next'?Q.pos+1:Q.list.length,0,t);Q.man.add(t);Q.nl=null;renderQueue();prep();
 toast(where=='next'?'Toca em seguida':'Adicionado à fila')}
tl.addEventListener('pointerdown',e=>{if(editing)return;const li=e.target.closest('li');if(!li)return;held=false;lx=e.clientX;ly=e.clientY;
 clearTimeout(lp);lp=setTimeout(()=>{held=true;if(navigator.vibrate)navigator.vibrate(10);openAm(+li.dataset.i)},450)});
tl.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-lx,e.clientY-ly)>10)clearTimeout(lp)});
['pointerup','pointercancel','pointerleave'].forEach(ev=>tl.addEventListener(ev,()=>clearTimeout(lp)));
tl.addEventListener('contextmenu',e=>{const li=e.target.closest('li');if(editing||!li)return;e.preventDefault();held=true;openAm(+li.dataset.i)});
tl.addEventListener('click',e=>{const li=e.target.closest('li');if(editing||!li)return;if(held){held=false;return}play(cur_pl,Q.mode,+li.dataset.i)});

/* fila: segurar e arrastar para reordenar (a ordem muda de verdade, então a faixa seguinte e a tela de bloqueio acompanham) */
const ql=$('#ql');let dgT,dg=null,dgBlock=false,p0=null;
ql.addEventListener('pointerdown',e=>{const li=e.target.closest('li[data-q]');if(!li||e.target.closest('button'))return;
 p0={x:e.clientX,y:e.clientY};const id=e.pointerId;clearTimeout(dgT);dgT=setTimeout(()=>startDrag(li,id),350)});
ql.addEventListener('pointermove',e=>{if(dg){dg.cy=e.clientY;moveDrag();return}
 if(p0&&Math.hypot(e.clientX-p0.x,e.clientY-p0.y)>10)clearTimeout(dgT)});
['pointerup','pointercancel'].forEach(ev=>ql.addEventListener(ev,()=>{clearTimeout(dgT);p0=null;if(dg)endDrag()}));
ql.addEventListener('touchmove',e=>{if(dg)e.preventDefault()},{passive:false});
ql.addEventListener('click',e=>{const li=e.target.closest('li[data-q]');if(!li||e.target.closest('button')||dgBlock)return;go(+li.dataset.q)});
function startDrag(li,id){const rows=[...ql.querySelectorAll('#up li[data-q]')];if(rows.length<2||!p0)return;
 dg={li,rows,i:rows.indexOf(li),to:rows.indexOf(li),y0:p0.y,cy:p0.y,sc:ql.scrollTop,c:rows.map(r=>r.offsetTop+r.offsetHeight/2)};
 dgBlock=true;li.classList.add('drag');rows.forEach(r=>r!==li&&r.classList.add('shift'));
 try{li.setPointerCapture(id)}catch(e){}
 if(navigator.vibrate)navigator.vibrate(12);dg.raf=requestAnimationFrame(loopDrag)}
function loopDrag(){if(!dg)return;const r=ql.getBoundingClientRect();
 if(dg.cy<r.top+60)ql.scrollTop-=8;else if(dg.cy>r.bottom-60)ql.scrollTop+=8;
 moveDrag();dg.raf=requestAnimationFrame(loopDrag)}
function moveDrag(){const d=dg;if(!d)return;const dy=d.cy-d.y0+ql.scrollTop-d.sc,dc=d.c[d.i]+dy,h=d.li.offsetHeight;let to=d.i;
 if(dy>0){for(let k=d.i+1;k<d.rows.length;k++)if(d.c[k]<dc)to=k}else for(let k=d.i-1;k>=0;k--)if(d.c[k]>dc)to=k;
 d.to=to;d.li.style.transform=`translateY(${dy}px)`;
 d.rows.forEach((r,k)=>{if(r!==d.li)r.style.transform=d.i<to&&k>d.i&&k<=to?`translateY(${-h}px)`:d.i>to&&k<d.i&&k>=to?`translateY(${h}px)`:''})}
function endDrag(){const d=dg;dg=null;cancelAnimationFrame(d.raf);
 d.rows.forEach(r=>{r.style.transform='';r.classList.remove('shift','drag')});
 if(d.to!==d.i){const b=Q.pos+1,[t]=Q.list.splice(b+d.i,1);Q.list.splice(b+d.to,0,t);Q.nl=null;renderQueue();prep()}
 setTimeout(()=>dgBlock=false,250)}

/* ---------- treinos (começam em branco) ---------- */
async function trSave(d){if(db)try{await tx('tr','readwrite',s=>s.put(d))}catch(e){}}
async function trLoad(){try{TR=(await tx('tr','readonly',s=>s.getAll()))||[]}catch(e){TR=[]}
 for(const d of TR.filter(d=>d.id<100))if(db)try{await tx('tr','readwrite',s=>s.delete(d.id))}catch(e){} /* dias pré-escritos de versões antigas */
 TR=TR.filter(d=>d.id>=100);
 if(!TR.length){TR=[0,1,2,3,4].map(n=>({id:100+n,name:'Dia '+(n+1),text:''}));for(const d of TR)await trSave(d)}}
function trView(){$('#days').innerHTML=TR.map(d=>`<div class="day"><div class="top"><input type="text" value="${esc(d.name)}" placeholder="Nome do dia" oninput="rnDay(${d.id},this.value)"><button class="lnk" onclick="rmDay(${d.id})">Excluir</button></div><textarea placeholder="Exercícios, séries e repetições…" oninput="edDay(${d.id},this.value)">${esc(d.text)}</textarea></div>`).join('')||'<p class="mu">Nenhum dia cadastrado.</p>'}
const tm={},later=(k,fn)=>{clearTimeout(tm[k]);tm[k]=setTimeout(fn,350)};
function rnDay(id,v){const d=TR.find(x=>x.id==id);d.name=v;later('n'+id,()=>trSave(d))}
function edDay(id,v){const d=TR.find(x=>x.id==id);d.text=v;later('t'+id,()=>trSave(d))}
async function rmDay(id){if(!confirm('Excluir este dia?'))return;TR=TR.filter(x=>x.id!=id);
 if(db)try{await tx('tr','readwrite',s=>s.delete(id))}catch(e){}trView()}
async function addDay(){const d={id:Date.now(),name:'Novo dia',text:''};TR.push(d);await trSave(d);trView()}

init();
