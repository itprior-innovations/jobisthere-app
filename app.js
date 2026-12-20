const C=window.JIT||{},LIVE=!!(C.SUPABASE_URL&&C.SUPABASE_ANON_KEY&&window.supabase);
const sb=LIVE?supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true}}):null;
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STATES=['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu and Kashmir','Ladakh','Chandigarh','Puducherry','Andaman and Nicobar Islands','Dadra and Nagar Haveli and Daman and Diu','Lakshadweep'];
const CATS=['Government','Healthcare','Hospitality','IT','Manufacturing','Banking','Education','Sales','Retail','Driver','Office','Pharma','Other'];
const days=d=>Math.max(0,Math.floor((Date.now()-new Date(d))/864e5)),ago=d=>{const n=days(d);return n==0?'Today':n==1?'1 day ago':n+' days ago'};
let J=[],user=null,isAdmin=false,saved=new Set(),applied=new Map(),F={q:'',loc:'',cat:'',fresher:false,type:new Set(),sort:'new',post:0,pay:false,ph:false,em:false,on:false,soon:false,cats:new Set()};
async function loadJobs(){
 const td=new Date().toISOString().slice(0,10);
 if(LIVE){const r=await sb.from('jobs').select('*').order('posted',{ascending:false});J=(r.data||[]).filter(j=>j.verified&&j.active!==false&&(!j.expires||j.expires>=td))}
 else{const r=await (await fetch('jobs.json',{cache:'no-store'})).json();J=(r.jobs||[]).filter(j=>j.expires?j.expires>=td:days(j.posted)<=30)}
 if(!LIVE)J.forEach(j=>{j.state=j.state||'Andhra Pradesh'});
}
async function loadUser(){
 if(!LIVE)return;const s=await sb.auth.getSession();user=s.data.session?.user||null;saved=new Set();applied=new Map();isAdmin=false;
 if(user){const [a,b,c]=await Promise.all([sb.from('saved_jobs').select('job_id'),sb.from('applied_jobs').select('job_id,status'),sb.from('admins').select('user_id')]);
  (a.data||[]).forEach(x=>saved.add(x.job_id));(b.data||[]).forEach(x=>applied.set(x.job_id,x.status));isAdmin=!!(c.data||[]).length}
}
function acct(){const a=$('#acct');if(!LIVE){a.innerHTML='';return}
 a.innerHTML=user?`<a class="nb" href="#/me" style="display:inline-flex;align-items:center;gap:8px">${(user.user_metadata||{}).avatar_url||(user.user_metadata||{}).picture?`<img src="${esc((user.user_metadata||{}).avatar_url||(user.user_metadata||{}).picture)}" referrerpolicy="no-referrer" alt="" style="width:26px;height:26px;border-radius:50%">`:''}My JobIsThere</a>`:`<button class="nb p" onclick="signinModal()">Sign in</button>`}
/* ---------- list ---------- */
function filtered(){const f=F,q=f.q.toLowerCase().trim();
 let l=J.filter(j=>(!q||q.split(/\s+/).every(w=>(j.role+' '+j.employer+' '+j.category+' '+j.city+' '+j.state+' '+j.type+' '+(j.description||'')).toLowerCase().includes(w)))&&(!f.loc||(f.loc.startsWith('state:')?j.state==f.loc.slice(6):j.city==f.loc))&&(!f.cat||j.category==f.cat)&&(!f.fresher||j.fresher)&&(!f.type.size||f.type.has(j.type))&&(!f.cats.size||f.cats.has(j.category))&&(!f.post||days(j.posted)<=f.post)&&(!f.pay||/\d/.test(j.pay||''))&&(!f.ph||[].concat(j.phone||[]).length)&&(!f.em||j.email)&&(!f.on||j.link)&&(!f.soon||(j.expires&&(new Date(j.expires)-Date.now())/864e5<=7)));
 l.sort(f.sort=='pay'?((a,b)=>(/\d/.test(b.pay||'')-/\d/.test(a.pay||''))||new Date(b.posted)-new Date(a.posted)):((a,b)=>new Date(b.posted)-new Date(a.posted)));return l}
