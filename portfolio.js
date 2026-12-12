(()=>{
const $=id=>document.getElementById(id);
const cases=[...document.querySelectorAll('article')],links=[...document.querySelectorAll('nav a')];
function active(){
 if($('home').hidden)return;
 let key='about';
 for(const el of links){
  const id=el.hash.slice(1);
  if($(id).getBoundingClientRect().top<innerHeight*.36)key=id;
 }
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)key=links[links.length-1].hash.slice(1);
 for(const a of links){
  if(a.hash==='#'+key)a.setAttribute('aria-current','location');
  else a.removeAttribute('aria-current');
 }
}
function navigate(){
 const key=location.hash.slice(1),current=cases.find(c=>c.id===key);
 const wasHidden=$('home').hidden;
 $('home').hidden=!!current;
 cases.forEach(c=>c.hidden=c!==current);
 document.title=current?current.querySelector('h1').textContent+' | Martin Cho':'Martin Cho | Data Analyst & BI Developer';
 if(current){
  current.querySelector('h1').focus({preventScroll:true});
  scrollTo({top:0,behavior:'instant'});
 }else if(links.some(link=>link.hash==='#'+key)){
  $(key).scrollIntoView({behavior:wasHidden?'instant':'auto'});
 }else scrollTo({top:0,behavior:'instant'});
 active();
}
window.addEventListener('scroll',active,{passive:true});
window.addEventListener('hashchange',navigate);
window.addEventListener('resize',active);
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return;
 $('light').style.background='radial-gradient(600px at '+e.clientX+'px '+e.clientY+'px, rgba(30,74,143,.16), transparent 80%)';
},{passive:true});

function mini(id,shapes){
 $('mini-'+id).innerHTML='<svg viewBox="0 0 158 92" width="158" height="92" fill="currentColor">'+shapes+'</svg>';
}
const quarters=business.retail.filter(r=>r.basis==='Reported'&&r.quarter!=='FY');
mini('retail','<path d="M8 36H150" stroke="currentColor" opacity=".4"/>'+quarters.map((r,i)=>{
 const a=business.retail.find(s=>s.quarter===r.quarter&&s.basis==='Adjusted');
 return [r,a].map((v,j)=>{
  const h=v.profit_yoy*1.45;
  return '<rect x="'+(17+i*34+j*12)+'" y="'+(36-Math.max(0,h))+'" width="10" height="'+Math.max(1,Math.abs(h))+'" fill="'+(j?'#fda58a':'#64d7d0')+'"/>';
 }).join('');
}).join(''));
const contracts=business.customers.filter(r=>r.dimension==='Contract');
mini('retention',contracts.map((r,i)=>{
 const len=r.churn_pct*2.93,top=20+26*i;
 return '<path d="M14 '+top+'h130" stroke="currentColor" opacity=".18"/><path d="M14 '+top+'h'+len+'" stroke="#e0fbfc" stroke-width="3"/><circle cx="'+(14+len)+'" cy="'+top+'" r="6" fill="#e0fbfc"/>';
}).join(''));
const meters=[...new Set(invoices.filter(r=>r.period==='2026-11').map(r=>r.meter))].sort();
mini('billing',meters.map((m,i)=>{
 const ct=invoices.filter(r=>r.period==='2026-11'&&r.meter===m&&r.invoice).length;
 const x=16+(i%8)*18,y=11+14*Math.floor(i/8);
 return '<rect x="'+x+'" y="'+y+'" width="8" height="8" fill="'+(ct===0?'none':ct===1?'#b9c9ff':'#fda58a')+'" stroke="'+(ct===0?'#fda58a':'none')+'" stroke-width="1.8"/>';
}).join(''));
navigate();

const fmt=n=>Math.abs(n).toLocaleString('en-US');
const sign=n=>n>0?'+':n<0?'−':'';
const dollars=n=>sign(n)+'$'+fmt(n)+'M';
const pct=n=>sign(n)+Math.abs(n).toFixed(1)+'%';
function choice(id,labels,callback){
 const host=$(id);
 for(const label of labels){
   const b=document.createElement('button');b.textContent=label;b.onclick=()=>{
     for(const t of host.children)t.setAttribute('aria-pressed',t===b);
     callback(label);
   };host.append(b)
 }
 host.firstElementChild.click();
}
function cards(entries){
 return '<div class="cards">'+entries.map(([title,value,sub])=>'<div>'+title+'<strong>'+value+'</strong><small>'+sub+'</small></div>').join('')+'</div>'
}
function bars(values,cap,format){
 return values.map(([k,v])=>`<div class="bar"><span>${k}</span><div class="track"><i class="${v<0?'neg':'pos'}" style="left:${v<0?50-50*Math.abs(v)/cap:50}%;width:${50*Math.abs(v)/cap}%"></i></div><b>${format(v)}</b></div>`).join('')
}
const result=(p,b)=>business.retail.find(r=>r.quarter===p&&r.basis===b);

