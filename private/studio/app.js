{
/* ---------- basics ---------- */
const T=window.TAROT,C=T.cards,G=T.gyaan,byId=Object.fromEntries(C.map(c=>[c.id,c]));
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const use=n=>window.claude&&claude.use?claude.use(n):Promise.resolve(null);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const uidGen=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const fdate=s=>{if(!s)return'';const d=new Date(s.length<=10?s+'T00:00':s);return isNaN(d)?s:d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})};
const ftime=t=>{if(!t)return'';const [h,m]=t.split(':').map(Number);return((h+11)%12+1)+':'+pad(m)+(h<12?' am':' pm')};
const dstr=x=>{const d=new Date(x);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const ms=s=>new Date(s.length<=10?s+'T00:00':s).getTime();
let settings={reader:'Shubhra',biz:'SubhBlessing',cur:'₹',fee:'',tpl:'Hi {name}, a gentle reminder of your tarot session with {reader} on {date} at {time}. See you soon!'};
const money=n=>settings.cur+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const toast=t=>{const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2800)};
function zodiac(dob){if(!dob)return'';const d=new Date(dob+'T00:00'),m=d.getMonth()+1,x=d.getDate();
 const Z=[['Capricorn',20],['Aquarius',19],['Pisces',20],['Aries',20],['Taurus',21],['Gemini',21],['Cancer',22],['Leo',23],['Virgo',23],['Libra',23],['Scorpio',22],['Sagittarius',22],['Capricorn',32]];
 return x<Z[m-1][1]?Z[m-1][0]:Z[m][0]}
function bcards(dob,yr){if(!dob)return[];const [y,m,d]=dob.split('-').map(Number);if(!y||!m||!d)return[];const red=x=>String(x).split('').reduce((s,c)=>s+ +c,0);let n=m+d+(yr||y);while(n>22)n=red(n);const out=[n===22?0:n];while(n>9){n=red(n);out.push(n)}return[...new Set(out)].map(x=>'m'+x)}
const bcHTML=ids=>`<div class="bc">${ids.map(id=>`<button class="pc" data-card="${id}" style="width:44px" aria-label="${esc(byId[id].name)}"><img src="${img(id)}" alt=""></button>`).join('')}</div><p class="hint" style="margin:4px 0 0">${ids.map(id=>esc(byId[id].name)).join(' · ')}</p>`;
const wa=(phone,text)=>{let d=String(phone||'').replace(/\D/g,'');if(d.length===10)d='91'+d;return d?`https://wa.me/${d}?text=${encodeURIComponent(text||'')}`:''};
function md(t){const L=esc(t).split('\n');let h='',ul=false;
 for(let l of L){l=l.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  if(/^\s*[-*•] /.test(l)){if(!ul){h+='<ul>';ul=true}h+='<li>'+l.replace(/^\s*[-*•] /,'')+'</li>';continue}
  if(ul){h+='</ul>';ul=false}
  if(/^#{1,4} /.test(l))h+='<h4>'+l.replace(/^#+ /,'')+'</h4>';else if(l.trim())h+='<p>'+l+'</p>'}
 return h+(ul?'</ul>':'')}

/* ---------- cards ---------- */
const img=id=>id[0]==='L'?LENIMG[+id.slice(1)-1]:(settings.deck==='marseille'&&id!=='back'?'img/mar/':'img/')+id+'.jpg';
function cardHTML(c,o={}){const tag=o.btn?'button':'span';
 return `<${tag} class="card${o.down?' down':''} ${o.cls||''}" ${o.attr||''} ${o.btn?`aria-label="${esc(c?c.name:'Card')}"`:''}><span class="in"><span class="fa${o.rev?' rev':''}">${c?`<img src="${img(c.id)}" alt="${esc(c.name)}" loading="lazy">`:''}</span><span class="bk"><img src="img/back.jpg" alt=""></span></span></${tag}>`}
function tiltOn(el){if(RM||!el)return;el.classList.add('tilt');
 el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform=`perspective(700px) rotateY(${x*16}deg) rotateX(${-y*16}deg) scale(1.03)`});
 el.addEventListener('pointerleave',()=>el.style.transform='')}

/* ---------- data store ---------- */
const COLS=['clients','readings','payments','appts','pairs','journal'];
const D={clients:[],readings:[],payments:[],appts:[],pairs:[],journal:[]};
let db=null,uid=null,base=null,daily=null,mode='local';
const LS='shubra-studio-v2';
function lsLoad(){try{const j=JSON.parse(localStorage.getItem(LS)||'{}');COLS.forEach(k=>D[k]=j[k]||[]);if(j.settings)settings={...settings,...j.settings};if(settings.biz==="Shubra's Tarot Studio")settings.biz='SubhBlessing';if(settings.reader==='Shubra')settings.reader='Shubhra';daily=j.daily||null}catch{}}
function lsSave(){try{localStorage.setItem(LS,JSON.stringify({...D,settings,daily}))}catch{}}
const strip=o=>JSON.parse(JSON.stringify(o));
async function put(col,o){o.updated=Date.now();if(!o.id)o.id=uidGen(col[0]);
 if(db){await base.collection(col).doc(o.id).set(strip(o))}
 else{const a=D[col].filter(x=>x.id!==o.id);a.push(strip(o));D[col]=a;lsSave();markDirty(col);rerender()}return o}
async function del(col,id){if(db)await base.collection(col).doc(id).delete();else{D[col]=D[col].filter(x=>x.id!==id);lsSave();markDirty(col);rerender()}}
async function putSettings(){if(db)await db.doc('data/users/'+uid+'/settings').set(strip(settings));else{lsSave();markDirty('meta')}}
async function putDaily(){if(db)await db.doc('data/users/'+uid+'/daily').set(strip(daily));else{lsSave();markDirty('meta')}}
const cl=id=>D.clients.find(c=>c.id===id);
const INC=()=>D.payments.filter(p=>p.kind!=='Expense'),EXP=()=>D.payments.filter(p=>p.kind==='Expense');
const sortBy=(a,f,dir=1)=>a.slice().sort((x,y)=>(f(x)>f(y)?1:f(x)<f(y)?-1:0)*dir);
let rrT;function rerender(){clearTimeout(rrT);rrT=setTimeout(()=>{if(!$('#ov').hidden&&$('#sheet [data-live]'))return;route(true)},60)}

/* ---------- overlay ---------- */
const ov=$('#ov'),sheet=$('#sheet');
function openOv(title,html,wide){sheet.innerHTML=`<div class="sh"><h2 style="font-size:26px">${esc(title)}</h2><button class="x" aria-label="Close">×</button></div>${html}`;sheet.style.width=wide?'min(1080px,100%)':'';ov.hidden=false;setTimeout(()=>{const f=$('form input,form select,form textarea,#pq,#qr-in',sheet);f&&f.focus({preventScroll:true})},40)}
function closeOv(){ov.hidden=true;sheet.innerHTML=''}
ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('.x'))closeOv()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!ov.hidden)closeOv()});
function confirmBtn(b,fn){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.dataset.t=b.textContent;b.textContent='Sure? Tap again';b.classList.add('red');setTimeout(()=>{if(b.isConnected){b.dataset.sure='';b.textContent=b.dataset.t;b.classList.remove('red')}},3500);return}fn()}

/* ---------- forms ---------- */
const SERVICES=['Tarot Consultation','Counselling & Life Coaching','Predictive Astrology','Numerology','Past Life Regression','Angel Healing','Reiki Healing','Hypno Healing','Personality Assessment','Stress Management','Single card','3-card reading','Love reading','Career reading','Celtic Cross','Full session','Follow-up','Other'];
const CF=[['name','Full name','text',{req:1}],['phone','Phone / WhatsApp','tel'],['email','Email','email'],['gender','Gender','select',['','Female','Male','Other']],
 ['dob','Date of birth','date'],['tob','Time of birth','time'],['pob','Place of birth','text'],['birthCity','Birth city (for Moon and Rising sign)','select',()=>['',...CITIES.map(c=>c[0]),['other','Other (enter below)']]],['lat','Birth latitude (if city not listed)','number'],['lon','Birth longitude (east positive)','number'],['tz','Birth UTC offset in hours (India 5.5)','number'],['city','City','text'],['job','Occupation','text'],
 ['rel','Relationship status','select',['','Single','Dating','Engaged','Married','Separated','Divorced','Widowed',"It's complicated"]],
 ['lang','Preferred language','select',['','English','Hindi','Hinglish','Other']],['pref','Preferred format','select',['','In person','Phone call','Video call','WhatsApp','Email']],
 ['source','How they found Shubra','select',['','Instagram','WhatsApp','Friend / referral','Google','Facebook','YouTube','Event','Other']],
 ['since','Client since','date'],['nextFollow','Next follow-up date','date'],['anniv','Anniversary','date'],['social','Instagram / social handle','text'],
 ['focus','Focus areas','multi',['Love','Marriage','Career','Money','Family','Health','Education','Travel / abroad','Property','Legal','Spiritual']],
 ['situation','Current situation, in their words','textarea'],['questions','Specific questions','textarea'],['past','Previous readings elsewhere','textarea'],
 ['people','Important people (name, relation)','textarea'],['tags','Tags','multi',['Regular','VIP','New','Referral','Follow-up needed']],
 ['consent','Disclaimer explained and accepted','check'],['notes','Private notes (only you see these)','textarea']];
const clientOpts=()=>['',...sortBy(D.clients,c=>c.name.toLowerCase()).map(c=>[c.id,c.name])];
const AF=()=>[['clientId','Client','select',clientOpts(),{req:1}],['date','Date','date',{req:1}],['time','Time','time',{req:1}],['dur','Duration','select',[['30','30 min'],['45','45 min'],['60','1 hour'],['90','1.5 hours'],['120','2 hours']]],
 ['service','Service','select',SERVICES],['pref','Format','select',['In person','Phone call','Video call','WhatsApp','Email']],['fee','Fee ('+settings.cur+')','number'],
 ['status','Status','select',['Scheduled','Done','Cancelled','No-show']],['note','Note','textarea']];
const PF=()=>[['clientId','Client','select',clientOpts(),{req:1}],['date','Date','date',{req:1}],['amount','Amount ('+settings.cur+')','number',{req:1}],['service','For','select',SERVICES],
 ['method','Method','select',['UPI','Cash','Bank transfer','Card','PayPal','Other']],['status','Status','select',['Paid','Pending']],['note','Note','textarea']];
const SFf=()=>[['deck','Card art','select',[['rws','Rider-Waite-Smith (1909)'],['marseille','Tarot de Marseille (18th century)']]],['upi','UPI ID for invoices (e.g. name@okbank)','text'],['phone','Your WhatsApp / phone (shown on invoices)','tel'],['email','Your email (shown on invoices)','email'],['revMode','How you read reversed cards (used everywhere: analysis and AI)','select',REVMODES_OPTS()],['reader','Your name','text'],['biz','Studio name','text'],['cur','Currency symbol','text'],['fee','Default fee','number'],['tpl','WhatsApp reminder message ({name}, {reader}, {date}, {time})','textarea']];
function formHTML(defs,o={}){return `<form class="grid2" data-live novalidate>${defs.map(([k,l,t,a,x])=>{if(typeof a==='function')a=a();const opt=Array.isArray(a)?a:[];const req=(x||a)&&((x||{}).req||(a||{}).req);const v=o[k]??'';
 const lab=`<span>${esc(l)}${req?' <b style="color:var(--red)">*</b>':''}</span>`;
 if(t==='select')return `<label class="f">${lab}<select name="${k}">${opt.map(p=>{const[val,txt]=Array.isArray(p)?p:[p,p||'Choose...'];return `<option value="${esc(val)}" ${String(val)===String(v)?'selected':''}>${esc(txt)}</option>`}).join('')}</select></label>`;
 if(t==='textarea')return `<label class="f full">${lab}<textarea name="${k}">${esc(v)}</textarea></label>`;
 if(t==='multi')return `<fieldset class="f full" style="border:0;padding:0;margin:0"><legend style="margin-bottom:6px">${esc(l)}</legend><div class="chips">${opt.map(p=>`<label class="chip"><input type="checkbox" name="${k}" value="${esc(p)}" ${(v||[]).includes(p)?'checked':''}>${esc(p)}</label>`).join('')}</div></fieldset>`;
 if(t==='check')return `<label class="chk full"><input type="checkbox" name="${k}" ${v?'checked':''}> ${esc(l)}</label>`;
 return `<label class="f">${lab}<input name="${k}" type="${t}" value="${esc(v)}" ${t==='number'?'min="0" step="any" inputmode="decimal"':''}></label>`}).join('')}
 <div class="row full" style="margin-top:6px"><button class="btn blue" type="submit">Save</button><button class="btn ghost" type="button" data-cancel>Cancel</button></div></form>`}
function readForm(defs,f){const o={};for(const [k,l,t,a,x] of defs){const req=(x||{}).req||(a||{}).req;
 if(t==='multi')o[k]=$$(`[name="${k}"]:checked`,f).map(i=>i.value);else if(t==='check')o[k]=$(`[name="${k}"]`,f).checked;
 else{o[k]=$(`[name="${k}"]`,f).value.trim();if(t==='number'&&o[k]!=='')o[k]=Number(o[k])}
 if(req&&(o[k]===''||o[k]==null)){toast(l+' is required.');$(`[name="${k}"]`,f).focus();return null}}return o}
function formOv(title,defs,o,onSave){openOv(title,formHTML(defs,o));const f=$('form',sheet);
 $('[data-cancel]',f).onclick=closeOv;
 f.onsubmit=async e=>{e.preventDefault();const v=readForm(defs,f);if(!v)return;const b=$('[type=submit]',f);b.disabled=true;
  try{await onSave({...o,...v});closeOv()}catch(err){b.disabled=false;toast(err&&err.code==='quota_exceeded'?'Storage is full. Delete some old records.':'Could not save. Please try again.')}}}
function editClient(o={},after){formOv(o.id?'Edit client':'New client',CF,{since:today(),...o},async v=>{v.name=v.name.trim();const r=await put('clients',v);toast('Client saved.');after&&after(r)})}
function editAppt(o={}){formOv(o.id?'Edit appointment':'Book appointment',AF(),{date:today(),time:'11:00',dur:'60',service:'Full session',pref:'In person',status:'Scheduled',fee:settings.fee,...o},async v=>{v.clientName=cl(v.clientId)?.name||'';await put('appts',v);toast('Appointment saved.')})}
function editPay(o={}){formOv(o.id?'Edit payment':'Add payment',PF(),{date:today(),method:'UPI',status:'Paid',service:'Full session',amount:settings.fee,...o},async v=>{v.clientName=cl(v.clientId)?.name||'';await put('payments',v);toast('Payment saved.')})}
function REVMODES_OPTS(){return REVM}
const EXPCAT=['Decks and supplies','Ads and marketing','Rent / space','Travel','Courses and books','Software and apps','Crystals and props','Other'];
const EF=()=>[['date','Date','date',{req:1}],['amount','Amount ('+settings.cur+')','number',{req:1}],['category','Category','select',EXPCAT],['method','Paid by','select',['UPI','Cash','Bank transfer','Card','Other']],['note','Note','textarea']];
function editExp(o={}){formOv(o.id?'Edit expense':'Add expense',EF(),{date:today(),method:'UPI',category:'Decks and supplies',...o},async v=>{await put('payments',{...v,kind:'Expense',status:'Paid',service:v.category});toast('Expense saved.')})}
function editSettings(){formOv('Studio settings',SFf(),{revMode:'blocked',deck:'rws',...settings},async v=>{settings={...settings,...v};await putSettings();toast('Settings saved.');rerender()});
 $('form',sheet).insertAdjacentHTML('afterend',pinSettings()+`<div class="panel" style="margin-top:22px"><h3>Backup</h3><p class="hint">Download all clients, readings, payments and appointments as one file. Keep it somewhere safe; you can restore it here any time.</p><div class="row"><button class="btn blue" id="bk-dl" type="button">Download backup</button><label class="btn ghost" style="cursor:pointer">Restore from file<input type="file" id="bk-in" accept=".json,application/json" hidden></label></div><p class="hint" id="bk-st"></p></div>`);
 wirePin();
 $('#bk-dl').onclick=async()=>{if(await save('shubra-tarot-backup-'+today()+'.json',JSON.stringify({app:'shubra-tarot',version:4,exported:new Date().toISOString(),settings,cardNotes:NOTES,...D},null,1)))toast('Backup saved.')};
 $('#bk-in').onchange=async e=>{const f=e.target.files[0];if(!f)return;let j;try{j=JSON.parse(await f.text())}catch{toast('That file is not a valid backup.');return}
  if(j.app!=='shubra-tarot'){toast('That file is not a studio backup.');return}const st=$('#bk-st');let n=0;
  for(const k of COLS)for(const o of (j[k]||[])){if(o&&o.id){await put(k,o);n++;st.textContent='Restoring... '+n}}
  if(j.settings){settings={...settings,...j.settings};await putSettings()}
  if(j.cardNotes){NOTES={...NOTES,...j.cardNotes};if(db)await db.doc('data/users/'+uid+'/cardnotes').set(strip(NOTES));else try{localStorage.setItem('shubra-notes',JSON.stringify(NOTES))}catch{}}st.textContent='Restored '+n+' records.';toast('Backup restored.')}}

/* ---------- downloads ---------- */
async function save(filename,data){const d=await use('downloads');if(!d){toast('Downloads are not available here. Use Copy instead.');return false}
 try{await d.save({filename,data});return true}catch{toast('Download was cancelled.');return false}}
function ics(a){const c=cl(a.clientId)||{};const [y,m,d]=a.date.split('-');const [h,mi]=(a.time||'10:00').split(':');
 const st=`${y}${m}${d}T${h}${mi}00`,now=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Shubra Tarot Studio//EN','BEGIN:VEVENT','UID:'+a.id+'@shubra-tarot','DTSTAMP:'+now,'DTSTART:'+st,'DURATION:PT'+(a.dur||60)+'M',
  ('SUMMARY:Tarot: '+(c.name||a.clientName||'Client')+' ('+(a.service||'Session')+')').replace(/[,;]/g,'\\$&'),'DESCRIPTION:'+[a.pref,c.phone,a.note].filter(Boolean).join(' | ').replace(/\n/g,' ').replace(/[,;]/g,'\\$&'),
  'BEGIN:VALARM','TRIGGER:-PT60M','ACTION:DISPLAY','DESCRIPTION:Tarot session in 1 hour','END:VALARM','BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Tarot session tomorrow','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n')}
const remindText=a=>{const c=cl(a.clientId)||{};return settings.tpl.replace(/{name}/g,(c.name||'').split(' ')[0]).replace(/{reader}/g,settings.reader).replace(/{date}/g,fdate(a.date)).replace(/{time}/g,ftime(a.time))};

/* ---------- spreads ---------- */
const SP={
 one:{n:'Single card',p:['Message']},
 ppf:{n:'3 cards: Past, Present, Future',p:['Past','Present','Future']},
 sao:{n:'3 cards: Situation, Action, Outcome',p:['Situation','Action','Outcome']},
 mbs:{n:'3 cards: Mind, Body, Spirit',p:['Mind','Body','Spirit']},
 love:{n:'5 cards: Love',p:['You','Partner','The relationship now','Obstacle','What comes next']},
 career:{n:'5 cards: Career',p:['Current position','Strengths','Obstacle','Advice','Outcome']},
 paths:{n:'5 cards: Two paths',p:['Path A','Path A outcome','Advice','Path B','Path B outcome']},
 celtic:{n:'10 cards: Celtic Cross',p:['Covers: present','Crosses: obstacle','Crowns: best outcome','Beneath: foundation','Behind: recent past','Before: near future','Self','Environment','Hopes and fears','Final outcome']},
 year:{n:'12 cards: Year ahead',p:['January','February','March','April','May','June','July','August','September','October','November','December']}
};
const CEL=[[2,2],[2,2],[1,2],[3,2],[2,1],[2,3],[4,5],[3,5],[2,5],[1,5]];
let S=null;
function newReading(keep={}){S={id:null,shadow:null,focus:'general',date:today(),clientId:'',client:'',question:'',spread:'ppf',slots:[],msgs:[],notes:'',fee:settings.fee,pstat:'Paid',pmethod:'UPI',payId:null,deck:'deck',...keep};S.slots=SP[S.spread].p.map(()=>null)}
newReading();

/* ---------- router ---------- */
const V={home,reading,clients,appts,payments,ai,cards,library,journal,learn,lenormand,dashboard};
let cur='',stopFx=[];
function route(soft){const h=location.hash.slice(1)||'home';let v=h,arg=null;
 if(h.startsWith('client-')){v='client';arg=h.slice(7)}
 if(!V[v]&&v!=='client')v='home';
 const same=soft&&cur===h;
 if(same&&(v==='reading'||v==='ai')){if(v==='reading')renderMeans();return}
 if(!soft&&!ov.hidden)closeOv();const y=scrollY;stopFx.forEach(f=>f());stopFx=[];cur=h;
 $$('.nav a').forEach(a=>a.toggleAttribute('aria-current',a.dataset.v===(v==='client'?'clients':v)));
 const m=$('#main');const pc=!soft&&portalAt&&!RM;m.innerHTML=`<section class="view${pc?' portal':''}" ${pc?`style="--ox:${portalAt[0]-m.getBoundingClientRect().left}px;--oy:${portalAt[1]}px"`:''}>${v==='client'?clientView(arg):V[v]()}</section>`;
 portalAt=null;(AFTER[v]||(()=>{}))(arg);navPill();reveal();if(!soft)letters();if(same)scrollTo(0,y);else scrollTo(0,0)}
const AFTER={};addEventListener('hashchange',()=>route());
const go=h=>{if(location.hash==='#'+h)route();else location.hash=h};

/* ---------- HOME ---------- */
const FALLBACK_Q=['The cards show the weather; you still choose the road.','Every reading begins with listening.','Clarity is a kindness you can offer today.','Trust the first image that speaks to you.','A gentle truth heals faster than a sweet lie.','Intuition grows the way muscles do: by use.','Hold the question lightly and the answer arrives.'];
function dayHash(s){let h=0;for(const ch of s)h=(h*31+ch.charCodeAt(0))>>>0;return h}
const dailyCard=()=>C[dayHash(today()+'card')%78];
const quoteNow=()=>daily&&daily.date===today()&&daily.q?daily.q:FALLBACK_Q[dayHash(today())%FALLBACK_Q.length];
function stats(){const now=new Date(),mk=now.getFullYear()+'-'+pad(now.getMonth()+1);
 const paid=INC().filter(p=>p.status!=='Pending');
 return {clients:D.clients.length,month:paid.filter(p=>(p.date||'').startsWith(mk)).reduce((s,p)=>s+Number(p.amount||0),0),
  pending:INC().filter(p=>p.status==='Pending').reduce((s,p)=>s+Number(p.amount||0),0),
  upcoming:D.appts.filter(a=>a.status==='Scheduled'&&ms(a.date+'T'+(a.time||'00:00'))>=Date.now()-3600e3)}}
function home(){const st=stats(),h=new Date().getHours(),dc=dailyCard();
 const greet=h<12?'Good morning':h<17?'Good afternoon':'Good evening';
 const up=sortBy(st.upcoming,a=>a.date+(a.time||'')).slice(0,6);
 const recent=sortBy(D.readings,r=>r.ts||0,-1).slice(0,4);
 return `<div class="hero"><canvas id="stars"></canvas><div class="hgrid"><div>
  <p style="color:var(--sun);font-weight:700;margin:0">${esc(new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'}))}</p>
  <h1>${greet}, ${esc(settings.reader)}</h1>
  <p class="lead" id="quote" style="font-size:19px;font-style:italic">“${esc(quoteNow())}”</p>
  <div class="row"><a class="btn" href="#reading">Start a reading</a><button class="btn ghost" data-act="addclient">Add client</button><button class="btn ghost" data-act="book">Book</button><button class="btn ghost sm" data-act="settings" aria-label="Settings">Settings</button></div>
 </div><div class="ringbox" id="ringbox"><div id="ringwrap" style="transform:rotateX(-8deg);transform-style:preserve-3d"><div class="portrait3d"><div class="mwrap">${mandalaSVG()}</div><img class="me3d" src="img/shubhra.webp" alt="${esc(settings.reader)}"></div><div class="ring" id="ring"></div></div></div></div>
 <div class="stats">
  <div class="stat"><b data-count="${st.clients}">0</b><span>Clients</span></div>
  <div class="stat"><b data-count="${st.month}" data-money>0</b><span>Earned this month</span></div>
  <div class="stat"><b data-count="${st.pending}" data-money>0</b><span>Pending payments</span></div>
  <div class="stat"><b data-count="${st.upcoming.length}">0</b><span>Upcoming sessions</span></div>
 </div></div>
 <div class="band"><div class="home2">
  <div>${reqHTML()}${revHTML()}<div class="top"><h2>Upcoming sessions</h2><a class="btn sm ghost" href="#appts">All appointments</a></div>
   <div class="list">${up.map((a,i)=>apptLi(a,i)).join('')||'<p class="empty">No sessions booked. Use “Book” to add one.</p>'}</div>
   <div class="top" style="margin-top:28px"><h2>Recent readings</h2></div>
   <div class="list">${recent.map((r,i)=>`<div class="li" style="animation-delay:${i*60}ms"><div><b>${esc(r.client||'Client')}</b> <span class="m">· ${esc(fdate(dstr(r.ts)))}</span><div>${esc(r.question||'General reading')}</div><div class="m">${esc(cardsLine(r))}</div></div><button class="btn sm blue" data-open-reading="${esc(r.id)}">Open</button></div>`).join('')||'<p class="empty">Saved readings will show here.</p>'}</div>
  </div>
  <div><div class="panel"><h2 style="margin-bottom:12px">Card of the day</h2><div class="daily"><div id="dailyc" style="--cw:130px">${cardHTML(dc,{down:true,btn:true,attr:'id="dailybtn"'})}</div>
   <div id="dailytxt"><p class="hint">Tap the card to turn it over. A new card every day, just for you.</p></div></div></div>
   <div class="panel" style="margin-top:18px"><h2 style="margin-bottom:10px">Reading accuracy</h2>${accuracyHTML()}</div>
   <div class="panel" style="margin-top:18px"><h2 style="margin-bottom:10px">Moon today</h2>${moonHTML()}</div>
   <div class="panel" style="margin-top:18px"><h2 style="margin-bottom:10px">Birthdays and follow-ups</h2>${peopleHTML()}</div>
   <div class="panel" style="margin-top:18px"><h2 style="margin-bottom:10px">Payments due</h2>${pendingList()}</div></div>
 </div></div>`}
const MOON=[['New Moon','Fresh starts. Good for intention readings, new-project spreads and quiet reflection.'],['Waxing Crescent','Momentum is building. Readings on plans, courage and first steps land well.'],['First Quarter','Decisions and action. Ask what is blocking progress and how to push through.'],['Waxing Gibbous','Refine and adjust. Good for career check-ins and fine-tuning plans.'],['Full Moon','Peak energy and revelation. Emotional clarity, release, completion readings.'],['Waning Gibbous','Gratitude and sharing. Reflect on lessons; good for advice spreads.'],['Last Quarter','Letting go. Readings on endings, forgiveness and clearing old patterns.'],['Waning Crescent','Rest and surrender. Gentle self-care readings; cleanse your deck.']];
function moonNow(){const syn=29.530588853,ref=Date.UTC(2000,0,6,18,14),age=(((Date.now()-ref)/864e5)%syn+syn)%syn,p=age/syn;
 const i=p<.0339||p>=.966?0:p<.216?1:p<.284?2:p<.466?3:p<.534?4:p<.716?5:p<.784?6:7;return{p,age,i,illum:Math.round((1-Math.cos(2*Math.PI*p))/2*100)}}