const seen=id=>{try{return JSON.parse(localStorage.jitv||'[]').includes(id)}catch(e){return false}};
function card(j){return `<div class="card" onclick="openJob('${esc(j.id)}')"><div class="av">${esc((j.employer||'J')[0]).toUpperCase()}</div><div class="cb"><h3>${esc(j.role)}</h3><div class="emp">${esc(j.employer)}</div>
<div class="meta"><span>${esc(j.city)}, ${esc(j.state)}</span><span>${j.pay?esc(j.pay):'Pay not stated'}</span><span>${esc(j.type)}</span><span>${esc(j.category)}</span></div>
<div class="foot"><span>${ago(j.posted)}${j.fresher?'<span class="chip">Freshers</span>':''}${seen(j.id)?'<span class="chip" style="background:#f1f3f9;color:#6b7280">Viewed</span>':''}${applied.has(j.id)?'<span class="chip" style="background:#eaf0ff;color:#0d1f4f">Applied</span>':''}</span><button class="vb" type="button">View details</button></div></div></div>`}
const PAGE=20;
function paint(){const l=window._L||[],n=window._n||PAGE,el=$('#list');if(!el)return;
 if(!l.length){el.innerHTML='<div class="empty">No jobs match these filters.<br><button class="btn" style="margin-top:12px" onclick="document.getElementById(\'clr\').click()">Clear all filters</button></div>';return}
 el.innerHTML=l.slice(0,n).map((j,i)=>`${i&&i%5==0?'<div class="ad" data-slot="inline"></div>':''}${card(j)}`).join('')+(l.length>n?`<div style="text-align:center;margin:16px 0"><button class="btn o" id="more" type="button">Show more jobs (${l.length-n} left)</button></div>`:'');
 const b=$('#more');if(b)b.onclick=()=>{window._n=n+PAGE;paint()}}
