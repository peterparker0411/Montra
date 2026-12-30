const $=s=>document.querySelector(s),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const money=p=>new Intl.NumberFormat('en-IN',{style:'currency',currency:S.cur,maximumFractionDigits:2,minimumFractionDigits:0}).format(p/100);
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),today=()=>iso(new Date());
const EXP=['Food & Dining','Transportation','Shopping','Entertainment','Rent','Utilities','Healthcare','Education','Travel','Subscriptions','Personal Care','EMI','Credit Card Bill','Other'];
const INC=['Salary','Freelancing','Photography','Business','Investments','Gifts','Other'];
const PAL=['#eccbe2','#d3e0cf','#eeefac','#d0d4ee','#fff'];
let S,db,period='Month',q='',fc='';

function demo(){const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return iso(x)};
const t=(type,amt,cat,n,note,rec='')=>({id:uid(),type,amt:amt*100,cat,date:d(n),note,acc:'bank',to:'',rec});
return{name:'there',cur:'INR',light:false,cats:[],accounts:[{id:'bank',name:'Bank',open:5000000},{id:'cash',name:'Cash',open:300000},{id:'upi',name:'UPI wallet',open:100000}],
tx:[t('income',75000,'Salary',6,'Demo salary','Monthly'),t('expense',18000,'Rent',5,'Demo rent','Monthly'),t('expense',2400,'Food & Dining',2,'Demo groceries'),t('expense',650,'Transportation',1,'Demo cab'),t('expense',499,'Subscriptions',0,'Demo streaming','Monthly')],
budgets:{Overall:4000000,'Food & Dining':800000},goals:[{id:uid(),name:'Emergency Fund',target:20000000,due:d(-365),hist:[{date:d(3),amt:4500000}]}]}}

const save=()=>new Promise((ok,no)=>{const t=db.transaction('s','readwrite');t.objectStore('s').put(S,'state');t.oncomplete=ok;t.onerror=t.onabort=()=>{alert('Could not save. Check device storage.');no(t.error)}});
function next(date,rec,day){const d=new Date(date+'T12:00');if(rec==='Daily')d.setDate(d.getDate()+1);else if(rec==='Weekly')d.setDate(d.getDate()+7);else{const m=d.getMonth()+(rec==='Yearly'?12:1);d.setDate(1);d.setMonth(m);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}return iso(d)}
// The newest entry alone carries the repeat flag, so nothing is counted twice.
function recur(){let changed=false;for(let i=0;i<S.tx.length;i++){const t=S.tx[i];if(!t.rec)continue;const day=t.day||+t.date.slice(8),n=next(t.date,t.rec,day);if(n<=today()){S.tx.push({...t,id:uid(),date:n,day});t.rec='';changed=true}}return changed}

function range(){const n=new Date(),y=n.getFullYear(),m=n.getMonth();let a=new Date(n);if(period==='Week')a.setDate(a.getDate()-(a.getDay()+6)%7);if(period==='Month')a=new Date(y,m,1);if(period==='Year')a=new Date(m<3?y-1:y,3,1);return[iso(a),today()]}
const sum=(type,a,b,cat)=>S.tx.filter(t=>t.type===type&&t.date>=a&&t.date<=b&&(!cat||t.cat===cat)).reduce((s,t)=>s+t.amt,0);
const bal=id=>S.tx.reduce((s,t)=>s+(t.acc===id?(t.type==='income'?t.amt:-t.amt):0)+(t.type==='transfer'&&t.to===id?t.amt:0),S.accounts.find(a=>a.id===id).open);
const total=()=>S.accounts.reduce((s,a)=>s+bal(a.id),0);
const bar=(v,max)=>`<div class="bar ${v>max?'over':''}"><b style="width:${Math.min(100,v/max*100)}%"></b></div>`;
const item=t=>`<button class="row card" style="width:100%;text-align:left;border-radius:18px" data-a="tx" data-id="${t.id}"><span>${esc(t.note||t.cat)}<small>${esc(t.type==='transfer'?'Transfer':t.cat)}, ${t.date}${t.rec?', '+t.rec:''}</small></span><span>${t.type==='income'?'+':t.type==='expense'?'−':'⇄ '}${money(t.amt)}</span></button>`;
const sorted=()=>[...S.tx].sort((a,b)=>b.date.localeCompare(a.date));