function moonSVG(p){const k=Math.cos(2*Math.PI*p),wax=p<.5,outer=wax?1:0,sw=wax?(k>0?0:1):(k>0?1:0);
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="#1a2466"/><path d="M50 10A40 40 0 0 ${outer} 50 90A${(Math.abs(k)*40).toFixed(2)} 40 0 0 ${sw} 50 10Z" fill="#f6e7a8"/><circle cx="50" cy="50" r="40" fill="none" stroke="rgba(242,193,46,.6)" stroke-width="1.5"/></svg>`}
function moonHTML(){const m=moonNow(),[n,g]=MOON[m.i];return `<div class="moon">${moonSVG(m.p)}<div><b style="font-family:Cinzel,serif;font-size:18px">${n}</b><div class="hint">${m.illum}% lit · day ${Math.floor(m.age)+1} of the cycle</div><p style="margin:6px 0 0">${g}</p></div></div>`}
function nextBday(dob){if(!dob)return null;const [y,m,d]=dob.split('-').map(Number),t0=ms(today());let n=new Date(new Date().getFullYear(),m-1,d).getTime();if(n<t0)n=new Date(new Date().getFullYear()+1,m-1,d).getTime();return{days:Math.round((n-t0)/864e5),age:new Date(n).getFullYear()-y}}
function peopleHTML(){const B=D.clients.map(c=>({c,b:nextBday(c.dob)})).filter(x=>x.b&&x.b.days<=30).sort((a,b)=>a.b.days-b.b.days);
 const F=sortBy(D.clients.filter(c=>c.nextFollow&&c.nextFollow<=dstr(Date.now()+7*864e5)),c=>c.nextFollow);
 const msg=c=>wa(c.phone,`Happy birthday ${(c.name||'').split(' ')[0]}! Wishing you a beautiful year ahead. Warmly, ${settings.reader}`);
 const rows=[...B.map(({c,b})=>`<div class="li"><div><b>${esc(c.name)}</b><div class="m">Birthday ${b.days===0?'today':b.days===1?'tomorrow':'in '+b.days+' days'} · turns ${b.age}</div></div>${c.phone?`<a class="btn sm" href="${msg(c)}" target="_blank" rel="noopener">Send wishes</a>`:''}</div>`),
  ...F.map(c=>`<div class="li"><div><b>${esc(c.name)}</b><div class="m">Follow-up ${c.nextFollow<today()?'overdue since':'due'} ${esc(fdate(c.nextFollow))}</div></div><a class="btn sm ghost" href="#client-${esc(c.id)}">Open</a></div>`)];
 return rows.length?`<div class="list">${rows.join('')}</div>`:'<p class="empty">No birthdays in the next 30 days and no follow-ups due. Add dates in client profiles.</p>'}
function pendingList(){const p=sortBy(D.payments.filter(x=>x.status==='Pending'),x=>x.date).slice(0,6);
 return p.length?`<div class="list">${p.map(x=>`<div class="li"><div><b>${esc(cl(x.clientId)?.name||x.clientName)}</b><div class="m">${esc(fdate(x.date))} · ${esc(x.service||'')}</div></div><div class="row"><span class="num" style="font-weight:700">${money(x.amount)}</span><button class="btn sm" data-paid="${esc(x.id)}">Mark paid</button></div></div>`).join('')}</div>`:'<p class="empty">Nothing pending. Lovely.</p>'}
function apptLi(a,i=0){const c=cl(a.clientId)||{};const link=wa(c.phone,remindText(a));
 return `<div class="li" style="animation-delay:${i*60}ms"><div><b>${esc(c.name||a.clientName||'Client')}</b> <span class="tag sun">${esc(fdate(a.date))}, ${esc(ftime(a.time))}</span><div class="m">${esc(a.service||'')} · ${esc(a.pref||'')}${a.fee?' · '+money(a.fee):''}</div></div>
 <div class="row">${link?`<a class="btn sm" href="${link}" target="_blank" rel="noopener">WhatsApp reminder</a>`:''}<button class="btn sm ghost" data-ics="${esc(a.id)}">Calendar</button></div></div>`}
function countUp(){$$('[data-count]').forEach(el=>{const t=Number(el.dataset.count),m=el.hasAttribute('data-money');if(RM){el.textContent=m?money(t):t;return}
 const s=performance.now();const f=n=>{const k=Math.min(1,(n-s)/900),v=t*(1-Math.pow(1-k,3));el.textContent=m?money(Math.round(v)):Math.round(v);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)})}
function stars(cv){const ctx=cv.getContext('2d');let W,H,P=[],run=true;
 const size=()=>{W=cv.width=cv.clientWidth*devicePixelRatio;H=cv.height=cv.clientHeight*devicePixelRatio;P=Array.from({length:110},()=>({x:Math.random()*W,y:Math.random()*H,r:(Math.random()*1.4+.3)*devicePixelRatio,p:Math.random()*6.28,s:.6+Math.random()*1.6,gold:Math.random()<.25}))};
 size();const ro=new ResizeObserver(size);ro.observe(cv);
 const draw=t=>{if(!run)return;ctx.clearRect(0,0,W,H);for(const s of P){const a=RM?.7:.35+.65*Math.abs(Math.sin(s.p+t/1000*s.s));ctx.globalAlpha=a;ctx.fillStyle=s.gold?'#f2c12e':'#ffffff';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.28);ctx.fill();if(!RM){s.y-=.05*s.s;if(s.y<0)s.y=H}}if(!RM)requestAnimationFrame(draw)};
 requestAnimationFrame(draw);return()=>{run=false;ro.disconnect()}}
function ring(){const r=$('#ring'),box=$('#ringbox');if(!r)return;const n=22,w=box.clientWidth<420?54:70,R=Math.round(w*n/6.283*1.12);
 r.style.width=w+'px';r.style.height=Math.round(w*550/330)+'px';
 r.innerHTML=C.slice(0,22).map((c,i)=>`<button data-card="${c.id}" style="transform:rotateY(${i*360/n}deg) translateZ(${R}px)" aria-label="${esc(c.name)}"><img src="${img(c.id)}" alt=""></button>`).join('');
 $('#ringwrap').style.transform=`scale(${Math.min(1,(box.clientWidth-10)/(2*R+w))}) rotateX(-8deg)`}
AFTER.home=()=>{stopFx.push(stars($('#stars')));ring();stopFx.push(ringSpin());countUp();
 const b=$('#dailybtn');$('#dailyc').classList.add('tz');b.onclick=()=>{if(!b.classList.contains('down'))return openCard(dailyCard().id);b.classList.remove('down');const c=dailyCard();const br=b.getBoundingClientRect();setTimeout(()=>burst(br.left+br.width/2,br.top+br.height/2),350);
  $('#dailytxt').innerHTML=`<h3>${esc(c.name)}</h3><p class="kw">${esc(c.up)}</p><p style="margin:6px 0"><b>Today:</b> ${esc(c.advice)}</p><button class="btn sm ghost" data-card="${c.id}">Full meaning</button>`};
 refreshQuote()};
async function refreshQuote(){if(daily&&daily.date===today()&&daily.q)return;if(refreshQuote.busy)return;refreshQuote.busy=true;
 const sample=await use('sample');if(!sample)return;
 try{const r=await sample(`Write one short, original, uplifting quote (max 22 words) for ${settings.reader}, a professional tarot reader, to read on ${new Date().toDateString()}. Theme it gently around intuition, clarity, courage or kindness to clients. Do not quote anyone else. Return only the quote text, no quotation marks, no author.`,{modelTier:'quick',cache:false});
  const q=(r.text||'').trim().replace(/^["“']|["”']$/g,'');if(q&&q.length<220){daily={date:today(),q};await putDaily();const e=$('#quote');if(e)e.textContent='“'+q+'”';const s=$('#sideq');if(s)s.textContent='“'+q+'”'}}
 catch{}}

/* ---------- global clicks ---------- */
document.addEventListener('click',async e=>{const t=e.target.closest('[data-act],[data-card],[data-paid],[data-ics],[data-open-reading],[data-report-reading],[data-del-appt],[data-edit-appt],[data-done-appt],[data-edit-pay],[data-del-pay],[data-del-reading],[data-outcome],[data-pw],[data-pedit],[data-inv]');if(!t)return;
 if(t.dataset.act==='addclient')editClient();
 else if(t.dataset.act==='book')editAppt();
 else if(t.dataset.act==='pay')editPay();
 else if(t.dataset.act==='exp')editExp();
 else if(t.dataset.act==='search')palette();
 else if(t.dataset.act==='settings')editSettings();
 else if(t.dataset.card&&!t.closest('#table')&&!t.closest('.plist')){if(t.closest('#ring')&&ringMoved)return;openCard(t.dataset.card)}
 else if(t.dataset.paid){const p=D.payments.find(x=>x.id===t.dataset.paid);if(p){const r=t.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2);await put('payments',{...p,status:'Paid'});toast('Marked as paid.')}}
 else if(t.dataset.ics){const a=D.appts.find(x=>x.id===t.dataset.ics);if(a&&await save('tarot-session-'+a.date+'.ics',ics(a)))toast('Calendar file saved. Open it to add the reminder.')}
 else if(t.dataset.openReading){const r=D.readings.find(x=>x.id===t.dataset.openReading);if(r)loadReading(r)}
 else if(t.dataset.pw){const [a,b]=t.dataset.pw.split('|');pairWrite(a,b,t)}
 else if(t.dataset.pedit){const p=D.pairs.find(x=>x.id===t.dataset.pedit);if(p)editPair(p)}
 else if(t.dataset.inv){const p=D.payments.find(x=>x.id===t.dataset.inv);if(p)invoice(p)}
 else if(t.dataset.outcome){const r=D.readings.find(x=>x.id===t.dataset.outcome);if(r)recordOutcome(r)}
 else if(t.dataset.reportReading){const r=D.readings.find(x=>x.id===t.dataset.reportReading);if(r)readingReport(r)}
 else if(t.dataset.delReading)confirmBtn(t,async()=>{await del('readings',t.dataset.delReading);toast('Reading deleted.')});
 else if(t.dataset.editAppt)editAppt(D.appts.find(x=>x.id===t.dataset.editAppt));
 else if(t.dataset.delAppt)confirmBtn(t,async()=>{await del('appts',t.dataset.delAppt);toast('Appointment deleted.')});
 else if(t.dataset.doneAppt){const a=D.appts.find(x=>x.id===t.dataset.doneAppt);if(a){await put('appts',{...a,status:'Done'});toast('Marked as done.');
  if(a.fee&&!D.payments.some(p=>p.apptId===a.id))editPay({clientId:a.clientId,amount:a.fee,service:a.service,date:a.date,apptId:a.id})}}
 else if(t.dataset.editPay){const p=D.payments.find(x=>x.id===t.dataset.editPay);if(p)(p.kind==='Expense'?editExp:editPay)(p)}
 else if(t.dataset.delPay)confirmBtn(t,async()=>{await del('payments',t.dataset.delPay);toast('Payment deleted.')});
});

/* ---------- READING ---------- */
function reading(){return `<div class="cloth band" style="padding-bottom:28px">
 <div class="ctrl">
  <label class="f">Client<input id="r-client" list="r-cl" autocomplete="off" placeholder="Type or pick a client" value="${esc(S.client)}"><datalist id="r-cl">${D.clients.map(c=>`<option value="${esc(c.name)}">`).join('')}</datalist></label>
  <label class="f wide">Question<input id="r-q" autocomplete="off" placeholder="e.g. Is this the right year to change jobs?" value="${esc(S.question)}"></label>
  <label class="f">Date<input id="r-date" type="date" value="${esc(S.date||today())}"></label>
  <label class="f">Spread<select id="r-sp">${Object.entries(SP).map(([k,v])=>`<option value="${k}" ${k===S.spread?'selected':''}>${esc(v.n)}</option>`).join('')}</select></label>
  <label class="f">Focus<select id="r-focus">${FOCUS.map(([v,l])=>`<option value="${v}" ${v===S.focus?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
  <label class="f">Cards<select id="r-mode"><option value="deck" ${S.deck==='deck'?'selected':''}>I'll enter my cards</option><option value="virtual" ${S.deck==='virtual'?'selected':''}>Shuffle and deal here</option></select></label>
 </div>
 <div class="table" id="table"></div>
 <div class="acts"><button class="btn" id="deal" ${S.deck==='deck'?'hidden':''}>Shuffle and deal</button><label class="chk" ${S.deck==='deck'?'hidden':''} id="revwrap"><input type="checkbox" id="allowrev" checked> Allow reversals</label>
  <button class="btn ghost" id="qideas">Question ideas</button><button class="btn ghost" id="shadowb">Shadow card</button><button class="btn ghost" id="flipall">Reveal all</button><button class="btn ghost" id="presentb">Present mode</button><button class="btn ghost" id="newr">New reading</button></div>
 <p class="hint" style="text-align:center;color:#c9cff5;margin:10px 0 0" id="tablehint">${S.deck==='deck'?'Tap an empty place to enter the card you drew. Tick “reversed” if it came out upside down.':'Cards are dealt face down. Tap each one to turn it over.'}</p>
</div>
<div class="band" style="padding-bottom:0"><div class="wrap"><div class="top"><div><h2>What the spread says</h2><p>The cards read together: story, positions, patterns, elements, numbers and advice. Instant, no AI needed.</p></div></div><div id="insights"></div></div></div>
<div class="band"><div class="two">
 <div><h2>Card meanings</h2><div id="means"></div></div>
 <div class="panel"><h2>AI interpretation</h2>
  <div class="row" style="margin-top:10px"><select class="inp" id="r-style" style="width:auto" aria-label="Style"><option value="detail">Detailed</option><option value="short">Short and direct</option><option value="client">Client-ready (to read aloud)</option><option value="deep">Deep (slower, most thorough)</option></select><button class="btn red" id="r-ai">Interpret</button><button class="btn ghost" id="r-msg">Message for client</button></div>
  <p class="hint" id="r-hint">Uses Waite's traditional meanings, modern meanings and the client's profile.</p>
  <div class="out" id="out" aria-live="polite"></div>
  <form id="fu" class="row" ${S.msgs.length<2?'hidden':''} style="margin-top:10px"><input class="inp" id="fuq" style="flex:1 1 220px" placeholder="Ask a follow-up, e.g. what about career?" autocomplete="off"><button class="btn" type="submit">Ask</button></form>
  <label class="f" style="margin-top:18px">Your notes<textarea class="inp" id="r-notes" placeholder="What the client said, what you sensed...">${esc(S.notes)}</textarea></label>
  <div class="grid3" style="margin-top:12px"><label class="f">Fee (${esc(settings.cur)})<input id="r-fee" type="number" min="0" step="any" inputmode="decimal" value="${esc(S.fee)}"></label>
   <label class="f">Payment<select id="r-pstat">${['Paid','Pending','Free'].map(x=>`<option ${x===S.pstat?'selected':''}>${x}</option>`).join('')}</select></label>
   <label class="f">Method<select id="r-pm">${['UPI','Cash','Bank transfer','Card','PayPal','Other'].map(x=>`<option ${x===S.pmethod?'selected':''}>${x}</option>`).join('')}</select></label></div>
  <label class="f" style="margin-top:12px">Check in with the client after<select id="r-fu"><option value="">No follow-up</option><option value="7">1 week</option><option value="14">2 weeks</option><option value="30">1 month</option><option value="90">3 months</option></select></label>
  <div class="row" style="margin-top:14px"><button class="btn blue" id="r-save">Save reading</button><button class="btn ghost" id="r-report" ${S.id?'':'hidden'}>Client report</button><span class="hint" id="r-saved">${S.id?'Saved. Changes update this reading.':''}</span></div>
 </div></div></div>`}
function syncInputs(){if(!$('#r-client'))return;S.focus=$('#r-focus').value;S.date=$('#r-date').value||today();S.client=$('#r-client').value.trim();S.question=$('#r-q').value.trim();S.notes=$('#r-notes').value;S.fee=$('#r-fee').value;S.pstat=$('#r-pstat').value;S.pmethod=$('#r-pm').value;
 const c=D.clients.find(x=>x.name.toLowerCase()===S.client.toLowerCase());S.clientId=c?c.id:''}
function renderTable(anim){const t=$('#table');if(!t)return;const cel=S.spread==='celtic',ps=SP[S.spread].p;
 t.className='table'+(cel?' celtic':'');
 t.innerHTML=ps.map((p,i)=>{const s=S.slots[i],c=s&&byId[s.id];const st=cel?`style="grid-area:${CEL[i][0]}/${CEL[i][1]}"`:'';
  const inner=c?cardHTML(c,{btn:true,rev:s.rev,down:!s.open,cls:'',attr:`data-i="${i}" style="animation-delay:${i*120}ms"`}):`<button class="slotbtn" data-i="${i}" aria-label="${esc(p)}: choose card">+</button>`;
  return `<div class="slot${cel&&i===1?' cross':''}" ${st}>${cel?`<span class="n">${i+1}</span>`:''}${inner}${cel?'':`<span class="pos">${esc(p)}</span>`}${s&&s.open&&s.rev&&!cel?'<span class="tag red">Reversed</span>':''}</div>`}).join('');
 renderMeans();if(anim)flyIn()}
function renderMeans(){const m=$('#means');if(!m)return;const ps=SP[S.spread].p,cel=S.spread==='celtic';
 const rows=S.slots.map((s,i)=>{if(!s||!s.open)return'';const c=byId[s.id];const ft=focusText(c,s.rev,S.focus);
  return `<div class="mean"><div>${cardHTML(c,{rev:s.rev})}</div><div><div class="row" style="gap:8px"><span class="p">${cel?(i+1)+'. ':''}${esc(ps[i])}</span><b>${esc(c.name)}</b>${s.rev?'<span class="tag red">Reversed</span>':''}<span class="tag">${esc(c.yn)}</span></div>
  ${ft?`<p class="kw"><b>${esc(ft.l)}:</b> ${esc(ft.t)}</p>`:''}<p class="kw ${ft?'off':''}">${esc(s.rev&&revMode()!=='none'?c.rev:c.up)}</p><p class="kw off">${s.rev&&revMode()!=='none'?'Upright':'Reversed'}: ${esc(s.rev&&revMode()!=='none'?c.up:c.rev)}</p>${NOTES[c.id]?`<p class="kw" style="border-left:3px solid var(--red);padding-left:8px"><b>Your note:</b> ${esc(NOTES[c.id])}</p>`:''}
  ${s.clar?`<div class="row" style="gap:8px;margin:6px 0"><img src="${img(s.clar.id)}" alt="" style="width:30px;border-radius:3px;${s.clar.rev?'transform:rotate(180deg)':''}"><span class="m"><b>Clarifier:</b> ${esc(byId[s.clar.id].name)}${s.clar.rev?' (reversed)':''}: ${esc(s.clar.rev?byId[s.clar.id].rev:byId[s.clar.id].up)}</span></div>`:''}<button class="btn sm ghost" data-clar="${i}" style="margin-top:6px">${s.clar?'Change clarifier':'Add clarifier'}</button>
  <details><summary>Love, career, advice and Waite</summary><p class="kw"><b>Love:</b> ${esc(c.love)}<br><b>Career and money:</b> ${esc(c.career)}<br><b>Advice:</b> ${esc(c.advice)}</p><div class="waite"><p><i>${esc(c.w.pic)}</i></p><p><b>Upright:</b> ${esc(c.w.up)}</p><p><b>Reversed:</b> ${esc(c.w.rev)}</p>${c.w.extra?`<p><b>Additional:</b> ${esc(c.w.extra)}</p>`:''}</div></details></div></div>`}).join('');
 m.innerHTML=rows||'<p class="empty">As soon as a card is on the table, its meaning appears here.</p>';renderInsights()}
function picker(i,mode='slot'){const s=mode==='slot'?S.slots[i]:mode==='clar'?S.slots[i]?.clar:S.shadow;let g='All',q='';
 const title=mode==='slot'?SP[S.spread].p[i]:mode==='clar'?'Clarifier for '+SP[S.spread].p[i]:'Shadow card (bottom of the deck)';
 openOv(title,`${mode!=='slot'?`<p class="hint" style="margin-top:0">${mode==='clar'?'An extra card drawn to shed light on this position.':'The card at the bottom of the deck: a hidden influence or what is quietly on the client\'s mind.'}</p>`:''}<div class="row"><input class="inp" id="pq" type="search" placeholder="Search a card" style="flex:1 1 200px" aria-label="Search"><label class="chk"><input type="checkbox" id="prev" ${s&&s.rev?'checked':''}> Reversed</label><button class="btn sm" id="prand">Draw at random</button>${s?'<button class="btn ghost sm" id="prm">Remove</button>':''}</div><div class="chips" id="pch" style="margin-top:10px"></div><div class="plist" id="pl"></div>`,true);
 const used=new Set([...S.slots.flatMap((x,j)=>x?[j===i&&mode==='slot'?null:x.id,x.clar&&!(j===i&&mode==='clar')?x.clar.id:null]:[]),mode!=='shadow'&&S.shadow?S.shadow.id:null].filter(Boolean));
 const set=(id,rev)=>{if(mode==='slot')S.slots[i]={...(S.slots[i]||{}),id,rev,open:true};else if(mode==='clar')S.slots[i].clar={id,rev};else S.shadow={id,rev};closeOv();renderTable();if(mode==='slot')popSlot(i);else toast(byId[id].name+(mode==='clar'?' added as clarifier.':' is the shadow card.'))};
 const draw=()=>{$('#pch').innerHTML=['All','Major','Wands','Cups','Swords','Pentacles'].map(x=>`<button class="chip" aria-pressed="${x===g}" data-g="${x}">${x}</button>`).join('');
  const L=C.filter(c=>(g==='All'||(g==='Major'?c.arc==='major':c.suit===g))&&c.name.toLowerCase().includes(q));
  $('#pl').innerHTML=L.map(c=>`<button class="pc" data-id="${c.id}" ${used.has(c.id)?'disabled':''} aria-label="${esc(c.name)}"><img src="${img(c.id)}" alt="" loading="lazy"><span>${esc(c.name)}</span></button>`).join('')||'<p class="hint">No card found.</p>'};draw();
 $('#pq').oninput=e=>{q=e.target.value.toLowerCase().trim();draw()};
 $('#pch').onclick=e=>{const b=e.target.closest('[data-g]');if(b){g=b.dataset.g;draw()}};
 $('#prev').onchange=e=>{if(s){s.rev=e.target.checked;renderTable()}};
 $('#prand').onclick=()=>{const free=C.filter(c=>!used.has(c.id));const c=free[Math.floor(Math.random()*free.length)];set(c.id,$('#allowrev')?.checked!==false&&Math.random()<.5)};
 $('#pl').onclick=e=>{const b=e.target.closest('[data-id]');if(b)set(b.dataset.id,$('#prev').checked)};
 if(s)$('#prm').onclick=()=>{if(mode==='slot')S.slots[i]=null;else if(mode==='clar')delete S.slots[i].clar;else S.shadow=null;closeOv();renderTable()}}
function outHTML(live){let h='';for(let i=1;i<S.msgs.length;i++){const m=S.msgs[i];h+=m.role==='user'?`<div class="q">${esc(m.content)}</div>`:md(m.content)}
 if(live!=null)h+=live?md(live):'<span class="dots"><i></i><i></i><i></i></span>';return h}
function clientContext(c){if(!c)return'(no saved profile)';const past=sortBy(D.readings.filter(r=>r.clientId===c.id&&r.id!==S.id),r=>r.ts,-1).slice(0,2);
 return [c.gender&&'Gender: '+c.gender,c.dob&&`Astrology: ${astroText(c)}`,(c.name||c.dob)&&`Numerology: ${numText(c)}`,c.dob&&`Born: ${c.dob} (${zodiac(c.dob)}); birth cards: ${bcards(c.dob).map(i=>byId[i].name).join(', ')}; year card: ${byId[bcards(c.dob,new Date().getFullYear())[0]].name}`,c.rel&&'Relationship: '+c.rel,c.job&&'Occupation: '+c.job,(c.focus||[]).length&&'Focus: '+c.focus.join(', '),c.situation&&'Situation: '+c.situation,
  past.length&&'Previous readings: '+past.map(r=>`${fdate(dstr(r.ts))} "${r.question||'general'}" -> ${cardsLine(r)}${r.outcome?` [outcome: ${r.outcome}${r.outNote?' - '+r.outNote:''}]`:''}`).join(' | ')].filter(Boolean).join('\n')}
function readingPrompt(){const ps=SP[S.spread].p,open=S.slots.map((s,i)=>s&&s.open?{s,c:byId[s.id],p:ps[i],i}:null).filter(Boolean);
 const maj=open.filter(o=>o.c.arc==='major').length,rv=open.filter(o=>o.s.rev).length,suits={},nums={};
 open.forEach(o=>{if(o.c.suit)suits[o.c.suit]=(suits[o.c.suit]||0)+1;if(o.c.arc==='minor')nums[o.c.rank]=(nums[o.c.rank]||0)+1});
 const style={deep:'Very thorough: card by card with symbolism from the picture, position, combinations, elemental dignities, timing, the client\'s history, then clear advice.',detail:'Detailed: each card in its position, then the combination, then advice.',short:'Short: 6 to 10 bullet points, plain and direct.',client:'Warm, client-ready language that the reader can read aloud to the client, addressing them as "you".'}[$('#r-style').value];
 return `You are Shub AI, the tarot assistant of ${settings.reader}, a professional tarot reader. Help her interpret this spread for her client. Write in clear, warm English.
Style: ${style}
Use "## " for headings and "- " for bullets. Sections: ## The core message, ## Card by card, ## How the cards work together, ## Advice, ## How to say it to the client (2 to 3 sentences).
Rules: blend Waite's traditional meanings with the modern meanings; always connect each card to its position; read reversals as blocked or inward energy where that fits. Note patterns (Major Arcana count, dominant suit, repeated numbers, court cards as people). No frightening predictions; Death means transformation, The Tower sudden change. Do not make firm claims about health, legal or major financial matters; suggest a professional where relevant. The reading is guidance; the client keeps free will.

Reading focus: ${FOCUS.find(x=>x[0]===S.focus)?.[1]||'General'}${S.focus&&S.focus!=='general'?' (interpret every card through this lens)':''}
How this reader reads reversals: ${REVM.find(x=>x[0]===revMode())[1]}${revMode()==='none'?' (treat every card as upright)':''}.
${Object.keys(NOTES).length&&S.slots.some(s=>s&&NOTES[s.id])?'The reader\'s own notes on these cards (give them priority):\n'+S.slots.filter(s=>s&&NOTES[s.id]).map(s=>`- ${byId[s.id].name}: ${NOTES[s.id]}`).join('\n'):''}
Client: ${S.client||'(not named)'}
Client profile:
${clientContext(cl(S.clientId))}
Question: ${S.question||'(general reading)'}
Spread: ${SP[S.spread].n}
Patterns: ${open.length} cards, ${maj} Major Arcana, ${rv} reversed; suits: ${Object.entries(suits).map(([k,v])=>k+' '+v).join(', ')||'none'}; repeated ranks: ${Object.entries(nums).filter(([k,v])=>v>1).map(([k,v])=>v+' '+k+'s').join(', ')||'none'}.

Cards:
${open.map(o=>`${o.i+1}. ${o.p}: ${o.c.name}${o.s.rev?' (REVERSED)':' (upright)'}
   Modern: upright = ${o.c.up}; reversed = ${o.c.rev}; love = ${o.c.love}; feelings = ${o.c.feel}; career = ${o.c.career}; money = ${o.c.money}${o.c.person?'; as a person = '+o.c.person:''}
   Waite: upright = ${o.c.w.up} | reversed = ${o.c.w.rev}${o.c.w.extra?' | additional = '+o.c.w.extra:''}
   Image (Waite): ${o.c.w.pic}
   Element: ${o.c.el}; astrology: ${o.c.astro}${o.s.clar?`
   Clarifier: ${byId[o.s.clar.id].name}${o.s.clar.rev?' (reversed)':''} = ${o.s.clar.rev?byId[o.s.clar.id].rev:byId[o.s.clar.id].up}`:''}`).join('\n')}

Spread analysis (computed):
${insightsText(analyse(S))}
Use this analysis: mention the story arc, elemental dignities between neighbours, repeated numbers, the quintessence card and any clarifier or shadow card.`}
let busy=false;
async function ask(msgs,btn,target,render){const sample=await use('sample');
 if(!sample){toast('AI works when this page is opened in Claude while signed in.');return null}
 busy=true;btn&&(btn.disabled=true);
 try{const r=await sample(msgs,{modelTier:$('#r-style')?.value==='deep'?'complex':'default',cache:false,onText:({text})=>{target.innerHTML=render(text)}});return r.text}
 catch(e){toast(e&&e.code==='not_granted'?'AI permission was not given. Tap again and choose Allow.':e&&e.code==='rate_limited'?'Too many requests. Please wait a moment.':'The AI did not answer. Please try again.');return null}
 finally{busy=false;btn&&(btn.disabled=false)}}
AFTER.reading=()=>{renderTable();$('#out').innerHTML=S.msgs.length?outHTML():'';
 $('#table').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const i=+b.dataset.i,s=S.slots[i];
  if(s&&!s.open){s.open=true;b.classList.remove('down');setTimeout(()=>renderTable(),760);return}picker(i)};
 $('#r-focus').onchange=e=>{S.focus=e.target.value;renderMeans()};
 $('#r-sp').onchange=e=>{S.spread=e.target.value;S.slots=SP[S.spread].p.map(()=>null);renderTable()};
 $('#r-mode').onchange=e=>{syncInputs();S.deck=e.target.value;route()};
 $('#deal').onclick=()=>{const ids=rshuffle(C.map(c=>c.id));
  const ar=$('#allowrev').checked&&revMode()!=='none';S.slots=SP[S.spread].p.map(()=>null);renderTable();S.msgs=[];$('#out').innerHTML='';$('#fu').hidden=true;const btn=$('#deal');btn.disabled=true;
  dealFX(null,()=>{S.slots=SP[S.spread].p.map((_,i)=>({id:ids[i],rev:ar&&Math.random()<.5,open:false}));S.shadow={id:ids[77],rev:ar&&Math.random()<.5};renderTable(true);btn.disabled=false})};
 $('#flipall').onclick=()=>{let n=0;S.slots.forEach(s=>{if(s&&!s.open){s.open=true;n++}});if(n)renderTable();else toast('All cards are already face up.')};
 $('#newr').onclick=()=>{newReading({spread:S.spread,deck:S.deck});route();toast('New reading started.')};
 $('#r-ai').onclick=async e=>{if(busy)return;syncInputs();if(!S.slots.some(s=>s&&s.open)){toast('Place or reveal at least one card first.');return}
  S.msgs=[{role:'user',content:readingPrompt()}];$('#out').innerHTML=outHTML('');
  const t=await ask(S.msgs,e.currentTarget,$('#out'),x=>outHTML(x));
  if(t){S.msgs.push({role:'assistant',content:t});$('#fu').hidden=false;autoPairs()}else S.msgs=[];$('#out').innerHTML=outHTML()};
 $('#fu').onsubmit=async e=>{e.preventDefault();const q=$('#fuq').value.trim();if(!q||busy||S.msgs.length<2)return;S.msgs.push({role:'user',content:q});$('#fuq').value='';$('#out').innerHTML=outHTML('');
  const t=await ask(S.msgs,$('#fu button'),$('#out'),x=>outHTML(x));if(t)S.msgs.push({role:'assistant',content:t});else S.msgs.pop();$('#out').innerHTML=outHTML()};
 $('#r-save').onclick=saveReading;$('#presentb').onclick=present;$('#r-msg').onclick=clientMessage;$('#qideas').onclick=questionIdeas;$('#shadowb').onclick=()=>picker(0,'shadow');
 $('#means').onclick=e=>{const b=e.target.closest('[data-clar]');if(b)picker(+b.dataset.clar,'clar')};
 $('#r-report').onclick=()=>{const r=D.readings.find(x=>x.id===S.id);if(r)readingReport(r)}};
async function saveReading(){syncInputs();if(!S.slots.some(s=>s)){toast('Place some cards before saving.');return}
 const b=$('#r-save');b.disabled=true;
 try{let c=cl(S.clientId);
  if(!c&&S.client){c=await put('clients',{name:S.client,since:today(),tags:['New']});S.clientId=c.id;toast('New client added: '+S.client)}
  const prev=D.readings.find(x=>x.id===S.id)||{};const r={...prev,id:S.id||uidGen('r'),focus:S.focus,clientId:S.clientId,client:S.client||'Unnamed',question:S.question,spread:S.spread,slots:S.slots.map(s=>s?{id:s.id,rev:!!s.rev,...(s.clar?{clar:s.clar}:{})}:null),shadow:S.shadow||null,insight:insightsText(analyse(S)),msgs:S.msgs,notes:S.notes,ts:S.date&&S.date!==new Date(S.ts||Date.now()).toISOString().slice(0,10)?new Date(S.date+'T'+new Date().toTimeString().slice(0,8)).getTime():(S.ts||Date.now())};
  await put('readings',r);S.id=r.id;S.ts=r.ts;
  const fu=$('#r-fu')?.value;if(fu&&c){await put('clients',{...cl(c.id)||c,nextFollow:dstr(Date.now()+fu*864e5)});toast('Follow-up set for '+fdate(dstr(Date.now()+fu*864e5)))}
  if(S.pstat!=='Free'&&Number(S.fee)>0&&S.clientId){const p={id:S.payId||uidGen('p'),clientId:S.clientId,clientName:S.client,date:dstr(r.ts),amount:Number(S.fee),service:SP[S.spread].n,method:S.pmethod,status:S.pstat,readingId:r.id};await put('payments',p);S.payId=p.id}
  else if(S.payId&&(S.pstat==='Free'||!Number(S.fee))){await del('payments',S.payId);S.payId=null}
  $('#r-saved')&&($('#r-saved').textContent='Saved at '+new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}));$('#r-report')&&($('#r-report').hidden=false);const br=b.getBoundingClientRect();burst(br.left+br.width/2,br.top+br.height/2);toast('Reading saved.')}
 catch(e){toast(e&&e.code==='quota_exceeded'?'Storage is full. Delete some old records.':'Could not save. Please try again.')}
 finally{b&&(b.disabled=false)}}