function home(){
 const states=STATES.filter(s=>J.some(j=>j.state==s));
 const opts=states.map(st=>`<option value="state:${esc(st)}">All ${esc(st)}</option>`+[...new Set(J.filter(j=>j.state==st).map(j=>j.city))].sort().map(c=>`<option value="${esc(c)}">&nbsp;&nbsp;${esc(c)}</option>`).join('')).join('');
 const types=[...new Set(J.map(j=>j.type))];
 app.innerHTML=`<div class="hero"><div class="wrap"><h1>Find your next job in India</h1>
 <form class="sbar" id="sf"><div class="f"><input id="q" value="${esc(F.q)}" placeholder="Job title, skill or employer"></div>
 <div class="f"><select id="c"><option value="">All India</option>${opts}</select></div>
 <div class="f"><select id="k"><option value="">All categories</option>${CATS.map(c=>`<option>${c}</option>`).join('')}</select></div><button type="submit">Search</button></form></div></div>
 <div class="wrap"><button class="fbtn" id="fb">Filter <span id="fcn"></span></button><div class="layout"><aside class="side" id="side">
 <div class="g"><button type="button" class="nb" id="clr" style="width:100%">Clear all filters</button></div><div class="g"><h4>Date posted</h4>${[[0,'Any time'],[1,'Last 24 hours'],[7,'Last 7 days'],[30,'Last 30 days']].map(([v,t])=>`<label><input type="radio" name="post" value="${v}" ${F.post==v?'checked':''}>${t}</label>`).join('')}</div><div class="g"><h4>Experience</h4><label><input type="checkbox" id="fr" ${F.fresher?'checked':''}>Freshers welcome</label></div><div class="g"><h4>How to apply</h4><label><input type="checkbox" data-b="on" ${F.on?'checked':''}>Apply online</label><label><input type="checkbox" data-b="ph" ${F.ph?'checked':''}>Call a number</label><label><input type="checkbox" data-b="em" ${F.em?'checked':''}>Email your CV</label></div><div class="g"><h4>More</h4><label><input type="checkbox" data-b="pay" ${F.pay?'checked':''}>Pay is stated</label><label><input type="checkbox" data-b="soon" ${F.soon?'checked':''}>Closing in 7 days</label></div><div class="g"><h4>Category</h4>${CATS.filter(c=>J.some(j=>j.category==c)).map(c=>`<label><input type="checkbox" data-c="${esc(c)}" ${F.cats.has(c)?'checked':''}>${esc(c)}<span class="n">${J.filter(j=>j.category==c).length}</span></label>`).join('')}</div>
 <div class="g"><h4>Job type</h4>${types.map(x=>`<label><input type="checkbox" data-t="${esc(x)}" ${F.type.has(x)?'checked':''}>${esc(x)}<span class="n">${J.filter(j=>j.type==x).length}</span></label>`).join('')}</div></aside>
 <section><div class="head"><span><b id="cnt">-</b> jobs</span><span><select id="sort" style="border:1px solid var(--line);border-radius:8px;padding:6px"><option value="new">Newest first</option><option value="pay">Pay amount first</option></select>${user?` <button class="nb" onclick="saveAlert()">Alert me</button>`:''}</span></div>
 <div id="chips" class="chips"></div><div id="list"></div></section></div></div><div class="how2"><div class="wrap"><h2>How it works</h2><div class="hw"><div><b>1</b><h4>Search</h4><p>Type a role, employer or city, then narrow with filters.</p></div><div><b>2</b><h4>Check</h4><p>Each listing says what it rests on. Contacts are shown exactly as published.</p></div><div><b>3</b><h4>Apply</h4><p>Use the official page, call or email. We never charge job seekers.</p></div></div></div></div>`;
 $('#c').value=F.loc;$('#k').value=F.cat;$('#sort').value=F.sort;
 const chipsDraw=()=>{const c=[];const add=(t,fn)=>c.push([t,fn]);if(F.loc)add(F.loc.replace('state:',''),()=>F.loc='');if(F.cat)add(F.cat,()=>F.cat='');F.cats.forEach(x=>add(x,()=>F.cats.delete(x)));F.type.forEach(x=>add(x,()=>F.type.delete(x)));if(F.fresher)add('Freshers',()=>F.fresher=false);if(F.post)add('Last '+F.post+' day'+(F.post>1?'s':''),()=>F.post=0);[['pay','Pay stated'],['on','Apply online'],['ph','Call'],['em','Email'],['soon','Closing soon']].forEach(([k,t])=>{if(F[k])add(t,()=>F[k]=false)});window._ch=c;$('#chips').innerHTML=c.map((x,i)=>`<button type="button" class="fchip" onclick="_ch[${i}][1]();home()">${esc(x[0])} &times;</button>`).join('')};const draw=()=>{F.q=$('#q').value;F.loc=$('#c').value;F.cat=$('#k').value;F.sort=$('#sort').value;const l=filtered();$('#cnt').textContent=l.length;{const o=$('#sok');if(o)o.textContent='Show '+l.length+' job'+(l.length==1?'':'s')}$('#fcn').textContent='('+l.length+' jobs)';
  chipsDraw();window._L=l;window._n=PAGE;paint();if(0)$('#list').innerHTML=l.length?l.map((j,i)=>`${i&&i%5==0?'<div class="ad" data-slot="inline"></div>':''}${card(j)}`).join(''):'<div class="empty">No jobs match these filters.<br><button class="btn" style="margin-top:12px" onclick="document.getElementById(\'clr\').click()">Clear all filters</button></div>';chipsDraw()};
 ['q','c','k','sort'].forEach(i=>$('#'+i).addEventListener('input',draw));$('#sf').onsubmit=e=>{e.preventDefault();draw()};
 $('#fr').onchange=e=>{F.fresher=e.target.checked;draw()};document.querySelectorAll('[data-t]').forEach(e=>e.onchange=()=>{e.checked?F.type.add(e.dataset.t):F.type.delete(e.dataset.t);draw()});
 document.querySelectorAll('[data-b]').forEach(e=>e.onchange=()=>{F[e.dataset.b]=e.checked;draw()});document.querySelectorAll('[data-c]').forEach(e=>e.onchange=()=>{e.checked?F.cats.add(e.dataset.c):F.cats.delete(e.dataset.c);draw()});document.querySelectorAll('[name=post]').forEach(e=>e.onchange=()=>{F.post=+e.value;draw()});$('#clr').onclick=()=>{Object.assign(F,{q:'',loc:'',cat:'',fresher:false,type:new Set(),post:0,pay:false,ph:false,em:false,on:false,soon:false,cats:new Set()});home()};const sd=$('#side');const gs=document.createElement('div');gs.className='gs';while(sd.firstChild)gs.appendChild(sd.firstChild);sd.appendChild(gs);
 sd.insertAdjacentHTML('afterbegin','<div class="sh-h"><b>Filters</b><button type="button" id="sx" aria-label="Close filters">&times;</button></div>');
 sd.insertAdjacentHTML('beforeend','<div class="sh-f"><button type="button" class="btn o" id="sclr">Clear all</button><button type="button" class="btn" id="sok">Show jobs</button></div>');
 let bd=document.getElementById('fbd');if(!bd){bd=document.createElement('div');bd.id='fbd';bd.className='fbd';document.body.appendChild(bd)}bd.classList.remove('on');
 const fo=o=>{sd.classList.toggle('open',o);bd.classList.toggle('on',o);$('#fb').setAttribute('aria-expanded',o);if(o)$('#sx').focus()};
 $('#fb').setAttribute('aria-expanded','false');$('#fb').onclick=()=>fo(!sd.classList.contains('open'));$('#sx').onclick=$('#sok').onclick=()=>fo(false);bd.onclick=()=>fo(false);$('#sclr').onclick=()=>{$('#clr').click();};
 draw()}
