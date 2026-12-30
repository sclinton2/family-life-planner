(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const msg = (s, text) => { const el=$(s); if(el) el.textContent=text||''; };
  const url=window.FLP_SUPABASE_URL, key=window.FLP_SUPABASE_ANON_KEY;
  if(!window.supabase || !url || !key || key.includes('PASTE_')) { msg('#authMessage','Setup is not complete yet. Add your Supabase publishable key to config.js before signing in.'); return; }
  const db=window.supabase.createClient(url,key);
  let user=null, familyId=null, members=[];
  const todayKey=()=>new Date().toLocaleDateString('en-CA');
  const safe=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function notice(text){msg('#authMessage',text);}
  function showApp(on){$('#authScreen').hidden=on;$('#appShell').hidden=!on;}
  async function authAction(kind){
    const email=$('#authEmail').value.trim().toLowerCase(), password=$('#authPassword').value, name=$('#authName').value.trim();
    if(!email||!password){notice('Enter your email and password.');return;}
    if(kind==='signup'&&password.length<8){notice('Use a password with at least 8 characters.');return;}
    notice('Please wait…');
    const result=kind==='signup'?await db.auth.signUp({email,password,options:{data:{full_name:name||email.split('@')[0]},emailRedirectTo:location.origin+location.pathname}}):await db.auth.signInWithPassword({email,password});
    if(result.error){notice(result.error.message);return;}
    if(kind==='signup'&&!result.data.session){notice('Account created. Check your email to confirm your address, then return here and sign in.');return;}
    await start(result.data.user);
  }
  async function start(u){
    user=u; $('#signedInAs').textContent=u.email||'Signed in'; showApp(true);
    const {data,error}=await db.from('family_members').select('family_id,user_id,role,display_name').eq('user_id',u.id).limit(1);
    if(error){alert('Could not load your family membership: '+error.message);return;}
    if(data&&data.length){familyId=data[0].family_id;$('#familySetupCard').hidden=true;$('#familyContent').hidden=false;await loadFamily();}
    else {familyId=null;$('#familySetupCard').hidden=false;$('#familyContent').hidden=true;}
    initPersonal();
  }
  async function loadFamily(){
    const [m,n,t,g]=await Promise.all([
      db.from('family_members').select('user_id,role,display_name').eq('family_id',familyId),
      db.from('family_notes').select('id,content,created_at').eq('family_id',familyId).order('created_at',{ascending:false}),
      db.from('family_tasks').select('id,title,assigned_to,completed,created_at').eq('family_id',familyId).order('created_at',{ascending:false}),
      db.from('family_groceries').select('id,item,completed,created_at').eq('family_id',familyId).order('created_at',{ascending:false})
    ]);
    for(const r of [m,n,t,g]) if(r.error){alert('Family data could not be loaded: '+r.error.message);return;}
    members=m.data||[]; renderMembers(); renderNotes(n.data||[]); renderTasks(t.data||[]); renderGroceries(g.data||[]);
    const me=members.find(x=>x.user_id===user.id); const owner=me&&me.role==='owner';
    $('#inviteAdmin').hidden=!owner; $('#notOwnerText').hidden=owner;
    $('#taskWho').innerHTML=members.map(x=>`<option value="${x.user_id}">${safe(x.display_name||'Family member')}</option>`).join('');
  }
  function renderMembers(){ $('#memberList').innerHTML=members.map(m=>`<div class="task-item"><span>${safe(m.display_name||'Family member')}</span><small>${safe(m.role)}</small></div>`).join('')||'No members yet.'; }
  function renderNotes(rows){ $('#familyNotesList').innerHTML=rows.map(n=>`<div class="saved-note">${safe(n.content)}<small>${new Date(n.created_at).toLocaleString()}</small></div>`).join(''); }
  function renderTasks(rows){ $('#familyTasks').innerHTML=rows.map(t=>{const m=members.find(x=>x.user_id===t.assigned_to);return `<div class="task-item"><label><input type="checkbox" data-task="${t.id}" ${t.completed?'checked':''}> ${safe(t.title)} <small>· ${safe(m?.display_name||'Unassigned')}</small></label><button data-task-delete="${t.id}" aria-label="Remove task">Remove</button></div>`;}).join('')||'<p class="muted">No shared tasks yet.</p>'; $$('[data-task]').forEach(el=>el.addEventListener('change',async()=>{const {error}=await db.from('family_tasks').update({completed:el.checked}).eq('id',el.dataset.task);if(error)alert(error.message);else await refreshTasks();})); $$('[data-task-delete]').forEach(el=>el.addEventListener('click',async()=>{if(!confirm('Remove this task?'))return;const {error}=await db.from('family_tasks').delete().eq('id',el.dataset.task);if(error)alert(error.message);else await refreshTasks();})); }
  async function refreshTasks(){const {data,error}=await db.from('family_tasks').select('id,title,assigned_to,completed,created_at').eq('family_id',familyId).order('created_at',{ascending:false});if(error)alert(error.message);else renderTasks(data||[]);}
  function renderGroceries(rows){ $('#groceries').innerHTML=rows.map(g=>`<div class="task-item"><label><input type="checkbox" data-grocery="${g.id}" ${g.completed?'checked':''}> ${safe(g.item)}</label><button data-grocery-delete="${g.id}">Remove</button></div>`).join('')||'<p class="muted">Your shared grocery list is empty.</p>'; $$('[data-grocery]').forEach(el=>el.addEventListener('change',async()=>{const {error}=await db.from('family_groceries').update({completed:el.checked}).eq('id',el.dataset.grocery);if(error)alert(error.message);else await refreshGroceries();})); $$('[data-grocery-delete]').forEach(el=>el.addEventListener('click',async()=>{const {error}=await db.from('family_groceries').delete().eq('id',el.dataset.grocery);if(error)alert(error.message);else await refreshGroceries();})); }
  async function refreshGroceries(){const {data,error}=await db.from('family_groceries').select('id,item,completed,created_at').eq('family_id',familyId).order('created_at',{ascending:false});if(error)alert(error.message);else renderGroceries(data||[]);}
  $('#signInBtn').addEventListener('click',()=>authAction('signin')); $('#signUpBtn').addEventListener('click',()=>authAction('signup'));
  $('#signOutBtn').addEventListener('click',async()=>{await db.auth.signOut();user=null;familyId=null;showApp(false);notice('You have signed out.');});
  $('#createFamilyBtn').addEventListener('click',async()=>{const name=$('#familyName').value.trim();if(!name){alert('Enter a family name first.');return;}const {data,error}=await db.rpc('create_family',{_name:name});if(error){alert('Could not create family: '+error.message);return;}await start(user);});
  $('#acceptInviteBtn').addEventListener('click',async()=>{const code=$('#inviteCodeInput').value.trim();if(!code){alert('Enter the invitation code.');return;}const {data,error}=await db.rpc('accept_family_invite',{_invite_code:code});if(error){alert('Could not accept invitation: '+error.message);return;}await start(user);});
  $('#createInviteBtn').addEventListener('click', async () => {
    const email = $('#inviteEmail').value.trim().toLowerCase();
    if (!email) { alert('Enter the invited person email.'); return; }
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const code = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
    const { error } = await db.rpc('create_family_invite', { _email: email, _role: 'member', _invite_code: code });
    if (error) { alert('Could not create invitation: ' + error.message); return; }
    $('#inviteResult').textContent = 'Invitation code for ' + email + ': ' + code + ' — share this code privately.';
  });
  $('#saveNoteBtn').addEventListener('click',async()=>{const content=$('#familyNoteText').value.trim();if(!content)return;const {error}=await db.from('family_notes').insert({family_id:familyId,content,created_by:user.id});if(error){alert(error.message);return;}$('#familyNoteText').value='';const {data}=await db.from('family_notes').select('id,content,created_at').eq('family_id',familyId).order('created_at',{ascending:false});renderNotes(data||[]);});
  $('#addTaskBtn').addEventListener('click',async()=>{const title=$('#taskText').value.trim();if(!title)return;const assigned=$('#taskWho').value||null;const {error}=await db.from('family_tasks').insert({family_id:familyId,title,assigned_to:assigned,created_by:user.id,completed:false});if(error){alert(error.message);return;}$('#taskText').value='';await refreshTasks();});
  $('#addGroceryBtn').addEventListener('click',async()=>{const item=$('#groceryText').value.trim();if(!item)return;const {error}=await db.from('family_groceries').insert({family_id:familyId,item,created_by:user.id,completed:false});if(error){alert(error.message);return;}$('#groceryText').value='';await refreshGroceries();});
  function initPersonal(){const date=todayKey(),prefix='flp-'+user.id+'-'+date;let state=JSON.parse(localStorage.getItem(prefix)||'{}');$$('[data-persist]').forEach(el=>{el.checked=!!state[el.dataset.persist];el.onchange=()=>{state[el.dataset.persist]=el.checked;localStorage.setItem(prefix,JSON.stringify(state));};});
    const day=Math.floor((new Date(new Date().toLocaleDateString())-new Date(2026,11,28))/86400000)+1;let plan=day===1?'<div class="exercise"><span>Push-ups</span><strong>3 × 8</strong></div><div class="exercise"><span>Squats</span><strong>3 × 10</strong></div><div class="exercise"><span>Plank</span><strong>20 seconds</strong></div>':day===2?'<div class="exercise"><span>Incline push-ups</span><strong>3 × 10</strong></div><div class="exercise"><span>Lunges</span><strong>2 × 10 each leg</strong></div><div class="exercise"><span>Plank</span><strong>25 seconds</strong></div>':day===4||day===8||day===12||day===16||day===20||day===24?'<span class="tag">REST DAY</span>':'<p class="muted">Day '+day+': please check the original workout chart before adding exercises. Later days have not been verified.</p>';
    $('#workoutDay').textContent='Day '+day;$('#workoutDetails').innerHTML=plan;$('#wellnessWorkout').innerHTML=plan;
    let water=0; db.from('daily_water').select('water_oz').eq('user_id',user.id).eq('entry_date',date).maybeSingle().then(({data,error})=>{if(error){console.warn(error.message);return;}water=Number(data?.water_oz||0);drawWater();});
    async function drawWater(){ $('#waterTotal').textContent=water;$('#waterBar').style.width=Math.min(100,water/60*100)+'%';const {error}=await db.from('daily_water').upsert({user_id:user.id,entry_date:date,water_oz:water,updated_at:new Date().toISOString()},{onConflict:'user_id,entry_date'});if(error)console.warn('Water save failed:',error.message); }
    $$('[data-water]').forEach(b=>b.onclick=()=>{water=Math.max(0,water+Number(b.dataset.water));drawWater();});
  }
  $$('.tab').forEach(b=>b.addEventListener('click',()=>{$$('.tab').forEach(x=>x.classList.toggle('active',x===b));$$('.view').forEach(v=>v.classList.toggle('active',v.id===b.dataset.view));}));
  db.auth.getSession().then(({data})=>{if(data.session)start(data.session.user);else showApp(false);});
  db.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'){showApp(false);} });
})();