function loadReading(r){if(r.deck==='lenormand'){LS_={spread:(r.spread||'len_l3').slice(4),cards:(r.slots||[]).filter(Boolean).map(s=>s.id),question:r.question||'',client:r.client||'',msgs:r.msgs||[]};closeOv();go('lenormand');return}const p=D.payments.find(x=>x.readingId===r.id);
 S={id:r.id,ts:r.ts,focus:r.focus||'general',shadow:r.shadow||null,date:dstr(r.ts),clientId:r.clientId,client:r.client,question:r.question,spread:r.spread,slots:(r.slots||[]).map(s=>s?{...s,open:true}:null),msgs:(r.msgs||[]).slice(),notes:r.notes||'',
  fee:p?p.amount:'',pstat:p?p.status:'Free',pmethod:p?p.method:'UPI',payId:p?p.id:null,deck:'deck'};
 if(S.msgs.length<2)S.msgs=[];closeOv();go('reading')}
const cardsLine=r=>(r.slots||[]).filter(Boolean).map(s=>(byId[s.id]?.name||'')+(s.rev?' (rev)':'')).join(', ');

/* ---------- CLIENTS ---------- */
let cq='',ctag='All';
function clients(){return `<div class="band"><div class="wrap"><div class="top"><div><h2>Clients</h2><p>${D.clients.length} client${D.clients.length===1?'':'s'} · everything private to your account</p></div><button class="btn blue" data-act="addclient">Add client</button></div>
 <div class="row"><input class="inp" id="cq" type="search" placeholder="Search name, phone, city, notes" style="flex:1 1 260px" value="${esc(cq)}" aria-label="Search clients"></div>
 <div class="chips" id="ctags" style="margin:12px 0 18px">${['All','Regular','VIP','New','Referral','Follow-up needed'].map(t=>`<button class="chip" data-t="${t}" aria-pressed="${t===ctag}">${t}</button>`).join('')}</div>
 <div class="cgrid" id="cgrid"></div></div></div>`}
function lastVisit(c){const r=D.readings.filter(x=>x.clientId===c.id).map(x=>x.ts);return r.length?Math.max(...r):0}
function renderCGrid(){const q=cq.toLowerCase();const L=sortBy(D.clients.filter(c=>(ctag==='All'||(c.tags||[]).includes(ctag))&&(!q||[c.name,c.phone,c.city,c.email,c.notes,c.situation].join(' ').toLowerCase().includes(q))),c=>lastVisit(c)||c.updated||0,-1);
 $('#cgrid').innerHTML=L.map((c,i)=>{const lv=lastVisit(c),due=D.payments.filter(p=>p.clientId===c.id&&p.status==='Pending').reduce((s,p)=>s+Number(p.amount||0),0);
  return `<a class="cc" href="#client-${esc(c.id)}" style="animation-delay:${Math.min(i,12)*40}ms;color:inherit;text-decoration:none"><div class="row"><span class="av">${esc((c.name||'?')[0].toUpperCase())}</span><div><b>${esc(c.name)}</b><div class="hint">${esc([c.city,zodiac(c.dob)].filter(Boolean).join(' · '))}</div></div></div>
  <div class="hint">${lv?'Last reading '+esc(fdate(dstr(lv))):'No readings yet'}${due?` · <b style="color:var(--red)">${money(due)} due</b>`:''}</div>
  <div class="chips">${(c.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div></a>`}).join('')||`<p class="empty">${D.clients.length?'No client matches.':'No clients yet. Add your first client, or save a reading with a client name.'}</p>`}
AFTER.clients=()=>{renderCGrid();$('#cq').oninput=e=>{cq=e.target.value;renderCGrid()};$('#ctags').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;ctag=b.dataset.t;$$('#ctags .chip').forEach(x=>x.setAttribute('aria-pressed',x.dataset.t===ctag));renderCGrid()}};
let ctab='profile';
function clientView(id){const c=cl(id);if(!c)return `<div class="band"><p class="empty">${D.clients.length||db?'This client could not be found.':'Loading...'}</p><a class="btn" href="#clients">All clients</a></div>`;
 const R=sortBy(D.readings.filter(r=>r.clientId===id),r=>r.ts,-1),P=sortBy(D.payments.filter(p=>p.clientId===id),p=>p.date,-1),A=sortBy(D.appts.filter(a=>a.clientId===id),a=>a.date+(a.time||''),-1);
 const paid=P.filter(p=>p.status==='Paid').reduce((s,p)=>s+Number(p.amount||0),0),due=P.filter(p=>p.status==='Pending').reduce((s,p)=>s+Number(p.amount||0),0);
 const link=wa(c.phone,'Hi '+(c.name||'').split(' ')[0]+', ');
 return `<div class="band"><div class="wrap"><a href="#clients" class="hint" style="text-decoration:none">← All clients</a>
 <div class="top" style="margin-top:10px"><div class="row"><span class="av" style="width:64px;height:64px;font-size:28px">${esc(c.name[0].toUpperCase())}</span><div><h2>${esc(c.name)}</h2><p>${esc([zodiac(c.dob),c.city,c.job].filter(Boolean).join(' · '))}</p>
  <div class="row" style="gap:8px;margin-top:6px">${c.phone?`<span class="tag">${esc(c.phone)}</span>`:''}${c.email?`<span class="tag">${esc(c.email)}</span>`:''}${(c.tags||[]).map(t=>`<span class="tag sun">${esc(t)}</span>`).join('')}</div></div></div>
  <div class="row"><button class="btn red" id="c-read">New reading</button><button class="btn" id="c-book">Book</button><button class="btn ghost" id="c-pay">Add payment</button>${link?`<a class="btn ghost" href="${link}" target="_blank" rel="noopener">WhatsApp</a>`:''}<button class="btn ghost" id="c-rep">Full report</button><button class="btn ghost" id="c-edit">Edit</button></div></div>
 <div class="stats" style="margin-bottom:0"><div class="stat"><b>${R.length}</b><span>Readings</span></div><div class="stat"><b>${money(paid)}</b><span>Paid in total</span></div><div class="stat"><b style="color:${due?'var(--red)':'inherit'}">${money(due)}</b><span>Pending</span></div><div class="stat"><b>${A.filter(a=>a.status==='Scheduled').length}</b><span>Upcoming</span></div></div>
 <div class="tabs" role="tablist">${[['profile','Profile'],['readings','Readings ('+R.length+')'],['payments','Payments ('+P.length+')'],['appts','Appointments ('+A.length+')']].map(([k,l])=>`<button role="tab" data-tab="${k}" aria-selected="${k===ctab}">${l}</button>`).join('')}</div>
 <div id="ctab">${ctabHTML(c,R,P,A)}</div>
 <div class="row" style="margin-top:30px"><button class="btn ghost sm" id="c-del">Delete client</button><span class="hint">Readings and payments stay in your records.</span></div></div></div>`}
function kv(c){return `<dl class="kv">${CF.filter(([k])=>k!=='name'&&k!=='notes').map(([k,l,t])=>{let v=c[k];if(t==='multi')v=(v||[]).join(', ');if(t==='check')v=v?'Yes':'';if(t==='date')v=fdate(v);if(k==='tob')v=ftime(v);if(k==='dob'&&c.dob)v+=' ('+zodiac(c.dob)+')';return v?`<dt>${esc(l)}</dt><dd style="white-space:pre-wrap">${esc(v)}</dd>`:''}).join('')}</dl>`}
const readList=R=>R.length?`<div class="list">${R.map((r,i)=>`<div class="li" style="animation-delay:${i*50}ms"><div><b>${esc(fdate(dstr(r.ts)))}</b> <span class="m">· ${esc(SP[r.spread]?.n||'')}</span><div>${esc(r.question||'General reading')} ${r.outcome?`<span class="tag ${r.outcome==='Came true'?'ok':r.outcome==='Did not happen'?'red':''}">${esc(r.outcome)}</span>`:''}</div><div class="row" style="gap:4px;margin:6px 0">${(r.slots||[]).filter(Boolean).slice(0,10).map(s=>`<img src="${img(s.id)}" alt="${esc(byId[s.id]?.name)}" title="${esc(byId[s.id]?.name)}" style="width:34px;border-radius:3px;${s.rev?'transform:rotate(180deg)':''}">`).join('')}</div>${r.notes?`<div class="m">Notes: ${esc(r.notes.slice(0,160))}</div>`:''}</div>
  <div class="row"><button class="btn sm blue" data-open-reading="${esc(r.id)}">Open</button><button class="btn sm ghost" data-outcome="${esc(r.id)}">Outcome</button><button class="btn sm ghost" data-report-reading="${esc(r.id)}">Report</button><button class="btn sm ghost" data-del-reading="${esc(r.id)}">Delete</button></div></div>`).join('')}</div>`:'<p class="empty">No readings yet.</p>';
function ctabHTML(c,R,P,A){
 if(ctab==='profile')return `<div class="two" style="max-width:none"><div>${kv(c)||'<p class="empty">No details yet. Use Edit to fill in the intake form.</p>'}</div><div>${astroHTML(c)}${numHTML(c)}${c.dob?`<div class="panel" style="margin-bottom:14px"><h3>Birth cards</h3>${bcHTML(bcards(c.dob))}<h3 style="margin-top:12px">Year card ${new Date().getFullYear()}</h3>${bcHTML(bcards(c.dob,new Date().getFullYear()).slice(0,1))}</div>`:''}<div class="panel"><h3>Private notes</h3><p style="white-space:pre-wrap">${esc(c.notes||'No notes yet.')}</p></div></div></div>`;
 if(ctab==='readings'){const cnt={};R.forEach(r=>(r.slots||[]).forEach(s=>{if(s)cnt[s.id]=(cnt[s.id]||0)+1}));const rep=Object.entries(cnt).filter(([k,v])=>v>1).sort((a,b)=>b[1]-a[1]);
  if(rep.length)return `<div class="panel" style="margin-bottom:14px"><h3>Cards that keep appearing</h3><p class="hint" style="margin:4px 0 10px">A card that returns again and again points to a lesson still in progress.</p><div class="row">${rep.slice(0,8).map(([id,n])=>`<button class="pc" data-card="${id}" style="width:56px" aria-label="${esc(byId[id].name)}"><img src="${img(id)}" alt=""><span>${n}×</span></button>`).join('')}</div></div>`+readList(R);return readList(R)}
 if(ctab==='payments')return P.length?payTable(P):'<p class="empty">No payments recorded.</p>';
 return A.length?`<div class="list">${A.map((a,i)=>apptRow(a,i)).join('')}</div>`:'<p class="empty">No appointments.</p>'}
AFTER.client=id=>{const c=cl(id);if(!c)return;
 $('.tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(!b)return;ctab=b.dataset.tab;route(true)};
 $('#c-edit').onclick=()=>editClient(c);$('#c-book').onclick=()=>editAppt({clientId:id});$('#c-pay').onclick=()=>editPay({clientId:id});
 $('#c-read').onclick=()=>{newReading({client:c.name,clientId:id});go('reading')};$('#c-rep').onclick=()=>clientReport(c);
 $('#c-del').onclick=e=>confirmBtn(e.currentTarget,async()=>{await del('clients',id);toast('Client deleted.');go('clients')})};

/* ---------- reports ---------- */
const RCSS='body{font:16px/1.55 Georgia,serif;color:#141a3c;max-width:820px;margin:30px auto;padding:0 20px}h1{font-size:28px;margin:0}h2{font-size:20px;color:#c4342b;border-bottom:2px solid #f2c12e;padding-bottom:4px;margin-top:28px}h3{font-size:17px;margin:18px 0 4px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:6px;text-align:left}.m{color:#666;font-size:14px}.disc{margin-top:30px;font-size:13px;color:#666;border-top:1px solid #ddd;padding-top:10px}';
const DISC='This reading is offered as guidance for reflection only. It is not medical, legal or financial advice, and all decisions remain your own.';
function readingBody(r,priv){return `<h3>${esc(fdate(dstr(r.ts)))} · ${esc(SP[r.spread]?.n||'')}</h3><p><b>Question:</b> ${esc(r.question||'General reading')}</p>
 <ul>${(r.slots||[]).map((s,i)=>s?`<li><b>${esc(SP[r.spread]?.p[i]||'')}:</b> ${esc(byId[s.id]?.name)}${s.rev?' (reversed)':''} — ${esc(s.rev?byId[s.id]?.rev:byId[s.id]?.up)}</li>`:'').join('')}</ul>
 ${r.insight?`<p style="white-space:pre-wrap;color:#444"><b>Spread analysis</b>\n${esc(r.insight)}</p>`:''}${(r.msgs||[]).filter(m=>m.role==='assistant').map(m=>md(m.content)).join('')}${priv&&r.notes?`<p><b>Reader's notes:</b> ${esc(r.notes)}</p>`:''}`}
function reportOv(title,html,text,fname){const doc=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${RCSS}</style></head><body>${html}</body></html>`;
 openOv(title,`<div class="row" style="margin-bottom:14px"><button class="btn blue" id="rp-dl">Download</button><button class="btn ghost" id="rp-cp">Copy text</button></div><div class="report panel" style="background:#fff;color:#141a3c">${html}</div>`,true);
 $('#rp-dl').onclick=async()=>{if(await save(fname,doc))toast('Report saved. Open it and print to PDF if needed.')};
 $('#rp-cp').onclick=async()=>{try{await navigator.clipboard.writeText(text);toast('Copied.')}catch{toast('Copy was blocked by the browser.')}}}
function readingReport(r){const html=`<h1>${esc(settings.biz)}</h1><p class="m">Tarot reading for ${esc(r.client)} · by ${esc(settings.reader)}</p>${readingBody(r,false)}<p class="disc">${DISC}</p>`;
 const text=`${settings.biz}\nTarot reading for ${r.client}\n${fdate(dstr(r.ts))}\nQuestion: ${r.question||'General'}\n\n${(r.slots||[]).map((s,i)=>s?`${SP[r.spread]?.p[i]}: ${byId[s.id]?.name}${s.rev?' (reversed)':''}`:'').filter(Boolean).join('\n')}\n\n${(r.msgs||[]).filter(m=>m.role==='assistant').map(m=>m.content).join('\n\n')}\n\n${DISC}`;
 reportOv('Reading report: '+r.client,html,text,`reading-${(r.client||'client').replace(/\W+/g,'-')}-${dstr(r.ts)}.html`)}
function clientReport(c){const R=sortBy(D.readings.filter(r=>r.clientId===c.id),r=>r.ts,-1),P=sortBy(D.payments.filter(p=>p.clientId===c.id),p=>p.date,-1),A=sortBy(D.appts.filter(a=>a.clientId===c.id),a=>a.date,-1);
 const html=`<h1>${esc(c.name)}</h1><p class="m">Client report · ${esc(settings.biz)} · ${esc(fdate(today()))}</p><h2>Profile</h2>${kv(c)}${c.notes?`<p><b>Private notes:</b> ${esc(c.notes)}</p>`:''}
 <h2>Readings (${R.length})</h2>${R.map(r=>readingBody(r,true)).join('')||'<p>None</p>'}
 <h2>Payments</h2><table><tr><th>Date</th><th>For</th><th>Method</th><th>Status</th><th>Amount</th></tr>${P.map(p=>`<tr><td>${esc(fdate(p.date))}</td><td>${esc(p.service||'')}</td><td>${esc(p.method||'')}</td><td>${esc(p.status)}</td><td>${money(p.amount)}</td></tr>`).join('')}</table>
 <p><b>Total paid:</b> ${money(P.filter(p=>p.status==='Paid').reduce((s,p)=>s+Number(p.amount||0),0))} · <b>Pending:</b> ${money(P.filter(p=>p.status==='Pending').reduce((s,p)=>s+Number(p.amount||0),0))}</p>
 <h2>Appointments</h2><ul>${A.map(a=>`<li>${esc(fdate(a.date))} ${esc(ftime(a.time))} · ${esc(a.service||'')} · ${esc(a.status)}</li>`).join('')||'<li>None</li>'}</ul>`;
 const text=`${c.name} — client report\n${CF.map(([k,l,t])=>{let v=c[k];if(t==='multi')v=(v||[]).join(', ');return v&&v!==true?l+': '+v:''}).filter(Boolean).join('\n')}\n\nReadings:\n${R.map(r=>`${fdate(dstr(r.ts))}: ${r.question||'General'} -> ${cardsLine(r)}`).join('\n')}\n\nPayments:\n${P.map(p=>`${p.date} ${money(p.amount)} ${p.status}`).join('\n')}`;
 reportOv('Client report: '+c.name,html,text,`client-${c.name.replace(/\W+/g,'-')}.html`)}

/* ---------- APPOINTMENTS ---------- */
let aview='upcoming';
function apptRow(a,i=0){const c=cl(a.clientId)||{};const link=wa(c.phone,remindText(a));const past=ms(a.date+'T'+(a.time||'00:00'))<Date.now()-3600e3;
 return `<div class="li" style="animation-delay:${Math.min(i,10)*40}ms"><div><b>${esc(c.name||a.clientName||'Client')}</b> <span class="tag ${a.status==='Scheduled'?'sun':a.status==='Done'?'ok':''}">${esc(a.status)}</span>
 <div>${esc(fdate(a.date))}, ${esc(ftime(a.time))} · ${esc(a.dur||60)} min · ${esc(a.service||'')} · ${esc(a.pref||'')}${a.fee?' · '+money(a.fee):''}</div>${a.note?`<div class="m">${esc(a.note)}</div>`:''}</div>
 <div class="row">${a.status==='Scheduled'&&!past&&link?`<a class="btn sm" href="${link}" target="_blank" rel="noopener">WhatsApp reminder</a>`:''}${a.status==='Scheduled'?`<button class="btn sm ghost" data-ics="${esc(a.id)}">Calendar</button><button class="btn sm blue" data-done-appt="${esc(a.id)}">Done</button>`:''}
 <button class="btn sm ghost" data-edit-appt="${esc(a.id)}">Edit</button><button class="btn sm ghost" data-del-appt="${esc(a.id)}">Delete</button></div></div>`}
function appts(){const now=Date.now()-3600e3;const up=sortBy(D.appts.filter(a=>a.status==='Scheduled'&&ms(a.date+'T'+(a.time||'00:00'))>=now),a=>a.date+a.time);
 const past=sortBy(D.appts.filter(a=>!(a.status==='Scheduled'&&ms(a.date+'T'+(a.time||'00:00'))>=now)),a=>a.date+a.time,-1);
 const L=aview==='upcoming'?up:past;let lastD='';
 return `<div class="band"><div class="wrap"><div class="top"><div><h2>Appointments</h2><p>Send WhatsApp reminders or add sessions to your phone calendar with an alarm.</p></div><button class="btn blue" data-act="book">Book appointment</button></div>
 ${reqHTML()}${revHTML()}<div class="tabs">${[['upcoming','Upcoming ('+up.length+')'],['past','Past and other ('+past.length+')']].map(([k,l])=>`<button data-av="${k}" aria-selected="${k===aview}">${l}</button>`).join('')}</div>
 <div class="list">${L.map((a,i)=>{let h='';if(aview==='upcoming'&&a.date!==lastD){lastD=a.date;const dd=Math.round((ms(a.date)-ms(today()))/864e5);h=`<h3 style="margin:14px 0 2px">${dd===0?'Today':dd===1?'Tomorrow':esc(new Date(a.date+'T00:00').toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'}))}</h3>`}return h+apptRow(a,i)}).join('')||'<p class="empty">Nothing here yet.</p>'}</div></div></div>`}
AFTER.appts=()=>{$('.tabs').onclick=e=>{const b=e.target.closest('[data-av]');if(!b)return;aview=b.dataset.av;route(true)}};

/* ---------- PAYMENTS ---------- */
let pmonth='all',pstat='all',pkind='all';
function payTable(P){return `<div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Client / category</th><th>For</th><th>Method</th><th>Status</th><th class="num">Amount</th><th></th></tr></thead><tbody>${P.map((p,i)=>{const ex=p.kind==='Expense';return `<tr style="animation-delay:${Math.min(i,15)*25}ms"><td data-l="Date">${esc(fdate(p.date))}</td><td data-l="Who">${ex?`<span class="tag red">Expense</span> ${esc(p.category||'')}`:`<a href="#client-${esc(p.clientId)}" style="color:inherit">${esc(cl(p.clientId)?.name||p.clientName||'')}</a>`}</td><td data-l="For">${esc(ex?(p.note||''):(p.service||''))}</td><td data-l="Method">${esc(p.method||'')}</td>
 <td data-l="Status">${ex?'':`<span class="tag ${p.status==='Paid'?'ok':'red'}">${esc(p.status)}</span>`}</td><td data-l="Amount" class="num"><b style="${ex?'color:var(--red)':''}">${ex?'−':''}${money(p.amount)}</b></td><td data-l=""><div class="row" style="gap:6px;justify-content:flex-end">${p.status==='Pending'?`<button class="btn sm" data-paid="${esc(p.id)}">Paid</button>`:''}${ex?'':`<button class="btn sm ghost" data-inv="${esc(p.id)}">${p.status==='Paid'?'Receipt':'Invoice'}</button>`}<button class="btn sm ghost" data-edit-pay="${esc(p.id)}">Edit</button><button class="btn sm ghost" data-del-pay="${esc(p.id)}">Delete</button></div></td></tr>`}).join('')}</tbody></table></div>`}
function payments(){const now=new Date(),inc=INC().filter(p=>p.status==='Paid'),exp=EXP(),sum=a=>a.reduce((s,p)=>s+Number(p.amount||0),0);
 const mk=d=>d.getFullYear()+'-'+pad(d.getMonth()+1),cm=mk(now),cy=String(now.getFullYear());
 const months=[...Array(6)].map((_,i)=>{const d=new Date(now.getFullYear(),now.getMonth()-5+i,1);return{k:mk(d),l:d.toLocaleDateString('en-IN',{month:'short'})}});
 const mi=months.map(m=>sum(inc.filter(p=>(p.date||'').startsWith(m.k)))),me=months.map(m=>sum(exp.filter(p=>(p.date||'').startsWith(m.k)))),max=Math.max(1,...mi,...me);
 const allM=[...new Set(D.payments.map(p=>(p.date||'').slice(0,7)))].filter(Boolean).sort().reverse();
 const L=sortBy(D.payments.filter(p=>(pmonth==='all'||(p.date||'').startsWith(pmonth))&&(pstat==='all'||p.status===pstat)&&(pkind==='all'||(pkind==='Expense')===(p.kind==='Expense'))),p=>p.date,-1);
 const incM=sum(inc.filter(p=>(p.date||'').startsWith(cm))),expM=sum(exp.filter(p=>(p.date||'').startsWith(cm)));
 const incY=sum(inc.filter(p=>(p.date||'').startsWith(cy))),expY=sum(exp.filter(p=>(p.date||'').startsWith(cy)));
 return `<div class="band"><div class="wrap"><div class="top"><div><h2>Payments</h2><p>Income, expenses and dues in one ledger.</p></div><div class="row"><button class="btn ghost" id="csv">Export CSV</button><button class="btn ghost" data-act="exp">Add expense</button><button class="btn blue" data-act="pay">Add payment</button></div></div>
 <div class="stats" style="margin-bottom:0"><div class="stat"><b data-count="${incM}" data-money>0</b><span>Income this month</span></div><div class="stat"><b data-count="${expM}" data-money>0</b><span>Expenses this month</span></div><div class="stat"><b data-count="${incM-expM}" data-money style="color:${incM-expM<0?'var(--red)':'var(--good)'}">0</b><span>Profit this month</span></div><div class="stat"><b data-count="${sum(INC().filter(p=>p.status==='Pending'))}" data-money style="color:var(--red)">0</b><span>Pending from clients</span></div></div>
 <p class="hint" style="margin:12px 0 0">This year: income ${money(incY)} · expenses ${money(expY)} · profit <b>${money(incY-expY)}</b> · all-time income ${money(sum(inc))}</p>
 <div class="two" style="max-width:none;margin-top:20px"><div class="panel"><h3 style="margin-bottom:12px">Last 6 months</h3><div class="row hint" style="gap:14px;margin-bottom:8px"><span><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:var(--sky);vertical-align:-1px"></i> Income</span><span><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:var(--red);vertical-align:-1px"></i> Expenses</span></div>
  <div class="bars">${months.map((m,i)=>`<div class="bar"><span>${m.l}</span><span style="display:grid;gap:3px"><i style="width:${mi[i]/max*100}%;animation-delay:${i*80}ms"></i><i style="width:${me[i]/max*100}%;height:8px;background:var(--red);animation-delay:${i*80+40}ms"></i></span><span class="num">${money(mi[i]-me[i])}</span></div>`).join('')}</div><p class="hint" style="margin:8px 0 0">Right column: profit for the month.</p></div>
 <div class="panel"><h3 style="margin-bottom:10px">Pending</h3>${pendingList()}</div></div>
 <div class="row" style="margin:24px 0 12px"><select class="inp" id="pk" style="width:auto" aria-label="Type">${[['all','Income and expenses'],['Income','Income only'],['Expense','Expenses only']].map(([v,l])=>`<option value="${v}" ${v===pkind?'selected':''}>${l}</option>`).join('')}</select><select class="inp" id="pm" style="width:auto" aria-label="Month"><option value="all">All months</option>${allM.map(m=>`<option value="${m}" ${m===pmonth?'selected':''}>${new Date(m+'-01T00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</option>`).join('')}</select>
 <select class="inp" id="ps" style="width:auto" aria-label="Status">${[['all','Any status'],['Paid','Paid'],['Pending','Pending']].map(([v,l])=>`<option value="${v}" ${v===pstat?'selected':''}>${l}</option>`).join('')}</select><span class="hint">${L.length} entries</span></div>
 ${L.length?payTable(L):'<p class="empty">No entries yet. Payments are added automatically when you save a reading with a fee.</p>'}</div></div>`}
AFTER.payments=()=>{countUp();$('#pm').onchange=e=>{pmonth=e.target.value;route(true)};$('#ps').onchange=e=>{pstat=e.target.value;route(true)};$('#pk').onchange=e=>{pkind=e.target.value;route(true)};
 $('#csv').onclick=async()=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const rows=[['Date','Type','Client or category','For','Method','Status','Amount','Note'],...sortBy(D.payments,p=>p.date).map(p=>[p.date,p.kind==='Expense'?'Expense':'Income',p.kind==='Expense'?p.category:(cl(p.clientId)?.name||p.clientName),p.service,p.method,p.status,(p.kind==='Expense'?-1:1)*Number(p.amount||0),p.note])];
  if(await save('payments-'+today()+'.csv',rows.map(r=>r.map(q).join(',')).join('\n')))toast('CSV saved.')}};

/* ---------- SHUB AI ---------- */
let chat=[];try{chat=JSON.parse(localStorage.getItem('shub-chat')||'[]')}catch{}
const saveChat=()=>{try{localStorage.setItem('shub-chat',JSON.stringify(chat.slice(-40)))}catch{}};
const SUGG=['Who do I have sessions with this week?','How much did I earn this month, and who still owes me?','What does The Tower mean next to The Star?','Help me prepare for my next client','Write a kind WhatsApp message for a client whose reading was hard','Suggest a spread for someone choosing between two jobs'];
function ai(){return `<div class="band"><div class="wrap"><div class="top"><div><h2>Shub AI</h2><p>Your tarot assistant. Ask about cards and spreads, or about your clients, sessions and payments.</p></div><button class="btn ghost sm" id="clearchat">Clear chat</button></div>
 <div class="chat"><div class="msgs" id="msgs"></div><div><div class="sugg" id="sugg"></div><form class="cin" id="cin"><textarea class="inp" id="cmsg" placeholder="Ask Shub AI anything..." rows="1" aria-label="Message"></textarea><button class="btn red" type="submit">Send</button></form></div></div></div></div>`}
function renderChat(live,status){const m=$('#msgs');if(!m)return;
 m.innerHTML=(chat.length?'':`<div class="msg a"><p>Hello ${esc(settings.reader)}! I am Shub AI. I know all 78 cards, Waite's book, and I can look up your clients, sessions and payments. How can I help today?</p></div>`)+chat.map(x=>`<div class="msg ${x.role==='user'?'u':'a'}">${x.role==='user'?`<p style="white-space:pre-wrap">${esc(x.content)}</p>`:md(x.content)}</div>`).join('')+(live!=null?`<div class="msg a">${status?`<p class="tool">${esc(status)}</p>`:''}${live?md(live):'<span class="dots"><i></i><i></i><i></i></span>'}</div>`:'');
 m.scrollTop=m.scrollHeight;$('#sugg').innerHTML=chat.length?'':SUGG.map(s=>`<button class="chip" type="button">${esc(s)}</button>`).join('')}
const brief=c=>({id:c.id,name:c.name,phone:c.phone||'',city:c.city||'',zodiac:zodiac(c.dob),tags:c.tags||[],readings:D.readings.filter(r=>r.clientId===c.id).length});
let toolStatus='';
const TOOLS=[
 {name:'find_clients',description:'Search the reader\'s clients by name, phone, city, tag or notes. Empty query lists recent clients.',inputSchema:{type:'object',properties:{query:{type:'string'}}},execute:({query=''})=>{toolStatus='Looking through your clients...';const q=query.toLowerCase();return D.clients.filter(c=>!q||JSON.stringify(c).toLowerCase().includes(q)).slice(0,25).map(brief)}},
 {name:'get_client',description:'Full profile of one client by id, with recent readings, payments and appointments.',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']},execute:({id})=>{toolStatus='Opening the client file...';const c=cl(id);if(!c)throw new Error('No client with that id');
  return{profile:{...c,zodiac:zodiac(c.dob),birthCards:bcards(c.dob).map(i=>byId[i].name),yearCard:c.dob?byId[bcards(c.dob,new Date().getFullYear())[0]].name:''},readings:sortBy(D.readings.filter(r=>r.clientId===id),r=>r.ts,-1).slice(0,6).map(r=>({date:dstr(r.ts),question:r.question,spread:SP[r.spread]?.n,cards:cardsLine(r),notes:r.notes,interpretation:((r.msgs||[]).find(m=>m.role==='assistant')||{}).content?.slice(0,700)})),
   payments:D.payments.filter(p=>p.clientId===id).map(p=>({date:p.date,amount:p.amount,status:p.status,service:p.service})),appointments:D.appts.filter(a=>a.clientId===id).map(a=>({date:a.date,time:a.time,status:a.status,service:a.service}))}}},
 {name:'list_appointments',description:'Appointments between two dates (YYYY-MM-DD). Defaults: today to 14 days ahead.',inputSchema:{type:'object',properties:{from:{type:'string'},to:{type:'string'}}},execute:({from,to})=>{toolStatus='Checking your calendar...';const f=from||today(),t=to||new Date(Date.now()+14*864e5).toISOString().slice(0,10);
  return sortBy(D.appts.filter(a=>a.date>=f&&a.date<=t),a=>a.date+a.time).map(a=>({date:a.date,time:a.time,client:cl(a.clientId)?.name||a.clientName,clientId:a.clientId,service:a.service,format:a.pref,status:a.status,fee:a.fee}))}},
 {name:'payments_summary',description:'Earnings and dues. Optional month as YYYY-MM.',inputSchema:{type:'object',properties:{month:{type:'string'}}},execute:({month})=>{toolStatus='Adding up the accounts...';const P=D.payments.filter(p=>!month||(p.date||'').startsWith(month)),s=a=>a.reduce((x,p)=>x+Number(p.amount||0),0);
  const by={};INC().filter(p=>p.status==='Paid').forEach(p=>{const k=(p.date||'').slice(0,7);by[k]=(by[k]||0)+Number(p.amount||0)});
  const E=P.filter(p=>p.kind==='Expense');P.splice(0,P.length,...P.filter(p=>p.kind!=='Expense'));return{currency:settings.cur,period:month||'all time',expenses:s(E),expensesByCategory:E.reduce((o,p)=>(o[p.category||'Other']=(o[p.category||'Other']||0)+Number(p.amount||0),o),{}),paid:s(P.filter(p=>p.status==='Paid')),pending:s(P.filter(p=>p.status==='Pending')),count:P.length,pendingList:P.filter(p=>p.status==='Pending').map(p=>({client:cl(p.clientId)?.name||p.clientName,amount:p.amount,date:p.date})),paidByMonth:by}}},
 {name:'card_info',description:'All stored meanings for one tarot card (modern, love, career, advice, Waite, astrology, yes/no). Use the card name.',inputSchema:{type:'object',properties:{name:{type:'string'}},required:['name']},execute:({name})=>{toolStatus='Reading the card notes...';const n=name.toLowerCase().replace(/^the /,'');const c=C.find(x=>x.name.toLowerCase().replace(/^the /,'')===n)||C.find(x=>x.name.toLowerCase().includes(n));if(!c)throw new Error('Card not found');const{id,...r}=c;return r}}
];
function chatSystem(){return `You are Shub AI, the personal assistant of ${settings.reader}, a professional tarot reader who runs "${settings.biz}". Today is ${new Date().toDateString()} (${today()}). Currency: ${settings.cur}.
You help her with: tarot card meanings and combinations (Rider-Waite tradition, A. E. Waite's Pictorial Key, modern readings, Golden Dawn astrology and numerology), choosing spreads, interpreting readings, preparing for clients, writing kind messages to clients, and running her practice (clients, appointments, payments).
Use the tools to look up her real data whenever a question touches clients, sessions or money; never invent records. Use card_info for exact stored meanings when useful.
Write in clear, warm English. Be concise unless asked for detail. Use "## " headings and "- " bullets only when they help.
Ethics: no frightening predictions; tarot is guidance and the client has free will; refer health, legal or major financial questions to professionals; keep client information confidential.
How she reads reversed cards: ${REVM.find(x=>x[0]===revMode())[1]}.
${Object.keys(NOTES).length?'Her personal card notes (prefer these): '+Object.entries(NOTES).slice(0,40).map(([k,v])=>byId[k].name+': '+v).join(' | '):''}
Studio summary: ${D.clients.length} clients, ${D.readings.length} saved readings, ${D.appts.filter(a=>a.status==='Scheduled').length} scheduled sessions.`}
AFTER.ai=()=>{renderChat();const f=$('#cin'),ta=$('#cmsg');
 ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();f.requestSubmit()}});
 ta.addEventListener('input',()=>{ta.style.height='auto';ta.style.height=Math.min(140,ta.scrollHeight)+'px'});
 $('#sugg').onclick=e=>{const b=e.target.closest('.chip');if(b){ta.value=b.textContent;f.requestSubmit()}};
 $('#clearchat').onclick=()=>{chat=[];saveChat();renderChat()};
 f.onsubmit=async e=>{e.preventDefault();const q=ta.value.trim();if(!q||busy)return;ta.value='';ta.style.height='';chat.push({role:'user',content:q});renderChat('');
  const sample=await use('sample');if(!sample){chat.push({role:'assistant',content:'I can only answer when this page is opened in Claude while signed in.'});renderChat();return}
  busy=true;toolStatus='';const btn=$('button[type=submit]',f);btn.disabled=true;
  const msgs=[{role:'user',content:chatSystem()+'\n\n(Start of conversation.)'},{role:'assistant',content:'Understood. I am ready to help.'},...chat.slice(-20)];
  try{const r=await sample(msgs,{modelTier:'default',cache:false,tools:TOOLS,onText:({text})=>renderChat(text,toolStatus)});chat.push({role:'assistant',content:r.text||'(no answer)'})}
  catch(err){chat.push({role:'assistant',content:err&&err.code==='not_granted'?'I need permission to use AI. Send the message again and choose Allow.':err&&err.code==='rate_limited'?'Too many requests right now. Please wait a moment and try again.':'Sorry, something went wrong. Please try again.'})}
  finally{busy=false;btn.disabled=false;saveChat();renderChat()}}};