/* ---------- detail ---------- */
async function cp(t,b){try{await navigator.clipboard.writeText(t)}catch(e){const i=document.createElement('input');i.value=t;document.body.appendChild(i);i.select();document.execCommand('copy');i.remove()}b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1500)}
function openJob(id){const j=J.find(x=>x.id==id);if(!j)return;try{const v=new Set(JSON.parse(localStorage.jitv||'[]'));v.add(id);localStorage.jitv=JSON.stringify([...v].slice(-300))}catch(e){}if(location.hash!=='#job-'+id){history.pushState(null,'','#job-'+id);window._jp=1}
 const ph=[].concat(j.phone||[]),mail=j.email?`mailto:${esc(j.email)}?subject=${encodeURIComponent('Application: '+j.role)}`:'';
 const opt=[];
 if(j.link)opt.push(`<div class="ho"><div class="hl">Apply online</div><a class="btn" id="ap" href="${esc(j.link)}" target="_blank" rel="noopener nofollow">Open the official page</a></div>`);
 ph.forEach(p=>opt.push(`<div class="ho"><div class="hl">Call</div><a class="btn o" href="tel:${esc(p)}">Call ${esc(p)}</a><button class="cpy" onclick="cp('${esc(p)}',this)">Copy number</button></div>`));
 if(j.email)opt.push(`<div class="ho"><div class="hl">Email your CV</div><a class="btn o" href="${mail}">${esc(j.email)}</a><button class="cpy" onclick="cp('${esc(j.email)}',this)">Copy email</button></div>`);
 const how=opt.length?`<div class="how" id="how"><h4>How to apply</h4>${opt.join('')}${(!ph.length&&!j.email)?`<p class="note" id="nocon">No phone or email is published for this job. Apply on the official page.</p>`:''}</div>`:`<div class="how"><h4>How to apply</h4><p class="note" id="nocon">No apply link, phone or email is published for this job.</p></div>`;
 $('#sheet').innerHTML=`<button class="x" onclick="closeM()" aria-label="Close">&times;</button><h2>${esc(j.role)}</h2><div class="emp">${esc(j.employer)}</div>
 ${how}
 <dl class="kv"><dt>Location</dt><dd>${esc(j.city)}, ${esc(j.state)}</dd><dt>Pay</dt><dd>${j.pay?esc(j.pay):'Not stated'}</dd><dt>Job type</dt><dd>${esc(j.type)}</dd><dt>Category</dt><dd>${esc(j.category)}</dd><dt>Freshers</dt><dd>${j.fresher?'Welcome':'Experience preferred'}</dd>${j.deadline?`<dt>Date / last date</dt><dd>${esc(j.deadline)}</dd>`:''}<dt>Posted</dt><dd>${ago(j.posted)}</dd></dl>
 ${j.link2?`<p class="note"><a href="${esc(j.link2)}" target="_blank" rel="noopener nofollow">Official notice (PDF)</a></p>`:''}
 ${j.description?`<details class="dsc"><summary>Show full description</summary><p class="desc">${esc(j.description)}</p></details>`:''}
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button class="btn o sm" onclick="shareJob('${esc(j.id)}',this)">Share</button>${LIVE?`<button class="btn o sm" onclick="toggleSave('${esc(j.id)}',this)">${saved.has(j.id)?'Saved':'Save job'}</button><button class="btn o sm" onclick="markApplied('${esc(j.id)}',this)">${applied.has(j.id)?'Applied':'I applied'}</button>`:''}</div>
 ${similar(j)}${j.notice?`<div class="warn"><b>Note.</b> ${esc(j.notice)}</div>`:''}<div class="warn"><b>Stay safe.</b> Never pay money for a job. Genuine employers do not ask for fees.</div>`;
 $('#sheet').scrollTop=0;$('#m').classList.add('on');jsonld(j)}