let basis;
function retail(){
 const period=$('quarter').value,r=result(period,basis);
 $('profit').innerHTML=cards([['Net sales','$'+fmt(r.sales)+'M',pct(r.sales_yoy)+' year over year'],['Operating income','$'+fmt(r.profit)+'M',pct(r.profit_yoy)+' year over year'],['Operating margin',r.margin.toFixed(2)+'%',sign(r.margin_bp)+Math.abs(r.margin_bp).toFixed(1)+' basis points']]);
 const values=[['Gross profit',r.gross_effect],['SG&A',r.expense_effect],['D&A',r.da_effect],['Net change',r.profit-r.prior_profit]];
 $('bridge').innerHTML=bars(values,Math.max(...values.map(x=>Math.abs(x[1]))),dollars)+'<small>SG&A: selling, general and administrative expenses. D&A: depreciation and amortization. Lower expenses add to profit.</small>';
 const notes={
 Q1:'The $593M settlement gain reduced reported expenses. Removing it turns a gain into a decline.',
 Q2:'The entire $318M decline came from lower gross profit. Other expense changes cancelled each other out.',
 Q3:'Excluding $161M in transformation costs narrows the decline. Gross profit was still $133M lower.',
 Q4:'Removing $90M in transformation costs turns an $87M decline into a $3M gain.',
 FY:'Gross profit fell $796M. Lower selling and administrative expenses offset part of the decline, especially on a reported basis.'
 };
 $('explain').innerHTML='<h4>'+basis+' · '+(period==='FY'?'Full year':period)+'</h4><p>Operating income '+(r.profit>r.prior_profit?'rose':'fell')+' from $'+fmt(r.prior_profit)+'M to $'+fmt(r.profit)+'M.</p><p>'+notes[period]+'</p>';
}
$('quarter').onchange=retail;
choice('basis',['Reported','Adjusted'],v=>{basis=v;retail()});
choice('cut',['Contract','Billing'],dim=>{
 const rows=business.customers.filter(x=>x.dimension===dim);
 const total=rows.reduce((a,r)=>a+r.customers,0),lost=rows.reduce((a,r)=>a+r.lost,0);
 $('customerKpis').innerHTML=cards([['Sample size',fmt(total),'Customers'],['Departures',fmt(lost),'Customers who left'],['Churn rate',(100*lost/total).toFixed(1)+'%','Across all segments']]);
 $('segments').innerHTML=rows.map(r=>`<div class="segment"><strong>${r.segment}</strong><b>${r.churn_pct.toFixed(1)}%</b><div><i style="width:${r.churn_pct}%"></i></div><small>${fmt(r.lost)} left out of ${fmt(r.customers)}</small></div>`).join('');
 const a=rows[0];$('segmentNote').innerHTML='<h4>'+a.segment+' customers</h4><p>This group represents '+(a.customers*100/total).toFixed(1)+'% of the sample and '+a.exit_share_pct.toFixed(1)+'% of departures.</p><p>'+(dim==='Contract'?'Test an offer against a control group. Customers who choose longer contracts may already be more loyal.':'Paperless billing may overlap with contract type. These summary counts cannot tell us how many customers belong to both groups.')+'</p>';
});
function scenario(){
 const inputs=['cost','value','saved'].map($);
 if(inputs.some(i=>!i.value||!i.validity.valid)){$('roi').textContent='Enter valid costs and a whole number of customers from 0 to 1,000.';return}
 const [cost,value,saved]=inputs.map(i=>i.valueAsNumber);
 const needed=Math.ceil(1000*cost/value), net=saved*value-cost*1000;
 $('roi').innerHTML='<strong>'+sign(net)+'$'+fmt(net)+' net contribution</strong><br>'+(needed>1000?'Break-even is impossible at these costs.':'Break-even: '+fmt(needed)+' additional customers retained.');
}
for(const id of ['cost','value','saved'])$(id).oninput=scenario;
scenario();
})();