/* ---------- CARDS ---------- */
let gg='All';
function cards(){return `<div class="band"><div class="wrap"><div class="top"><div><h2>The 78 cards</h2><p>Original 1909 Rider-Waite-Smith art. Tap a card for every meaning.</p></div></div>
 <div class="row"><input class="inp" id="gq" type="search" placeholder="Search a card or a meaning: love, money, Tower..." style="flex:1 1 260px" aria-label="Search cards"></div>
 <div class="chips" id="gch" style="margin-top:12px">${['All','Major','Wands','Cups','Swords','Pentacles'].map(x=>`<button class="chip" data-g="${x}" aria-pressed="${x===gg}">${x}</button>`).join('')}</div>
 <div class="ggrid" id="ggrid"></div></div></div>`}
function renderGrid(){const q=($('#gq')?.value||'').toLowerCase().trim();
 const L=C.filter(c=>(gg==='All'||(gg==='Major'?c.arc==='major':c.suit===gg))&&(!q||[c.name,c.up,c.rev,c.love,c.career,c.w.up].join(' ').toLowerCase().includes(q)));
 $('#ggrid').innerHTML=L.map((c,i)=>`<button class="gi" data-card="${c.id}" style="animation-delay:${Math.min(i,20)*25}ms">${cardHTML(c,{cls:'tz'})}<b>${esc(c.name)}</b><small>${esc(c.up)}</small></button>`).join('')||'<p class="empty">No card matches.</p>'}
AFTER.cards=()=>{renderGrid();$('#gq').oninput=renderGrid;$('#gch').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;gg=b.dataset.g;$$('#gch .chip').forEach(x=>x.setAttribute('aria-pressed',x.dataset.g===gg));renderGrid()}};
function openCard(id){const c=byId[id];
 openOv(c.name,`<div class="det"><div id="bigc">${cardHTML(c)}</div><div>
 <div class="facts"><span class="tag sun">${c.arc==='major'?'Major Arcana '+esc(c.top||c.num):esc(c.suit)}</span><span class="tag">Element: ${esc(c.el)}</span><span class="tag">${esc(c.astro)}</span><span class="tag">Yes/No: ${esc(c.yn)}</span>${stageOf(c)?`<span class="tag">Journey: ${esc(stageOf(c).k)}</span>`:''}</div>${stageOf(c)?`<p class="hint" style="margin:0 0 8px">${esc(stageOf(c).t)}</p>`:''}
 <p><b>Upright:</b> ${esc(c.up)}</p><p><b>Reversed:</b> ${esc(c.rev)}</p><p><b>Love:</b> ${esc(c.love)}</p><p><b>Feelings (how they feel):</b> ${esc(c.feel)}</p><p><b>Career:</b> ${esc(c.career)}</p><p><b>Money:</b> ${esc(c.money)}</p>${c.spirit?`<p><b>Spiritual:</b> ${esc(c.spirit)}</p>`:''}${c.person?`<p><b>As a person:</b> ${esc(c.person)}</p>`:''}<p><b>Advice:</b> ${esc(c.advice)}</p><p><b>Timing:</b> ${esc(timingOf(c).t)}</p>
 <label class="f" style="margin:12px 0"><span>My own notes on this card (used in analysis and by the AI)</span><textarea class="inp" id="cnote" placeholder="What this card means in your practice, what it has meant for clients...">${esc(NOTES[c.id]||'')}</textarea></label><div class="row"><button class="btn sm blue" id="cnote-s">Save note</button><span class="hint" id="cnote-h"></span></div>
 ${mirrorHTML(c)}
 <details style="margin:10px 0"><summary>Read the picture with the client</summary><ul style="margin:6px 0;padding-left:20px">${PICQ.map(q=>`<li>${esc(q)}</li>`).join('')}</ul></details>
 <div class="waite"><p><b>A. E. Waite, The Pictorial Key to the Tarot (1910)</b></p><p><i>${esc(c.w.pic)}</i></p><p><b>Upright:</b> ${esc(c.w.up)}</p><p><b>Reversed:</b> ${esc(c.w.rev)}</p>${c.w.extra?`<p><b>Additional meanings:</b> ${esc(c.w.extra)}</p>`:''}</div>
 <div class="row" style="margin-top:12px"><button class="btn" id="addc">Add to reading</button><button class="btn ghost" id="addr">Add reversed</button></div></div></div>`,true);
 $('#bigc').classList.add('tz');
 const add=rev=>{if(S.slots.some(s=>s&&s.id===id)){toast('This card is already in the reading.');return}const i=S.slots.findIndex(s=>!s);if(i<0){toast('The spread is full. Clear a place first.');return}
  S.slots[i]={id,rev,open:true};closeOv();go('reading');toast(c.name+' placed in '+SP[S.spread].p[i])};
 $('#addc').onclick=()=>add(false);$('#addr').onclick=()=>add(true);
 $('#cnote-s').onclick=async()=>{try{await saveNote(id,$('#cnote').value.trim());$('#cnote-h').textContent='Saved.';toast('Note saved.')}catch{toast('Could not save the note.')}}}