function similar(j){const l=J.filter(x=>x.id!=j.id&&(x.category==j.category||x.city==j.city)).sort((a,b)=>((b.category==j.category&&b.city==j.city)-(a.category==j.category&&a.city==j.city))||((b.category==j.category)-(a.category==j.category))||new Date(b.posted)-new Date(a.posted)).slice(0,4);
 return l.length?`<div class="how"><h4>Similar jobs</h4>${l.map(x=>`<div class="ho"><a href="#job-${encodeURIComponent(x.id)}" style="text-decoration:none;color:inherit"><b>${esc(x.role)}</b><br><span class="note">${esc(x.employer)} - ${esc(x.city)}</span></a></div>`).join('')}</div>`:''}
async function shareJob(id,b){const j=J.find(x=>x.id==id),u=location.origin+location.pathname+'#job-'+id;
 if(navigator.share){try{await navigator.share({title:j.role+' at '+j.employer,text:j.role+' at '+j.employer+', '+j.city+' - JobIsThere',url:u});return}catch(e){if(e&&e.name=='AbortError')return}}
 try{await navigator.clipboard.writeText(u)}catch(e){const i=document.createElement('input');i.value=u;document.body.appendChild(i);i.select();document.execCommand('copy');i.remove()}b.textContent='Link copied';setTimeout(()=>b.textContent='Share',1800)}
function jsonld(j){let e=document.getElementById('ld');if(!e){e=document.createElement('script');e.type='application/ld+json';e.id='ld';document.head.appendChild(e)}
 const o={'@context':'https://schema.org','@type':'JobPosting',title:j.role,description:j.description||j.role,datePosted:j.posted,hiringOrganization:{'@type':'Organization',name:j.employer},jobLocation:{'@type':'Place',address:{'@type':'PostalAddress',addressLocality:j.city,addressRegion:j.state,addressCountry:'IN'}},employmentType:/part/i.test(j.type)?'PART_TIME':/contract|apprentice/i.test(j.type)?'CONTRACTOR':'FULL_TIME'};
 if(j.expires)o.validThrough=j.expires;e.textContent=JSON.stringify(o)}
