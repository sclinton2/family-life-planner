const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const today=new Date(); $('#todayLabel').textContent=today.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
function dayIndex(){const start=new Date(2026,11,28);const now=new Date(today.getFullYear(),today.getMonth(),today.getDate());return Math.floor((now-start)/86400000)+1}
const chart={
1:{name:'Day 1',items:[['Push-ups','3 × 8'],['Squats','3 × 10'],['Plank','20 seconds']]},
2:{name:'Day 2',items:[['Incline push-ups','3 × 10'],['Lunges','2 × 10 each leg'],['Plank','25 seconds']]},
3:{name:'Day 3',items:[['Push-ups','3 × 10'],['Squats','3 × 12'],['Mountain climbers','20 seconds']]},
4:{name:'Day 4',rest:true},
5:{name:'Day 5',items:[['Push-ups','3 × 10'],['Lunges','3 × 8 each leg'],['Plank','30 seconds']]},
6:{name:'Day 6',items:[['Incline push-ups','3 × 12'],['Squats','3 × 12'],['Mountain climbers','25 seconds']]},
7:{name:'Day 7',items:[['Max push-ups','Test day']]},
8:{name:'Day 8',rest:true},
9:{name:'Day 9',items:[['Decline push-ups','3 × 8'],['Lunges','3 × 10 each leg'],['Mountain climbers','30 seconds']]},
10:{name:'Day 10',items:[['Push-ups','4 × 12'],['Squats','3 × 15'],['Plank','35 seconds']]},
11:{name:'Day 11',items:[['Push-ups','4 × 12'],['Lunges','3 × 12 each leg'],['Plank','40 seconds']]},
12:{name:'Day 12',rest:true},
13:{name:'Day 13',items:[['Incline push-ups','3 × 15'],['Squats','3 × 15'],['Mountain climbers','35 seconds']]},
14:{name:'Day 14',items:[['Push-ups','4 × 12'],['Squats','4 × 15'],['Plank','40 seconds']]},
15:{name:'Day 15',items:[['Max push-ups','Test day']]},
16:{name:'Day 16',rest:true},
17:{name:'Day 17',items:[['Decline push-ups','3 × 10'],['Lunges','3 × 12 each leg'],['Mountain climbers','40 seconds']]},
18:{name:'Day 18',items:[['Push-ups','4 × 15'],['Squats','4 × 15'],['Plank','45 seconds']]},
19:{name:'Day 19',items:[['Push-ups','4 × 15'],['Lunges','3 × 15 each leg'],['Plank','45 seconds']]},
20:{name:'Day 20',rest:true},
21:{name:'Day 21',items:[['Incline push-ups','3 × 15'],['Squats','4 × 15'],['Mountain climbers','45 seconds']]},
22:{name:'Day 22',items:[['Push-ups','5 × 12'],['Squats','chart image partly cut off']]},
23:{name:'Day 23',items:[['Decline push-ups','4 × 10'],['Lunges','chart image partly cut off']]},
24:{name:'Day 24',rest:true},
25:{name:'Day 25',items:[['Push-ups','5 × 15'],['Squats','chart image partly cut off']]},
26:{name:'Day 26',items:[['Push-ups','5 × 15'],['Lunges','chart image partly cut off']]},
27:{name:'Day 27',items:[['Incline push-ups','3 × 20'],['Squats','chart image partly cut off']]},
28:{name:'Final test',items:[['Max push-ups','Test day']]}
};
const d=dayIndex(), plan=chart[d];
function workoutHTML(){if(!plan)return '<p class="muted">Workout chart day '+d+' is not fully available in the uploaded image. Please confirm the remaining chart details.</p>';if(plan.rest)return '<div class="tag">REST DAY</div><p class="muted">Recovery is part of the plan. No chart workout today.</p>';return plan.items.map(x=>`<div class="exercise"><span>${x[0]}</span><strong>${x[1]}</strong></div>`).join('')}
$('#workoutDay').textContent=plan?plan.name:'Day '+d;
$('#workoutDetails').innerHTML=workoutHTML();$('#wellnessWorkout').innerHTML=workoutHTML();
const dateKey=today.toISOString().slice(0,10), storeKey='flp-'+dateKey;
let state=JSON.parse(localStorage.getItem(storeKey)||'{}');
function save(){localStorage.setItem(storeKey,JSON.stringify(state))}
$$('[data-persist]').forEach(el=>{el.checked=!!state[el.dataset.persist];el.addEventListener('change',()=>{state[el.dataset.persist]=el.checked;save()})});
let water=Number(state.water||0);
function renderWater(){$('#waterTotal').textContent=water;$('#waterBar').style.width=Math.min(100,water/60*100)+'%';state.water=water;save()}
$$('[data-water]').forEach(b=>b.addEventListener('click',()=>{water=Math.max(0,water+Number(b.dataset.water));renderWater()}));renderWater();
$$('.tab').forEach(b=>b.addEventListener('click',()=>{$$('.tab').forEach(x=>x.classList.toggle('active',x===b));$$('.view').forEach(v=>v.classList.toggle('active',v.id===b.dataset.view))}));
$('#saveNotes').addEventListener('click',()=>{localStorage.setItem('flp-family-notes',$('#familyNotes').value);alert('Note saved on this device.')});
$('#familyNotes').value=localStorage.getItem('flp-family-notes')||'';
let tasks=JSON.parse(localStorage.getItem('flp-tasks')||'[]');
function renderTasks(){ $('#familyTasks').innerHTML=tasks.map((t,i)=>`<div class="task-item"><label><input type="checkbox" data-task="${i}" ${t.done?'checked':''}> ${t.text}<small>· ${t.who}</small></label><button data-delete="${i}" aria-label="Delete task">Remove</button></div>`).join('');$$('[data-task]').forEach(c=>c.addEventListener('change',()=>{tasks[+c.dataset.task].done=c.checked;saveTasks()}));$$('[data-delete]').forEach(b=>b.addEventListener('click',()=>{tasks.splice(+b.dataset.delete,1);saveTasks()}))}
function saveTasks(){localStorage.setItem('flp-tasks',JSON.stringify(tasks));renderTasks()}
$('#addTask').addEventListener('click',()=>{const text=$('#taskText').value.trim();if(!text)return;tasks.push({text,who:$('#taskWho').value,done:false});$('#taskText').value='';saveTasks()});renderTasks();
let groceries=JSON.parse(localStorage.getItem('flp-groceries')||'[]');
function renderGroceries(){$('#groceries').innerHTML=groceries.map((g,i)=>`<div class="task-item"><label><input type="checkbox" ${g.done?'checked':''} data-grocery="${i}"> ${g.text}</label><button data-gdel="${i}">Remove</button></div>`).join('');$$('[data-grocery]').forEach(c=>c.addEventListener('change',()=>{groceries[+c.dataset.grocery].done=c.checked;saveGroceries()}));$$('[data-gdel]').forEach(b=>b.addEventListener('click',()=>{groceries.splice(+b.dataset.gdel,1);saveGroceries()}))}
function saveGroceries(){localStorage.setItem('flp-groceries',JSON.stringify(groceries));renderGroceries()}
$('#addGrocery').addEventListener('click',()=>{const v=$('#groceryText').value.trim();if(!v)return;groceries.push({text:v,done:false});$('#groceryText').value='';saveGroceries()});renderGroceries();