/* ---------- LIBRARY ---------- */
function library(){const g=G,L=(a)=>`<ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
 return `<div class="band"><div class="wrap"><div class="top"><div><h2>Library</h2><p>The essentials from A. E. Waite's Pictorial Key to the Tarot, plus practical know-how for professional readers.</p></div></div>
 <div class="gy">
 <div class="panel full"><h3>My pairs book</h3><p class="hint" style="margin-top:0">Your own book of card combinations. It grows with every reading.</p><div id="pbook">${pairsBookHTML()}</div></div>
 <div class="panel"><h3>How to read a spread</h3>${L(g.read)}</div>
 <div class="panel"><h3>Spreads</h3><table><tbody>${g.spreads.map(([a,b])=>`<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>
 <div class="panel"><h3>Numbers and court cards</h3><table><tbody>${g.num.map(([a,b])=>`<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>
 <div class="panel"><h3>Suits and elements</h3><table><tbody>${g.suits.map(([a,b,c])=>`<tr><td>${esc(a)}<br><span class="hint">${esc(b)}</span></td><td>${esc(c)}</td></tr>`).join('')}</tbody></table>
  <h3 style="margin-top:16px">Yes or no</h3><p>${esc(g.yesno)}</p></div>
 <div class="panel"><h3>Waite: when cards repeat in a spread</h3><p class="hint">Upright</p><table><tbody>${g.recur.up.map(x=>`<tr><td style="white-space:normal;font-weight:400">${esc(x)}</td></tr>`).join('')}</tbody></table><p class="hint" style="margin-top:12px">Reversed</p><table><tbody>${g.recur.rv.map(x=>`<tr><td style="white-space:normal;font-weight:400">${esc(x)}</td></tr>`).join('')}</tbody></table></div>
 <div class="panel"><h3>Ethics and good practice</h3>${L(g.ethics)}<h3 style="margin-top:16px">Intake questions to ask</h3>${L(g.intake)}<p class="hint">All of these are fields in each client's profile.</p></div>
 <div class="panel"><h3>The Fool's journey: three rows of seven</h3><p>A popular modern way to see the Major Arcana, made well known by Rachel Pollack: the Fool (0) is the traveller, and the other 21 cards form three rows of seven, three stages of a life.</p>${JOURNEY.map(j=>`<p><b>${esc(j.k)}</b> <span class="hint">${esc(j.r)}</span><br>${esc(j.t)}</p>`).join('')}<p class="hint">Cards in the same column (Magician, Strength, Devil...) mirror each other across the stages. In a reading, see which stage the Major cards come from.</p></div>
 <div class="panel"><h3>Choosing how to read reversals</h3><p>Leading teachers agree on one thing: pick a single approach and use it every time, otherwise reversed cards feel muddled. Your choice (Home, Settings) is applied across the analysis and the AI.</p><ul style="margin:6px 0;padding-left:20px">${REVM.map(([k,l])=>`<li>${esc(l)}${k===revMode()?' <span class="tag sun">your choice</span>':''}</li>`).join('')}</ul><p class="hint">Mary K. Greer's Complete Book of Tarot Reversals explores twelve such approaches in depth.</p></div>
 <div class="panel"><h3>Timing with the cards</h3><p>Golden Dawn astrology gives every card a time: the pip cards 2 to 10 each rule a ten-day decan of the zodiac, Major cards rule a sign (a month) or a planet (a weekday), and Aces rule a season. Court cards usually describe people, not dates.</p><p>For a timing question, add one "When?" card and read its timing. Every card's page and the spread analysis show these windows. Treat them as likely windows, not promises: choices change the future.</p></div>
 <div class="panel"><h3>Becoming more accurate</h3><ul style="margin:6px 0;padding-left:20px"><li>Record what actually happened after a few weeks (Outcome button on each reading). The Home page shows your hit rate by spread.</li><li>Write your own notes on cards as you learn what they mean in your practice. The analysis and the AI use them first.</li><li>Choose a focus (love, feelings, career, money...) before reading so each card is read through the right lens.</li><li>Ask clear, open questions; vague questions give vague answers.</li><li>Read the whole spread before single cards, and check the client's history: returning cards are lessons in progress.</li><li>Stay objective with friends and family; when you are emotionally involved, ask another reader.</li></ul></div>
 <div class="panel"><h3>Mirror cards: the seven columns</h3><p class="hint" style="margin-top:0">Stack the three rows and each column links one card from every stage.</p><table><tbody>${COL7.map(c=>`<tr><td>${esc(c.slice(0,3).map(n=>byId['m'+n].name.replace('The ','')).join(' · '))}</td><td><b>${esc(c[3])}</b>: ${esc(c[4])}</td></tr>`).join('')}</tbody></table>
  <h3 style="margin-top:16px">Major Arcana pairs</h3><ul style="margin:6px 0;padding-left:20px">${MPAIRS.map(p=>`<li><b>${esc(byId['m'+p[0]].name)} + ${esc(byId['m'+p[1]].name)}</b>: ${esc(p[2])}.</li>`).join('')}</ul></div>
 <div class="panel"><h3>Reading the pictures</h3><p>The Rider-Waite-Smith deck was the first to put a full scene on every card, so each card can be read like a story. Ask the client to describe what they see before you explain the meaning; their words often reveal what the card means for them.</p><ul style="margin:6px 0;padding-left:20px">${PICQ.map(q=>`<li>${esc(q)}</li>`).join('')}</ul><p class="hint">Every card's detail page has these questions and Waite's own description of the picture.</p></div>
 <div class="panel full"><h3>One number, four worlds</h3><p class="hint" style="margin-top:0">The same number across the four suits shows how one idea plays out in action (Wands), feelings (Cups), thoughts (Swords) and the material world (Pentacles).</p><div class="scroll"><table class="stack"><thead><tr><th>Number</th><th>Wands (Fire)</th><th>Cups (Water)</th><th>Swords (Air)</th><th>Pentacles (Earth)</th></tr></thead><tbody>${G.num.map((n,i)=>`<tr><td data-l="Number">${esc(n[0])}</td>${['Wands','Cups','Swords','Pentacles'].map(s=>{const c=C.find(x=>x.suit===s&&x.num===i+1);return `<td data-l="${s}"><button class="pc" data-card="${c.id}" style="width:34px;float:left;margin-right:8px" aria-label="${esc(c.name)}"><img src="${img(c.id)}" alt=""></button>${esc(c.up.split(',').slice(0,2).join(','))}</td>`}).join('')}</tr>`).join('')}</tbody></table></div></div>
 <div class="panel"><h3>Reading with the moon</h3><table><tbody>${MOON.map(([a,b])=>`<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table><p class="hint">Today: ${esc(MOON[moonNow().i][0])}.</p></div>
 <div class="panel"><h3>Birth cards and year cards</h3><p>Add the month, day and year of birth as numbers (12 + 8 + 1994 = 2014), then add the digits (2+0+1+4 = 7). Reduce until the number is 22 or lower: that Major Arcana is the birth card (22 is The Fool). If it has two digits, add them again for a second card (19 gives The Sun, then 10 Wheel of Fortune, then 1 The Magician).</p><p>The year card uses the current year instead of the birth year and shows the theme of the client's year. Both appear automatically in every client profile with a date of birth.</p>
  <h3 style="margin-top:14px">Choosing a significator (Waite)</h3><p>Waite picks a court card to stand for the client: Wands for very fair people, Cups for light-brown hair and grey or blue eyes, Swords for hazel or grey eyes and dark-brown hair, Pentacles for very dark hair and eyes. He adds that temperament can override looks: an energetic dark person may suit Swords, a lethargic fair person Cups.</p></div>
 ${g.methods.map(m=>`<div class="panel full"><details><summary style="font-family:Cinzel,serif;font-size:19px">${esc(m.t)}</summary>${m.p.map(p=>`<p>${esc(p)}</p>`).join('')}</details></div>`).join('')}
 </div><p class="hint" style="margin-top:20px">Waite's texts and the 1909 card images are in the public domain. Modern meanings, love, career and advice notes are written for this studio.</p></div></div>`}




/* ---------- accuracy tools ---------- */
const SIGNS={Aries:['03-21','04-19'],Taurus:['04-20','05-20'],Gemini:['05-21','06-20'],Cancer:['06-21','07-22'],Leo:['07-23','08-22'],Virgo:['08-23','09-22'],Libra:['09-23','10-22'],Scorpio:['10-23','11-21'],Sagittarius:['11-22','12-21'],Capricorn:['12-22','01-19'],Aquarius:['01-20','02-18'],Pisces:['02-19','03-20']};
const DEC={Aries:[['03-21','03-30'],['03-31','04-09'],['04-10','04-19']],Taurus:[['04-20','04-29'],['04-30','05-09'],['05-10','05-20']],Gemini:[['05-21','05-30'],['05-31','06-09'],['06-10','06-20']],Cancer:[['06-21','07-01'],['07-02','07-11'],['07-12','07-22']],Leo:[['07-23','08-01'],['08-02','08-11'],['08-12','08-22']],Virgo:[['08-23','09-01'],['09-02','09-11'],['09-12','09-22']],Libra:[['09-23','10-02'],['10-03','10-12'],['10-13','10-22']],Scorpio:[['10-23','11-01'],['11-02','11-11'],['11-12','11-21']],Sagittarius:[['11-22','12-01'],['12-02','12-11'],['12-12','12-21']],Capricorn:[['12-22','12-31'],['01-01','01-10'],['01-11','01-19']],Aquarius:[['01-20','01-29'],['01-30','02-08'],['02-09','02-18']],Pisces:[['02-19','02-28'],['03-01','03-10'],['03-11','03-20']]};
const PLANDAY={Sun:'Sundays',Moon:'Mondays',Mars:'Tuesdays',Mercury:'Wednesdays',Jupiter:'Thursdays',Venus:'Fridays',Saturn:'Saturdays'};
const ACESEASON={Wands:'summer',Cups:'autumn',Swords:'spring',Pentacles:'winter'};
function nextRange([a,b]){const now=new Date(),y=now.getFullYear(),mk=(yy,s)=>new Date(yy+'-'+s+'T00:00');let s=mk(y,a),e=mk(a>b?y+1:y,b);if(e<new Date(today()+'T00:00')){s=mk(y+1,a);e=mk(a>b?y+2:y+1,b)}const f=d=>d.toLocaleDateString('en-IN',{day:'numeric',month:'short'});return `${f(s)} to ${f(e)} ${e.getFullYear()}`}
function timingOf(c){if(c.arc==='minor'){if(c.num===1)return{t:`Ace: the season of ${ACESEASON[c.suit]} (Golden Dawn)`,short:ACESEASON[c.suit]};if(c.num>10)return{t:'Court card: points to a person more than a date; let other cards give the timing',short:''};
  const m=c.astro.match(/^(\w+) in (\w+)$/);if(m){const r=DEC[m[2]][(c.num-2)%3];return{t:`${m[1]} in ${m[2]} decan: around ${nextRange(r)}`,short:nextRange(r)}}}
 const a=c.astro;if(SIGNS[a])return{t:`Sun in ${a}: around ${nextRange(SIGNS[a])}`,short:nextRange(SIGNS[a])};if(PLANDAY[a])return{t:`${a} card: ${PLANDAY[a]} are favoured`,short:PLANDAY[a]};return{t:'Elemental card: no fixed timing',short:''}}
function rshuffle(a){a=a.slice();const r=new Uint32Array(a.length);(window.crypto||{getRandomValues:x=>x.map(()=>Math.random()*4294967296)}).getRandomValues(r);for(let k=a.length-1;k>0;k--){const j=r[k]%(k+1);[a[k],a[j]]=[a[j],a[k]]}return a}
const FOCUS=[['general','General'],['love','Love'],['feel','Feelings (how they feel)'],['career','Career'],['money','Money'],['spirit','Spiritual'],['person','A person']];
function focusText(c,rev,f){if(!f||f==='general')return null;if(rev&&revMode()!=='none')return{l:FOCUS.find(x=>x[0]===f)[1]+' (reversed)',t:`${revPhrase()} ${(f==='love'?c.love:f==='feel'?c.feel:f==='career'?c.career:f==='money'?c.money:f==='spirit'?(c.spirit||c.advice):(c.person||'events more than a person'))}`};
 const v=f==='love'?c.love:f==='feel'?c.feel:f==='career'?c.career:f==='money'?c.money:f==='spirit'?(c.spirit||c.advice):(c.person||'this card describes events more than a person');return{l:FOCUS.find(x=>x[0]===f)[1],t:v}}
const REVM=[['blocked','Blocked or delayed energy'],['inner','Energy turned inward, private or unconscious'],['opposite','The opposite of the upright meaning'],['excess','Too much or too little of the upright energy'],['none','I do not read reversals']];
const revMode=()=>settings.revMode||'blocked';
const revPhrase=()=>({blocked:'Blocked or delayed:',inner:'Turned inward:',opposite:'The reverse of:',excess:'Too much or too little of:',none:''}[revMode()]);
let NOTES={};
function loadNotesLocal(){try{NOTES=JSON.parse(localStorage.getItem('shubra-notes')||'{}')}catch{}}
async function saveNote(id,txt){NOTES={...NOTES,[id]:txt};if(!txt)delete NOTES[id];if(db)await db.doc('data/users/'+uid+'/cardnotes').set(strip(NOTES));else{try{localStorage.setItem('shubra-notes',JSON.stringify(NOTES))}catch{}markDirty('meta')}}
const OUTC=['Came true','Partly true','Did not happen','Too early to tell'];
function recordOutcome(r){formOv('Outcome of this reading',[['outcome','What happened?','select',['',...OUTC]],['outDate','Checked on','date'],['outNote','Notes: what actually happened, what you would read differently now','textarea']],{outDate:today(),...r},async v=>{await put('readings',{...r,...v});toast('Outcome saved.')})}
function accuracyHTML(){const E=D.readings.filter(r=>r.outcome&&r.outcome!=='Too early to tell');const due=D.readings.filter(r=>!r.outcome&&r.ts<Date.now()-30*864e5).length;
 if(!E.length)return `<p class="empty" style="padding:6px 0">No outcomes recorded yet. Open a client's reading after a few weeks and tap “Outcome” to note what happened.${due?` ${due} reading${due>1?'s are':' is'} older than a month.`:''}</p>`;
 const hit=E.filter(r=>r.outcome==='Came true').length,part=E.filter(r=>r.outcome==='Partly true').length,score=Math.round((hit+part*.5)/E.length*100);
 const bySp={};E.forEach(r=>{const k=SP[r.spread]?.n||r.spread;(bySp[k]=bySp[k]||[]).push(r)});
 return `<div class="row" style="align-items:baseline"><b style="font-family:Cinzel,serif;font-size:34px">${score}%</b><span class="hint">accuracy across ${E.length} checked reading${E.length>1?'s':''} (${hit} true, ${part} partly)</span></div>
 <div class="bars" style="margin-top:10px">${Object.entries(bySp).map(([k,a])=>{const s=Math.round(a.reduce((x,r)=>x+(r.outcome==='Came true'?1:r.outcome==='Partly true'?.5:0),0)/a.length*100);return `<div class="bar" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 44px"><span style="font-size:14px">${esc(k)}</span><span><i style="width:${s}%"></i></span><span class="num">${s}%</span></div>`}).join('')}</div>${due?`<p class="hint" style="margin:8px 0 0">${due} older reading${due>1?'s':''} still without an outcome.</p>`:''}`}

/* ---------- spread insights ---------- */
const POSG={Message:'the main message for today',Past:'what shaped this situation',Present:'where things stand right now',Future:'where things are heading if nothing changes',
 Situation:'what is really happening',Action:'what to do about it',Outcome:'the likely result',Mind:'thoughts and mental state',Body:'physical life, health habits and practical matters',Spirit:'inner self, faith and purpose',
 You:'the client in this situation','Partner':'the other person','The relationship now':'the bond as it is today',Obstacle:'what stands in the way','What comes next':'the next chapter',
 'Current position':'where the client stands now',Strengths:'what is working in their favour',Advice:'the best approach',
 'Path A':'how option A unfolds','Path A outcome':'where option A leads','Path B':'how option B unfolds','Path B outcome':'where option B leads',
 'Covers: present':'the atmosphere around the question','Crosses: obstacle':'the nature of the obstacle','Crowns: best outcome':'the aim, and the best that can be achieved','Beneath: foundation':'the basis of the matter, already real','Behind: recent past':'the influence that is passing away','Before: near future':'what is coming into action soon',
 Self:'the client\'s own attitude',Environment:'family, friends and surroundings','Hopes and fears':'what they hope for or fear','Final outcome':'where it all culminates',
 'Hidden influences':'what is not being seen','Others around you':'how other people affect this',Them:'the other person','How you see them':'the client\'s view of the other person','How they see you':'how the other person sees the client','What connects you':'the bond between them','Where it is going':'the direction of the relationship'};
['January','February','March','April','May','June','July','August','September','October','November','December'].forEach(m=>POSG[m]='the theme for '+m);
['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].forEach(d=>POSG[d]='the energy of '+d);
const HOUSES=['1st house: self and image','2nd house: money and values','3rd house: communication and siblings','4th house: home and family','5th house: love, creativity, children','6th house: work and health routines','7th house: partners and contracts','8th house: shared money and transformation','9th house: travel, study, beliefs','10th house: career and reputation','11th house: friends and hopes','12th house: the hidden and the spiritual'];
HOUSES.forEach(h=>POSG[h]=h.split(': ')[1]);
Object.assign(SP,{
 horseshoe:{n:'7 cards: Horseshoe',p:['Past','Present','Hidden influences','Obstacle','Others around you','Advice','Outcome']},
 relation:{n:'6 cards: Relationship mirror',p:['You','Them','How you see them','How they see you','What connects you','Where it is going']},
 week:{n:'7 cards: Week ahead',p:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']},
 houses:{n:'12 cards: Astrological houses',p:HOUSES}
});
const VAL={Yes:1,Maybe:0,No:-1};
const NUMIDX={Ace:0,Two:1,Three:2,Four:3,Five:4,Six:5,Seven:6,Eight:7,Nine:8,Ten:9,Page:10,Knight:11,Queen:12,King:13};
const val=(c,rev)=>{const v=VAL[c.yn];return rev?(v>0?-.5:v<0?.3:-.3):v};
const elRel=(a,b)=>{if(a===b)return['same','strengthen each other strongly (same element)'];const s=[a,b].sort().join('+');
 if(s==='Air+Fire'||s==='Earth+Water')return['friendly','support and strengthen each other'];if(s==='Fire+Water'||s==='Air+Earth')return['contrary','weaken each other; expect tension or cancelled-out energy'];return['neutral','sit side by side without much effect on each other']};
const kw=(c,rev)=>(rev?c.rev:c.up).split(',')[0].trim();
const ELMISS={Fire:'no Fire: drive, passion or motivation may be low; energy needs to be sparked',Water:'no Water: feelings may be ignored or not spoken about',Air:'no Air: little clear thinking, planning or honest conversation so far',Earth:'no Earth: the practical side (money, time, body, steps) is not yet grounded'};
const ELDOM={Fire:'Fire leads: action, ambition, energy and career drive',Water:'Water leads: emotions, love, relationships and intuition',Air:'Air leads: thoughts, decisions, communication and some stress',Earth:'Earth leads: money, work, home, health and practical results'};
const TIMING={Wands:'days to a few weeks (fast)',Cups:'weeks to a few months',Swords:'days, often sudden',Pentacles:'months to years (slow and steady)'};
const PLURAL={Ace:'Aces',Two:'Twos',Three:'Threes',Four:'Fours',Five:'Fives',Six:'Sixes',Seven:'Sevens',Eight:'Eights',Nine:'Nines',Ten:'Tens',Page:'Pages',Knight:'Knights',Queen:'Queens',King:'Kings'};
function recurText(rank,n,rev){if(n<2)return'';const line=(rev?G.recur.rv:G.recur.up).find(x=>x.startsWith('4 '+PLURAL[rank]));if(!line)return'';
 const m=line.split(';').map(s=>s.trim().replace(/\.$/,'')).find(s=>s.startsWith(Math.min(n,4)+' '));return m?m.split('= ')[1]:''}
const red=x=>String(x).split('').reduce((s,c)=>s+ +c,0);
function quint(open){let n=0;open.forEach(o=>{if(o.c.arc==='major')n+=o.c.num;else if(o.c.num<=10)n+=o.c.num});if(!n)return[];while(n>22)n=red(n);const out=[n===22?0:n];while(n>9){n=red(n);out.push(n)}return[...new Set(out)].map(x=>'m'+x)}
let A_focus='general';
function analyse(st){const ps=SP[st.spread].p;const noRev=revMode()==='none';const open=st.slots.map((s,i)=>s&&s.open!==false?{s,c:byId[s.id],p:ps[i],i,rev:!noRev&&!!s.rev}:null).filter(Boolean);A_focus=st.focus;
 if(!open.length)return null;const A={open,n:open.length};
 A.maj=open.filter(o=>o.c.arc==='major').length;A.rev=open.filter(o=>o.rev).length;
 A.els={Fire:0,Water:0,Air:0,Earth:0};open.forEach(o=>A.els[o.c.el]++);
 A.suits={};open.forEach(o=>{if(o.c.suit)A.suits[o.c.suit]=(A.suits[o.c.suit]||0)+1});
 A.domSuit=Object.entries(A.suits).sort((a,b)=>b[1]-a[1])[0];
 const maxEl=Math.max(...Object.values(A.els));A.domEl=open.length>=3&&maxEl>=2?Object.keys(A.els).filter(k=>A.els[k]===maxEl):[];
 A.missEl=open.length>=4?Object.keys(A.els).filter(k=>!A.els[k]):[];
 A.courts=open.filter(o=>o.c.arc==='minor'&&o.c.num>10);
 const rk={};open.filter(o=>o.c.arc==='minor').forEach(o=>{const k=o.c.rank+(o.rev?'|r':'|u');rk[k]=(rk[k]||0)+1});
 const rkAll={};open.filter(o=>o.c.arc==='minor').forEach(o=>rkAll[o.c.rank]=(rkAll[o.c.rank]||0)+1);
 A.repeats=Object.entries(rkAll).filter(([k,v])=>v>1).map(([k,v])=>({rank:k,n:v,waite:recurText(k,rk[k+'|u']||0,false)||recurText(k,rk[k+'|r']||0,true)}));
 A.score=open.reduce((s,o)=>s+val(o.c,o.rev),0)/open.length;
 A.lean=A.score>.35?'Leaning yes / favourable':A.score<-.25?'Leaning no / challenging':'Mixed: it depends on choices';
 const half=Math.max(1,Math.floor(open.length/2)),first=open.slice(0,half).reduce((s,o)=>s+val(o.c,o.rev),0)/half,last=open.slice(-half).reduce((s,o)=>s+val(o.c,o.rev),0)/half;
 A.trend=last-first>.4?'improving':first-last>.4?'getting harder before it settles':'steady';
 A.pairs=open.slice(1).map((o,j)=>{const a=open[j];const [r,txt]=elRel(a.c.el,o.c.el);return{a,b:o,r,txt}});
 A.q=quint(open);
 A.hist=[];const cid=st.clientId;if(cid){const past=D.readings.filter(r=>r.clientId===cid&&r.id!==st.id);open.forEach(o=>{const n=past.filter(r=>(r.slots||[]).some(x=>x&&x.id===o.c.id)).length;if(n)A.hist.push({o,n})})}
 A.clar=open.filter(o=>o.s.clar).map(o=>({o,c:byId[o.s.clar.id],rev:o.s.clar.rev}));
 A.shadow=st.shadow?{c:byId[st.shadow.id],rev:st.shadow.rev}:null;
 return A}
function storyText(A){const o=A.open;if(o.length===1){const x=o[0];return `${x.c.name}${x.rev?' (reversed)':''} is the whole message: ${x.rev?x.c.rev:x.c.up}. ${x.c.advice}`}
 const f=o[0],m=o[Math.floor(o.length/2)],l=o[o.length-1];
 if(o.length===3)return `The story moves from ${kw(f.c,f.rev)} (${f.p}, ${f.c.name}) through ${kw(m.c,m.rev)} (${m.p}, ${m.c.name}) to ${kw(l.c,l.rev)} (${l.p}, ${l.c.name}). In plain words: ${f.p.toLowerCase()} is coloured by ${f.rev?f.c.rev:f.c.up}; ${m.p.toLowerCase()} turns on ${m.rev?m.c.rev:m.c.up}; and ${l.p.toLowerCase()} points to ${l.rev?l.c.rev:l.c.up}. The energy is ${A.trend}.`;
 return `It opens with ${f.c.name} in ${f.p} (${kw(f.c,f.rev)}), its heart is ${m.c.name} in ${m.p} (${kw(m.c,m.rev)}), and it closes with ${l.c.name} in ${l.p} (${kw(l.c,l.rev)}). Overall the energy is ${A.trend}.`}
function insightsHTML(A){if(!A)return'<p class="empty">Place or reveal cards to see the full analysis of the spread.</p>';
 const pct=x=>Math.round(x/A.n*100);const chip=(t,c='')=>`<span class="tag ${c}">${esc(t)}</span>`;
 const elBars=['Fire','Water','Air','Earth'].map(e=>`<div class="bar"><span>${e}</span><span><i style="width:${A.els[e]/A.n*100}%;background:${{Fire:'#c4342b',Water:'#1d2f86',Air:'#8a93b8',Earth:'#2f7a3f'}[e]}"></i></span><span class="num">${A.els[e]}</span></div>`).join('');
 const sec=(t,h)=>`<div class="panel"><h3 style="margin-bottom:8px">${t}</h3>${h}</div>`;
 const glance=[chip(A.n+' card'+(A.n>1?'s':''),'sun'),chip(A.maj+' Major Arcana'),chip(A.rev+' reversed',A.rev?'red':''),A.domSuit?chip(A.domSuit[0]+' leads'):'',chip(A.lean,A.score>.35?'ok':A.score<-.25?'red':'')].join(' ');
 const majTxt=A.maj===0?'No Major Arcana: this is an everyday matter and largely in the client\'s own hands.':A.maj/A.n>=.5?`${pct(A.maj)}% Major Arcana: big life lessons and turning points are at work; this matters beyond the moment.`:`${A.maj} of ${A.n} cards ${A.maj===1?'is a':'are'} Major Arcana: one or two deeper themes sit behind everyday events.`;
 const revTxt=A.rev===0?'All cards upright: energy is flowing outward and visibly.':A.rev/A.n>.5?`${pct(A.rev)}% reversed: much is blocked, delayed or happening inside the client. Inner work before outer action.`:`${A.rev} reversed: those areas are blocked or turned inward; look there for the resistance.`;
 return `<div class="gy" style="gap:16px">
 ${sec('At a glance',`<div class="chips" style="gap:6px">${glance}</div><p style="margin:10px 0 4px">${esc(majTxt)}</p><p style="margin:4px 0">${esc(revTxt)}</p>${A.domSuit?`<p style="margin:4px 0"><b>Timing hint:</b> ${A.domSuit[0]} lead, so think ${esc(TIMING[A.domSuit[0]])}.</p>`:''}`)}
 ${sec('The story of the spread',`<p>${esc(storyText(A))}</p>`)}
 <div class="panel full"><h3 style="margin-bottom:8px">Card by card, in its position</h3><div class="list">${A.open.map(o=>`<div class="li" style="grid-template-columns:44px minmax(0,1fr)"><img src="${img(o.c.id)}" alt="" style="width:44px;border-radius:4px;${o.rev?'transform:rotate(180deg)':''}"><div><b>${esc(o.p)}</b> <span class="m">· ${esc(POSG[o.p]||'')}</span><div><b>${esc(o.c.name)}</b>${o.rev?' (reversed)':''}: ${esc(o.rev?o.c.rev:o.c.up)}.</div>${focusText(o.c,o.rev,A_focus)?`<div><b>${esc(focusText(o.c,o.rev,A_focus).l)}:</b> ${esc(focusText(o.c,o.rev,A_focus).t)}</div>`:''}${NOTES[o.c.id]?`<div class="m"><b>Your note:</b> ${esc(NOTES[o.c.id])}</div>`:''}<div class="m">So for ${esc((POSG[o.p]||o.p).toLowerCase())}: ${esc(o.c.advice)}${o.rev?' Something here is blocked or delayed; ask what is holding it back.':''}</div>${o.s.clar?`<div class="m"><b>Clarifier:</b> ${esc(byId[o.s.clar.id].name)}${o.s.clar.rev?' (reversed)':''}, ${esc(kw(byId[o.s.clar.id],o.s.clar.rev))}</div>`:''}</div></div>`).join('')}</div></div>
 ${A.pairs.length?sec('How neighbouring cards affect each other',`<p class="hint" style="margin:0 0 8px">Golden Dawn elemental dignities: Fire and Air are friends, Water and Earth are friends, Fire and Water or Air and Earth weaken each other.</p><div class="list">${A.pairs.slice(0,9).map(x=>`<div><b>${esc(x.a.c.name)}</b> + <b>${esc(x.b.c.name)}</b> <span class="tag ${x.r==='contrary'?'red':x.r==='neutral'?'':'ok'}">${x.r}</span><div class="m">${esc(kw(x.a.c,x.a.rev))} meets ${esc(kw(x.b.c,x.b.rev))}. ${esc(x.a.c.el)} and ${esc(x.b.c.el)} ${esc(x.txt)}.</div>${(p=>p?`<div style="margin-top:4px;border-left:3px solid var(--sun);padding-left:8px;white-space:pre-wrap">${esc(p.text)}</div>`:`<button class="btn sm ghost" data-pw="${x.a.c.id}|${x.b.c.id}" style="margin-top:4px">Write this pair with AI</button>`)(D.pairs.find(p=>p.id===pkey(x.a.c.id,x.b.c.id)))}</div>`).join('')}</div>`):''}
 ${sec('Elements',`<div class="bars">${elBars}</div>${A.domEl.length?`<p style="margin:10px 0 4px">${A.domEl.map(e=>esc(ELDOM[e])).join('. ')}.</p>`:''}${A.missEl.map(e=>`<p class="m" style="margin:4px 0">Missing ${esc(ELMISS[e])}.</p>`).join('')}`)}
 ${sec('Numbers, people and patterns',`${A.repeats.length?A.repeats.map(r=>`<p style="margin:4px 0"><b>${r.n} ${PLURAL[r.rank]}</b>: ${esc(G.num[NUMIDX[r.rank]][1])}${r.waite?` Waite: ${esc(r.waite)}.`:''}</p>`).join(''):'<p style="margin:4px 0">No repeated numbers.</p>'}
  ${A.courts.length?`<p style="margin:8px 0 4px"><b>People in the spread:</b></p>${A.courts.map(o=>`<p class="m" style="margin:2px 0">${esc(o.c.name)} in ${esc(o.p)}: someone ${esc(kw(o.c,o.rev))}, or the client playing that role. Ask who this might be.</p>`).join('')}`:'<p class="m" style="margin:8px 0 0">No court cards: the focus is on events and choices more than on other people.</p>'}`)}
 ${journeyHTML(A)}
 ${A.q.length?sec('Quintessence (the heart of the reading)',`${bcHTML(A.q)}<p style="margin:8px 0 0">Add up the numbers of all cards and reduce to a Major Arcana: ${A.q.map(id=>`<b>${esc(byId[id].name)}</b> (${esc(byId[id].up.split(',')[0])})`).join(', then ')}. Use it as the summary or extra advice for the whole reading.</p>`):''}
 ${A.hist.length?sec('Repeating for this client',A.hist.map(h=>`<p style="margin:4px 0"><b>${esc(h.o.c.name)}</b> has appeared in ${h.n} earlier reading${h.n>1?'s':''}. A returning card is a lesson still in progress.</p>`).join('')):''}
 ${A.shadow?sec('Shadow card (bottom of the deck)',`<div class="row">${bcHTML([A.shadow.c.id])}</div><p style="margin:8px 0 0">${esc(A.shadow.c.name)}${A.shadow.rev?' (reversed)':''}: ${esc(A.shadow.rev?A.shadow.c.rev:A.shadow.c.up)}. The hidden influence or what is quietly on the client's mind.</p>`):''}
 ${sec('Timing clues',`<p class="hint" style="margin:0 0 8px">Golden Dawn astrology: each pip card rules about ten days of the year, Major cards rule a sign or a weekday, Aces a season. Use as a hint, never a promise.</p>${A.open.map(o=>{const tm=timingOf(o.c);return `<p style="margin:4px 0"><b>${esc(o.c.name)}</b> <span class="m">(${esc(o.p)})</span>: ${esc(tm.t)}</p>`}).join('')}${A.domSuit?`<p class="m" style="margin:8px 0 0">Pace from the leading suit (${esc(A.domSuit[0])}): ${esc(TIMING[A.domSuit[0]])}.</p>`:''}`)}
 ${sec('Questions to ask the client',`<ul style="margin:0;padding-left:20px">${A.open.slice(0,6).map(o=>`<li>${esc(o.p)}: what does “${esc(kw(o.c,o.rev))}” look like in your life right now?</li>`).join('')}<li>Which card stands out to you most, and why?</li><li>What is one small step you could take this week?</li></ul>`)}
 ${sec('Take-aways for the client',`<ul style="margin:0;padding-left:20px">${[...new Set(A.open.map(o=>o.rev?`First clear what blocks you (${kw(o.c,true)}); then: ${o.c.advice.charAt(0).toLowerCase()+o.c.advice.slice(1)}`:o.c.advice))].slice(0,5).map(a=>`<li>${esc(a)}</li>`).join('')}</ul>`)}
 </div>`}
function insightsText(A){if(!A)return'';return [`Overview: ${A.n} cards, ${A.maj} Major Arcana, ${A.rev} reversed. ${A.lean}. Energy trend: ${A.trend}.`,
 `Elements: ${Object.entries(A.els).map(([k,v])=>k+' '+v).join(', ')}${A.missEl.length?'; missing '+A.missEl.join(', '):''}.`,
 A.domSuit?`Timing hint (${A.domSuit[0]} lead): ${TIMING[A.domSuit[0]]}.`:'',
 'Card timing (Golden Dawn): '+A.open.map(o=>o.c.name+' = '+timingOf(o.c).t).join('; ')+'.',
 A.pairs.length?'Elemental dignities of neighbours: '+A.pairs.map(x=>`${x.a.c.name} + ${x.b.c.name} = ${x.r}`).join('; ')+'.':'',
 A.repeats.length?'Repeated numbers: '+A.repeats.map(r=>`${r.n} ${PLURAL[r.rank]}${r.waite?' (Waite: '+r.waite+')':''}`).join('; ')+'.':'',
 A.courts.length?'Court cards (people): '+A.courts.map(o=>o.c.name+' in '+o.p).join('; ')+'.':'',
 mirrorsInSpread(A).length?'Linked Major cards: '+mirrorsInSpread(A).join(' '):'',
 A.maj?'Fool\'s journey stages: '+[...new Set(A.open.filter(o=>o.c.arc==='major').map(o=>stageOf(o.c).k))].join(', ')+'.':'',
 A.q.length?'Quintessence: '+A.q.map(i=>byId[i].name).join(' then ')+'.':'',
 A.clar.length?'Clarifiers: '+A.clar.map(x=>`${x.o.p} clarified by ${x.c.name}${x.rev?' (reversed)':''}`).join('; ')+'.':'',
 A.shadow?`Shadow (bottom) card: ${A.shadow.c.name}${A.shadow.rev?' (reversed)':''}.`:'',
 A.hist.length?'Repeating for this client: '+A.hist.map(h=>`${h.o.c.name} (${h.n} earlier)`).join(', ')+'.':''].filter(Boolean).join('\n')}
function renderInsights(){const el=$('#insights');if(!el)return;el.innerHTML=insightsHTML(analyse(S));reveal()}
const QIDEAS={Love:['What do I need to understand about this relationship right now?','How can I attract the kind of love I want?','What is blocking deeper connection with my partner?','What lesson is this heartbreak teaching me?','How can we communicate better?'],
 Career:['What should I focus on to grow in my career this year?','What do I need to know before changing jobs?','What strengths can I use more at work?','How can I handle the conflict with my manager?','What is the best next step for my business?'],
 Money:['How can I build more stability with money?','What is my relationship with money teaching me?','What should I consider before this investment or purchase?','Where am I losing energy or money without noticing?'],
 Family:['How can I bring more peace into my home?','What does my family member need from me right now?','How can I set healthy boundaries with my family?'],
 Decision:['What do I need to know about option A and option B?','What is my heart saying about this choice?','What am I not seeing about this decision?'],
 Self:['What do I most need to hear today?','What is my next step for personal growth?','How can I take better care of myself this month?','What old pattern am I ready to release?']};
function questionIdeas(){let topic='Love';openOv('Question ideas',`<p class="hint" style="margin-top:0">Open questions give richer readings than yes/no. Tap one to use it, or let Shub AI rephrase the client's own question.</p><div class="chips" id="qt"></div><div class="list" id="ql" style="margin-top:12px"></div>
 <div class="panel" style="margin-top:18px"><h3>Rephrase the client's question</h3><div class="row" style="margin-top:8px"><input class="inp" id="qr-in" style="flex:1 1 260px" value="${esc($('#r-q')?.value||'')}" placeholder="e.g. Will he come back?"><button class="btn red" id="qr-go">Rephrase</button></div><div id="qr-out" class="list" style="margin-top:10px"></div></div>`);
 const draw=()=>{$('#qt').innerHTML=Object.keys(QIDEAS).map(k=>`<button class="chip" aria-pressed="${k===topic}" data-k="${k}">${k}</button>`).join('');$('#ql').innerHTML=QIDEAS[topic].map(q=>`<button class="li" data-q="${esc(q)}" style="text-align:left;cursor:pointer;font:inherit;color:inherit">${esc(q)}</button>`).join('')};draw();
 $('#qt').onclick=e=>{const b=e.target.closest('[data-k]');if(b){topic=b.dataset.k;draw()}};
 sheet.onclick=e=>{const b=e.target.closest('[data-q]');if(b){S.question=b.dataset.q;const q=$('#r-q');if(q)q.value=b.dataset.q;closeOv();toast('Question set.')}};
 $('#qr-go').onclick=async e=>{const q=$('#qr-in').value.trim();if(!q)return;const out=$('#qr-out');out.innerHTML='<span class="dots"><i></i><i></i><i></i></span>';
  const sample=await use('sample');if(!sample){out.innerHTML='<p class="hint">AI works when this page is opened in Claude.</p>';return}
  try{const v=await sample.json(`A tarot client asked: "${q}". Rewrite it as 3 empowering, open-ended tarot questions that keep the client's free will and focus on what they can understand or do. Return JSON: {"questions":["...","...","..."]}`,{modelTier:'quick'});
   const L=(v&&v.questions)||[];out.innerHTML=L.map(x=>`<button class="li" data-q="${esc(x)}" style="text-align:left;cursor:pointer;font:inherit;color:inherit">${esc(x)}</button>`).join('')||'<p class="hint">No suggestions came back.</p>'}catch{out.innerHTML='<p class="hint">Could not reach the AI. Try again.</p>'}}}
async function clientMessage(){syncInputs();const A=analyse(S);if(!A){toast('Place some cards first.');return}const c=cl(S.clientId)||{};
 openOv('Message for the client',`<p class="hint" style="margin-top:0">A warm summary you can send on WhatsApp or email. Edit freely before sending.</p><textarea class="inp" id="cm-t" style="min-height:260px"></textarea><div class="row" style="margin-top:12px"><button class="btn ghost" id="cm-cp">Copy</button>${c.phone?'<a class="btn" id="cm-wa" target="_blank" rel="noopener">Send on WhatsApp</a>':''}<button class="btn ghost" id="cm-re">Write again</button></div>`);
 const ta=$('#cm-t');const upd=()=>{const a=$('#cm-wa');if(a)a.href=wa(c.phone,ta.value)};ta.oninput=upd;
 $('#cm-cp').onclick=async()=>{try{await navigator.clipboard.writeText(ta.value);toast('Copied.')}catch{toast('Copy was blocked by the browser.')}};
 const gen=async()=>{ta.value='Writing...';const sample=await use('sample');if(!sample){ta.value='AI works when this page is opened in Claude.';return}
  const interp=(S.msgs.find(m=>m.role==='assistant')||{}).content||'';
  try{const r=await sample(`Write a WhatsApp message from ${settings.reader} (tarot reader) to her client ${(S.client||'the client').split(' ')[0]} summarising today's reading. Warm, clear English, about 150 words, short paragraphs, no markdown symbols. Include: the question, the 2 or 3 key insights, 2 practical action steps, one affirmation, and a final line that tarot is guidance and choices remain theirs. Do not invent cards.
Question: ${S.question||'general reading'}
Cards: ${A.open.map(o=>`${o.p}: ${o.c.name}${o.rev?' (reversed)':''}`).join('; ')}
Analysis: ${insightsText(A)}
${interp?'Reader\'s AI interpretation:\n'+interp.slice(0,2500):''}`,{modelTier:'default',cache:false,onText:({text})=>{ta.value=text}});ta.value=r.text;upd()}catch{ta.value='Could not write the message. Try again.'}};
 $('#cm-re').onclick=gen;gen()}


/* ---------- the Fool's journey (three rows of seven) ---------- */
const JOURNEY=[
 {k:'Outer world',r:'I to VII (Magician to Chariot)',t:'Growing up in the world: learning skills, finding identity, family, teachers, love and choices, and finally success and control. Questions of ego, roles and what society expects.'},
 {k:'Inner search',r:'VIII to XIV (Strength to Temperance)',t:'Turning inward: courage, solitude, fate, honesty, surrender, letting the old self die, and finding balance. Life asks for depth rather than achievement.'},
 {k:'Spiritual awakening',r:'XV to XXI (Devil to World)',t:'Facing shadows and illusions, sudden truths, hope, the unconscious, clarity, rebirth, and wholeness. The deepest transformations and the sense of completion.'}];
const stageOf=c=>c.arc!=='major'?null:c.num===0?{k:'The traveller',t:'The Fool stands outside the rows: the soul that walks the whole journey, always able to begin again.'}:JOURNEY[Math.floor((c.num-1)/7)];

const COL7=[[1,8,15,'Power and will','how energy is used, tamed or misused'],[2,9,16,'Hidden truth','inner knowing, wisdom sought alone, truth breaking through'],[3,10,17,'Nature and cycles','abundance, the turning of fate, renewal and hope'],[4,11,18,'Order and the unknown','rules and structure, fairness, and what logic cannot reach'],[5,12,19,'Ways of seeing','tradition, a reversed point of view, and full clarity'],[6,13,20,'Choice, ending, rebirth','love and choice, letting go, and answering a calling'],[7,14,21,'Mastery and wholeness','control, balance, and completion']];
const colOf=c=>c.arc==='major'&&c.num>0?COL7.find(x=>x.slice(0,3).includes(c.num)):null;
const MPAIRS=[[1,2,'Action and receptivity: doing versus knowing'],[3,4,'Nurture and structure: the mother and father principles'],[5,6,'Outer rules and inner choice: tradition versus the heart'],[6,15,'Love freely chosen versus attachment that binds (the two pictures mirror each other)'],[17,18,'Hope and illusion: clear starlight versus moonlit uncertainty'],[18,19,'Fear in the dark and joy in daylight'],[13,14,'Ending and healing: what is released and what is blended anew'],[16,17,'Collapse followed by calm: after the storm, hope']];
const PICQ=['Where is the figure looking: back, forward, at you, away?','What is the figure doing with their hands?','Is the scene indoors or outdoors? What is the weather and the sky like?','Which colours stand out, and how do they make you feel?','What is behind the figure, and what lies ahead of them?','Which small detail catches your eye first, and what could it mean for the question?'];
function mirrorHTML(c){const col=colOf(c);const pr=MPAIRS.filter(p=>c.arc==='major'&&(p[0]===c.num||p[1]===c.num));if(!col&&!pr.length)return'';
 return `${col?`<p style="margin:10px 0 4px"><b>Mirror cards</b> (same column, theme: ${esc(col[3])}): ${esc(col[4])}.</p><div class="bc">${col.slice(0,3).map(n=>`<button class="pc" data-card="m${n}" style="width:44px;${n===c.num?'outline:3px solid var(--sun)':''}" aria-label="${esc(byId['m'+n].name)}"><img src="${img('m'+n)}" alt=""></button>`).join('')}</div>`:''}${pr.map(p=>{const o=p[0]===c.num?p[1]:p[0];return `<p style="margin:8px 0 0"><b>Paired with ${esc(byId['m'+o].name)}:</b> ${esc(p[2])}.</p>`}).join('')}`}
function mirrorsInSpread(A){const nums=A.open.filter(o=>o.c.arc==='major').map(o=>o.c.num);const out=[];
 COL7.forEach(col=>{const hit=col.slice(0,3).filter(n=>nums.includes(n));if(hit.length>1)out.push(`${hit.map(n=>byId['m'+n].name).join(' and ')} share a column (${col[3]}): the same theme shows up at different stages of life.`)});
 MPAIRS.forEach(p=>{if(nums.includes(p[0])&&nums.includes(p[1]))out.push(`${byId['m'+p[0]].name} with ${byId['m'+p[1]].name}: ${p[2]}.`)});return out}
function journeyHTML(A){const M=A.open.filter(o=>o.c.arc==='major');if(!M.length)return'';const by={};M.forEach(o=>{const s=stageOf(o.c);(by[s.k]=by[s.k]||{s,cards:[]}).cards.push(o.c.name)});
 return `<div class="panel"><h3 style="margin-bottom:8px">The Fool's journey</h3><p class="hint" style="margin:0 0 8px">The Major Arcana read as three rows of seven, with the Fool as the traveller.</p>${Object.values(by).map(x=>`<p style="margin:6px 0"><b>${esc(x.s.k)}</b>: ${esc(x.cards.join(', '))}<br><span class="m">${esc(x.s.t)}</span></p>`).join('')}${Object.keys(by).length>1?'<p class="m" style="margin:6px 0 0">More than one stage is active: the client is moving between outer events and inner growth.</p>':''}${mirrorsInSpread(A).map(x=>`<p style="margin:8px 0 0"><b>Linked cards:</b> ${esc(x)}</p>`).join('')}</div>`}


/* ---------- numerology ---------- */
const NUMM={1:'Leader and starter: independent, original, driven',2:'Peacemaker: partnership, sensitivity, diplomacy',3:'Communicator: creativity, joy, self-expression',4:'Builder: order, hard work, stability',5:'Free spirit: change, travel, freedom, curiosity',6:'Nurturer: family, responsibility, love, service',7:'Seeker: wisdom, inner life, analysis, spirituality',8:'Achiever: power, money, ambition, authority',9:'Humanitarian: compassion, endings, wisdom, giving',11:'Master intuitive: inspiration, insight, spiritual sensitivity',22:'Master builder: turning big visions into reality',33:'Master teacher: healing, compassion, guidance'};
const NUMCARD={1:'m1',2:'m2',3:'m3',4:'m4',5:'m5',6:'m6',7:'m7',8:'m8',9:'m9',11:'m11',22:'m0',33:'m3'};
const nred=n=>{while(n>9&&n!==11&&n!==22&&n!==33)n=String(n).split('').reduce((s,c)=>s+ +c,0);return n};
const lval=ch=>{const c=ch.toUpperCase().charCodeAt(0)-65;return c>=0&&c<26?c%9+1:0};
function numerology(name,dob){const o={};if(dob){const [y,m,d]=dob.split('-').map(Number);if(y&&m&&d){o.life=nred(nred(m)+nred(d)+nred(y));o.bday=nred(d);o.pyear=nred(nred(m)+nred(d)+nred(new Date().getFullYear()))}}
 const L=String(name||'').replace(/[^A-Za-z]/g,'');if(L){o.expr=nred([...L].reduce((s,c)=>s+lval(c),0));const V=[...L].filter(c=>'AEIOUaeiou'.includes(c)),K=[...L].filter(c=>!'AEIOUaeiou'.includes(c));if(V.length)o.soul=nred(V.reduce((s,c)=>s+lval(c),0));if(K.length)o.pers=nred(K.reduce((s,c)=>s+lval(c),0))}return o}
const NUMLAB={life:'Life Path',expr:'Expression (name)',soul:'Soul Urge',pers:'Personality',bday:'Birthday',pyear:'Personal Year '+new Date().getFullYear()};
function numHTML(c){const n=numerology(c.name,c.dob);const ks=Object.keys(NUMLAB).filter(k=>n[k]);if(!ks.length)return'';
 return `<div class="panel" style="margin-bottom:14px"><h3>Numerology</h3><div class="list" style="margin-top:8px">${ks.map(k=>`<div class="row" style="gap:10px;flex-wrap:nowrap"><button class="pc" data-card="${NUMCARD[n[k]]}" style="width:34px;flex:none" aria-label="${esc(byId[NUMCARD[n[k]]].name)}"><img src="${img(NUMCARD[n[k]])}" alt=""></button><div><b>${NUMLAB[k]}: ${n[k]}</b> <span class="m">· ${esc(byId[NUMCARD[n[k]]].name)}</span><div class="m">${esc(NUMM[n[k]])}</div></div></div>`).join('')}</div></div>`}
const numText=c=>{const n=numerology(c.name,c.dob);return Object.keys(NUMLAB).filter(k=>n[k]).map(k=>NUMLAB[k]+' '+n[k]).join(', ')};

/* ---------- astrology ---------- */
const CITIES=[['Delhi',28.61,77.21,5.5],['Mumbai',19.08,72.88,5.5],['Kolkata',22.57,88.36,5.5],['Chennai',13.08,80.27,5.5],['Bengaluru',12.97,77.59,5.5],['Hyderabad',17.39,78.49,5.5],['Pune',18.52,73.86,5.5],['Ahmedabad',23.02,72.57,5.5],['Jaipur',26.91,75.79,5.5],['Lucknow',26.85,80.95,5.5],['Chandigarh',30.73,76.78,5.5],['Bhopal',23.26,77.41,5.5],['Patna',25.59,85.14,5.5],['Indore',22.72,75.86,5.5],['Nagpur',21.15,79.09,5.5],['Surat',21.17,72.83,5.5],['Kanpur',26.45,80.33,5.5],['Varanasi',25.32,82.97,5.5],['Amritsar',31.63,74.87,5.5],['Guwahati',26.14,91.74,5.5],['Bhubaneswar',20.30,85.82,5.5],['Kochi',9.93,76.27,5.5],['Thiruvananthapuram',8.52,76.94,5.5],['Coimbatore',11.02,76.96,5.5],['Visakhapatnam',17.69,83.22,5.5],['Dehradun',30.32,78.03,5.5],['Ranchi',23.34,85.31,5.5],['Raipur',21.25,81.63,5.5],['Panaji (Goa)',15.49,73.83,5.5],['Srinagar',34.08,74.80,5.5],['Dubai',25.20,55.27,4],['Abu Dhabi',24.45,54.38,4],['Sharjah',25.35,55.42,4],['Muscat',23.59,58.38,4],['Doha',25.29,51.53,3],['Riyadh',24.71,46.68,3],['Kathmandu',27.72,85.32,5.75],['Dhaka',23.81,90.41,6],['Karachi',24.86,67.01,5],['Lahore',31.55,74.34,5],['Colombo',6.93,79.86,5.5],['Singapore',1.35,103.82,8],['London',51.51,-0.13,0],['New York',40.71,-74.01,-5],['Toronto',43.65,-79.38,-5],['Los Angeles',34.05,-118.24,-8],['Sydney',-33.87,151.21,10],['Melbourne',-37.81,144.96,10]];
const ZS=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const RASHI=['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrishchika','Dhanu','Makara','Kumbha','Meena'];
const NAK=['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
const SIGNCARD={Aries:'m4',Taurus:'m5',Gemini:'m6',Cancer:'m7',Leo:'m8',Virgo:'m9',Libra:'m11',Scorpio:'m13',Sagittarius:'m14',Capricorn:'m15',Aquarius:'m17',Pisces:'m18'};
const rad=d=>d*Math.PI/180,nrm=d=>((d%360)+360)%360,S_=d=>Math.sin(rad(d)),C_=d=>Math.cos(rad(d));
function birthGeo(c){if(c.birthCity){const k=CITIES.find(x=>x[0]===c.birthCity);if(k)return{lat:k[1],lon:k[2],tz:k[3]}}if(c.lat!==''&&c.lat!=null&&c.lon!==''&&c.lon!=null)return{lat:+c.lat,lon:+c.lon,tz:c.tz!==''&&c.tz!=null?+c.tz:5.5};return null}
function chart(c){if(!c.dob)return null;const [y,m,d]=c.dob.split('-').map(Number);const geo=birthGeo(c);const hasT=!!c.tob;const [hh,mm]=(c.tob||'12:00').split(':').map(Number);
 const tz=geo?geo.tz:5.5;const ut=Date.UTC(y,m-1,d,hh,mm)-tz*3600e3;const JD=ut/864e5+2440587.5,T=(JD-2451545)/36525;
 const L0=280.46646+36000.76983*T,M=357.52911+35999.05029*T,Cc=(1.914602-.004817*T)*S_(M)+.019993*S_(2*M)+.000289*S_(3*M);const sun=nrm(L0+Cc-.00569-.00478*S_(125.04-1934.136*T));
 const Lp=218.3164477+481267.88123421*T,D=297.8501921+445267.1114034*T,Mm=357.5291092+35999.0502909*T,Mp=134.9633964+477198.8675055*T,F=93.2720950+483202.0175233*T;
 const moon=nrm(Lp+6.289*S_(Mp)+1.274*S_(2*D-Mp)+.658*S_(2*D)+.214*S_(2*Mp)-.186*S_(Mm)-.114*S_(2*F)+.059*S_(2*D-2*Mp)+.057*S_(2*D-Mm-Mp)+.053*S_(2*D+Mp)+.046*S_(2*D-Mm)+.041*S_(Mp-Mm)-.035*S_(D)-.031*S_(Mm+Mp)-.015*S_(2*F-2*D)+.011*S_(Mp-4*D));
 let asc=null;if(geo&&hasT){const gmst=nrm(280.46061837+360.98564736629*(JD-2451545)+.000387933*T*T),R=nrm(gmst+geo.lon),e=23.4393-.013*T;asc=nrm(Math.atan2(C_(R),-(S_(e)*Math.tan(rad(geo.lat))+C_(e)*S_(R)))*180/Math.PI)}
 const ay=23.853+.013969*(y+(m-1)/12-2000),sid=x=>nrm(x-ay);
 const sg=x=>ZS[Math.floor(x/30)],cusp=x=>{const r=x%30;return r<1.5||r>28.5};
 return{sun,moon,asc,hasT,geo,sunS:sg(sun),moonS:sg(moon),ascS:asc!=null?sg(asc):null,vMoon:RASHI[Math.floor(sid(moon)/30)],vSun:RASHI[Math.floor(sid(sun)/30)],vAsc:asc!=null?RASHI[Math.floor(sid(asc)/30)]:null,nak:NAK[Math.floor(sid(moon)/(360/27))],moonCusp:cusp(moon)||(!hasT&&(moon%30<6.5||moon%30>23.5)),ascCusp:asc!=null&&cusp(asc)}}
function astroHTML(c){const ch=chart(c);if(!ch)return'';const row=(l,s,v,note)=>`<div class="row" style="gap:10px;flex-wrap:nowrap"><button class="pc" data-card="${SIGNCARD[s]}" style="width:34px;flex:none" aria-label="${esc(byId[SIGNCARD[s]].name)}"><img src="${img(SIGNCARD[s])}" alt=""></button><div><b>${l}: ${s}</b>${v?` <span class="m">· Vedic: ${esc(v)}</span>`:''}<div class="m">${esc(byId[SIGNCARD[s]].name)}${note?' · '+note:''}</div></div></div>`;
 return `<div class="panel" style="margin-bottom:14px"><h3>Astrology</h3><div class="list" style="margin-top:8px">${row('Sun',ch.sunS,ch.vSun)}${row('Moon',ch.moonS,ch.vMoon+' rashi',ch.moonCusp?'near a sign change; confirm with exact time':'')}${ch.ascS?row('Rising',ch.ascS,ch.vAsc+' lagna',ch.ascCusp?'near a sign change':''):`<p class="m" style="margin:2px 0">Add birth time and birth city to see the Rising sign (lagna).</p>`}
 <p style="margin:4px 0"><b>Nakshatra:</b> ${esc(ch.nak)}${ch.hasT?'':' <span class="m">(approximate without birth time)</span>'}</p></div><p class="hint" style="margin:8px 0 0">Western (tropical) signs with Vedic (sidereal, Lahiri) in grey. Calculated here, accurate to about a degree; for full kundli use a dedicated astrology tool.</p></div>`}
const astroText=c=>{const ch=chart(c);if(!ch)return'';return `Sun ${ch.sunS}, Moon ${ch.moonS}${ch.ascS?', Rising '+ch.ascS:''} (Vedic: Moon ${ch.vMoon}${ch.vAsc?', Lagna '+ch.vAsc:''}, Nakshatra ${ch.nak})`};

/* ---------- Lenormand ---------- */
const LEN=[["Rider","9♥","news, a visitor, speed, messages arriving"],["Clover","6♦","small luck, a short happy chance, lightness"],["Ship","10♠","travel, distance, trade, longing, moving on"],["House","K♥","home, family, security, property, the private sphere"],["Tree","7♥","health, growth, roots, slow steady time"],["Clouds","K♣","confusion, doubt, unclear times, mood swings"],["Snake","Q♣","complications, a rival, desire, a winding path"],["Coffin","9♦","ending, illness, closure, transformation"],["Bouquet","Q♠","gift, joy, invitation, beauty, appreciation"],["Scythe","J♦","sudden cut, decision, danger, harvest"],["Whip","J♣","conflict, repetition, arguments, discipline, exercise"],["Birds","7♦","talk, chatter, nerves, a couple, phone calls"],["Child","J♠","new start, small, innocent, a child"],["Fox","9♣","cunning, self-interest, work, caution, deceit"],["Bear","10♣","power, strength, money reserves, a protective boss"],["Stars","6♥","hope, guidance, clarity, wishes, spirituality"],["Stork","Q♥","change, improvement, moving, birth"],["Dog","10♥","friend, loyalty, trust, support"],["Tower","6♠","institution, authority, isolation, ego, long life"],["Garden","8♠","public, society, events, networking, social media"],["Mountain","8♣","obstacle, delay, challenge, endurance"],["Crossroads","Q♦","choice, options, paths, decisions"],["Mice","7♣","loss, worry, stress, gradual erosion"],["Heart","J♥","love, affection, warmth, romance"],["Ring","A♣","commitment, contract, marriage, cycles"],["Book","10♦","secret, knowledge, study, the unknown"],["Letter","7♠","document, message, written word, email"],["Man","A♥","the man in the question, or the male querent"],["Woman","A♠","the woman in the question, or the female querent"],["Lilies","K♠","peace, maturity, family values, sensuality, age"],["Sun","A♦","success, energy, victory, warmth"],["Moon","8♥","recognition, emotions, intuition, fame"],["Key","8♦","solution, certainty, unlocking, importance"],["Fish","K♦","money, abundance, business, flow"],["Anchor","9♠","stability, work, endurance, staying"],["Cross","6♣","burden, fate, faith, duty, suffering"]];
LEN.forEach(([n,ins,k],i)=>{const id='L'+(i+1);byId[id]={id,arc:'lenormand',num:i+1,name:n,ins,up:k,rev:k,love:k,feel:k,career:k,money:k,advice:'',yn:/success|luck|hope|love|gift|joy|solution|friend|improvement|abundance/.test(k)?'Yes':/ending|loss|obstacle|conflict|burden|confusion|danger|cut/.test(k)?'No':'Maybe',el:'',astro:'',w:{pic:'',up:k,rev:''}}});
const lenSVG=i=>{const [n,ins]=LEN[i];const red=/[♥♦]/.test(ins);const s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 550"><defs><radialGradient id="g" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#2a3a9e"/><stop offset="1" stop-color="#0b1040"/></radialGradient></defs><rect width="330" height="550" rx="18" fill="#f8f3e3"/><rect x="14" y="14" width="302" height="522" rx="12" fill="url(#g)" stroke="#f2c12e" stroke-width="4"/><text x="165" y="80" text-anchor="middle" font-family="Georgia,serif" font-size="40" fill="#f2c12e">${i+1}</text><circle cx="165" cy="250" r="96" fill="none" stroke="#f2c12e" stroke-opacity=".35" stroke-width="2"/><text x="165" y="282" text-anchor="middle" font-family="Georgia,serif" font-size="${n.length>8?52:64}" fill="#fff">${n}</text><rect x="110" y="400" width="110" height="80" rx="10" fill="#fff"/><text x="165" y="456" text-anchor="middle" font-family="Georgia,serif" font-size="40" fill="${red?'#c4342b':'#141a3c'}">${ins.replace('♥','&#9829;&#xFE0E;').replace('♦','&#9830;&#xFE0E;').replace('♠','&#9824;&#xFE0E;').replace('♣','&#9827;&#xFE0E;')}</text><text x="165" y="515" text-anchor="middle" font-family="Georgia,serif" font-size="16" letter-spacing="3" fill="#f2c12e">LENORMAND</text></svg>`;return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)};
const LENIMG=LEN.map((_,i)=>lenSVG(i));
const LSP={l3:{n:'Line of 3',k:3},l5:{n:'Line of 5',k:5},b9:{n:'Box of 9 (3×3)',k:9},gt:{n:'Grand Tableau (36)',k:36}};
let LS_={spread:'l3',cards:[],question:'',client:'',msgs:[]};
function lenormand(){return `<div class="band"><div class="wrap"><div class="top"><div><h2>Lenormand</h2><p>The 36-card Petit Lenormand. Cards are read in pairs and lines: the first card is the subject, the next describes it.</p></div></div>
 <div class="ctrl" style="grid-template-columns:minmax(0,1fr) minmax(0,2fr) minmax(0,1fr)"><label class="f">Client<input id="ln-c" list="r-cl2" value="${esc(LS_.client)}" placeholder="Client name"><datalist id="r-cl2">${D.clients.map(c=>`<option value="${esc(c.name)}">`).join('')}</datalist></label><label class="f">Question<input id="ln-q" value="${esc(LS_.question)}" placeholder="What does the client want to know?"></label><label class="f">Spread<select id="ln-sp">${Object.entries(LSP).map(([k,v])=>`<option value="${k}" ${k===LS_.spread?'selected':''}>${v.n}</option>`).join('')}</select></label></div>
 <div class="acts"><button class="btn" id="ln-deal">Shuffle and deal</button><button class="btn ghost" id="ln-pick">Enter my cards</button><button class="btn ghost" id="ln-ai">Interpret with AI</button><button class="btn ghost" id="ln-save">Save to client</button></div>
 <div id="ln-table" style="margin-top:22px"></div><div id="ln-read" style="margin-top:22px"></div><div class="out panel" id="ln-out" style="margin-top:18px" hidden></div></div></div>`}
function lenRender(anim){const k=LSP[LS_.spread].k,cs=LS_.cards;const cols=LS_.spread==='gt'?8:LS_.spread==='b9'?3:k;const cw=LS_.spread==='gt'?'clamp(38px,9vw,86px)':'clamp(70px,16vw,120px)';
 $('#ln-table').innerHTML=cs.length?`<div style="display:grid;grid-template-columns:repeat(${cols},${cw});gap:10px;justify-content:center">${cs.map((id,i)=>`<button class="pc tz" data-card="${id}" style="animation:enter .5s ${i*40}ms both" aria-label="${esc(byId[id].name)}"><img src="${img(id)}" alt=""></button>`).join('')}</div>`:'<p class="empty" style="text-align:center">Shuffle and deal, or enter the cards you drew.</p>';
 $('#ln-read').innerHTML=cs.length?lenReading():''}
function lenReading(){const cs=LS_.cards.map(id=>byId[id]);const pairs=[];if(LS_.spread!=='gt')for(let i=0;i<cs.length-1;i++)pairs.push([cs[i],cs[i+1]]);
 const centre=LS_.spread==='b9'?cs[4]:LS_.spread==='l5'?cs[2]:LS_.spread==='l3'?cs[1]:null;
 let gt='';if(LS_.spread==='gt'){const me=LS_.cards.findIndex(id=>id==='L29'||id==='L28');const near=i=>{const r=Math.floor(i/8),c=i%8,o=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const rr=r+dr,cc=c+dc;if(rr>=0&&rr<4&&cc>=0&&cc<8)o.push(rr*8+cc)}return o.map(j=>cs[j]).filter(Boolean)};
  gt=`<div class="panel"><h3>Grand Tableau notes</h3><p>Cards 1 to 32 sit in four rows of eight; the last four (row five in some traditions) are the "cards of fate": ${cs.slice(32).map(c=>esc(c.name)).join(', ')}.</p>${[28,29].map(n=>{const i=LS_.cards.indexOf('L'+n);return i<0?'':`<p><b>${n===29?'Woman':'Man'}</b> lies in house ${i+1} (${esc(LEN[i][0])}). Cards touching it: ${near(i).map(c=>esc(c.name)).join(', ')}.</p>`}).join('')}<p class="hint">Each position is also a "house" named after the card of that number (house 1 Rider, house 2 Clover...). A card in a house colours that area.</p></div>`}
 return `<div class="gy">${centre?`<div class="panel"><h3>The heart of the reading</h3><p><b>${esc(centre.name)}</b>: ${esc(centre.up)}.</p></div>`:''}
 <div class="panel"><h3>Card by card</h3>${cs.slice(0,LS_.spread==='gt'?12:9).map((c,i)=>`<p style="margin:4px 0"><b>${i+1}. ${esc(c.name)}</b> <span class="m">(${esc(c.ins)})</span>: ${esc(c.up)}</p>`).join('')}${LS_.spread==='gt'?'<p class="hint">First 12 shown; tap any card for its meaning.</p>':''}</div>
 ${pairs.length?`<div class="panel full"><h3>Pairs (subject + description)</h3>${pairs.map(([a,b])=>`<p style="margin:4px 0"><b>${esc(a.name)} + ${esc(b.name)}</b>: ${esc(a.up.split(',')[0])}, shaped by ${esc(b.up.split(',')[0])}.</p>`).join('')}</div>`:''}${gt}</div>`}
AFTER.lenormand=()=>{lenRender();const sync=()=>{LS_.question=$('#ln-q').value;LS_.client=$('#ln-c').value};
 $('#ln-sp').onchange=e=>{LS_.spread=e.target.value;LS_.cards=[];LS_.msgs=[];lenRender()};
 $('#ln-deal').onclick=()=>{sync();LS_.cards=rshuffle(LEN.map((_,i)=>'L'+(i+1))).slice(0,LSP[LS_.spread].k);LS_.msgs=[];$('#ln-out').hidden=true;lenRender(true)};
 $('#ln-pick').onclick=()=>{sync();const k=LSP[LS_.spread].k;let sel=LS_.cards.slice();
  openOv('Enter your Lenormand cards',`<p class="hint" style="margin-top:0">Tap cards in the order they were laid out (${k} cards).</p><div class="row"><span id="lnp-c" class="tag sun"></span><button class="btn sm ghost" id="lnp-clr">Start again</button><button class="btn sm blue" id="lnp-ok">Done</button></div><div class="plist" id="lnp" style="grid-template-columns:repeat(auto-fill,minmax(80px,1fr))"></div>`,true);
  const dr=()=>{$('#lnp-c').textContent=sel.length+' of '+k;$('#lnp').innerHTML=LEN.map((_,i)=>{const id='L'+(i+1);return `<button class="pc" data-id="${id}" ${sel.includes(id)?'disabled':''}><img src="${img(id)}" alt=""><span>${i+1}. ${esc(LEN[i][0])}</span></button>`}).join('')};dr();
  $('#lnp').onclick=e=>{const b=e.target.closest('[data-id]');if(!b||sel.length>=k)return;sel.push(b.dataset.id);dr();if(sel.length===k){LS_.cards=sel;closeOv();lenRender(true)}};
  $('#lnp-clr').onclick=()=>{sel=[];dr()};$('#lnp-ok').onclick=()=>{LS_.cards=sel;closeOv();lenRender(true)}};
 $('#ln-ai').onclick=async e=>{sync();if(!LS_.cards.length){toast('Deal or enter cards first.');return}const out=$('#ln-out');out.hidden=false;
  const p=`You are Shub AI, assistant to ${settings.reader}, a professional reader. Interpret this Petit Lenormand reading in clear, warm English using traditional Lenormand method: read cards in pairs and lines (first card = subject, next = description), note the central card, and for a Grand Tableau the houses and the cards around the Man/Woman card. Be concrete and practical; no frightening predictions; Coffin means an ending, not death. Use "## " headings.
Question: ${LS_.question||'general'}
Spread: ${LSP[LS_.spread].n}
Cards in order: ${LS_.cards.map((id,i)=>`${i+1}. ${byId[id].name} (${byId[id].ins}): ${byId[id].up}`).join('; ')}`;
  LS_.msgs=[{role:'user',content:p}];out.innerHTML='<span class="dots"><i></i><i></i><i></i></span>';const t=await ask(LS_.msgs,e.currentTarget,out,x=>md(x));if(t){LS_.msgs.push({role:'assistant',content:t});out.innerHTML=md(t)}};
 $('#ln-save').onclick=async()=>{sync();if(!LS_.cards.length){toast('Deal or enter cards first.');return}let c=D.clients.find(x=>x.name.toLowerCase()===LS_.client.trim().toLowerCase());
  if(!c&&LS_.client.trim())c=await put('clients',{name:LS_.client.trim(),since:today(),tags:['New']});
  await put('readings',{id:uidGen('r'),deck:'lenormand',clientId:c?c.id:'',client:c?c.name:'Unnamed',question:LS_.question,spread:'len_'+LS_.spread,slots:LS_.cards.map(id=>({id,rev:false})),msgs:LS_.msgs,ts:Date.now()});toast('Lenormand reading saved.')}};
['l3','l5','b9','gt'].forEach(k=>{SP['len_'+k]={n:'Lenormand: '+LSP[k].n,p:[...Array(LSP[k].k)].map((_,i)=>'Card '+(i+1))};});

/* ---------- pairs book ---------- */
let PAIRS={};
const pkey=(a,b)=>[a,b].sort().join('__');
async function pairWrite(a,b,btn){const k=pkey(a,b);const sample=await use('sample');if(!sample){toast('AI works when this page is opened in Claude.');return}btn&&(btn.disabled=true);
 try{const r=await sample(`Write a concise tarot card-combination note (60 to 90 words, plain English, no headings) for ${byId[a].name} together with ${byId[b].name} in the Rider-Waite tradition. Cover: the combined theme, what it suggests in love, in work or money, and one piece of advice. Card A: ${byId[a].up}. Card B: ${byId[b].up}.`,{modelTier:'quick',cache:false});
  const o={id:k,a,b,text:r.text.trim(),src:'ai',ts:Date.now()};await put('pairs',o);toast('Pair saved to your pairs book.');return o}catch{toast('Could not write the pair. Try again.')}finally{btn&&(btn.disabled=false)}}
function pairsBookHTML(){const q=(pairsQ||'').toLowerCase();const L=sortBy(D.pairs.filter(p=>!q||(byId[p.a].name+' '+byId[p.b].name+' '+p.text).toLowerCase().includes(q)),p=>p.ts,-1);
 return `<div class="row"><input class="inp" id="pb-q" type="search" placeholder="Search your pairs book" style="flex:1 1 240px" value="${esc(pairsQ)}"><button class="btn sm" id="pb-new">Write a new pair</button></div>
 <div class="list" style="margin-top:12px">${L.map(p=>`<div class="li" style="grid-template-columns:auto minmax(0,1fr) auto"><div class="row" style="gap:4px;flex-wrap:nowrap"><img src="${img(p.a)}" alt="" style="width:34px;border-radius:3px"><img src="${img(p.b)}" alt="" style="width:34px;border-radius:3px"></div><div><b>${esc(byId[p.a].name)} + ${esc(byId[p.b].name)}</b> ${p.src==='me'?'<span class="tag sun">edited by you</span>':''}<div class="m" style="white-space:pre-wrap">${esc(p.text)}</div></div><div class="row"><button class="btn sm ghost" data-pedit="${esc(p.id)}">Edit</button></div></div>`).join('')||'<p class="empty">Your pairs book is empty. Pairs are added from “How neighbouring cards affect each other” in any reading, automatically after an AI interpretation, or with “Write a new pair”.</p>'}</div>`}
let pairsQ='';
function editPair(p){formOv('Edit pair: '+byId[p.a].name+' + '+byId[p.b].name,[['text','Your note on this pair','textarea']],p,async v=>{await put('pairs',{...p,text:v.text,src:'me',ts:Date.now()});toast('Pair updated.')})}
function newPair(){let a=null;openOv('Choose two cards',`<p class="hint" style="margin-top:0" id="np-h">Tap the first card.</p><div class="plist" id="np"></div>`,true);
 $('#np').innerHTML=C.map(c=>`<button class="pc" data-id="${c.id}"><img src="${img(c.id)}" alt="" loading="lazy"><span>${esc(c.name)}</span></button>`).join('');
 $('#np').onclick=async e=>{const b=e.target.closest('[data-id]');if(!b)return;if(!a){a=b.dataset.id;b.disabled=true;$('#np-h').textContent='Now tap the second card.';return}const id=b.dataset.id;$('#np-h').textContent='Writing...';const p=await pairWrite(a,id,null);closeOv();if(p)editPair(p)}}
async function autoPairs(){const A=analyse(S);if(!A)return;const todo=A.pairs.filter(x=>!D.pairs.some(p=>p.id===pkey(x.a.c.id,x.b.c.id))).slice(0,3);for(const x of todo)await pairWrite(x.a.c.id,x.b.c.id,null)}

/* ---------- present mode ---------- */
function present(){syncInputs();const A=analyse(S);if(!A){toast('Place some cards first.');return}let i=-1;
 const w=document.createElement('div');w.id='present';document.body.appendChild(w);
 const draw=()=>{const one=i>=0?A.open[i]:null;
  w.innerHTML=`<canvas class="pcv"></canvas><button class="x" id="pr-x" aria-label="Exit">×</button><div class="pr-in">${S.question?`<p class="pr-q">${esc(S.question)}</p>`:''}
  ${one?`<div class="pr-one">${cardHTML(one.c,{rev:one.rev,cls:'tz'})}<div><p class="pr-p">${esc(one.p)}</p><h2>${esc(one.c.name)}${one.rev?' <span class="tag red">Reversed</span>':''}</h2><p class="pr-k">${esc(one.rev?one.c.rev:one.c.up)}</p>${focusText(one.c,one.rev,S.focus)?`<p>${esc(focusText(one.c,one.rev,S.focus).t)}</p>`:''}<p class="pr-a">${esc(one.c.advice)}</p></div></div>`
  :`<div class="pr-row">${A.open.map((o,j)=>`<button class="pr-c" data-j="${j}">${cardHTML(o.c,{rev:o.rev})}<span>${esc(o.p)}</span></button>`).join('')}</div><p class="pr-s">${esc(storyText(A))}</p>`}
  <div class="row" style="justify-content:center;margin-top:18px"><button class="btn ghost" id="pr-prev">Previous</button><button class="btn" id="pr-next">${i<A.open.length-1?'Next card':'Overview'}</button><button class="btn ghost" id="pr-fs">Full screen</button></div></div>`;
  $('#pr-x').onclick=end;$('#pr-prev').onclick=()=>{i=Math.max(-1,i-1);draw()};$('#pr-next').onclick=()=>{i=i<A.open.length-1?i+1:-1;draw()};
  $('#pr-fs').onclick=()=>{try{w.requestFullscreen&&w.requestFullscreen().catch(()=>toast('Full screen is not allowed here.'))}catch{toast('Full screen is not allowed here.')}};
  w.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{i=+b.dataset.j;draw()});
  stopP&&stopP();stopP=stars($('.pcv',w))};
 let stopP=null;const key=e=>{if(e.key==='Escape')end();else if(e.key==='ArrowRight'){i=i<A.open.length-1?i+1:-1;draw()}else if(e.key==='ArrowLeft'){i=Math.max(-1,i-1);draw()}};
 const end=()=>{stopP&&stopP();removeEventListener('keydown',key);try{document.fullscreenElement&&document.exitFullscreen()}catch{}w.remove()};addEventListener('keydown',key);draw()}

/* ---------- journal ---------- */
let jmonth=today().slice(0,7);
const MOODS=['Low','Heavy','Okay','Good','Glowing'];
function journal(){const t=today(),e=D.journal.find(j=>j.id===t)||{id:t,date:t,card:dailyCard().id,rev:false};const ms_=[...new Set([today().slice(0,7),...D.journal.map(j=>j.date.slice(0,7))])].sort().reverse();
 const L=sortBy(D.journal.filter(j=>j.date.startsWith(jmonth)),j=>j.date,-1);
 return `<div class="band"><div class="wrap"><div class="top"><div><h2>My tarot journal</h2><p>Your own daily card and reflections. Only you see this.</p></div></div>
 <div class="two" style="max-width:none"><div class="panel"><h3>Today, ${esc(fdate(t))}</h3><div class="daily" style="margin-top:10px"><div style="--cw:120px" class="tz">${cardHTML(byId[e.card],{rev:e.rev})}</div><div><b style="font-family:Cinzel,serif">${esc(byId[e.card].name)}</b>${e.rev?' <span class="tag red">Reversed</span>':''}<p class="m" style="margin:4px 0 8px">${esc(e.rev?byId[e.card].rev:byId[e.card].up)}</p><div class="row"><button class="btn sm" id="j-draw">Draw my own card</button><button class="btn sm ghost" id="j-pick">Choose card</button></div></div></div>
  <label class="f" style="margin-top:14px">Mood<div class="chips" id="j-mood">${MOODS.map((m,i)=>`<button type="button" class="chip" data-m="${i+1}" aria-pressed="${e.mood==i+1}">${m}</button>`).join('')}</div></label>
  <label class="f" style="margin-top:12px">What does this card say to me today?<textarea class="inp" id="j-txt" style="min-height:120px" placeholder="Feelings, insights, what happened...">${esc(e.text||'')}</textarea></label>
  <div class="row" style="margin-top:10px"><button class="btn blue" id="j-save">Save entry</button><span class="hint" id="j-h"></span></div></div>
 <div class="panel"><div class="row" style="justify-content:space-between"><h3>Month summary</h3><select class="inp" id="j-m" style="width:auto">${ms_.map(m=>`<option value="${m}" ${m===jmonth?'selected':''}>${new Date(m+'-01T00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</option>`).join('')}</select></div>${jSummary(L)}<button class="btn sm red" id="j-ai" ${L.length?'':'disabled'} style="margin-top:10px">AI reflection on this month</button><div id="j-out" class="out"></div></div></div>
 <h3 style="margin:24px 0 10px">Entries</h3><div class="list">${L.map(j=>`<div class="li" style="grid-template-columns:40px minmax(0,1fr)"><img src="${img(j.card)}" alt="" style="width:40px;border-radius:3px;${j.rev?'transform:rotate(180deg)':''}"><div><b>${esc(fdate(j.date))}</b> · ${esc(byId[j.card].name)} ${j.mood?`<span class="tag">${MOODS[j.mood-1]}</span>`:''}<div class="m" style="white-space:pre-wrap">${esc((j.text||'').slice(0,300))}</div></div></div>`).join('')||'<p class="empty">No entries this month yet.</p>'}</div></div></div>`}
function jSummary(L){if(!L.length)return'<p class="empty">Write a few entries to see your patterns.</p>';const cnt={},su={},mj=L.filter(j=>byId[j.card].arc==='major').length;L.forEach(j=>{cnt[j.card]=(cnt[j.card]||0)+1;const s=byId[j.card].suit||'Major';su[s]=(su[s]||0)+1});
 const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,3),mood=L.filter(j=>j.mood),avg=mood.length?mood.reduce((s,j)=>s+j.mood,0)/mood.length:0;
 return `<p>${L.length} entries · ${mj} Major Arcana · ${Object.entries(su).map(([k,v])=>k+' '+v).join(', ')}</p>${avg?`<p>Average mood: <b>${MOODS[Math.round(avg)-1]}</b></p>`:''}${top.filter(x=>x[1]>1).length?`<p>Cards that kept returning: ${top.filter(x=>x[1]>1).map(([k,v])=>`<b>${esc(byId[k].name)}</b> (${v}×)`).join(', ')}</p>`:''}`}
AFTER.journal=()=>{const t=today();let e={...(D.journal.find(j=>j.id===t)||{id:t,date:t,card:dailyCard().id,rev:false})};
 const keep=()=>({...e,text:$('#j-txt').value});
 $('#j-draw').onclick=()=>{const id=rshuffle(C.map(c=>c.id))[0];e={...keep(),card:id,rev:revMode()!=='none'&&Math.random()<.5};put('journal',e)};
 $('#j-pick').onclick=()=>{openOv('Choose your card',`<div class="plist">${C.map(c=>`<button class="pc" data-id="${c.id}"><img src="${img(c.id)}" alt="" loading="lazy"><span>${esc(c.name)}</span></button>`).join('')}</div>`,true);$('.plist',sheet).onclick=ev=>{const b=ev.target.closest('[data-id]');if(b){e={...keep(),card:b.dataset.id,rev:false};closeOv();put('journal',e)}}};
 $('#j-mood').onclick=ev=>{const b=ev.target.closest('[data-m]');if(!b)return;e.mood=+b.dataset.m;$$('#j-mood .chip').forEach(x=>x.setAttribute('aria-pressed',x===b))};
 $('#j-save').onclick=async()=>{await put('journal',keep());const r=$('#j-save').getBoundingClientRect();burst(r.left+r.width/2,r.top);toast('Journal saved.')};
 $('#j-m').onchange=ev=>{jmonth=ev.target.value;route(true)};
 $('#j-ai').onclick=async ev=>{const L=D.journal.filter(j=>j.date.startsWith(jmonth));const out=$('#j-out');out.innerHTML='<span class="dots"><i></i><i></i><i></i></span>';
  const t2=await ask([{role:'user',content:`You are a kind tarot mentor. Reflect on ${settings.reader}'s tarot journal for ${jmonth}: themes, repeated cards, mood pattern, what the cards may be teaching her, and 3 gentle suggestions for next month. Warm English, about 200 words, "## " headings.\n${L.map(j=>`${j.date}: ${byId[j.card].name}${j.rev?' (reversed)':''}${j.mood?', mood '+MOODS[j.mood-1]:''}. ${j.text||''}`).join('\n')}`}],ev.currentTarget,out,x=>md(x));if(t2)out.innerHTML=md(t2)}};

/* ---------- learn ---------- */
let LQ=null;
function learn(){return `<div class="band"><div class="wrap"><div class="top"><div><h2>Learn</h2><p>Flashcards and quizzes for practice, or for teaching students.</p></div></div>
 <div class="chips" id="l-set" style="margin-bottom:14px">${['All 78','Major Arcana','Wands','Cups','Swords','Pentacles','Court cards'].map((x,i)=>`<button class="chip" data-s="${i}" aria-pressed="${i===(learnSet||0)}">${x}</button>`).join('')}</div>
 <div class="two" style="max-width:none"><div class="panel"><h3>Flashcards</h3><p class="hint">Tap the card to turn it over.</p><div id="fc" style="display:grid;justify-items:center;gap:12px;margin-top:10px"></div></div>
 <div class="panel"><h3>Quiz</h3><div class="row"><select class="inp" id="q-type" style="width:auto"><option value="name">Picture → name</option><option value="mean">Meaning → card</option><option value="rev">Reversed meaning → card</option></select><button class="btn red" id="q-go">Start 10 questions</button></div><div id="quiz" style="margin-top:14px"></div><p class="hint" id="q-best"></p></div></div></div></div>`}
let learnSet=0,fcI=0,fcDeck=[];
const learnPool=()=>C.filter(c=>[()=>1,()=>c.arc==='major',()=>c.suit==='Wands',()=>c.suit==='Cups',()=>c.suit==='Swords',()=>c.suit==='Pentacles',()=>c.arc==='minor'&&c.num>10][learnSet]());
function fcDraw(){const c=byId[fcDeck[fcI%fcDeck.length]];$('#fc').innerHTML=`<div style="--cw:170px">${cardHTML(c,{btn:true,down:true,attr:'id="fc-c"'})}</div><div id="fc-a" class="hint" style="text-align:center;min-height:70px">Who is this?</div><div class="row"><button class="btn sm ghost" id="fc-p">Previous</button><span class="hint">${fcI%fcDeck.length+1} / ${fcDeck.length}</span><button class="btn sm" id="fc-n">Next</button></div>`;
 const b=$('#fc-c');b.querySelector('.in').style.transform='rotateY(180deg)';b.classList.remove('down');b.onclick=()=>{b.querySelector('.in').style.transform='';$('#fc-a').innerHTML=`<b style="font-family:Cinzel,serif;font-size:18px;color:var(--ink)">${esc(c.name)}</b><br>${esc(c.up)}<br><span class="m">Reversed: ${esc(c.rev)}</span>`};
 $('#fc-n').onclick=()=>{fcI++;fcDraw()};$('#fc-p').onclick=()=>{fcI=(fcI-1+fcDeck.length)%fcDeck.length;fcDraw()}}
function qDraw(){const q=LQ.qs[LQ.i];if(!q){const best=+(localStorage.getItem('shubra-quiz-best')||0);const sc=LQ.score;try{if(sc>best)localStorage.setItem('shubra-quiz-best',sc)}catch{}$('#quiz').innerHTML=`<h3>${sc} / ${LQ.qs.length}</h3><p>${sc>=9?'Superb! You know these cards deeply.':sc>=6?'Well done. A little more practice and they will stick.':'Keep going; flashcards help a lot.'}</p>`;if(sc>=8){const r=$('#quiz').getBoundingClientRect();burst(r.left+r.width/2,r.top+20)}return}
 const t=LQ.type;$('#quiz').innerHTML=`<p class="hint">Question ${LQ.i+1} of ${LQ.qs.length} · score ${LQ.score}</p>${t==='name'?`<div style="--cw:120px;margin:8px 0">${cardHTML(q.c)}</div><p><b>Which card is this?</b></p>`:`<p style="font-size:19px"><b>“${esc(t==='rev'?q.c.rev:q.c.up)}”</b></p><p class="hint">Which card${t==='rev'?' (reversed)':''} has this meaning?</p>`}
 <div class="list">${q.opts.map(o=>`<button class="li" data-o="${o.id}" style="text-align:left;cursor:pointer;font:inherit;color:inherit">${esc(o.name)}</button>`).join('')}</div>`;
 $('#quiz').onclick=e=>{const b=e.target.closest('[data-o]');if(!b||LQ.lock)return;LQ.lock=true;const ok=b.dataset.o===q.c.id;if(ok)LQ.score++;b.style.borderColor=ok?'var(--good)':'var(--red)';b.style.background=ok?'rgba(95,211,154,.15)':'rgba(196,52,43,.15)';if(!ok){const r=$(`[data-o="${q.c.id}"]`,$('#quiz'));r.style.borderColor='var(--good)'}setTimeout(()=>{LQ.i++;LQ.lock=false;qDraw()},ok?600:1400)}}
AFTER.learn=()=>{fcDeck=rshuffle(learnPool().map(c=>c.id));fcI=0;fcDraw();
 $('#l-set').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;learnSet=+b.dataset.s;route(true)};
 try{const b=localStorage.getItem('shubra-quiz-best');if(b)$('#q-best').textContent='Best score: '+b+' / 10'}catch{}
 $('#q-go').onclick=()=>{const pool=learnPool(),qs=rshuffle(pool).slice(0,10).map(c=>({c,opts:rshuffle([c,...rshuffle(C.filter(x=>x.id!==c.id&&(pool.length>12?pool.includes(x):true))).slice(0,3)])}));LQ={type:$('#q-type').value,qs,i:0,score:0};qDraw()}};

/* ---------- PIN lock ---------- */
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
let unlocked=false,lastAct=Date.now();
function lockScreen(){if(!settings.pinHash||$('#lock'))return;unlocked=false;const w=document.createElement('div');w.id='lock';w.innerHTML=`<div class="lockbox">${EMB.replace('class="emb"','class="emb" style="width:110px;height:110px"')}<h2>${esc(settings.biz)}</h2><p>Enter your 4-digit PIN</p><input id="pin-in" type="password" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN"><p class="hint" id="pin-h"></p></div>`;document.body.appendChild(w);
 const i=$('#pin-in');setTimeout(()=>i.focus(),50);i.oninput=async()=>{if(i.value.length===4){if(await sha(i.value+'|tarot')===settings.pinHash){unlocked=true;lastAct=Date.now();w.classList.add('out');setTimeout(()=>w.remove(),400)}else{i.value='';$('#pin-h').textContent='Wrong PIN. Try again.';w.querySelector('.lockbox').animate([{transform:'translateX(-8px)'},{transform:'translateX(8px)'},{transform:'none'}],{duration:300})}}}}
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{lastAct=Date.now()},true));
setInterval(()=>{if(settings.pinHash&&unlocked&&Date.now()-lastAct>15*60e3)lockScreen()},30e3);
document.addEventListener('visibilitychange',()=>{if(document.hidden)lastAct=Math.min(lastAct,Date.now()-14*60e3)});
function pinSettings(){return `<div class="panel" style="margin-top:22px"><h3>PIN lock</h3><p class="hint">A privacy screen when the studio opens and after 15 minutes away. It hides the screen; it is not encryption.</p><div class="row"><input class="inp" id="pin-new" type="password" inputmode="numeric" maxlength="4" placeholder="New 4-digit PIN" style="width:180px"><button class="btn blue" type="button" id="pin-set">${settings.pinHash?'Change PIN':'Set PIN'}</button>${settings.pinHash?'<button class="btn ghost" type="button" id="pin-off">Remove PIN</button>':''}</div></div>`}
function wirePin(){$('#pin-set').onclick=async()=>{const v=$('#pin-new').value;if(!/^\d{4}$/.test(v)){toast('PIN must be 4 digits.');return}settings.pinHash=await sha(v+'|tarot');await putSettings();unlocked=true;toast('PIN set.')};
 const o=$('#pin-off');if(o)o.onclick=e=>confirmBtn(e.currentTarget,async()=>{settings.pinHash='';await putSettings();toast('PIN removed.')})}

/* ---------- invoices ---------- */
let qrLib=null;
function loadQR(){if(window.QRCode)return Promise.resolve();if(qrLib)return qrLib;qrLib=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)});return qrLib}
async function qrData(text){await loadQR();const d=document.createElement('div');new QRCode(d,{text,width:180,height:180,correctLevel:QRCode.CorrectLevel.M});const cv=$('canvas',d);return cv?cv.toDataURL('image/png'):($('img',d)||{}).src}
async function invoice(p){const c=cl(p.clientId)||{name:p.clientName||'Client'};const no='INV-'+(p.date||today()).replace(/-/g,'')+'-'+p.id.slice(-4).toUpperCase();
 const upi=settings.upi?`upi://pay?pa=${encodeURIComponent(settings.upi)}&pn=${encodeURIComponent(settings.biz)}&am=${Number(p.amount||0).toFixed(2)}&cu=INR&tn=${encodeURIComponent(no)}`:'';
 let qr='';if(upi&&p.status==='Pending'){try{qr=await qrData(upi)}catch{toast('QR code could not be made; the UPI ID is still shown.')}}
 const html=`<div style="display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap"><div><h1>${esc(settings.biz)}</h1><p class="m">${esc(settings.reader)}${settings.phone?' · '+esc(settings.phone):''}${settings.email?' · '+esc(settings.email):''}</p></div><div style="text-align:right"><h2 style="border:0;margin:0">${p.status==='Paid'?'RECEIPT':'INVOICE'}</h2><p class="m">${no}<br>${esc(fdate(p.date))}</p></div></div>
 <h2>Billed to</h2><p>${esc(c.name)}${c.phone?'<br>'+esc(c.phone):''}${c.email?'<br>'+esc(c.email):''}</p>
 <table><tr><th>Service</th><th>Method</th><th style="text-align:right">Amount</th></tr><tr><td>${esc(p.service||'Tarot session')}</td><td>${esc(p.method||'')}</td><td style="text-align:right">${money(p.amount)}</td></tr><tr><td colspan="2"><b>Total</b></td><td style="text-align:right"><b>${money(p.amount)}</b></td></tr></table>
 <p><b>Status:</b> ${esc(p.status)}</p>${p.status==='Pending'&&settings.upi?`<div style="display:flex;gap:18px;align-items:center;margin-top:16px">${qr?`<img src="${qr}" alt="UPI QR" width="160" height="160">`:''}<div><b>Pay by UPI</b><br>UPI ID: ${esc(settings.upi)}<br><span class="m">Scan with any UPI app (GPay, PhonePe, Paytm)</span></div></div>`:''}
 <p class="disc">Thank you for your trust. ${DISC}</p>`;
 reportOv((p.status==='Paid'?'Receipt ':'Invoice ')+no,html,`${settings.biz}\n${p.status==='Paid'?'Receipt':'Invoice'} ${no}\n${c.name}\n${p.service||'Tarot session'}: ${money(p.amount)}\nStatus: ${p.status}${settings.upi?'\nUPI: '+settings.upi:''}`,no+'.html');
 if(c.phone){const a=document.createElement('a');a.className='btn';a.target='_blank';a.rel='noopener';a.textContent='Send on WhatsApp';a.href=wa(c.phone,`Hi ${(c.name||'').split(' ')[0]}, ${p.status==='Paid'?'thank you for your payment of':'here are the details for your session fee of'} ${money(p.amount)} (${p.service||'tarot session'}).${p.status==='Pending'&&settings.upi?` You can pay by UPI to ${settings.upi}.`:''} Warmly, ${settings.reader}`);$('#rp-cp').after(a)}}

function mandalaSVG(){const G=['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
 const pet=(n,r,len,wid,cls)=>[...Array(n)].map((_,i)=>`<path class="${cls}" transform="rotate(${i*360/n} 200 200)" d="M200 ${200-r}C${200+wid} ${200-r-len*.35} ${200+wid*.6} ${200-r-len*.85} 200 ${200-r-len}C${200-wid*.6} ${200-r-len*.85} ${200-wid} ${200-r-len*.35} 200 ${200-r}Z"/>`).join('');
 return `<svg class="mandala" viewBox="0 0 400 400" aria-hidden="true"><defs><radialGradient id="mg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6d6" stop-opacity=".9"/><stop offset=".35" stop-color="#f6d35b" stop-opacity=".35"/><stop offset="1" stop-color="#f2c12e" stop-opacity="0"/></radialGradient><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset="1" stop-color="#e8a91d"/></linearGradient></defs>
 <circle cx="200" cy="200" r="190" fill="url(#mg)" class="m-glow"/>
 <g class="m-outer"><circle cx="200" cy="200" r="188" fill="none" stroke="#f2c12e" stroke-opacity=".55" stroke-width="1.2"/><circle cx="200" cy="200" r="152" fill="none" stroke="#f2c12e" stroke-opacity=".45"/>
 ${G.map((g,i)=>{const a=(i*30-75)*Math.PI/180,b=(i*30-90)*Math.PI/180;return `<text x="${(200+170*Math.cos(a)).toFixed(1)}" y="${(200+170*Math.sin(a)).toFixed(1)}" fill="#f6d35b" font-size="22" text-anchor="middle" dominant-baseline="central">${g}︎</text><line x1="${(200+152*Math.cos(b)).toFixed(1)}" y1="${(200+152*Math.sin(b)).toFixed(1)}" x2="${(200+188*Math.cos(b)).toFixed(1)}" y2="${(200+188*Math.sin(b)).toFixed(1)}" stroke="#f2c12e" stroke-opacity=".5"/>`}).join('')}</g>
 <g class="m-mid"><circle cx="200" cy="200" r="138" fill="none" stroke="#f2c12e" stroke-opacity=".5" stroke-dasharray="2 7" stroke-width="2"/>${[...Array(24)].map((_,i)=>{const a=i*15*Math.PI/180;return `<circle cx="${(200+126*Math.cos(a)).toFixed(1)}" cy="${(200+126*Math.sin(a)).toFixed(1)}" r="${i%2?1.6:2.8}" fill="#f6d35b" fill-opacity=".8"/>`}).join('')}</g>
 <g class="m-lotus"><g fill="none" stroke="url(#pg)" stroke-width="1.6">${pet(16,40,72,22,'p1')}</g><g fill="url(#pg)" fill-opacity=".28" stroke="url(#pg)" stroke-width="1.8">${pet(8,22,76,30,'p2')}</g><g fill="url(#pg)" fill-opacity=".55" stroke="#fff1b8" stroke-width="1">${pet(8,10,46,18,'p3')}</g><circle cx="200" cy="200" r="16" fill="#fff6d6"/><circle cx="200" cy="200" r="26" fill="none" stroke="#fff1b8" stroke-opacity=".7"/></g></svg>`}

/* ---------- motion ---------- */
function burst(x,y){if(RM)return;for(let i=0;i<18;i++){const s=document.createElement('i');s.className='spark';s.style.left=x+'px';s.style.top=y+'px';if(i%3===0)s.style.background='#fff';document.body.appendChild(s);
 const a=Math.random()*6.283,d=40+Math.random()*70;s.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d}px)) scale(.2)`,opacity:0}],{duration:650+Math.random()*400,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=()=>s.remove()}}
document.addEventListener('pointermove',e=>{if(RM||e.pointerType==='touch')return;const el=e.target.closest&&e.target.closest('.tz');if(!el)return;const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
 el.style.transform=`perspective(800px) rotateY(${(x-.5)*20}deg) rotateX(${(.5-y)*20}deg) scale(1.04)`;el.style.setProperty('--mx',(x*100).toFixed(1)+'%');el.style.setProperty('--my',(y*100).toFixed(1)+'%')});
document.addEventListener('pointerout',e=>{const el=e.target.closest&&e.target.closest('.tz');if(el&&!el.contains(e.relatedTarget))el.style.transform=''});
let io=null;function reveal(){if(io)io.disconnect();if(RM||!('IntersectionObserver' in window))return;let fired=0;io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){fired++;x.target.classList.add('on');io.unobserve(x.target)}}),{rootMargin:'0px 0px -40px 0px'});setTimeout(()=>{if(!fired)$$('.reveal').forEach(e=>e.classList.add('on'))},2500);
 $$('#main .panel').filter(el=>!el.closest('#insights')&&!el.closest('.dgrid')&&!el.classList.contains('on')).forEach((el,i)=>{el.classList.add('reveal');el.style.transitionDelay=(i%4)*70+'ms';io.observe(el)})}
function navPill(){const nav=$('.nav');let p=$('.navpill',nav);if(!p){p=document.createElement('div');p.className='navpill';p.style.top='0';nav.prepend(p);nav.classList.add('pilled')}
 const a=$('.nav a[aria-current]');if(!a){p.style.opacity=0;return}p.style.opacity=1;p.style.height=a.offsetHeight+'px';p.style.transform=`translateY(${a.offsetTop}px)`}
addEventListener('resize',()=>navPill());
const EMB=`<svg class="emb" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="eg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset="1" stop-color="#e8a91d"/></linearGradient></defs><g class="ring"><circle cx="50" cy="50" r="46" fill="none" stroke="url(#eg)" stroke-width="1.6" stroke-dasharray="2 5"/></g><g class="ring2"><circle cx="50" cy="50" r="39" fill="none" stroke="url(#eg)" stroke-width="1" opacity=".7"/></g><path class="moon" d="M60 24A28 28 0 1 0 60 76A30 30 0 0 1 60 24Z" fill="url(#eg)"/><path class="star" d="M66 34l2.2 6.8 6.8 2.2-6.8 2.2L66 52l-2.2-6.8L57 43l6.8-2.2z" fill="#fff"/></svg>`;
const splitChars=s=>{let i=0;return s.split(' ').map(w=>`<span style="display:inline-block;white-space:nowrap">${[...w].map(ch=>`<span class="ch" style="--i:${i++}">${esc(ch)}</span>`).join('')}</span>`).join(' ')};
function intro(){let seen=false;try{seen=sessionStorage.getItem('intro')==='1';sessionStorage.setItem('intro','1')}catch{}if(seen||RM)return;
 const ids=['m19','m17','m0','m1','m21','m18','m2'];const d=document.createElement('div');d.id='intro';
 d.innerHTML=`<div style="position:relative;text-align:center"><div class="fanbox">${ids.map(id=>`<img src="${img(id)}" alt="">`).join('')}</div>${EMB}<h1>${splitChars(settings.biz||'SubhBlessing')}</h1><p>Tarot · Clients · Clarity</p></div>`;
 document.body.appendChild(d);$$('#intro .fanbox img').forEach((im,i)=>im.animate([{transform:'rotate(0) translateY(40px)',opacity:0},{transform:`rotate(${(i-3)*16}deg) translateY(${Math.abs(i-3)*6}px)`,opacity:1}],{duration:1200,delay:300+i*90,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'}));
 const end=()=>{d.classList.add('out');setTimeout(()=>d.remove(),700)};d.onclick=end;setTimeout(end,3000)}
function letters(){if(RM)return;$$('#main h1,#main h2').forEach(h=>{if(h.dataset.sp||h.children.length||h.textContent.length>48)return;h.dataset.sp=1;h.classList.add('split');h.setAttribute('aria-label',h.textContent);h.innerHTML=splitChars(h.textContent);$$('.ch',h).forEach(s=>s.setAttribute('aria-hidden','true'))})}
let portalAt=null;document.addEventListener('click',e=>{const a=e.target.closest('.nav a');if(a){portalAt=[e.clientX,e.clientY]}},true);
let lastDust=0;addEventListener('pointermove',e=>{if(RM||e.pointerType!=='mouse')return;const n=performance.now();if(n-lastDust<40)return;lastDust=n;const s=document.createElement('i');s.className='dust';s.style.left=e.clientX-3+'px';s.style.top=e.clientY-3+'px';document.body.appendChild(s);
 s.animate([{transform:'scale(1)',opacity:.9},{transform:`translate(${(Math.random()-.5)*30}px,${10+Math.random()*24}px) scale(.1)`,opacity:0}],{duration:700+Math.random()*300,easing:'ease-out'}).onfinish=()=>s.remove()},{passive:true});
function dealFX(slots,done){const tb=$('#table');if(RM||!tb){done();return}const fx=document.createElement('div');fx.className='deckfx';fx.innerHTML=[0,1,2,3,4,5].map(()=>'<img src="img/back.jpg" alt="">').join('');tb.appendChild(fx);
 const ims=$$('img',fx);ims.forEach((im,i)=>im.animate([{transform:'none'},{transform:`translateX(${i%2?60:-60}px) rotate(${i%2?8:-8}deg)`},{transform:`translateY(${-i*2}px)`},{transform:`translateX(${i%2?-50:50}px) rotate(${i%2?-6:6}deg)`},{transform:`translateY(${-i*2}px)`}],{duration:900,delay:i*25,easing:'ease-in-out',fill:'forwards'}));
 setTimeout(()=>{fx.remove();done()},1000)}
function flyIn(){const tb=$('#table');if(RM||!tb)return;const r0=tb.getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height*.4;
 $$('.slot',tb).forEach((s,i)=>{const r=s.getBoundingClientRect();s.animate([{transform:`translate(${cx-(r.left+r.width/2)}px,${cy-(r.top+r.height/2)}px) rotate(${-10+Math.random()*20}deg) scale(.85)`,opacity:0},{opacity:1,offset:.12},{transform:'none',opacity:1}],{duration:700,delay:i*120,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})})}
function popSlot(i){if(RM)return;const s=$$('#table .slot')[i];if(s)s.animate([{transform:'translateY(-40px) scale(.85)',opacity:0},{transform:'none',opacity:1}],{duration:500,easing:'cubic-bezier(.3,1.4,.5,1)'})}
let ringMoved=false;
function ringSpin(){const r=$('#ring'),box=$('#ringbox');if(!r)return()=>{};let ang=0,vel=0,drag=false,lx=0,run=true,mv=0;const auto=RM?0:-.07;
 box.addEventListener('pointerdown',e=>{drag=true;lx=e.clientX;mv=0;ringMoved=false;box.classList.add('drag')});
 addEventListener('pointermove',e=>{if(!drag)return;const d=e.clientX-lx;lx=e.clientX;mv+=Math.abs(d);if(mv>6)ringMoved=true;ang+=d*.35;vel=d*.35});
 const up=()=>{if(drag){drag=false;box.classList.remove('drag');setTimeout(()=>ringMoved=false,50)}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
 const loop=()=>{if(!run)return;if(!drag){vel*=.95;ang+=auto+vel}r.style.transform=`rotateY(${ang}deg)`;requestAnimationFrame(loop)};requestAnimationFrame(loop);
 return()=>{run=false;removeEventListener('pointerup',up);removeEventListener('pointercancel',up)}}

/* ---------- command palette ---------- */
function palette(){if($('.pal'))return;const P=[['Home','home'],['Dashboard','dashboard'],['Reading','reading'],['Clients','clients'],['Appointments','appts'],['Payments','payments'],['Shub AI','ai'],['78 Cards','cards'],['Library','library']];
 const A=[['New reading',()=>{newReading();go('reading')}],['Add client',()=>editClient()],['Book appointment',()=>editAppt()],['Add payment',()=>editPay()],['Add expense',()=>editExp()],['Settings and backup',()=>editSettings()]];
 const w=document.createElement('div');w.className='pal';w.innerHTML='<div role="dialog" aria-label="Search"><input placeholder="Search clients, cards, pages or actions..." aria-label="Search"><ul role="listbox"></ul></div>';document.body.appendChild(w);
 const inp=$('input',w),ul=$('ul',w);let items=[],sel=0;
 const close=()=>w.remove();
 const draw=()=>{const q=inp.value.toLowerCase().trim();
  items=[...A.filter(([l])=>!q||l.toLowerCase().includes(q)).map(([l,f])=>({l,s:'Action',f})),...P.filter(([l])=>!q||l.toLowerCase().includes(q)).map(([l,h])=>({l,s:'Page',f:()=>go(h)})),
   ...(q?D.clients.filter(c=>[c.name,c.phone,c.city].join(' ').toLowerCase().includes(q)).slice(0,8).map(c=>({l:c.name,s:'Client',f:()=>go('client-'+c.id)})):[]),
   ...(q?C.filter(c=>c.name.toLowerCase().includes(q)).slice(0,8).map(c=>({l:c.name,s:'Card',im:c.id,f:()=>openCard(c.id)})):[])];
  sel=Math.min(sel,Math.max(0,items.length-1));
  ul.innerHTML=items.map((x,i)=>`<li role="option" data-i="${i}" aria-selected="${i===sel}">${x.im?`<img src="${img(x.im)}" alt="">`:''}<span>${esc(x.l)}</span><small>${x.s}</small></li>`).join('')||'<li>No results</li>'};
 draw();inp.focus();inp.oninput=()=>{sel=0;draw()};
 inp.onkeydown=e=>{if(e.key==='ArrowDown'){sel=Math.min(items.length-1,sel+1);draw();e.preventDefault()}else if(e.key==='ArrowUp'){sel=Math.max(0,sel-1);draw();e.preventDefault()}else if(e.key==='Enter'&&items[sel]){close();items[sel].f()}else if(e.key==='Escape')close()};
 ul.onclick=e=>{const li=e.target.closest('[data-i]');if(li){close();items[+li.dataset.i].f()}};w.onclick=e=>{if(e.target===w)close()}}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();palette()}});

AFTER.library=()=>{const w=()=>{const pb=$('#pbook');if(!pb)return;$('#pb-q').oninput=e=>{pairsQ=e.target.value;const p=e.target.selectionStart;pb.innerHTML=pairsBookHTML();w();const q=$('#pb-q');q.focus();q.setSelectionRange(p,p)};$('#pb-new').onclick=newPair};w()};

/* ---------- cosmic sky ---------- */
function cosmos(){const cv=$('#cosmos');if(!cv)return;const ctx=cv.getContext('2d');let W,H,dpr,stars=[],shoot=null,t0=performance.now(),run=true;
 const CONS=[{n:'Orion',x:.12,y:.22,s:.16,p:[[.2,.05],[.75,.1],[.42,.45],[.5,.47],[.58,.49],[.22,.95],[.8,.9]],l:[[0,2],[1,4],[2,3],[3,4],[2,5],[4,6],[0,1]]},
  {n:'Big Dipper',x:.62,y:.08,s:.2,p:[[0,.3],[.18,.25],[.33,.32],[.48,.38],[.52,.62],[.78,.68],[.82,.42]],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]},
  {n:'Cassiopeia',x:.82,y:.5,s:.12,p:[[0,.2],[.25,.75],[.5,.35],[.75,.8],[1,.25]],l:[[0,1],[1,2],[2,3],[3,4]]},
  {n:'Scorpius',x:.32,y:.68,s:.18,p:[[0,0],[.12,.15],[.2,.35],[.3,.55],[.45,.7],[.62,.78],[.78,.72],[.86,.58],[.8,.45]],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8]]},
  {n:'Leo',x:.46,y:.3,s:.14,p:[[0,.4],[.15,.2],[.35,.15],[.4,.35],[.3,.55],[.75,.6],[1,.75],[.7,.35]],l:[[0,1],[1,2],[2,3],[3,4],[4,0],[4,5],[5,6],[6,7],[7,3]]}];
 const PL=[{x:.93,y:.1,r:26,c1:'#f3d9a0',c2:'#8a6a2a',ring:true,sp:.00004},{x:.06,y:.78,r:22,c1:'#8fb4ff',c2:'#1b2f88',sp:.00006},{x:.72,y:.86,r:12,c1:'#ff9a7a',c2:'#7a1f14',sp:.00008}];
 const GLY=['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'].map(g=>g+'︎');
 const size=()=>{dpr=Math.min(1.5,devicePixelRatio||1);W=cv.width=innerWidth*dpr;H=cv.height=innerHeight*dpr;const n=Math.round(Math.min(260,W*H/(9000*dpr*dpr)));stars=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,r:(Math.random()*1.3+.25)*dpr,p:Math.random()*6.28,s:.4+Math.random()*1.4,c:Math.random()<.15?'#f6d35b':Math.random()<.2?'#a9c1ff':'#ffffff'}))};
 size();addEventListener('resize',size);
 const planet=(p,t)=>{const x=p.x*W+Math.sin(t*p.sp*6)*8*dpr,y=p.y*H-scrollY*.04*dpr+Math.cos(t*p.sp*5)*6*dpr,r=p.r*dpr;
  const g=ctx.createRadialGradient(x-r*.4,y-r*.4,r*.1,x,y,r);g.addColorStop(0,p.c1);g.addColorStop(1,p.c2);ctx.globalAlpha=.85;
  if(p.ring){ctx.save();ctx.translate(x,y);ctx.rotate(-.35);ctx.strokeStyle='rgba(243,217,160,.55)';ctx.lineWidth=3*dpr;ctx.beginPath();ctx.ellipse(0,0,r*1.9,r*.5,0,Math.PI,2*Math.PI);ctx.stroke();ctx.restore()}
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.fill();
  if(p.ring){ctx.save();ctx.translate(x,y);ctx.rotate(-.35);ctx.strokeStyle='rgba(243,217,160,.7)';ctx.lineWidth=3*dpr;ctx.beginPath();ctx.ellipse(0,0,r*1.9,r*.5,0,0,Math.PI);ctx.stroke();ctx.restore()}
  ctx.globalAlpha=.25;ctx.fillStyle=p.c1;ctx.beginPath();ctx.arc(x,y,r*1.6,0,6.283);ctx.fill();ctx.globalAlpha=1};
 const draw=now=>{if(!run)return;const t=now-t0;ctx.clearRect(0,0,W,H);
  for(const s of stars){ctx.globalAlpha=RM?.7:.25+.75*Math.abs(Math.sin(s.p+t/1000*s.s));ctx.fillStyle=s.c;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.283);ctx.fill()}
  CONS.forEach((k,i)=>{const sz=k.s*Math.min(W,H*1.6),ox=k.x*W,oy=k.y*H-scrollY*.02*dpr,a=RM?.5:.35+.25*Math.sin(t/2600+i);ctx.globalAlpha=a*.45;ctx.strokeStyle='#f2c12e';ctx.lineWidth=.8*dpr;ctx.beginPath();k.l.forEach(([u,v])=>{ctx.moveTo(ox+k.p[u][0]*sz,oy+k.p[u][1]*sz*.8);ctx.lineTo(ox+k.p[v][0]*sz,oy+k.p[v][1]*sz*.8)});ctx.stroke();
   ctx.globalAlpha=a;ctx.fillStyle='#fff6d6';k.p.forEach(([u,v])=>{ctx.beginPath();ctx.arc(ox+u*sz,oy+v*sz*.8,1.8*dpr,0,6.283);ctx.fill()});ctx.globalAlpha=a*.5;ctx.font=`${11*dpr}px Cinzel,serif`;ctx.fillText(k.n,ox,oy-8*dpr)});
  const zr=Math.min(W,H)*.42,zx=W*.98,zy=H*1.02,ang=RM?0:t/90000;ctx.globalAlpha=.13;ctx.strokeStyle='#f2c12e';ctx.lineWidth=1.2*dpr;[1,.82,.64].forEach(f=>{ctx.beginPath();ctx.arc(zx,zy,zr*f,0,6.283);ctx.stroke()});
  for(let i=0;i<12;i++){const a2=ang+i*Math.PI/6;ctx.beginPath();ctx.moveTo(zx+Math.cos(a2)*zr*.64,zy+Math.sin(a2)*zr*.64);ctx.lineTo(zx+Math.cos(a2)*zr,zy+Math.sin(a2)*zr);ctx.stroke();
   const b=a2+Math.PI/12;ctx.save();ctx.globalAlpha=.22;ctx.fillStyle='#f6d35b';ctx.font=`${22*dpr}px serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.translate(zx+Math.cos(b)*zr*.91,zy+Math.sin(b)*zr*.91);ctx.rotate(b+Math.PI/2);ctx.fillText(GLY[i],0,0);ctx.restore()}
  ctx.globalAlpha=1;PL.forEach(p=>planet(p,t));
  if(!RM){if(!shoot&&Math.random()<.004)shoot={x:Math.random()*W*.7+W*.2,y:Math.random()*H*.35,vx:-(6+Math.random()*5)*dpr,vy:(2.5+Math.random()*2)*dpr,l:1};
   if(shoot){const s=shoot;const g=ctx.createLinearGradient(s.x,s.y,s.x-s.vx*14,s.y-s.vy*14);g.addColorStop(0,'rgba(255,246,214,'+s.l+')');g.addColorStop(1,'rgba(255,246,214,0)');ctx.strokeStyle=g;ctx.lineWidth=2*dpr;ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x-s.vx*14,s.y-s.vy*14);ctx.stroke();s.x+=s.vx;s.y+=s.vy;s.l-=.012;if(s.l<=0||s.x<0||s.y>H)shoot=null}}
  if(!RM)requestAnimationFrame(draw)};
 requestAnimationFrame(draw);if(RM){addEventListener('scroll',()=>requestAnimationFrame(draw),{passive:true})}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)run=false;else if(!run){run=true;if(!RM)requestAnimationFrame(draw)}})}


/* ---------- cloud sync + booking requests (only on the hosted website) ---------- */
const SRV=!!window.SB_SERVER;
let SV={upd:{}},dirty=new Set(),flushT=null,REQ=[],syncState='';
try{SV.upd=JSON.parse(localStorage.getItem('sb-sync')||'{}')}catch{}
const saveSV=()=>{try{localStorage.setItem('sb-sync',JSON.stringify(SV.upd))}catch{}};
function setSync(s){syncState=s;const e=$('#syncst');if(e)e.textContent=s}
function markDirty(col){if(!SRV)return;SV.upd[col]=Date.now();saveSV();dirty.add(col);clearTimeout(flushT);flushT=setTimeout(flush,1200);setSync('Saving...')}
async function flush(){const cols=[...dirty];dirty.clear();
 for(const col of cols){const items=col==='meta'?{settings,cardNotes:NOTES,daily}:D[col];
  try{const r=await fetch('/api/data?col='+col,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({updated:SV.upd[col],items})});
   if(r.status===401){location.href='/login?next=/studio/';return}if(!r.ok)throw 0}catch{dirty.add(col)}}
 if(dirty.size){setSync('Offline: will retry');clearTimeout(flushT);flushT=setTimeout(flush,15000)}else setSync('All changes saved to the cloud')}
async function pull(){if(!SRV)return;try{const r=await fetch('/api/data');if(r.status===401){location.href='/login?next=/studio/';return}
 if(r.status===503){setSync('Cloud storage is not connected: data stays in this browser');return}if(!r.ok)throw 0;const s=await r.json();let changed=false;
 for(const col of [...COLS,'meta']){const sv=s[col],lu=SV.upd[col]||0;
  if(sv&&sv.updated>lu){if(col==='meta'){const m=sv.items||{};if(m.settings)settings={...settings,...m.settings};if(m.cardNotes){NOTES=m.cardNotes;try{localStorage.setItem('shubra-notes',JSON.stringify(NOTES))}catch{}}if(m.daily)daily=m.daily}else D[col]=Array.isArray(sv.items)?sv.items:[];SV.upd[col]=sv.updated;changed=true}
  else if(lu>(sv?sv.updated:0)||(!sv&&(col==='meta'||D[col].length))){SV.upd[col]=SV.upd[col]||Date.now();dirty.add(col)}}
 saveSV();if(changed){lsSave();rerender()}if(dirty.size){clearTimeout(flushT);flushT=setTimeout(flush,300)}else setSync('All changes saved to the cloud')}catch{setSync('Offline: working from this browser')}}
async function pullReq(){if(!SRV)return;try{const r=await fetch('/api/bookings');if(!r.ok)return;const L=await r.json();const k=JSON.stringify(L.map(x=>x.id));if(k!==JSON.stringify(REQ.map(x=>x.id))){REQ=L;badge();if(['home','appts'].includes(cur||'home'))rerender()}}catch{}}
function badge(){const a=$('.nav a[data-v="appts"]');if(!a)return;let b=$('.rbadge',a);if(!REQ.length){b&&b.remove();return}if(!b){b=document.createElement('span');b.className='rbadge';a.appendChild(b)}b.textContent=REQ.length}
function reqHTML(){if(!REQ.length)return'';return `<div class="panel" style="margin-bottom:22px;border-color:rgba(242,193,46,.5)"><h3 style="margin-bottom:10px">New booking requests (${REQ.length})</h3><div class="list">${REQ.map(r=>{const w=wa(r.phone,`Hi ${(r.name||'').split(' ')[0]}, thank you for booking with ${settings.biz}. `);return `<div class="li"><div><b>${esc(r.name)}</b> <span class="tag sun">${esc(fdate(r.date))}${r.time?', '+esc(ftime(r.time)):''}</span><div class="m">${esc([r.service,r.mode,r.phone,r.email].filter(Boolean).join(' · '))}</div>${r.message?`<div class="m" style="white-space:pre-wrap">“${esc(r.message.slice(0,300))}”</div>`:''}<div class="m">Requested ${esc(fdate(dstr(r.created)))}</div></div>
 <div class="row"><button class="btn sm" data-acc="${esc(r.id)}">Accept</button><button class="btn sm ghost" data-rread="${esc(r.id)}">Start reading</button>${w?`<a class="btn sm ghost" href="${w}" target="_blank" rel="noopener">WhatsApp</a>`:''}<button class="btn sm ghost" data-dec="${esc(r.id)}">Decline</button></div></div>`}).join('')}</div></div>`}
let REV=[];
async function pullRev(){if(!SRV)return;try{const r=await fetch('/api/reviews');if(!r.ok)return;const L=await r.json();if(JSON.stringify(L.map(x=>x.id))!==JSON.stringify(REV.map(x=>x.id))){REV=L;if(['home','appts'].includes(cur||'home'))rerender()}}catch{}}
function revHTML(){if(!REV.length)return'';return `<div class="panel" style="margin-bottom:22px;border-color:rgba(242,193,46,.5)"><h3 style="margin-bottom:6px">Reviews waiting for your approval (${REV.length})</h3><p class="hint" style="margin:0 0 10px">Approved reviews appear on the public website. Rejected ones are deleted.</p><div class="list">${REV.map(r=>`<div class="li"><div><b>${esc(r.name)}</b>${r.city?' · '+esc(r.city):''} <span style="color:var(--sun)">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</span><div class="m">${esc(r.service||'')} · ${esc(fdate(dstr(r.created)))}</div><div style="white-space:pre-wrap">“${esc(r.text)}”</div></div><div class="row"><button class="btn sm" data-rapp="${esc(r.id)}">Approve</button><button class="btn sm ghost" data-rrej="${esc(r.id)}">Reject</button></div></div>`).join('')}</div></div>`}
document.addEventListener('click',async e=>{const a=e.target.closest('[data-rapp]'),d=e.target.closest('[data-rrej]');
 if(a){a.disabled=true;try{const r=await fetch('/api/reviews?id='+encodeURIComponent(a.dataset.rapp),{method:'POST',headers:{'content-type':'application/json'},body:'{}'});if(!r.ok)throw 0;REV=REV.filter(x=>x.id!==a.dataset.rapp);const b=a.getBoundingClientRect();burst(b.left+b.width/2,b.top);toast('Review published on the website.');rerender()}catch{a.disabled=false;toast('Could not approve. Try again.')}}
 if(d)confirmBtn(d,async()=>{try{await fetch('/api/reviews?id='+encodeURIComponent(d.dataset.rrej),{method:'DELETE'})}catch{}REV=REV.filter(x=>x.id!==d.dataset.rrej);toast('Review rejected.');rerender()})});
async function dropReq(id){try{await fetch('/api/bookings?id='+encodeURIComponent(id),{method:'DELETE'})}catch{}REQ=REQ.filter(x=>x.id!==id);badge();rerender()}
async function acceptReq(r){const c=await clientFromReq(r);
 const svc=SERVICES.includes(r.service)?r.service:'Other',pref=/^In person/.test(r.mode||'')?'In person':['Phone call','Video call','WhatsApp','Email'].includes(r.mode)?r.mode:'WhatsApp';
 formOv('Confirm appointment',AF(),{clientId:c.id,date:r.date,time:r.time||'11:00',dur:'60',service:svc,pref,status:'Scheduled',fee:settings.fee,note:[r.service,r.mode,r.message].filter(Boolean).join(' · ')},async v=>{v.clientName=cl(v.clientId)?.name||'';await put('appts',v);await dropReq(r.id);toast('Appointment confirmed. Send the client a WhatsApp confirmation.')})}
async function clientFromReq(r){const digits=s=>String(s||'').replace(/\D/g,'').slice(-10);let c=D.clients.find(x=>r.phone&&digits(x.phone)===digits(r.phone))||D.clients.find(x=>x.name.toLowerCase()===r.name.toLowerCase());
 if(!c)c=await put('clients',{name:r.name,phone:r.phone,email:r.email,dob:r.dob||'',since:today(),tags:['New'],situation:r.message||'',source:'Website'});return c}
document.addEventListener('click',async e=>{const rr=e.target.closest('[data-rread]');if(!rr)return;const r=REQ.find(x=>x.id===rr.dataset.rread);if(!r)return;const c=await clientFromReq(r);newReading({client:c.name,clientId:c.id,question:r.message||''});go('reading');toast('Reading started for '+c.name+'. Their profile is used by the analysis and AI.')});
document.addEventListener('click',e=>{const a=e.target.closest('[data-acc]'),d=e.target.closest('[data-dec]');
 if(a){const r=REQ.find(x=>x.id===a.dataset.acc);if(r)acceptReq(r)}
 if(d)confirmBtn(d,()=>dropReq(d.dataset.dec))});
if(SRV){addEventListener('focus',()=>{pull();pullReq();pullRev()});setInterval(()=>{pullReq();pullRev()},60000)}


/* ---------- business dashboard ---------- */
const GOLD='#c4920f',BLUE='#6b80f0';
let dper='month';
const PER={month:'This month',q:'Last 3 months',year:'This year',all:'All time'};
function perRange(k,shift=0){const n=new Date(),y=n.getFullYear(),m=n.getMonth();let s,e;
 if(k==='month'){s=new Date(y,m-shift,1);e=new Date(y,m-shift+1,1)}else if(k==='q'){s=new Date(y,m-2-3*shift,1);e=new Date(y,m+1-3*shift,1)}else if(k==='year'){s=new Date(y-shift,0,1);e=new Date(y-shift+1,0,1)}else{s=new Date(2000,0,1);e=new Date(2100,0,1)}
 return [dstr(s),dstr(e)]}
const inR=(d,[s,e])=>d&&d>=s&&d<e;
const ageOf=dob=>{if(!dob)return null;const b=new Date(dob+'T00:00'),n=new Date();let a=n.getFullYear()-b.getFullYear();if(n<new Date(n.getFullYear(),b.getMonth(),b.getDate()))a--;return a};
const AGEG=['Under 25','25 to 34','35 to 44','45 to 54','55 and over','Not set'];
const ageGroup=dob=>{const a=ageOf(dob);return a==null?'Not set':a<25?AGEG[0]:a<35?AGEG[1]:a<45?AGEG[2]:a<55?AGEG[3]:AGEG[4]};
const sumA=a=>a.reduce((s,p)=>s+Number(p.amount||0),0);
const pct=(a,b)=>b?Math.round(a/b*100):0;
function delta(cur,prev,money_){if(dper==='all'||(!cur&&!prev))return'';if(!prev)return `<span class="dl up">new</span>`;const d=Math.round((cur-prev)/prev*100);return `<span class="dl ${d>=0?'up':'down'}">${d>=0?'▲':'▼'} ${Math.abs(d)}%</span>`}
function hbars(rows,fmt=v=>v,title=''){const max=Math.max(1,...rows.map(r=>r[1]));if(!rows.length||!rows.some(r=>r[1]))return'<p class="empty">No data for this period yet.</p>';
 return `<div class="hb">${rows.map(([k,v,extra])=>`<div class="hbr" data-tip="${esc(k)}: ${esc(fmt(v))}${extra?' · '+esc(extra):''}"><span class="hbk">${esc(k)}</span><span class="hbt"><i style="width:${v/max*100}%"></i></span><span class="num">${esc(fmt(v))}</span></div>`).join('')}</div>`}
function groupBy(list,keyFn,valFn=()=>1){const o={};list.forEach(x=>{const k=keyFn(x);if(k==null)return;o[k]=(o[k]||0)+valFn(x)});return Object.entries(o).sort((a,b)=>b[1]-a[1])}
function dashboard(){const R=perRange(dper),P=perRange(dper,1);
 const inc=INC().filter(p=>p.status==='Paid'),pend=INC().filter(p=>p.status==='Pending'),exp=EXP();
 const iP=inc.filter(p=>inR(p.date,R)),iPP=inc.filter(p=>inR(p.date,P)),eP=exp.filter(p=>inR(p.date,R)),ePP=exp.filter(p=>inR(p.date,P));
 const rev=sumA(iP),revP=sumA(iPP),ex=sumA(eP),exP=sumA(ePP),pendP=sumA(pend.filter(p=>inR(p.date,R)));
 const sess=D.readings.filter(r=>inR(dstr(r.ts),R)).length+D.appts.filter(a=>a.status==='Done'&&inR(a.date,R)&&!D.readings.some(r=>r.clientId===a.clientId&&dstr(r.ts)===a.date)).length;
 const sessP=D.readings.filter(r=>inR(dstr(r.ts),P)).length;
 const avgT=iP.length?rev/iP.length:0,avgTP=iPP.length?revP/iPP.length:0;
 const newC=D.clients.filter(c=>inR(c.since,R)).length,newCP=D.clients.filter(c=>inR(c.since,P)).length;
 const payers=groupBy(inc,p=>p.clientId||null,p=>1),repeat=pct(payers.filter(x=>x[1]>1).length,payers.length);
 const coll=pct(rev,rev+pendP);
 const apR=D.appts.filter(a=>inR(a.date,R)&&a.status!=='Scheduled'),lost=apR.filter(a=>a.status==='Cancelled'||a.status==='No-show').length;
 const active=new Set([...D.readings.filter(r=>r.ts>Date.now()-90*864e5).map(r=>r.clientId),...D.appts.filter(a=>ms(a.date)>Date.now()-90*864e5).map(a=>a.clientId)].filter(Boolean)).size;
 const ltv=payers.length?sumA(inc)/payers.length:0;
 const tile=(v,l,d,hint)=>`<div class="stat" ${hint?`data-tip="${esc(hint)}"`:''}><b>${v}</b><span>${l}</span>${d||''}</div>`;
 // monthly 12
 const now=new Date(),months=[...Array(12)].map((_,i)=>{const d=new Date(now.getFullYear(),now.getMonth()-11+i,1);return{k:d.getFullYear()+'-'+pad(d.getMonth()+1),l:d.toLocaleDateString('en-IN',{month:'short'})}});
 const mi=months.map(m=>sumA(inc.filter(p=>(p.date||'').startsWith(m.k)))),me=months.map(m=>sumA(exp.filter(p=>(p.date||'').startsWith(m.k)))),mx=Math.max(1,...mi,...me);
 // joins
 const cOf=p=>cl(p.clientId)||{};
 const byGenderC=groupBy(D.clients,c=>c.gender||'Not set'),byGenderR=groupBy(iP,p=>cOf(p).gender||'Not set',p=>+p.amount||0);
 const byAgeC=AGEG.map(g=>[g,D.clients.filter(c=>ageGroup(c.dob)===g).length]).filter(x=>x[1]||x[0]!=='Not set');
 const byAgeR=AGEG.map(g=>[g,sumA(iP.filter(p=>ageGroup(cOf(p).dob)===g))]).filter(x=>x[1]||x[0]!=='Not set');
 const bySvc=groupBy(iP,p=>p.service||'Other',p=>+p.amount||0).slice(0,8),byMethod=groupBy(iP,p=>p.method||'Other',p=>+p.amount||0);
 const bySource=groupBy(D.clients,c=>c.source||'Not set').slice(0,8),byCity=groupBy(D.clients,c=>c.city||null).slice(0,6);
 const byFocus=groupBy(D.clients.flatMap(c=>(c.focus||[]).map(f=>({f}))),x=>x.f).slice(0,8);
 const byFormat=groupBy(D.appts.filter(a=>inR(a.date,R)),a=>a.pref||'Not set');
 const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],wd=WD.map((w,i)=>[w,D.appts.filter(a=>inR(a.date,R)&&new Date(a.date+'T00:00').getDay()===i).length+D.readings.filter(r=>inR(dstr(r.ts),R)&&new Date(r.ts).getDay()===i).length]);
 const top=groupBy(inc,p=>p.clientId||null,p=>+p.amount||0).slice(0,6).map(([id,v])=>[cl(id)?.name||'Client',v,(payers.find(x=>x[0]===id)||[0,0])[1]+' payments']);
 const expCat=groupBy(eP,p=>p.category||'Other',p=>+p.amount||0);
 return `<div class="band"><div class="wrap"><div class="top"><div><h2>Dashboard</h2><p>Revenue, clients and sessions at a glance.</p></div><div class="chips" id="dper">${Object.entries(PER).map(([k,l])=>`<button class="chip" data-p="${k}" aria-pressed="${k===dper}">${l}</button>`).join('')}</div></div>
 <div class="stats kpis" style="margin-bottom:0">
  ${tile(money(rev),'Revenue · '+PER[dper].toLowerCase(),delta(rev,revP),'Paid income in the period')}
  ${tile(money(rev-ex),'Profit after expenses',delta(rev-ex,revP-exP),'Revenue minus expenses')}
  ${tile(money(Math.round(avgT)),'Average per session',delta(avgT,avgTP),'Revenue divided by paid sessions')}
  ${tile(money(pendP),'Pending payments','','Unpaid fees in the period')}
  ${tile(sess,'Sessions held',delta(sess,sessP),'Readings saved and appointments done')}
  ${tile(newC,'New clients',delta(newC,newCP),'Clients whose “client since” date is in the period')}
  ${tile(repeat+'%','Repeat clients','','Share of paying clients who paid more than once (all time)')}
  ${tile(money(Math.round(ltv)),'Average lifetime value','','All-time revenue per paying client')}
  ${tile(coll+'%','Collection rate','','Paid ÷ (paid + pending) in the period')}
  ${tile(active,'Active clients (90 days)','','Clients with a reading or appointment in the last 90 days')}
  ${tile(apR.length?pct(lost,apR.length)+'%':'0%','Cancelled or no-show','','Share of past appointments in the period')}
  ${tile(REQ.length,'Booking requests waiting','','From the website')}
 </div>
 <div class="dgrid">
  <div class="panel full"><div class="row" style="justify-content:space-between"><h3>Revenue and expenses, last 12 months</h3><div class="row hint" style="gap:14px"><span><i class="sw" style="background:${GOLD}"></i>Revenue</span><span><i class="sw" style="background:${BLUE}"></i>Expenses</span></div></div>
   <div class="vbars">${months.map((m,i)=>`<div class="vcol" data-tip="${esc(m.l)}: revenue ${esc(money(mi[i]))}, expenses ${esc(money(me[i]))}, profit ${esc(money(mi[i]-me[i]))}"><div class="vpair"><i style="height:${mi[i]/mx*100}%;background:${GOLD};animation-delay:${i*40}ms"></i><i style="height:${me[i]/mx*100}%;background:${BLUE};animation-delay:${i*40+20}ms"></i></div><span>${m.l}</span></div>`).join('')}</div>
   <p class="hint" style="margin:6px 0 0">Best month: ${(()=>{const i=mi.indexOf(Math.max(...mi));return mi[i]?esc(months[i].l)+' ('+esc(money(mi[i]))+')':'not yet'})()}</p></div>
  <div class="panel"><h3>Revenue by service</h3>${hbars(bySvc,money)}</div>
  <div class="panel"><h3>Top clients by revenue</h3>${hbars(top,money)}</div>
  <div class="panel"><h3>Clients by gender</h3>${hbars(byGenderC,v=>v+' ('+pct(v,D.clients.length)+'%)')}<h3 style="margin-top:16px">Revenue by gender</h3>${hbars(byGenderR,money)}</div>
  <div class="panel"><h3>Clients by age</h3>${hbars(byAgeC,v=>v+' ('+pct(v,D.clients.length)+'%)')}<h3 style="margin-top:16px">Revenue by age</h3>${hbars(byAgeR,money)}</div>
  <div class="panel"><h3>How clients found you</h3>${hbars(bySource,v=>v+' client'+(v===1?'':'s'))}</div>
  <div class="panel"><h3>What clients ask about</h3>${hbars(byFocus,v=>v+' client'+(v===1?'':'s'))}</div>
  <div class="panel"><h3>Payment methods</h3>${hbars(byMethod,money)}</div>
  <div class="panel"><h3>Session format</h3>${hbars(byFormat,v=>v+' session'+(v===1?'':'s'))}</div>
  <div class="panel"><h3>Busiest days</h3>${hbars(wd,v=>v+' session'+(v===1?'':'s'))}</div>
  <div class="panel"><h3>Top cities</h3>${hbars(byCity,v=>v+' client'+(v===1?'':'s'))}</div>
  <div class="panel"><h3>Expenses by category</h3>${hbars(expCat,money)}</div>
  <div class="panel"><h3>Reading accuracy</h3>${accuracyHTML()}</div>
 </div>
 <div class="row" style="margin-top:18px"><button class="btn ghost" id="dcsv">Download dashboard data (CSV)</button><span class="hint">Gender, age, city and source come from client profiles; fill them in for fuller insights.</span></div>
 </div></div>`}
AFTER.dashboard=()=>{countUpless();$('#dper').onclick=e=>{const b=e.target.closest('[data-p]');if(b){dper=b.dataset.p;route(true)}};
 $('#dcsv').onclick=async()=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const rows=[['Client','Gender','Age','Age group','City','Source','Payments','Revenue']];
  D.clients.forEach(c=>{const ps=INC().filter(p=>p.clientId===c.id&&p.status==='Paid');rows.push([c.name,c.gender||'',ageOf(c.dob)??'',ageGroup(c.dob),c.city||'',c.source||'',ps.length,sumA(ps)])});
  if(await save('subhblessing-clients-'+today()+'.csv',rows.map(r=>r.map(q).join(',')).join('\n')))toast('CSV saved.')}};
function countUpless(){}
/* hover tooltip for charts */
(()=>{let tip=null;document.addEventListener('pointerover',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(!t)return;if(!tip){tip=document.createElement('div');tip.className='ctip';document.body.appendChild(tip)}tip.textContent=t.dataset.tip;tip.hidden=false;const r=t.getBoundingClientRect();tip.style.left=Math.min(innerWidth-tip.offsetWidth-8,Math.max(8,r.left+r.width/2-tip.offsetWidth/2))+'px';tip.style.top=Math.max(8,r.top-tip.offsetHeight-8)+'px'});
 document.addEventListener('pointerout',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(t&&tip&&!t.contains(e.relatedTarget))tip.hidden=true})})();

/* ---------- init ---------- */
lsLoad();loadNotesLocal();cosmos();intro();route();if(SRV){pull();pullReq();pullRev()}if(settings.pinHash)lockScreen();
const sq=$('#sideq');if(sq)sq.textContent='“'+quoteNow()+'”';
(async()=>{const [d,u]=await Promise.all([use('db'),use('user')]);uid=u?await u.id().catch(()=>null):null;if(!d||!uid)return;
 db=d;mode='db';base=db.doc('data/users/'+uid+'/studio');let first=0;const tm=setTimeout(()=>toast('Your records are taking long to load. Check your connection.'),10000);
 const fail=()=>{clearTimeout(tm);db=null;mode='local';lsLoad();rerender();toast('Saving on this device only right now.')};
 COLS.forEach(k=>base.collection(k).limit(1000).onSnapshot(s=>{D[k]=s.docs.map(x=>({...x.data(),id:x.id}));if(!s.metadata.fromCache&&++first>=COLS.length)clearTimeout(tm);rerender()},fail));
 db.doc('data/users/'+uid+'/cardnotes').onSnapshot(s=>{if(s.exists){NOTES={...s.data()};rerender()}},()=>{});
 db.doc('data/users/'+uid+'/settings').onSnapshot(s=>{if(s.exists){settings={...settings,...s.data()};if(settings.biz==="Shubra's Tarot Studio")settings.biz='SubhBlessing';if(settings.reader==='Shubra')settings.reader='Shubhra';if(settings.pinHash&&!unlocked)lockScreen();rerender()}},()=>{});
 db.doc('data/users/'+uid+'/daily').onSnapshot(s=>{if(s.exists){daily=s.data();const e=$('#quote');if(e&&daily.date===today())e.textContent='“'+daily.q+'”';if(sq&&daily.date===today())sq.textContent='“'+daily.q+'”'}else if(cur==='home'||cur==='')refreshQuote()},()=>{});
})();
}