function closeM(){const ld=document.getElementById('ld');if(ld)ld.remove();$('#m').classList.remove('on');if(location.hash.startsWith('#job-')){if(window._jp){window._jp=0;history.back()}else history.replaceState(null,'','#/')}}
$('#m').onclick=e=>{if(e.target.id=='m')closeM()};document.onkeydown=e=>{if(e.key=='Escape')closeM()};
async function need(){if(user)return true;signinModal();return false}
async function toggleSave(id,b){if(!await need())return;if(saved.has(id)){await sb.from('saved_jobs').delete().eq('job_id',id);saved.delete(id);b.textContent='Save job'}else{await sb.from('saved_jobs').insert({user_id:user.id,job_id:id});saved.add(id);b.textContent='Saved'}}
async function markApplied(id,b){if(!await need())return;if(applied.has(id))return;await sb.from('applied_jobs').insert({user_id:user.id,job_id:id});applied.set(id,'Applied');b.textContent='Applied'}
/* ---------- auth ---------- */
function signinModal(gate){
 $('#sheet').innerHTML=(gate?'<img src="logo.png" alt="" style="height:64px;margin-bottom:10px"><h2>Welcome to JobIsThere</h2><p class="note">Jobs in Andhra Pradesh and Telangana, with official contacts. Sign in once to see them, save them and track your applications.</p>':'<button class="x" onclick="closeM()">&times;</button><h2>Sign in</h2><p class="note">Sign in to save jobs, track applications, store your profile and resume, and get alerts.</p>')+`
 <button class="gbtn" onclick="google()"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>Continue with Google</button>
 <div class="fld"><label>Or get a code by email</label><input id="em" type="email" placeholder="you@example.com"></div><button class="btn" id="sc">Send code</button><div id="cd"></div><p id="smsg" class="note"></p>
 <p class="note">SMS code login is not available yet.</p><p class="flk"><a href="about.html">About</a><a href="privacy.html">Privacy</a></p>`;
 $('#m').classList.add('on');
 $('#sc').onclick=async()=>{const em=$('#em').value.trim();if(!em)return;const sb0=$('#sc');sb0.disabled=true;$('#smsg').textContent='Sending code...';const r=await sb.auth.signInWithOtp({email:em});sb0.disabled=false;if(r.error){const lim=/rate|seconds|too many|429/i.test(r.error.message+(r.error.status||''));$('#smsg').className='er';$('#smsg').textContent=lim?'We have sent too many codes to this address recently. Please wait an hour or use Continue with Google.':'Could not send the code: '+r.error.message;return}
  $('#smsg').className='ok';$('#smsg').setAttribute('role','status');$('#smsg').textContent='Code sent to '+em+'. Check Inbox and Spam. It can take a minute.';
  $('#cd').innerHTML=`<div class="fld" style="margin-top:10px"><input id="ot" inputmode="numeric" autocomplete="one-time-code" placeholder="Code from email"></div><button class="btn" id="vb2">Verify</button>`;
  $('#vb2').onclick=async()=>{const v=await sb.auth.verifyOtp({email:em,token:$('#ot').value.trim(),type:'email'});if(v.error){$('#smsg').textContent=v.error.message;return}await afterAuth()}}}