const views={
home(){const[a,b]=range(),i=sum('income',a,b),e=sum('expense',a,b),cats=[...new Set(S.tx.filter(t=>t.type==='expense'&&t.date>=a&&t.date<=b).map(t=>t.cat))].map(c=>[c,sum('expense',a,b,c)]).sort((x,y)=>y[1]-x[1]);
const top=cats.slice(0,4);if(cats.length>4)top.push(['Others',cats.slice(4).reduce((s,c)=>s+c[1],0)]);
const bills=S.tx.filter(t=>t.rec&&t.type==='expense').map(t=>[t,next(t.date,t.rec,t.day||+t.date.slice(8))]).sort((x,y)=>x[1].localeCompare(y[1]));
const ma=today().slice(0,8)+'01',spent=sum('expense',ma,today()),g=S.goals[0];
return`<div class="hero"><h1>Welcome<br><b>${esc(S.name)}!</b></h1><div class="card">Available balance<div class="big">${money(total())}</div></div></div>
<select id="period" aria-label="Summary period">${['Day','Week','Month','Year'].map(p=>`<option value="${p}" ${p===period?'selected':''}>${{Day:'Today',Week:'This week',Month:'This month',Year:'This financial year'}[p]}</option>`).join('')}</select>
<div class="card">${[['Income',money(i)],['Expenses',money(e)],['Savings',money(i-e)],['Savings rate',i?Math.round((i-e)/i*100)+'%':'No income yet']].map(r=>`<div class="row">${r[0]}<b>${r[1]}</b></div>`).join('')}</div>
<div class="three"><button data-a="tx" data-type="expense"><i>⊖</i><small>Add</small>Expense</button><button data-a="tx" data-type="income"><i>⊕</i><small>Add</small>Income</button><button data-a="go"><i>✓</i><small>View</small>History</button></div>
<div class="card">Spending report${top.length?`<div class="cols">${top.map((c,k)=>`<div>${Math.round(c[1]/e*100)}%<span><b style="height:${c[1]/e*100}%;background:${PAL[k]}"></b></span>${esc(c[0])}</div>`).join('')}</div>`:'<small>Add an expense to see where money goes.</small>'}</div>
${S.budgets.Overall?`<div class="card">Monthly budget<small>${money(spent)} of ${money(S.budgets.Overall)}</small>${bar(spent,S.budgets.Overall)}</div>`:''}
${g?`<div class="card">${esc(g.name)}${bar(saved(g),g.target)}</div>`:''}
${bills.length?`<h2>Upcoming bills</h2><div class="card">${bills.map(([t,d])=>`<div class="row"><span>${esc(t.note||t.cat)}<small>${d}</small></span>${money(t.amt)}</div>`).join('')}</div>`:''}
<h2>Recent transactions</h2>${sorted().slice(0,4).map(item).join('')||'<small>No transactions yet.</small>'}`},
transactions(){return`<h1>Transactions</h1><button class="new" data-a="tx">Add transaction</button><h2>History</h2><input id="q" placeholder="Search note, category, date or amount" value="${esc(q)}"><select id="fc" aria-label="Account"><option value="">All accounts</option>${S.accounts.map(a=>`<option value="${a.id}" ${fc===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select><div id="list">${list()}</div>`},
budgets(){const ma=today().slice(0,8)+'01',now=new Date(),left=new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate()+1,p=new Date(now.getFullYear(),now.getMonth()-1,1),pa=iso(p),pb=iso(new Date(now.getFullYear(),now.getMonth(),0));
return`<h1>Budgets</h1><button class="new" data-a="budget">Set a budget</button>${Object.entries(S.budgets).map(([c,max])=>{const k=c==='Overall'?'':c,v=sum('expense',ma,today(),k),rem=max-v;return`<div class="card"><div class="row"><b>${esc(c)}</b><button data-a="budget" data-id="${esc(c)}">Edit</button></div>${bar(v,max)}<div class="row">${money(v)} spent<span>${rem<0?'Over by '+money(-rem):money(rem)+' left'}</span></div><small>${v>max?'Budget exceeded.':v>=max*.8?'Close to the limit.':'On track.'} Daily allowance ${money(Math.max(0,rem/left))}, weekly ${money(Math.max(0,rem/left*Math.min(7,left)))}. Last month ${money(sum('expense',pa,pb,k))}.</small></div>`}).join('')}`},
goals(){return`<h1>My savings goals</h1><button class="new" data-a="goal"><small style="color:#444">Add</small>New goal</button><h2>Your goals</h2>${S.goals.map(g=>{const s=saved(g),rem=Math.max(0,g.target-s),months=Math.max(1,Math.ceil((new Date(g.due)-new Date())/2628e6));return`<div class="card"><div class="row">${esc(g.name)}<button data-a="goal" data-id="${g.id}">Edit</button></div><small>${Math.floor(s/g.target*100)}%${s>=g.target?', goal reached 🎉':g.paused?', paused':''}</small>${bar(Math.min(s,g.target),g.target)}<div class="row"><span><small>Target</small>${money(g.target)}</span><span><small>Saved</small>${money(s)}</span><span><small>Due</small>${g.due}</span></div><div class="row"><small>${money(rem)} left, about ${money(g.paused?0:rem/months)} a month</small><button data-a="add" data-id="${g.id}">Add money</button></div>${g.hist.slice(-3).map(h=>`<small>${h.date}: ${money(h.amt)}</small>`).join('')}</div>`}).join('')||'<small>Create your first goal above.</small>'}`},
profile(){return`<h1>Profile</h1><div class="card">${S.accounts.map(a=>`<div class="row">${esc(a.name)}<b>${money(bal(a.id))}</b></div>`).join('')}<div class="row">Net worth<b>${money(total())}</b></div></div>
${[['account','Add account'],['settings','Name, currency and theme'],['cat','Add custom category'],['export','Export backup'],['csv','Export CSV'],['import','Restore backup'],['reset','Erase all data']].map(x=>`<button class="card" style="width:100%" data-a="${x[0]}">${x[1]}</button>`).join('')}<p class="card"><small>Your data stays in this browser. Export a backup regularly.</small></p>`}};
const saved=g=>g.hist.reduce((s,h)=>s+h.amt,0);
function list(){const f=sorted().filter(t=>(!fc||t.acc===fc||t.to===fc)&&[t.note,t.cat,t.date,t.amt/100,t.type].join(' ').toLowerCase().includes(q.toLowerCase()));return f.map(item).join('')||'<small>No matching transactions.</small>'}

function render(){const v=location.hash.slice(1) in views?location.hash.slice(1):'home';document.documentElement.classList.toggle('light',S.light);$('#app').innerHTML=views[v]();$('#nav').innerHTML=Object.keys(views).map(k=>`<a href="#${k}" class="${k===v?'on':''}">${k[0].toUpperCase()+k.slice(1)}</a>`).join('')}
const done=async()=>{recur();await save();$('#dlg').close();render()};
// field: [key, label, value, type or options]
function form(title,fields,ok,del){const d=$('#dlg');d.innerHTML=`<form><h2>${title}</h2>${fields.map(([k,l,v='',t='text'])=>`<label>${l}${Array.isArray(t)?`<select name="${k}">${t.map(o=>{const[a,b]=Array.isArray(o)?o:[o,o];return`<option value="${esc(a)}" ${a===v?'selected':''}>${esc(b)}</option>`}).join('')}</select>`:`<input name="${k}" type="${t}" value="${esc(v)}" ${t==='number'?'step="0.01" min="0.01" required':k==='note'?'':'required'}>`}</label>`).join('')}<div class="row"><button type="button" id="x">Cancel</button>${del?'<button type="button" id="del">Delete</button>':''}<button>Save</button></div></form>`;
d.showModal();$('#x').onclick=()=>d.close();if(del)$('#del').onclick=()=>{if(confirm('Delete this?')){del();done()}};d.querySelector('form').onsubmit=e=>{e.preventDefault();const err=ok(Object.fromEntries(new FormData(e.target)));err?alert(err):done()}}
const paise=v=>Math.round(v*100),upsert=(arr,old,o)=>old?Object.assign(old,o):arr.push({id:uid(),...o});
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)}

const act={
go(){location.hash='transactions'},
tx({id,type}){const t=S.tx.find(x=>x.id===id),ac=S.accounts.map(a=>[a.id,a.name]);form(t?'Edit transaction':'Add transaction',[['type','Type',t?.type||type||'expense',['expense','income','transfer']],['amt','Amount',t?t.amt/100:'','number'],['cat','Category (ignored for transfers)',t?.cat||(type==='income'?'Salary':EXP[0]),[...new Set([...EXP,...INC,...S.cats])]],['acc','From or into account',t?.acc,ac],['to','Transfer to',t?.to||ac[1]?.[0],ac],['date','Date',t?.date||today(),'date'],['note','Note (e.g. UPI to grocer)',t?.note],['rec','Repeats',t?.rec||'',[['','Never'],'Daily','Weekly','Monthly','Yearly']]],
f=>{if(!(paise(f.amt)>0))return'Enter an amount above zero.';if(f.type==='transfer'&&f.acc===f.to)return'Choose two different accounts.';upsert(S.tx,t,{...f,amt:paise(f.amt),day:+f.date.slice(8)})},t&&(()=>S.tx=S.tx.filter(x=>x!==t)))},
budget({id}){form('Budget',[['c','Category',id||'Overall',['Overall',...EXP,...S.cats]],['v','Monthly limit',id?S.budgets[id]/100:'','number']],f=>{S.budgets[f.c]=paise(f.v)},id&&(()=>delete S.budgets[id]))},
goal({id}){const g=S.goals.find(x=>x.id===id);form(g?'Edit goal':'New goal',[...(g?[]:[['tpl','Template','Custom Goal',['Custom Goal','Emergency Fund','New iPhone','Gaming Laptop','Motorcycle','Travel','Education']]]),['name','Name (blank uses template)',g?.name,'text'],['target','Target amount',g?g.target/100:'','number'],['due','Target date',g?.due,'date'],['paused','Status',g?.paused||'',[['','Active'],['1','Paused']]]].map(x=>x[0]==='name'?['note',...x.slice(1)]:x),
f=>{const name=f.note.trim()||f.tpl;if(!name||name==='Custom Goal')return'Give the goal a name.';upsert(S.goals,g,{name,target:paise(f.target),due:f.due,paused:f.paused,hist:g?.hist||[]})},g&&(()=>S.goals=S.goals.filter(x=>x!==g)))},
add({id}){const g=S.goals.find(x=>x.id===id);if(g.paused)return alert('Resume this goal to add money.');form('Add to '+esc(g.name),[['v','Amount','','number']],f=>{g.hist.push({date:today(),amt:paise(f.v)})})},
account(){form('New account',[['name','Name'],['open','Opening balance (negative for card dues)','0','text']],f=>{if(!Number.isFinite(+f.open))return'Enter a number.';S.accounts.push({id:uid(),name:f.name,open:paise(+f.open)})})},
settings(){form('Settings',[['name','Your name',S.name],['cur','Currency',S.cur,['INR','USD','EUR','GBP','AED']],['light','Theme',S.light?'1':'',[['','Dark'],['1','Light']]]],f=>{Object.assign(S,f,{light:!!f.light})})},
cat(){form('New category',[['c','Name']],f=>{S.cats.push(f.c.trim())})},
export(){download('montra-backup.json',JSON.stringify(S))},
csv(){const c=v=>{v=String(v);if(/^[=+\-@]/.test(v))v="'"+v;return`"${v.replace(/"/g,'""')}"`};download('montra.csv',['Date,Type,Category,Amount,Note',...sorted().map(t=>[t.date,t.type,t.cat,t.amt/100,t.note].map(c).join(','))].join('\n'))},
import(){const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{const x=JSON.parse(await i.files[0].text()),ok=Array.isArray(x.tx)&&Array.isArray(x.accounts)&&x.accounts.length&&Array.isArray(x.goals)&&Array.isArray(x.cats)&&x.budgets&&x.tx.every(t=>Number.isInteger(t.amt)&&/^\d{4}-\d\d-\d\d$/.test(t.date)&&/^[\w-]*$/.test(t.id))&&[...x.accounts,...x.goals].every(o=>/^[\w-]+$/.test(o.id));if(!ok)throw 0;new Intl.NumberFormat('en-IN',{style:'currency',currency:x.cur});if(confirm('Replace current data with this backup?')){S=x;done()}}catch{alert('That file is not a valid MONTRA backup.')}};i.click()},
reset(){if(confirm('Erase all data, including demo entries?')){S={...demo(),tx:[],goals:[],budgets:{},accounts:[{id:'bank',name:'Bank',open:0},{id:'cash',name:'Cash',open:0}]};done()}}};

document.onclick=e=>{const b=e.target.closest('[data-a]');if(b)act[b.dataset.a](b.dataset)};
document.oninput=e=>{const{id,value}=e.target;if(id==='q'){q=value;$('#list').innerHTML=list()}if(id==='fc'){fc=value;$('#list').innerHTML=list()}if(id==='period'){period=value;render()}};
onhashchange=render;
const open=indexedDB.open('montra',1);
open.onupgradeneeded=()=>open.result.createObjectStore('s');
open.onerror=()=>$('#app').textContent='MONTRA needs browser storage. Leave private mode and reload.';
open.onsuccess=()=>{db=open.result;const r=db.transaction('s').objectStore('s').get('state');r.onsuccess=async()=>{S=r.result||demo();if(recur()||!r.result)await save();render();navigator.storage?.persist?.()}};
document.onvisibilitychange=()=>{if(!document.hidden&&S&&recur())save().then(render)};
if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js');