async function google(){await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}})}
async function afterAuth(){closeM();await loadUser();acct();route()}
async function signout(){await sb.auth.signOut();user=null;saved=new Set();applied=new Map();isAdmin=false;acct();location.hash='#/'}
/* ---------- account pages ---------- */
function menu(cur){return `<div class="wrap"><div class="menu">${[['me','Profile'],['saved','Saved'],['applied','Applied'],['alerts','Alerts']].concat(isAdmin?[['admin','Admin']]:[]).map(([k,t])=>`<a class="nb ${k==cur?'p':''}" href="#/${k}">${t}</a>`).join('')}<button class="nb" onclick="signout()">Sign out</button></div>`}
async function profile(){const p=(await sb.from('profiles').select('*').eq('user_id',user.id).maybeSingle()).data||{};const um=user.user_metadata||{};const nm0=p.name||um.full_name||um.name||'';p.name=nm0;
 app.innerHTML=menu('me')+`<div class="pg"><div class="phd"><div class="av" style="overflow:hidden">${um.avatar_url||um.picture?`<img src="${esc(um.avatar_url||um.picture)}" referrerpolicy="no-referrer" alt="" style="width:100%;height:100%;object-fit:cover">`:esc((nm0||user.email||'?')[0].toUpperCase())}</div><div><div class="pn">${esc(nm0||'Your profile')}</div><div class="note" style="margin:0">${esc(user.email||user.phone||'')}</div></div></div><form id="pf">
 <div class="fld"><label>Full name</label><input name="name" autocomplete="name" value="${esc(p.name)}"></div><div class="fld"><label>Mobile number</label><input name="phone" type="tel" value="${esc(p.phone)}"></div>
 <div class="fld"><label>State</label><select name="state"><option value="">Select</option>${STATES.map(s=>`<option ${p.state==s?'selected':''}>${s}</option>`).join('')}</select></div>
 <div class="fld"><label>City</label><input name="city" value="${esc(p.city)}"></div><div class="fld"><label>Headline</label><input name="headline" value="${esc(p.headline)}" placeholder="e.g. Fresher, B.Com, Excel"></div>
 <div class="fld"><label>Resume (PDF, max 3 MB)${p.resume_path?' - uploaded':''}</label><input name="resume" type="file" accept=".pdf,.doc,.docx"></div>
 <p class="note">We store only what you enter here. Only you and JobIsThere staff can see it. Your resume is never sent to an employer by us. <a href="privacy.html">Privacy</a></p><button class="btn" type="submit">Save profile</button> <span id="msg" class="note"></span></form></div></div>`;
 $('#pf').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),file=f.get('resume');let path=p.resume_path||null;
  if(file&&file.size){if(file.size>3*1048576){$('#msg').textContent='Resume is over 3 MB.';return}path=`${user.id}/${Date.now()}-${file.name.replace(/[^\w.-]/g,'_')}`;const u=await sb.storage.from('resumes').upload(path,file);if(u.error){$('#msg').textContent=u.error.message;return}}
  const r=await sb.from('profiles').upsert({user_id:user.id,name:f.get('name'),phone:f.get('phone'),state:f.get('state'),city:f.get('city'),headline:f.get('headline'),resume_path:path,updated_at:new Date().toISOString()});
  $('#msg').textContent=r.error?r.error.message:'Saved.'}}
function listPage(cur,title,ids,empty){const l=J.filter(j=>ids.has?ids.has(j.id):ids.includes(j.id));app.innerHTML=menu(cur)+`<h2 style="color:var(--navy)">${title}</h2>${l.length?l.map(card).join(''):`<div class="empty">${empty}</div>`}</div>`}
async function alertsPage(){const a=(await sb.from('alerts').select('*').order('created_at',{ascending:false})).data||[];
 app.innerHTML=menu('alerts')+`<div class="pg"><h2>Job alerts</h2><p class="note">Pick a search on the home page and tap "Alert me". Email delivery of alerts is switched on after launch.</p>${a.length?a.map(x=>`<div class="ct"><div><b>${esc(x.keyword||'Any job')}</b><small>${esc([x.state,x.city,x.category,x.fresher?'Freshers':''].filter(Boolean).join(' · ')||'All India')}</small></div><button class="btn o sm" onclick="delAlert(${x.id})">Delete</button></div>`).join(''):'<p class="empty">No alerts yet.</p>'}</div></div>`}
async function saveAlert(){const loc=F.loc;await sb.from('alerts').insert({user_id:user.id,keyword:F.q||null,state:loc.startsWith('state:')?loc.slice(6):null,city:loc&&!loc.startsWith('state:')?loc:null,category:F.cat||null,fresher:F.fresher});alert('Alert saved for this search.')}
async function delAlert(id){await sb.from('alerts').delete().eq('id',id);alertsPage()}
async function adminPage(){if(!isAdmin){app.innerHTML='<div class="wrap"><div class="pg">Not allowed.</div></div>';return}
 const r=await sb.from('state_counts').select('*').order('state');const rows=(r.data||[]).map(x=>`<tr><td>${x.state}</td><td>${x.live}</td><td>${x.expired}</td><td>${(x.last_update||'').slice(0,16).replace('T',' ')}</td></tr>`).join('');
 app.innerHTML=menu('admin')+`<div class="pg"><h2>Status</h2><p class="note">Jobs are added only by the JobIsThere agents through a server-side key. This page is read-only.</p><table class="tbl"><tr><th>State</th><th>Live</th><th>Expired</th><th>Last update (UTC)</th></tr>${rows}</table></div></div>`}
/* ---------- router ---------- */
async function route(){document.body.classList.toggle('gate',!!(LIVE&&!user));if(LIVE&&!user){signinModal(true);return}
 const h=location.hash.slice(1)||'/',m=h.match(/^job-(.+)/);const p=h.split('/')[1];window.scrollTo(0,0);
 if(['me','saved','applied','alerts','admin'].includes(p)){if(!LIVE||!user){home();signinModal();return}
  if(p=='me')return profile();if(p=='saved')return listPage('saved','Saved jobs',saved,'No saved jobs yet.');if(p=='applied')return listPage('applied','Applied jobs',[...applied.keys()],'You have not marked any job as applied.');if(p=='alerts')return alertsPage();return adminPage()}
 home();if(m)openJob(m[1])}
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#job-')){if(!$('#list'))home();openJob(location.hash.slice(5))}else{closeM();route()}});
let dip;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();dip=e;$('#inst').classList.add('on')});$('#ib').onclick=async()=>{dip&&dip.prompt();$('#inst').classList.remove('on')};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
(async()=>{app.innerHTML='<div class="wrap" aria-busy="true" style="padding-top:16px">'+Array(5).fill('<div class="skc"><div class="a sk"></div><div class="b"><div class="l sk" style="width:70%"></div><div class="l sk" style="width:40%"></div><div class="l sk" style="width:90%"></div></div></div>').join('')+'</div>';
 const fresh=location.search.includes('code=');try{await loadJobs();await loadUser();if(LIVE)sb.auth.onAuthStateChange((ev)=>{if(ev=='SIGNED_IN'||ev=='SIGNED_OUT'){setTimeout(async()=>{await loadUser();acct();if(ev=='SIGNED_IN')welcome(true)},0)}});acct();route();if(user)welcome(fresh)}catch(e){app.innerHTML='<div class="wrap"><div class="empty">Could not load jobs. Please refresh.</div></div>'}})();

/* ---------- welcome + phone step ---------- */
function toast(t){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';document.body.appendChild(e)}e.textContent=t;e.className='on';clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='',3500)}
let welcomed=false;
async function welcome(fresh){if(welcomed||!user)return;welcomed=true;
 if(location.search.includes('code=')||location.hash.includes('access_token'))history.replaceState(null,'',location.pathname+(location.hash.startsWith('#job-')?location.hash:'#/'));
 if(fresh)toast('Signed in as '+(user.email||''));if(sessionStorage.jitph)return;
 const p=(await sb.from('profiles').select('phone').eq('user_id',user.id).maybeSingle()).data;
 if(!p||!p.phone){sessionStorage.jitph=1;phoneStep()}}
function phoneStep(){$('#sheet').innerHTML=`<button class="x" onclick="closeM()" aria-label="Close">&times;</button><h2>One last step</h2><p class="note">Add your mobile number so we can reach you about jobs.</p>
 <div class="fld"><label>Mobile number</label><input id="phn" type="tel" inputmode="numeric" placeholder="10-digit number" autocomplete="tel-national"></div>
 <p class="note">We use your number only to contact you about jobs on JobIsThere. We do not sell it or show it to anyone else.</p>
 <button class="btn" id="phs">Save number</button> <button class="btn o" onclick="closeM()">Not now</button><p id="phm" class="note"></p>`;
 $('#m').classList.add('on');
 $('#phs').onclick=async()=>{let v=$('#phn').value.replace(/[\s-]/g,'').replace(/^(\+91|0)/,'');if(!/^[6-9]\d{9}$/.test(v)){$('#phm').textContent='Enter a valid 10-digit Indian mobile number.';return}
  const r=await sb.from('profiles').upsert({user_id:user.id,phone:'+91'+v,updated_at:new Date().toISOString()});
  if(r.error){$('#phm').textContent='Could not save. Please try again.';return}closeM();toast('Number saved')}}

